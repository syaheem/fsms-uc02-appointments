# FSMS — Consultation Appointments (UC-02)

Interactive web prototype for **UC-02: Make & Manage Consultation Appointments** from the **FYP Supervisory Management System (FSMS)** (KICT, IIUM), featuring synchronized **Supervisor** and **Student** portals.

**Live App (GitHub Pages):** https://syaheem.github.io/fsms-uc02-appointments/

## Features Implemented
- **Dual-Portal Switcher (Sidebar):** Switch live between **Supervisor** (`Dr. Azlin Binti Nordin`) and **Student** (`Aisyah Humaira`, `Muhammad Danish Hakim`, `Nurul Izzah`, `Amirul Syafiq`, `Tariq Ziad`) sharing one live `localStorage` state.
- **Supervisor Portal:**
  - Filter & search booking requests (`APT-201`..), confirm pending consultations, reschedule (`A1`) or cancel with mandatory reason, mark confirmed appointments completed, and view audit history details.
  - Schedule direct appointments (`Basic Flow`) with overlap checks (`E2`), and publish / delete / simulate student bookings on open consultation slots (`A3`).
  - Chronological consultation timetable, real-time notification/audit feed, and simulated Save Error / Retry recovery (`E3`).
- **Student Portal:**
  - Browse Supervisor Dr. Azlin's available open consultation slots, click a slot to prefill the booking form, or propose a custom date and time with milestone selection, 10–300 character agenda validation (`E1`), reminder preference, and double-booking conflict protection (`E2`).
  - Manage personal consultations (`My Appointments`): edit agenda on pending requests, request reschedules, withdraw/cancel bookings, join online meetings, and inspect audit history.
  - View chronological upcoming schedule and student-specific notifications.

## Run Locally
Open `index.html` directly in any modern browser, or serve the folder statically:
```bash
npx serve .
```
