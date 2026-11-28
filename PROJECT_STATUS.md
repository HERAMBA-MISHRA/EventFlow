# EventFlow — Project Status & Full-Stack Development Roadmap

## Mailjet integration and Render preparation

Mailjet is selectable with `EMAIL_PROVIDER=mailjet`. The existing provider interface now supports Mailjet Send API v3.1 over HTTPS, including HTML and text bodies, sender and reply-to names, and Base64 attachments. The Gmail SMTP and Resend paths remain available. Mailjet HTTP and message-level errors return safe summaries. Uncertain outcomes enter the existing manual-review hold, including after a provider switch. Definite failures use the existing bounded manual retry. A provider-accepted message can still be delayed or fail inbox delivery.

- **Files changed.** `server/services/emailProvider.js` adds the adapter. `server/services/emailQueue.js` and `server/models/EmailDelivery.js` record the provider and protect uncertain deliveries. `server/routes/health.js` exposes the MongoDB readiness check at `/api/health` and preserves `/api/health/db`. `server/test/email.test.js` adds Mailjet mocks and queue coverage. `server/test/run-isolated.js` clears inherited Mailjet credentials. `.env.example` and `README.md` document setup. No dependency, frontend, Dockerfile or Docker ignore changes were needed.
- **Verification.** `npm.cmd run test:emails` passed all 17 cases. `npm.cmd test` passed 130 checks across ten suites, including the authentication integration and certificate workflow tests. The tests used disposable MongoDB and mocked outbound delivery. Recovery resumed a pending record and held stale or timed-out Mailjet attempts, including after switching providers. Vite production build and Git whitespace checks passed. The existing large-bundle warning remains.
- **Render readiness.** A local production-mode smoke with isolated MongoDB verified `0.0.0.0`, the configured port, both health paths, SPA deep links, HTTPS-forwarded Secure/HttpOnly/Lax session cookies, production CORS, and certificate links using `PUBLIC_APP_URL`. Docker was unavailable locally. Hosted startup, actual proxy behavior, sender approval, API acceptance and inbox delivery remain unverified.
- **Next steps.** Activate the sender for your Mailjet key, set private runtime variables, and use one controlled mailbox test locally. After deployment approval, configure a single Render Free Docker service with `/api/health` and an HTTPS public origin. Confirm Atlas connectivity and hosted delivery. Workers pause while the Free instance sleeps. Pending jobs remain in MongoDB. See the [Render and Mailjet setup guide](README.md#render-and-mailjet-setup).


## EventFlow 1.0 release candidate

The release candidate is implemented locally. Hosted acceptance, a Docker image build, and physical printed-QR scanning remain pending. No production service, live database, or mail provider was used for this milestone.

| Phase | Current state |
|---|---|
| F1 Account and organizer workflows | Existing admin provisioning and session authentication retained. Password verification precedes role disclosure. Organizer deadline editing and clearer session and configuration feedback are available. |
| F2 Passwordless judging | Reusable private marksheet links, slider drafts, atomic whole-marksheet submission, and organizer review. Legacy scores retain the original identity. |
| F3 Participant workspace | Expiring mailbox claims bind guest registrations to an account. Events, published personal results, and claimed certificates use real records. |
| F4 Credential registry | Immutable issuance snapshots, marked template previews, independent verification and historical PDF downloads, and guarded workspace deletion. Previously issued IDs remain stable. |
| F5 Admin registry | Paginated search, internal detail, and audited, atomic revocation. Public status changes immediately and private reasons stay internal. |
| F6 Profile and preferences | Self-only display-name editing, browser-local Light/Dark/System and text size, shared tokens, useful fallback routes, and removal of dead navigation and misleading showcase controls. |
| F7 Local verification | Isolated MongoDB replica set with mocked mail, regression suites, production bundle, Chromium lifecycle smoke, and PDF QR decoding. |
| F8 Deployment preparation | Same-origin Express/Vite Docker configuration, environment contract, index and retention notes, and a Northflank checklist in [README.md](README.md). |

### Private judging links

Generate a private marksheet link after saving the rubric and selecting eligible participants. EventFlow stores only the token hash for new links. The existing sliders and one-click submission work without a judge account, invitation, email, or activation. Existing participant data, evaluations, and valid direct links are preserved.

### Release checks and limitations

- `npm test` passed 126 checks across ten suites, including seven workflow cases and six standalone frontend auth checks. No suite reported a failed or skipped check. The isolated Windows run used Node 26.13 and the installed MongoDB 7.0.22 binary. The memory-server runner reported a requested MongoDB 8.2.6 version mismatch and used the installed binary.
- The production build passed with a 742.22 kB minified main chunk (196.69 kB gzip). Fifty-six JavaScript files passed syntax checks, and Git whitespace checks passed.
- A separate production-mode startup test passed on disposable MongoDB. It verified readiness, direct SPA URLs, JSON 404 handling for unknown APIs, rejected CORS origins, Secure/Lax cookies with forwarded HTTPS, and rejection of invalid public origins.

- The registry retention regression exercises public verification after organizer logout, event and organizer renaming, suspension, event deletion, and organizer document removal. It also exercises claimed PDF downloads after deletion, authorized revocation, and the public allowlist.
- In the Chromium smoke, seven browser checks passed with no unhandled JavaScript exceptions or unexpected same-origin HTTP errors. The smoke exercised public signup for an event, organizer session refresh, signed-out judging, participant claims and results, profile and appearance settings, and public verification and claimed download after deletion. It checked 390, 820, 1360 and 1600 px widths across representative routes.
- The QR image embedded in an issued-layout fixture PDF was decoded and matched its full HTTPS verification URL. A physical printed scan and the actual stable domain remain staging checks.
- A same-origin build continues to produce one Vite size warning for the main bundle. Landing and event-workspace chunks load on demand. There is no lint script.
- No bulk migration is required. The deployment operator must verify Atlas indexes, check legacy snapshots before deleting workspaces, confirm hosted HTTPS proxy behavior, and validate the configured email provider with an approved staging mailbox. Legacy snapshots with missing facts require reconciliation against issuance records. Optional legacy fields are left empty where information was never recorded.
- Revocation keeps the original record. The current award uniqueness rule allows one issued record per event and registration. The app has no automatic replacement, restoration, organizer account-deletion or credential-purge action.

See the [release checklist and retention policy](README.md#release-verification-checklist). Earlier block notes below record development history and test outcomes for those versions.


**Project Name**: EventFlow  
**Tagline**: Plan. Conduct. Evaluate. Certify.  
**Tech Stack**: React 19, Vite 8, Tailwind CSS v4, React Router v7, GSAP + ScrollTrigger, Node.js, Express 5, Mongoose 9, MongoDB Atlas, Argon2id, Zod, express-session, connect-mongo, csrf-csrf  
**Repository Branch**: `main`  
**Development stage** — Blocks 4A, 4B, 5, and lightweight 6 implement the registration-to-certificate workflow. The developer confirmed Gmail SMTP authentication and live delivery. Production hosting is pending.

**Guiding Principle**: Real functionality over fake displays. Every operational UI element connects directly to verified backend logic and persistent MongoDB data.

---

## 1. System Architecture & Verified Foundations

```
                        [ Client (React 19 + Vite 8) ]
                                      │
            ┌─────────────────────────┼──────────────────────────────┐
            ▼                         ▼                              ▼
      / (Landing)              /signup & /login        /admin, /organizer, /participant
  (Outcrowd Agency UI)      (3-Role Portal Switcher)   /events/create, /events/:id
            │                         │                              │
            └─────────────────────────┼──────────────────────────────┘
                                      ▼
                        [ Reusable Fetch API Client ]
                         src/api/auth.js  src/api/events.js
                          • Double-submit CSRF tokens
                          • credentials: 'include'
                          • Zero tokens in localStorage
                                      │
                                      ▼
                      [ Express 5 Security Pipeline ]
               Helmet 8 • CORS Allowlist • 10kb Body Limit
             MongoStore Sessions (24h TTL) • csrf-csrf • Rate Limiter
                                      │
            ┌─────────────────────────┼──────────────────────────────┐
            ▼                         ▼                              ▼
      /api/health               /api/auth                   /api/events
  (DB Readiness Probe)     (Signup, Login, Logout, Me)   (Full CRUD, Quota Guard)
            │                         │                              │
            └─────────────────────────┼──────────────────────────────┘
                                      ▼
                         [ MongoDB Atlas Database ]
     Collections: `organizers`, `events` (quota source), `registrations`, `sessions`
             (Argon2id Hashed Passwords, Immutable Roles, Concurrency-safe Quota)
```

---

## 2. Completed & Verified Features

### A. Core Authentication & Three-Role Architecture
- **Three Concrete Roles**:
  - `admin` (Platform Administrator / Developer Console)
  - `organizer` (University Event Convener)
  - `participant` (Student / Attendee)
- **Database Model (`server/models/Organizer.js`)**:
  - `role`: enum `['admin', 'organizer', 'participant']` with `immutable: true`.
  - `status`: enum `['active', 'suspended']` with `suspendedAt`, `suspensionReason`, and `sessionVersion` for account governance and session invalidation.
  - `eventCount` is a compatibility mirror. The event collection supplies the quota count, and `eventQuotaVersion` serializes concurrent quota changes.
  - Passwords hashed with Argon2id (19 MiB memory, 2 iterations, 1 parallelism).
  - Globally unique normalized email index (case-insensitive, trimmed).
- **Session Security & CSRF (`server/config/session.js`, `server/middleware/csrf.js`)**:
  - MongoDB-backed server sessions (`eventflow.sid`), `httpOnly: true`, `sameSite: 'lax'`, `secure: true` in production.
  - Session regeneration upon login to defeat session fixation.
  - Double-submit CSRF protection on all mutating routes.
- **Role Portal Login Enforcement (`server/routes/auth.js`)**:
  - Strict matching between requested sign-in portal and account role in MongoDB.
  - Cross-role login attempts rejected with `HTTP 401 ROLE_MISMATCH`.
- **Active Session Collision Guard**:
  - When an already-authenticated user navigates to `/signup` or `/login`, the application detects the existing session and displays an explicit choice.
  - Prevents an active Organizer session from silently hijacking a new Participant registration.
- **Elimination of Unsafe Role Defaults**:
  - `getRoleDashboardPath(role)` fails closed — invalid roles return `null` and redirect to `/login`.

### B. Block 2 — Organizer Event Management and Registration Form Configuration

- **Organizer dashboard.** Reuses the live event list and five-slot quota from `GET /api/events`. It supports text search, status filters, clearing filters, and loading, empty, no-match, and retry states.
- **Event creation and workspace.** Reuses the organizer-only `/events/create` and `/events/:id` routes, the existing event API client, session and CSRF infrastructure, and the existing workspace tabs. The creation form validates before submission and opens the persisted event. Settings edit title, description, venue or link, and capacity. Rubric configuration remains available. The danger zone requires typing `DELETE`. A concurrent duplicate deletion removes only one event and releases only one slot.
- **Event lifecycle.** Draft events can be published or cancelled. Published events can return to draft, be completed, or be cancelled. Completed and cancelled events are terminal. The API rejects invalid transitions and checks partial date edits against the stored dates. Organizers can only manage events they own.
- **Registration form editor.** The existing workspace tab now supports editing, removing and moving custom fields, required and optional settings, configurable choices, and a live preview. Supported types are short text, long text, email, phone number, number, date, dropdown, single-answer multiple choice, and checkbox. Full Name (`fullName`) and Email Address (`email`) have fixed IDs, labels, and types. Other IDs remain stable when fields are edited or reordered.
- **Schema and API.** The Mongoose `Event` document still owns the ordered `formSchema` array and the boolean `formPublished`, which defaults to false. The existing CSRF-protected `PATCH /api/events/:id` validates the mandatory fields, unique IDs, field types, and choice options. A dropdown needs at least one option, and a multiple-choice field needs at least two. Duplicate options are rejected regardless of case. The validator allows up to 40 fields and 30 options per field, subject to the existing JSON request-size limit.
- **Publication.** Save Draft stores the current configuration and sets `formPublished` to false. Publish Form validates and saves the current configuration with `formPublished: true`. Unsaved edits leave the stored form and publication state intact. A schema update without an explicit publish flag returns the form to draft. Form publication is independent of event status, so organizers can prepare and publish the form while an event is still a draft. Completed and cancelled events retain the last saved form and lock form changes. `EventWorkspacePage` validates the `PATCH /api/events/:id` response, normalizes `formDetails` on save, displays inline status/form error banners, and is wrapped in an `ErrorBoundary` to prevent blank screens on render failures.
- **Existing records.** No bulk migration is needed. The editor restores missing or changed mandatory fields when opening a legacy configuration and persists the repair when saved. Legacy dropdowns with missing choices must be repaired before saving. Existing file fields can be retained in drafts and must be removed or converted before publication.

#### Quota incident and reconciliation

The creation page displayed a hard-coded “1 of 5” badge. The previous server reserved a slot only when the stored `Organizer.eventCount` matched MongoDB’s numeric `$lt: 5` query. A missing counter failed that filter and returned the same error as a full quota. A read-only audit of the configured database found five organizers with missing counters and zero owned events. Separate writes for the event and counter also made drift possible if creation rollback or deletion adjustment failed.

The creation page and organizer dashboard now use `GET /api/events`, whose quota is derived from its owned event list. Admin quota displays count owned events as well. Creation and deletion serialize per organizer inside MongoDB transactions and update the compatibility counter in the same commit. Five remains the limit across all event statuses. Local development databases must support transactions through a replica set or sharded cluster.

No bulk reconciliation is required. Users with missing, inflated, or stale counters get the correct quota immediately from their event records. The next successful creation or deletion updates that organizer’s compatibility counter to the committed count. The audit made no production changes.

The workspace Vite process served the updated creation page. The non-watch development backend was restarted from this workspace and returned HTTP 200 on its database health route.

### C. Administrator Dashboard & Governance (Block 1 — COMPLETED & VERIFIED)
- **Admin Provisioning Security (`server/scripts/createAdmin.js`, `src/pages/SignupPage.jsx`, `README.md`)**:
  - Removed internal CLI provisioning commands from public `/signup` UI.
  - Moved operator provisioning docs to `README.md` (`npm run admin:create`).
  - Updated `createAdmin.js` to use masked interactive password input (`*`) so credentials are not exposed in shell history or logs.
- **Admin Backend API (`server/routes/admin.js`, `server/validators/admin.js`)**:
  - `GET /api/admin/overview` — Real MongoDB counts (`totalOrganizers`, `activeOrganizers`, `suspendedOrganizers`, `totalEvents`, `activeEvents`, `draftEvents`, `completedEvents`, `cancelledEvents`, `eventQuotaLimit`), `recentEvents`, and `auditLog`.
  - `GET /api/admin/organizers` — Organizer listing with search & status filtering (`active`, `suspended`), never exposing `passwordHash`.
  - `GET /api/admin/organizers/:id` — Detailed organizer profile + their created events.
  - `PATCH /api/admin/organizers/:id/status` — CSRF-protected & Zod-validated activation/suspension. Immediately invalidates active sessions (`requireAuth` destroys session and returns HTTP 403 `ACCOUNT_SUSPENDED`; login also blocked with HTTP 403).
  - `GET /api/admin/events` & `GET /api/admin/events/:id` — Read-only platform event monitoring with search, status, and type filters.
- **Admin Frontend (`src/api/admin.js`, `src/pages/AdminDashboard.jsx`, `src/components/layout/DashboardLayout.jsx`)**:
  - Multi-tab workspace: Platform Overview, Organizer Management (search, filter, details modal, suspend/activate confirmation modal), and Platform Events (read-only monitoring & detail modal).

### D. Removal of Fake Functionality (Rule 3 Compliance)
- **Admin Dashboard (`/admin`)**: Live `GET /api/admin/overview` telemetry only.
- **Organizer Dashboard (`/organizer`)**: Real event data from MongoDB or genuine zero state.
- **Participant Dashboard (`/participant`)**: Genuine empty state; no fabricated registrations.

---

## 3. Test Verification & Code Health

The Block 3 baseline below used `eventflow_automated_test` on a disposable loopback MongoDB replica set. The configured database was used only for the separate read-only quota audit. See Block 4 for the current verification results.

| Command | Passed | Failed | Exit code |
|---|---:|---:|---:|
| `npm run test:events` | 21 | 0 | 0 |
| `npm run test:registrations` | 15 | 0 | 0 |
| `npm test` | 99 | 0 | 0 |
| Headless browser quota smoke (Block 2 run) | 1 | 0 | 0 |
| Headless browser registration, roster and Excel smoke | 1 | 0 | 0 |
| `node server/test/auth-frontend.test.js` (standalone legacy script, Block 2 run) | 5 | 1 | 1 |
| `npm run build` | — | — | 0 |

The seven npm suites reported DB and health (5), authentication (20), frontend/backend authentication (15), three-role authentication (12), event lifecycle and forms (21), administrator verification (11), and participant registration (15). The registration suite checks safe public retrieval, unpublished events, dynamic validation, duplicates, deadlines, concurrent submissions, capacity counts, manual entry, organizer isolation, edits, cancelled and removed registrations, schema history, Excel and CSV output, and rate limits.

The isolated browser run checked counts of 0, 1, 4, and 5, created an event from the form at one existing event, and verified that a stale submit at the limit refreshed the badge and disabled creation. After deleting one event through the API, the reloaded form showed four and re-enabled creation.

The Block 3 browser run configured and previewed a disposable form, published the form and event, generated a QR code, registered a guest without an account, displayed the response in the spreadsheet, and downloaded Excel. The production dependency audit exited 0 and reported zero vulnerabilities. Vite reported a chunk-size warning for the main bundle. The separate legacy frontend auth script still expects pre-integration banners and is outside the npm test command.

### Manual browser verification

1. Point development at a disposable MongoDB replica set. Run `npm run server` and `npm run dev` in separate terminals. Open the Vite URL, normally `http://localhost:5173`, and sign in with a test organizer.
2. Confirm the new organizer sees an empty dashboard. Create an event, try an invalid end date, then correct it and save. Confirm navigation into the workspace and find the event from the dashboard using search and the Draft filter. Try an unmatched search and clear it.
3. Open Registration Form. Confirm the two required fields are locked. Add a dropdown and a multiple-choice field, enter options, set a field as required, edit its label, move it, and try the controls in Live Preview. Remove a temporary custom field.
4. Select Save Draft and reload. Confirm order, options and draft status persisted. Try publishing with duplicate choices, correct them, and select Publish Form. Reload, edit a field, and select Save Draft to verify that the saved form returns to draft independently of event status.
5. Use Settings & Danger to edit event details and verify them after reload. Publish and complete a disposable event to confirm the form becomes read-only. As a second organizer, open the first organizer’s workspace URL and verify access is denied.
6. Fill the five event slots. Delete one test event by typing `DELETE` in the danger zone, then verify that the dashboard exposes one available slot. To check load and retry states, throttle the dashboard request or stop the local backend, then restart it and choose Retry.

## 4. Active File Map

`shared/registrationForm.js` defines the field types and mandatory field identities used by the model, validator, and editor.

```
server/
├── config/
│   ├── db.js                       # MongoDB Atlas connection with credential masking
│   └── session.js                  # connect-mongo session middleware
├── middleware/
│   ├── auth.js                     # requireAuth + requireRole factory
│   ├── csrf.js                     # csrf-csrf double-submit setup
│   ├── rateLimiter.js              # express-rate-limit (bypass in test mode)
│   └── security.js                 # Helmet + CORS + centralized error handler
├── models/
│   ├── Organizer.js                # User model (admin/organizer/participant + eventCount)
│   ├── Event.js                    # Event model (formSchema, formPublished, rubric, lifecycle)
│   └── Registration.js             # Participant rows, uniqueness and question snapshots
├── routes/
│   ├── auth.js                     # Signup, Login, Logout, Me, CSRF endpoints
│   ├── admin.js                    # Admin telemetry (real MongoDB aggregation)
│   ├── events.js                   # Full Event CRUD (quota-enforced)
│   ├── publicRegistration.js       # Guest form retrieval and submission
│   ├── registrations.js            # Organizer-owned participants and downloads
│   └── health.js                   # DB health probe
├── validators/
│   ├── auth.js                     # Zod: signupSchema, loginSchema
│   └── event.js                    # Zod: event creation, updates, and registration configuration
├── test/
│   ├── db.test.js                  # 5 DB/health tests
│   ├── auth.test.js                # 20 auth security tests
│   ├── auth-integration.test.js    # 15 frontend-backend integration tests
│   ├── three-role-auth.test.js     # 12 three-role tests
│   ├── event-lifecycle.test.js     # 21 event CRUD, quota, and form tests
│   └── registration.test.js        # 15 guest, roster, capacity, and export tests
├── scripts/
│   └── createAdmin.js              # Secure admin provisioning CLI
└── index.js                        # Express app entry (mounts all routers)

src/
├── api/
│   ├── auth.js                     # Auth API client (CSRF + session)
│   └── events.js                   # Events API client (getEvents, createEvent, etc.)
├── components/
│   ├── auth/
│   │   ├── ProtectedRoute.jsx      # Fail-closed role gate
│   │   └── PasswordInput.jsx       # Accessible password input
│   ├── layout/
│   │   ├── DashboardLayout.jsx     # Shared admin/organizer/participant shell
│   │   └── Navbar.jsx              # Public landing navbar
│   └── ui/
│       ├── Badge.jsx               # Token-based badge component
│       ├── Button.jsx              # Polymorphic button/link component
│       └── EventFlowLoader.jsx     # Branded loading spinner
├── context/
│   └── AuthContext.jsx             # Auth state + user/role management
├── pages/
│   ├── LandingPage.jsx             # Public marketing landing page
│   ├── LoginPage.jsx               # Three-role portal login
│   ├── SignupPage.jsx              # Role-explicit signup with session collision guard
│   ├── AdminDashboard.jsx          # Real MongoDB telemetry dashboard
│   ├── OrganizerDashboard.jsx      # Live event list + quota bar
│   ├── ParticipantDashboard.jsx    # Authentic zero state
│   ├── CreateEventPage.jsx         # Event creation wizard form
│   ├── PublicRegistrationPage.jsx  # Public event registration and receipt
│   └── EventWorkspacePage.jsx      # 7-tab event workspace (Overview → Certificates)
└── App.jsx                         # Router: /, /login, /signup, /admin, /organizer,
                                    #         /participant, /events/create, /events/:id, /register/:slug
```

---

## 5. Block 3 — Public Registration and Participant Spreadsheet

- **Form builder and sharing.** The existing editor stores form title, description and instructions, supports duplicating and arranging questions, and previews the same question controls used on the public page. The workspace shows availability and can copy or open the link and generate a QR code. Set `VITE_PUBLIC_APP_URL` to the deployed frontend origin at build time. Localhost links are labelled for local testing. The deployment host must serve the React application for direct visits to `/register/:slug`.
- **Guest registration.** `GET /api/register/:slug` projects approved event and form information. `POST /api/register/:slug` validates each submitted field against the current schema. A published form on a published event can receive submissions before its deadline while capacity remains. Unknown fields are rejected. Public reads and writes are rate-limited, and the public page omits private virtual and hybrid access links.
- **Persistence and capacity.** `Registration` stores a UUID, normalized participant email, name, typed responses keyed by field ID, question snapshots, status, and timestamp. A unique event/email index applies across all statuses. Active rows occupy seats. Cancellation and removal free active seats, and a cancelled row can be reactivated if a seat is available. Removal hides the row and retains its history and email reservation. Transactions serialize changes on the event and update its registration count from active rows. MongoDB must support transactions.
- **Schema evolution.** Until the first registration, custom fields can change freely. After a registration exists, retained fields can be renamed, reordered, made optional, or given additional choices. Existing IDs, types, and choices remain stable, and new fields must be optional. Existing responses retain their question metadata. At that stage, events with registration history could not be permanently deleted through the workspace. The release candidate above describes the current credential retention policy.
- **Organizer spreadsheet and export.** The protected roster supports search, sorting, status filters, pagination, per-row and page selection, participant details, manual entry, editing, cancellation, reactivation, and removal. It refreshes after mutations and polls while visible. Organizer-only CSV and Excel exports support all, filtered, and selected rows across pages. CSV escapes formula-like strings, and Excel writes untrusted text as string cells.

### Known limitations

- Exports are generated within the request. Large rosters with long responses can require more memory and processing time. A selected export accepts up to 5,000 row IDs. Export All and Filtered do not have that selection cap.
- Guest registration provides an on-screen receipt. Block 4 adds optional personalized email confirmation.

### Next development block

**Deployment preparation.** Configure the deployed frontend/API origins, secrets, replica-set database and health check, then run the controlled workflow smoke test described below.

---

## 6. Block 4 — Email Automation & Communication

- **Provider.** The Resend adapter handles missing configuration, rate limits, network failures, timeouts, and error redaction. A valid response with a provider message ID records `provider_accepted`. Inbox delivery and bounce tracking would require provider webhooks.
- **Templates.** Five defaults are seeded once per event. Organizers can create, edit, duplicate, delete, insert placeholders, and preview with sample or participant data. The server rejects unknown placeholders and unsafe HTML patterns. Message bodies render as escaped text.
- **Registration.** Automatic confirmation is controlled by `Event.autoConfirmEmail` and starts after the registration commits. The receipt JSON remains `{ registrationId }`. The frontend reads the email outcome from the exposed `X-Confirmation-Email-Status` header and displays an email message only for provider acceptance. Registration still returns HTTP 201 when the email fails. Each registration has one confirmation delivery key.
- **Campaigns.** Event ownership and CSRF protect mutation routes. Test send targets the authenticated organizer's account address. The server resolves active campaign recipients and checks the reviewed count before queuing. Each email has a single recipient. Campaign and delivery creation commit together. The workspace exposes settings, templates, preview, test send, campaign review, progress, recipient status, and retry.
- **Queue.** Up to three deliveries run concurrently per server process. Signup confirmation can remain pending when those slots are occupied. Startup and periodic recovery resume pending jobs and flag stale in-flight sends for review. Manual retry uses the same per-delivery key, skips accepted deliveries, and caps attempts at five. Uncertain attempts stop being eligible for retry after 23 hours, within Resend's 24-hour idempotency window. [Resend idempotency documentation](https://resend.com/docs/dashboard/emails/idempotency-keys)

### Block 4 baseline before Gmail

The initial full run reported one failure in `registration.test.js` at the guest receipt key assertion. The handoff implementation unconditionally added `confirmationEmailStatus` to the receipt JSON. The guest still received HTTP 201. The response-header fix preserves the original assertion, and the email tests verify the outcome through that header.

| Command or check | Result |
|---|---|
| `npm.cmd test` | 109 passed, 0 failed |
| `npm.cmd run test:emails` | 10 passed, 0 failed, included in the full-suite total |
| `npm.cmd run build` | Passed. Vite warned that the main JavaScript chunk exceeds 500 kB after minification. |
| Server startup with blank Resend configuration | Started against a disposable replica set. Database health returned HTTP 200. |
| Headless Chromium smoke with blank Resend configuration | Passed. Checked the warning, auto-confirm toggle, template create/edit/duplicate/delete/apply, placeholder preview, test send error, public receipt, and campaign failure and retry. |

The database suites used a disposable loopback MongoDB replica set. Email tests used a mock transport or mocked Resend HTTP responses. Live provider acceptance, inbox arrival, and bounce reporting were unverified.

### Configure Resend

1. Add a domain you control in Resend, apply its DNS records, and wait for verification. Create a sending API key scoped to that domain. [Verified domains](https://resend.com/docs/dashboard/domains/introduction) · [Resend API keys](https://resend.com/docs/dashboard/api-keys/introduction)
2. Set `RESEND_API_KEY` and `EMAIL_FROM` in the backend `.env` or deployment secret store. Set `EMAIL_FROM` to an address on the verified domain, for example `EventFlow <noreply@example.com>`. Set optional `EMAIL_REPLY_TO` to a monitored mailbox. Restart the backend.
3. Use **Send Test** from an organizer account whose mailbox you control. Check both the Resend log and the inbox. Then publish a disposable event and form and exercise confirmation and a one-recipient campaign.

### Manual browser checklist

1. With Resend settings blank, open a disposable event's **Emails** tab and confirm **Provider Not Configured**. Use **Send Test** and check the configuration error. Submit a public registration and confirm the receipt plus the persisted participant row.
2. Toggle automatic confirmation and reload to check persistence. Edit and duplicate a template, insert a placeholder, preview sample and real participant data, apply it to Compose, then delete the duplicate.
3. Review all-active, filtered, and individually selected recipients. Cancel a participant and check that the participant is excluded. Submit a campaign for a controlled test recipient and inspect its individual status.
4. Retry a failed campaign and verify that only eligible failed rows are attempted. With live settings, confirm the UI reports **Provider Accepted** and check actual delivery separately in the mailbox and Resend logs.
5. Sign in as another organizer and verify that the event and email endpoints deny access.

Live verification requires a Resend sending key, verified sender domain, and controlled mailbox. Automatic confirmations are queued after the registration transaction, so a process interruption between registration commit and email job creation can leave a valid registration without an email job.

### Gmail SMTP integration

- `EMAIL_PROVIDER=gmail` selects Nodemailer with authenticated TLS on `smtp.gmail.com:465`. The service sends one recipient per message, supports plain text, rendered HTML, reply-to, and inline PDF attachment content, and records the SMTP message identifier as **Provider Accepted**. `EMAIL_PROVIDER=resend` or an omitted setting selects the existing Resend adapter.
- Gmail sends run one at a time per server process with at least three seconds between submissions. A throttle response pauses new Gmail submissions for five minutes. Gmail account quotas still apply. [Gmail sending limits](https://support.google.com/mail/answer/22839)
- Queue attempts persist their provider. Interrupted or ambiguous Gmail sends stay in history as **Needs Review** and are excluded from retries, including after switching to Resend. Definite failures can be retried within the existing five-attempt limit. Accepted messages stay out of retries. For Resend, uncertain retries retain the existing time window and stable idempotency keys.
- Gmail mode uses the authenticated `GMAIL_USER` address and keeps the display name from `EMAIL_FROM`. The current local sender addresses differ, so the workspace displays the official authenticated address and a configuration warning. The local `.env` is ignored and untracked.

**Files changed.** `package.json`, `package-lock.json`, `.env.example`, `server/services/emailProvider.js`, `server/services/emailQueue.js`, `server/models/EmailDelivery.js`, `server/routes/emails.js`, `server/test/email.test.js`, `server/test/registration.test.js`, `src/components/events/EmailWorkspace.jsx`, and this status file. Judge invitation delivery was added in the later judging block.

| Verification | Result |
|---|---|
| Initial live SMTP check | The historical run reached Gmail over TLS and authentication failed. The developer subsequently confirmed Gmail authentication and live inbox delivery. |
| `npm.cmd test` | 113 passed, 0 failed against a disposable replica set. |
| `npm.cmd run test:emails` | 14 passed, 0 failed, included in the full total. SMTP and Resend responses were mocked. |
| `npm.cmd run build` | Passed with Vite's main bundle size warning. |
| Headless Chromium smoke | Passed with mocked SMTP. Verified the Gmail provider badge, effective sender, sender mismatch warning, and sanitized authentication error from **Send Test**. |

**Manual Gmail test.** Confirm two-step verification and generate a fresh App Password for the official account. In the backend environment set `EMAIL_PROVIDER=gmail`, `GMAIL_USER=sender@example.com`, `GMAIL_APP_PASSWORD`, and `EMAIL_FROM="EventFlow <sender@example.com>"`. Set `EMAIL_REPLY_TO` if replies should go to a separate monitored address. Restart the backend, open an event's **Emails** tab, confirm the active provider and sender, and use **Send Test** from an organizer account whose mailbox you control. Check the inbox and spam folder separately from the acceptance message. Then test a disposable public registration and a selected-recipient campaign. [Google App Password setup](https://support.google.com/accounts/answer/185833)

SMTP provider acceptance tracks handoff. Confirm inbox receipt separately. Gmail pacing and cooldowns apply per server process.

## 7. Judging, Results, and Certificates

| Stage | Implementation |
|---|---|
| 4A | Organizers edit and order criteria, close registration, invite judges, review acceptance and select active registrations. Starting checks the rubric and active assignments, closes outstanding invitations, and freezes the rubric, judge assignments, and participant roster. |
| 4B | Judges use their existing account and event-scoped invitation to access assigned events. Scorecards support incomplete drafts, server-calculated totals, immutable final submission, and atomic Submit All. Organizers see counts and pending participants. |
| 5 | Finalized scores are averaged equally. Provisional scores omit missing evaluations. Ties are grouped at two displayed decimals and require an explicit ordering. Publication snapshots the ranks and public participant names. Organizers can inspect score breakdowns and export CSV. |
| 6 | Completed events can issue participation certificates. Judged events require published results and assign winner layouts by the published top three ranks. PDFs are regenerated from stored issuance details, with QR verification, bulk ZIP, queue delivery and retry, and mailbox-backed participant claims. |

### Models and routes

- `Event` adds criterion IDs, order and weights, registration closure, private invitation and roster fields, tie decisions, an immutable-through-the-API published snapshot, and certificate wording. Existing rubric records remain readable and editable. Set and save weights before confirming judging. No bulk data migration is required.
- `Evaluation` stores drafts and submitted marks with a unique event, judge, and registration key. `Certificate` stores issuance metadata with unique event/registration and public-ID indexes. `EmailCampaign` and `EmailDelivery` support certificate jobs using the existing retry rules.
- Organizer route families under `/api/events/:id` include `/workflow`, `/judging` with `/close`, `/invitations`, and `/start`, `/results` with `/tie`, `/publish`, and `/export`, and `/certificates` with `/template`, `/issue`, `/pdf/:publicId`, `/zip`, `/email`, and `/retry`.
- Authenticated routes include `/api/judge/accept`, `/api/judge/events`, and its event details, evaluation, and submit-all endpoints. Participant routes under `/api/participant/certificates` list and download only claimed certificates and accept a mailbox-backed claim.
- Public endpoints are `GET /api/results/:slug` and `GET /api/certificates/verify/:publicId`. The new React routes are `/judge`, `/judge/events/:id`, `/judge/accept`, `/results/:slug`, `/verify/:publicId`, and `/certificates/claim`. The organizer workspace uses `JudgingWorkspace`, `ResultsWorkspace`, and `CertificatesWorkspace`.

### Operations and compatibility

- Invitations expire after 48 hours. Resend replaces the pending token and is limited to once a minute per invitation. The database stores only its digest. Invitations use the existing provider with a synchronous send so raw tokens stay out of the queue and database. A delivery failure leaves a pending invitation that the organizer can resend.
- In that block, judges redeemed invitations using an ordinary account. The release candidate uses passwordless access. Judges see participant display names and their own marks only. Certificate downloads through the participant dashboard require a claim link delivered to the registration mailbox and a matching participant session.
- `PUBLIC_APP_URL` supplies the public frontend origin for invitations and certificate QR links. Set `CERTIFICATE_CLAIM_SECRET` to a stable, independent random key with at least 32 characters. Rotation invalidates older unclaimed links. Use `CERTIFICATE_FONT_PATH` to supply a font for names outside the built-in font's character coverage. Check the deployed font and representative names visually.
- PDFKit renders PDFs and JSZip assembles the downloadable ZIP. The database stores metadata instead of PDF files. Large judged rosters are checked against MongoDB document limits before being frozen. Changing a frozen participant's registration email makes that registration ineligible for issuance until the original address is restored. SMTP ambiguity is held for review by the existing queue.
- Deployment requires a MongoDB replica set with the new indexes, HTTPS, a strong `SESSION_SECRET`, explicit `CORS_ORIGIN` and `VITE_API_URL`, and frontend history fallback. Prefer frontend and API on the same site for the existing session cookie policy. Set `VITE_PUBLIC_APP_URL` to the same frontend origin used by the backend. Keep Gmail sender configuration in the deployment secret store.

### Verification

The pre-change suite passed 113 tests and the pre-change build passed. The complete expanded suite passed **117 tests with zero failures** on disposable MongoDB replica sets, including all four `test:workflow` cases. The production build passed with Vite's existing main-bundle warning. The repository has no frontend lint script. A 390 × 844 headless Chrome smoke used a disposable database and mocked mail to exercise organizer setup, judge acceptance and scoring, public results, certificate issuance, email status, verification, and participant claim. The manual hosted and live workflow checks are in [README.md](README.md).
