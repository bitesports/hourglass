import { View, Text, ScrollView, Pressable } from 'react-native';
import { useState, useMemo } from 'react';
import { format, addDays, isSameDay, isAfter, startOfDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react-native';
import { generateTimeSlots, formatTime, formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import type { Availability, Booking, CalendarEvent } from '@/types/database';

interface TimeSlotPickerProps {
  availability: Availability[];
  bookings: Booking[];
  externalEvents?: CalendarEvent[];
  hourlyRateCents: number;
  timezone: string;
  onSlotSelect: (date: Date, startTime: string, endTime: string) => void;
  loading?: boolean;
}

export function TimeSlotPicker({
  availability,
  bookings,
  externalEvents = [],
  hourlyRateCents,
  timezone,
  onSlotSelect,
  loading,
}: TimeSlotPickerProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  // Generate next 14 days
  const availableDates = useMemo(() => {
    const dates: Date[] = [];
    const today = startOfDay(new Date());
    
    for (let i = 0; i < 14; i++) {
      const date = addDays(today, i);
      const dayOfWeek = date.getDay();
      const hasAvailability = availability.some(
        a => a.day_of_week === dayOfWeek && a.is_available
      );
      if (hasAvailability) {
        dates.push(date);
      }
    }
    
    return dates;
  }, [availability]);

  // Generate time slots for selected date
  const timeSlots = useMemo(() => {
    if (!selectedDate) return [];
    return generateTimeSlots(
      selectedDate,
      availability,
      bookings,
      externalEvents,
      timezone
    );
  }, [selectedDate, availability, bookings, externalEvents, timezone]);

  const availableSlots = timeSlots.filter(slot => slot.available);

  const handleConfirm = () => {
    if (!selectedDate || !selectedSlot) return;

    const [hours] = selectedSlot.split(':').map(Number);
    const endTime = `${(hours + 1).toString().padStart(2, '0')}:00`;
    
    onSlotSelect(selectedDate, selectedSlot, endTime);
  };

  return (
    <View className="flex-1">
      {/* Date Selection */}
      <View className="mb-6">
        <Text className="text-white font-semibold text-lg mb-3 px-4">Select a Date</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4">
          <View className="flex-row gap-2">
            {availableDates.map((date) => {
              const isSelected = isSameDay(date, selectedDate);
              return (
                <Pressable
                  key={date.toISOString()}
                  onPress={() => {
                    setSelectedDate(date);
                    setSelectedSlot(null);
                  }}
                  className={`
                    w-16 py-3 rounded-xl items-center
                    ${isSelected ? 'bg-primary-600' : 'bg-background-tertiary'}
                  `}
                >
                  <Text className={`text-xs ${isSelected ? 'text-white' : 'text-white/60'}`}>
                    {format(date, 'EEE')}
                  </Text>
                  <Text className={`text-xl font-bold ${isSelected ? 'text-white' : 'text-white/80'}`}>
                    {format(date, 'd')}
                  </Text>
                  <Text className={`text-xs ${isSelected ? 'text-white' : 'text-white/60'}`}>
                    {format(date, 'MMM')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Time Slots */}
      <View className="flex-1 px-4">
        <Text className="text-white font-semibold text-lg mb-3">
          Available Times
          <Text className="text-white/60 font-normal"> · {formatCurrency(hourlyRateCents)}/hour</Text>
        </Text>

        {availableSlots.length === 0 ? (
          <View className="flex-1 items-center justify-center py-12">
            <Clock size={48} color="rgba(255,255,255,0.3)" />
            <Text className="text-white/50 text-center mt-4">
              No available times on this date.{'\n'}Please select another date.
            </Text>
          </View>
        ) : (
          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            <View className="flex-row flex-wrap gap-2 pb-20">
              {availableSlots.map((slot) => {
                const isSelected = selectedSlot === slot.time;
                return (
                  <Pressable
                    key={slot.time}
                    onPress={() => setSelectedSlot(slot.time)}
                    className={`
                      px-5 py-3 rounded-xl
                      ${isSelected ? 'bg-primary-600' : 'bg-background-tertiary'}
                    `}
                  >
                    <Text className={`font-medium ${isSelected ? 'text-white' : 'text-white/80'}`}>
                      {formatTime(slot.time)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>

      {/* Confirm Button */}
      {selectedSlot && (
        <View className="px-4 pb-6 pt-4 bg-background-primary">
          <Button
            variant="primary"
            size="lg"
            onPress={handleConfirm}
            loading={loading}
          >
            Book for {formatCurrency(hourlyRateCents)}
          </Button>
        </View>
      )}
    </View>
  );
}

