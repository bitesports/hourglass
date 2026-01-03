import { View, Text, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { Link, router } from 'expo-router';
import { Hourglass, Mail, Lock, User } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { supabase } from '@/lib/supabase';

export default function SignupScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Listen for auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state changed:', event, session?.user?.email);
      if (event === 'SIGNED_IN' && session) {
        // Navigate to main app
        router.replace('/(app)');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignup = async () => {
    // Validation
    if (!fullName.trim()) {
      setError('Please enter your name');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      console.log('Attempting signup for:', email.trim().toLowerCase());

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      console.log('Signup response:', { user: data?.user?.email, session: !!data?.session, error: signUpError?.message });

      if (signUpError) {
        throw signUpError;
      }

      // If email confirmation is disabled, user will be signed in automatically
      // The onAuthStateChange listener will handle navigation
      if (data?.session) {
        console.log('Signup successful with session, navigating...');
        router.replace('/(app)');
      } else {
        // Email confirmation is enabled
        console.log('Signup successful, email confirmation required');
        setError('Check your email for a confirmation link!');
      }
      
    } catch (err: any) {
      console.error('Signup error:', err);
      setError(err.message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background-primary">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView 
          className="flex-1" 
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="px-6">
            {/* Header */}
            <View className="items-center mb-8">
              <View className="w-16 h-16 rounded-2xl bg-primary-600 items-center justify-center mb-4">
                <Hourglass size={32} color="white" />
              </View>
              <Text className="text-3xl font-bold text-white mb-1">Create Account</Text>
              <Text className="text-white/60 text-center">
                Start monetizing your time today
              </Text>
            </View>

            {/* Signup Form */}
            <View className="gap-4 mb-6">
              <Input
                label="Full Name"
                placeholder="John Doe"
                value={fullName}
                onChangeText={setFullName}
                leftIcon={<User size={20} color="rgba(255,255,255,0.4)" />}
                autoCapitalize="words"
                autoComplete="name"
              />

              <Input
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                leftIcon={<Mail size={20} color="rgba(255,255,255,0.4)" />}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />

              <Input
                label="Password"
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                leftIcon={<Lock size={20} color="rgba(255,255,255,0.4)" />}
                secureTextEntry
                autoComplete="new-password"
              />

              <Input
                label="Confirm Password"
                placeholder="••••••••"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                leftIcon={<Lock size={20} color="rgba(255,255,255,0.4)" />}
                secureTextEntry
                autoComplete="new-password"
              />
            </View>

            {/* Error/Success Message */}
            {error && (
              <View className={`rounded-xl px-4 py-3 mb-4 ${error.includes('Check your email') ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                <Text className={`text-center ${error.includes('Check your email') ? 'text-green-400' : 'text-red-400'}`}>
                  {error}
                </Text>
              </View>
            )}

            {/* Signup Button */}
            <Button
              variant="primary"
              size="lg"
              onPress={handleSignup}
              loading={loading}
            >
              Create Account
            </Button>

            {/* Login Link */}
            <View className="flex-row justify-center mt-6">
              <Text className="text-white/60">Already have an account? </Text>
              <Link href="/(auth)/login" asChild>
                <Text className="text-primary-400 font-semibold">Sign In</Text>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
