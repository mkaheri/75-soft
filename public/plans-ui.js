/* ============================================================
   Beyond — Shareable Training Plans UI (Shared: Web V1 & iOS V2)
   Never calls schedules "Routines" — always "Training Plans".
   ============================================================ */

export const TRAINING_PLAN_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Flex"];

const CANONICAL_SHARE_ORIGIN = "https://seventy-five-soft.cloud.run";

export function getPlanShareUrl(shareId) {
  const code = String(shareId || "").trim().toUpperCase();
  return `${CANONICAL_SHARE_ORIGIN}/plan/${encodeURIComponent(code)}`;
}

export function buildPresetFromPlanSession(session, planTitle = "") {
  const sTitle = String(session?.title || "Workout").trim();
  const fullTitle = planTitle ? `${sTitle}` : sTitle;
  const exercises = (Array.isArray(session?.exercises) ? session.exercises : []).map((ex) => {
    const count = Math.max(1, Math.min(20, Math.round(Number(ex.sets) || 3)));
    const isRun = ex.kind === "running";
    const sets = [];
    for (let i = 0; i < count; i += 1) {
      if (isRun) {
        sets.push({ dist: Number(ex.a) || 1, timeMin: Number(ex.b) || 10 });
      } else {
        sets.push({ weight: Number(ex.a) || 0, reps: Number(ex.b) || 10 });
      }
    }
    return { id: ex.id, sets };
  });
  return {
    id: `plan_${session?.id || "session"}`,
    title: fullTitle,
    tag: session?.iconSlug || sTitle,
    iconSlug: session?.iconSlug || "strength",
    accent: "#E05A3A",
    exercises,
  };
}

export function buildPlanShareText(plan, shareUrl = getPlanShareUrl(plan?.shareId)) {
  const lines = [`Check out my Beyond Training Plan: ${plan?.title || "Training Plan"}`];
  if (plan?.subtitle) lines.push(plan.subtitle);
  lines.push("");
  for (const s of Array.isArray(plan?.sessions) ? plan.sessions : []) {
    const exCount = Array.isArray(s.exercises) ? s.exercises.length : 0;
    const exLabel = exCount === 1 ? "1 exercise" : `${exCount} exercises`;
    lines.push(`${s.dayOfWeek || "Flex"} · ${s.title || "Workout"} (${exLabel})`);
  }
  lines.push("");
  lines.push(`Open & save it in Beyond:\n${shareUrl}`);
  return lines.join("\n");
}

function renderPlanCardHtml(plan, { isOwner, escapeHtml, renderWorkoutIcon }) {
  const sessions = Array.isArray(plan.sessions) ? plan.sessions : [];
  const chipsHtml = sessions
    .map((s, idx) => {
      const exCount = Array.isArray(s.exercises) ? s.exercises.length : 0;
      return `
        <button
          type="button"
          class="plan-session-chip"
          data-plan-start-id="${escapeHtml(plan.id)}"
          data-plan-session-idx="${idx}"
          aria-label="Start ${escapeHtml(s.title)} from ${escapeHtml(plan.title)}"
        >
          <div class="plan-session-chip-top">
            <span class="plan-session-day">${escapeHtml(s.dayOfWeek || "Flex")}</span>
            ${renderWorkoutIcon(s.iconSlug || s.title || "strength", "xs")}
          </div>
          <span class="plan-session-title">${escapeHtml(s.title || "Workout")}</span>
          <span class="plan-session-count">${exCount} ${exCount === 1 ? "exercise" : "exercises"} · Start →</span>
        </button>
      `;
    })
    .join("");

  const authorBadge = isOwner
    ? plan.sharedWithCrew
      ? `<span class="source-badge is-app">Crew</span>`
      : `<span class="source-badge">Private</span>`
    : `<span class="source-badge is-app">By ${escapeHtml(plan.authorName || "Crew")}</span>`;

  return `
    <article class="glass-card plan-card" data-plan-card="${escapeHtml(plan.id)}">
      <div class="plan-card-head">
        <div style="min-width:0;flex:1;">
          <h4 class="plan-card-title">${escapeHtml(plan.title)}</h4>
          ${plan.subtitle ? `<p class="plan-card-sub">${escapeHtml(plan.subtitle)}</p>` : ""}
        </div>
        <div class="plan-meta-badges">${authorBadge}</div>
      </div>
      <div class="plan-days-row">${chipsHtml}</div>
      <div class="plan-card-actions">
        <button type="button" class="ctrl-btn" data-plan-share-id="${escapeHtml(plan.id)}">Share</button>
        ${
          isOwner
            ? `<button type="button" class="ctrl-btn" data-plan-edit-id="${escapeHtml(plan.id)}">Edit</button>`
            : `<button type="button" class="ctrl-btn" data-plan-save-copy-share="${escapeHtml(plan.shareId)}">Save Copy</button>`
        }
      </div>
    </article>
  `;
}

