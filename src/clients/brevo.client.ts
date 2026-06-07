import axios from 'axios';
import { logger } from '../utils/logger';

export class BrevoClient {
  private apiKey: string;
  private senderEmail: string;

  constructor() {
    this.apiKey = process.env.BREVO_API_KEY || '';
    this.senderEmail = process.env.SENDER_EMAIL || 'outreach@yourcompany.com';
    if (!this.apiKey) {
      throw new Error('BREVO_API_KEY is not configured in the environment variables.');
    }
  }

  /**
   * Sends a transactional email using Brevo SMTP.
   */
  async sendEmail(toEmail: string, toName: string, subject: string, bodyContent: string): Promise<boolean> {
    try {
      const response = await axios.post(
        'https://api.brevo.com/v3/smtp/email',
        {
          sender: {
            email: this.senderEmail,
            name: 'Outreach Team'
          },
          to: [
            {
              email: toEmail,
              name: toName
            }
          ],
          subject: subject,
          textContent: bodyContent
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'api-key': this.apiKey
          },
          timeout: 15000
        }
      );

      if (response.status === 201 || response.status === 200) {
        return true;
      }
      
      logger.warn(`[Brevo Client] Send failed with status: ${response.status}`);
      return false;
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message;
      logger.error(`[Brevo Client] Failed to send email to ${toEmail}: ${msg}`);
      return false;
    }
  }
}
