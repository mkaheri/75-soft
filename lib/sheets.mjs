import {
  TOTAL_DAYS,
  DEFAULT_WEEKLY_CHEAT_LIMIT,
  getWeekNumber,
  getWeeklyCheatMeals,
  getEntry,
  isDayComplete,
} from "./store.mjs";

export const SHEET_COLUMNS = [
  "Date",
  "Day",
  "Week",
  "Member ID",
  "Name",
  "Workout",
  "Workout Type",
  "No Alcohol",
  "Pages Read",
  "Book",
  "Water (L)",
  "Mindful Eating",
  "Cheat Meal",
  "Week Cheats",
  "Day Complete",
  "Note",
  "Synced At",
];

export function formatIsoDateForDay(startDateStr, day) {
  const [y, m, d] = String(startDateStr || "2026-12-28").split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 12) - 1, (d || 28) + (day - 1)));
  return dt.toISOString().slice(0, 10);
}

export function buildDailySheetRows(state, day, syncedAt = new Date().toISOString()) {
  const totalDays = state.challenge.totalDays || TOTAL_DAYS;
  const limit = state.challenge.weeklyCheatMealLimit ?? DEFAULT_WEEKLY_CHEAT_LIMIT;
  const dayNum = Math.max(1, Math.min(totalDays, Math.trunc(Number(day) || state.challenge.activeDay || 1)));
  const week = getWeekNumber(dayNum);
  const date = formatIsoDateForDay(state.challenge.startDate, dayNum);

  return state.members.map((member) => {
    const e = getEntry(state.entries, member.id, dayNum);
    const weeklyCheatsUsed = getWeeklyCheatMeals(state.entries, member.id, week);
    const dayComplete = isDayComplete(e, weeklyCheatsUsed, limit);
    return {
      date,
      day: dayNum,
      week,
      memberId: member.id,
      memberName: member.name,
      workout: Boolean(e.workout),
      workoutType: e.workout ? String(e.workoutNote || "") : "",
      noAlcohol: Boolean(e.noAlcohol),
      pagesRead: Math.max(0, Math.trunc(Number(e.pagesRead) || 0)),
      currentBook: String(member.currentBook || ""),
      waterLiters: Math.round((Number(e.waterLiters) || 0) * 10) / 10,
      mindfulEating: Boolean(e.mindfulEating),
      cheatMealUsed: Boolean(e.cheatMealUsed),
      weeklyCheatsUsed,
      dayComplete,
      note: String(e.note || ""),
      syncedAt,
    };
  });
}

function csvCell(value) {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function buildCsvExport(state) {
  const lines = [SHEET_COLUMNS.map(csvCell).join(",")];
  const daySet = new Set();
  for (const key of Object.keys(state.entries || {})) {
    const parts = key.split(":");
    const d = Number(parts[1]);
    if (Number.isFinite(d) && d >= 1 && d <= (state.challenge.totalDays || TOTAL_DAYS)) {
      daySet.add(d);
    }
  }
  if (daySet.size === 0) {
    daySet.add(state.challenge.activeDay || 1);
  }
  const days = Array.from(daySet).sort((a, b) => a - b);
  const syncedAt = new Date().toISOString();

  for (const d of days) {
    const rows = buildDailySheetRows(state, d, syncedAt);
    for (const r of rows) {
      lines.push(
        [
          r.date,
          r.day,
          r.week,
          r.memberId,
          r.memberName,
          r.workout ? "Yes" : "No",
          r.workoutType,
          r.noAlcohol ? "Yes" : "No",
          r.pagesRead,
          r.currentBook,
          r.waterLiters,
          r.mindfulEating ? "Yes" : "No",
          r.cheatMealUsed ? "Yes" : "No",
          r.weeklyCheatsUsed,
          r.dayComplete ? "Yes" : "No",
          r.note,
          r.syncedAt,
        ]
          .map(csvCell)
          .join(",")
      );
    }
  }
  return lines.join("\n") + "\n";
}

export async function pushDayToGoogleSheet(state, day, fetchImpl = fetch) {
  const config = state.sheetsSync || {};
  const webhookUrl = String(config.webhookUrl || "").trim();
  if (!webhookUrl) {
    const err = new Error("Google Sheets Apps Script URL is not configured yet.");
    err.status = 400;
    throw err;
  }
  if (!/^https:\/\/.+/.test(webhookUrl)) {
    const err = new Error("Apps Script Web App URL must start with https://");
    err.status = 400;
    throw err;
  }

  const syncedAt = new Date().toISOString();
  const rows = buildDailySheetRows(state, day, syncedAt);
  const date = rows[0]?.date || formatIsoDateForDay(state.challenge.startDate, day);
  const payload = {
    secret: String(config.secret || ""),
    challengeTitle: state.challenge.title,
    startDate: state.challenge.startDate,
    day: rows[0]?.day || day,
    date,
    rows,
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const text = await res.text().catch(() => "");
    if (!res.ok) {
      const err = new Error(`Google Sheet webhook returned HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ""}`);
      err.status = 502;
      throw err;
    }
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (parsed && parsed.ok === false) {
      const err = new Error(parsed.error || "Apps Script rejected the sync payload.");
      err.status = 502;
      throw err;
    }
    return {
      ok: true,
      rowsSent: rows.length,
      day: payload.day,
      date,
      syncedAt,
      status: res.status,
    };
  } catch (err) {
    if (err.name === "AbortError") {
      const timeoutErr = new Error("Google Sheet sync timed out after 10s.");
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
