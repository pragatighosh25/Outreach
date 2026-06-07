# Reachflow Outreach Automation Engine Walkthrough

Reachflow is a production-grade, end-to-end prospecting and outreach pipeline automation engine. It discovers lookalike companies, filters target decision-makers, extracts verified business emails, constructs personalized templates, and executes secure dispatching.

---

## 🏗️ Architecture & Component Design

The engine follows a modular, layer-separated structure following SOLID principles:

1. **Schemas Layer (`src/schemas/`)**: Defines strict TypeScript interfaces and runtime verification constraints using Zod:
   - [company.schema.ts](file:///d:/reachflow/src/schemas/company.schema.ts)
   - [contact.schema.ts](file:///d:/reachflow/src/schemas/contact.schema.ts)
   - [email.schema.ts](file:///d:/reachflow/src/schemas/email.schema.ts)

2. **Clients Layer (`src/clients/`)**: Manages external API interactions with native HTTP integrations:
   - [ocean.client.ts](file:///d:/reachflow/src/clients/ocean.client.ts) (Lookalike company endpoint `POST /v3/search/companies` with header authentication and pagination support)
   - [prospeo.client.ts](file:///d:/reachflow/src/clients/prospeo.client.ts) (Queries the `/search-person` endpoint to discover target decision-makers and retrieves their LinkedIn URLs)
   - [eazyreach.client.ts](file:///d:/reachflow/src/clients/eazyreach.client.ts) (Performs token exchange and queries the Superflow B2B LinkedIn Email API to resolve emails from LinkedIn URLs, falling back to Prospeo's enrichment API if Superflow fails)
   - [brevo.client.ts](file:///d:/reachflow/src/clients/brevo.client.ts) (Dispatches emails via Brevo SMTP transactional API)

3. **Pipeline Stages (`src/pipeline/stages/`)**: Orchestrates individual stage operations, applying specific policies:
   - [ocean.stage.ts](file:///d:/reachflow/src/pipeline/stages/ocean.stage.ts) (3 Retries, domain deduplication, optimized to query 2 companies to preserve API credits)
   - [prospeo.stage.ts](file:///d:/reachflow/src/pipeline/stages/prospeo.stage.ts) (3 Retries, executes a single bulk lookup for all domains at once to prevent 429 rate limits, handles role filtering with word boundaries, deduplicates contacts)
   - [eazyreach.stage.ts](file:///d:/reachflow/src/pipeline/stages/eazyreach.stage.ts) (Performs token-authenticated LinkedIn email resolution in bulk, deduplicates emails)
   - [email.stage.ts](file:///d:/reachflow/src/pipeline/stages/email.stage.ts) (Deterministic variable templating using `renderOutreachTemplate` with Zod safety check)
   - [brevo.stage.ts](file:///d:/reachflow/src/pipeline/stages/brevo.stage.ts) (2 Retries per email, continues on send failures, redirects target recipients if in test mode)

4. **Pipeline Orchestrator (`src/pipeline/pipeline.ts`)**: Integrates the stages, exports CSV data, prompts the user at the interactive Safety Checkpoint, and synchronizes status with the lightweight dashboard.

---

## 🛠️ Environment Configuration

Generate a local `.env` file at the root:
```env
OCEAN_API_KEY=your_ocean_api_key
PROSPEO_API_KEY=your_prospeo_api_key
EAZYREACH_CLIENT_ID=your_superflow_client_id
EAZYREACH_API_KEY=your_superflow_api_key
BREVO_API_KEY=your_brevo_api_key
TEST_EMAIL=developer@example.com
SENDER_EMAIL=outreach@yourcompany.com
```
*Note: All mock modes and dummy fallback data generators have been completely disabled. Valid API keys are required for each stage to function correctly.*

---

## 🧪 Automated Testing Commands

Reachflow comes with dedicated test suites for every stage of the prospecting flow:

### 1. Ocean.io Lookalike Test
```bash
npm run test:ocean zuddl.com
```
Validates lookalike company discovery and schema consistency.

### 2. Prospeo Decision Makers Test
```bash
npm run test:prospeo accelevents.com
```
Validates target role filtering and deduplication.

### 3. Eazyreach Email Resolution Test
```bash
npm run test:eazyreach <linkedin-url>
```
Validates email verification checks and fallback generators.

### 4. Brevo Email Send Test
```bash
npm run test:brevo
```
Sends a single test email to the developer's address (`TEST_EMAIL`) to validate SMTP connection and templates.

---

## 🚀 CLI Pipeline Execution

### A. Dry Run Mode (For Live Demos)
Run the pipeline, generate emails, display the safety table, and exit without sending:
```bash
npx ts-node src/index.ts zuddl.com --dry-run
```

### B. Email Testing Mode (Safe Testing)
Run the pipeline, but route all output emails to the developer's `TEST_EMAIL` instead of real prospects:
```bash
npx ts-node src/index.ts zuddl.com --test-email
```

### C. Live Outreach Sending (Requires Real Keys)
Runs the end-to-end pipeline, displaying the interactive prompt checkpoint for final approval before dispatching emails via Brevo:
```bash
npx ts-node src/index.ts zuddl.com
```

---

## 📊 CSV Export Data

The engine exports target records to the `exports/` folder automatically:
- **`exports/contacts.csv`**: Contains `Company,Contact Name,Job Title,LinkedIn URL` of all matching prospects.
- **`exports/emails.csv`**: Contains `Company,Contact,Role,Email,Subject,Status` of all email outreach targets.

---

## 🖥️ Optional Next.js Dashboard

The dashboard reads from `dashboard-state.json` and polls status dynamically:

1. Navigate to the dashboard:
   ```bash
   cd dashboard
   ```
2. Start the dev server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` to visualize looking up companies, contacts discovered, template copy preview, send stats, and live terminal console logs.
