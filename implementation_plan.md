# Outbound Outreach Automation Engine Implementation Plan

Build a production-ready outbound outreach automation engine that takes a company domain, discovers lookalike companies, finds decision-makers at those companies, verifies their emails, generates customized templates, asks for approval, and sends them via Brevo.

## User Review Required

> [!IMPORTANT]
> - **Mock/Real Modes:** In the absence of live API keys, the engine will run in a robust "Fallback/Mock Mode" to generate realistic results for lookalike companies, decision-makers, and email verification. This ensures the engine remains fully runnable and demonstratable in an interview setting without real credentials. If actual API keys are supplied in the `.env` file, the engine will hit the live endpoints.
> - **CLI Interactive vs. Dashboard:** The primary execution mode is the CLI. The Next.js dashboard will be a lightweight optional frontend that visualizes the pipeline logs and progress.

## Proposed Changes

We will build the project inside `d:\reachflow`. We'll initialize a Node.js project, install the necessary dependencies, and construct the directory structure.

---

### Infrastructure & Dependencies

#### [NEW] [package.json](file:///d:/reachflow/package.json)
Initializes the NPM package, listing the dependencies and script shortcuts for stages and tests:
- `typescript`, `ts-node`, `@types/node`
- `axios` (HTTP requests)
- `zod` (validation)
- `dotenv` (environment variables)
- `chalk@4.1.2` (colored console logs - v4 for CJS compatibility)
- `ora@5.4.1` (spinner - v5 for CJS compatibility)
- `csv-writer` (CSV export)

#### [NEW] [tsconfig.json](file:///d:/reachflow/tsconfig.json)
Configures TypeScript compiler settings (target ES2020, module CommonJS, strict mode, resolution node).

#### [NEW] [.env.example](file:///d:/reachflow/.env.example)
Example environment variables file containing placeholders.

---

### Data Schemas & Types

#### [NEW] [company.schema.ts](file:///d:/reachflow/src/schemas/company.schema.ts)
Zod schema for validated company data.
```typescript
import { z } from 'zod';
export const CompanySchema = z.object({
  name: z.string(),
  domain: z.string().toLowerCase()
});
export type Company = z.infer<typeof CompanySchema>;
```

#### [NEW] [contact.schema.ts](file:///d:/reachflow/src/schemas/contact.schema.ts)
Zod schema for validated contacts/decision-makers.
```typescript
import { z } from 'zod';
export const ContactSchema = z.object({
  name: z.string(),
  title: z.string(),
  linkedinUrl: z.string().url().optional().nullable()
});
export type Contact = z.infer<typeof ContactSchema>;
```

#### [NEW] [email.schema.ts](file:///d:/reachflow/src/schemas/email.schema.ts)
Zod schema for email records, templates, and sending status.
```typescript
import { z } from 'zod';
export const OutreachEmailSchema = z.object({
  companyName: z.string(),
  contactName: z.string(),
  contactRole: z.string(),
  email: z.string().email(),
  subject: z.string(),
  body: z.string(),
  status: z.enum(['pending', 'sent', 'failed', 'skipped'])
});
export type OutreachEmail = z.infer<typeof OutreachEmailSchema>;
```

---

### API Clients

#### [NEW] [ocean.client.ts](file:///d:/reachflow/src/clients/ocean.client.ts)
Integrates with Ocean.io `POST /v3/search/companiesDynamic` endpoint. Implements token authentication (`X-Api-Token`), pagination (`searchAfter`), and lookalike search body parameters. Fallbacks to mock lookalikes if no token is found.

#### [NEW] [prospeo.client.ts](file:///d:/reachflow/src/clients/prospeo.client.ts)
Integrates with Prospeo `POST /domain-search` or `POST /search-person` using `X-KEY`. Filters by target roles: Founder, CEO, CTO, VP Engineering, VP Product, Head of Product, Head of Marketing. Includes mock capabilities.

#### [NEW] [eazyreach.client.ts](file:///d:/reachflow/src/clients/eazyreach.client.ts)
Integrates with Eazyreach API (using `EAZYREACH_API_KEY`) for finding verified emails from LinkedIn URLs. Includes mock email resolution (e.g., matching name patterns like `first.last@company.com`).

