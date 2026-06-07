import { OceanClient } from '../../clients/ocean.client';
import { Company } from '../../schemas/company.schema';
import { withRetry } from '../../utils/retry';
import { dedupeCompanies } from '../../utils/dedupe';
import { logger } from '../../utils/logger';

export async function runOceanStage(seedDomain: string): Promise<Company[]> {
  const client = new OceanClient();

  //ux
  logger.startSpinner(`[1/4] Finding similar companies for ${seedDomain}...`);

  try {
    // Retry up to 3 times with exponential backoff
    //without: try once-> fail -> end
    //with: try -> fail -> retry
    const rawCompanies = await withRetry(
      () => client.findLookalikes(seedDomain, 5), // return 5 companies
      3,
      'Ocean.io Stage'
    );

    const validatedCompanies = rawCompanies.filter(c => {
      // Validate schema format
      return c.name && c.domain;
    });

    const uniqueCompanies = dedupeCompanies(validatedCompanies);
    
    logger.stopSpinnerSuccess(`Found ${uniqueCompanies.length} similar companies`);
    return uniqueCompanies;
  } catch (error: any) {
    logger.stopSpinnerFail(`Ocean.io Stage failed: ${error.message}`);
    throw error;
  }
}
