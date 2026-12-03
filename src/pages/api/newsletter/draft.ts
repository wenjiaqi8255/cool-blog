import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getPublishedArticleBySlug, type Article } from '../../../lib/articles';
import { createNewsletterIssue, updateIssue } from '../../../lib/db';
import { sendNewsletterPreview } from '../../../lib/email';
import { readSecret } from '../../../lib/env';
import { isAdminRequest } from '../../../lib/admin-auth';
import {
  buildIssueContent,
  createToken,
  hashToken,
  NewsletterNotConfiguredError,
} from '../../../lib/newsletter';

const bodySchema = z.object({
  articleSlugs: z.array(z.string().min(1)).min(1).max(5),
});

export const POST: APIRoute = async ({ request, site }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ success: false, error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ success: false, error: 'articleSlugs is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const previewEmail = readSecret('NEWSLETTER_PREVIEW_EMAIL');
    if (!previewEmail) {
      throw new NewsletterNotConfiguredError();
    }

    const origin = site?.origin ?? new URL(request.url).origin;
    const articles: Article[] = [];
    for (const slug of parsed.data.articleSlugs) {
      const article = await getPublishedArticleBySlug(slug);
      if (!article) {
        return new Response(
          JSON.stringify({ success: false, error: `Article not found: ${slug}` }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }
      articles.push(article);
    }

    const content = buildIssueContent(articles, origin, '{{{RESEND_UNSUBSCRIBE_URL}}}');
    const previewToken = createToken();
    const approvalToken = createToken();
    const issueSlug = `issue-${Date.now()}-${articles[0].slug}`.slice(0, 120);

    const issue = await createNewsletterIssue({
      slug: issueSlug,
      subject: content.subject,
      html: content.html,
      articleSlugs: parsed.data.articleSlugs,
      previewTokenHash: await hashToken(previewToken),
      approvalTokenHash: await hashToken(approvalToken),
    });

    const approveUrl = `${origin}/newsletter/approve?token=${encodeURIComponent(approvalToken)}`;
    const previewUrl = `${origin}/articles/${articles[0].slug}`;
    const previewHtml = content.html.replace(
      '{{{RESEND_UNSUBSCRIBE_URL}}}',
      `${origin}/newsletter/unsubscribe`
    );

    await sendNewsletterPreview(previewEmail, content.subject, previewHtml, approveUrl, previewUrl);
    await updateIssue(issue.id, { status: 'preview_sent' });

    return new Response(
      JSON.stringify({
        success: true,
        issueId: issue.id,
        subject: content.subject,
        previewSentTo: previewEmail,
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    if (error instanceof NewsletterNotConfiguredError) {
      return new Response(
        JSON.stringify({ success: false, error: 'Newsletter is not configured' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.error('Newsletter draft error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to prepare newsletter' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};