#### [NEW] [brevo.client.ts](file:///d:/reachflow/src/clients/brevo.client.ts)
Integrates with Brevo `POST https://api.brevo.com/v3/smtp/email` for SMTP transactional email sending.

---

### Utilities

#### [NEW] [retry.ts](file:///d:/reachflow/src/utils/retry.ts)
Exponential backoff function:
- Default parameters: initial delay, factor, max retries.
- Catches HTTP 429 and other transient errors.

#### [NEW] [logger.ts](file:///d:/reachflow/src/utils/logger.ts)
Consistent CLI output helper utilizing Chalk and Ora spinners.

#### [NEW] [dedupe.ts](file:///d:/reachflow/src/utils/dedupe.ts)
Deduplicates companies by domain, contacts by LinkedIn URL/name, and emails by email address.

---

### Pipeline Stages

#### [NEW] [ocean.stage.ts](file:///d:/reachflow/src/pipeline/stages/ocean.stage.ts)
Discovers similar companies for a given domain using `OceanClient`. Handles deduplication and errors.

#### [NEW] [prospeo.stage.ts](file:///d:/reachflow/src/pipeline/stages/prospeo.stage.ts)
Discovers contacts for a list of companies using `ProspeoClient`. Filters by target roles.

#### [NEW] [eazyreach.stage.ts](file:///d:/reachflow/src/pipeline/stages/eazyreach.stage.ts)
Resolves verified emails for the discovered contacts using `EazyreachClient`.

#### [NEW] [email.stage.ts](file:///d:/reachflow/src/pipeline/stages/email.stage.ts)
Generates outreach emails using deterministic templates based on the template details:
```typescript
Subject: Quick idea for {{company}}
Body:
Hi {{firstName}},
I noticed you're leading {{role}} at {{company}}.
...
```

#### [NEW] [brevo.stage.ts](file:///d:/reachflow/src/pipeline/stages/brevo.stage.ts)
Sends approved emails via `BrevoClient`. Tracks stats (sent, failed, skipped).

#### [NEW] [pipeline.ts](file:///d:/reachflow/src/pipeline/pipeline.ts)
Orchestrates the complete pipeline stages, export to CSV (contacts, emails), handles Dry-Run and Email Testing modes, and handles the Interactive Safety Checkpoint.

---

### CLI Main Entry Point

#### [NEW] [index.ts](file:///d:/reachflow/src/index.ts)
Parses CLI command arguments (seed domain, `--dry-run`, `--test-email`), configures environment, and runs the pipeline.

---

### Optional Next.js Dashboard

#### [NEW] [dashboard](file:///d:/reachflow/dashboard/)
A lightweight Next.js app that reads JSON state files/logs produced by the CLI engine and visualizes:
- Discovered companies
- Discovered contacts
- Emails ready/sent
- Pipeline log history

---

## Verification Plan

### Automated Tests
We will build separate test runner files to execute the stages independently:

1. **Ocean Test:**
   ```bash
   npm run test:ocean zuddl.com
   ```
   Verifies lookalike company retrieval.
2. **Prospeo Test:**
   ```bash
   npm run test:prospeo hopin.com
   ```
   Verifies decision-maker retrieval.
3. **Eazyreach Test:**
   ```bash
   npm run test:eazyreach https://linkedin.com/in/some-profile
   ```
   Verifies email resolution and verification status.
4. **Brevo Test:**
   ```bash
   npm run test:brevo
   ```
   Sends a single test email using the configured developer test address.

### Manual Verification
- We will run `npm run start zuddl.com --dry-run` to execute the full pipeline, displaying the interactive table and approval checkpoint, verifying that no actual emails are sent.
- We will run `npm run start zuddl.com --test-email` to execute the full pipeline and send verified emails to `TEST_EMAIL` instead of actual contact emails.
- We will inspect the generated CSV files in `exports/contacts.csv` and `exports/emails.csv`.
