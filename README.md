# EventFlow

### Plan. Conduct. Evaluate. Certify.

**A unified platform for managing the complete lifecycle of an event.**

EventFlow is a product I'm building to simplify how events are organized and managed. From participant registration to final certificate distribution, the goal is to bring the entire process into one connected platform.

Organizing an event often means switching between forms, spreadsheets, email services, judging sheets, and certificate generators. These disconnected tools create repetitive work, scattered information, and unnecessary complexity.

I believe event management should be more organized than that.

**EventFlow aims to bring every stage of an event under one roof.**

---

## Overview

EventFlow is designed for small and medium-sized technical and academic events, including:

- Hackathons
- Coding competitions
- Pitching competitions
- Workshops and technical sessions
- Community and ambassador-led events

Rather than treating registration, communication, evaluation, and certification as separate activities, EventFlow connects them through a centralized workflow.

## The Problem

Most event organizers rely on multiple independent tools to conduct an event.

A typical workflow involves:

1. Creating registration forms.
2. Collecting and organizing participant information.
3. Sending confirmation emails and announcements.
4. Coordinating judges and collecting scores.
5. Preparing rankings and final results.
6. Generating and distributing certificates.

Managing these stages separately introduces unnecessary manual work and makes it difficult to maintain consistency across the event.

EventFlow is being built to solve this problem through a centralized event management system.

## Core Features

| Feature | Description |
|---|---|
| Event Management | Create and manage events through a centralized dashboard. |
| Custom Registration | Build registration forms with configurable fields. |
| Participant Management | Organize, search, filter, and manage participant records. |
| Email Communication | Use reusable templates and bulk email communication. |
| Digital Judging | Configure evaluation criteria and allow judges to submit scores. |
| Results & Rankings | Calculate scores, generate rankings, and publish results. |
| Certificate Generation | Generate personalized participation and winner certificates. |
| Certificate Verification | Verify certificates using unique IDs and QR codes. |

## Event Lifecycle

The platform follows a connected event lifecycle:

```text
Create Event
     |
     v
Registration
     |
     v
Participant Management
     |
     v
Communication
     |
     v
Judging & Evaluation
     |
     v
Results & Rankings
     |
     v
Certificate Generation
     |
     v
Event Completed
```

Each stage uses information from the previous stages, reducing duplicate data entry and keeping the entire process organized.

## Technology Stack

EventFlow is being developed using the MERN ecosystem with JavaScript.

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite |
| Language | JavaScript |
| Styling | Tailwind CSS + shadcn/ui |
| Routing | React Router |
| Backend | Node.js + Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Validation | Zod |
| Version Control | Git + GitHub |

### Architecture

The application follows a client-server architecture.

- **Frontend:** Handles the user interface and client-side interactions.
- **Backend:** Manages business logic, API endpoints, validation, and authorization.
- **Database:** Stores application data using MongoDB and Mongoose.

The objective is to maintain clear separation between application layers and build a foundation that can support future development.

## Development Journey

EventFlow started as an idea to simplify event management. Over time, it evolved into a more structured product with a defined workflow, feature set, and technical direction.

Some of the major milestones so far:

- Defined the core problem and product vision.
- Identified the primary users: organizers, participants, judges, and certificate verifiers.
- Prepared a detailed feature brief covering the initial 16 application screens.
- Divided the product into development phases.
- Finalized the MERN stack after evaluating the initial Next.js approach.
- Prepared the development environment and MongoDB Atlas setup.
- Established a block-by-block development approach focused on implementation, testing, and review.

The application foundation, administrator workspace, and organizer event management are in place.

## Development Roadmap

Development is divided into milestones so that each part can be implemented and verified independently.

### Phase 1: Application Foundation

- [x] Define product vision and requirements.
- [x] Prepare the UI/UX feature brief.
- [x] Finalize the technology stack.
- [x] Prepare the development environment.
- [x] Set up MongoDB Atlas.
- [x] Complete and verify frontend and backend foundations.
- [x] Establish API communication and database connectivity.

### Phase 2: Core Platform

- [x] Landing page.
- [x] Organizer registration and login.
- [x] Organizer dashboard.
- [x] Event creation and management.
- [x] Custom registration form builder.
- [x] Public registration pages.
- [x] Participant management.

### Phase 3: Event Operations

- [x] Email templates and bulk communication.
- [x] Judging configuration and event-scoped invitations.
- [x] Judge dashboard and scoring.
- [x] Automated score calculation.
- [x] Results, rankings, tie resolution, and publication.

### Phase 4: Certification

- [x] Certificate template configuration.
- [x] Personalized certificate generation.
- [x] Winner certificates.
- [x] Certificate distribution.
- [x] QR-based certificate verification.

### Phase 5: Testing and Deployment

- [x] Local workflow tests and mobile-width browser smoke.
- [x] Authentication and authorization checks.
- [ ] Security improvements.
- [ ] Performance and reliability testing.
- [ ] Production deployment.