export function renderTrainingPlansSectionHtml({
  myPlans = [],
  crewPlans = [],
  activeTab = "mine",
  currentAuthorId = "",
  escapeHtml,
  renderWorkoutIcon,
}) {
  const safeTab = activeTab === "crew" ? "crew" : "mine";
  const list = safeTab === "crew" ? crewPlans : myPlans;
  const bodyHtml = list.length
    ? `<div class="feed-stack">${list
        .map((plan) =>
          renderPlanCardHtml(plan, {
            isOwner: plan.authorId === currentAuthorId,
            escapeHtml,
            renderWorkoutIcon,
          })
        )
        .join("")}</div>`
    : `
      <div class="glass-card plan-empty-card">
        <p>${
          safeTab === "crew"
            ? "No crew Training Plans shared yet. Toggle \"Share with Crew\" on any plan to inspire your friends."
            : "Build a weekly workout schedule you can launch in one tap and share with your crew or via iMessage."
        }</p>
        ${
          safeTab === "mine"
            ? `<button type="button" class="soft-btn" data-plan-new-btn style="height:38px;padding:0 16px;font-size:13px;">+ Create Training Plan</button>`
            : ""
        }
      </div>
    `;

  return `
    <div id="trainingPlansSection">
      <div class="plan-section-head">
        <h3>Training Plans</h3>
        <button type="button" class="btn-chip is-active" data-plan-new-btn style="height:30px;padding:0 12px;font-size:12px;">+ New Plan</button>
      </div>
      <div class="ios-seg" style="margin-bottom:8px;">
        <button type="button" class="${safeTab === "mine" ? "is-active" : ""}" data-plan-tab="mine">My Plans (${myPlans.length})</button>
        <button type="button" class="${safeTab === "crew" ? "is-active" : ""}" data-plan-tab="crew">Crew Plans (${crewPlans.length})</button>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function makeDraftSession(dayOfWeek = "Mon", title = "Push Day", iconSlug = "strength") {
  return {
    id: `ps_${Math.random().toString(36).slice(2, 9)}`,
    dayOfWeek,
    title,
    iconSlug,
    exercises: [],
  };
}

export function openPlanBuilderSheet({ existingPlan = null, ctx, onSave, onDelete }) {
  const {
    escapeHtml,
    openSheet,
    closeSheet,
    showToast,
    renderWorkoutIcon,
    getWorkoutIconSlug,
    PRESET_WORKOUTS,
    EXERCISE_DATABASE,
    EXERCISE_GROUPS,
    findDbExercise,
  } = ctx;

  const isEdit = Boolean(existingPlan?.id);
  const draft = existingPlan
    ? {
        id: existingPlan.id,
        title: existingPlan.title || "",
        subtitle: existingPlan.subtitle || "",
        sharedWithCrew: Boolean(existingPlan.sharedWithCrew),
        sessions: (existingPlan.sessions || []).map((s) => ({
          id: s.id || `ps_${Math.random().toString(36).slice(2, 8)}`,
          dayOfWeek: s.dayOfWeek || "Flex",
          title: s.title || "Workout",
          iconSlug: s.iconSlug || "strength",
          exercises: (s.exercises || []).map((ex) => ({ ...ex })),
        })),
      }
    : {
        id: null,
        title: "",
        subtitle: "",
        sharedWithCrew: true,
        sessions: [makeDraftSession("Mon", "Day 1 · Push", "strength")],
      };

  let pickerState = null; // { sessionIdx, group, query, selected: Set<string> }

  function render() {
    if (pickerState) {
      renderExerciseSubPicker();
      return;
    }

    const sessionsHtml = draft.sessions
      .map((s, sIdx) => {
        const presetOptions = (PRESET_WORKOUTS || [])
          .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.title)}</option>`)
          .join("");
        const exRows = (s.exercises || [])
          .map((ex, exIdx) => {
            const isRun = ex.kind === "running";
            return `
              <div class="plan-builder-ex-row">
                <div class="plan-builder-ex-meta">
                  <div class="plan-builder-ex-name">${escapeHtml(ex.name)}</div>
                  <div style="font-size:10.5px;color:var(--ink-2);">${escapeHtml(ex.group || "")}</div>
                </div>
                <div class="plan-builder-ex-inputs">
                  <input type="number" min="1" max="20" class="plan-mini-input" value="${Number(ex.sets) || 3}" data-pb-ex-s="${sIdx}" data-pb-ex-i="${exIdx}" data-pb-ex-f="sets" aria-label="Sets" title="Sets" />
                  <span style="font-size:10px;color:var(--ink-3);">×</span>
                  <input type="number" step="${isRun ? "0.25" : "2.5"}" class="plan-mini-input" value="${escapeHtml(ex.a)}" placeholder="${isRun ? "mi" : "lb"}" data-pb-ex-s="${sIdx}" data-pb-ex-i="${exIdx}" data-pb-ex-f="a" aria-label="${isRun ? "Miles" : "Pounds"}" />
                  <input type="number" step="${isRun ? "0.5" : "1"}" class="plan-mini-input" value="${escapeHtml(ex.b)}" placeholder="${isRun ? "min" : "rep"}" data-pb-ex-s="${sIdx}" data-pb-ex-i="${exIdx}" data-pb-ex-f="b" aria-label="${isRun ? "Minutes" : "Reps"}" />
                  <button type="button" class="ctrl-btn" data-pb-rm-ex-s="${sIdx}" data-pb-rm-ex-i="${exIdx}" aria-label="Remove exercise" style="height:28px;padding:0 7px;color:var(--accent-danger);">×</button>
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="plan-builder-session" data-pb-session="${sIdx}">
            <div style="display:flex;align-items:center;gap:6px;">
              <select class="field-input" data-pb-s-day="${sIdx}" aria-label="Day of week" style="width:84px;height:36px;padding:0 6px;font-size:12.5px;flex-shrink:0;">
                ${TRAINING_PLAN_DAYS.map(
                  (d) => `<option value="${d}" ${s.dayOfWeek === d ? "selected" : ""}>${d}</option>`
                ).join("")}
              </select>
              <input type="text" class="field-input" maxlength="60" value="${escapeHtml(s.title)}" placeholder="Workout title" data-pb-s-title="${sIdx}" aria-label="Session title" style="height:36px;font-size:13px;font-weight:700;flex:1;min-width:0;" />
              ${
                draft.sessions.length > 1
                  ? `<button type="button" class="ctrl-btn" data-pb-rm-session="${sIdx}" aria-label="Remove day" style="height:36px;padding:0 9px;color:var(--accent-danger);">×</button>`
                  : ""
              }
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <select class="field-input" data-pb-fill-preset="${sIdx}" aria-label="Fill from Starter Preset" style="height:34px;font-size:12px;flex:1;min-width:140px;padding:0 8px;">
                <option value="">Fill from Starter Preset…</option>
                ${presetOptions}
              </select>
              <button type="button" class="btn-chip is-active" data-pb-add-ex="${sIdx}" style="height:34px;padding:0 12px;font-size:12px;">+ Exercise</button>
            </div>
            ${exRows ? `<div style="display:flex;flex-direction:column;gap:5px;">${exRows}</div>` : `<div style="font-size:11.5px;color:var(--ink-3);padding:2px 2px;">No exercises yet — tap "+ Exercise" or pick a preset above.</div>`}
          </div>
        `;
      })
      .join("");

    const html = `
      <div class="feed-stack">
        <div class="field-group">
          <label class="field-label" for="pbTitleInput">Plan Name</label>
          <input id="pbTitleInput" class="field-input" type="text" maxlength="60" placeholder="e.g. 4-Day Push / Pull / Legs" value="${escapeHtml(draft.title)}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="pbSubInput">Notes (optional)</label>
          <input id="pbSubInput" class="field-input" type="text" maxlength="140" placeholder="45m+ sessions, progressive overload" value="${escapeHtml(draft.subtitle)}" />
        </div>
        <label class="glass-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 13px;cursor:pointer;">
          <span>
            <span style="display:block;font-size:13.5px;font-weight:700;color:var(--ink-1);">Share with Crew</span>
            <span style="display:block;font-size:11.5px;color:var(--ink-2);">Visible in your crew's "Crew Plans" tab</span>
          </span>
          <input id="pbShareCrewToggle" type="checkbox" ${draft.sharedWithCrew ? "checked" : ""} style="width:20px;height:20px;accent-color:var(--brand);" />
        </label>

        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:2px;">
          <span class="field-label" style="margin:0;">Weekly Schedule (${draft.sessions.length})</span>
          ${
            draft.sessions.length < 14
              ? `<button type="button" class="ctrl-btn" id="pbAddSessionBtn" style="height:32px;padding:0 11px;font-size:12px;">+ Add Day</button>`
              : ""
          }
        </div>
        <div style="display:flex;flex-direction:column;gap:9px;">
          ${sessionsHtml}
        </div>

        <button type="button" class="primary-btn is-full" id="pbSaveBtn" style="height:48px;">${isEdit ? "Save Training Plan" : "Create Training Plan"}</button>
        ${
          isEdit && onDelete
            ? `<button type="button" class="danger-btn is-full" id="pbDeleteBtn" style="height:44px;">Delete Training Plan</button>`
            : ""
        }
      </div>
    `;

    openSheet(
      isEdit ? "Edit Training Plan" : "New Training Plan",
      "Build a shareable workout schedule",
      html
    );

    const body = document.getElementById("sheetBody");
    body.querySelector("#pbTitleInput")?.addEventListener("input", (e) => {
      draft.title = e.target.value;
    });
    body.querySelector("#pbSubInput")?.addEventListener("input", (e) => {
      draft.subtitle = e.target.value;
    });
    body.querySelector("#pbShareCrewToggle")?.addEventListener("change", (e) => {
      draft.sharedWithCrew = Boolean(e.target.checked);
    });
    body.querySelector("#pbAddSessionBtn")?.addEventListener("click", () => {
      const nextDay = TRAINING_PLAN_DAYS[draft.sessions.length % 7] || "Flex";
      draft.sessions.push(makeDraftSession(nextDay, `Day ${draft.sessions.length + 1}`, "strength"));
      render();
    });
    body.querySelectorAll("[data-pb-s-day]").forEach((sel) => {
      sel.addEventListener("change", () => {
        draft.sessions[Number(sel.dataset.pbSDay)].dayOfWeek = sel.value;
      });
    });
    body.querySelectorAll("[data-pb-s-title]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.pbSTitle);
        draft.sessions[idx].title = inp.value;
        draft.sessions[idx].iconSlug = getWorkoutIconSlug(inp.value || "strength");
      });
    });
    body.querySelectorAll("[data-pb-rm-session]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.sessions.splice(Number(btn.dataset.pbRmSession), 1);
        render();
      });
    });
    body.querySelectorAll("[data-pb-fill-preset]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const pid = sel.value;
        if (!pid) return;
        const preset = (PRESET_WORKOUTS || []).find((p) => p.id === pid);
        const s = draft.sessions[Number(sel.dataset.pbFillPreset)];
        if (preset && s) {
          s.title = preset.title;
          s.iconSlug = preset.iconSlug || getWorkoutIconSlug(preset.tag || "strength");
          s.exercises = preset.exercises.map((item) => {
            const db = findDbExercise(item.id);
            const firstSet = item.sets?.[0] || {};
            const isRun = db.kind === "running";
            return {
              id: db.id,
              name: db.name,
              group: db.group,
              kind: db.kind,
              sets: item.sets?.length || 3,
              a: isRun ? String(firstSet.dist ?? db.defaultA ?? 1) : String(firstSet.weight ?? db.defaultA ?? 0),
              b: isRun ? String(firstSet.timeMin ?? db.defaultB ?? 10) : String(firstSet.reps ?? db.defaultB ?? 10),
            };
          });
          render();
        }
      });
    });
    body.querySelectorAll("[data-pb-add-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pickerState = {
          sessionIdx: Number(btn.dataset.pbAddEx),
          group: "All",
          query: "",
          selected: new Set(),
        };
        render();
      });
    });
    body.querySelectorAll("[data-pb-ex-s]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const ex = draft.sessions[Number(inp.dataset.pbExS)]?.exercises?.[Number(inp.dataset.pbExI)];
        if (!ex) return;
        const f = inp.dataset.pbExF;
        if (f === "sets") ex.sets = Math.max(1, Math.min(20, Math.round(Number(inp.value) || 3)));
        else ex[f] = String(inp.value || "").trim().slice(0, 16);
      });
    });
    body.querySelectorAll("[data-pb-rm-ex-s]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = draft.sessions[Number(btn.dataset.pbRmExS)];
        if (!s) return;
        s.exercises.splice(Number(btn.dataset.pbRmExI), 1);
        render();
      });
    });
    body.querySelector("#pbSaveBtn")?.addEventListener("click", async (e) => {
      const title = draft.title.trim();
      if (!title) {
        showToast("Enter a name for your Training Plan");
        body.querySelector("#pbTitleInput")?.focus();
        return;
      }
      if (draft.sessions.length === 0) {
        showToast("Add at least one workout day");
        return;
      }
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await onSave({
          title,
          subtitle: draft.subtitle.trim(),
          sharedWithCrew: draft.sharedWithCrew,
          sessions: draft.sessions,
        });
        closeSheet();
      } catch (err) {
        btn.disabled = false;
        showToast(err.message || "Could not save Training Plan");
      }
    });
    body.querySelector("#pbDeleteBtn")?.addEventListener("click", async (e) => {
      if (!window.confirm(`Delete "${draft.title || "this Training Plan"}"?`)) return;
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await onDelete(draft.id);
        closeSheet();
      } catch (err) {
        btn.disabled = false;
        showToast(err.message || "Could not delete Training Plan");
      }
    });
  }

  function renderExerciseSubPicker() {
    const prevCatRow = document.querySelector("#sheetBody .cat-pills-row");
    const prevCatScrollLeft = prevCatRow ? prevCatRow.scrollLeft : 0;
    const q = pickerState.query.trim().toLowerCase();
    const filtered = (EXERCISE_DATABASE || []).filter((ex) => {
      if (pickerState.group !== "All" && ex.group !== pickerState.group) return false;
      if (q && !`${ex.name} ${ex.group} ${ex.equipment}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const count = pickerState.selected.size;
    const targetSession = draft.sessions[pickerState.sessionIdx];

    const html = `
      <div class="picker-shell">
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          <button type="button" class="ctrl-btn" id="pbPickerBackBtn" style="height:36px;padding:0 12px;flex-shrink:0;">← Back</button>
          <input type="search" class="field-input" id="pbPickerSearch" placeholder="Search exercises..." value="${escapeHtml(pickerState.query)}" style="height:36px;flex:1;min-width:0;" />
        </div>
        <div class="cat-pills-row" style="flex-shrink:0;padding-bottom:2px;">
          ${(EXERCISE_GROUPS || ["All"]).map(
            (g) => `<button type="button" class="btn-chip ${g === pickerState.group ? "is-active" : ""}" data-pb-pg="${escapeHtml(g)}">${escapeHtml(g)}</button>`
          ).join("")}
        </div>
        <div class="picker-list">
          ${filtered
            .map((ex) => {
              const sel = pickerState.selected.has(ex.id);
              return `
                <button type="button" class="picker-item ${sel ? "is-selected" : ""}" data-pb-pick-ex="${escapeHtml(ex.id)}">
                  <div class="picker-item-left">
                    ${renderWorkoutIcon(ex.iconSlug || ex.group || ex.name, "sm")}
                    <div style="min-width:0;">
                      <div class="picker-item-name">${escapeHtml(ex.name)}</div>
                      <div class="picker-item-sub">${escapeHtml(ex.group)} · ${escapeHtml(ex.equipment)}</div>
                    </div>
                  </div>
                  <span class="picker-check">${sel ? "✓" : ""}</span>
                </button>
              `;
            })
            .join("")}
        </div>
        <div class="picker-footer">
          <button type="button" class="primary-btn is-full" id="pbPickerDoneBtn" ${count === 0 ? "disabled" : ""} style="height:48px;">
            ${count === 0 ? "Select Exercises" : `Add ${count} to ${escapeHtml(targetSession?.title || "Day")}`}
          </button>
        </div>
      </div>
    `;

    openSheet("Add Exercises to Day", `${targetSession?.dayOfWeek || "Flex"} · ${targetSession?.title || "Workout"}`, html, {
      isPicker: true,
      preserveScroll: false,
    });

    const body = document.getElementById("sheetBody");
    const nextCatRow = body.querySelector(".cat-pills-row");
    if (nextCatRow && prevCatScrollLeft > 0) nextCatRow.scrollLeft = prevCatScrollLeft;

    body.querySelector("#pbPickerBackBtn")?.addEventListener("click", () => {
      pickerState = null;
      render();
    });
    const searchEl = body.querySelector("#pbPickerSearch");
    searchEl?.addEventListener("input", () => {
      pickerState.query = searchEl.value;
      const pos = searchEl.selectionStart || searchEl.value.length;
      renderExerciseSubPicker();
      const next = document.getElementById("pbPickerSearch");
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
    body.querySelectorAll("[data-pb-pg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pickerState.group = btn.dataset.pbPg;
        renderExerciseSubPicker();
      });
    });
    body.querySelectorAll("[data-pb-pick-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.pbPickEx;
        if (pickerState.selected.has(id)) pickerState.selected.delete(id);
        else pickerState.selected.add(id);
        btn.classList.toggle("is-selected", pickerState.selected.has(id));
        const chk = btn.querySelector(".picker-check");
        if (chk) chk.textContent = pickerState.selected.has(id) ? "✓" : "";
        const c = pickerState.selected.size;
        const doneBtn = body.querySelector("#pbPickerDoneBtn");
        if (doneBtn) {
          doneBtn.disabled = c === 0;
          doneBtn.textContent = c === 0 ? "Select Exercises" : `Add ${c} to ${targetSession?.title || "Day"}`;
        }
      });
    });
    body.querySelector("#pbPickerDoneBtn")?.addEventListener("click", () => {
      if (targetSession) {
        for (const id of pickerState.selected) {
          const db = findDbExercise(id);
          targetSession.exercises.push({
            id: db.id,
            name: db.name,
            group: db.group,
            kind: db.kind,
            sets: 3,
            a: String(db.defaultA ?? (db.kind === "running" ? 1 : 0)),
            b: String(db.defaultB ?? (db.kind === "running" ? 10 : 10)),
          });
        }
      }
      pickerState = null;
      render();
    });
  }

  render();
}

export function openSharePlanSheet({ plan, ctx, isOwner = false, onToggleCrewShare = null }) {
  const { escapeHtml, openSheet, showToast, triggerHaptic } = ctx;
  const shareUrl = getPlanShareUrl(plan.shareId);
  const shareText = buildPlanShareText(plan, shareUrl);
  const smsHref = `sms:&body=${encodeURIComponent(shareText)}`;

  const html = `
    <div class="feed-stack">
      ${
        isOwner && onToggleCrewShare
          ? `
        <label class="glass-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 13px;cursor:pointer;">
          <span>
            <span style="display:block;font-size:13.5px;font-weight:700;color:var(--ink-1);">Share with Crew</span>
            <span style="display:block;font-size:11.5px;color:var(--ink-2);">Show this plan in everyone's Crew Plans tab</span>
          </span>
          <input id="sharePlanCrewToggle" type="checkbox" ${plan.sharedWithCrew ? "checked" : ""} style="width:20px;height:20px;accent-color:var(--brand);" />
        </label>
      `
          : ""
      }
      <div>
        <div class="field-label" style="margin-bottom:6px;">Schedule Preview</div>
        <div class="plan-share-preview">${escapeHtml(shareText)}</div>
      </div>
      <div class="plan-share-actions">
        <a href="${escapeHtml(smsHref)}" class="btn-imessage" id="sharePlanImessageLink">
          <span>Send via iMessage</span>
        </a>
        <button type="button" class="primary-btn is-full" id="sharePlanNativeBtn" style="height:46px;">Share…</button>
        <button type="button" class="soft-btn is-full" id="sharePlanCopyBtn" style="height:44px;">Copy Link</button>
      </div>
      <div style="font-size:11px;color:var(--ink-3);text-align:center;word-break:break-all;">${escapeHtml(shareUrl)}</div>
    </div>
  `;

  openSheet("Share Training Plan", plan.title || "Send to friends or crew", html);
  const body = document.getElementById("sheetBody");

  body.querySelector("#sharePlanCrewToggle")?.addEventListener("change", async (e) => {
    const next = Boolean(e.target.checked);
    try {
      await onToggleCrewShare(plan.id, next);
      plan.sharedWithCrew = next;
      showToast(next ? "Shared with crew" : "Hidden from crew");
    } catch (err) {
      e.target.checked = !next;
      showToast(err.message || "Could not update sharing");
    }
  });

  body.querySelector("#sharePlanCopyBtn")?.addEventListener("click", async (e) => {
    await navigator.clipboard?.writeText?.(shareUrl).catch(() => {});
    e.currentTarget.textContent = "Copied ✓";
    e.currentTarget.style.color = "var(--accent-emerald-ink)";
    triggerHaptic?.("light");
    showToast("Plan link copied!");
  });

  body.querySelector("#sharePlanNativeBtn")?.addEventListener("click", async () => {
    const payload = {
      title: `Beyond Training Plan: ${plan.title}`,
      text: shareText,
      url: shareUrl,
    };
    const capShare = window.Capacitor?.Plugins?.Share;
    try {
      if (capShare?.share) await capShare.share(payload);
      else if (navigator.share) await navigator.share(payload);
      else {
        await navigator.clipboard?.writeText?.(shareText);
        showToast("Training Plan copied!");
      }
    } catch {
      // User dismissed share sheet
    }
  });
}

export async function openSharedPlanImportSheet({ shareId, ctx, onImport, onStartSession }) {
  const { escapeHtml, openSheet, closeSheet, showToast, renderWorkoutIcon, apiUrl } = ctx;
  const code = String(shareId || "").trim().toUpperCase();
  if (!code) return;

  openSheet("Shared Training Plan", `Code: ${code}`, `<div class="plan-empty-card"><p>Loading Training Plan…</p></div>`);

  let plan = null;
  try {
    const res = await fetch(apiUrl(`/api/shared-plans/${encodeURIComponent(code)}`));
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.plan) throw new Error(data?.error || "Training Plan not found");
    plan = data.plan;
  } catch (err) {
    openSheet(
      "Shared Training Plan",
      `Code: ${code}`,
      `<div class="glass-card plan-empty-card"><p>${escapeHtml(err.message || "Could not load this Training Plan.")}</p></div>`
    );
    return;
  }

  const sessionsHtml = (plan.sessions || [])
    .map(
      (s) => `
      <div class="glass-card" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div style="display:flex;align-items:center;gap:9px;min-width:0;">
          ${renderWorkoutIcon(s.iconSlug || s.title || "strength", "sm")}
          <div style="min-width:0;">
            <div style="font-size:13.5px;font-weight:700;color:var(--ink-1);">${escapeHtml(s.dayOfWeek || "Flex")} · ${escapeHtml(s.title || "Workout")}</div>
            <div style="font-size:11.5px;color:var(--ink-2);">${(s.exercises || []).length} ${(s.exercises || []).length === 1 ? "exercise" : "exercises"}</div>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  const html = `
    <div class="feed-stack">
      <div>
        <div style="font-family:var(--font-serif);font-size:22px;font-weight:700;color:var(--ink-1);letter-spacing:-0.02em;">${escapeHtml(plan.title)}</div>
        <div style="font-size:12.5px;color:var(--ink-2);margin-top:2px;">By ${escapeHtml(plan.authorName || "Beyond Athlete")}${plan.subtitle ? ` · ${escapeHtml(plan.subtitle)}` : ""}</div>
      </div>
      <div class="feed-stack">${sessionsHtml}</div>
      <button type="button" class="primary-btn is-full" id="importSharedPlanBtn" style="height:48px;">Import to My Plans</button>
      ${
        plan.sessions?.length
          ? `<button type="button" class="soft-btn is-full" id="startImportedFirstBtn" style="height:44px;">Start First Workout</button>`
          : ""
      }
    </div>
  `;

  openSheet("Shared Training Plan", "Save this schedule to your Workouts tab", html);
  const body = document.getElementById("sheetBody");

  body.querySelector("#importSharedPlanBtn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      await onImport(code, plan);
      closeSheet();
      showToast("Saved to My Plans!");
    } catch (err) {
      btn.disabled = false;
      showToast(err.message || "Could not import Training Plan");
    }
  });
  body.querySelector("#startImportedFirstBtn")?.addEventListener("click", () => {
    if (plan.sessions?.[0] && onStartSession) {
      closeSheet();
      onStartSession(plan.sessions[0], plan.title);
    }
  });
}
