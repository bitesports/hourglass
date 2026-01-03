import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Availability } from '@/types/database';
import { DAYS_OF_WEEK } from '@/lib/utils';

const DEFAULT_AVAILABILITY: Omit<Availability, 'id' | 'user_id' | 'created_at'>[] = [
  // Monday - Friday, 9 AM - 5 PM
  { day_of_week: 1, start_time: '09:00', end_time: '17:00', is_available: true, blocked_slots: [], slot_rates: {} },
  { day_of_week: 2, start_time: '09:00', end_time: '17:00', is_available: true, blocked_slots: [], slot_rates: {} },
  { day_of_week: 3, start_time: '09:00', end_time: '17:00', is_available: true, blocked_slots: [], slot_rates: {} },
  { day_of_week: 4, start_time: '09:00', end_time: '17:00', is_available: true, blocked_slots: [], slot_rates: {} },
  { day_of_week: 5, start_time: '09:00', end_time: '17:00', is_available: true, blocked_slots: [], slot_rates: {} },
  // Weekend - not available by default
  { day_of_week: 0, start_time: '09:00', end_time: '17:00', is_available: false, blocked_slots: [], slot_rates: {} },
  { day_of_week: 6, start_time: '09:00', end_time: '17:00', is_available: false, blocked_slots: [], slot_rates: {} },
];

export function useAvailability(userId: string | undefined) {
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAvailability = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('availability')
        .select('*')
        .eq('user_id', userId)
        .order('day_of_week');

      if (fetchError) throw fetchError;

      // If no availability exists, create default
      if (!data || data.length === 0) {
        const defaultData = DEFAULT_AVAILABILITY.map(a => ({
          ...a,
          user_id: userId,
        }));

        const { data: createdData, error: createError } = await supabase
          .from('availability')
          .insert(defaultData)
          .select();

        if (createError) throw createError;
        setAvailability(createdData || []);
      } else {
        setAvailability(data);
      }
    } catch (err) {
      console.error('Error fetching availability:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch availability');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  const updateAvailability = useCallback(async (
    dayOfWeek: number,
    updates: Partial<Pick<Availability, 'start_time' | 'end_time' | 'is_available' | 'blocked_slots' | 'slot_rates'>>
  ) => {
    if (!userId) return { error: 'No user ID' };

    try {
      const { data, error: updateError } = await supabase
        .from('availability')
        .update(updates)
        .eq('user_id', userId)
        .eq('day_of_week', dayOfWeek)
        .select()
        .single();

      if (updateError) throw updateError;

      setAvailability(prev => 
        prev.map(a => a.day_of_week === dayOfWeek ? data : a)
      );

      return { data, error: null };
    } catch (err) {
      console.error('Error updating availability:', err);
      return { data: null, error: err instanceof Error ? err.message : 'Failed to update' };
    }
  }, [userId]);

  const toggleDayAvailability = useCallback(async (dayOfWeek: number) => {
    const day = availability.find(a => a.day_of_week === dayOfWeek);
    if (!day) return;

    return updateAvailability(dayOfWeek, { is_available: !day.is_available });
  }, [availability, updateAvailability]);

  const bulkUpdateAvailability = useCallback(async (
    days: number[],
    updates: Partial<Pick<Availability, 'start_time' | 'end_time' | 'is_available' | 'blocked_slots'>>
  ) => {
    if (!userId) return { error: 'No user ID' };

    try {
      const { data, error: updateError } = await supabase
        .from('availability')
        .update(updates)
        .eq('user_id', userId)
        .in('day_of_week', days)
        .select();

      if (updateError) throw updateError;

      setAvailability(prev => 
        prev.map(a => days.includes(a.day_of_week) 
          ? { ...a, ...updates } 
          : a
        )
      );

      return { data, error: null };
    } catch (err) {
      console.error('Error bulk updating availability:', err);
      return { data: null, error: err instanceof Error ? err.message : 'Failed to update' };
    }
  }, [userId]);

  const resetToDefaults = useCallback(async () => {
    if (!userId) return { error: 'No user ID' };

    try {
      // Delete existing availability
      await supabase
        .from('availability')
        .delete()
        .eq('user_id', userId);

      // Create fresh defaults
      const defaultData = DEFAULT_AVAILABILITY.map(a => ({
        ...a,
        user_id: userId,
      }));

      const { data: createdData, error: createError } = await supabase
        .from('availability')
        .insert(defaultData)
        .select();

      if (createError) throw createError;
      setAvailability(createdData || []);

      return { data: createdData, error: null };
    } catch (err) {
      console.error('Error resetting availability:', err);
      return { data: null, error: err instanceof Error ? err.message : 'Failed to reset' };
    }
  }, [userId]);

  return {
    availability,
    loading,
    error,
    updateAvailability,
    toggleDayAvailability,
    bulkUpdateAvailability,
    resetToDefaults,
    refetch: fetchAvailability,
  };
}

export function usePublicAvailability(hostId: string | undefined) {
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hostId) {
      setLoading(false);
      return;
    }

    async function fetchPublicAvailability() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('availability')
          .select('*')
          .eq('user_id', hostId)
          .eq('is_available', true)
          .order('day_of_week');

        if (error) throw error;
        setAvailability(data || []);
      } catch (err) {
        console.error('Error fetching public availability:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchPublicAvailability();
  }, [hostId]);

  return { availability, loading };
}

