import type { APIRoute } from 'astro';
import { z } from 'zod';
import { createPendingSubscriber } from '../../lib/db';
import { EmailNotConfiguredError, sendConfirmationEmail } from '../../lib/email';
import { createToken, hashToken } from '../../lib/newsletter';
import { allowRequest, requestIp } from '../../lib/rate-limit';
import { isEmailConfigured } from '../../lib/env';

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
});

export const POST: APIRoute = async ({ request, site }) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: 'Invalid JSON body' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const result = subscribeSchema.safeParse(body);

    if (!result.success) {
      return new Response(
        JSON.stringify({ success: false, error: 'Please enter a valid email address' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { email } = result.data;
    const origin = site?.origin ?? new URL(request.url).origin;

    const allowed = await allowRequest(`subscribe:ip:${requestIp(request)}`, 5, 600);
    if (!allowed) {
      return new Response(
        JSON.stringify({ success: false, error: 'Too many requests. Try again later.' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!isEmailConfigured()) {
      return new Response(
        JSON.stringify({ success: false, error: 'Email is not configured yet' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const confirmToken = createToken();
    const unsubscribeToken = createToken();

    await createPendingSubscriber(
      email,
      await hashToken(confirmToken),
      await hashToken(unsubscribeToken)
    );

    const confirmUrl = `${origin}/newsletter/confirm?token=${encodeURIComponent(confirmToken)}`;
    const unsubscribeUrl = `${origin}/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;

    await sendConfirmationEmail(email, confirmUrl, unsubscribeUrl);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Check your inbox for the confirmation link',
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    if (error instanceof EmailNotConfiguredError) {
      return new Response(
        JSON.stringify({ success: false, error: 'Email is not configured yet' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.error('Subscription error:', error);

    return new Response(
      JSON.stringify({ success: false, error: 'Something went wrong. Please try again.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};