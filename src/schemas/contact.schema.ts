import { z } from 'zod';

export const ContactSchema = z.object({
  name: z.string().min(1, "Contact name cannot be empty"),
  title: z.string().min(1, "Contact job title cannot be empty"),
  linkedinUrl: z.string().url("Invalid LinkedIn URL").optional().nullable(),
  personId: z.string().optional().nullable()
});

export type Contact = z.infer<typeof ContactSchema>;
