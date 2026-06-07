import { VerifiedProspectEmail } from './eazyreach.stage';
import { OutreachEmail, OutreachEmailSchema } from '../../schemas/email.schema';
import { renderOutreachTemplate } from '../../templates/outreach.template';
import { validateSafe } from '../../utils/validation';
import { logger } from '../../utils/logger';

export async function runEmailStage(verifiedProspects: VerifiedProspectEmail[]): Promise<OutreachEmail[]> {
  logger.startSpinner(`[4/4] Generating outreach emails using templates...`);
  
  const generatedEmails: OutreachEmail[] = [];

  for (const prospect of verifiedProspects) {
    const { company, contact, email } = prospect;
    
    // Render the template
    const rendered = renderOutreachTemplate({
      companyName: company.name,
      contactName: contact.name,
      contactRole: contact.title
    });

    const emailObject: OutreachEmail = {
      companyName: company.name,
      contactName: contact.name,
      contactRole: contact.title,
      email: email,
      subject: rendered.subject,
      body: rendered.body,
      status: 'pending'
    };

    // Validate using Zod schema
    const validated = validateSafe(OutreachEmailSchema, emailObject, 'Email Stage');
    if (validated) {
      generatedEmails.push(validated);
    }
  }

  logger.stopSpinnerSuccess(`Generated ${generatedEmails.length} outreach emails`);
  return generatedEmails;
}
