import dns from 'dns';
import dotenv from 'dotenv';
import { BrevoClient } from '../clients/brevo.client';
import { logger } from '../utils/logger';

dns.setDefaultResultOrder('ipv4first');

dotenv.config();

async function runTest() {
  const testEmail = process.env.TEST_EMAIL || 'developer@example.com';
  
  logger.heading(`Testing Brevo Email Send to developer email: ${testEmail}`);
  
  const client = new BrevoClient();
  
  try {
    const success = await client.sendEmail(
      testEmail,
      'Developer Test',
      'Brevo Integration Test Email',
      'This is a validation test email from Reachflow outreach automation engine.'
    );

    if (success) {
      logger.success('Brevo test passed! Email successfully queued/sent.');
    } else {
      logger.error('Brevo test failed: client returned false');
      process.exit(1);
    }
  } catch (error: any) {
    logger.error('Brevo test failed:', error);
    process.exit(1);
  }
}

runTest();
