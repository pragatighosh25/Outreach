import { ProspeoClient } from '../../clients/prospeo.client';
import { DiscoveredProspect } from './prospeo.stage';
import { Company } from '../../schemas/company.schema';
import { Contact } from '../../schemas/contact.schema';
import { logger } from '../../utils/logger';
import { withRetry } from '../../utils/retry';

export interface EnrichedProspect {
  company: Company;
  contact: Contact;
  email: string;
  verified: boolean;
}

export async function runProspeoEnrichStage(prospects: DiscoveredProspect[]): Promise<EnrichedProspect[]> {
  const client = new ProspeoClient();

  logger.startSpinner(`[3/4] Resolving and verifying emails for ${prospects.length} contacts...`);

  if (prospects.length === 0) {
    logger.stopSpinnerSuccess(`Found 0 enriched emails`);
    return [];
  }

  // Add 5-second delay to prevent rate-limiting (429) right after search-person stage
  await new Promise(resolve => setTimeout(resolve, 5000));

  try {
    const enrichedProspects: EnrichedProspect[] = [];
    const seenEmails = new Set<string>();

    for (const prospect of prospects) {
      // Small delay between contacts to respect free plan rate limits
      await new Promise(resolve => setTimeout(resolve, 2000));

      const result = await withRetry(
        () => client.enrichPerson(
          prospect.contact.linkedinUrl || null,
          prospect.contact.name,
          prospect.company.domain
        ),
        3,
        `Prospeo Enrich ${prospect.contact.name}`,
        2000
      );

      if (result && result.email) {
        const emailNormalized = result.email.toLowerCase().trim();
        if (!seenEmails.has(emailNormalized)) {
          seenEmails.add(emailNormalized);
          enrichedProspects.push({
            company: prospect.company,
            contact: prospect.contact,
            email: emailNormalized,
            verified: result.verified
          });
        }
      }
    }

    logger.stopSpinnerSuccess(`Found ${enrichedProspects.length} emails`);
    return enrichedProspects;
  } catch (error: any) {
    logger.stopSpinnerFail(`Email enrichment stage failed: ${error.message}`);
    return [];
  }
}
