# EventFlow — Project Status & Development Roadmap

**Project Name**: EventFlow  
**Tagline**: Plan. Conduct. Evaluate. Certify.  
**Tech Stack**: React 19, Vite 8, Tailwind CSS v4, React Router v7, GSAP + ScrollTrigger, Node.js, Express 5, Mongoose 9, MongoDB Atlas, Argon2id, Zod, express-session, connect-mongo, csrf-csrf  
**Repository Branch**: `main`

---

## 1. Completed Work

### Block 0: Landing Page & Brand Identity
- **Design Direction**: Outcrowd-inspired creative agency aesthetic with oversized editorial typography (`Plus Jakarta Sans`), asymmetric bento grids, and layered floating compositions.
- **Brand Identity**: Integrated official EventFlow logo lockup (`public/brand/eventflow-logo.png`) and ribbon symbol (`public/brand/eventflow-icon.png`).
- **Color System**: Primary Burgundy (`#A30D3B`), Primary Orange (`#E64B24`), Golden Accent (`#E99B26`), Deep Navy (`#091B39`), Rust (`#C33E25`), Warm Canvas (`#FCFAF8`), Surface (`#FFFFFF`), Border (`#EBE6E2`).
- **Interactive Sections**:
  - Capsule Sticky Navbar with desktop/mobile navigation.
  - Hero section with live TechFest 2026 workspace mockup and floating statistics.
  - Event Types asymmetric bento grid (Hackathons, Coding Competitions, Pitching, Workshops, Ambassadors, Fests).
  - Core Features chapters (Smart Registration, Automated Communication, Transparent Judging, Instant Certificates).
  - How It Works 3-phase progression rail.
  - Product Showcase command center with interactive tabs (Overview, Participants, Judging, Certificates).
  - Closing Ribbon CTA and structured Footer.
- **Branded Loader**: Reusable `EventFlowLoader` with ribbon flow animation and reduced-motion accessibility.

### Block 1.1: Backend Infrastructure & MongoDB Atlas Connection
- **Express Architecture**: Configured in `server/index.js` using ES Modules (`"type": "module"`).
- **Mongoose Configuration**: `server/config/db.js` validating `process.env.MONGODB_URI`, masking credentials in logs, handling connection lifecycle.
- **Health Check API**: `GET /api/health/db` returning HTTP 200 `{ "success": true, "database": "connected" }` or HTTP 503 `{ "success": false, "database": "disconnected" }`.
- **Security & Environment**: `.env` strictly excluded from Git, `.env.example` provided with safe placeholders.
- **Automated Test Suite**: `npm run test:server` verifying host masking, missing URI errors, placeholder checks, and health responses.

### Block 1: Premium Login & Signup Frontend
- **Routing**: Configured React Router v7 in `src/App.jsx`:
  - `/` → Landing Page
  - `/login` → Login Page
  - `/signup` → Signup Page
  - Navigation connected from landing page "Sign In" and "Start Journey" buttons.
  - `ScrollToTop` helper ensuring top scroll position upon route transitions.
- **Shared Auth Layout (`AuthLayout.jsx`)**:
  - Desktop two-column layout:
    - **Left Column**: Ribbon gradient canvas (`#A30D3B` $\rightarrow$ `#E64B24` $\rightarrow$ `#E99B26`), brand logo, editorial headlines (*"Welcome back to the flow."* / *"Great events begin with a spark."*), and static demo preview cards.
    - **Right Column**: Minimalist form surface, comfortable input spacing, clear labels, and accessible error handling.
  - Mobile layout: Single-column responsive layout with compact brand header and touch-friendly controls.
- **Login Experience (`LoginPage.jsx`)**:
  - Email and password inputs with field-level validation and error messages.
  - Show/hide password toggle with accessible `aria-label` and `type="button"`.
  - Non-functional visual "Remember this browser" checkbox (no persistent storage).
  - Forgot password non-functional explanatory note.
- **Signup Experience (`SignupPage.jsx`)**:
  - Full Name, Email, Password, and Confirm Password fields.
  - Dedicated `PasswordRequirements` component displaying real-time compliance for:
    - Minimum 12 characters, maximum 128 characters.
    - Passphrases and spaces welcomed.
    - Password confirmation match status.
- **Frontend Security Boundary**: Zero credentials or tokens stored in `localStorage` or `sessionStorage`. Passwords are never logged or exposed.

### Block 2: Secure Organizer Authentication Backend
- **Organizer Model (`server/models/Organizer.js`)**:
  - Strict Mongoose schema with fields: `name`, `email` (normalized, lowercase, trimmed, unique indexed), `passwordHash`, `role` (strictly immutable enum `['organizer']`, default `'organizer'`), and timestamps (`createdAt`, `updatedAt`).
  - Serializer (`toSafeObject()`) permanently strips `passwordHash` and Mongoose versioning (`__v`) from API outputs.
- **Password Security (`server/utils/password.js`)**:
  - Implements **Argon2id** (`argon2.argon2id`) aligned with OWASP Password Storage guidelines (19 MiB memory, 2 iterations, 1 parallelism).
  - Enforces 12–128 character policy; preserves whitespace and passphrases without silent truncation.
  - Constant-time verification on unknown accounts using dummy Argon2id hash to mitigate user enumeration and timing attacks.
- **Zod Request Validation (`server/validators/auth.js`)**:
  - Runtime validation for `/signup` and `/login` payloads.
  - Rejects nested object query operators (`$gt`, `$ne`, `$where`) to block NoSQL injection.
  - Whitelists only safe, validated fields before passing to database queries.
