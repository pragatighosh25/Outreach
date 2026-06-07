import axios from 'axios';
import { Contact } from '../schemas/contact.schema';
import { logger } from '../utils/logger';

export class ProspeoClient {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.PROSPEO_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('PROSPEO_API_KEY is not configured in the environment variables.');
    }
  }

  /**
   * Discovers contacts at a company domain (wraps getContactsByDomains).
   */
  async getContactsByDomain(domain: string): Promise<Contact[]> {
    const results = await this.getContactsByDomains([domain]);
    return results.map(r => ({
      name: r.name,
      title: r.title,
      linkedinUrl: r.linkedinUrl,
      personId: r.personId
    }));
  }

  /**
   * Discovers contacts across multiple company domains in a single bulk API call, paginating up to 3 pages.
   */
  async getContactsByDomains(domains: string[]): Promise<(Contact & { companyDomain: string })[]> {
    if (domains.length === 0) {
      return [];
    }

    const contacts: (Contact & { companyDomain: string })[] = [];
    let page = 1;
    let hasMore = true;
    const maxPages = 3;

    try {
      logger.info(`[Prospeo Client] Finding contacts for domains: ${domains.join(', ')}`);

      while (hasMore && page <= maxPages) {
        if (page > 1) {
          logger.info(`[Prospeo Client] Fetching page ${page}...`);
        }
        const response = await axios.post(
          'https://api.prospeo.io/search-person',
          {
            page: page,
            filters: {
              company: {
                websites: {
                  include: domains
                }
              }
            }
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'X-KEY': this.apiKey
            },
            timeout: 25000
          }
        );

        const results = response.data?.results || [];
        if (results.length === 0) {
          hasMore = false;
          break;
        }

        for (const item of results) {
          const p = item.person;
          const c = item.company;
          if (p) {
            const name = p.full_name || `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Unknown';
            const title = p.current_job_title || p.title || 'Employee';
            const linkedinUrl = p.linkedin_url || null;
            const personId = p.person_id || null;
            
            let companyDomain = '';
            if (c?.website) {
              try {
                companyDomain = new URL(c.website).hostname.replace(/^www\./i, '');
              } catch (e) {
                companyDomain = c.website.replace(/^(https?:\/\/)?(www\.)?/i, '').split('/')[0];
              }
            }
            if (!companyDomain && c?.domain) {
              companyDomain = c.domain;
            }

            contacts.push({
              name,
              title,
              linkedinUrl,
              personId,
              companyDomain: companyDomain.toLowerCase().trim()
            });
          }
        }

        const pagination = response.data?.pagination;
        if (pagination && pagination.current_page < pagination.total_page) {
          page++;
          // Wait 2500ms to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 2500));
        } else {
          hasMore = false;
        }
      }

      return contacts;
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message;
      logger.error(`[Prospeo Client] Bulk Search failed: ${msg}`);
      throw error;
    }
  }

  /**
   * Enriches a person to retrieve their email using LinkedIn URL or Name + Domain.
   */
  async enrichPerson(
    linkedinUrl: string | null,
    name: string,
    domain: string
  ): Promise<{ email: string; verified: boolean } | null> {
    try {
      const payload: any = {};
      if (linkedinUrl && linkedinUrl.trim() !== '') {
        payload.data = { linkedin_url: linkedinUrl };
      } else {
        payload.data = {
          full_name: name,
          company_website: domain
        };
      }

      // We accept any email returned
      payload.only_verified_email = false;

      const response = await axios.post(
        'https://api.prospeo.io/enrich-person',
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-KEY': this.apiKey
          },
          timeout: 15000
        }
      );

      const emailData = response.data?.person?.email;
      if (emailData && emailData.email) {
        return {
          email: emailData.email,
          verified: emailData.status === 'VERIFIED'
        };
      }

      return null;
    } catch (error: any) {
      const respData = error.response?.data;
      if (error.response?.status === 400 && respData?.error_code === 'NO_MATCH') {
        logger.info(`[Prospeo Client] No enrichment match found for: ${name}`);
        return null;
      }
      logger.error(`[Prospeo Client] Enrichment API Call failed: ${error.message}`);
      return null;
    }
  }

  /**
   * Enriches up to 50 person records at once using Prospeo's Bulk Enrich Person API.
   */
  async bulkEnrich(
    targets: { personId?: string | null; linkedinUrl?: string | null; name: string; domain: string }[]
  ): Promise<{ email: string; verified: boolean; identifier: string }[]> {
    if (targets.length === 0) {
      return [];
    }

    try {
      const dataPayload = targets.map((t, index) => {
        const item: any = { identifier: String(index) };
        if (t.personId) {
          item.person_id = t.personId;
        } else if (t.linkedinUrl) {
          item.linkedin_url = t.linkedinUrl;
        } else {
          const names = t.name.split(' ');
          item.first_name = names[0] || 'Unknown';
          item.last_name = names.slice(1).join(' ') || 'Unknown';
          item.company_website = t.domain;
        }
        return item;
      });

      const response = await axios.post(
        'https://api.prospeo.io/bulk-enrich-person',
        {
          only_verified_email: false,
          data: dataPayload
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-KEY': this.apiKey
          },
          timeout: 30000
        }
      );

      const enrichedResults: { email: string; verified: boolean; identifier: string }[] = [];
      const matched = response.data?.matched || [];

      for (const item of matched) {
        const emailData = item.person?.email;
        if (emailData && emailData.email) {
          enrichedResults.push({
            email: emailData.email,
            verified: emailData.status === 'VERIFIED',
            identifier: item.identifier
          });
        }
      }

      return enrichedResults;
    } catch (error: any) {
      logger.error(`[Prospeo Client] Bulk Enrichment API Call failed: ${error.message}`);
      throw error;
    }
  }
}
