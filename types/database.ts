export interface Profile {
  id: string;
  email: string;
  username: string | null;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  hourly_rate_cents: number;
  zoom_link: string | null;
  google_meet_link: string | null;
  stripe_account_id: string | null;
  stripe_onboarding_complete: boolean;
  google_calendar_connected: boolean;
  onboarding_complete: boolean;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface Availability {
  id: string;
  user_id: string;
  day_of_week: number; // 0 = Sunday, 6 = Saturday
  start_time: string; // HH:mm format
  end_time: string; // HH:mm format
  is_available: boolean;
  blocked_slots: string[]; // Array of blocked times in HH:mm format
  slot_rates: Record<string, number>; // Custom rates per slot { "10:00": 7500 } in cents
  created_at: string;
}

export interface Booking {
  id: string;
  host_id: string;
  client_email: string;
  client_name: string;
  start_time: string; // ISO timestamp
  end_time: string; // ISO timestamp
  amount_cents: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  meeting_link: string | null;
  stripe_payment_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  external_id: string;
  source: 'google' | 'apple';
  title: string;
  start_time: string;
  end_time: string;
  is_all_day: boolean;
  synced_at: string;
}

export type BookingWithHost = Booking & {
  host: Pick<Profile, 'full_name' | 'avatar_url' | 'zoom_link' | 'google_meet_link'>;
};

export type TimeSlot = {
  time: string; // HH:mm format
  available: boolean;
  booked: boolean;
  externalBusy: boolean;
};

export type DayAvailability = {
  date: Date;
  dayOfWeek: number;
  slots: TimeSlot[];
};

