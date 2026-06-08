import dns from 'dns';
import dotenv from 'dotenv';
import { runProspeoStage } from '../pipeline/stages/prospeo.stage';
import { runProspeoEnrichStage } from '../pipeline/stages/prospeo-enrich.stage';
import { logger } from '../utils/logger';

dns.setDefaultResultOrder('ipv4first');

dotenv.config();

async function runTest() {
  const domain = process.argv[2] || 'hopin.com';
  
  logger.heading(`Testing Prospeo Stages (Search & Bulk Enrich) with domain: ${domain}`);
  
  try {
    const prospects = await runProspeoStage([{ name: 'Test Company', domain }]);
    console.log('\nDiscovered Prospects:');
    console.log(JSON.stringify(prospects, null, 2));
    
    if (prospects.length === 0) {
      logger.warn('No prospects discovered, skipping enrichment test.');
      return;
    }

    const enriched = await runProspeoEnrichStage(prospects);
    console.log('\nEnriched Prospects:');
    console.log(JSON.stringify(enriched, null, 2));
    logger.success(`Prospeo test passed! Found and enriched ${enriched.length} contacts.`);
  } catch (error: any) {
    logger.error('Prospeo test failed:', error);
    process.exit(1);
  }
}

runTest();
