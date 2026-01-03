import * as Calendar from 'expo-calendar';
import { Platform } from 'react-native';
import { addDays } from 'date-fns';
import type { CalendarEvent } from '@/types/database';

/**
 * Request calendar permissions
 */
export async function requestCalendarPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    // Web doesn't support device calendar access
    return false;
  }

  const { status } = await Calendar.requestCalendarPermissionsAsync();
  return status === 'granted';
}

/**
 * Get all available calendars on the device
 */
export async function getDeviceCalendars(): Promise<Calendar.Calendar[]> {
  if (Platform.OS === 'web') {
    return [];
  }

  try {
    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    return calendars;
  } catch (error) {
    console.error('Error getting calendars:', error);
    return [];
  }
}

/**
 * Fetch events from device calendars (includes synced Google/Apple calendars)
 */
export async function fetchDeviceCalendarEvents(
  calendarIds: string[],
  startDate: Date,
  endDate: Date
): Promise<CalendarEvent[]> {
  if (Platform.OS === 'web' || calendarIds.length === 0) {
    return [];
  }

  try {
    const events = await Calendar.getEventsAsync(
      calendarIds,
      startDate,
      endDate
    );

    return events.map(event => ({
      id: event.id,
      user_id: '', // Will be set when saving to database
      external_id: event.id,
      source: event.calendarId.includes('google') ? 'google' as const : 'apple' as const,
      title: event.title || 'Busy',
      start_time: typeof event.startDate === 'string' ? event.startDate : event.startDate.toISOString(),
      end_time: typeof event.endDate === 'string' ? event.endDate : event.endDate.toISOString(),
      is_all_day: event.allDay || false,
      synced_at: new Date().toISOString(),
    }));
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    return [];
  }
}

/**
 * Sync events for the next N days
 */
export async function syncCalendarEvents(
  calendarIds: string[],
  daysAhead: number = 30
): Promise<CalendarEvent[]> {
  const startDate = new Date();
  const endDate = addDays(startDate, daysAhead);
  
  return fetchDeviceCalendarEvents(calendarIds, startDate, endDate);
}

/**
 * Google Calendar OAuth for web (imports busy times)
 */
export async function fetchGoogleCalendarEvents(
  accessToken: string,
  startDate: Date,
  endDate: Date
): Promise<CalendarEvent[]> {
  try {
    const timeMin = startDate.toISOString();
    const timeMax = endDate.toISOString();
    
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch Google Calendar events');
    }

    const data = await response.json();
    
    return data.items.map((event: any) => ({
      id: event.id,
      user_id: '',
      external_id: event.id,
      source: 'google' as const,
      title: event.summary || 'Busy',
      start_time: event.start.dateTime || event.start.date,
      end_time: event.end.dateTime || event.end.date,
      is_all_day: !event.start.dateTime,
      synced_at: new Date().toISOString(),
    }));
  } catch (error) {
    console.error('Error fetching Google Calendar events:', error);
    return [];
  }
}

/**
 * Check if a time slot conflicts with any calendar events
 */
export function hasCalendarConflict(
  slotStart: Date,
  slotEnd: Date,
  events: CalendarEvent[]
): boolean {
  return events.some(event => {
    const eventStart = new Date(event.start_time);
    const eventEnd = new Date(event.end_time);
    
    // Check for overlap
    return slotStart < eventEnd && slotEnd > eventStart;
  });
}

