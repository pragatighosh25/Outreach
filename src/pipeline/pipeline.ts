import readline from 'readline';
import chalk from 'chalk';

import { runOceanStage } from './stages/ocean.stage';
import { runProspeoStage } from './stages/prospeo.stage';
import { runProspeoEnrichStage } from './stages/prospeo-enrich.stage';
import { runEmailStage } from './stages/email.stage';
import { runBrevoStage } from './stages/brevo.stage';
import { logger } from '../utils/logger';

export interface PipelineOptions {
  dryRun?: boolean;
  testEmailMode?: boolean;
}

/**
 * Prompts user on the CLI.
 */
function askQuestion(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}



/**
 * Runs the end-to-end prospecting pipeline.
 */
export async function runPipeline(seedDomain: string, options: PipelineOptions = {}): Promise<void> {
  logger.heading(`Starting outreach engine for: ${seedDomain}`);

  try {
    // Stage 1: Ocean.io
    const companies = await runOceanStage(seedDomain);
    if (companies.length === 0) {
      logger.warn('No lookalike companies found. Pipeline ending.');
      return;
    }

    // Stage 2: Prospeo
    const prospects = await runProspeoStage(companies);
    if (prospects.length === 0) {
      logger.warn('No decision makers found. Pipeline ending.');
      return;
    }

    // Stage 3: Prospeo Enrichment
    const verifiedProspects = await runProspeoEnrichStage(prospects);
    if (verifiedProspects.length === 0) {
      logger.warn('No emails found. Pipeline ending.');
      return;
    }

    // Stage 4: Email Generation
    const emails = await runEmailStage(verifiedProspects);

    if (emails.length === 0) {
      logger.warn('No outreach emails generated. Pipeline ending.');
      return;
    }

    // Stage 5: Safety Checkpoint
    logger.divider();
    logger.info(chalk.bold(`${emails.length} emails ready`));
    console.log(chalk.gray(`\nCompany | Contact | Role | Email`));
    logger.divider();
    for (const e of emails) {
      const prospect = verifiedProspects.find(vp => vp.email === e.email);
      const isVerified = prospect ? prospect.verified : false;
      const emailDisplay = isVerified ? chalk.green(e.email) : chalk.yellow(`${e.email} (risky)`);
      console.log(
        `${chalk.cyan(e.companyName)} | ${chalk.yellow(e.contactName)} | ${chalk.gray(e.contactRole)} | ${emailDisplay}`
      );
    }
    logger.divider();

    if (options.dryRun) {
      logger.heading('Dry Run Mode Active: Skipping Sending Phase');
      return;
    }

    const answer = await askQuestion(chalk.bold.yellow('Send emails? (y/n): '));
    if (answer.toLowerCase() !== 'y') {
      logger.warn('Outreach cancelled by user.');
      return;
    }

    // Stage 6: Brevo Sending
    logger.heading('Executing Outreach Sending Phase');
    
    const stats = await runBrevoStage(emails, {
      testEmailMode: options.testEmailMode
    });

    logger.divider();
    logger.success(`Outreach complete!`);
    console.log(chalk.green(`✓ Sent: ${stats.sent}`));
    console.log(chalk.red(`✗ Failed: ${stats.failed}`));
    console.log(chalk.yellow(`⚠ Skipped: ${stats.skipped}`));
    logger.divider();

  } catch (error: any) {
    logger.error('Pipeline crashed:', error);
  }
}
