import axios from 'axios';
import { logger } from '../utils/logger';
import { ProspeoClient } from './prospeo.client';

interface Company {
  name: string;
  domain: string;
}

interface Contact {
  name: string;
  title: string;
  linkedinUrl?: string | null;
  personId?: string | null;
}

interface DiscoveredProspect {
  company: Company;
  contact: Contact;
}

interface VerifiedProspectEmail {
  company: Company;
  contact: Contact;
  email: string;
}

export class EazyreachClient {
  private apiKey: string | undefined;
  private clientId: string | undefined;
  private cachedToken: string | null = null;
  private prospeoClient: ProspeoClient | null = null;

  constructor() {
    this.apiKey = process.env.EAZYREACH_API_KEY;
    this.clientId = process.env.EAZYREACH_CLIENT_ID;
    try {
      this.prospeoClient = new ProspeoClient();
    } catch (e) {
      // Prospeo key is not configured, which is fine if we do not need the fallback
    }
    if (!this.apiKey || !this.clientId) {
      throw new Error('EAZYREACH_API_KEY and EAZYREACH_CLIENT_ID must be configured in environment variables.');
    }
  }

  /**
   * Fetches the dynamic Auth Token from the Superflow server.
   */
  async getAuthToken(): Promise<string> {
    if (this.cachedToken) {
      return this.cachedToken;
    }

    try {
      logger.info(`[Eazyreach Client] Fetching authorization token...`);
      const response = await axios.post('https://api.superflow.run/b2b/createAuthToken', {
        clientId: this.clientId,
        clientSecret: this.apiKey
      }, { timeout: 10000 });

      if (response.data && response.data.authToken) {
        this.cachedToken = response.data.authToken;
        return this.cachedToken!;
      }
      throw new Error('No authToken in response payload');
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message;
      logger.error(`[Eazyreach Client] Token generation failed: ${msg}`);
      throw error;
    }
  }

  /**
   * Resolves verified emails for multiple prospects.
   */
  async resolveEmailsBulk(prospects: DiscoveredProspect[]): Promise<VerifiedProspectEmail[]> {
    if (prospects.length === 0) {
      return [];
    }

    const verifiedEmails: VerifiedProspectEmail[] = [];
    const seenEmails = new Set<string>();

    // Resolve concurrently using Promise.all
    const promises = prospects.map(async (prospect) => {
      const linkedinUrl = prospect.contact.linkedinUrl;
      if (!linkedinUrl) {
        logger.info(`[Eazyreach Client] No LinkedIn URL for ${prospect.contact.name}. Skipping.`);
        return null;
      }

      // 1. Try Eazyreach API (Superflow)
      try {
        const result = await this.findEmail(linkedinUrl, prospect.contact.name, prospect.company.domain);
        if (result && result.email) {
          return { prospect, email: result.email };
        }
      } catch (error: any) {
        const message = error.response?.data?.message || error.message;
        logger.warn(`[Eazyreach Client] Superflow lookup failed for ${prospect.contact.name}: ${message}. Trying Prospeo fallback...`);
      }

      // 2. Try Prospeo fallback if configured
      if (this.prospeoClient) {
        try {
          const result = await this.prospeoClient.enrichPerson(linkedinUrl, prospect.contact.name, prospect.company.domain);
          if (result && result.email) {
            logger.info(`[Eazyreach Client] Successfully resolved email via Prospeo fallback: ${result.email}`);
            return { prospect, email: result.email };
          }
        } catch (error: any) {
          logger.error(`[Eazyreach Client] Prospeo fallback enrichment failed for ${prospect.contact.name}: ${error.message}`);
        }
      }

      return null;
    });

    // Wait until ALL promises finish
    const resolved = await Promise.all(promises);

    for (const res of resolved) {
      if (res && res.email) {
        const emailNormalized = res.email.toLowerCase().trim();
        if (!seenEmails.has(emailNormalized)) {
          seenEmails.add(emailNormalized);
          verifiedEmails.push({
            company: res.prospect.company,
            contact: res.prospect.contact,
            email: emailNormalized
          });
        }
      }
    }

    return verifiedEmails;
  }

  /**
   * Resolves a verified work email address using Superflow B2B LinkedIn Email API.
   */
  async findEmail(
    linkedinUrl: string,
    contactName: string,
    companyDomain: string
  ): Promise<{ email: string; verified: boolean } | null> {
    try {
      const authToken = await this.getAuthToken();
      let formattedUrl = linkedinUrl.trim();
      logger.info(`[Eazyreach Client] Calling Superflow B2B API for: ${formattedUrl}`);

      const response = await axios.post(
        'https://api.superflow.run/b2b/linkedin-emails',
        { linkedinUrl: formattedUrl },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          timeout: 15000
        }
      );

      const data = response.data;
      if (data && data.emails && Array.isArray(data.emails) && data.emails.length > 0) {
        // Find verified or probable email
        const verifiedEmail = data.emails.find((e: any) => e.verification === 'verified') || data.emails[0];
        if (verifiedEmail && verifiedEmail.email) {
          logger.info(`[Eazyreach Client] Successfully resolved email: ${verifiedEmail.email} (${verifiedEmail.verification})`);
          return {
            email: verifiedEmail.email,
            verified: verifiedEmail.verification === 'verified'
          };
        }
      }

      logger.warn(`[Eazyreach Client] No email returned by API for: ${contactName}`);
      return null;
    } catch (error: any) {
      const status = error.response?.status;
      const message = error.response?.data?.message || error.message;
      logger.error(`[Eazyreach Client] API Call failed (status ${status}): ${message}`);
      throw error;
    }
  }
}
