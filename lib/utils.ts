import { format, addDays, startOfWeek, parse, isAfter, isBefore, addMinutes } from 'date-fns';
import { formatInTimeZone, toZonedTime } from 'date-fns-tz';
import type { TimeSlot, Availability, Booking, CalendarEvent } from '@/types/database';

// Time slot configuration
export const SLOT_DURATION_MINUTES = 60;
export const DAY_START_HOUR = 8; // 8 AM
export const DAY_END_HOUR = 20; // 8 PM

// Days of week mapping
export const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/**
 * Generate time slots for a day
 */
export function generateTimeSlots(
  date: Date,
  availability: Availability[],
  bookings: Booking[],
  externalEvents: CalendarEvent[],
  timezone: string
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const dayOfWeek = date.getDay();

  // Get availability for this day
  const dayAvailability = availability.filter(a => a.day_of_week === dayOfWeek && a.is_available);

  for (let hour = DAY_START_HOUR; hour < DAY_END_HOUR; hour++) {
    const timeString = `${hour.toString().padStart(2, '0')}:00`;
    
    // Check if slot is within available hours
    const isInAvailableWindow = dayAvailability.some(a => {
      // Handle both "HH:mm" and "HH:mm:ss" formats from database
      const startTimeStr = (a.start_time || '09:00').substring(0, 5);
      const endTimeStr = (a.end_time || '17:00').substring(0, 5);
      
      const slotTime = parse(timeString, 'HH:mm', new Date());
      const startTime = parse(startTimeStr, 'HH:mm', new Date());
      const endTime = parse(endTimeStr, 'HH:mm', new Date());
      
      // Check if this slot is in blocked_slots
      const blockedSlots = (a.blocked_slots || []).map((s: string) => s.substring(0, 5));
      if (blockedSlots.includes(timeString)) return false;
      
      return !isBefore(slotTime, startTime) && isBefore(slotTime, endTime);
    });

    // Check if slot is already booked
    const slotStart = new Date(date);
    slotStart.setHours(hour, 0, 0, 0);
    const slotEnd = addMinutes(slotStart, SLOT_DURATION_MINUTES);

    const isBooked = bookings.some(b => {
      const bookingStart = new Date(b.start_time);
      const bookingEnd = new Date(b.end_time);
      return (
        (isAfter(slotStart, bookingStart) || slotStart.getTime() === bookingStart.getTime()) &&
        isBefore(slotStart, bookingEnd)
      );
    });

    // Check if slot conflicts with external calendar event
    const hasExternalConflict = externalEvents.some(e => {
      const eventStart = new Date(e.start_time);
      const eventEnd = new Date(e.end_time);
      return (
        (isAfter(slotStart, eventStart) || slotStart.getTime() === eventStart.getTime()) &&
        isBefore(slotStart, eventEnd)
      );
    });

    slots.push({
      time: timeString,
      available: isInAvailableWindow && !isBooked && !hasExternalConflict,
      booked: isBooked,
      externalBusy: hasExternalConflict,
    });
  }

  return slots;
}

/**
 * Get the week dates starting from a given date
 */
export function getWeekDates(startDate: Date): Date[] {
  const start = startOfWeek(startDate, { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * Format currency from cents
 */
export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

/**
 * Format time for display
 */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'MMM d, yyyy');
}

/**
 * Format date and time for display
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'MMM d, yyyy h:mm a');
}

/**
 * Generate a shareable booking link
 */
export function generateBookingLink(username: string): string {
  // In production, this would be your actual domain
  const baseUrl = process.env.EXPO_PUBLIC_APP_URL || 'https://hourglass.app';
  return `${baseUrl}/book/${username}`;
}

/**
 * Calculate earnings from bookings
 */
export function calculateEarnings(bookings: Booking[]): {
  total: number;
  thisMonth: number;
  thisWeek: number;
} {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfWeekDate = startOfWeek(now, { weekStartsOn: 0 });

  const completedBookings = bookings.filter(b => b.status === 'completed' || b.status === 'confirmed');

  return {
    total: completedBookings.reduce((sum, b) => sum + b.amount_cents, 0),
    thisMonth: completedBookings
      .filter(b => new Date(b.created_at) >= startOfMonth)
      .reduce((sum, b) => sum + b.amount_cents, 0),
    thisWeek: completedBookings
      .filter(b => new Date(b.created_at) >= startOfWeekDate)
      .reduce((sum, b) => sum + b.amount_cents, 0),
  };
}

/**
 * Get user's timezone
 */
export function getUserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Validate username format
 */
export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_-]{3,20}$/.test(username);
}

