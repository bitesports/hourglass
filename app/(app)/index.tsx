import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Share2, DollarSign, Calendar, Users, TrendingUp, Copy, ExternalLink } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useBookings } from '@/hooks/useBookings';
import { Card, PressableCard } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { BookingCard } from '@/components/booking/BookingCard';
import { formatCurrency, generateBookingLink, calculateEarnings } from '@/lib/utils';

export default function DashboardScreen() {
  const { user } = useAuth();
  const { profile, loading: profileLoading, refetch: refetchProfile } = useProfile(user?.id);
  const { bookings, getUpcomingBookings, loading: bookingsLoading } = useBookings(user?.id);
  const [copied, setCopied] = useState(false);

  // Refresh profile when tab becomes focused
  useFocusEffect(
    useCallback(() => {
      refetchProfile();
    }, [refetchProfile])
  );

  const upcomingBookings = getUpcomingBookings();
  const earnings = calculateEarnings(bookings);
  const bookingLink = profile?.username ? generateBookingLink(profile.username) : null;

  const copyBookingLink = async () => {
    if (bookingLink) {
      await Clipboard.setStringAsync(bookingLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareBookingLink = async () => {
    if (bookingLink) {
      try {
        // Copy to clipboard and show alert as fallback
        await Clipboard.setStringAsync(bookingLink);
        Alert.alert(
          'Share Your Link',
          `Your booking link has been copied!\n\n${bookingLink}\n\nPaste it anywhere to share.`,
          [{ text: 'OK' }]
        );
      } catch (error) {
        console.error('Error sharing:', error);
        Alert.alert('Error', 'Failed to copy link. Please try again.');
      }
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background-primary">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-4 pt-4 pb-6">
          <View className="flex-row items-center justify-between mb-2">
            <View>
              <Text className="text-white/60">Welcome back,</Text>
              <Text className="text-2xl font-bold text-white">
                {profile?.full_name || 'There'}
              </Text>
            </View>
            <Pressable 
              onPress={() => {
                if (profile?.username && profile?.onboarding_complete) {
                  router.push(`/book/${profile.username}`);
                } else {
                  router.push('/(app)/profile');
                }
              }}
            >
              <Avatar source={profile?.avatar_url} name={profile?.full_name} size="lg" />
            </Pressable>
          </View>
        </View>

        {/* Share Booking Link */}
        {profile?.username && profile?.onboarding_complete && (
          <View className="px-4 mb-6">
            <Card variant="elevated" className="bg-gradient-to-r from-primary-600 to-primary-700">
              <View className="flex-row items-center mb-3">
                <Share2 size={20} color="white" />
                <Text className="text-white font-semibold ml-2">Your Booking Link</Text>
              </View>
              <Pressable
                onPress={copyBookingLink}
                className="bg-white/10 rounded-xl px-4 py-3 flex-row items-center justify-between mb-3"
              >
                <Text className="text-white/80 flex-1" numberOfLines={1}>
                  {bookingLink}
                </Text>
                <Copy size={18} color={copied ? '#22c55e' : 'white'} />
              </Pressable>
              <View className="flex-row gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={copyBookingLink}
                  className="flex-1"
                >
                  {copied ? 'Copied!' : 'Copy Link'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onPress={shareBookingLink}
                  icon={<ExternalLink size={16} color="#3b82f6" />}
                  className="flex-1"
                >
                  Share
                </Button>
              </View>
            </Card>
          </View>
        )}

        {/* Onboarding Prompt */}
        {profile && !profile.onboarding_complete && (
          <View className="px-4 mb-6">
            <Card variant="elevated" className="border-2 border-accent-500">
              <Text className="text-white font-semibold text-lg mb-2">Complete Your Profile</Text>
              <Text className="text-white/60 mb-4">
                Set up your profile and availability to start receiving bookings.
              </Text>
              <Button 
                variant="secondary" 
                size="md"
                onPress={() => router.push('/(app)/profile')}
              >
                Complete Setup
              </Button>
            </Card>
          </View>
        )}

        {/* Stats Cards */}
        <View className="px-4 mb-6">
          <Text className="text-white font-semibold text-lg mb-3">Earnings</Text>
          <View className="flex-row gap-3">
            <Card className="flex-1">
              <View className="flex-row items-center mb-2">
                <View className="w-8 h-8 rounded-full bg-green-500/20 items-center justify-center">
                  <DollarSign size={16} color="#22c55e" />
                </View>
              </View>
              <Text className="text-white/60 text-sm">This Week</Text>
              <Text className="text-white text-xl font-bold">
                {formatCurrency(earnings.thisWeek)}
              </Text>
            </Card>
            <Card className="flex-1">
              <View className="flex-row items-center mb-2">
                <View className="w-8 h-8 rounded-full bg-primary-500/20 items-center justify-center">
                  <TrendingUp size={16} color="#3b82f6" />
                </View>
              </View>
              <Text className="text-white/60 text-sm">This Month</Text>
              <Text className="text-white text-xl font-bold">
                {formatCurrency(earnings.thisMonth)}
              </Text>
            </Card>
          </View>
        </View>

        {/* Quick Stats */}
        <View className="px-4 mb-6">
          <View className="flex-row gap-3">
            <Card className="flex-1 flex-row items-center">
              <View className="w-10 h-10 rounded-full bg-accent-500/20 items-center justify-center mr-3">
                <Calendar size={20} color="#f59e0b" />
              </View>
              <View>
                <Text className="text-white text-2xl font-bold">{upcomingBookings.length}</Text>
                <Text className="text-white/60 text-xs">Upcoming</Text>
              </View>
            </Card>
            <Card className="flex-1 flex-row items-center">
              <View className="w-10 h-10 rounded-full bg-green-500/20 items-center justify-center mr-3">
                <Users size={20} color="#22c55e" />
              </View>
              <View>
                <Text className="text-white text-2xl font-bold">{bookings.length}</Text>
                <Text className="text-white/60 text-xs">Total Bookings</Text>
              </View>
            </Card>
          </View>
        </View>

        {/* Upcoming Bookings */}
        <View className="px-4 pb-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-white font-semibold text-lg">Upcoming Bookings</Text>
            {upcomingBookings.length > 0 && (
              <Pressable>
                <Text className="text-primary-400">View All</Text>
              </Pressable>
            )}
          </View>

          {upcomingBookings.length === 0 ? (
            <Card variant="outlined" className="items-center py-8">
              <Calendar size={40} color="rgba(255,255,255,0.3)" />
              <Text className="text-white/50 mt-3 text-center">
                No upcoming bookings yet.{'\n'}Share your link to get started!
              </Text>
            </Card>
          ) : (
            upcomingBookings.slice(0, 3).map((booking) => (
              <BookingCard key={booking.id} booking={booking} showActions={false} />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