*Roadmap items describe planned work unless explicitly marked as completed.*

## Development Principles

The intention is to build EventFlow as a maintainable product rather than a collection of disconnected features.

The development process follows a few principles:

- **Incremental development:** Build and verify one functional block at a time.
- **Maintainable architecture:** Keep frontend, backend, and database responsibilities separate.
- **Security:** Protect application data and enforce authorization on the server.
- **Validation:** Validate incoming data before processing it.
- **Reliability:** Test features instead of assuming they work.
- **Scalability:** Make architectural decisions that leave room for future improvements.

## Local development and account setup

Use Node.js 24 LTS for the release image and the committed npm lockfile. Copy `.env.example` to a private `.env`. The API and administrator provisioning command must use the same intended MongoDB database.

```sh
npm ci
npm run server
# In a separate terminal
npm run dev
```

Open Vite at `http://localhost:5173` and check API readiness at `http://localhost:5000/api/health/db`. Use the same host name in both URLs for cookie behavior. For administrator setup, run `npm run admin:create` in a trusted terminal with private configuration loaded. The existing CLI prompts for the administrator details and masks password input. Organizer and participant accounts use the public signup flow.

Account authentication uses Argon2id, MongoDB-backed Express sessions, HttpOnly cookies, and session-bound CSRF protection. Session cookies are Secure in production. Role selection is checked after successful password verification. A missing browser session after login is reported separately from rejected credentials.

## Release workflows

- **Judging.** In **Judging & Rubrics**, close registration, save weighted criteria, select eligible participants, and choose **Generate marksheet link**. Copy the private URL while it is displayed. It opens the slider marksheet directly, and one **Submit Marksheet** action finalizes the scores for organizer review and rankings. Existing direct links and scores remain usable. If a link is lost, **Replace link** creates a new one and invalidates the previous URL.
- **Registration ownership.** Guest registration remains open without an account. A participant can request a 30-minute mailbox link from My Events. Open that link while signed in as the participant and confirm. The API atomically links eligible existing registrations for that mailbox to the account. Future guest registrations can be claimed with a new link. Changing a registration's email clears its old account linkage. The participant sees only their own registrations and published personal results.
- **Issuance.** Complete the event and publish final results if it was judged. Set the organization, wording, signatory, and optional bounded JPEG logo. Download a marked preview PDF or issue up to 250 selected eligible credentials per transaction. Repeating the same selection skips already-issued awards. Each issued credential has its own random ID and QR verification URL. Download PDFs or ZIP archives, queue delivery, and review retry status in the event workspace.
- **Verification and revocation.** `/verify` accepts a credential ID and `/verify/:publicId` opens its record without login. EventFlow reports whether the record matches a stored issuance. The issuer is responsible for the underlying claim. In **Admin ? Credential Registry**, authorized administrators can search, inspect, and revoke a credential using a required internal reason. Revocation is irreversible through the app. The public QR keeps resolving to a Revoked record. New historical downloads carry a revocation marker, and queued delivery checks status before sending.
- **Settings.** All three account roles can edit their own display name and use Light, Dark, or System appearance. Font size and appearance persist on that browser, and English is the only interface language. Judges have local appearance controls without profile access.

## Credential retention and database changes

MongoDB's existing Certificate collection is the independent registry. Each issuance persists the recipient, event name and date, issuer, wording, signatory, and verification URL. New records add event type, organizer display information, optional logo, and rendering version. Revocation adds an atomic status transition, timestamp, administrator reference, and private reason. Verification and historical PDFs read the saved snapshot, with no dependency on the event or organizer document. Public verification uses an explicit allowlist and sends `Cache-Control: no-store`.

Event deletion removes the workspace and quota usage. Existing operational registration, scoring, and delivery records are retained without a live workspace. The existing restriction on deleting events with registration history and no certificates is preserved. When certificates exist, deletion checks their required snapshots and is rejected if they are incomplete. It keeps all credential records, ownership links and revocation history. Logout, organizer suspension and deletion of the organizer document leave retained credentials intact. EventFlow has no organizer account-deletion UI. Authorized participants can download claimed PDFs after event deletion. The matching recipient account can use a previously delivered claim link after deletion.

Existing valid public IDs and issuance facts stay in place. Legacy records without an explicit status are read as valid. Optional legacy metadata is left empty where it was never captured. Existing account-linked scores use the original evaluation key, while new judges use the invitation ID. These changes require no bulk data migration. If a legacy record fails the deletion check, recover the exact missing fields from authoritative issuance artifacts before deleting its workspace. Keep the workspace and record while unresolved. In production, authenticated downloads can regenerate legacy PDFs whose saved QR points to an insecure, local, or default Northflank service origin using the same ID and the configured stable public domain. Previously distributed PDFs cannot change remotely.

