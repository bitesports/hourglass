import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import Stripe from 'https://esm.sh/stripe@14.14.0?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2023-10-16',
});

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';

serve(async (req) => {
  const signature = req.headers.get('stripe-signature');
  const body = await req.text();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature!, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const metadata = session.metadata!;

        // Create confirmed booking
        const { error } = await supabase.from('bookings').insert({
          host_id: metadata.host_id,
          client_email: metadata.client_email,
          client_name: metadata.client_name,
          start_time: metadata.start_time,
          end_time: metadata.end_time,
          amount_cents: parseInt(metadata.amount_cents),
          status: 'confirmed',
          stripe_payment_id: session.payment_intent as string,
        });

        if (error) {
          console.error('Error creating booking:', error);
          throw error;
        }

        console.log('Booking created for session:', session.id);
        break;
      }

      case 'account.updated': {
        const account = event.data.object as Stripe.Account;
        
        // Check if onboarding is complete
        if (account.charges_enabled && account.payouts_enabled) {
          // Find user by Stripe account ID and update profile
          const { error } = await supabase
            .from('profiles')
            .update({ stripe_onboarding_complete: true })
            .eq('stripe_account_id', account.id);

          if (error) {
            console.error('Error updating profile:', error);
          }
        }
        break;
      }

      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log('Payment succeeded:', paymentIntent.id);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log('Payment failed:', paymentIntent.id);
        
        // Update booking status to cancelled if exists
        await supabase
          .from('bookings')
          .update({ status: 'cancelled' })
          .eq('stripe_payment_id', paymentIntent.id);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (error) {
    console.error('Webhook handler error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});

