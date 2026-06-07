import readline from 'readline';
import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';

import { runOceanStage } from './stages/ocean.stage';
import { runProspeoStage, DiscoveredProspect } from './stages/prospeo.stage';
import { runEazyreachStage, VerifiedProspectEmail } from './stages/eazyreach.stage';
import { runEmailStage } from './stages/email.stage';
import { runBrevoStage, SendStats } from './stages/brevo.stage';
import { OutreachEmail } from '../schemas/email.schema';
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
 * Generates and writes dashboard state JSON file to bridge backend state with dashboard.
 */
async function writeDashboardState(
  stage: string,
  companies: any[],
  prospects: any[],
  emails: any[],
  logs: string[]
) {
  try {
    const statePath = path.join(process.cwd(), 'dashboard-state.json');
    await fs.writeFile(
      statePath,
      JSON.stringify({
        lastUpdated: new Date().toISOString(),
        stage,
        companies,
        prospects,
        emails,
        logs
      }, null, 2)
    );
  } catch (err) {
    // Ignore state file write errors
  }
}

/**
 * Exports contacts and email lists to CSV files.
 */
async function exportToCsv(prospects: DiscoveredProspect[], emails: OutreachEmail[]) {
  const exportsDir = path.join(process.cwd(), 'exports');
  await fs.mkdir(exportsDir, { recursive: true });

  // 1. Contacts CSV
  let contactsContent = 'Company,Contact Name,Job Title,LinkedIn URL\n';
  for (const p of prospects) {
    const comp = p.company.name.replace(/"/g, '""');
    const name = p.contact.name.replace(/"/g, '""');
    const title = p.contact.title.replace(/"/g, '""');
    const link = (p.contact.linkedinUrl || '').replace(/"/g, '""');
    contactsContent += `"${comp}","${name}","${title}","${link}"\n`;
  }
  await fs.writeFile(path.join(exportsDir, 'contacts.csv'), contactsContent);
  logger.info(`CSV exported: exports/contacts.csv (${prospects.length} records)`);

  // 2. Emails CSV
  let emailsContent = 'Company,Contact,Role,Email,Subject,Status\n';
  for (const e of emails) {
    const comp = e.companyName.replace(/"/g, '""');
    const name = e.contactName.replace(/"/g, '""');
    const role = e.contactRole.replace(/"/g, '""');
    const mail = e.email.replace(/"/g, '""');
    const subj = e.subject.replace(/"/g, '""');
    emailsContent += `"${comp}","${name}","${role}","${mail}","${subj}","${e.status}"\n`;
  }
  await fs.writeFile(path.join(exportsDir, 'emails.csv'), emailsContent);
  logger.info(`CSV exported: exports/emails.csv (${emails.length} records)`);
}

/**
 * Runs the end-to-end prospecting pipeline.
 */
export async function runPipeline(seedDomain: string, options: PipelineOptions = {}): Promise<void> {
  const logs: string[] = [];
  const logAndState = async (stage: string, msg: string, comps: any[], pros: any[], ems: any[]) => {
    logs.push(`[${new Date().toLocaleTimeString()}] ${msg}`);
    await writeDashboardState(stage, comps, pros, ems, logs);
  };

  logger.heading(`Starting outreach engine for: ${seedDomain}`);
  await logAndState('init', `Outreach pipeline started for seed: ${seedDomain}`, [], [], []);

  try {
    // Stage 1: Ocean.io
    const companies = await runOceanStage(seedDomain);
    await logAndState('ocean', `Discovered ${companies.length} companies`, companies, [], []);
    if (companies.length === 0) {
      logger.warn('No lookalike companies found. Pipeline ending.');
      return;
    }

    // Stage 2: Prospeo
    const prospects = await runProspeoStage(companies);
    await logAndState('prospeo', `Found ${prospects.length} target decision makers`, companies, prospects, []);
    if (prospects.length === 0) {
      logger.warn('No decision makers found. Pipeline ending.');
      return;
    }

    // Stage 3: Eazyreach
    const verifiedProspects = await runEazyreachStage(prospects);
    await logAndState('eazyreach', `Resolved ${verifiedProspects.length} verified emails`, companies, prospects, []);
    if (verifiedProspects.length === 0) {
      logger.warn('No verified emails found. Pipeline ending.');
      return;
    }

    // Stage 4: Email Generation
    const emails = await runEmailStage(verifiedProspects);
    await logAndState('emails', `Generated ${emails.length} personalized outreach templates`, companies, prospects, emails);

    // Export generated files before approval
    await exportToCsv(prospects, emails);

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
      console.log(
        `${chalk.cyan(e.companyName)} | ${chalk.yellow(e.contactName)} | ${chalk.gray(e.contactRole)} | ${chalk.green(e.email)}`
      );
    }
    logger.divider();

    if (options.dryRun) {
      logger.heading('Dry Run Mode Active: Skipping Sending Phase');
      await logAndState('dryrun', 'Pipeline completed (Dry Run)', companies, prospects, emails);
      return;
    }

    const answer = await askQuestion(chalk.bold.yellow('Send emails? (y/n): '));
    if (answer.toLowerCase() !== 'y') {
      logger.warn('Outreach cancelled by user.');
      await logAndState('cancelled', 'Outreach sending cancelled by user', companies, prospects, emails);
      return;
    }

    // Stage 6: Brevo Sending
    logger.heading('Executing Outreach Sending Phase');
    await logAndState('sending', 'Outreach sending approved by user', companies, prospects, emails);
    
    const stats = await runBrevoStage(emails, {
      testEmailMode: options.testEmailMode
    });

    logger.divider();
    logger.success(`Outreach complete!`);
    console.log(chalk.green(`✓ Sent: ${stats.sent}`));
    console.log(chalk.red(`✗ Failed: ${stats.failed}`));
    console.log(chalk.yellow(`⚠ Skipped: ${stats.skipped}`));
    logger.divider();

    // Re-export emails to update status to "sent" or "failed"
    await exportToCsv(prospects, emails);
    await logAndState('completed', `Outreach finished. Sent: ${stats.sent}, Failed: ${stats.failed}`, companies, prospects, emails);

  } catch (error: any) {
    logger.error('Pipeline crashed:', error);
    logs.push(`[CRITICAL ERROR] ${error.message}`);
    await writeDashboardState('error', [], [], [], logs);
  }
}
