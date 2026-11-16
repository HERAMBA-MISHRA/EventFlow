# EventFlow — Project Status & Development Roadmap

**Project Name**: EventFlow  
**Tagline**: Plan. Conduct. Evaluate. Certify.  
**Tech Stack**: React 19, Vite 8, Tailwind CSS v4, React Router v7, GSAP + ScrollTrigger, Node.js, Express 5, Mongoose 9, MongoDB Atlas  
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

### Block 1: Premium Login & Signup Frontend (Current Block)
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
  - Clear development-state message upon submission: *"Authentication will be available once backend integration is complete."*
- **Signup Experience (`SignupPage.jsx`)**:
  - Full Name, Email, Password, and Confirm Password fields.
  - Dedicated `PasswordRequirements` component displaying real-time compliance for:
    - Minimum 12 characters, maximum 128 characters.
    - Passphrases and spaces welcomed.
    - Password confirmation match status.
  - Field-level validation and error messages.
  - Clear development-state message upon submission: *"Account creation will be available once backend integration is complete."*
- **Frontend Security Preparation**:
  - Zero credentials or tokens stored in `localStorage` or `sessionStorage`.
  - No fake authentication simulation, fake redirects, or bypass mechanisms.
  - Passwords are never logged or exposed in error messages.

---

## 2. Pending Work (Next Development Block)

### Block 1.2: Authentication Backend & API Integration
- User schema & Mongoose model (`User.js`):
  - Fields: `name`, `email`, `passwordHash`, `role`, `createdAt`.
  - Unique email indexing and validation.
- Password Security:
  - Strong hashing with `bcrypt` (minimum 10-12 salt rounds).
  - Enforcement of password policy on server side.
- Token & Session Strategy:
  - JWT generation or secure httpOnly cookie session.
  - Refresh token rotation (if configured).
- API Endpoints:
  - `POST /api/auth/register`: User registration with validation and duplicate prevention.
  - `POST /api/auth/login`: User authentication with rate limiting.
  - `GET /api/auth/me`: Authenticated session verification.
- Frontend API Integration:
  - Connect `LoginPage` and `SignupPage` to backend endpoints.
  - Handle actual authentication states, loading spinners, and network error handling.
- Protected Routes:
  - Auth context & private route guards for the internal organizer dashboard.

---

## 3. Verification & Build Health

- **Frontend Production Build**: `npm run build` succeeds in **< 1s** with **0 errors**.
- **Server Test Suite**: `npm run test:server` passes (5/5 tests).
- **Auth Frontend Test Suite**: `node server/test/auth-frontend.test.js` passes (6/6 tests).
