import { View, Text, ScrollView, ActivityIndicator, Alert, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { 
  User, Mail, DollarSign, LogOut, 
  ExternalLink, CreditCard, Eye
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { supabase } from '@/lib/supabase';
import { createConnectAccount, createDashboardLink } from '@/lib/stripe';
import { isValidUsername } from '@/lib/utils';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { profile, loading, updateProfile } = useProfile(user?.id);

  const [saving, setSaving] = useState(false);
  const [stripeLoading, setStripeLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [hourlyRate, setHourlyRate] = useState('50');

  // Initialize form when profile loads
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setUsername(profile.username || '');
      setBio(profile.bio || '');
      setHourlyRate(profile.hourly_rate_cents ? (profile.hourly_rate_cents / 100).toString() : '50');
      setHasChanges(false);
    }
  }, [profile]);

  // Track changes
  const handleFieldChange = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setHasChanges(true);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      try {
        const asset = result.assets[0];
        const fileName = `${user?.id}-${Date.now()}.jpg`;
        
        if (!asset.base64) {
          throw new Error('Failed to get image data');
        }

        // Convert base64 to ArrayBuffer
        const base64 = asset.base64;
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);

        // Upload to Supabase Storage
        const { data, error } = await supabase.storage
          .from('avatars')
          .upload(fileName, byteArray, {
            contentType: 'image/jpeg',
            upsert: true,
          });

        if (error) {
          console.error('Upload error:', error);
          throw error;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);

        // Update profile
        await updateProfile({ avatar_url: urlData.publicUrl });
        Alert.alert('Success', 'Profile picture updated!');
      } catch (error: any) {
        console.error('Error uploading avatar:', error);
        Alert.alert('Error', error.message || 'Failed to upload image. Please try again.');
      }
    }
  };

  const handleSave = async () => {
    // Validate username
    if (username && !isValidUsername(username)) {
      Alert.alert('Invalid Username', 'Username must be 3-20 characters and contain only letters, numbers, underscores, or hyphens.');
      return;
    }

    // Validate hourly rate
    const rate = parseFloat(hourlyRate);
    if (isNaN(rate) || rate < 1) {
      Alert.alert('Invalid Rate', 'Please enter a valid hourly rate (minimum $1).');
      return;
    }

    setSaving(true);
    try {
      const { error } = await updateProfile({
        full_name: fullName.trim() || null,
        username: username.trim().toLowerCase() || null,
        bio: bio.trim() || null,
        hourly_rate_cents: Math.round(rate * 100),
        onboarding_complete: !!(fullName.trim() && username.trim()),
      });

      if (error) throw new Error(error);
      setHasChanges(false);
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleStripeSetup = async () => {
    if (!user?.id || !user?.email) return;

    setStripeLoading(true);
    try {
      if (profile?.stripe_account_id) {
        const url = await createDashboardLink(profile.stripe_account_id);
        if (url) {
          await WebBrowser.openBrowserAsync(url);
        }
      } else {
        const result = await createConnectAccount(user.id, user.email);
        if (result?.onboardingUrl) {
          await WebBrowser.openBrowserAsync(result.onboardingUrl);
          await updateProfile({ stripe_account_id: result.accountId });
        }
      }
    } catch (error) {
      console.error('Stripe setup error:', error);
      Alert.alert('Error', 'Failed to set up payments. Please try again.');
    } finally {
      setStripeLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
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
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-4 pt-4 pb-2">
          <Text className="text-2xl font-bold text-white">Profile</Text>
        </View>

        {/* Avatar with Camera Button */}
        <View className="items-center mb-4 mt-2">
          <Pressable onPress={pickImage} className="relative">
            <Avatar source={profile?.avatar_url} name={fullName || profile?.full_name} size="xl" />
            <View className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-primary-600 items-center justify-center border-4 border-background-primary">
              <Text className="text-lg">📷</Text>
            </View>
          </Pressable>
          <Text className="text-white/50 text-sm mt-2">Tap to change photo</Text>
        </View>

        {/* View Public Profile Button */}
        {profile?.username && profile?.onboarding_complete && (
          <View className="px-4 mb-6">
            <Pressable
              onPress={() => router.push(`/book/${profile.username}`)}
              className="flex-row items-center justify-center bg-background-tertiary py-3 rounded-xl border border-white/10"
            >
              <Eye size={18} color="#3b82f6" />
              <Text className="text-primary-400 font-medium ml-2">View Public Profile</Text>
            </Pressable>
          </View>
        )}

        {/* Profile Form */}
        <View className="px-4 gap-4 mb-6">
          <Input
            label="Full Name"
            placeholder="John Doe"
            value={fullName}
            onChangeText={handleFieldChange(setFullName)}
            leftIcon={<User size={20} color="rgba(255,255,255,0.4)" />}
          />

          <Input
            label="Username"
            placeholder="johndoe"
            value={username}
            onChangeText={handleFieldChange(setUsername)}
            leftIcon={<Text className="text-white/40">@</Text>}
            autoCapitalize="none"
          />

          <Input
            label="Bio"
            placeholder="Tell clients about yourself..."
            value={bio}
            onChangeText={handleFieldChange(setBio)}
            multiline
            numberOfLines={3}
          />

          <Input
            label="Hourly Rate"
            placeholder="50"
            value={hourlyRate}
            onChangeText={handleFieldChange(setHourlyRate)}
            leftIcon={<DollarSign size={20} color="rgba(255,255,255,0.4)" />}
            keyboardType="decimal-pad"
          />
        </View>


        {/* Save Button - Shows when there are changes */}
        {hasChanges && (
          <View className="px-4 mb-6">
            <Button
              variant="primary"
              size="lg"
              onPress={handleSave}
              loading={saving}
            >
              Save Changes
            </Button>
          </View>
        )}

        {/* Stripe Connect */}
        <View className="px-4 mb-6">
          <Text className="text-white font-semibold text-lg mb-3">Payments</Text>
          <Card className={profile?.stripe_onboarding_complete ? 'border-2 border-green-500' : ''}>
            <View className="flex-row items-center mb-3">
              <View className={`
                w-10 h-10 rounded-full items-center justify-center mr-3
                ${profile?.stripe_onboarding_complete ? 'bg-green-500/20' : 'bg-accent-500/20'}
              `}>
                <CreditCard 
                  size={20} 
                  color={profile?.stripe_onboarding_complete ? '#22c55e' : '#f59e0b'} 
                />
              </View>
              <View className="flex-1">
                <Text className="text-white font-medium">Stripe Connect</Text>
                <Text className="text-white/50 text-sm">
                  {profile?.stripe_onboarding_complete 
                    ? 'Payments enabled' 
                    : 'Set up to receive payments'}
                </Text>
              </View>
              {profile?.stripe_onboarding_complete && (
                <Badge variant="success">Active</Badge>
              )}
            </View>
            <Button
              variant={profile?.stripe_onboarding_complete ? 'outline' : 'secondary'}
              size="md"
              onPress={handleStripeSetup}
              loading={stripeLoading}
              icon={<ExternalLink size={16} color={profile?.stripe_onboarding_complete ? '#3b82f6' : 'white'} />}
            >
              {profile?.stripe_onboarding_complete ? 'Open Dashboard' : 'Set Up Payments'}
            </Button>
          </Card>
        </View>

        {/* Account */}
        <View className="px-4 mb-8">
          <Text className="text-white font-semibold text-lg mb-3">Account</Text>
          <Card>
            <View className="flex-row items-center mb-4">
              <Mail size={20} color="rgba(255,255,255,0.5)" />
              <Text className="text-white/70 ml-3">{user?.email}</Text>
            </View>
            <Button
              variant="danger"
              size="md"
              onPress={handleSignOut}
              icon={<LogOut size={18} color="white" />}
            >
              Sign Out
            </Button>
          </Card>
        </View>

        <View className="h-20" />
      </ScrollView>
    </SafeAreaView>
  );
}
