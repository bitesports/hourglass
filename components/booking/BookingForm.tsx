import { View, Text, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useState } from 'react';
import { User, Mail, MessageSquare } from 'lucide-react-native';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatTime, formatDate } from '@/lib/utils';

interface BookingFormProps {
  hostName: string;
  date: Date;
  startTime: string;
  endTime: string;
  hourlyRateCents: number;
  onSubmit: (data: { clientName: string; clientEmail: string; notes?: string }) => void;
  loading?: boolean;
}

export function BookingForm({
  hostName,
  date,
  startTime,
  endTime,
  hourlyRateCents,
  onSubmit,
  loading,
}: BookingFormProps) {
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!clientName.trim()) {
      newErrors.clientName = 'Name is required';
    }

    if (!clientEmail.trim()) {
      newErrors.clientEmail = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
      newErrors.clientEmail = 'Please enter a valid email';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onSubmit({
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim().toLowerCase(),
        notes: notes.trim() || undefined,
      });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        {/* Booking Summary */}
        <Card variant="elevated" className="mb-6">
          <Text className="text-white/60 text-sm mb-1">Booking with</Text>
          <Text className="text-white font-semibold text-xl mb-4">{hostName}</Text>
          
          <View className="flex-row justify-between py-2 border-t border-white/10">
            <Text className="text-white/60">Date</Text>
            <Text className="text-white font-medium">{formatDate(date)}</Text>
          </View>
          <View className="flex-row justify-between py-2 border-t border-white/10">
            <Text className="text-white/60">Time</Text>
            <Text className="text-white font-medium">
              {formatTime(startTime)} - {formatTime(endTime)}
            </Text>
          </View>
          <View className="flex-row justify-between py-2 border-t border-white/10">
            <Text className="text-white/60">Duration</Text>
            <Text className="text-white font-medium">1 hour</Text>
          </View>
          <View className="flex-row justify-between py-2 border-t border-b border-white/10">
            <Text className="text-white font-semibold">Total</Text>
            <Text className="text-accent-400 font-bold text-lg">
              {formatCurrency(hourlyRateCents)}
            </Text>
          </View>
        </Card>

        {/* Form Fields */}
        <View className="gap-4 mb-6">
          <Input
            label="Your Name"
            placeholder="John Doe"
            value={clientName}
            onChangeText={setClientName}
            error={errors.clientName}
            leftIcon={<User size={20} color="rgba(255,255,255,0.4)" />}
            autoCapitalize="words"
          />

          <Input
            label="Email Address"
            placeholder="john@example.com"
            value={clientEmail}
            onChangeText={setClientEmail}
            error={errors.clientEmail}
            leftIcon={<Mail size={20} color="rgba(255,255,255,0.4)" />}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Input
            label="Notes (optional)"
            placeholder="Anything you'd like to discuss?"
            value={notes}
            onChangeText={setNotes}
            leftIcon={<MessageSquare size={20} color="rgba(255,255,255,0.4)" />}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Submit Button */}
        <Button
          variant="primary"
          size="lg"
          onPress={handleSubmit}
          loading={loading}
          className="mb-8"
        >
          Continue to Payment
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

