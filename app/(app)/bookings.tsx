import { View, Text, ScrollView, ActivityIndicator, Alert, Pressable, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useMemo } from 'react';
import { Calendar, Clock, Search, X, Video, Link } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuth';
import { useBookings } from '@/hooks/useBookings';
import { BookingCard } from '@/components/booking/BookingCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';

type TabType = 'upcoming' | 'past';

export default function BookingsScreen() {
  const { user } = useAuth();
  const { 
    bookings, 
    loading, 
    getUpcomingBookings, 
    getPastBookings,
    updateBooking,
    cancelBooking 
  } = useBookings(user?.id);
  
  const [activeTab, setActiveTab] = useState<TabType>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');
  const [meetingLinkModal, setMeetingLinkModal] = useState<{ visible: boolean; bookingId: string | null }>({
    visible: false,
    bookingId: null,
  });
  const [meetingLink, setMeetingLink] = useState('');

  const upcomingBookings = useMemo(() => getUpcomingBookings(), [bookings]);
  const pastBookings = useMemo(() => getPastBookings(), [bookings]);

  const displayedBookings = activeTab === 'upcoming' ? upcomingBookings : pastBookings;

  const filteredBookings = useMemo(() => {
    if (!searchQuery.trim()) return displayedBookings;
    
    const query = searchQuery.toLowerCase();
    return displayedBookings.filter(
      b => 
        b.client_name.toLowerCase().includes(query) ||
        b.client_email.toLowerCase().includes(query)
    );
  }, [displayedBookings, searchQuery]);

  const handleCancelBooking = (bookingId: string, clientName: string) => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel the booking with ${clientName}?`,
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, Cancel', 
          style: 'destructive',
          onPress: async () => {
            const { error } = await cancelBooking(bookingId);
            if (error) {
              Alert.alert('Error', 'Failed to cancel booking. Please try again.');
            }
          }
        },
      ]
    );
  };

  const handleAddMeetingLink = (bookingId: string) => {
    setMeetingLink('');
    setMeetingLinkModal({ visible: true, bookingId });
  };

  const saveMeetingLink = async () => {
    if (!meetingLinkModal.bookingId || !meetingLink.trim()) return;

    const { error } = await updateBooking(meetingLinkModal.bookingId, {
      meeting_link: meetingLink.trim(),
    });

    if (error) {
      Alert.alert('Error', 'Failed to save meeting link. Please try again.');
    } else {
      setMeetingLinkModal({ visible: false, bookingId: null });
      setMeetingLink('');
    }
  };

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
        <Text className="text-2xl font-bold text-white mb-1">Bookings</Text>
        <Text className="text-white/60">Manage your appointments</Text>
      </View>

      {/* Tabs */}
      <View className="flex-row px-4 mb-4">
        <Pressable
          onPress={() => setActiveTab('upcoming')}
          className={`flex-1 py-3 rounded-l-xl items-center ${
            activeTab === 'upcoming' ? 'bg-primary-600' : 'bg-background-tertiary'
          }`}
        >
          <Text className={`font-medium ${activeTab === 'upcoming' ? 'text-white' : 'text-white/60'}`}>
            Upcoming ({upcomingBookings.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('past')}
          className={`flex-1 py-3 rounded-r-xl items-center ${
            activeTab === 'past' ? 'bg-primary-600' : 'bg-background-tertiary'
          }`}
        >
          <Text className={`font-medium ${activeTab === 'past' ? 'text-white' : 'text-white/60'}`}>
            Past ({pastBookings.length})
          </Text>
        </Pressable>
      </View>

      {/* Search */}
      {displayedBookings.length > 0 && (
        <View className="px-4 mb-4">
          <Input
            placeholder="Search by name or email..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftIcon={<Search size={20} color="rgba(255,255,255,0.4)" />}
            rightIcon={
              searchQuery ? (
                <Pressable onPress={() => setSearchQuery('')}>
                  <X size={20} color="rgba(255,255,255,0.4)" />
                </Pressable>
              ) : undefined
            }
          />
        </View>
      )}

      {/* Bookings List */}
      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        {filteredBookings.length === 0 ? (
          <Card variant="outlined" className="items-center py-12 mt-4">
            {activeTab === 'upcoming' ? (
              <>
                <Calendar size={48} color="rgba(255,255,255,0.3)" />
                <Text className="text-white/50 mt-4 text-center text-lg">
                  No upcoming bookings
                </Text>
                <Text className="text-white/40 text-center mt-1">
                  Share your booking link to get started
                </Text>
              </>
            ) : (
              <>
                <Clock size={48} color="rgba(255,255,255,0.3)" />
                <Text className="text-white/50 mt-4 text-center text-lg">
                  No past bookings
                </Text>
              </>
            )}
          </Card>
        ) : (
          <>
            {filteredBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onCancel={() => handleCancelBooking(booking.id, booking.client_name)}
                onAddMeetingLink={() => handleAddMeetingLink(booking.id)}
                showActions={activeTab === 'upcoming'}
              />
            ))}
            <View className="h-20" />
          </>
        )}
      </ScrollView>

      {/* Meeting Link Modal */}
      <Modal
        visible={meetingLinkModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setMeetingLinkModal({ visible: false, bookingId: null })}
      >
        <View className="flex-1 bg-black/60 items-center justify-center px-6">
          <Card variant="elevated" className="w-full max-w-md">
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-10 rounded-full bg-primary-500/20 items-center justify-center mr-3">
                <Video size={20} color="#3b82f6" />
              </View>
              <Text className="text-white font-semibold text-lg">Add Meeting Link</Text>
            </View>

            <Input
              placeholder="https://zoom.us/j/... or meet.google.com/..."
              value={meetingLink}
              onChangeText={setMeetingLink}
              leftIcon={<Link size={20} color="rgba(255,255,255,0.4)" />}
              autoCapitalize="none"
              keyboardType="url"
            />

            <View className="flex-row gap-3 mt-4">
              <Button
                variant="ghost"
                size="md"
                onPress={() => setMeetingLinkModal({ visible: false, bookingId: null })}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onPress={saveMeetingLink}
                className="flex-1"
              >
                Save
              </Button>
            </View>
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

