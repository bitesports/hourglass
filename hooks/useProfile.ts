import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';
import { getUserTimezone } from '@/lib/utils';

export function useProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (fetchError) {
        // Profile doesn't exist yet, create one
        if (fetchError.code === 'PGRST116') {
          const { data: userData } = await supabase.auth.getUser();
          const newProfile = {
            id: userId,
            email: userData.user?.email || '',
            username: null,
            full_name: userData.user?.user_metadata?.full_name || null,
            bio: null,
            avatar_url: userData.user?.user_metadata?.avatar_url || null,
            hourly_rate_cents: 5000, // Default $50/hour
            zoom_link: null,
            google_meet_link: null,
            stripe_account_id: null,
            stripe_onboarding_complete: false,
            google_calendar_connected: false,
            onboarding_complete: false,
            timezone: getUserTimezone(),
          };

          const { data: createdProfile, error: createError } = await supabase
            .from('profiles')
            .insert(newProfile)
            .select()
            .single();

          if (createError) throw createError;
          setProfile(createdProfile);
        } else {
          throw fetchError;
        }
      } else {
        setProfile(data);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const updateProfile = useCallback(async (updates: Partial<Profile>) => {
    if (!userId) return { error: 'No user ID' };

    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .select()
        .single();

      if (updateError) throw updateError;
      setProfile(data);
      return { data, error: null };
    } catch (err) {
      console.error('Error updating profile:', err);
      return { data: null, error: err instanceof Error ? err.message : 'Failed to update profile' };
    }
  }, [userId]);

  return {
    profile,
    loading,
    error,
    updateProfile,
    refetch: fetchProfile,
  };
}

export function usePublicProfile(username: string | undefined) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) {
      setLoading(false);
      return;
    }

    async function fetchPublicProfile() {
      try {
        setLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
          .from('profiles')
          .select('id, username, full_name, bio, avatar_url, hourly_rate_cents, timezone')
          .eq('username', username)
          .eq('onboarding_complete', true)
          .single();

        if (fetchError) throw fetchError;
        setProfile(data as Profile);
      } catch (err) {
        console.error('Error fetching public profile:', err);
        setError(err instanceof Error ? err.message : 'Profile not found');
      } finally {
        setLoading(false);
      }
    }

    fetchPublicProfile();
  }, [username]);

  return { profile, loading, error };
}

