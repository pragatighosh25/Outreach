import { Schema } from 'zod';
import { logger } from './logger';

/**
 * Validates data against a Zod schema. Returns the parsed data or null if validation fails.
 */
export function validateSafe<T>(schema: Schema<T>, data: unknown, contextName = 'Validation'): T | null {
  const result = schema.safeParse(data);
  if (result.success) {
    return result.data;
  }
  
  logger.warn(`[${contextName}] Validation failed for object: ${JSON.stringify(data)}. Error: ${result.error.message}`);
  return null;
}
export function validateStrict<T>(schema: Schema<T>, data: unknown, contextName = 'Validation'): T {
  return schema.parse(data);
}
