import { z } from 'zod';

export const CompanySchema = z.object({
  name: z.string().min(1, "Company name cannot be empty"),
  domain: z.string().toLowerCase().trim().min(3, "Domain name is too short")
});

export type Company = z.infer<typeof CompanySchema>;
