import axios from 'axios';
import { Company } from '../schemas/company.schema';
import { logger } from '../utils/logger';

export class OceanClient {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.OCEAN_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('OCEAN_API_KEY is not configured in the environment variables.');
    }
  }

  /**
   * Finds similar companies (lookalikes) for a seed domain.
   */
  async findLookalikes(domain: string, limit = 5): Promise<Company[]> {
    try {
      logger.info(`[Ocean Client] Finding lookalikes for: ${domain}`);
      const response = await axios.post(
        'https://api.ocean.io/v3/search/companies',
        {
          size: limit,
          fields: ['name', 'domain'],
          companiesFilters: {
            lookalikeDomains: [domain]
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Api-Token': this.apiKey
          },
          timeout: 15000
        }
      );

      const companies: Company[] = [];
      const results = response.data?.companies || [];

      for (const item of results) {
        const comp = item.company;
        if (comp && comp.name && comp.domain) {
          companies.push({
            name: comp.name,
            domain: comp.domain
          });
        }
      }

      return companies;
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || error.response?.statusText || 'Unknown Connection Error';
      logger.error(`[Ocean Client] API Call failed: ${msg}`, error);
      throw error;
    }
  }
}