- **Server-Side Session Management (`server/config/session.js`)**:
  - Backed by MongoDB via `connect-mongo` (`sessions` collection, 24-hour TTL, native TTL indexing).
  - Custom session cookie (`eventflow.sid`), `httpOnly: true`, `sameSite: 'lax'`, `rolling: true`, and `secure: true` in production over HTTPS.
  - Session regeneration upon successful login to thwart session fixation.
  - Full session invalidation on logout with cookie clearing.
- **CSRF Protection (`server/middleware/csrf.js`)**:
  - Double-submit CSRF protection powered by `csrf-csrf`.
  - Token is cryptographically bound to session identifier.
  - Endpoint `GET /api/auth/csrf` provides tokens for SPAs and sets `eventflow.csrf-token`.
  - Enforced on all mutating routes (`POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`).
- **Security Middleware (`server/middleware/security.js`, `server/middleware/rateLimiter.js`)**:
  - `helmet`: Secure HTTP headers (XSS, Sniffing, Frameguard, etc.).
  - `cors`: Explicit trusted origin allowlist (`http://localhost:5173`, `http://127.0.0.1:5173`) with `credentials: true`.
  - Request body size limits: 10kb JSON and urlencoded limits to prevent payload DoS.
  - Rate limiting: Strict limiter (10 attempts / 15 minutes) on sensitive auth endpoints.
- **Automated Test Suite (`server/test/auth.test.js`)**:
  - 20 comprehensive test scenarios covering all positive, negative, security, and edge cases against an isolated test database (`eventflow_automated_test`).
  - **Result: 20 Passed, 0 Failed.**

### Block 3: Frontend Authentication API Integration (Completed)
- **Shared API Client (`src/api/auth.js`)**:
  - Native `fetch`-based client sending `credentials: 'include'` for all requests.
  - Auto-retrieves and caches session-bound CSRF tokens via `GET /api/auth/csrf`.
  - Injects `x-csrf-token` header on mutating requests (`POST /signup`, `POST /login`, `POST /logout`).
  - Auto-retries once with a fresh token if an expired CSRF error (`CSRF_FORBIDDEN`) occurs.
  - Structured `ApiError` class capturing HTTP status codes, error messages, and Zod field-level errors.
  - Zero sensitive tokens or credentials stored in `localStorage` or `sessionStorage`.
- **Authentication Context (`src/context/AuthContext.jsx`)**:
  - React Context exposing `organizer`, `isAuthenticated`, `isLoading`, `login()`, `signup()`, `logout()`, and `checkSession()`.
  - Performs initial session verification on mount via `GET /api/auth/me`.
  - Handles HTTP 401 gracefully without broken UI states.
  - Stores only non-sensitive profile attributes (`name`, `email`, `role`, `id`).
- **Signup Form Integration (`src/pages/SignupPage.jsx`)**:
  - Connected to `POST /api/auth/signup`.
  - Real-time field errors mapped from backend validation responses.
  - Handles duplicate email conflict (HTTP 409) with helpful notice.
  - Displays rate limit notices (HTTP 429) gracefully.
  - Renders a clean success notification card offering navigation to `/login`.
  - Development-state notice safely removed.
- **Login Form Integration (`src/pages/LoginPage.jsx`)**:
  - Connected to `POST /api/auth/login`.
  - Manages browser HttpOnly session cookie automatically.
  - Displays generic invalid credentials alerts (HTTP 401).
  - Handles rate limiting alerts (HTTP 429) clearly.
  - Disables duplicate submissions while requests are in flight.
  - On success, verifies session with `GET /api/auth/me` and navigates to the intended destination or `/dashboard`.
- **Protected Routing & Temporary Authenticated Destination**:
  - `src/components/auth/ProtectedRoute.jsx`: Guards authenticated routes and renders `EventFlowLoader` during session verification.
  - `src/pages/DashboardPage.jsx`: Temporary authenticated destination displaying:
    - Welcome greeting with organizer's real name.
    - Profile card: Full Name, Email, Role (`organizer`).
    - Prominent label as temporary Block 3 destination.
    - Working "Log Out" button calling `POST /api/auth/logout`.
- **Navbar Session Awareness (`src/components/layout/Navbar.jsx`)**:
  - Displays "Organizer Dashboard" when authenticated, or "Sign In" / "Start Journey" when unauthenticated.
- **Frontend-Backend Integration Test Suite (`server/test/auth-integration.test.js`)**:
  - 15 comprehensive automated scenarios validating the complete frontend-backend interaction lifecycle against an isolated test database (`eventflow_automated_test`).
  - **Result: 15 Passed, 0 Failed.**

---

## 2. Pending Work (Next Development Block)

### Block 4: Organizer Event Lifecycle Management & Workspace Setup
- Event creation and configuration wizard (Hackathon, Competition, Workshop, Fest).
- Event schema & Mongoose models (`Event.js`, `Registration.js`).
- Organizer command center / dashboard UI replacing the temporary Block 3 destination.
- Registration link generation and public participant onboarding.
- Digital judging rubrics and evaluator assignments.

---

## 3. Verification & Build Health

- **Frontend Production Build**: `npm run build` succeeds in **805ms** with **0 errors**.
- **Server DB & Health Test Suite**: `npm run test:server` passes (**5/5 tests**).
- **Backend Auth Test Suite**: `npm run test:auth` passes (**20/20 tests**).
- **Frontend-Backend Integration Test Suite**: `npm run test:integration` passes (**15/15 tests**).
- **Total Test Verification**: **40/40 tests passing across all suites**.
- **Test Database Isolation**: Real application database (`eventflow`) is 100% untouched; all test operations run strictly against `eventflow_automated_test`.
