import { Platform } from 'react-native';

const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY!;

/**
 * Initialize Stripe Connect onboarding
 * This creates a Stripe Connect account and returns the onboarding URL
 */
export async function createConnectAccount(userId: string, email: string): Promise<{
  accountId: string;
  onboardingUrl: string;
} | null> {
  try {
    // In production, this would call your backend/Edge Function
    const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-connect-account`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ userId, email }),
    });

    if (!response.ok) {
      throw new Error('Failed to create Connect account');
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating Connect account:', error);
    return null;
  }
}

/**
 * Create a Stripe Checkout session for booking payment
 */
export async function createCheckoutSession(params: {
  hostId: string;
  clientEmail: string;
  clientName: string;
  startTime: string;
  endTime: string;
  amountCents: number;
}): Promise<{ sessionId: string; url: string } | null> {
  try {
    const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-checkout-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      throw new Error('Failed to create checkout session');
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating checkout session:', error);
    return null;
  }
}

/**
 * Get Stripe Connect account status
 */
export async function getConnectAccountStatus(accountId: string): Promise<{
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
} | null> {
  try {
    const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/get-account-status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ accountId }),
    });

    if (!response.ok) {
      throw new Error('Failed to get account status');
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting account status:', error);
    return null;
  }
}

/**
 * Create a Stripe Connect dashboard login link
 */
export async function createDashboardLink(accountId: string): Promise<string | null> {
  try {
    const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-dashboard-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ accountId }),
    });

    if (!response.ok) {
      throw new Error('Failed to create dashboard link');
    }

    const data = await response.json();
    return data.url;
  } catch (error) {
    console.error('Error creating dashboard link:', error);
    return null;
  }
}

export { STRIPE_PUBLISHABLE_KEY };

