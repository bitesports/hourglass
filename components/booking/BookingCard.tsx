import { View, Text, Pressable, Linking } from 'react-native';
import { Calendar, Clock, User, Mail, Video, ExternalLink } from 'lucide-react-native';
import { format } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/utils';
import type { Booking } from '@/types/database';

interface BookingCardProps {
  booking: Booking;
  onCancel?: () => void;
  onAddMeetingLink?: () => void;
  showActions?: boolean;
}

const statusVariants: Record<Booking['status'], 'success' | 'warning' | 'danger' | 'info'> = {
  confirmed: 'success',
  pending: 'warning',
  cancelled: 'danger',
  completed: 'info',
};

const statusLabels: Record<Booking['status'], string> = {
  confirmed: 'Confirmed',
  pending: 'Pending',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

export function BookingCard({
  booking,
  onCancel,
  onAddMeetingLink,
  showActions = true,
}: BookingCardProps) {
  const startDate = new Date(booking.start_time);
  const endDate = new Date(booking.end_time);
  const isPast = endDate < new Date();
  const canCancel = !isPast && booking.status !== 'cancelled';

  const openMeetingLink = () => {
    if (booking.meeting_link) {
      Linking.openURL(booking.meeting_link);
    }
  };

  return (
    <Card variant="default" className="mb-3">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-3">
        <Badge variant={statusVariants[booking.status]}>
          {statusLabels[booking.status]}
        </Badge>
        <Text className="text-accent-400 font-semibold">
          {formatCurrency(booking.amount_cents)}
        </Text>
      </View>

      {/* Client Info */}
      <View className="flex-row items-center mb-2">
        <User size={16} color="rgba(255,255,255,0.5)" />
        <Text className="text-white font-medium ml-2">{booking.client_name}</Text>
      </View>
      <View className="flex-row items-center mb-3">
        <Mail size={16} color="rgba(255,255,255,0.5)" />
        <Text className="text-white/60 ml-2">{booking.client_email}</Text>
      </View>

      {/* Date & Time */}
      <View className="flex-row items-center mb-2">
        <Calendar size={16} color="rgba(255,255,255,0.5)" />
        <Text className="text-white/80 ml-2">{format(startDate, 'EEEE, MMMM d, yyyy')}</Text>
      </View>
      <View className="flex-row items-center mb-3">
        <Clock size={16} color="rgba(255,255,255,0.5)" />
        <Text className="text-white/80 ml-2">
          {format(startDate, 'h:mm a')} - {format(endDate, 'h:mm a')}
        </Text>
      </View>

      {/* Meeting Link */}
      {booking.meeting_link && (
        <Pressable
          onPress={openMeetingLink}
          className="flex-row items-center bg-primary-500/20 rounded-lg px-3 py-2 mb-3"
        >
          <Video size={16} color="#3b82f6" />
          <Text className="text-primary-400 ml-2 flex-1">Join Meeting</Text>
          <ExternalLink size={14} color="#3b82f6" />
        </Pressable>
      )}

      {/* Actions */}
      {showActions && booking.status !== 'cancelled' && (
        <View className="flex-row gap-2 mt-2 pt-3 border-t border-white/10">
          {!booking.meeting_link && !isPast && (
            <Button
              variant="outline"
              size="sm"
              onPress={onAddMeetingLink}
              icon={<Video size={16} color="#3b82f6" />}
              className="flex-1"
            >
              Add Meeting Link
            </Button>
          )}
          {canCancel && (
            <Button
              variant="ghost"
              size="sm"
              onPress={onCancel}
              className="flex-1"
            >
              <Text className="text-red-400">Cancel</Text>
            </Button>
          )}
        </View>
      )}
    </Card>
  );
}

