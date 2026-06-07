import { ProspeoClient } from '../../clients/prospeo.client';
import { Company } from '../../schemas/company.schema';
import { Contact } from '../../schemas/contact.schema';
import { withRetry } from '../../utils/retry';
import { dedupeContacts } from '../../utils/dedupe';
import { logger } from '../../utils/logger';

export interface DiscoveredProspect {
  company: Company;
  contact: Contact;
}

// Target roles list
const TARGET_ROLES = [
  'founder',
  'ceo',
  'cto',
  'vp engineering',
  'vp of engineering',
  'vp product',
  'vp of product',
  'head of product',
  'head of marketing',
  'co-founder',
  'chief executive officer',
  'chief technology officer',
  'vice president of engineering',
  'vice president of product',
  'vp of marketing',
  'vice president of marketing',
  'president',
  'partner',
  'managing director',
  'director of engineering',
  'engineering director',
  'director of product',
  'product director',
  'head of sales',
  'vp sales',
  'vice president of sales',
  'sales director',
  'director of marketing',
  'marketing director',
  'chief operating officer',
  'coo'
];

/**
 * Matches titles against target roles.
 */
function isTargetRole(title: string): boolean {
  const normalizedTitle = title.toLowerCase().trim();

  // Exclude common false positives
  if (
    normalizedTitle.includes('business partner') ||
    normalizedTitle.includes('partner manager') ||
    normalizedTitle.includes('partnership')
  ) {
    return false;
  }

  return TARGET_ROLES.some(role => {
    if (role === 'ceo' || role === 'cto' || role === 'coo' || role === 'partner') {
      // avoid false positives on substrings
      const regex = new RegExp(`\\b${role}\\b`, 'i');
      return regex.test(normalizedTitle);
    }
    // Exact match or sub-phrase match
    return normalizedTitle.includes(role);
  });
}

export async function runProspeoStage(companies: Company[]): Promise<DiscoveredProspect[]> {
  const client = new ProspeoClient();
  const prospects: DiscoveredProspect[] = [];

  logger.startSpinner(`[2/4] Finding decision makers for ${companies.length} companies...`);

  try {
    const domains = companies.map(c => c.domain);
    
    // Find contacts for all domains in one single request(API Call)
    const rawContacts = await withRetry(
      () => client.getContactsByDomains(domains),
      3,
      `Prospeo Search Bulk`
    );

    // Group contacts by company
    for (const company of companies) {
      const companyDomainNormalized = company.domain.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').trim();
      
      const companyContacts = rawContacts.filter(rc => {
        const rcDomainNormalized = rc.companyDomain.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').trim();
        return rcDomainNormalized === companyDomainNormalized;
      });

      // Filter by target roles
      const filteredContacts = companyContacts.filter(contact => {
        return isTargetRole(contact.title);
      });

      // Deduplicate contacts for this company
      const uniqueContacts = dedupeContacts(filteredContacts);

      for (const contact of uniqueContacts.slice(0, 3)) {
        prospects.push({
          company,
          contact: {
            name: contact.name,
            title: contact.title,
            linkedinUrl: contact.linkedinUrl,
            personId: contact.personId
          }
        });
      }
    }
  } catch (error: any) {
    logger.error(`Failed to retrieve contacts in bulk: ${error.message}`);
    throw error;
  }

  // Deduplicate prospects across all companies just in case
  const uniqueProspects: DiscoveredProspect[] = [];
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();

  for (const p of prospects) {
    if (p.contact.linkedinUrl) {
      const url = p.contact.linkedinUrl.toLowerCase().trim();
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        uniqueProspects.push(p);
      }
    } else {
      const nameKey = `${p.contact.name.toLowerCase().trim()}_${p.company.domain}`;
      if (!seenNames.has(nameKey)) {
        seenNames.add(nameKey);
        uniqueProspects.push(p);
      }
    }
  }

  logger.stopSpinnerSuccess(
    `Discovered ${uniqueProspects.length} target contacts`
  );
  
  return uniqueProspects;
}
