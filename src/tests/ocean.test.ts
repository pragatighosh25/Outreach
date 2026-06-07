import dns from 'dns';
import dotenv from 'dotenv';
import { runOceanStage } from '../pipeline/stages/ocean.stage';
import { logger } from '../utils/logger';

dns.setDefaultResultOrder('ipv4first');

dotenv.config();

async function runTest() {
  const domain = process.argv[2] || 'zuddl.com';
  
  logger.heading(`Testing Ocean.io Stage with domain: ${domain}`);
  
  try {
    const results = await runOceanStage(domain);
    console.log('\nResults:');
    console.log(JSON.stringify(results, null, 2));
    logger.success(`Ocean.io test passed! Found ${results.length} similar companies.`);
  } catch (error: any) {
    logger.error('Ocean.io test failed:', error);
    process.exit(1);
  }
}

runTest();
