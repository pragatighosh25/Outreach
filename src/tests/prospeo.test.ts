import dns from 'dns';
import dotenv from 'dotenv';
import { runProspeoStage } from '../pipeline/stages/prospeo.stage';
import { logger } from '../utils/logger';

dns.setDefaultResultOrder('ipv4first');

dotenv.config();

async function runTest() {
  const domain = process.argv[2] || 'hopin.com';
  
  logger.heading(`Testing Prospeo Stage with domain: ${domain}`);
  
  try {
    const results = await runProspeoStage([{ name: 'Test Company', domain }]);
    console.log('\nResults:');
    console.log(JSON.stringify(results, null, 2));
    logger.success(`Prospeo test passed! Found ${results.length} decision makers.`);
  } catch (error: any) {
    logger.error('Prospeo test failed:', error);
    process.exit(1);
  }
}

runTest();
