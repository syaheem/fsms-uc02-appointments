/* FSMS UC-02: Make & Manage Consultation Appointments — Interactive Logic */
(function () {
  const STORAGE_KEY = "fsms_uc02_appointment_state_v4";
  const TODAY_STR = "2026-12-08";

  const PHYSICAL_VENUES = [
    "KICT Room 3.12 (Supervisor Office)",
    "KICT AI Lab 2",
    "KICT Discussion Room L4-03",
    "KICT FYP Consultation Pod A",
  ];
  const ONLINE_VENUES = [
    "https://meet.iium.edu.my/kict-azlin-uc02",
    "https://teams.microsoft.com/l/meetup-join/kict-fyp-azlin",
  ];

  const STUDENTS = [
    { matric: "2314201", name: "Aisyah Humaira binti Razak", stage: "FYP 2", topic: "Smart IoT Campus Energy Monitoring System" },
  ];

  const INITIAL_APPOINTMENTS = [
    {
      id: "APT-201",
      matric: "2314201",
      studentName: "Aisyah Humaira binti Razak",
      stage: "FYP 2",
      date: "2026-12-09",
      startTime: "14:30",
      endTime: "15:00",
      mode: "Physical",
      venue: "KICT Room 3.12 (Supervisor Office)",
      milestone: "Chapter 4 — Experimental Results & Calibration",
      prepItems: ["Progress Log / Draft Chapter", "Experiment Dataset / Results"],
      agenda: "Review ESP32 MQTT telemetry calibration results and Chapter 4 outline.",
      status: "Confirmed",
      supervisorNote: "Confirmed — please bring lab calibration CSV printout.",
      history: ["06 Dec 2026, 10:15 AM — Booked by student and confirmed by supervisor."],
    },
    {
      id: "APT-202",
      matric: "2314201",
      studentName: "Aisyah Humaira binti Razak",
      stage: "FYP 2",
      date: "2026-12-10",
      startTime: "10:30",
      endTime: "11:00",
      mode: "Online",
      venue: "https://meet.iium.edu.my/kict-azlin-uc02",
      milestone: "Chapter 3 — System Methodology & Design",
      prepItems: ["Progress Log / Draft Chapter", "System / Prototype Demo"],
      agenda: "Discuss Wi-Fi exponential backoff reconnect strategy for Node-3 sensor.",
      status: "Pending",
      history: ["07 Dec 2026, 04:20 PM — Consultation requested by student."],
    },
    {
      id: "APT-203",
      matric: "2314201",
      studentName: "Aisyah Humaira binti Razak",
      stage: "FYP 2",
      date: "2026-12-11",
      startTime: "15:30",
      endTime: "16:00",
      mode: "Online",
      venue: "https://meet.iium.edu.my/kict-azlin-uc02",
      milestone: "Chapter 4 — Experimental Results & Calibration",
      prepItems: ["Progress Log / Draft Chapter"],
      agenda: "Final check on Chapter 4 experimental accuracy tables and chart formatting.",
      status: "Rescheduled",
      supervisorNote: "[KICT Faculty / Committee Meeting] Rescheduled to 11 Dec due to KICT Kulliyyah meeting.",
      history: [
        "05 Dec 2026, 02:00 PM — Originally scheduled for 09 Dec, 11:00 AM.",
        "07 Dec 2026, 09:30 AM — Rescheduled to 11 Dec due to KICT Kulliyyah meeting.",
      ],
    },
    {
      id: "APT-199",
      matric: "2314201",
      studentName: "Aisyah Humaira binti Razak",
      stage: "FYP 2",
      date: "2026-12-02",
      startTime: "10:00",
      endTime: "10:30",
      mode: "Physical",
      venue: "KICT Room 3.12 (Supervisor Office)",
      milestone: "Chapter 3 — System Methodology & Design",
      prepItems: ["System / Prototype Demo"],
      agenda: "Confirm MQTT broker TLS setup and sensor enclosure wiring diagram.",
      status: "Completed",
      supervisorNote: "Completed — hardware node ready for 24-hour soak test.",
      history: [
        "30 Nov 2026, 09:00 AM — Booked and confirmed.",
        "02 Dec 2026, 10:35 AM — Marked Completed by supervisor.",
      ],
    },
  ];

  const INITIAL_SLOTS = [
    { id: "SLT-01", date: "2026-12-12", startTime: "09:30", endTime: "10:00", mode: "Physical", venue: "KICT Room 3.12 (Supervisor Office)" },
    { id: "SLT-02", date: "2026-12-12", startTime: "11:00", endTime: "11:30", mode: "Online", venue: "https://meet.iium.edu.my/kict-azlin-uc02" },
    { id: "SLT-03", date: "2026-12-14", startTime: "14:00", endTime: "14:30", mode: "Physical", venue: "KICT Room 3.12 (Supervisor Office)" },
  ];

  const INITIAL_AUDIT = [
    { message: "APT-202 request received from Aisyah Humaira binti Razak (2314201).", ts: "07 Dec 2026, 04:20 PM" },
    { message: "APT-203 rescheduled and notification dispatched to Aisyah Humaira binti Razak.", ts: "07 Dec 2026, 09:30 AM" },
    { message: "APT-201 confirmed for Aisyah Humaira binti Razak (2026-12-09, 14:30).", ts: "06 Dec 2026, 10:15 AM" },
  ];

  let state = loadState();
  let pendingRetryAction = null;
  let activeModalId = null;
  let toastTimer = null;
  let currentRole = "student";
  let activeStudentMatric = STUDENTS[0].matric;
  let selectedSlotId = null;
  let cancelInitiator = "supervisor";

  function cloneInitial() {
    return {
      appointments: JSON.parse(JSON.stringify(INITIAL_APPOINTMENTS)),
      slots: JSON.parse(JSON.stringify(INITIAL_SLOTS)),
      audit: JSON.parse(JSON.stringify(INITIAL_AUDIT)),
      nextApptNum: 204,
      nextSlotNum: 4,
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.appointments) && Array.isArray(parsed.slots)) {
          return parsed;
        }
      }
    } catch (_) {
      // Ignore storage parse failure and restore clean seed
    }
    return cloneInitial();
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function formatNow() {
    const d = new Date();
    return d.toLocaleString("en-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function timeToMin(hhmm) {
    const [h, m] = (hhmm || "00:00").split(":").map(Number);
    return h * 60 + m;
  }

  function hasOverlap(date, startTime, endTime, excludeApptId = null) {
    const s1 = timeToMin(startTime);
    const e1 = timeToMin(endTime);
    return state.appointments.find((a) => {
      if (a.id === excludeApptId || a.status === "Cancelled" || a.status === "Completed" || a.date !== date) return false;
      const s2 = timeToMin(a.startTime);
      const e2 = timeToMin(a.endTime);
      return s1 < e2 && e1 > s2;
    });
  }

  function hasSlotOverlap(date, startTime, endTime) {
    const s1 = timeToMin(startTime);
    const e1 = timeToMin(endTime);
    return state.slots.find((s) => {
      if (s.date !== date) return false;
      return s1 < timeToMin(s.endTime) && e1 > timeToMin(s.startTime);
    });
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3400);
  }

  function closeAllModals() {
    ["rescheduleModal", "cancelModal", "detailsModal", "editAgendaModal", "stuRescheduleModal"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });
  }

  function commitWithErrorCheck(actionFn) {
    const simErr = document.getElementById("simulateErrorToggle").checked;
    if (simErr) {
      pendingRetryAction = actionFn;
      closeAllModals();
      document.getElementById("saveErrorBanner").classList.remove("hidden");
      showToast("Simulated save error triggered — changes rolled back.");
      return false;
    }
    actionFn();
    saveState();
    pendingRetryAction = null;
    document.getElementById("saveErrorBanner").classList.add("hidden");
    renderAll();
    return true;
  }

  function addAudit(message) {
    state.audit.unshift({ message, ts: formatNow() });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function populateStudentDropdown() {
    const sel = document.getElementById("directStudent");
    sel.innerHTML = '<option value="">-- Select FYP Student --</option>';
    const activeSel = document.getElementById("activeStudentSelect");
    activeSel.innerHTML = "";
    STUDENTS.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.matric;
      opt.textContent = `${s.name} (${s.matric} · ${s.stage})`;
      sel.appendChild(opt);

      const sOpt = document.createElement("option");
      sOpt.value = s.matric;
      sOpt.textContent = `${s.name} (${s.matric})`;
      activeSel.appendChild(sOpt);
    });
    activeSel.value = activeStudentMatric;
  }

  function getActiveStudent() {
    return STUDENTS.find((s) => s.matric === activeStudentMatric) || STUDENTS[0];
  }

  function getInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "ST";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function updateSidebarForRole() {
    const isStu = currentRole === "student";
    document.getElementById("roleSupervisorBtn").classList.toggle("active", !isStu);
    document.getElementById("roleStudentBtn").classList.toggle("active", isStu);
    document.getElementById("studentSwitcherWrap").classList.toggle("hidden", !isStu || STUDENTS.length <= 1);
    document.getElementById("sidebarScopeCard").classList.toggle("hidden", isStu);
    document.getElementById("sidebarSupervisorCard").classList.toggle("hidden", !isStu);
    document.getElementById("supervisorWorkspace").classList.toggle("hidden", isStu);
    document.getElementById("studentWorkspace").classList.toggle("hidden", !isStu);

    if (isStu) {
      const stu = getActiveStudent();
      document.getElementById("brandSub").textContent = "KICT · Student";
      document.getElementById("navLabel1").textContent = "Supervision Dashboard (UC-01)";
      document.getElementById("navActiveLabel").textContent = "Book & Manage Appt (UC-02)";
      document.getElementById("navLabel3").textContent = "Project Milestones (UC-03)";
      document.getElementById("navLabel4").textContent = "Submit Progress Log (UC-04)";
      document.getElementById("stuTopicText").textContent = `${stu.stage} · ${stu.topic}`;
      document.getElementById("profileAvatar").textContent = getInitials(stu.name);
      document.getElementById("profileName").textContent = stu.name;
      document.getElementById("profileRole").textContent = `${stu.matric} · ${stu.stage} Student`;
      document.getElementById("pageTitle").textContent = "Book & Manage Consultation Appointment (UC-02)";
      document.getElementById("pageSubtitle").textContent =
        "Select an open slot from Dr. Azlin, propose a custom time [A1], or manage your bookings [A2–A5].";
      document.getElementById("topbarQuickBtn").textContent = "My Appointments";
    } else {
      document.getElementById("brandSub").textContent = "KICT · Supervisor";
      document.getElementById("navLabel1").textContent = "Dashboard (UC-01)";
      document.getElementById("navActiveLabel").textContent = "Manage Appointments (UC-02)";
      document.getElementById("navLabel3").textContent = "Project Standing (UC-03)";
      document.getElementById("navLabel4").textContent = "Progress Logs (UC-04)";
      document.getElementById("profileAvatar").textContent = "AN";
      document.getElementById("profileName").textContent = "Dr. Azlin Binti Nordin";
      document.getElementById("profileRole").textContent = "FYP Supervisor · KICT IIUM";
      document.getElementById("pageTitle").textContent = "Manage Consultation Appointments (UC-02 · Secondary Actor)";
      document.getElementById("pageSubtitle").textContent =
        "Publish open slots and confirm, reschedule, cancel, or complete student consultation requests.";
      document.getElementById("topbarQuickBtn").textContent = "+ Make Appointment";
    }
  }

  function switchRole(role) {
    currentRole = role === "student" ? "student" : "supervisor";
    updateSidebarForRole();
    renderAll();
  }

  function switchStudentTab(tabId) {
    document.querySelectorAll(".stu-tab-btn").forEach((b) => {
      const active = b.dataset.stuTab === tabId;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll(".stu-tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === tabId);
    });
  }

  function renderKpis() {
    const pendingCount = state.appointments.filter((a) => a.status === "Pending").length;
    const confirmedCount = state.appointments.filter((a) => a.status === "Confirmed").length;
    const resCancelCount = state.appointments.filter((a) => a.status === "Rescheduled" || a.status === "Cancelled").length;

    document.getElementById("kpiOpenSlots").textContent = String(state.slots.length);
    document.getElementById("kpiPending").textContent = String(pendingCount);
    document.getElementById("kpiConfirmed").textContent = String(confirmedCount);
    document.getElementById("kpiReschedCancel").textContent = String(resCancelCount);

    if (currentRole === "supervisor") {
      document.getElementById("pendingBadge").textContent = String(pendingCount);
    }
  }

  function addMinutesToTime(hhmm, mins) {
    if (!hhmm || !hhmm.includes(":")) return "";
    const total = Math.min(23 * 60 + 59, timeToMin(hhmm) + mins);
    const h = String(Math.floor(total / 60)).padStart(2, "0");
    const m = String(total % 60).padStart(2, "0");
    return `${h}:${m}`;
  }

  function syncVenueSelectOptions(selectId, inputId, mode, currentVal = null) {
    const sel = document.getElementById(selectId);
    const inp = document.getElementById(inputId);
    const list = mode === "Online" ? ONLINE_VENUES : PHYSICAL_VENUES;
    sel.innerHTML =
      list.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("") +
      `<option value="__custom__">Other / Custom...</option>`;

    const target = (currentVal || "").trim();
    if (target && list.includes(target)) {
      sel.value = target;
      inp.value = target;
      inp.classList.add("hidden");
    } else if (target && target !== PHYSICAL_VENUES[0] && target !== ONLINE_VENUES[0]) {
      sel.value = "__custom__";
      inp.value = target;
      inp.classList.remove("hidden");
    } else {
      sel.value = list[0];
      inp.value = list[0];
      inp.classList.add("hidden");
    }
  }

  function bindVenuePresetSelect(selectId, inputId) {
    document.getElementById(selectId).addEventListener("change", (e) => {
      const inp = document.getElementById(inputId);
      if (e.target.value === "__custom__") {
        inp.value = "";
        inp.classList.remove("hidden");
        inp.focus();
      } else {
        inp.value = e.target.value;
        inp.classList.add("hidden");
      }
    });
  }

  function bindDurationSync(startId, endId, durRadioName) {
    const updateEnd = () => {
      const checked = document.querySelector(`input[name="${durRadioName}"]:checked`);
      const startVal = document.getElementById(startId).value;
      if (checked && startVal) {
        document.getElementById(endId).value = addMinutesToTime(startVal, Number(checked.value));
      }
    };
    document.querySelectorAll(`input[name="${durRadioName}"]`).forEach((r) => r.addEventListener("change", updateEnd));
    document.getElementById(startId).addEventListener("change", updateEnd);
  }

  function getCheckedPrepItems(checkboxName) {
    return Array.from(document.querySelectorAll(`input[name="${checkboxName}"]:checked`)).map((c) => c.value);
  }

  function renderPrepTags(items) {
    if (!Array.isArray(items) || items.length === 0) return "";
    return `<div class="prep-tags">${items.map((it) => `<span class="prep-tag">&#10003; ${escapeHtml(it)}</span>`).join("")}</div>`;
  }

  function renderAppointments() {
    const q = document.getElementById("searchInput").value.trim().toLowerCase();
    const statusF = document.getElementById("statusFilter").value;
    const modeF = document.getElementById("modeFilter").value;

    const filtered = state.appointments.filter((a) => {
      const matchQ =
        !q ||
        a.id.toLowerCase().includes(q) ||
        a.studentName.toLowerCase().includes(q) ||
        a.matric.toLowerCase().includes(q) ||
        a.agenda.toLowerCase().includes(q);
      const matchStatus = statusF === "All" || a.status === statusF;
      const matchMode = modeF === "All" || a.mode === modeF;
      return matchQ && matchStatus && matchMode;
    });

    const listEl = document.getElementById("appointmentsList");
    const emptyEl = document.getElementById("emptyAppointments");

    if (filtered.length === 0) {
      listEl.innerHTML = "";
      emptyEl.classList.remove("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    listEl.innerHTML = filtered
      .map((a) => {
        const canConfirm = a.status === "Pending";
        const canComplete = a.status === "Confirmed" || a.status === "Rescheduled";
        const canModify = a.status !== "Cancelled" && a.status !== "Completed";
        return `
          <div class="appt-row">
            <div class="appt-main">
              <div class="appt-top">
                <span class="appt-id">${escapeHtml(a.id)}</span>
                <span class="appt-student">${escapeHtml(a.studentName)}</span>
                <span class="appt-matric">${escapeHtml(a.matric)} · ${escapeHtml(a.stage)}</span>
                <span class="status-badge st-${escapeHtml(a.status)}">${escapeHtml(a.status)}</span>
                <span class="mode-chip">${escapeHtml(a.mode)}</span>
                ${a.rescheduleRequested ? `<span class="status-badge st-Pending">Student Reschedule Req</span>` : ""}
              </div>
              <div class="appt-meta">
                <span><strong>Date:</strong> ${escapeHtml(a.date)}</span>
                <span><strong>Time:</strong> ${escapeHtml(a.startTime)} – ${escapeHtml(a.endTime)}</span>
                <span><strong>Location:</strong> ${escapeHtml(a.venue)}</span>
              </div>
              <div class="appt-agenda">${escapeHtml(a.agenda)}</div>
              ${renderPrepTags(a.prepItems)}
              ${a.studentNote ? `<div class="supervisor-note note-info">${escapeHtml(a.studentNote)}</div>` : ""}
            </div>
            <div class="appt-actions">
              ${canConfirm ? `<button type="button" class="btn btn-primary btn-sm" data-action="confirm" data-id="${escapeHtml(a.id)}">Confirm</button>` : ""}
              ${canComplete ? `<button type="button" class="btn btn-secondary btn-sm" data-action="complete" data-id="${escapeHtml(a.id)}">Mark Completed</button>` : ""}
              ${canModify ? `<button type="button" class="btn btn-secondary btn-sm" data-action="reschedule" data-id="${escapeHtml(a.id)}">Reschedule</button>` : ""}
              ${canModify ? `<button type="button" class="btn btn-danger btn-sm" data-action="cancel" data-id="${escapeHtml(a.id)}">Cancel</button>` : ""}
              <button type="button" class="btn btn-secondary btn-sm" data-action="details" data-id="${escapeHtml(a.id)}">View Details</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderSlots() {
    const board = document.getElementById("openSlotsBoard");
    document.getElementById("slotCountLabel").textContent = `${state.slots.length} slot${state.slots.length === 1 ? "" : "s"} open`;

    if (state.slots.length === 0) {
      board.innerHTML = '<div class="empty-state"><strong>No open slots published.</strong><p>Publish a consultation slot above so students can book.</p></div>';
      return;
    }

    board.innerHTML = state.slots
      .map(
        (s) => `
      <div class="slot-item">
        <div class="slot-info">
          <strong>${escapeHtml(s.id)} · ${escapeHtml(s.date)} (${escapeHtml(s.startTime)}–${escapeHtml(s.endTime)})</strong>
          <span class="muted-sm">${escapeHtml(s.mode)} · ${escapeHtml(s.venue)}</span>
        </div>
        <div class="slot-actions">
          <button type="button" class="btn btn-primary btn-sm" data-slot-action="book" data-id="${escapeHtml(s.id)}">Simulate Student Booking</button>
          <button type="button" class="btn btn-secondary btn-sm" data-slot-action="delete" data-id="${escapeHtml(s.id)}">Delete</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  function renderScheduleAndAudit() {
    const timeline = document.getElementById("scheduleTimeline");
    const items = [];
    state.appointments
      .filter((a) => a.status !== "Cancelled" && a.status !== "Completed")
      .forEach((a) => items.push({ date: a.date, time: `${a.startTime}–${a.endTime}`, title: `${a.id} · ${a.studentName}`, badge: a.status, cls: `st-${a.status}`, sub: `${a.mode} · ${a.venue}` }));
    state.slots.forEach((s) =>
      items.push({ date: s.date, time: `${s.startTime}–${s.endTime}`, title: `${s.id} · Open Consultation Slot`, badge: "Open Slot", cls: "mode-chip", sub: `${s.mode} · ${s.venue}` })
    );

    items.sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));

    const grouped = {};
    items.forEach((it) => {
      if (!grouped[it.date]) grouped[it.date] = [];
      grouped[it.date].push(it);
    });

    const dates = Object.keys(grouped).sort();
    timeline.innerHTML =
      dates.length === 0
        ? '<div class="empty-state"><strong>Timetable is empty.</strong></div>'
        : dates
            .map(
              (dt) => `
          <div class="day-group">
            <div class="day-title">${escapeHtml(dt)}</div>
            ${grouped[dt]
              .map(
                (entry) => `
              <div class="day-entry">
                <div>
                  <strong>${escapeHtml(entry.time)}</strong> — ${escapeHtml(entry.title)}
                  <div class="muted-sm">${escapeHtml(entry.sub)}</div>
                </div>
                <span class="status-badge ${escapeHtml(entry.cls)}">${escapeHtml(entry.badge)}</span>
              </div>
            `
              )
              .join("")}
          </div>
        `
            )
            .join("");

    const feed = document.getElementById("auditFeed");
    feed.innerHTML = state.audit
      .map(
        (ev) => `
      <div class="audit-item">
        <div class="audit-msg">${escapeHtml(ev.message)}</div>
        <div class="audit-ts">${escapeHtml(ev.ts)}</div>
      </div>
    `
      )
      .join("");
  }

  function renderStudentKpis() {
    const stuAppts = state.appointments.filter((a) => a.matric === activeStudentMatric);
    const upcoming = stuAppts
      .filter((a) => a.status === "Confirmed" || a.status === "Rescheduled" || a.status === "Pending")
      .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
    const pendingCount = stuAppts.filter((a) => a.status === "Pending").length;
    const completedCount = stuAppts.filter((a) => a.status === "Completed").length;

    document.getElementById("stuKpiOpen").textContent = String(state.slots.length);
    document.getElementById("stuKpiUpcoming").textContent = String(upcoming.length);
    document.getElementById("stuKpiNextSub").textContent =
      upcoming.length > 0 ? `Next: ${upcoming[0].date}, ${upcoming[0].startTime}` : "No upcoming consultations";
    document.getElementById("stuKpiPending").textContent = String(pendingCount);
    document.getElementById("stuKpiCompleted").textContent = String(completedCount);
    document.getElementById("stuMyCount").textContent = String(stuAppts.length);

    if (currentRole === "student") {
      document.getElementById("pendingBadge").textContent = String(pendingCount);
    }
  }

  function renderStudentOpenSlots() {
    const modeF = document.getElementById("stuSlotModeFilter").value;
    const filteredSlots = state.slots.filter((s) => modeF === "All" || s.mode === modeF);
    document.getElementById("stuSlotCountTag").textContent =
      `${state.slots.length} slot${state.slots.length === 1 ? "" : "s"} open`;

    const listEl = document.getElementById("stuOpenSlotsList");
    if (selectedSlotId && !state.slots.some((s) => s.id === selectedSlotId)) {
      selectedSlotId = null;
      document.getElementById("stuSelectedSlotBadge").textContent = "Custom Time Request";
      document.getElementById("stuBookFormTitle").textContent = "Request Custom Consultation";
    }

    if (filteredSlots.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state"><strong>No matching open slots available.</strong><p>Switch filters or propose a custom date &amp; time for Dr. Azlin.</p></div>';
      return;
    }

    listEl.innerHTML =
      filteredSlots
        .map((s) => {
          const isSel = s.id === selectedSlotId;
          return `
            <div class="slot-item ${isSel ? "slot-selected" : ""}">
              <div class="slot-info">
                <div class="appt-top" style="margin-bottom:4px;">
                  <span class="appt-id">${escapeHtml(s.id)}</span>
                  <span class="mode-chip">${escapeHtml(s.mode)}</span>
                  ${isSel ? '<span class="status-badge st-Confirmed">Prefilled</span>' : ""}
                </div>
                <strong>${escapeHtml(s.date)} · ${escapeHtml(s.startTime)}–${escapeHtml(s.endTime)}</strong>
                <span class="muted-sm">${escapeHtml(s.venue)}</span>
              </div>
              <div class="slot-actions">
                <button type="button" class="btn ${isSel ? "btn-primary" : "btn-secondary"} btn-sm" data-stu-select-slot="${escapeHtml(s.id)}">
                  ${isSel ? "Selected ✓" : "Select Slot"}
                </button>
              </div>
            </div>
          `;
        })
        .join("") +
      `<div class="slot-hint-box">Need another day or time? Click <strong>Propose Custom Date &amp; Time</strong> above to suggest your own schedule for Dr. Azlin to confirm.</div>`;
  }

  function selectSlotForBooking(slotId) {
    const slot = state.slots.find((s) => s.id === slotId);
    if (!slot) return;
    selectedSlotId = slotId;
    document.getElementById("stuDate").value = slot.date;
    document.getElementById("stuStart").value = slot.startTime;
    document.getElementById("stuEnd").value = slot.endTime;
    const diff = timeToMin(slot.endTime) - timeToMin(slot.startTime);
    const durMatch = document.querySelector(`input[name="stuDur"][value="${diff}"]`);
    if (durMatch) durMatch.checked = true;
    document.querySelectorAll('input[name="stuMode"]').forEach((r) => {
      r.checked = r.value === slot.mode;
    });
    document.getElementById("stuVenueLabel").textContent =
      slot.mode === "Online" ? "Online Meeting Link *" : "Venue / Meeting Link *";
    syncVenueSelectOptions("stuVenueSelect", "stuVenue", slot.mode, slot.venue);
    document.getElementById("stuSelectedSlotBadge").textContent = `${slot.id} Selected`;
    document.getElementById("stuBookFormTitle").textContent = "Confirm Booking Request";
    clearErrors([["stuDate", "errStuDate"], ["stuStart", "errStuStart"], ["stuEnd", "errStuEnd"], ["stuVenue", "errStuVenue"], ["stuAgenda", "errStuAgenda"]]);
    document.getElementById("errStuConflict").classList.add("hidden");
    renderStudentOpenSlots();
  }

  function clearSelectedSlot(resetInputs = true) {
    selectedSlotId = null;
    document.getElementById("stuSelectedSlotBadge").textContent = "Custom Time Request";
    document.getElementById("stuBookFormTitle").textContent = "Request Custom Consultation";
    if (resetInputs) {
      document.getElementById("stuDate").value = "2026-12-13";
      document.getElementById("stuStart").value = "10:00";
      document.getElementById("stuEnd").value = "10:30";
      const d30 = document.querySelector('input[name="stuDur"][value="30"]');
      if (d30) d30.checked = true;
      document.querySelector('input[name="stuMode"][value="Physical"]').checked = true;
      document.getElementById("stuVenueLabel").textContent = "Venue / Meeting Link *";
      syncVenueSelectOptions("stuVenueSelect", "stuVenue", "Physical", PHYSICAL_VENUES[0]);
    }
    renderStudentOpenSlots();
  }

  function renderStudentAppointments() {
    const q = document.getElementById("stuSearchInput").value.trim().toLowerCase();
    const statusF = document.getElementById("stuStatusFilter").value;
    const modeF = document.getElementById("stuModeFilter").value;

    const mine = state.appointments.filter((a) => {
      if (a.matric !== activeStudentMatric) return false;
      const matchQ =
        !q ||
        a.id.toLowerCase().includes(q) ||
        a.agenda.toLowerCase().includes(q) ||
        a.venue.toLowerCase().includes(q) ||
        a.date.toLowerCase().includes(q) ||
        (a.milestone || "").toLowerCase().includes(q);
      const matchStatus = statusF === "All" || a.status === statusF;
      const matchMode = modeF === "All" || a.mode === modeF;
      return matchQ && matchStatus && matchMode;
    });

    const listEl = document.getElementById("stuAppointmentsList");
    const emptyEl = document.getElementById("stuEmptyAppointments");
    if (mine.length === 0) {
      listEl.innerHTML = "";
      emptyEl.classList.remove("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    listEl.innerHTML = mine
      .map((a) => {
        const isPending = a.status === "Pending";
        const isActive = a.status === "Confirmed" || a.status === "Rescheduled";
        const canJoin = isActive && a.mode === "Online";
        const noteCls = a.status === "Cancelled" ? "note-warn" : "note-info";
        return `
          <div class="appt-row">
            <div class="appt-main">
              <div class="appt-top">
                <span class="appt-id">${escapeHtml(a.id)}</span>
                <span class="appt-student">With Dr. Azlin Binti Nordin</span>
                <span class="status-badge st-${escapeHtml(a.status)}">${escapeHtml(a.status)}</span>
                <span class="mode-chip">${escapeHtml(a.mode)}</span>
                ${a.milestone ? `<span class="mode-chip">${escapeHtml(a.milestone)}</span>` : ""}
              </div>
              <div class="appt-meta">
                <span><strong>Date:</strong> ${escapeHtml(a.date)}</span>
                <span><strong>Time:</strong> ${escapeHtml(a.startTime)} – ${escapeHtml(a.endTime)}</span>
                <span><strong>${a.mode === "Online" ? "Link" : "Venue"}:</strong> ${escapeHtml(a.venue)}</span>
              </div>
              <div class="appt-agenda">${escapeHtml(a.agenda)}</div>
              ${renderPrepTags(a.prepItems)}
              ${a.supervisorNote ? `<div class="supervisor-note ${noteCls}">Supervisor Note: ${escapeHtml(a.supervisorNote)}</div>` : ""}
            </div>
            <div class="appt-actions">
              ${canJoin ? `<button type="button" class="btn btn-primary btn-sm" data-stu-action="join" data-id="${escapeHtml(a.id)}">Join Meeting</button>` : ""}
              ${isPending ? `<button type="button" class="btn btn-secondary btn-sm" data-stu-action="edit-agenda" data-id="${escapeHtml(a.id)}">Edit Agenda</button>` : ""}
              ${isActive ? `<button type="button" class="btn btn-secondary btn-sm" data-stu-action="stu-reschedule" data-id="${escapeHtml(a.id)}">Request Reschedule</button>` : ""}
              ${(isPending || isActive) ? `<button type="button" class="btn btn-danger btn-sm" data-stu-action="stu-cancel" data-id="${escapeHtml(a.id)}">${isPending ? "Withdraw" : "Cancel"}</button>` : ""}
              <button type="button" class="btn btn-secondary btn-sm" data-stu-action="details" data-id="${escapeHtml(a.id)}">View Details</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderStudentScheduleAndNotifs() {
    const stu = getActiveStudent();
    const stuAppts = state.appointments.filter((a) => a.matric === activeStudentMatric);
    const stuApptIds = new Set(stuAppts.map((a) => a.id));

    const items = [];
    stuAppts
      .filter((a) => a.status !== "Cancelled" && a.status !== "Completed")
      .forEach((a) =>
        items.push({
          date: a.date,
          time: `${a.startTime}–${a.endTime}`,
          title: `${a.id} · Dr. Azlin Binti Nordin`,
          badge: a.status,
          cls: `st-${a.status}`,
          sub: `${a.mode} · ${a.venue}`,
        })
      );
    state.slots.forEach((s) =>
      items.push({
        date: s.date,
        time: `${s.startTime}–${s.endTime}`,
        title: `${s.id} · Open Slot (Available to Book)`,
        badge: "Open Slot",
        cls: "mode-chip",
        sub: `${s.mode} · ${s.venue}`,
      })
    );
    items.sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));

    const grouped = {};
    items.forEach((it) => {
      if (!grouped[it.date]) grouped[it.date] = [];
      grouped[it.date].push(it);
    });
    const dates = Object.keys(grouped).sort();
    document.getElementById("stuScheduleTimeline").innerHTML =
      dates.length === 0
        ? '<div class="empty-state"><strong>No upcoming schedule entries.</strong></div>'
        : dates
            .map(
              (dt) => `
          <div class="day-group">
            <div class="day-title">${escapeHtml(dt)}</div>
            ${grouped[dt]
              .map(
                (entry) => `
              <div class="day-entry">
                <div>
                  <strong>${escapeHtml(entry.time)}</strong> — ${escapeHtml(entry.title)}
                  <div class="muted-sm">${escapeHtml(entry.sub)}</div>
                </div>
                <span class="status-badge ${escapeHtml(entry.cls)}">${escapeHtml(entry.badge)}</span>
              </div>`
              )
              .join("")}
          </div>`
            )
            .join("");

    const firstToken = stu.name.split(" ")[0];
    const notifs = state.audit.filter((ev) => {
      if (ev.message.includes(stu.matric) || ev.message.includes(firstToken) || ev.message.includes("open consultation slot")) {
        return true;
      }
      for (const id of stuApptIds) {
        if (ev.message.includes(id)) return true;
      }
      return false;
    });

    document.getElementById("stuNotifFeed").innerHTML =
      notifs.length === 0
        ? '<div class="empty-state"><strong>No notifications yet for this student.</strong></div>'
        : notifs
            .map(
              (ev) => `
          <div class="audit-item">
            <div class="audit-msg">${escapeHtml(ev.message)}</div>
            <div class="audit-ts">${escapeHtml(ev.ts)}</div>
          </div>`
            )
            .join("");
  }

  function renderAll() {
    renderKpis();
    renderAppointments();
    renderSlots();
    renderScheduleAndAudit();
    renderStudentKpis();
    renderStudentOpenSlots();
    renderStudentAppointments();
    renderStudentScheduleAndNotifs();
  }

  function clearErrors(pairs) {
    pairs.forEach(([inputId, errId]) => {
      if (inputId) document.getElementById(inputId).classList.remove("input-invalid");
      if (errId) document.getElementById(errId).textContent = "";
    });
  }

  function setError(inputId, errId, msg) {
    if (inputId) document.getElementById(inputId).classList.add("input-invalid");
    if (errId) document.getElementById(errId).textContent = msg;
  }

  function openModal(id) {
    document.getElementById(id).classList.remove("hidden");
  }

  function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
  }

  // Event Wiring
  function bindEvents() {
    // Role & Student Switchers
    document.getElementById("roleSupervisorBtn").addEventListener("click", () => switchRole("supervisor"));
    document.getElementById("roleStudentBtn").addEventListener("click", () => switchRole("student"));
    document.getElementById("activeStudentSelect").addEventListener("change", (e) => {
      activeStudentMatric = e.target.value;
      updateSidebarForRole();
      renderAll();
    });

    // Topbar Quick Action
    document.getElementById("topbarQuickBtn").addEventListener("click", () => {
      if (currentRole === "student") {
        switchStudentTab("stuTabMyAppts");
      } else {
        document.querySelector('.tab-btn[data-tab="tabCreate"]').click();
      }
    });

    // Preset Venue Dropdowns & Duration Auto-Sync
    bindVenuePresetSelect("directVenueSelect", "directVenue");
    bindVenuePresetSelect("slotVenueSelect", "slotVenue");
    bindVenuePresetSelect("stuVenueSelect", "stuVenue");
    bindVenuePresetSelect("resVenueSelect", "resVenue");
    bindVenuePresetSelect("stuResVenueSelect", "stuResVenue");
    bindDurationSync("directStart", "directEnd", "directDur");
    bindDurationSync("slotStart", "slotEnd", "slotDur");
    bindDurationSync("stuStart", "stuEnd", "stuDur");

    // Student Tabs
    document.querySelectorAll(".stu-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchStudentTab(btn.dataset.stuTab));
    });

    // Locked sidebar items
    document.querySelectorAll(".nav-locked").forEach((btn) => {
      btn.addEventListener("click", () => {
        showToast(`Locked: Only UC-02 (Make & Manage Consultation Appointments) is active in this focused prototype.`);
      });
    });

    // Supervisor Tabs
    document.querySelectorAll(".tab-btn[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn[data-tab]").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        const panel = document.getElementById(btn.dataset.tab);
        if (panel) panel.classList.add("active");
      });
    });

    // Search & Filters
    document.getElementById("searchInput").addEventListener("input", renderAppointments);
    document.getElementById("statusFilter").addEventListener("change", renderAppointments);
    document.getElementById("modeFilter").addEventListener("change", renderAppointments);

    // Appointment row actions
    document.getElementById("appointmentsList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const appt = state.appointments.find((a) => a.id === id);
      if (!appt) return;

      if (action === "confirm") {
        const ok = commitWithErrorCheck(() => {
          appt.status = "Confirmed";
          appt.rescheduleRequested = false;
          appt.supervisorNote = `Confirmed for ${appt.date}, ${appt.startTime}–${appt.endTime}.`;
          appt.history.push(`${formatNow()} — Confirmed by supervisor.`);
          addAudit(`${appt.id} confirmed for ${appt.studentName} (${appt.date}, ${appt.startTime}). Student notified.`);
        });
        if (ok) showToast(`${appt.id} confirmed & student notified.`);
      } else if (action === "complete") {
        const ok = commitWithErrorCheck(() => {
          appt.status = "Completed";
          appt.rescheduleRequested = false;
          appt.history.push(`${formatNow()} — Marked Completed by supervisor.`);
          addAudit(`${appt.id} marked Completed for ${appt.studentName}.`);
        });
        if (ok) showToast(`${appt.id} marked Completed.`);
      } else if (action === "reschedule") {
        activeModalId = appt.id;
        document.getElementById("reschedStudentMeta").textContent = `${appt.id} · ${appt.studentName} (${appt.matric})`;
        document.getElementById("resDate").value = appt.date;
        document.getElementById("resStart").value = appt.startTime;
        document.getElementById("resEnd").value = appt.endTime;
        document.getElementById("resMode").value = appt.mode;
        syncVenueSelectOptions("resVenueSelect", "resVenue", appt.mode, appt.venue);
        document.getElementById("resReasonCat").selectedIndex = 0;
        document.getElementById("resReason").value = "";
        clearErrors([["resDate", "errResDate"], ["resStart", "errResStart"], ["resEnd", "errResEnd"], ["resVenue", "errResVenue"], ["resReason", "errResReason"]]);
        document.getElementById("errResConflict").classList.add("hidden");
        openModal("rescheduleModal");
      } else if (action === "cancel") {
        cancelInitiator = "supervisor";
        activeModalId = appt.id;
        document.getElementById("cancelTitle").textContent = "Cancel Consultation";
        document.getElementById("cancelStudentMeta").textContent = `${appt.id} · ${appt.studentName} (${appt.date} ${appt.startTime}–${appt.endTime})`;
        document.getElementById("cancelReasonCat").selectedIndex = 0;
        document.getElementById("cancelReason").value = "";
        clearErrors([["cancelReason", "errCancelReason"]]);
        openModal("cancelModal");
      } else if (action === "details") {
        document.getElementById("detailsBody").innerHTML = `
          <div class="detail-box">
            <strong>${escapeHtml(appt.id)} — ${escapeHtml(appt.studentName)}</strong> (${escapeHtml(appt.matric)} · ${escapeHtml(appt.stage)})<br/>
            <span>Status:</span> <span class="status-badge st-${escapeHtml(appt.status)}">${escapeHtml(appt.status)}</span>
          </div>
          <div class="detail-box">
            <strong>Schedule &amp; Venue</strong><br/>
            ${escapeHtml(appt.date)} · ${escapeHtml(appt.startTime)}–${escapeHtml(appt.endTime)} (${escapeHtml(appt.mode)})<br/>
            <span>Location / Link:</span> ${escapeHtml(appt.venue)}
          </div>
          <div class="detail-box">
            <strong>Agenda${appt.milestone ? ` (${escapeHtml(appt.milestone)})` : ""}</strong><br/>
            ${escapeHtml(appt.agenda)}
            ${renderPrepTags(appt.prepItems)}
          </div>
          <div class="detail-box">
            <strong>Activity History</strong>
            <ul class="history-list">${appt.history.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
          </div>
        `;
        openModal("detailsModal");
      }
    });

    // Mode switch updates preset venue list & default
    document.querySelectorAll('input[name="directMode"]').forEach((r) => {
      r.addEventListener("change", (e) => {
        const isOnline = e.target.value === "Online";
        document.getElementById("directVenueLabel").textContent = isOnline ? "Online Meeting Link *" : "KICT Room / Venue *";
        syncVenueSelectOptions("directVenueSelect", "directVenue", e.target.value, isOnline ? ONLINE_VENUES[0] : PHYSICAL_VENUES[0]);
      });
    });

    document.getElementById("slotMode").addEventListener("change", (e) => {
      syncVenueSelectOptions("slotVenueSelect", "slotVenue", e.target.value, e.target.value === "Online" ? ONLINE_VENUES[0] : PHYSICAL_VENUES[0]);
    });

    document.getElementById("resMode").addEventListener("change", (e) => {
      syncVenueSelectOptions("resVenueSelect", "resVenue", e.target.value, e.target.value === "Online" ? ONLINE_VENUES[0] : PHYSICAL_VENUES[0]);
    });

    document.getElementById("directAgenda").addEventListener("input", (e) => {
      const len = e.target.value.trim().length;
      const counter = document.getElementById("directAgendaCount");
      counter.textContent = `${len} / 300`;
      counter.classList.toggle("valid", len >= 10 && len <= 300);
    });

    // Direct Schedule Form Submit
    document.getElementById("directApptForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors([
        ["directStudent", "errDirectStudent"],
        ["directDate", "errDirectDate"],
        ["directStart", "errDirectStart"],
        ["directEnd", "errDirectEnd"],
        ["directVenue", "errDirectVenue"],
        ["directAgenda", "errDirectAgenda"],
      ]);
      const conflictEl = document.getElementById("errDirectConflict");
      conflictEl.classList.add("hidden");

      const matric = document.getElementById("directStudent").value;
      const date = document.getElementById("directDate").value;
      const startTime = document.getElementById("directStart").value;
      const endTime = document.getElementById("directEnd").value;
      const mode = document.querySelector('input[name="directMode"]:checked').value;
      const venue = document.getElementById("directVenue").value.trim();
      const prepItems = getCheckedPrepItems("directPrep");
      const agenda = document.getElementById("directAgenda").value.trim();

      let valid = true;
      if (!matric) { setError("directStudent", "errDirectStudent", "Select an assigned FYP student."); valid = false; }
      if (!date || date <= TODAY_STR) { setError("directDate", "errDirectDate", `Choose a future date after ${TODAY_STR}.`); valid = false; }
      if (!startTime) { setError("directStart", "errDirectStart", "Start time required."); valid = false; }
      if (!endTime || timeToMin(endTime) <= timeToMin(startTime)) {
        setError("directEnd", "errDirectEnd", "End time must be after start time.");
        valid = false;
      }
      if (venue.length < 4) { setError("directVenue", "errDirectVenue", "Enter a valid room or meeting URL."); valid = false; }
      if (agenda.length < 10 || agenda.length > 300) {
        setError("directAgenda", "errDirectAgenda", "Agenda must be between 10 and 300 characters.");
        valid = false;
      }

      if (valid) {
        const clash = hasOverlap(date, startTime, endTime);
        if (clash) {
          conflictEl.textContent = `Double-booking conflict with ${clash.id} (${clash.studentName}, ${clash.startTime}–${clash.endTime}).`;
          conflictEl.classList.remove("hidden");
          valid = false;
        }
      }
      if (!valid) return;

      const st = STUDENTS.find((s) => s.matric === matric);
      const ok = commitWithErrorCheck(() => {
        const newId = `APT-${state.nextApptNum++}`;
        state.appointments.unshift({
          id: newId,
          matric: st.matric,
          studentName: st.name,
          stage: st.stage,
          date,
          startTime,
          endTime,
          mode,
          venue,
          prepItems,
          agenda,
          status: "Confirmed",
          history: [`${formatNow()} — Scheduled directly by supervisor & notified student.`],
        });
        addAudit(`${newId} scheduled with ${st.name} (${date}, ${startTime}–${endTime}). Student notified.`);
      });

      if (ok) {
        document.getElementById("directAgenda").value = "";
        document.getElementById("directAgendaCount").textContent = "0 / 300";
        document.getElementById("directAgendaCount").classList.remove("valid");
        showToast(`Appointment scheduled for ${st.name}!`);
      }
    });

    // Open Slot Form Submit
    document.getElementById("openSlotForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors([["slotDate", "errSlotDate"], ["slotStart", "errSlotStart"], ["slotEnd", "errSlotEnd"], ["slotVenue", "errSlotVenue"]]);
      const conflictEl = document.getElementById("errSlotConflict");
      conflictEl.classList.add("hidden");

      const date = document.getElementById("slotDate").value;
      const startTime = document.getElementById("slotStart").value;
      const endTime = document.getElementById("slotEnd").value;
      const mode = document.getElementById("slotMode").value;
      const venue = document.getElementById("slotVenue").value.trim();

      let valid = true;
      if (!date || date <= TODAY_STR) { setError("slotDate", "errSlotDate", `Must be after ${TODAY_STR}.`); valid = false; }
      if (!startTime) { setError("slotStart", "errSlotStart", "Required."); valid = false; }
      if (!endTime || timeToMin(endTime) <= timeToMin(startTime)) { setError("slotEnd", "errSlotEnd", "End must be after start."); valid = false; }
      if (venue.length < 4) { setError("slotVenue", "errSlotVenue", "Enter room or URL."); valid = false; }

      if (valid) {
        const clash = hasOverlap(date, startTime, endTime) || hasSlotOverlap(date, startTime, endTime);
        if (clash) {
          conflictEl.textContent = `Slot overlaps existing ${clash.id} (${clash.startTime}–${clash.endTime}).`;
          conflictEl.classList.remove("hidden");
          valid = false;
        }
      }
      if (!valid) return;

      const ok = commitWithErrorCheck(() => {
        const slotId = `SLT-0${state.nextSlotNum++}`;
        state.slots.push({ id: slotId, date, startTime, endTime, mode, venue });
        addAudit(`Published open consultation slot ${slotId} (${date}, ${startTime}–${endTime}).`);
      });
      if (ok) showToast("Open consultation slot published.");
    });

    // Open Slots Actions (Simulate Student Booking / Delete)
    document.getElementById("openSlotsBoard").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-slot-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const slot = state.slots.find((s) => s.id === id);
      if (!slot) return;

      if (btn.dataset.slotAction === "delete") {
        const ok = commitWithErrorCheck(() => {
          state.slots = state.slots.filter((s) => s.id !== id);
          addAudit(`Removed open consultation slot ${id}.`);
        });
        if (ok) showToast(`Deleted slot ${id}.`);
      } else if (btn.dataset.slotAction === "book") {
        const st = STUDENTS[state.nextApptNum % STUDENTS.length];
        const ok = commitWithErrorCheck(() => {
          const newId = `APT-${state.nextApptNum++}`;
          state.slots = state.slots.filter((s) => s.id !== id);
          state.appointments.unshift({
            id: newId,
            matric: st.matric,
            studentName: st.name,
            stage: st.stage,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            mode: slot.mode,
            venue: slot.venue,
            agenda: `Student booking from ${slot.id}: Review progress & milestones for ${st.topic}.`,
            status: "Pending",
            history: [`${formatNow()} — Student booked open slot ${slot.id} (Pending confirmation).`],
          });
          addAudit(`Simulated student booking ${newId} from ${st.name} on slot ${slot.id}.`);
        });
        if (ok) showToast(`${st.name} booked ${slot.id} — added to Pending Requests!`);
      }
    });

    // Reschedule Modal Submit
    document.getElementById("rescheduleForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors([["resDate", "errResDate"], ["resStart", "errResStart"], ["resEnd", "errResEnd"], ["resVenue", "errResVenue"], ["resReason", "errResReason"]]);
      const conflictEl = document.getElementById("errResConflict");
      conflictEl.classList.add("hidden");

      const date = document.getElementById("resDate").value;
      const startTime = document.getElementById("resStart").value;
      const endTime = document.getElementById("resEnd").value;
      const mode = document.getElementById("resMode").value;
      const venue = document.getElementById("resVenue").value.trim();
      const reasonCat = document.getElementById("resReasonCat").value;
      const reason = document.getElementById("resReason").value.trim();

      let valid = true;
      if (!date || date <= TODAY_STR) { setError("resDate", "errResDate", `Must be after ${TODAY_STR}.`); valid = false; }
      if (!startTime) { setError("resStart", "errResStart", "Required."); valid = false; }
      if (!endTime || timeToMin(endTime) <= timeToMin(startTime)) { setError("resEnd", "errResEnd", "End must be after start."); valid = false; }
      if (venue.length < 4) { setError("resVenue", "errResVenue", "Venue or link required."); valid = false; }
      if (reason.length < 10) { setError("resReason", "errResReason", "Enter at least 10 characters."); valid = false; }

      if (valid) {
        const clash = hasOverlap(date, startTime, endTime, activeModalId);
        if (clash) {
          conflictEl.textContent = `Time overlaps ${clash.id} (${clash.studentName}, ${clash.startTime}–${clash.endTime}).`;
          conflictEl.classList.remove("hidden");
          valid = false;
        }
      }
      if (!valid) return;

      const appt = state.appointments.find((a) => a.id === activeModalId);
      if (!appt) return;
      const ok = commitWithErrorCheck(() => {
        appt.date = date;
        appt.startTime = startTime;
        appt.endTime = endTime;
        appt.mode = mode;
        appt.venue = venue;
        appt.status = "Rescheduled";
        appt.rescheduleRequested = false;
        appt.supervisorNote = `[${reasonCat}] ${reason}`;
        appt.history.push(`${formatNow()} — Rescheduled to ${date} ${startTime}–${endTime}. Reason: [${reasonCat}] ${reason}`);
        addAudit(`${appt.id} rescheduled to ${date} (${startTime}–${endTime}). Notification sent to ${appt.studentName}.`);
      });
      if (ok) {
        closeModal("rescheduleModal");
        showToast(`${appt.id} rescheduled & student notified.`);
      }
    });

    // Cancel Modal Submit
    document.getElementById("cancelForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors([["cancelReason", "errCancelReason"]]);
      const reasonCat = document.getElementById("cancelReasonCat").value;
      const reason = document.getElementById("cancelReason").value.trim();
      if (reason.length < 10) {
        setError("cancelReason", "errCancelReason", "Cancellation reason must be at least 10 characters.");
        return;
      }
      const appt = state.appointments.find((a) => a.id === activeModalId);
      if (!appt) return;
      const ok = commitWithErrorCheck(() => {
        appt.status = "Cancelled";
        appt.rescheduleRequested = false;
        if (cancelInitiator === "student") {
          appt.studentNote = `Cancelled/withdrawn by student [${reasonCat}]: ${reason}`;
          appt.history.push(`${formatNow()} — Cancelled/withdrawn by student. Reason: [${reasonCat}] ${reason}`);
          addAudit(`${appt.id} withdrawn by ${appt.studentName}. Reason: [${reasonCat}] ${reason}`);
        } else {
          appt.supervisorNote = `[${reasonCat}] ${reason}`;
          appt.history.push(`${formatNow()} — Cancelled by supervisor. Reason: [${reasonCat}] ${reason}`);
          addAudit(`${appt.id} cancelled (${appt.studentName}). Notification dispatched.`);
        }
      });
      if (ok) {
        closeModal("cancelModal");
        showToast(cancelInitiator === "student" ? `${appt.id} cancelled.` : `${appt.id} cancelled & student notified.`);
      }
    });

    // -------------------- STUDENT PORTAL EVENTS --------------------
    document.getElementById("stuSlotModeFilter").addEventListener("change", renderStudentOpenSlots);
    document.getElementById("stuSearchInput").addEventListener("input", renderStudentAppointments);
    document.getElementById("stuStatusFilter").addEventListener("change", renderStudentAppointments);
    document.getElementById("stuModeFilter").addEventListener("change", renderStudentAppointments);
    document.getElementById("stuResetFiltersBtn").addEventListener("click", () => {
      document.getElementById("stuSearchInput").value = "";
      document.getElementById("stuStatusFilter").value = "All";
      document.getElementById("stuModeFilter").value = "All";
      renderStudentAppointments();
    });

    document.getElementById("stuCustomModeBtn").addEventListener("click", () => {
      clearSelectedSlot(true);
      showToast("Custom time request mode active — pick any future date & time.");
    });

    document.getElementById("stuClearFormBtn").addEventListener("click", () => {
      clearSelectedSlot(true);
      document.getElementById("stuAgenda").value = "";
      document.getElementById("stuAgendaCount").textContent = "0 / 300";
      document.getElementById("stuAgendaCount").classList.remove("valid");
      clearErrors([["stuDate", "errStuDate"], ["stuStart", "errStuStart"], ["stuEnd", "errStuEnd"], ["stuVenue", "errStuVenue"], ["stuAgenda", "errStuAgenda"]]);
      document.getElementById("errStuConflict").classList.add("hidden");
    });

    document.getElementById("stuOpenSlotsList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-stu-select-slot]");
      if (!btn) return;
      selectSlotForBooking(btn.dataset.stuSelectSlot);
    });

    document.querySelectorAll('input[name="stuMode"]').forEach((r) => {
      r.addEventListener("change", (e) => {
        const isOnline = e.target.value === "Online";
        document.getElementById("stuVenueLabel").textContent = isOnline ? "Online Meeting Link *" : "Venue / Meeting Link *";
        syncVenueSelectOptions("stuVenueSelect", "stuVenue", e.target.value, isOnline ? ONLINE_VENUES[0] : PHYSICAL_VENUES[0]);
      });
    });

    document.getElementById("stuResMode").addEventListener("change", (e) => {
      syncVenueSelectOptions("stuResVenueSelect", "stuResVenue", e.target.value, e.target.value === "Online" ? ONLINE_VENUES[0] : PHYSICAL_VENUES[0]);
    });

    document.getElementById("stuAgenda").addEventListener("input", (e) => {
      const len = e.target.value.trim().length;
      const c = document.getElementById("stuAgendaCount");
      c.textContent = `${len} / 300`;
      c.classList.toggle("valid", len >= 10 && len <= 300);
    });

    document.getElementById("editAgendaInput").addEventListener("input", (e) => {
      const len = e.target.value.trim().length;
      const c = document.getElementById("editAgendaCount");
      c.textContent = `${len} / 300`;
      c.classList.toggle("valid", len >= 10 && len <= 300);
    });

    // Student Booking Request Submit (Open Slot OR Custom Time)
    document.getElementById("studentBookForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors([["stuDate", "errStuDate"], ["stuStart", "errStuStart"], ["stuEnd", "errStuEnd"], ["stuVenue", "errStuVenue"], ["stuAgenda", "errStuAgenda"]]);
      const conflictEl = document.getElementById("errStuConflict");
      conflictEl.classList.add("hidden");

      const stu = getActiveStudent();
      const date = document.getElementById("stuDate").value;
      const startTime = document.getElementById("stuStart").value;
      const endTime = document.getElementById("stuEnd").value;
      const mode = document.querySelector('input[name="stuMode"]:checked').value;
      const venue = document.getElementById("stuVenue").value.trim();
      const milestone = document.getElementById("stuMilestone").value;
      const prepItems = getCheckedPrepItems("stuPrep");
      const agenda = document.getElementById("stuAgenda").value.trim();
      const reminder = document.getElementById("stuReminderChk").checked;

      let valid = true;
      if (!date || date <= TODAY_STR) { setError("stuDate", "errStuDate", `Choose a future date after ${TODAY_STR}.`); valid = false; }
      if (!startTime) { setError("stuStart", "errStuStart", "Required."); valid = false; }
      if (!endTime || timeToMin(endTime) <= timeToMin(startTime)) {
        setError("stuEnd", "errStuEnd", "End time must be after start time.");
        valid = false;
      }
      if (venue.length < 4) { setError("stuVenue", "errStuVenue", "Enter room or meeting link."); valid = false; }
      if (agenda.length < 10 || agenda.length > 300) {
        setError("stuAgenda", "errStuAgenda", "Agenda must be between 10 and 300 characters.");
        valid = false;
      }

      if (valid) {
        const clash = hasOverlap(date, startTime, endTime);
        if (clash) {
          conflictEl.textContent = `Double-booking conflict [E2] with ${clash.id} (${clash.date}, ${clash.startTime}–${clash.endTime}). Pick another time.`;
          conflictEl.classList.remove("hidden");
          valid = false;
        }
      }
      if (!valid) return;

      const bookedSlotId = selectedSlotId;
      const ok = commitWithErrorCheck(() => {
        const newId = `APT-${state.nextApptNum++}`;
        if (bookedSlotId) {
          state.slots = state.slots.filter((s) => s.id !== bookedSlotId);
        }
        state.appointments.unshift({
          id: newId,
          matric: stu.matric,
          studentName: stu.name,
          stage: stu.stage,
          date,
          startTime,
          endTime,
          mode,
          venue,
          milestone,
          prepItems,
          reminderEnabled: reminder,
          agenda,
          status: "Pending",
          history: [
            bookedSlotId
              ? `${formatNow()} — Student ${stu.name} booked open slot ${bookedSlotId} (Pending confirmation).`
              : `${formatNow()} — Student ${stu.name} requested custom slot (${date} ${startTime}–${endTime}).`,
          ],
        });
        addAudit(
          bookedSlotId
            ? `${newId} booked by ${stu.name} (${stu.matric}) on open slot ${bookedSlotId}.`
            : `${newId} custom consultation requested by ${stu.name} (${date}, ${startTime}–${endTime}).`
        );
      });

      if (ok) {
        selectedSlotId = null;
        document.getElementById("stuAgenda").value = "";
        document.getElementById("stuAgendaCount").textContent = "0 / 300";
        document.getElementById("stuAgendaCount").classList.remove("valid");
        clearSelectedSlot(true);
        switchStudentTab("stuTabMyAppts");
        showToast("Booking request submitted — awaiting Dr. Azlin's confirmation!");
      }
    });

    // Student My Appointments Actions
    document.getElementById("stuAppointmentsList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-stu-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const act = btn.dataset.stuAction;
      const appt = state.appointments.find((a) => a.id === id);
      if (!appt) return;

      if (act === "join") {
        showToast(`Launching online consultation link: ${appt.venue}`);
      } else if (act === "edit-agenda") {
        activeModalId = appt.id;
        document.getElementById("editAgendaMeta").textContent = `${appt.id} · ${appt.date} (${appt.startTime}–${appt.endTime})`;
        const curPrep = Array.isArray(appt.prepItems) ? appt.prepItems : [];
        document.querySelectorAll('input[name="editPrep"]').forEach((c) => {
          c.checked = curPrep.includes(c.value);
        });
        document.getElementById("editAgendaInput").value = appt.agenda;
        document.getElementById("editAgendaCount").textContent = `${appt.agenda.length} / 300`;
        document.getElementById("editAgendaCount").classList.toggle("valid", appt.agenda.length >= 10 && appt.agenda.length <= 300);
        clearErrors([["editAgendaInput", "errEditAgenda"]]);
        openModal("editAgendaModal");
      } else if (act === "stu-reschedule") {
        activeModalId = appt.id;
        document.getElementById("stuReschedMeta").textContent = `${appt.id} · Current: ${appt.date} (${appt.startTime}–${appt.endTime})`;
        document.getElementById("stuResDate").value = appt.date;
        document.getElementById("stuResStart").value = appt.startTime;
        document.getElementById("stuResEnd").value = appt.endTime;
        document.getElementById("stuResMode").value = appt.mode;
        syncVenueSelectOptions("stuResVenueSelect", "stuResVenue", appt.mode, appt.venue);
        document.getElementById("stuResReasonCat").selectedIndex = 0;
        document.getElementById("stuResReason").value = "";
        clearErrors([["stuResDate", "errStuResDate"], ["stuResStart", "errStuResStart"], ["stuResEnd", "errStuResEnd"], ["stuResVenue", "errStuResVenue"], ["stuResReason", "errStuResReason"]]);
        document.getElementById("errStuResConflict").classList.add("hidden");
        openModal("stuRescheduleModal");
      } else if (act === "stu-cancel") {
        cancelInitiator = "student";
        activeModalId = appt.id;
        document.getElementById("cancelTitle").textContent = appt.status === "Pending" ? "Withdraw Booking Request" : "Cancel Consultation";
        document.getElementById("cancelStudentMeta").textContent = `${appt.id} · ${appt.date} (${appt.startTime}–${appt.endTime})`;
        document.getElementById("cancelReasonCat").selectedIndex = 0;
        document.getElementById("cancelReason").value = "";
        clearErrors([["cancelReason", "errCancelReason"]]);
        openModal("cancelModal");
      } else if (act === "details") {
        document.getElementById("detailsBody").innerHTML = `
          <div class="detail-box">
            <strong>${escapeHtml(appt.id)} — With Dr. Azlin Binti Nordin</strong><br/>
            <span>Status:</span> <span class="status-badge st-${escapeHtml(appt.status)}">${escapeHtml(appt.status)}</span>
          </div>
          <div class="detail-box">
            <strong>Schedule &amp; Venue</strong><br/>
            ${escapeHtml(appt.date)} · ${escapeHtml(appt.startTime)}–${escapeHtml(appt.endTime)} (${escapeHtml(appt.mode)})<br/>
            <span>Location / Link:</span> ${escapeHtml(appt.venue)}
          </div>
          <div class="detail-box">
            <strong>Agenda${appt.milestone ? ` (${escapeHtml(appt.milestone)})` : ""}</strong><br/>
            ${escapeHtml(appt.agenda)}
            ${renderPrepTags(appt.prepItems)}
          </div>
          <div class="detail-box">
            <strong>Activity History</strong>
            <ul class="history-list">${appt.history.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
          </div>
        `;
        openModal("detailsModal");
      }
    });

    // Student Edit Agenda Submit
    document.getElementById("editAgendaForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors([["editAgendaInput", "errEditAgenda"]]);
      const agenda = document.getElementById("editAgendaInput").value.trim();
      if (agenda.length < 10 || agenda.length > 300) {
        setError("editAgendaInput", "errEditAgenda", "Agenda must be between 10 and 300 characters.");
        return;
      }
      const appt = state.appointments.find((a) => a.id === activeModalId);
      if (!appt) return;
      const ok = commitWithErrorCheck(() => {
        appt.agenda = agenda;
        appt.prepItems = getCheckedPrepItems("editPrep");
        appt.history.push(`${formatNow()} — Agenda & checklist updated by student.`);
        addAudit(`${appt.id} consultation agenda updated by ${appt.studentName}.`);
      });
      if (ok) {
        closeModal("editAgendaModal");
        showToast(`${appt.id} agenda updated.`);
      }
    });

    // Student Request Reschedule Submit
    document.getElementById("stuRescheduleForm").addEventListener("submit", (e) => {
      e.preventDefault();
      clearErrors([["stuResDate", "errStuResDate"], ["stuResStart", "errStuResStart"], ["stuResEnd", "errStuResEnd"], ["stuResVenue", "errStuResVenue"], ["stuResReason", "errStuResReason"]]);
      const conflictEl = document.getElementById("errStuResConflict");
      conflictEl.classList.add("hidden");

      const date = document.getElementById("stuResDate").value;
      const startTime = document.getElementById("stuResStart").value;
      const endTime = document.getElementById("stuResEnd").value;
      const mode = document.getElementById("stuResMode").value;
      const venue = document.getElementById("stuResVenue").value.trim();
      const reasonCat = document.getElementById("stuResReasonCat").value;
      const reason = document.getElementById("stuResReason").value.trim();

      let valid = true;
      if (!date || date <= TODAY_STR) { setError("stuResDate", "errStuResDate", `Must be after ${TODAY_STR}.`); valid = false; }
      if (!startTime) { setError("stuResStart", "errStuResStart", "Required."); valid = false; }
      if (!endTime || timeToMin(endTime) <= timeToMin(startTime)) { setError("stuResEnd", "errStuResEnd", "End must be after start."); valid = false; }
      if (venue.length < 4) { setError("stuResVenue", "errStuResVenue", "Venue or link required."); valid = false; }
      if (reason.length < 10) { setError("stuResReason", "errStuResReason", "Enter at least 10 characters."); valid = false; }

      if (valid) {
        const clash = hasOverlap(date, startTime, endTime, activeModalId);
        if (clash) {
          conflictEl.textContent = `Time conflict [E2] with ${clash.id} (${clash.startTime}–${clash.endTime}).`;
          conflictEl.classList.remove("hidden");
          valid = false;
        }
      }
      if (!valid) return;

      const appt = state.appointments.find((a) => a.id === activeModalId);
      if (!appt) return;
      const ok = commitWithErrorCheck(() => {
        appt.date = date;
        appt.startTime = startTime;
        appt.endTime = endTime;
        appt.mode = mode;
        appt.venue = venue;
        appt.status = "Pending";
        appt.rescheduleRequested = true;
        appt.studentNote = `Student reschedule request [${reasonCat}]: ${reason}`;
        appt.history.push(`${formatNow()} — Student requested reschedule to ${date} ${startTime}–${endTime}. Reason: [${reasonCat}] ${reason}`);
        addAudit(`${appt.id} reschedule requested by ${appt.studentName} for ${date} (${startTime}–${endTime}).`);
      });
      if (ok) {
        closeModal("stuRescheduleModal");
        showToast(`${appt.id} reschedule request sent to Dr. Azlin.`);
      }
    });

    // Close modals
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });

    // Save Error Retry & Dismiss
    document.getElementById("retrySaveBtn").addEventListener("click", () => {
      document.getElementById("simulateErrorToggle").checked = false;
      if (pendingRetryAction) {
        commitWithErrorCheck(pendingRetryAction);
        showToast("Retry Save succeeded!");
      }
    });
    document.getElementById("dismissErrorBtn").addEventListener("click", () => {
      pendingRetryAction = null;
      document.getElementById("saveErrorBanner").classList.add("hidden");
    });

    // Reset Demo Data
    document.getElementById("resetDemoBtn").addEventListener("click", () => {
      state = cloneInitial();
      saveState();
      selectedSlotId = null;
      document.getElementById("simulateErrorToggle").checked = false;
      document.getElementById("saveErrorBanner").classList.add("hidden");
      closeAllModals();
      document.querySelector('input[name="directMode"][value="Physical"]').checked = true;
      document.getElementById("slotMode").value = "Physical";
      syncVenueSelectOptions("directVenueSelect", "directVenue", "Physical", PHYSICAL_VENUES[0]);
      syncVenueSelectOptions("slotVenueSelect", "slotVenue", "Physical", PHYSICAL_VENUES[0]);
      clearSelectedSlot(true);
      updateSidebarForRole();
      renderAll();
      showToast("UC-02 demo data restored.");
    });
  }

  window.FSMS_UC02 = {
    switchRole,
    getState: () => state,
  };

  populateStudentDropdown();
  syncVenueSelectOptions("directVenueSelect", "directVenue", "Physical", PHYSICAL_VENUES[0]);
  syncVenueSelectOptions("slotVenueSelect", "slotVenue", "Physical", PHYSICAL_VENUES[0]);
  syncVenueSelectOptions("stuVenueSelect", "stuVenue", "Physical", PHYSICAL_VENUES[0]);
  bindEvents();
  updateSidebarForRole();
  renderAll();
})();
