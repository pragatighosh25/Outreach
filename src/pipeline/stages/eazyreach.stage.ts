import { EazyreachClient } from '../../clients/eazyreach.client';
import { DiscoveredProspect } from './prospeo.stage';
import { Company } from '../../schemas/company.schema';
import { Contact } from '../../schemas/contact.schema';
import { logger } from '../../utils/logger';

export interface VerifiedProspectEmail {
  company: Company;
  contact: Contact;
  email: string;
}

export async function runEazyreachStage(prospects: DiscoveredProspect[]): Promise<VerifiedProspectEmail[]> {
  const client = new EazyreachClient();

  logger.startSpinner(`[3/4] Resolving and verifying emails for ${prospects.length} contacts...`);

  try {
    const verifiedEmails = await client.resolveEmailsBulk(prospects);
    logger.stopSpinnerSuccess(`Found ${verifiedEmails.length} verified emails`);
    return verifiedEmails;
  } catch (error: any) {
    logger.stopSpinnerFail(`Email resolution stage failed: ${error.message}`);
    return [];
  }
}
