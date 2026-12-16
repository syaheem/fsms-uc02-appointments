# FSMS — Book & Manage Consultation Appointment (UC-02 · Student-Primary)

Interactive web prototype for **UC-02: Book & Manage Consultation Appointment** from the **FYP Supervisory Management System (FSMS)** (KICT, IIUM), aligned 1-to-1 with **FYP Student** as the **Primary Actor** and **FYP Supervisor** as the **Secondary Actor**.

**Live App (GitHub Pages):** https://syaheem.github.io/fsms-uc02-appointments/

## Actors & Synchronized Portals
- **Primary Actor — FYP Student (`Aisyah Humaira binti Razak · 2314201`, Default Landing Portal):**
  - **Basic Flow:** Browse published open slots from `Dr. Azlin Binti Nordin`, click **Select Slot** to prefill schedule & venue, select **Milestone / Topic**, tick **Expected Preparation Checklist** items, enter a 10–300 char agenda, and submit as a **Pending** booking.
  - **Alternate Flow A1 (Custom Time):** Propose a custom future date, start time, duration (`30`/`45`/`60 min`), Physical room / Online link, and agenda.
  - **Alternate Flow A2 (Edit Pending Agenda):** Update agenda text and preparation checklist items on any **Pending** booking.
  - **Alternate Flow A3 (Request Reschedule):** Propose a new date/time/venue with a **Reason Category** and detailed remarks on confirmed/rescheduled consultations.
  - **Alternate Flow A4 (Withdraw / Cancel):** Withdraw pending requests or cancel consultations with a categorized reason.
  - **Alternate Flow A5 (Filter, Search & Notifications):** Search/filter **My Appointments**, reset filters, inspect **View Details** audit trails, and check chronological schedule & notifications.
  - **Exception Flows E1–E3:** Inline input validation (`E1`), double-booking time overlap protection (`E2`), and database Save Error + Retry recovery (`E3`).
- **Secondary Actor — FYP Supervisor (`Dr. Azlin Binti Nordin`, Accessible via Sidebar Role Switcher):**
  - Publish or delete open consultation slots, confirm/reschedule/cancel/complete student requests, and schedule direct consultations synced in real time via `localStorage`.

## Run Locally
Open `index.html` directly in any modern browser, or serve the folder statically:
```bash
npx serve .
```
