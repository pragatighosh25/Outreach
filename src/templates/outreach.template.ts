export interface TemplateVariables {
  companyName: string;
  contactName: string;
  contactRole: string;
}

export function renderOutreachTemplate(vars: TemplateVariables): { subject: string; body: string } {
  // Extract first name safely
  const firstName = vars.contactName.split(' ')[0] || 'there';
  
  const subject = `Quick idea for ${vars.companyName}`;
  const body = `Hi ${firstName},

I noticed you're leading ${vars.contactRole} at ${vars.companyName}.

We're building systems that help teams automate outbound prospecting while maintaining personalization.

Would you be open to a quick conversation?

Best,
Pragati`;

  return { subject, body };
}
