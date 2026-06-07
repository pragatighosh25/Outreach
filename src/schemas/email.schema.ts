import { z } from 'zod';

export const OutreachEmailSchema = z.object({
  companyName: z.string().min(1),
  contactName: z.string().min(1),
  contactRole: z.string().min(1),
  email: z.string().email("Invalid email address"),
  subject: z.string().min(1),
  body: z.string().min(1),
  status: z.enum(['pending', 'sent', 'failed', 'skipped'])
});

export type OutreachEmail = z.infer<typeof OutreachEmailSchema>;
