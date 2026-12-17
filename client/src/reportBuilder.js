import { AGE_RANGES, GENDERS, LIFE_STAGES, getGuidance } from "./onboardingData";
import { getEffectiveCycle } from "./cycleMath";

const MOODS = ["Happy", "Calm", "Okay", "Low", "Stressed", "Loved"];
const MOOD_EMOJI = { Happy: "😊", Calm: "😌", Okay: "😐", Low: "😔", Stressed: "😣", Loved: "🥰" };

// ---------- small helpers ----------

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

const labelOf = (list, value) => list.find((i) => i.value === value)?.label || "Not answered";

const fmtDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : "Not available";

const fmtShort = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "—";

const parseDMY = (value) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value || "");
  if (!m) return null;
  const date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12);
  return date.getMonth() === Number(m[2]) - 1 ? date : null;
};

const fromKey = (key) => {
  const date = new Date(`${key}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const addDays = (date, amount) => {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
};

const daysBetween = (a, b) =>
  Math.round((new Date(b).setHours(12, 0, 0, 0) - new Date(a).setHours(12, 0, 0, 0)) / 86400000);

function phaseName(cycleDay, cycleLength) {
  if (!cycleDay) return "Not set";
  const ovulationDay = Math.max(10, cycleLength - 14);
  if (cycleDay <= 5) return "Menstrual phase";
  if (cycleDay < ovulationDay - 2) return "Follicular phase";
  if (cycleDay <= ovulationDay + 1) return "Estimated ovulation window";
  return "Luteal phase";
}

const bulletList = (items) =>
  items && items.length
    ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`
    : `<p class="muted">None selected</p>`;

const row = (label, value) =>
  `<tr><th>${esc(label)}</th><td>${value}</td></tr>`;

const stat = (label, value, sub = "") =>
  `<div class="stat"><div class="stat-label">${esc(label)}</div><div class="stat-value">${value}</div>${
    sub ? `<div class="stat-sub">${sub}</div>` : ""
  }</div>`;

const section = (title, body) => `<section><h2>${esc(title)}</h2>${body}</section>`;

// ---------- the report ----------

export function buildReportHtml(data) {
  const account = data.account || {};
  const cycle = data.cycleData || {};
  const profile = data.healthProfile || {};
  const chats = Array.isArray(data.conversations) ? data.conversations : [];

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  // ----- profile -----
  const profileHtml = profile.onboardingCompleted
    ? `<table class="info">
        ${row("Age range", esc(labelOf(AGE_RANGES, profile.ageRange)))}
        ${row("Gender", esc(labelOf(GENDERS, profile.gender)))}
        ${row("Current situation", esc(labelOf(LIFE_STAGES, profile.lifeStage)))}
        ${row("Body concerns", bulletList(profile.concerns))}
        ${profile.concernsOther ? row("In her own words (concerns)", esc(profile.concernsOther)) : ""}
        
      </table>`
    : `<p class="muted">The health questions have not been answered yet.</p>`;

      const medicalItems = Array.isArray(profile.medicalHistory) ? profile.medicalHistory : [];
  const medicalHtml = medicalItems.length
    ? `<table class="info">
        ${row("Conditions reported", bulletList(medicalItems))}
        ${profile.medicalHistoryOther ? row("In her own words", esc(profile.medicalHistoryOther)) : ""}
        ${row("Used by the AI assistant", profile.medicalHistoryShareWithAI === false ? "No" : "Yes")}
      </table>
      <p class="muted">Self-reported by you. This is not a diagnosis and has not been verified by a doctor.</p>`
    : `<p class="muted">No medical history has been added yet.</p>`;

  // ----- cycle -----
  const baseCycle = Number(cycle.cycleLength) || 28;
  const effective = getEffectiveCycle(cycle);
  const isVariable = cycle.cycleType === "variable";
  const days = Number(cycle.variationDays) || 0;
  const direction = cycle.variationDirection === "early" ? "early" : "late";

  const pattern = isVariable
    ? `Variable: usually ${baseCycle} days, but it often comes ${days} day(s) ${direction}`
    : `Fixed: every ${baseCycle} days`;

  const last = parseDMY(cycle.lastPeriod);
  let cycleDay = null;
  let nextPeriod = null;
  let usualNext = null;
  let ovulation = null;

  if (last) {
    cycleDay = Math.max(1, (daysBetween(last, today) % effective) + 1);
    nextPeriod = addDays(last, effective);
    usualNext = addDays(last, baseCycle);
    ovulation = addDays(last, Math.max(9, effective - 14));
  }

  // period records (including the last period if it was not saved in the list)
  const records = (Array.isArray(cycle.periods) ? cycle.periods : [])
    .filter((p) => p && p.start && fromKey(p.start))
    .map((p) => ({ start: p.start, duration: Number(p.duration) || 5 }));

  if (last) {
    const key = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, "0")}-${String(last.getDate()).padStart(2, "0")}`;
    if (!records.some((r) => r.start === key)) {
      records.push({ start: key, duration: Number(cycle.periodDuration) || 5 });
    }
  }
  records.sort((a, b) => a.start.localeCompare(b.start));

  const gaps = records.slice(1).map((r, i) => daysBetween(fromKey(records[i].start), fromKey(r.start)));
  const averageGap = gaps.length ? Math.round(gaps.reduce((s, g) => s + g, 0) / gaps.length) : null;

  const recordRows = records
    .map((r, i) => {
      const start = fromKey(r.start);
      const end = addDays(start, r.duration - 1);
      const gap = i > 0 ? `${gaps[i - 1]} days` : "—";
      return `<tr><td>${fmtShort(start)}</td><td>${fmtShort(end)}</td><td>${r.duration} days</td><td>${gap}</td></tr>`;
    })
    .join("");

  const nextHtml = nextPeriod
    ? isVariable
      ? `${fmtDate(nextPeriod)}`
      : fmtDate(nextPeriod)
    : "Not set";

  const cycleHtml = `
    <div class="stats">
      ${stat("Cycle pattern", esc(isVariable ? "Variable" : "Fixed"), esc(pattern))}
      ${stat("Current cycle day", cycleDay ? `Day ${cycleDay}` : "—", esc(phaseName(cycleDay, effective)))}
      ${stat("Next estimated period", esc(nextHtml), isVariable && usualNext ? `Usual date: ${esc(fmtShort(usualNext))}` : "")}
      ${stat("Estimated ovulation", esc(ovulation ? fmtDate(ovulation) : "Not set"), "An estimate, not for contraception")}
    </div>
    <table class="info">
      ${row("Last period started", esc(last ? fmtDate(last) : "Not entered"))}
      ${row("Period duration", `${Number(cycle.periodDuration) || 5} days`)}
      ${row("Cycle length used for predictions", `${effective} days`)}
      ${averageGap ? row("Average gap between your logged periods", `${averageGap} days`) : ""}
    </table>
    ${
      records.length
        ? `<h3>Period records</h3>
           <table class="grid">
             <thead><tr><th>Started</th><th>Ended</th><th>Duration</th><th>Days since previous</th></tr></thead>
             <tbody>${recordRows}</tbody>
           </table>`
        : `<p class="muted">No period dates have been logged yet.</p>`
    }`;

  // ----- wellness check-ins -----
  const entries = (Array.isArray(cycle.wellnessHistory) ? cycle.wellnessHistory : [])
    .filter((e) => e && e.date)
    .sort((a, b) => b.date.localeCompare(a.date));

  let wellnessHtml;

  if (!entries.length) {
    wellnessHtml = `<p class="muted">No daily check-ins have been recorded yet.</p>`;
  } else {
    const averageEnergy = (entries.reduce((s, e) => s + (Number(e.energy) || 0), 0) / entries.length).toFixed(1);

    const moodCounts = MOODS.map((m) => ({ mood: m, count: entries.filter((e) => e.mood === m).length }));
    const maxMood = Math.max(...moodCounts.map((m) => m.count), 1);
    const topMood = [...moodCounts].sort((a, b) => b.count - a.count)[0];

    const symptomCounts = {};
    entries.forEach((e) =>
      (e.symptoms || []).forEach((s) => {
        if (s !== "None") symptomCounts[s] = (symptomCounts[s] || 0) + 1;
      })
    );
    const topSymptoms = Object.entries(symptomCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);

    const moodBars = moodCounts
      .map(
        (m) => `<div class="bar-row">
          <span class="bar-label">${MOOD_EMOJI[m.mood]} ${m.mood}</span>
          <span class="bar-track"><span class="bar-fill" style="width:${(m.count / maxMood) * 100}%"></span></span>
          <span class="bar-count">${m.count}</span>
        </div>`
      )
      .join("");

    const recent = [...entries].slice(0, 14).reverse();
    const energyChart = recent
      .map(
        (e) => `<div class="col"><div class="col-bar" style="height:${((Number(e.energy) || 0) / 5) * 70}px"></div>
          <div class="col-label">${esc(fmtShort(fromKey(e.date)).replace(/ \d{4}$/, ""))}</div></div>`
      )
      .join("");

    const shown = entries.slice(0, 40);
    const tableRows = shown
      .map(
        (e) => `<tr>
          <td>${esc(fmtShort(fromKey(e.date)))}</td>
          <td>${MOOD_EMOJI[e.mood] || ""} ${esc(e.mood)}</td>
          <td>${Number(e.energy) || "—"}/5</td>
          <td>${esc((e.symptoms || []).length ? e.symptoms.join(", ") : "None")}</td>
        </tr>`
      )
      .join("");

    wellnessHtml = `
      <div class="stats">
        ${stat("Check-ins recorded", entries.length)}
        ${stat("Average energy", `${averageEnergy}/5`)}
        ${stat("Most common mood", `${MOOD_EMOJI[topMood.mood]} ${topMood.mood}`, `${topMood.count} time(s)`)}
        ${stat("Latest check-in", esc(fmtShort(fromKey(entries[0].date))))}
      </div>

      <div class="two-col">
        <div><h3>Mood overview</h3>${moodBars}</div>
        <div><h3>Energy (last ${recent.length} check-ins)</h3><div class="chart">${energyChart}</div></div>
      </div>

      ${
        topSymptoms.length
          ? `<h3>Most frequent symptoms</h3>
             <p>${topSymptoms.map(([name, n]) => `<span class="chip">${esc(name)} · ${n}</span>`).join(" ")}</p>`
          : ""
      }

      <h3>Check-in log</h3>
      <table class="grid">
        <thead><tr><th>Date</th><th>Mood</th><th>Energy</th><th>Symptoms</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
      ${entries.length > shown.length ? `<p class="muted">Showing the latest ${shown.length} of ${entries.length} check-ins.</p>` : ""}`;
  }

  // ----- guidance -----
  const guidance = getGuidance(profile);
  const guidanceHtml = guidance.length
    ? guidance
        .map((g) => `<div class="tip"><strong>${esc(g.concern)}</strong><p>${esc(g.tip)}</p></div>`)
        .join("")
    : `<p class="muted">Guidance appears here based on the concerns you select.</p>`;

  // ----- AI assistant (summary only, no message text) -----
  const totalMessages = chats.reduce((s, c) => s + (Array.isArray(c.messages) ? c.messages.length : 0), 0);
  const chatRows = chats
    .slice(0, 15)
    .map(
      (c) => `<tr><td>${esc(c.title || "Conversation")}</td><td>${esc(fmtShort(c.updatedAt || c.createdAt))}</td><td>${
        Array.isArray(c.messages) ? c.messages.length : 0
      }</td></tr>`
    )
    .join("");

  const chatHtml = chats.length
    ? `<div class="stats">
         ${stat("Conversations", chats.length)}
         ${stat("Messages", totalMessages)}
       </div>
       <table class="grid">
         <thead><tr><th>Topic</th><th>Last active</th><th>Messages</th></tr></thead>
         <tbody>${chatRows}</tbody>
       </table>
       <p class="muted">Only titles and counts are shown here to protect your privacy. Your full chats stay in the app.</p>`
    : `<p class="muted">You have not used the AI assistant yet.</p>`;

  // ----- page -----
  const memberSince = account.createdAt ? fmtDate(account.createdAt) : "—";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Femmely Health Report - ${esc(account.name || "My")}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #3b1d3a; font-size: 12px; line-height: 1.55; margin: 0;
         -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .header { background: #a3295c; color: #fff; padding: 20px 24px; border-radius: 14px; margin-bottom: 18px; }
  .header h1 { margin: 0; font-size: 24px; }
  .header p { margin: 4px 0 0; opacity: .92; }
  .who { display: flex; justify-content: space-between; gap: 12px; margin-top: 10px; font-size: 12px; }
  section { margin-bottom: 20px; }
  h2 { font-size: 16px; color: #a3295c; border-bottom: 2px solid #f3d3de; padding-bottom: 5px; margin: 0 0 10px; }
  h3 { font-size: 13px; margin: 14px 0 6px; }
  .muted { color: #7a6a78; }
  table { width: 100%; border-collapse: collapse; }
  table.info th { text-align: left; width: 34%; vertical-align: top; padding: 6px 8px; background: #fff7f8; border: 1px solid #f3d3de; }
  table.info td { padding: 6px 8px; border: 1px solid #f3d3de; }
  table.grid th { background: #a3295c; color: #fff; text-align: left; padding: 6px 8px; font-size: 11px; }
  table.grid td { padding: 6px 8px; border-bottom: 1px solid #f3d3de; }
  table.grid tr:nth-child(even) td { background: #fff9fa; }
  tr, .stat, .tip { page-break-inside: avoid; }
  ul { margin: 0; padding-left: 18px; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
  .stat { border: 1px solid #f3d3de; background: #fff7f8; border-radius: 10px; padding: 9px 10px; }
  .stat-label { font-size: 10px; color: #7a6a78; text-transform: uppercase; letter-spacing: .4px; }
  .stat-value { font-size: 15px; font-weight: 700; color: #a3295c; margin-top: 2px; }
  .stat-sub { font-size: 10px; color: #7a6a78; margin-top: 2px; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .bar-row { display: flex; align-items: center; gap: 8px; margin: 4px 0; }
  .bar-label { width: 92px; }
  .bar-track { flex: 1; height: 10px; background: #f6e3ea; border-radius: 6px; overflow: hidden; }
  .bar-fill { display: block; height: 100%; background: #a3295c; }
  .bar-count { width: 18px; text-align: right; }
  .chart { display: flex; align-items: flex-end; gap: 4px; height: 96px; border-bottom: 1px solid #d9a0b0; }
  .col { flex: 1; text-align: center; }
  .col-bar { background: #d86a9a; border-radius: 4px 4px 0 0; }
  .col-label { font-size: 7px; color: #7a6a78; margin-top: 3px; white-space: nowrap; overflow: hidden; }
  .chip { display: inline-block; background: #fdeaf1; color: #a3295c; border-radius: 999px; padding: 2px 10px; margin: 2px 0; }
  .tip { border: 1px solid #f3d3de; background: #fff7f8; border-radius: 10px; padding: 8px 12px; margin-bottom: 8px; }
  .tip p { margin: 3px 0 0; }
  .disclaimer { border-top: 2px solid #f3d3de; padding-top: 10px; font-size: 10px; color: #7a6a78; }
</style>
</head>
<body>
  <div class="header">
    <h1>Femmely Health Report</h1>
    <p>A summary of your tracking and wellbeing</p>
    <div class="who">
      <span><strong>${esc(account.name || "")}</strong> · ${esc(account.email || "")}</span>
      <span>Generated on ${esc(fmtDate(new Date()))}</span>
    </div>
  </div>

  ${section("Account", `<table class="info">
      ${row("Name", esc(account.name || "—"))}
      ${row("Email", esc(account.email || "—"))}
      ${row("Preferred language", esc(account.language === "hi" ? "Hindi" : "English"))}
      ${row("Member since", esc(memberSince))}
    </table>`)}

  ${section("Your health profile", profileHtml)}
  ${section("Cycle tracker", cycleHtml)}
  ${section("Daily wellness check-ins", wellnessHtml)}
  ${section("Guidance for you", guidanceHtml)}
  ${section("AI assistant activity", chatHtml)}
  ${section("My medical history", medicalHtml)}

  <div class="disclaimer">
    This report is generated from the information you entered in Femmely. Cycle, ovulation and phase dates are
    estimates, not medical predictions, and must not be used to prevent pregnancy. Femmely is a wellness tracking
    tool, not a medical service. Please talk to a qualified healthcare professional about severe, persistent or
    worrying symptoms.
  </div>
</body>
</html>`;
}

// Opens the print window with the report (choose "Save as PDF" there)
export function printReport(data) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(buildReportHtml(data));
  doc.close();

  const remove = () => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  };

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.onafterprint = remove;
    iframe.contentWindow.print();
    setTimeout(remove, 120000); // safety clean-up
  }, 400);
}