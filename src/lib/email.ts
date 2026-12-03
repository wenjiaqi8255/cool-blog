import { Resend } from 'resend';
import { getResendApiKey, getResendFromEmail } from './env';

export class EmailNotConfiguredError extends Error {
  constructor() {
    super('Email is not configured');
    this.name = 'EmailNotConfiguredError';
  }
}

export function getResend(): Resend {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    throw new EmailNotConfiguredError();
  }
  return new Resend(apiKey);
}

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

async function sendEmail({ to, subject, html, replyTo }: SendEmailInput): Promise<string | undefined> {
  const resend = getResend();
  const from = getResendFromEmail();

  const { data, error } = await resend.emails.send({
    from,
    to: [to],
    subject,
    html,
    replyTo,
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }

  return data?.id;
}

export async function sendConfirmationEmail(
  to: string,
  confirmUrl: string,
  unsubscribeUrl: string
): Promise<void> {
  const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f5f5f5;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 520px; background-color: #ffffff; border-radius: 8px;">
          <tr>
            <td style="padding: 40px 32px;">
              <h1 style="margin: 0 0 16px 0; color: #111111; font-size: 24px; font-weight: 600;">确认订阅</h1>
              <p style="margin: 0 0 24px 0; color: #333333; font-size: 15px; line-height: 1.7;">
                点下面的按钮确认订阅。以后有新文章和阶段更新，我会发到你的邮箱。
              </p>
              <p style="margin: 0 0 28px 0;">
                <a href="${confirmUrl}" style="display: inline-block; padding: 12px 22px; background: #111111; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 14px;">确认订阅</a>
              </p>
              <p style="margin: 0 0 8px 0; color: #999999; font-size: 12px; line-height: 1.6;">
                如果按钮打不开，复制这个地址到浏览器：<br>
                <span style="color: #666666; word-break: break-all;">${confirmUrl}</span>
              </p>
              <p style="margin: 24px 0 0 0; color: #999999; font-size: 12px; line-height: 1.6;">
                不想收到邮件？<a href="${unsubscribeUrl}" style="color: #999999;">退订</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await sendEmail({ to, subject: '确认订阅温嘉琪的博客', html });
}

export async function sendNewsletterPreview(
  to: string,
  subject: string,
  issueHtml: string,
  approveUrl: string,
  previewUrl: string
): Promise<void> {
  const banner = `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FFF8E1;">
    <tr>
      <td style="padding: 20px 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
        <p style="margin: 0 0 8px 0; color: #8A6D3B; font-size: 13px;">这是发给你的预览，名单里的人还没有收到。</p>
        <p style="margin: 0;">
          <a href="${approveUrl}" style="display: inline-block; padding: 10px 18px; background: #111111; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px;">批准并发送</a>
          <a href="${previewUrl}" style="margin-left: 12px; color: #8A6D3B; font-size: 13px;">在浏览器里看</a>
        </p>
      </td>
    </tr>
  </table>`;

  const html = issueHtml.replace('<body', `<body data-preview="true"`).replace(
    /<table role="presentation" width="100%"[^>]*>/,
    (match) => `${match}\n${banner}`
  );

  await sendEmail({ to, subject: `[预览] ${subject}`, html });
}

export async function sendPlainEmail(to: string, subject: string, html: string): Promise<void> {
  await sendEmail({ to, subject, html });
}