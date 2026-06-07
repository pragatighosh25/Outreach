import chalk from 'chalk';
import ora, { Ora } from 'ora';

let currentSpinner: Ora | null = null;

export const logger = {
  info: (msg: string) => {
    if (currentSpinner) currentSpinner.stop();
    console.log(chalk.blue('ℹ ') + chalk.gray(msg));
  },
  
  success: (msg: string) => {
    if (currentSpinner) currentSpinner.stop();
    console.log(chalk.green('✓ ') + msg);
  },

  warn: (msg: string) => {
    if (currentSpinner) currentSpinner.stop();
    console.log(chalk.yellow('⚠ ') + chalk.yellow(msg));
  },

  error: (msg: string, err?: any) => {
    if (currentSpinner) currentSpinner.stop();
    console.error(chalk.red('✗ ') + chalk.red(msg));
    if (err) {
      if (err.response && err.response.data) {
        console.error(chalk.red(`  Details: ${JSON.stringify(err.response.data)}`));
      } else if (err.message) {
        console.error(chalk.red(`  Message: ${err.message}`));
      } else {
        console.error(chalk.red(`  Error: ${JSON.stringify(err)}`));
      }
    }
  },

  startSpinner: (text: string): Ora => {
    if (currentSpinner) {
      currentSpinner.stop();
    }
    currentSpinner = ora({
      text: chalk.cyan(text),
      color: 'cyan'
    }).start();
    return currentSpinner;
  },

  stopSpinnerSuccess: (text?: string) => {
    if (currentSpinner) {
      if (text) {
        currentSpinner.succeed(chalk.green(text));
      } else {
        currentSpinner.succeed();
      }
      currentSpinner = null;
    }
  },

  stopSpinnerFail: (text?: string) => {
    if (currentSpinner) {
      if (text) {
        currentSpinner.fail(chalk.red(text));
      } else {
        currentSpinner.fail();
      }
      currentSpinner = null;
    }
  },

  heading: (text: string) => {
    if (currentSpinner) currentSpinner.stop();
    console.log('\n' + chalk.bold.underline.magenta(text) + '\n');
  },

  divider: () => {
    if (currentSpinner) currentSpinner.stop();
    console.log(chalk.gray('------------------------------------------------'));
  }
};
