import { db, schema } from '../db';
import { eq } from 'drizzle-orm';

export const DUPLICATE_ERROR = 'DUPLICATE_EMAIL';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function getSubscriberByEmail(email: string) {
  const normalized = normalizeEmail(email);
  const [subscriber] = await db
    .select()
    .from(schema.subscribers)
    .where(eq(schema.subscribers.email, normalized))
    .limit(1);
  return subscriber ?? null;
}

export async function createPendingSubscriber(
  email: string,
  confirmationTokenHash: string,
  unsubscribeTokenHash: string
) {
  const normalized = normalizeEmail(email);
  const existing = await getSubscriberByEmail(normalized);

  if (existing) {
    const [updated] = await db
      .update(schema.subscribers)
      .set({
        status: 'pending',
        confirmed: false,
        confirmationTokenHash,
        unsubscribeTokenHash,
        confirmationSentAt: new Date(),
        unsubscribedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.subscribers.email, normalized))
      .returning({ id: schema.subscribers.id, email: schema.subscribers.email });

    return { subscriber: updated, existed: true };
  }

  const [subscriber] = await db
    .insert(schema.subscribers)
    .values({
      email: normalized,
      status: 'pending',
      confirmed: false,
      confirmationTokenHash,
      unsubscribeTokenHash,
      confirmationSentAt: new Date(),
    })
    .returning({ id: schema.subscribers.id, email: schema.subscribers.email });

  return { subscriber, existed: false };
}

export async function confirmSubscriber(confirmationTokenHash: string) {
  const [subscriber] = await db
    .update(schema.subscribers)
    .set({
      status: 'confirmed',
      confirmed: true,
      confirmedAt: new Date(),
      confirmationTokenHash: null,
      updatedAt: new Date(),
    })
    .where(eq(schema.subscribers.confirmationTokenHash, confirmationTokenHash))
    .returning();

  return subscriber ?? null;
}

export async function unsubscribeSubscriber(unsubscribeTokenHash: string) {
  const [subscriber] = await db
    .update(schema.subscribers)
    .set({
      status: 'unsubscribed',
      confirmed: false,
      unsubscribedAt: new Date(),
      unsubscribeTokenHash: null,
      updatedAt: new Date(),
    })
    .where(eq(schema.subscribers.unsubscribeTokenHash, unsubscribeTokenHash))
    .returning();

  return subscriber ?? null;
}

export async function listConfirmedSubscribers() {
  return db
    .select()
    .from(schema.subscribers)
    .where(eq(schema.subscribers.status, 'confirmed'));
}

export interface CreateIssueInput {
  slug: string;
  subject: string;
  html: string;
  articleSlugs: string[];
  previewTokenHash: string;
  approvalTokenHash: string;
}

export async function createNewsletterIssue(input: CreateIssueInput) {
  const [issue] = await db
    .insert(schema.newsletterIssues)
    .values(input)
    .returning();
  return issue;
}

export async function getIssueByApprovalHash(hash: string) {
  const [issue] = await db
    .select()
    .from(schema.newsletterIssues)
    .where(eq(schema.newsletterIssues.approvalTokenHash, hash))
    .limit(1);
  return issue ?? null;
}

export async function getIssueByPreviewHash(hash: string) {
  const [issue] = await db
    .select()
    .from(schema.newsletterIssues)
    .where(eq(schema.newsletterIssues.previewTokenHash, hash))
    .limit(1);
  return issue ?? null;
}

export async function updateIssue(
  id: number,
  values: {
    status?: string;
    approvedAt?: Date;
    sentAt?: Date;
    resendBroadcastId?: string;
    recipientCount?: number;
  }
) {
  const [issue] = await db
    .update(schema.newsletterIssues)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(schema.newsletterIssues.id, id))
    .returning();
  return issue ?? null;
}