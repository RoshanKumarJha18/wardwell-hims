# Wardwell | Hospital Information Management System

Wardwell connects outpatient visits, inpatient admissions and billing for a fictional hospital. A reviewer can register a patient, sign a consultation, allocate a bed, settle the bill and discharge the patient using one Admin session. Separate Reception, Doctor and Billing accounts demonstrate the same handoffs across roles.

![Hospital overview with appointment activity and bed occupancy](docs/walkthrough/02-overview.png)

## Run locally

Use Node.js 24 (or 22.12+), npm and a running MongoDB server. A standalone MongoDB instance works. Run these commands from the repository root.

```sh
npm ci
npm run setup
npm run seed
npm run dev
```

Open [the development app](http://localhost:5173). The Vite server forwards API requests to Express. The [API health endpoint](http://localhost:4000/api/health) reports database connectivity. To run the built application locally, stop the development servers, run `npm run build` and `npm start`, then open [the built app](http://localhost:4000).

Setup creates a local `backend/.env` with a randomly generated reviewer password. Existing environment files are preserved. The seed inserts 24 fictional patients, 6 doctors, 18 beds, a seven-day appointment history and 8 active admissions on the first run. Stable seed IDs preserve reviewer changes on later runs. The sample schedule is relative to the **first seed date**.

## Reviewer accounts

Select **Admin** under **Reviewer access** for the complete walkthrough. Password sign-in also works for every account using the generated `DEMO_PASSWORD` from the environment used for the first seed.

| Role | Email | Main responsibilities |
| --- | --- | --- |
| Admin | `admin@wardwell.example` | Full journey, doctor schedules and bed inventory |
| Reception | `reception@wardwell.example` | Patient records, appointments, admission, balance review and discharge |
| Doctor | `doctor@wardwell.example` | Dr. Kavya Menon's assigned patients, appointments and consultations |
| Billing | `billing@wardwell.example` | Itemised charges, payments and balances |

Reviewer shortcuts explicitly grant access to the selected role. Enable them only for a fictional demo database. Password sign-in remains available with `DEMO_ACCESS=false`.

## Review the patient journey

1. Choose **Register patient** on Overview. Save the details and copy the generated UHID.
2. Choose **Book appointment** from the patient's profile. Select a doctor, date and available half-hour slot.
3. Open **Record consultation**, enter the findings and sign. The appointment becomes **Completed**.
4. Select **Admit patient** from the completed visit and allocate an available bed. Find its number in Bed management to see the occupant.
5. Open the admission and add a room charge plus a lab charge. **Review discharge** shows the outstanding balance.
6. Record a partial payment, inspect the remaining balance and settle it. Review discharge again, enter the summary and confirm.
7. Look up the bed number again. It is available for the next admission. The patient's history retains the original stay, bill and discharge summary.

[Open the screenshot walkthrough](docs/WALKTHROUGH.md) · [Browse the API reference](docs/API.md)

## Project structure

```text
backend/
  scripts/          Local configuration and repeatable demo seed
  src/
    config/         Environment and sample charge catalogue
    controllers/    HTTP handlers for auth, directories and reporting
    db/             MongoDB connection and index readiness
    middlewares/    Authentication, role checks, request validation and errors
    models/         Mongoose schemas, references and unique indexes
    routes/         Endpoints, allowed roles and input contracts
    services/       Session lifecycle, appointment rules and inpatient accounting
    utils/          Hospital dates and shared HTTP errors
    validators/     Zod request schemas
    app.js          Express composition and built frontend hosting
    server.js       Connect, listen and shut down
  test/             HTTP integration tests against a fresh MongoDB database
frontend/
  src/
    components/     Shell, accessible forms, tables and shared controls
    lib/            API requests, session context and display formatting
    pages/          Screens organised by clinical or administrative workflow
    styles/         Dashboard and sign-in styles
    styles.css      Tailwind, theme tokens and shared styles
docs/               API reference and illustrated reviewer walkthrough
```

### Design decisions

- **Appointment integrity.** A partial unique index reserves each doctor's date and time. Cancellation reopens the slot. Saving a signed consultation completes the appointment in a single write.
- **Bed ownership.** An admission and a housekeeping hold both claim a bed through the same indexed collection. MongoDB allows one active claim per bed and one active inpatient stay per patient.
- **Discharge integrity.** Charges, payments, the discharge summary and the active bed claim belong to one stay document. One version-checked write closes the bill and releases the bed. Concurrent edits return a conflict. This works with standalone MongoDB.
- **Money.** All stored amounts use integer paise. Totals are calculated from charge lines and payment entries. A payment cannot exceed the balance. Request IDs make successful payment and charge submissions safe to retry.
- **Sessions.** The browser receives a random HttpOnly cookie. MongoDB stores its digest and expiry. Logout revokes the session immediately. Write requests require an application header, and the API enforces permissions and doctor ownership.
- **Frontend.** React Router handles direct links to records. Tailwind CSS, DM Sans and Lucide provide the shared visual system. Charts show values derived from the database.

## Configuration

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Dedicated MongoDB database URI. Local default is `mongodb://127.0.0.1:27017/wardwell_demo`. |
| `PORT` | Express port, default 4000. |
| `NODE_ENV` | Set to `production` on the HTTPS host to enable Secure cookies. |
| `DEMO_ACCESS` | Set to `true` to enable one-click reviewer roles. Local setup and the demo Blueprint enable this. |
| `DEMO_PASSWORD` | At least 12 characters. Used to hash the new demo accounts during seeding. |
| `TRUST_PROXY_HOPS` | Number of trusted reverse proxies. Local default is 0. |
| `TEST_MONGODB_URI` | Optional MongoDB endpoint for tests. Each run uses a unique database name. |

The example is in [backend/.env.example](backend/.env.example). Keep the live configuration in the host's secret settings. The default rates live in [catalog.js](backend/src/config/catalog.js). Billing staff can adjust the unit price when adding a charge.

## Deployment

[Follow the step-by-step GitHub, Atlas and Render deployment guide](docs/DEPLOYMENT.md).

The React build and Express API share one HTTPS origin. The repository includes a [Render Blueprint](render.yaml). It builds the frontend, seeds the configured demo database and starts Express. The host must be able to reach MongoDB.

1. Push the source to your Git repository and connect it to a new Render Blueprint.
2. Supply a dedicated MongoDB URI including its database name. Allow the service's outbound addresses in the database network settings. Render generates the demo password.
3. After deployment, open the assigned HTTPS origin and select a reviewer role. Open `/api/health` on the same origin and verify `database` is `connected`.
4. For a submission, share the repository URL, the assigned frontend origin, the same origin with `/api/health`, and the walkthrough. If password login is requested, share the demo credentials privately.

The repository's Blueprint declares the service and prompts for the database secret at setup. [Render Blueprint reference](https://render.com/docs/blueprint-spec)

## Verification

```sh
npm test
npm run build
```

Tests exercise real Express endpoints and indexes against a new, uniquely named MongoDB database. They cover the full patient journey, duplicate bookings, duplicate admissions, simultaneous bed and payment claims, overpayment, unpaid discharge, bed release, signed consultation access and logout. The test runner removes its own database on completion.

## MVP boundaries and attribution

The application uses INR, half-hour outpatient slots and Asia/Kolkata for hospital schedules and reports. Admission and discharge inputs use the browser's local time and store UTC instants. Billing covers inpatient stays with manually posted room charges and sample rates. The MVP has no tax, discount or admin override. A bill must contain a charge and have zero balance before discharge.

Lists use client-side search and pagination for the assignment dataset. A larger installation would need server-side pagination. All sample identities and clinical entries are fictional. This application is for evaluation only.

The interface and implementation were created with assistance from OpenAI Codex. Third-party dependencies include React, React Router, Vite, Tailwind CSS, Express, Mongoose, Zod, bcryptjs, Helmet, Lucide and Fontsource DM Sans. The lockfile records the complete dependency versions.
