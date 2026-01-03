import { View, Text, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useMemo } from 'react';
import { useLocalSearchParams, Stack, router } from 'expo-router';
import { addDays } from 'date-fns';
import * as WebBrowser from 'expo-web-browser';
import { usePublicProfile } from '@/hooks/useProfile';
import { usePublicAvailability } from '@/hooks/useAvailability';
import { useHostBookings, createBooking } from '@/hooks/useBookings';
import { TimeSlotPicker } from '@/components/calendar/TimeSlotPicker';
import { BookingForm } from '@/components/booking/BookingForm';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils';
import { createCheckoutSession } from '@/lib/stripe';

type BookingStep = 'select-time' | 'enter-details' | 'payment' | 'confirmation';

export default function PublicBookingScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { profile, loading: profileLoading, error: profileError } = usePublicProfile(username);
  const { availability, loading: availabilityLoading } = usePublicAvailability(profile?.id);
  
  const startDate = useMemo(() => new Date(), []);
  const endDate = useMemo(() => addDays(startDate, 30), [startDate]);
  const { bookings: hostBookings, loading: bookingsLoading } = useHostBookings(
    profile?.id,
    startDate,
    endDate
  );

  const [step, setStep] = useState<BookingStep>('select-time');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedStartTime, setSelectedStartTime] = useState<string | null>(null);
  const [selectedEndTime, setSelectedEndTime] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loading = profileLoading || availabilityLoading || bookingsLoading;

  // Debug logging
  console.log('Public booking page debug:', {
    username,
    profileId: profile?.id,
    availabilityCount: availability.length,
    availability: availability.map(a => ({
      day: a.day_of_week,
      available: a.is_available,
      start: a.start_time,
      end: a.end_time,
    })),
  });

  const handleSlotSelect = (date: Date, startTime: string, endTime: string) => {
    setSelectedDate(date);
    setSelectedStartTime(startTime);
    setSelectedEndTime(endTime);
    setStep('enter-details');
  };

  const handleFormSubmit = async (data: { clientName: string; clientEmail: string; notes?: string }) => {
    if (!profile || !selectedDate || !selectedStartTime || !selectedEndTime) return;

    setSubmitting(true);
    try {
      // Create booking start and end timestamps
      const bookingStart = new Date(selectedDate);
      const [startHour, startMinute] = selectedStartTime.split(':').map(Number);
      bookingStart.setHours(startHour, startMinute, 0, 0);

      const bookingEnd = new Date(selectedDate);
      const [endHour, endMinute] = selectedEndTime.split(':').map(Number);
      bookingEnd.setHours(endHour, endMinute, 0, 0);

      // Create Stripe Checkout session
      const checkoutResult = await createCheckoutSession({
        hostId: profile.id,
        clientEmail: data.clientEmail,
        clientName: data.clientName,
        startTime: bookingStart.toISOString(),
        endTime: bookingEnd.toISOString(),
        amountCents: profile.hourly_rate_cents,
      });

      if (checkoutResult?.url) {
        // Open Stripe Checkout in browser
        const result = await WebBrowser.openBrowserAsync(checkoutResult.url);
        
        // After checkout, show confirmation
        // In production, you'd verify payment status via webhook
        setStep('confirmation');
      } else {
        // If Stripe is not set up, create a pending booking
        const { data: booking, error } = await createBooking({
          hostId: profile.id,
          clientEmail: data.clientEmail,
          clientName: data.clientName,
          startTime: bookingStart.toISOString(),
          endTime: bookingEnd.toISOString(),
          amountCents: profile.hourly_rate_cents,
        });

        if (error) throw new Error(error);
        setStep('confirmation');
      }
    } catch (error) {
      console.error('Booking error:', error);
      Alert.alert('Booking Failed', 'There was an error processing your booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-background-primary items-center justify-center">
        <ActivityIndicator size="large" color="#3b82f6" />
      </SafeAreaView>
    );
  }

  if (profileError || !profile) {
    return (
      <SafeAreaView className="flex-1 bg-background-primary items-center justify-center px-6">
        <Text className="text-white text-xl font-semibold mb-2">Profile Not Found</Text>
        <Text className="text-white/60 text-center">
          This booking page doesn't exist or is not available.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: `Book with ${profile.full_name || username}`,
        }}
      />
      
      <SafeAreaView className="flex-1 bg-background-primary" edges={['bottom']}>
        {/* Host Profile Header */}
        <View className="px-4 py-4 border-b border-white/10">
          <View className="flex-row items-center">
            <Avatar source={profile.avatar_url} name={profile.full_name} size="lg" />
            <View className="flex-1 ml-4">
              <Text className="text-white font-semibold text-lg">{profile.full_name}</Text>
              <Text className="text-white/60">@{profile.username}</Text>
            </View>
            <View className="items-end">
              <Text className="text-accent-400 font-bold text-xl">
                {formatCurrency(profile.hourly_rate_cents)}
              </Text>
              <Text className="text-white/40 text-sm">per hour</Text>
            </View>
          </View>
          {profile.bio && (
            <Text className="text-white/70 mt-3">{profile.bio}</Text>
          )}
        </View>

        {/* Step Content */}
        {step === 'select-time' && (
          <TimeSlotPicker
            availability={availability}
            bookings={hostBookings}
            hourlyRateCents={profile.hourly_rate_cents}
            timezone={profile.timezone}
            onSlotSelect={handleSlotSelect}
          />
        )}

        {step === 'enter-details' && selectedDate && selectedStartTime && selectedEndTime && (
          <BookingForm
            hostName={profile.full_name || profile.username || 'Host'}
            date={selectedDate}
            startTime={selectedStartTime}
            endTime={selectedEndTime}
            hourlyRateCents={profile.hourly_rate_cents}
            onSubmit={handleFormSubmit}
            loading={submitting}
          />
        )}

        {step === 'confirmation' && (
          <View className="flex-1 items-center justify-center px-6">
            <View className="w-20 h-20 rounded-full bg-green-500/20 items-center justify-center mb-6">
              <Text className="text-5xl">✓</Text>
            </View>
            <Text className="text-white text-2xl font-bold mb-2 text-center">
              Booking Confirmed!
            </Text>
            <Text className="text-white/60 text-center mb-8">
              You'll receive a confirmation email with meeting details shortly.
            </Text>
            <Card className="w-full mb-6">
              <View className="flex-row justify-between py-2">
                <Text className="text-white/60">Host</Text>
                <Text className="text-white font-medium">{profile.full_name}</Text>
              </View>
              <View className="flex-row justify-between py-2 border-t border-white/10">
                <Text className="text-white/60">Amount Paid</Text>
                <Text className="text-accent-400 font-bold">
                  {formatCurrency(profile.hourly_rate_cents)}
                </Text>
              </View>
            </Card>
          </View>
        )}
      </SafeAreaView>
    </>
  );
}

