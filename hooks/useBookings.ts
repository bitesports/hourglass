import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Booking, BookingWithHost } from '@/types/database';

export function useBookings(userId: string | undefined) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('bookings')
        .select('*')
        .eq('host_id', userId)
        .order('start_time', { ascending: true });

      if (fetchError) throw fetchError;
      setBookings(data || []);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('bookings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
          filter: `host_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setBookings(prev => [...prev, payload.new as Booking]);
          } else if (payload.eventType === 'UPDATE') {
            setBookings(prev => 
              prev.map(b => b.id === (payload.new as Booking).id ? payload.new as Booking : b)
            );
          } else if (payload.eventType === 'DELETE') {
            setBookings(prev => prev.filter(b => b.id !== (payload.old as Booking).id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const getUpcomingBookings = useCallback(() => {
    const now = new Date();
    return bookings.filter(b => 
      new Date(b.start_time) > now && 
      (b.status === 'confirmed' || b.status === 'pending')
    );
  }, [bookings]);

  const getPastBookings = useCallback(() => {
    const now = new Date();
    return bookings.filter(b => 
      new Date(b.end_time) < now || 
      b.status === 'completed' || 
      b.status === 'cancelled'
    );
  }, [bookings]);

  const updateBooking = useCallback(async (
    bookingId: string,
    updates: Partial<Pick<Booking, 'status' | 'meeting_link' | 'notes'>>
  ) => {
    try {
      const { data, error: updateError } = await supabase
        .from('bookings')
        .update(updates)
        .eq('id', bookingId)
        .select()
        .single();

      if (updateError) throw updateError;

      setBookings(prev => 
        prev.map(b => b.id === bookingId ? data : b)
      );

      return { data, error: null };
    } catch (err) {
      console.error('Error updating booking:', err);
      return { data: null, error: err instanceof Error ? err.message : 'Failed to update' };
    }
  }, []);

  const cancelBooking = useCallback(async (bookingId: string) => {
    return updateBooking(bookingId, { status: 'cancelled' });
  }, [updateBooking]);

  return {
    bookings,
    loading,
    error,
    getUpcomingBookings,
    getPastBookings,
    updateBooking,
    cancelBooking,
    refetch: fetchBookings,
  };
}

// For fetching bookings on a host's public page (to show busy slots)
export function useHostBookings(hostId: string | undefined, startDate: Date, endDate: Date) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hostId) {
      setLoading(false);
      return;
    }

    async function fetchHostBookings() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('bookings')
          .select('id, start_time, end_time, status')
          .eq('host_id', hostId)
          .in('status', ['confirmed', 'pending'])
          .gte('start_time', startDate.toISOString())
          .lte('end_time', endDate.toISOString());

        if (error) throw error;
        setBookings(data as Booking[] || []);
      } catch (err) {
        console.error('Error fetching host bookings:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchHostBookings();
  }, [hostId, startDate.toISOString(), endDate.toISOString()]);

  return { bookings, loading };
}

// Create a new booking (for clients)
export async function createBooking(params: {
  hostId: string;
  clientEmail: string;
  clientName: string;
  startTime: string;
  endTime: string;
  amountCents: number;
  stripePaymentId?: string;
}): Promise<{ data: Booking | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .insert({
        host_id: params.hostId,
        client_email: params.clientEmail,
        client_name: params.clientName,
        start_time: params.startTime,
        end_time: params.endTime,
        amount_cents: params.amountCents,
        stripe_payment_id: params.stripePaymentId || null,
        status: params.stripePaymentId ? 'confirmed' : 'pending',
      })
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Error creating booking:', err);
    return { data: null, error: err instanceof Error ? err.message : 'Failed to create booking' };
  }
}

