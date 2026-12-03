import { getResend } from './email';
import { getResendFromEmail, readSecret } from './env';
import { NewsletterNotConfiguredError } from './newsletter';

function getSegmentId(): string {
  const segmentId = readSecret('RESEND_SEGMENT_ID');
  if (!segmentId) throw new NewsletterNotConfiguredError();
  return segmentId;
}

/**
 * Keep the Resend contact in sync with the local subscriber state.
 * Best-effort: a Resend failure must not break confirmation/unsubscribe.
 */
export async function syncResendContact(email: string, unsubscribed: boolean): Promise<void> {
  const segmentId = readSecret('RESEND_SEGMENT_ID');
  if (!segmentId) return;

  let resend;
  try {
    resend = getResend();
  } catch {
    return;
  }

  try {
    const existing = await resend.contacts.get({ email });
    if (existing.data) {
      await resend.contacts.update({ email, unsubscribed });
      return;
    }
  } catch {
    // Contact not found is expected on first sync; fall through to create.
  }

  try {
    await resend.contacts.create({
      email,
      unsubscribed,
      segments: [{ id: segmentId }],
    });
  } catch (error) {
    console.error('Failed to sync Resend contact:', error);
  }
}

export async function sendBroadcast(subject: string, html: string): Promise<string> {
  const segmentId = getSegmentId();
  const resend = getResend();

  const { data, error } = await resend.broadcasts.create({
    segmentId,
    from: getResendFromEmail(),
    subject,
    html,
    send: true,
  });

  if (error) {
    throw new Error(`Failed to send broadcast: ${error.message}`);
  }

  if (!data?.id) {
    throw new Error('Resend did not return a broadcast id');
  }

  return data.id;
}