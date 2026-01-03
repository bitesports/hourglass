import { View, Text, ScrollView, Pressable } from 'react-native';
import { useState, useMemo } from 'react';
import { format, addWeeks, subWeeks } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { getWeekDates, DAYS_SHORT, DAY_START_HOUR, DAY_END_HOUR, formatTime, formatCurrency } from '@/lib/utils';
import type { Availability, Booking, CalendarEvent } from '@/types/database';

interface WeeklyCalendarProps {
  availability: Availability[];
  bookings?: Booking[];
  externalEvents?: CalendarEvent[];
  onSlotPress?: (dayOfWeek: number, time: string, status: string) => void;
  editable?: boolean;
  selectedDate?: Date;
  onDateChange?: (date: Date) => void;
  defaultRateCents?: number;
  showPrices?: boolean;
}

const TIME_SLOTS = Array.from(
  { length: DAY_END_HOUR - DAY_START_HOUR },
  (_, i) => `${(DAY_START_HOUR + i).toString().padStart(2, '0')}:00`
);

export function WeeklyCalendar({
  availability,
  bookings = [],
  externalEvents = [],
  onSlotPress,
  editable = true,
  selectedDate = new Date(),
  onDateChange,
  defaultRateCents = 5000,
  showPrices = true,
}: WeeklyCalendarProps) {
  const [currentWeekStart, setCurrentWeekStart] = useState(selectedDate);
  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);

  const goToPreviousWeek = () => {
    const newDate = subWeeks(currentWeekStart, 1);
    setCurrentWeekStart(newDate);
    onDateChange?.(newDate);
  };

  const goToNextWeek = () => {
    const newDate = addWeeks(currentWeekStart, 1);
    setCurrentWeekStart(newDate);
    onDateChange?.(newDate);
  };

  const getSlotStatus = (dayOfWeek: number, time: string) => {
    const dayAvail = availability.find(a => a.day_of_week === dayOfWeek);
    if (!dayAvail || !dayAvail.is_available) return 'unavailable';

    // Check if time is within available hours
    const [slotHour] = time.split(':').map(Number);
    // Handle both "HH:mm" and "HH:mm:ss" formats from database
    const [startHour] = (dayAvail.start_time || '09:00').split(':').map(Number);
    const [endHour] = (dayAvail.end_time || '17:00').split(':').map(Number);

    if (slotHour < startHour || slotHour >= endHour) return 'unavailable';

    // Check if this specific slot is blocked
    // Handle both "HH:mm" and "HH:mm:ss" formats in blocked_slots
    const blockedSlots = (dayAvail.blocked_slots || []).map(s => s.substring(0, 5));
    if (blockedSlots.includes(time)) return 'blocked';

    // Check if booked
    const date = weekDates[dayOfWeek];
    const slotStart = new Date(date);
    slotStart.setHours(slotHour, 0, 0, 0);

    const isBooked = bookings.some(b => {
      const bookingStart = new Date(b.start_time);
      return (
        bookingStart.toDateString() === slotStart.toDateString() &&
        bookingStart.getHours() === slotHour
      );
    });

    if (isBooked) return 'booked';

    // Check external calendar conflicts
    const hasConflict = externalEvents.some(e => {
      const eventStart = new Date(e.start_time);
      const eventEnd = new Date(e.end_time);
      const slotEnd = new Date(slotStart);
      slotEnd.setHours(slotHour + 1);
      return slotStart < eventEnd && slotEnd > eventStart;
    });

    if (hasConflict) return 'external';

    return 'available';
  };

  const getSlotPrice = (dayOfWeek: number, time: string): number | null => {
    const dayAvail = availability.find(a => a.day_of_week === dayOfWeek);
    if (!dayAvail) return null;
    
    const slotRates = dayAvail.slot_rates || {};
    return slotRates[time] || null;
  };

  const getSlotStyle = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-500/30 border-green-500';
      case 'booked':
        return 'bg-primary-500/30 border-primary-500';
      case 'external':
        return 'bg-amber-500/30 border-amber-500';
      case 'blocked':
        return 'bg-red-500/20 border-red-500/50';
      default:
        return 'bg-background-tertiary/50 border-transparent';
    }
  };

  return (
    <View className="flex-1">
      {/* Week Navigation */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-background-secondary">
        <Pressable onPress={goToPreviousWeek} className="p-2">
          <ChevronLeft size={24} color="white" />
        </Pressable>
        <Text className="text-white font-semibold text-lg">
          {format(weekDates[0], 'MMM d')} - {format(weekDates[6], 'MMM d, yyyy')}
        </Text>
        <Pressable onPress={goToNextWeek} className="p-2">
          <ChevronRight size={24} color="white" />
        </Pressable>
      </View>

      {/* Day Headers */}
      <View className="flex-row border-b border-white/10">
        <View className="w-16" />
        {weekDates.map((date, index) => (
          <View key={index} className="flex-1 items-center py-2">
            <Text className="text-white/60 text-xs">{DAYS_SHORT[index]}</Text>
            <Text className="text-white font-medium">{format(date, 'd')}</Text>
          </View>
        ))}
      </View>

      {/* Time Grid */}
      <ScrollView className="flex-1">
        {TIME_SLOTS.map((time) => (
          <View key={time} className="flex-row border-b border-white/5">
            {/* Time Label */}
            <View className="w-16 py-4 pr-2 items-end justify-center">
              <Text className="text-white/40 text-xs">{formatTime(time)}</Text>
            </View>

            {/* Day Slots */}
            {weekDates.map((date, dayIndex) => {
              const status = getSlotStatus(dayIndex, time);
              const customPrice = getSlotPrice(dayIndex, time);
              const hasCustomPrice = customPrice !== null;
              
              return (
                <Pressable
                  key={dayIndex}
                  className={`flex-1 m-0.5 h-12 rounded-lg border ${getSlotStyle(status)}`}
                  onPress={() => {
                    console.log('Pressable onPress:', { dayIndex, time, status, editable });
                    if (editable && onSlotPress) {
                      onSlotPress(dayIndex, time, status);
                    }
                  }}
                  disabled={!editable}
                >
                  {status === 'available' && showPrices && (
                    <View className="flex-1 items-center justify-center">
                      <Text className={`text-xs ${hasCustomPrice ? 'text-primary-400 font-semibold' : 'text-green-400/70'}`}>
                        {formatCurrency(customPrice || defaultRateCents)}
                      </Text>
                    </View>
                  )}
                  {status === 'booked' && (
                    <View className="flex-1 items-center justify-center">
                      <Text className="text-primary-400 text-xs">Booked</Text>
                    </View>
                  )}
                  {status === 'external' && (
                    <View className="flex-1 items-center justify-center">
                      <Text className="text-amber-400 text-xs">Busy</Text>
                    </View>
                  )}
                  {status === 'blocked' && (
                    <View className="flex-1 items-center justify-center">
                      <Text className="text-red-400 text-xs">Blocked</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      {/* Legend */}
      <View className="flex-row flex-wrap justify-center gap-3 py-3 px-2 bg-background-secondary">
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded bg-green-500/30 border border-green-500 mr-1" />
          <Text className="text-white/60 text-xs">Available</Text>
        </View>
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded bg-red-500/20 border border-red-500/50 mr-1" />
          <Text className="text-white/60 text-xs">Blocked</Text>
        </View>
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded bg-primary-500/30 border border-primary-500 mr-1" />
          <Text className="text-white/60 text-xs">Booked</Text>
        </View>
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded bg-amber-500/30 border border-amber-500 mr-1" />
          <Text className="text-white/60 text-xs">Busy</Text>
        </View>
      </View>
    </View>
  );
}

