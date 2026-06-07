import { BrevoClient } from '../../clients/brevo.client';
import { OutreachEmail } from '../../schemas/email.schema';
import { withRetry } from '../../utils/retry';
import { logger } from '../../utils/logger';

export interface SendStats {
  sent: number;
  failed: number;
  skipped: number;
  results: Array<{
    email: string;
    contactName: string;
    status: 'sent' | 'failed' | 'skipped';
    error?: string;
  }>;
}

export async function runBrevoStage(
  emails: OutreachEmail[],
  options: { testEmailMode?: boolean; dryRun?: boolean } = {}
): Promise<SendStats> {
  const client = new BrevoClient();
  const stats: SendStats = {
    sent: 0,
    failed: 0,
    skipped: 0,
    results: []
  };

  const testEmailRecipient = process.env.TEST_EMAIL || 'developer@example.com';

  if (options.dryRun) {
    logger.info(`[Brevo Stage] Dry run active. Skipping email dispatch.`);
    for (const email of emails) {
      stats.skipped++;
      stats.results.push({
        email: email.email,
        contactName: email.contactName,
        status: 'skipped'
      });
    }
    return stats;
  }

  logger.startSpinner(`Sending outreach to ${emails.length} contacts...`);

  for (const email of emails) {
    const targetEmail = options.testEmailMode ? testEmailRecipient : email.email;
    const recipientDescription = options.testEmailMode 
      ? `${email.contactName} (redirected to ${testEmailRecipient})` 
      : `${email.contactName} <${email.email}>`;

    logger.info(`Sending to ${recipientDescription}...`);

    try {
      // Send email using Brevo SMTP with 2 retries (exponential backoff)
      const success = await withRetry(
        () => client.sendEmail(targetEmail, email.contactName, email.subject, email.body),
        2,
        `Brevo - ${email.contactName}`,
        1000,
        2
      );

      if (success) {
        email.status = 'sent';
        stats.sent++;
        stats.results.push({
          email: email.email,
          contactName: email.contactName,
          status: 'sent'
        });
      } else {
        email.status = 'failed';
        stats.failed++;
        stats.results.push({
          email: email.email,
          contactName: email.contactName,
          status: 'failed',
          error: 'Brevo returned failure status'
        });
      }
    } catch (error: any) {
      email.status = 'failed';
      stats.failed++;
      stats.results.push({
        email: email.email,
        contactName: email.contactName,
        status: 'failed',
        error: error.message || 'Unknown error during dispatch'
      });
      logger.error(`Failed to send email to ${email.email}: ${error.message}`);
    }
  }

  logger.stopSpinnerSuccess(`Finished sending outreach`);
  return stats;
}
