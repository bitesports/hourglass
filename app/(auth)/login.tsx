import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { Link, router } from 'expo-router';
import { Hourglass, Mail, Lock } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { supabase } from '@/lib/supabase';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      console.log('Attempting login for:', email.trim().toLowerCase());

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });

      console.log('Login response:', { user: data?.user?.email, error: signInError?.message });

      if (signInError) {
        throw signInError;
      }

      // If we get here, login was successful
      // The onAuthStateChange listener should handle navigation
      console.log('Login successful, waiting for auth state change...');
      
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Failed to sign in. Please try again.');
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
            {/* Logo & Branding */}
            <View className="items-center mb-10">
              <View className="w-20 h-20 rounded-3xl bg-primary-600 items-center justify-center mb-6 shadow-lg">
                <Hourglass size={40} color="white" />
              </View>
              <Text className="text-4xl font-bold text-white mb-2">Hourglass</Text>
              <Text className="text-lg text-white/60 text-center">
                Monetize your time.{'\n'}Share your calendar. Get booked.
              </Text>
            </View>

            {/* Login Form */}
            <View className="gap-4 mb-6">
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
                autoComplete="password"
              />
            </View>

            {/* Error Message */}
            {error && (
              <View className="bg-red-500/20 rounded-xl px-4 py-3 mb-4">
                <Text className="text-red-400 text-center">{error}</Text>
              </View>
            )}

            {/* Login Button */}
            <Button
              variant="primary"
              size="lg"
              onPress={handleLogin}
              loading={loading}
            >
              Sign In
            </Button>

            {/* Sign Up Link */}
            <View className="flex-row justify-center mt-6">
              <Text className="text-white/60">Don't have an account? </Text>
              <Link href="/(auth)/signup" asChild>
                <Text className="text-primary-400 font-semibold">Sign Up</Text>
              </Link>
            </View>

            {/* Terms */}
            <Text className="text-white/40 text-center text-xs mt-8">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
