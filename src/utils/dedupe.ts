import { Company } from '../schemas/company.schema';
import { Contact } from '../schemas/contact.schema';
import { OutreachEmail } from '../schemas/email.schema';

/**
 * Deduplicates companies by domain.
 */
export function dedupeCompanies(companies: Company[]): Company[] {
  const seen = new Set<string>();
  return companies.filter(c => {
    const domain = c.domain.toLowerCase().trim();
    if (seen.has(domain)) {
      return false;
    }
    seen.add(domain);
    return true;
  });
}

/**
 * Deduplicates contacts by LinkedIn URL if available, otherwise by name.
 */
export function dedupeContacts(contacts: Contact[]): Contact[] {
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();
  
  return contacts.filter(c => {
    if (c.linkedinUrl) {
      const url = c.linkedinUrl.toLowerCase().trim();
      if (seenUrls.has(url)) {
        return false;
      }
      seenUrls.add(url);
      return true;
    } else {
      const name = c.name.toLowerCase().trim();
      if (seenNames.has(name)) {
        return false;
      }
      seenNames.add(name);
      return true;
    }
  });
}

/**
 * Deduplicates outreach emails by recipient email address.
 */
export function dedupeEmails(emails: OutreachEmail[]): OutreachEmail[] {
  const seen = new Set<string>();
  return emails.filter(e => {
    const email = e.email.toLowerCase().trim();
    if (seen.has(email)) {
      return false;
    }
    seen.add(email);
    return true;
  });
}
