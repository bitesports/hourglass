import { View, Text, ScrollView, ActivityIndicator, Alert, Pressable, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback, useEffect } from 'react';
import { Calendar, RefreshCw, Smartphone, X, Check, Ban, DollarSign } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuth';
import { useAvailability } from '@/hooks/useAvailability';
import { useProfile } from '@/hooks/useProfile';
import { WeeklyCalendar } from '@/components/calendar/WeeklyCalendar';
import { AvailabilityEditor } from '@/components/calendar/AvailabilityEditor';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { requestCalendarPermissions, getDeviceCalendars, syncCalendarEvents } from '@/lib/calendar';
import { supabase } from '@/lib/supabase';
import { DAYS_OF_WEEK, formatCurrency } from '@/lib/utils';

type ViewMode = 'calendar' | 'editor';

interface SelectedSlot {
  dayOfWeek: number;
  time: string;
  status: 'available' | 'unavailable' | 'booked' | 'external' | 'blocked';
}

export default function AvailabilityScreen() {
  const { user } = useAuth();
  const { profile, updateProfile } = useProfile(user?.id);
  const { 
    availability, 
    loading, 
    toggleDayAvailability, 
    updateAvailability,
    bulkUpdateAvailability,
    resetToDefaults 
  } = useAvailability(user?.id);
  
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [syncing, setSyncing] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(null);
  const [updatingSlot, setUpdatingSlot] = useState(false);
  const [customPrice, setCustomPrice] = useState('');

  // Get the current price for the selected slot
  const getSlotPrice = useCallback(() => {
    if (!selectedSlot) return profile?.hourly_rate_cents || 5000;
    
    const dayAvail = availability.find(a => a.day_of_week === selectedSlot.dayOfWeek);
    const slotRates = dayAvail?.slot_rates || {};
    
    // Check for custom rate for this slot
    if (slotRates[selectedSlot.time]) {
      return slotRates[selectedSlot.time];
    }
    
    // Fall back to profile default rate
    return profile?.hourly_rate_cents || 5000;
  }, [selectedSlot, availability, profile]);

  // Update custom price when slot changes
  useEffect(() => {
    if (selectedSlot) {
      const currentPrice = getSlotPrice();
      setCustomPrice((currentPrice / 100).toString());
    }
  }, [selectedSlot, getSlotPrice]);

  const handleToggleDay = async (dayOfWeek: number) => {
    await toggleDayAvailability(dayOfWeek);
  };

  const handleUpdateTimes = async (dayOfWeek: number, startTime: string, endTime: string) => {
    await updateAvailability(dayOfWeek, { start_time: startTime, end_time: endTime });
  };

  const handleBulkUpdate = async (days: number[], isAvailable: boolean) => {
    await bulkUpdateAvailability(days, { is_available: isAvailable });
  };

  const handleSlotPress = (dayOfWeek: number, time: string, status: string) => {
    console.log('Slot pressed:', { dayOfWeek, time, status });
    
    // Can't modify booked or external slots
    if (status === 'booked' || status === 'external') {
      Alert.alert(
        status === 'booked' ? 'Slot Booked' : 'Calendar Conflict',
        status === 'booked' 
          ? 'This time slot is already booked and cannot be modified.'
          : 'This time slot has a conflict with your external calendar.'
      );
      return;
    }
    
    console.log('Setting selected slot...');
    setSelectedSlot({
      dayOfWeek,
      time,
      status: status as 'available' | 'unavailable' | 'blocked',
    });
  };

  const handleSetAvailable = async () => {
    if (!selectedSlot) return;
    
    setUpdatingSlot(true);
    try {
      const dayAvail = availability.find(a => a.day_of_week === selectedSlot.dayOfWeek);
      const [slotHour] = selectedSlot.time.split(':').map(Number);
      
      if (!dayAvail || !dayAvail.is_available) {
        // Day is not available, enable it with this time slot
        await updateAvailability(selectedSlot.dayOfWeek, {
          is_available: true,
          start_time: selectedSlot.time,
          end_time: `${(slotHour + 1).toString().padStart(2, '0')}:00`,
          blocked_slots: [],
        });
      } else if (selectedSlot.status === 'blocked') {
        // Remove from blocked_slots
        const currentBlocked = dayAvail.blocked_slots || [];
        const newBlocked = currentBlocked.filter(slot => slot !== selectedSlot.time);
        await updateAvailability(selectedSlot.dayOfWeek, {
          blocked_slots: newBlocked,
        });
      } else {
        // Day is already available, expand the time range if needed
        const [startHour] = dayAvail.start_time.split(':').map(Number);
        const [endHour] = dayAvail.end_time.split(':').map(Number);
        
        const newStartHour = Math.min(startHour, slotHour);
        const newEndHour = Math.max(endHour, slotHour + 1);
        
        await updateAvailability(selectedSlot.dayOfWeek, {
          start_time: `${newStartHour.toString().padStart(2, '0')}:00`,
          end_time: `${newEndHour.toString().padStart(2, '0')}:00`,
        });
      }
      
      setSelectedSlot(null);
    } catch (error) {
      console.error('Error setting slot as available:', error);
      Alert.alert('Error', 'Failed to update availability. Please try again.');
    } finally {
      setUpdatingSlot(false);
    }
  };

  const handleSetBlocked = async () => {
    if (!selectedSlot) return;
    
    setUpdatingSlot(true);
    try {
      const dayAvail = availability.find(a => a.day_of_week === selectedSlot.dayOfWeek);
      
      if (dayAvail && dayAvail.is_available) {
        // Add to blocked_slots array
        const currentBlocked = dayAvail.blocked_slots || [];
        
        if (!currentBlocked.includes(selectedSlot.time)) {
          const newBlocked = [...currentBlocked, selectedSlot.time].sort();
          
          await updateAvailability(selectedSlot.dayOfWeek, {
            blocked_slots: newBlocked,
          });
        }
      }
      
      setSelectedSlot(null);
    } catch (error) {
      console.error('Error blocking slot:', error);
      Alert.alert('Error', 'Failed to update availability. Please try again.');
    } finally {
      setUpdatingSlot(false);
    }
  };

  const handleSavePrice = async () => {
    if (!selectedSlot) return;
    
    const priceInCents = Math.round(parseFloat(customPrice) * 100);
    if (isNaN(priceInCents) || priceInCents <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid price.');
      return;
    }

    setUpdatingSlot(true);
    try {
      const dayAvail = availability.find(a => a.day_of_week === selectedSlot.dayOfWeek);
      const currentRates = dayAvail?.slot_rates || {};
      const defaultRate = profile?.hourly_rate_cents || 5000;

      // If the price matches the default, remove the custom rate
      let newRates: Record<string, number>;
      if (priceInCents === defaultRate) {
        const { [selectedSlot.time]: _, ...rest } = currentRates;
        newRates = rest;
      } else {
        newRates = {
          ...currentRates,
          [selectedSlot.time]: priceInCents,
        };
      }

      await updateAvailability(selectedSlot.dayOfWeek, {
        slot_rates: newRates,
      });

      Alert.alert('Success', `Price updated to ${formatCurrency(priceInCents)}`);
      setSelectedSlot(null);
    } catch (error) {
      console.error('Error saving price:', error);
      Alert.alert('Error', 'Failed to update price. Please try again.');
    } finally {
      setUpdatingSlot(false);
    }
  };

  const handleCalendarSync = useCallback(async () => {
    try {
      setSyncing(true);
      
      // Request permissions
      const hasPermission = await requestCalendarPermissions();
      if (!hasPermission) {
        Alert.alert(
          'Calendar Access Required',
          'Please grant calendar access in your device settings to sync your calendar.'
        );
        return;
      }

      // Get device calendars
      const calendars = await getDeviceCalendars();
      if (calendars.length === 0) {
        Alert.alert('No Calendars Found', 'No calendars were found on your device.');
        return;
      }

      // Sync events from all calendars
      const calendarIds = calendars.map(c => c.id);
      const events = await syncCalendarEvents(calendarIds);

      // Save events to database
      if (events.length > 0 && user?.id) {
        const eventsWithUserId = events.map(e => ({
          ...e,
          user_id: user.id,
        }));

        // Upsert events (update existing, insert new)
        const { error } = await supabase
          .from('calendar_events')
          .upsert(eventsWithUserId, { 
            onConflict: 'user_id,external_id',
            ignoreDuplicates: false 
          });

        if (error) {
          console.error('Error saving calendar events:', error);
        }
      }

      // Update profile
      await updateProfile({ google_calendar_connected: true });

      Alert.alert(
        'Calendar Synced',
        `Successfully imported ${events.length} events from your calendars.`
      );
    } catch (error) {
      console.error('Calendar sync error:', error);
      Alert.alert('Sync Failed', 'Failed to sync your calendar. Please try again.');
    } finally {
      setSyncing(false);
    }
  }, [user?.id, updateProfile]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-background-primary items-center justify-center">
        <ActivityIndicator size="large" color="#3b82f6" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background-primary" edges={['top']}>
      {/* Header */}
      <View className="px-4 pt-4 pb-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-white mb-1">Availability</Text>
            <Text className="text-white/60">Set when you're available for bookings</Text>
          </View>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              Alert.alert(
                'Reset Availability',
                'This will reset your availability to the default schedule (Mon-Fri, 9 AM - 5 PM). Are you sure?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Reset', 
                    style: 'destructive',
                    onPress: async () => {
                      await resetToDefaults();
                      Alert.alert('Done', 'Availability has been reset to defaults.');
                    }
                  },
                ]
              );
            }}
          >
            Reset
          </Button>
        </View>
      </View>

      {/* View Mode Toggle */}
      <View className="flex-row px-4 mb-4">
        <Pressable
          onPress={() => setViewMode('editor')}
          className={`flex-1 py-3 rounded-l-xl items-center ${
            viewMode === 'editor' ? 'bg-primary-600' : 'bg-background-tertiary'
          }`}
        >
          <Text className={`font-medium ${viewMode === 'editor' ? 'text-white' : 'text-white/60'}`}>
            Quick Edit
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('calendar')}
          className={`flex-1 py-3 rounded-r-xl items-center ${
            viewMode === 'calendar' ? 'bg-primary-600' : 'bg-background-tertiary'
          }`}
        >
          <Text className={`font-medium ${viewMode === 'calendar' ? 'text-white' : 'text-white/60'}`}>
            Calendar View
          </Text>
        </Pressable>
      </View>

      {/* Calendar Sync Card */}
      <View className="px-4 mb-4">
        <Card variant="outlined" className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <View className="w-10 h-10 rounded-full bg-primary-500/20 items-center justify-center mr-3">
              <Smartphone size={20} color="#3b82f6" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-medium">Sync Device Calendar</Text>
              <Text className="text-white/50 text-sm">
                {profile?.google_calendar_connected 
                  ? 'Calendar connected' 
                  : 'Import busy times from Google/Apple Calendar'}
              </Text>
            </View>
          </View>
          <Button
            variant={profile?.google_calendar_connected ? 'ghost' : 'primary'}
            size="sm"
            onPress={handleCalendarSync}
            loading={syncing}
            icon={<RefreshCw size={16} color={profile?.google_calendar_connected ? '#3b82f6' : 'white'} />}
          >
            {profile?.google_calendar_connected ? 'Sync' : 'Connect'}
          </Button>
        </Card>
      </View>

      {/* Content */}
      <View className="flex-1">
        {viewMode === 'editor' ? (
          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            <AvailabilityEditor
              availability={availability}
              onToggleDay={handleToggleDay}
              onUpdateTimes={handleUpdateTimes}
              onBulkUpdate={handleBulkUpdate}
            />
            <View className="h-20" />
          </ScrollView>
        ) : (
          <WeeklyCalendar
            availability={availability}
            onSlotPress={handleSlotPress}
            editable={true}
            defaultRateCents={profile?.hourly_rate_cents || 5000}
            showPrices={true}
          />
        )}
      </View>

      {/* Slot Action Modal */}
      {selectedSlot !== null && (
        <View 
          className="absolute inset-0 bg-black/60"
          style={{ zIndex: 1000 }}
        >
          <Pressable 
            className="absolute inset-0"
            onPress={() => setSelectedSlot(null)}
          />
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 justify-end"
          >
            <View 
              className="bg-background-secondary rounded-t-3xl p-6"
              style={{ zIndex: 1001 }}
            >
            {/* Header */}
            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-white font-bold text-xl">
                  {selectedSlot ? DAYS_OF_WEEK[selectedSlot.dayOfWeek] : ''}
                </Text>
                <Text className="text-white/60">
                  {selectedSlot?.time} - {selectedSlot ? `${(parseInt(selectedSlot.time.split(':')[0]) + 1).toString().padStart(2, '0')}:00` : ''}
                </Text>
              </View>
              <Pressable 
                onPress={() => setSelectedSlot(null)}
                className="w-10 h-10 rounded-full bg-background-tertiary items-center justify-center"
              >
                <X size={20} color="white" />
              </Pressable>
            </View>

            {/* Current Status */}
            <View className="mb-4">
              <Text className="text-white/60 text-sm mb-2">Status</Text>
              <View className={`flex-row items-center px-4 py-3 rounded-xl ${
                selectedSlot?.status === 'available' 
                  ? 'bg-green-500/20' 
                  : selectedSlot?.status === 'blocked'
                  ? 'bg-red-500/20'
                  : 'bg-background-tertiary'
              }`}>
                <View className={`w-3 h-3 rounded-full mr-3 ${
                  selectedSlot?.status === 'available' 
                    ? 'bg-green-500' 
                    : selectedSlot?.status === 'blocked'
                    ? 'bg-red-500'
                    : 'bg-gray-500'
                }`} />
                <Text className={`font-medium ${
                  selectedSlot?.status === 'available' 
                    ? 'text-green-400' 
                    : selectedSlot?.status === 'blocked'
                    ? 'text-red-400'
                    : 'text-white/60'
                }`}>
                  {selectedSlot?.status === 'available' 
                    ? 'Available for Booking' 
                    : selectedSlot?.status === 'blocked'
                    ? 'Blocked'
                    : 'Unavailable'}
                </Text>
              </View>
            </View>

            {/* Pricing */}
            {(selectedSlot?.status === 'available' || selectedSlot?.status === 'unavailable') && (
              <View className="mb-6">
                <Text className="text-white/60 text-sm mb-2">Price for this slot</Text>
                <View className="flex-row items-center bg-background-tertiary rounded-xl px-4 py-3">
                  <DollarSign size={20} color="rgba(255,255,255,0.6)" />
                  <TextInput
                    className="flex-1 text-white text-lg font-semibold ml-2"
                    value={customPrice}
                    onChangeText={setCustomPrice}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                  />
                  <Text className="text-white/40 ml-2">/ hour</Text>
                </View>
                {(() => {
                  const defaultRate = profile?.hourly_rate_cents || 5000;
                  const currentSlotRate = getSlotPrice();
                  const hasCustomRate = currentSlotRate !== defaultRate;
                  return hasCustomRate ? (
                    <Text className="text-primary-400 text-xs mt-2">
                      Custom price • Default is {formatCurrency(defaultRate)}
                    </Text>
                  ) : (
                    <Text className="text-white/40 text-xs mt-2">
                      Using your default rate
                    </Text>
                  );
                })()}
              </View>
            )}

            {/* Actions */}
            <View className="gap-3">
              {selectedSlot?.status === 'available' && (
                <>
                  <Pressable
                    onPress={handleSavePrice}
                    disabled={updatingSlot}
                    className="flex-row items-center justify-center bg-primary-600 py-4 rounded-xl"
                  >
                    <DollarSign size={20} color="white" />
                    <Text className="text-white font-semibold ml-2">
                      {updatingSlot ? 'Saving...' : 'Save Price'}
                    </Text>
                  </Pressable>
                  
                  <Pressable
                    onPress={handleSetBlocked}
                    disabled={updatingSlot}
                    className="flex-row items-center justify-center bg-red-600/80 py-4 rounded-xl"
                  >
                    <Ban size={20} color="white" />
                    <Text className="text-white font-semibold ml-2">
                      Block This Time
                    </Text>
                  </Pressable>
                </>
              )}

              {(selectedSlot?.status === 'unavailable' || selectedSlot?.status === 'blocked') && (
                <Pressable
                  onPress={handleSetAvailable}
                  disabled={updatingSlot}
                  className="flex-row items-center justify-center bg-green-600 py-4 rounded-xl"
                >
                  <Check size={20} color="white" />
                  <Text className="text-white font-semibold ml-2">
                    {updatingSlot ? 'Updating...' : 'Make Available'}
                  </Text>
                </Pressable>
              )}
              
              <Pressable
                onPress={() => setSelectedSlot(null)}
                className="flex-row items-center justify-center bg-background-tertiary py-4 rounded-xl"
              >
                <Text className="text-white/60 font-medium">Cancel</Text>
              </Pressable>
            </View>

            <View className="h-6" />
            </View>
          </KeyboardAvoidingView>
        </View>
      )}
    </SafeAreaView>
  );
}

