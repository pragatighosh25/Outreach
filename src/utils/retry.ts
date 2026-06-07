import { logger } from './logger';

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number,
  stageName: string,
  initialDelayMs = 1000,
  factor = 2
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;
      const isRateLimit = error?.response?.status === 429;
      
      // If we have exhausted all retries, fail.
      if (attempt > maxRetries) {
        throw error;
      }

      // Calculate exponential backoff delay.
      // If it is a 429 Rate Limit, we can backoff even longer.
      const multiplier = isRateLimit ? 3 : 1;
      const delay = initialDelayMs * Math.pow(factor, attempt - 1) * multiplier;
      
      const errorMsg = error?.message || 'Unknown error';
      logger.warn(
        `[${stageName}] Attempt ${attempt} failed: ${errorMsg}. Retrying in ${delay}ms...`
      );
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}
