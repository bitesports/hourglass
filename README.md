# Hourglass

A mobile-first app that allows users to monetize their time by sharing a booking calendar. Built with Expo (React Native), Supabase, and Stripe Connect.

## Features

- **User Profiles**: Set profile picture, bio, and hourly rate
- **Availability Management**: Weekly calendar with tap-to-toggle availability and bulk edit mode
- **Calendar Sync**: Import busy times from Google Calendar and Apple Calendar
- **Booking System**: Public booking page where clients can see available slots and book sessions
- **Payments**: Stripe Connect integration for accepting payments
- **Dashboard**: View earnings, upcoming bookings, and share your booking link
- **Meeting Integration**: Add Zoom or Google Meet links to confirmed bookings

## Tech Stack

- **Frontend**: Expo SDK 54+, Expo Router, React Native
- **Styling**: NativeWind (Tailwind CSS for React Native)
- **Icons**: Lucide React Native
- **Backend**: Supabase (Auth + PostgreSQL + Storage)
- **Payments**: Stripe Connect
- **Date/Time**: date-fns, date-fns-tz

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Supabase account
- Stripe account

### Environment Variables

Create a `.env` file in the root directory:

```bash
# Supabase
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Stripe
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your-key

# App
EXPO_PUBLIC_APP_URL=https://hourglass.app
```

### Supabase Setup

#### Option 1: Using Supabase CLI (Recommended)

```bash
# Install Supabase CLI (if not installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link to your remote project (get project ref from Supabase dashboard URL)
supabase link --project-ref your-project-ref

# Push migrations to remote database
supabase db push

# Or reset and run all migrations (WARNING: deletes all data)
supabase db reset --linked
```

#### Option 2: Local Development

```bash
# Start local Supabase (requires Docker)
supabase start

# Run migrations on local database
supabase db reset

# Stop local Supabase
supabase stop
```

#### Additional Setup

1. Enable Google and Apple OAuth providers in Authentication settings
2. Create a storage bucket called `avatars` with public access
3. Deploy Edge Functions:
   ```bash
   supabase functions deploy create-connect-account
   supabase functions deploy create-checkout-session
   supabase functions deploy stripe-webhook
   supabase functions deploy get-account-status
   supabase functions deploy create-dashboard-link
   ```
6. Set Edge Function secrets:
   ```bash
   supabase secrets set STRIPE_SECRET_KEY=sk_test_...
   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
   supabase secrets set APP_URL=https://hourglass.app
   ```

### Stripe Setup

1. Create a Stripe Connect account
2. Get your publishable and secret keys
3. Set up a webhook endpoint pointing to your Supabase Edge Function
4. Configure the webhook to listen for:
   - `checkout.session.completed`
   - `account.updated`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`

### Installation

```bash
# Install dependencies
npm install

# Start the development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android

# Run on Web
npm run web
```

## Project Structure

```
├── app/                          # Expo Router screens
│   ├── (auth)/                   # Auth screens
│   ├── (app)/                    # Main app screens (tabs)
│   └── book/[username].tsx       # Public booking page
├── components/
│   ├── ui/                       # Reusable UI components
│   ├── calendar/                 # Calendar components
│   └── booking/                  # Booking components
├── lib/
│   ├── supabase.ts              # Supabase client
│   ├── stripe.ts                # Stripe helpers
│   ├── calendar.ts              # Calendar sync utilities
│   └── utils.ts                 # General utilities
├── hooks/                        # Custom React hooks
├── types/                        # TypeScript types
└── supabase/
    ├── migrations/              # Database migrations
    └── functions/               # Edge Functions
```

## Key Features Implementation

### Authentication
Uses Supabase Auth with Google and Apple OAuth. Session is persisted securely using `expo-secure-store`.

### Availability
Users can set their weekly availability by day. The calendar shows available/busy/external-busy states. Bulk edit mode allows quickly marking multiple days.

### Calendar Integration
On mobile, uses `expo-calendar` to access device calendars (which includes synced Google/iCloud calendars). Events are imported and used to block time slots.

### Payments
Stripe Connect handles payments with platform fees. Users complete Stripe onboarding to receive payouts. Checkout is handled via Stripe Checkout Sessions.

### Real-time Updates
Bookings use Supabase real-time subscriptions to update the UI when new bookings are created.

## License

MIT

