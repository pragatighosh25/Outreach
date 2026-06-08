# Reachflow Outreach Automation Engine

Reachflow is a production-grade, end-to-end prospecting and outbound outreach pipeline automation engine. Designed with SOLID principles and structured using TypeScript, the engine takes a seed domain, discovers lookalike companies, filters target decision-makers, extracts verified business emails, constructs personalized templates, and dispatches them via Brevo transactional SMTP API with robust safety checkpoints.

---

## 🏗️ Architecture & Component Design

The engine follows a modular, layer-separated architecture to ensure scalability, robust error tolerance, and ease of testing.

```mermaid
graph TD
    A[Seed Domain] -->|runOceanStage| B[Ocean.io Stage]
    B -->|Discover Lookalike Companies| C[Prospeo Search Stage]
    C -->|Filter by Target Roles| D[Prospeo Enrich Stage]
    D -->|Resolve & Verify Emails| E[Email Generation Stage]
    E -->|Template Outbound Drafts| F[Interactive Safety Checkpoint]
    F -->|--dry-run or Exit| G[Terminal Exit / Stop]
    F -->|User Approval 'y'| H[Brevo Sending Stage]
    H -->|--test-email Mode| I[Redirect to SENDER_EMAIL/TEST_EMAIL]
    H -->|Live Mode| J[Send to Prospects]
```

### 1. Data Schemas & Types (`src/schemas/`)
Defines strict runtime validation constraints using Zod and compiles TypeScript types to ensure data consistency across API boundaries:
* [company.schema.ts](file:///d:/reachflow/src/schemas/company.schema.ts): Validates names and domains for lookalike companies.
* [contact.schema.ts](file:///d:/reachflow/src/schemas/contact.schema.ts): Validates contact profile details, job titles, and LinkedIn URLs.
* [email.schema.ts](file:///d:/reachflow/src/schemas/email.schema.ts): Validates fields for generated outreach emails (company, name, role, email structure, subject, body, status).

### 2. API Clients (`src/clients/`)
Handles raw HTTP queries to external API service endpoints using Axios:
* [ocean.client.ts](file:///d:/reachflow/src/clients/ocean.client.ts): Integrates with Ocean.io `/v3/search/companies` lookalike companies endpoint.
* [prospeo.client.ts](file:///d:/reachflow/src/clients/prospeo.client.ts): Integrates with Prospeo `/search-person` for contact discovery and `/enrich-person` / `/bulk-enrich-person` for email lookup.
* [brevo.client.ts](file:///d:/reachflow/src/clients/brevo.client.ts): Integrates with Brevo `/v3/smtp/email` for transactional SMTP dispatching.

### 3. Pipeline Stages (`src/pipeline/stages/`)
Orchestrates and executes operations for each specific step in the outreach flow:
* [ocean.stage.ts](file:///d:/reachflow/src/pipeline/stages/ocean.stage.ts): Discovers and deduplicates lookalikes for a seed domain.
* [prospeo.stage.ts](file:///d:/reachflow/src/pipeline/stages/prospeo.stage.ts): Discovers contacts across the domains. Filters candidates using robust role matching (CEO, CTO, VP Product, VP Engineering, etc.) and ignores false positives (e.g., "business partner").
* [prospeo-enrich.stage.ts](file:///d:/reachflow/src/pipeline/stages/prospeo-enrich.stage.ts): Resolves verified email addresses for candidates, pausing between requests to respect rate limits.
* [email.stage.ts](file:///d:/reachflow/src/pipeline/stages/email.stage.ts): Generates outreach message content using outreach templates and validates records against the email schema.
* [brevo.stage.ts](file:///d:/reachflow/src/pipeline/stages/brevo.stage.ts): Sends outreach emails via Brevo SMTP API, handling retries and redirecting to the test email address when in test mode.

### 4. Utilities (`src/utils/`)
Contains common helpers used throughout the application lifecycle:
* [retry.ts](file:///d:/reachflow/src/utils/retry.ts): Exponential backoff utility that automatically triples wait times upon hitting 429 rate limit statuses.
* [logger.ts](file:///d:/reachflow/src/utils/logger.ts): Custom logger utilizing Chalk colors and Ora spinners to format CLI output.
* [dedupe.ts](file:///d:/reachflow/src/utils/dedupe.ts): Deduplicates domains, contacts, and emails.
* [validation.ts](file:///d:/reachflow/src/utils/validation.ts): Integrates safe and strict Zod parsing validation.

---

## 🛠️ Environment Configuration

To run the outreach engine, create a `.env` file at the root of the workspace:

```env
OCEAN_API_KEY=your_ocean_api_key_here
PROSPEO_API_KEY=your_prospeo_api_key_here
BREVO_API_KEY=your_brevo_api_key_here
SENDER_EMAIL=outreach@yourcompany.com
TEST_EMAIL=developer@example.com
```

*Note: All mock modes and fake fallback data options are disabled. Valid API keys are required for execution.*

---

## 🚀 Execution Guide

Run the pipeline using `npx ts-node` with various operational modes.

### A. Dry Run Mode (Preview Outbound Messages)
Runs the entire pipeline (company discovery, contact retrieval, email verification, template generation) and displays the interactive checkpoint table of target prospects, then exits without sending:
```bash
npx ts-node src/index.ts zuddl.com --dry-run
```

### B. Safe Test Email Mode (Testing SMTP & Delivery)
Runs the entire pipeline but routes all generated outreach emails to the developer's inbox (`TEST_EMAIL`) instead of the actual prospects. Excellent for testing layout and transactional SMTP dispatching:
```bash
npx ts-node src/index.ts zuddl.com --test-email
```

### C. Live Outreach Sending (Interactive Dispatch)
Runs the end-to-end pipeline, prints the checkpoint summary table, prompts the user for final approval `(y/n)`, and sends live emails to prospects via Brevo:
```bash
npx ts-node src/index.ts zuddl.com
```

---

## 🧪 Automated Testing Commands

Each stage is equipped with a standalone test script to verify API connections, payloads, and validation constraints independently.

### 1. Ocean.io Stage Test
```bash
npm run test:ocean zuddl.com
```
Validates lookalike company discovery and schema compliance.

### 2. Prospeo Stage Test
```bash
npm run test:prospeo accelevents.com
```
Validates role filtering, pagination, and decision-maker contact mapping.

### 3. Brevo Transactional Email Test
```bash
npm run test:brevo
```
Sends a single test transactional email to `TEST_EMAIL` using the configured sender identity to check Brevo API integration.
