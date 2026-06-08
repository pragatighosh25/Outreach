# Outbound Outreach Automation Engine Implementation Plan

Build a production-ready outbound outreach automation engine that takes a company domain, discovers lookalike companies, finds decision-makers at those companies, verifies their emails, generates customized templates, asks for approval, and sends them via Brevo.

## User Review Required

> [!IMPORTANT]
> - **Production Mode Only:** The engine runs strictly with live APIs using configured credentials. All fallback mock modes have been completely disabled. Valid API keys for Ocean.io, Prospeo, and Brevo must be supplied in the `.env` file.
> - **CLI Interactive Pipeline:** The primary and only interface is the CLI. The optional Next.js dashboard was not implemented to focus effort on a highly robust CLI with rich logger spinners and an interactive terminal safety checkpoint prompt.
> - **Target Role Matching:** The engine filters decision-makers using a robust keyword filter matching common executive and leadership titles (Founder, CEO, CTO, VP Engineering, VP Product, VP Sales, VP Marketing, etc.) while safeguarding against false positives (e.g., "business partner", "partnership").

## Proposed Changes

We built the project inside `d:\reachflow` using Node.js, TypeScript, and native REST integrations.

---


### Data Schemas & Types

#### [MODIFY] [company.schema.ts](file:///d:/reachflow/src/schemas/company.schema.ts)
Validates company lookalike search outputs:
```typescript
import { z } from 'zod';
export const CompanySchema = z.object({
  name: z.string().min(1, "Company name cannot be empty"),
  domain: z.string().toLowerCase().trim().min(3, "Domain name is too short")
});
export type Company = z.infer<typeof CompanySchema>;
```

#### [MODIFY] [contact.schema.ts](file:///d:/reachflow/src/schemas/contact.schema.ts)
Validates discovered decision-makers:
```typescript
import { z } from 'zod';
export const ContactSchema = z.object({
  name: z.string().min(1, "Contact name cannot be empty"),
  title: z.string().min(1, "Contact job title cannot be empty"),
  linkedinUrl: z.string().url("Invalid LinkedIn URL").optional().nullable(),
  personId: z.string().optional().nullable()
});
export type Contact = z.infer<typeof ContactSchema>;
```

#### [MODIFY] [email.schema.ts](file:///d:/reachflow/src/schemas/email.schema.ts)
Validates generated outbound templates and queue states:
```typescript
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
```

---

### API Clients

#### [MODIFY] [ocean.client.ts](file:///d:/reachflow/src/clients/ocean.client.ts)
Hits the Ocean.io `/v3/search/companies` endpoint to perform a lookalike search on a seed domain. Utilizes `X-Api-Token` header authentication.

#### [MODIFY] [prospeo.client.ts](file:///d:/reachflow/src/clients/prospeo.client.ts)
Integrates with Prospeo's REST API using `X-KEY` header authentication:
- `/search-person` to discover decision-makers by company website filter (with pagination up to 3 pages and a 2.5s rate-limit pause).
- `/enrich-person` and `/bulk-enrich-person` to retrieve/verify email addresses from LinkedIn URLs or names/domains.

#### [MODIFY] [brevo.client.ts](file:///d:/reachflow/src/clients/brevo.client.ts)
Integrates with Brevo transactional email sender via `POST https://api.brevo.com/v3/smtp/email` using header `api-key` validation.

---

### Utilities

#### [MODIFY] [retry.ts](file:///d:/reachflow/src/utils/retry.ts)
Exponential backoff wrapper supporting custom retries and initial delays. Automatically triples backoff time when encountering HTTP 429 rate limit exceptions.

#### [MODIFY] [logger.ts](file:///d:/reachflow/src/utils/logger.ts)
CLI utility wrapping Chalk and Ora to print colored headings, logs, spinner notifications, success/fail logs, and dividers.

#### [MODIFY] [dedupe.ts](file:///d:/reachflow/src/utils/dedupe.ts)
Provides helper functions to deduplicate companies by domain, contacts by LinkedIn URL or name, and email messages by recipient address.

#### [NEW] [validation.ts](file:///d:/reachflow/src/utils/validation.ts)
Helper for Zod parsing, providing both a warning logger version (`validateSafe`) and a strict parser (`validateStrict`).

---

### Pipeline Stages

#### [MODIFY] [ocean.stage.ts](file:///d:/reachflow/src/pipeline/stages/ocean.stage.ts)
Queries lookalike companies from OceanClient, validates details, deduplicates them, and returns up to 5 target companies. Retries up to 3 times on failures.

#### [MODIFY] [prospeo.stage.ts](file:///d:/reachflow/src/pipeline/stages/prospeo.stage.ts)
Collects domains from the lookalike list, fires a single bulk search-person request to Prospeo to find contacts, filters them by target roles using word boundary regexes, and selects up to 3 contacts per company.

#### [NEW] [prospeo-enrich.stage.ts](file:///d:/reachflow/src/pipeline/stages/prospeo-enrich.stage.ts)
Resolves verified emails for the discovered contacts using Prospeo email enrichment. Operates with controlled delays to respect API rate limits.

#### [MODIFY] [email.stage.ts](file:///d:/reachflow/src/pipeline/stages/email.stage.ts)
Invokes outreach templates, fills fields, validates records against `OutreachEmailSchema`, and outputs the draft email queues.

#### [MODIFY] [brevo.stage.ts](file:///d:/reachflow/src/pipeline/stages/brevo.stage.ts)
Sends emails using the Brevo client. If `--test-email` is specified, redirects target recipients to `TEST_EMAIL` instead of prospect addresses. Retries each send up to 2 times.

#### [MODIFY] [pipeline.ts](file:///d:/reachflow/src/pipeline/pipeline.ts)
Orchestrates stages sequentially. Generates and prints an interactive checkpoint table displaying company, contact, role, and email status (verified green vs. risky yellow). Prompts the user before starting the sending phase.

---

### CLI Main Entry Point

#### [MODIFY] [index.ts](file:///d:/reachflow/src/index.ts)
Entry script parsing seed domain, `--dry-run`, and `--test-email` flags. Sets DNS result order to `ipv4first` to prevent connection timeouts on dual-stack network interfaces.

---

## Verification Plan

### Automated Tests
Dedicated test suites validate individual stages:

1. **Ocean.io Test:**
   ```bash
   npm run test:ocean [domain]
   ```
2. **Prospeo Test:**
   ```bash
   npm run test:prospeo [domain]
   ```
3. **Brevo Send Test:**
   ```bash
   npm run test:brevo
   ```

### Manual Verification
- Run dry-runs to preview email personalization and check the safety table layout:
  ```bash
  npx ts-node src/index.ts zuddl.com --dry-run
  ```
- Send simulated emails safely to the developer `TEST_EMAIL` inbox:
  ```bash
  npx ts-node src/index.ts zuddl.com --test-email
  ```
- Trigger live delivery with interactive user confirmations:
  ```bash
  npx ts-node src/index.ts zuddl.com
  ```
