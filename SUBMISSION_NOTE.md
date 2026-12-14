# SkillSwap — Submission Note

**Roll No:** `2601010030`  
**Stack:** React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Motion · Browser `localStorage` (zero backend / zero sign-in)

---

## Completed Features

### Core Architecture & Global Rules
- **Single-Source-of-Truth Engine (`src/engine/skillSwapEngine.ts`)**: Pure TypeScript module owning all bookings, cancellations, completions, ratings, offer creation, and ledger computations. Credit balances are never stored independently and are always derived as `10 + sum(ledger entries)`.
- **Real-Clock & Dynamic Seed Data**: 5 fictional demo members (`Maya Lin`, `Devon Brooks`, `Priya Nair`, `Tomas Vega`, `Hannah Okafor`) and 14 skill offers across 5 categories with slots anchored dynamically to `Date.now()` across the next 7 days (including a fully booked offer, `< 2h` and `>= 2h` slots, an unbooked past slot, an already-started booked session, an unrated completed session, a 4-credit balance member, and a 3-active-bookings member).
- **Synced Member Switcher & Reset Demo**: Top-bar member selector keeps Marketplace, Credit Wallet, My Sessions, and Mentor Desk 100% synchronized, with a 1-click **Reset Demo** control and full `localStorage` persistence across page reloads.

### Required Modules
- **Module A — Skill Marketplace**: Real-time title/mentor search, Category and Level filters, Cost/Rating sorting, `Fully Booked` lock state, and `Your Offer` self-booking block.
- **Module B — Credit Wallet**: Verified live balance breakdown, **Ledger Reconciled ✓** audit badge, interactive SVG **Credit Flow Chart** + **Earned vs. Spent** bar, chronological `Booking` / `Refund` / `Earning` transaction ledger with type filters, and **Export CSV**.
- **Module C — Session Booking**: 7-day horizontal visual slot strip with color-coded slot statuses (`Available`, `Taken`, `Past`, `Conflicts`), strict enforcement of all 5 booking blocks with explicit error banners, and a boarding-pass **Session Ticket** confirmation modal with 1-click **Copy ID**.
- **Module D — My Sessions**: Live 2-hour countdown pills (`>= 2h` 100% refund, `< 2h` 50% rounded-down refund, or `Session Started`), Active Booking Capacity Meter (`X / 3`), immediate slot reopening on cancellation, completed-session cancel block, and one-time 1–5 star ratings with instant offer average recalculation.
- **Module E — Mentor Desk**: Validated offer publishing form (rejects empty titles, invalid costs, zero/past/overlapping slots), incoming bookings sorted chronologically by start time, live countdown pills, and start-time-gated **Mark Completed** earnings flow.

### Tie-Breakers & Polish
- **Export Ledger as CSV** in Credit Wallet.
- **Recommended for You** strip in Marketplace tailored to the active member's booked categories.
- **Top Mentors Leaderboard** ranked by completed sessions, average rating, and total credits earned.
- **Dark / Light Mode** toggle persisted in `localStorage`.
- GPU-accelerated transitions, staggered card entrances, animated balance roll, credit delta indicator, celebratory completion micro-bursts, and micro-shake validation feedback (all respecting `prefers-reduced-motion`).

---

## 14-Scenario Edge-Case Audit Status
All 14 assessment scenarios (booking deduction, insufficient credits block, self-booking block, taken/past slot block, 3-active-bookings cap, schedule overlap block, `>= 2h` 100% refund + reopen, `< 2h` 50% rounded-down refund + reopen, completed cancel block, before-start completion block, after-start completion earning, single rating + repeat rating block, empty-slot offer rejection, and full page refresh persistence) were programmatically verified against `src/engine/skillSwapEngine.ts` and tested through the UI.

---

## AI Tools Used
- Built interactively with **Google AI Studio Build** (phased architecture, TypeScript engine implementation, Swiss campus studio design system, and automated 14-scenario invariant verification).

---

## Known Issues / Limitations
- **Client-Only Storage**: All state is stored in browser `localStorage` (`skillswap_state_v1` and `skillswap_theme_v1`) per assessment rules; data does not sync across separate browsers or devices.
- **Real-Clock Seed Window**: Seeded `< 2h` slots are anchored `55m–100m` ahead of the seed timestamp. If left idle for over an hour without clicking **Reset Demo**, those slots naturally transition into the past according to real `Date.now()`; clicking **Reset Demo** immediately regenerates fresh time-relative slots.
