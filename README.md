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

## What's Next?

The next block is deployment preparation and a hosted smoke test with controlled recipients. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for the model and API map.

## Manual workflow check

1. On a disposable database, create an event as an organizer. Publish its registration form and the event. Open the public form and register at least two participants with test mailboxes you control.
2. Open **Judging & Rubrics**, set the weights to total 100%, save the rubric, and close registration. Invite a judge using a controlled address. Sign in with that address in a separate browser profile, reopen the email link, and accept.
3. Refresh judging status as the organizer, confirm the selected participants, and start judging. Confirm the rubric and assignments are locked. As the judge, open **Judge Assignments**, save an incomplete draft, reopen the scorecard, and finalize complete marks. Try Submit All with completed drafts and verify submission counts in the organizer workspace.
4. Open **Results & Rankings**. If scores tie at two decimals, explicitly order the tied participants. Inspect the score breakdown, download the CSV, and publish. Open the shareable results link in a signed-out window and check the public fields.
5. Conclude the event. In **Certificates**, save issuer details and wording, review both previews, and generate certificates for selected participants. Download one PDF and the ZIP. Confirm the top three published ranks use winner certificates. A completed workshop can issue participation certificates directly.
6. Queue a certificate to a controlled inbox. Check provider status and inbox receipt, open the attached PDF, and scan its QR code signed out. Sign in as a participant with the recipient email and open the email's separate claim link. Confirm the participant dashboard offers the download and, for judged events, a results link.

## Deployment prerequisites

- Install locked dependencies with `npm ci`. Build the frontend with `npm run build` and start the API with `npm run server`. Use the deployment secret store for MongoDB Atlas credentials, a strong `SESSION_SECRET`, the existing Gmail settings, and a stable `CERTIFICATE_CLAIM_SECRET` of at least 32 characters.
- Use HTTPS, set `NODE_ENV=production`, and configure `CORS_ORIGIN`, `VITE_API_URL`, `VITE_PUBLIC_APP_URL`, and backend `PUBLIC_APP_URL`. Keep frontend and API same-site for the existing cookie policy. Configure the static host's history fallback for direct links and use `/api/health/db` for database readiness.
- Verify the MongoDB replica-set indexes before opening traffic. Enable `CERTIFICATE_FONT_PATH` if your participants need glyphs outside the built-in font's coverage. PDFKit renders certificates, and JSZip builds bulk archives.
- Run `npm test` against a disposable replica set. `npm run test:workflow` can launch its own test replica set through `mongodb-memory-server`. Set `MONGOMS_SYSTEM_BINARY` to a compatible installed `mongod` if binary download is unavailable. The workflow suite sends mail only through a mocked transport. The frontend build is available, and the repo has no separate lint script.

---

## Internal Developer Operations

### Administrator Provisioning

Administrator accounts (`role: "admin"`) cannot be created through public signup endpoints (`POST /api/auth/signup` rejects `role: "admin"` with `HTTP 403`). Administrators must be provisioned from an authorized server terminal using the interactive CLI script:

```bash
npm run admin:create
```

The script prompts for the administrator's full name, email address, and password using masked interactive terminal input (so credentials are not exposed in shell history or process listings), validates a minimum 12-character password, and hashes it with Argon2id before storing it in MongoDB.

---

## Project Status

**Status:** Active Development

**Current stage** — Judging through certificate distribution is implemented. Hosted verification and production deployment remain open.

See [PROJECT_STATUS.md](PROJECT_STATUS.md) for implementation details and verification results.

**Last Updated:** November 2026

EventFlow is an ongoing independent product initiative by Heramba Mishra.

---

**Built by Heramba Mishra**