Before release, verify MongoDB's unique indexes for normalized account email, event slug, registration ID and event/email, evaluation event/judge/registration, credential public ID and event/registration, and email delivery idempotency keys. Ensure the registration ownership lookup indexes and credential registry date/status indexes are built. MongoDB Atlas must support transactions and permit the service network to connect. Use backups and periodically rehearse a restore of the credential collection, indexes, and ownership references. Keep service availability, stable domain, backup access, and data retention in the operating policy. Handle verified privacy and legal requests through authorized operators under that policy. Continued online verification depends on that operational support.

## Regression tests

`npm test` starts a fresh loopback replica set, overrides the inherited MongoDB and email configuration with isolated fixtures, and closes the replica set after running the suites. Provider tests use mocked transport. Database-backed test files require the runner. Use `MONGOMS_SYSTEM_BINARY` to specify an installed compatible `mongod` when automatic binary download is unavailable.

```sh
npm test
npm run test:workflow
npm run build
git diff --check
```

The repository has no lint script. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for release verification results and pending checks.

## Render and Mailjet setup

1. Create a [Mailjet Free account](https://documentation.mailjet.com/hc/en-us/articles/8625025643803-Mailjet-Subscription-Management). Add `eventflow22@gmail.com` under Sender Domains & Addresses and use the mailbox confirmation to activate it. Check that it is approved for the API key you will use. Gmail sender verification and inbox delivery require manual confirmation. [Sender verification](https://documentation.mailjet.com/hc/en-us/articles/360042759253-How-to-add-a-sender-address)
2. Copy the key and secret from [API Key Management](https://documentation.mailjet.com/hc/en-us/articles/360043225693-What-is-an-API-key). Set these values in your private local environment.

   ```env
   EMAIL_PROVIDER=mailjet
   MAILJET_API_KEY=
   MAILJET_API_SECRET=
   EMAIL_FROM="EventFlow <eventflow22@gmail.com>"
   EMAIL_REPLY_TO=eventflow22@gmail.com
   ```

3. Restart the local API. Sign in as a test organizer with a mailbox you control and use **Send Test** in the event's email workspace. Check the provider activity and the inbox or spam folder. Provider acceptance alone does not establish inbox delivery.
4. In Render, configure a single **Free Web Service** using the existing Dockerfile. Use `NODE_ENV=production`, `SERVE_FRONTEND=true`, and `PORT=10000` or Render's supplied port. Set `PUBLIC_APP_URL` and `CORS_ORIGIN` to the service's final HTTPS origin. Leave `VITE_API_URL` unset for the same-origin build. Add private runtime values for `MONGODB_URI`, `MONGODB_DB_NAME`, `SESSION_SECRET`, `CERTIFICATE_CLAIM_SECRET`, and the Mailjet variables above. Keep the session and certificate claim secrets stable and at least 32 characters. Allow service connectivity to the Atlas replica set. Set the Render health check to `/api/health`. [Render web services](https://render.com/docs/web-services) ? [Render health checks](https://render.com/docs/health-checks)
5. After deployment approval, deploy and verify health, authenticated navigation, and direct links. Send one controlled test email from the hosted organizer workspace and inspect provider activity and inbox delivery. Verify a test registration and a certificate PDF attachment before sending a larger campaign. Keep the public origin stable or preserve redirects for issued QR codes.

Render Free blocks SMTP ports 25, 465, and 587. Mailjet sends through its HTTPS API. Gmail SMTP and Resend remain selectable for other environments. Render spins down idle Free services after 15 minutes. Email workers cannot run during sleep. Pending work stays in MongoDB and resumes when EventFlow starts. Interrupted attempts whose acceptance is unknown are held for review. Mailjet's documented Free allowance is 200 emails per day and 6,000 per month. Mailjet can queue sends over the daily allowance. EventFlow records provider acceptance separately from delivery. Definite failures remain subject to the existing bounded manual retry, and ambiguous Mailjet attempts remain held even if the provider changes. [Render Free limits](https://render.com/docs/free) ? [Mailjet Free plan limits](https://documentation.mailjet.com/hc/en-us/articles/19154256993051-Understanding-Mailjet-Free-Plan-Limits)

### Release verification checklist

1. Verify runtime secrets, indexes, Atlas connectivity, health, HTTPS forwarding, and direct SPA links using a staging or disposable environment.
2. Provision one test administrator interactively. Check all account portals, session refresh, logout and suspension.
3. Create a test event. Publish its form, register as a guest, inspect the roster, and verify export and the configured provider's delivery in an approved test mailbox.
4. Open a judge email in a signed-out browser. Save drafts, submit marks, and verify lock, reissue, and revocation. Publish results.
5. Claim the registration from a participant account and check that personal results appear. Issue a participation and winner PDF, inspect the template and QR, and claim the credential by email.
6. Delete the disposable workspace. Confirm the original QR and a claimed PDF still work. Revoke through the admin registry and verify the public detail reports Revoked without private audit information.
7. On a physical phone, scan a printed PDF and verify the exact stable domain. Check the public form, marksheet, verification, settings and dashboard at narrow widths, in both themes and with larger text.
