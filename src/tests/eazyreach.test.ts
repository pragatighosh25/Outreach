import dns from 'dns';
import dotenv from 'dotenv';
import { runEazyreachStage } from '../pipeline/stages/eazyreach.stage';
import { logger } from '../utils/logger';

dns.setDefaultResultOrder('ipv4first');

dotenv.config();

async function runTest() {
  const linkedinUrl = process.argv[2] || 'https://www.linkedin.com/in/johnbnolt';
  const name = process.argv[3] || 'John Nolt';
  const domain = process.argv[4] || 'accelevents.com';
  
  logger.heading(`Testing Eazyreach Stage with LinkedIn URL: ${linkedinUrl}, Name: ${name}, Domain: ${domain}`);
  
  try {
    const results = await runEazyreachStage([
      {
        company: { name: 'Test Company', domain },
        contact: { name, title: 'VP of Product', linkedinUrl }
      }
    ]);
    console.log('\nResults:');
    console.log(JSON.stringify(results, null, 2));
    logger.success(`Eazyreach test passed!`);
  } catch (error: any) {
    logger.error('Eazyreach test failed:', error);
    process.exit(1);
  }
}

runTest();
