import dns from 'dns';
import dotenv from 'dotenv';
import { runPipeline } from './pipeline/pipeline';
import { logger } from './utils/logger';

// Force Node.js to resolve IPv4 addresses first to avoid connection timeouts on dual-stack networks
dns.setDefaultResultOrder('ipv4first');

// Load environment variables
dotenv.config();

async function main() {
  const args = process.argv.slice(2);

  // Filter out flags
  const flags = args.filter(a => a.startsWith('-'));
  const positionals = args.filter(a => !a.startsWith('-'));

  const seedDomain = positionals[0];
  const dryRun = flags.includes('--dry-run');
  const testEmailMode = flags.includes('--test-email');

  if (!seedDomain) {
    logger.error('Missing seed company domain.');
    console.log('\nUsage:');
    console.log('  npm run start <domain> [options]');
    console.log('\nOptions:');
    console.log('  --dry-run      Run pipeline and display emails but do not send them');
    console.log('  --test-email   Send generated outreach to developer TEST_EMAIL instead of contacts');
    console.log('\nExample:');
    console.log('  npm run start zuddl.com --dry-run\n');
    process.exit(1);
  }

  // Basic validation on domain structure (should contain at least one dot)
  if (!seedDomain.includes('.')) {
    logger.error(`Invalid domain name: "${seedDomain}". Must be a valid domain (e.g. zuddl.com).`);
    process.exit(1);
  }

  try {
    await runPipeline(seedDomain, { dryRun, testEmailMode });
  } catch (error: any) {
    logger.error(`CLI execution failed: ${error.message}`);
    process.exit(1);
  }
}

main();
