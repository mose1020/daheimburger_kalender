(function () {
  const storageKey = "daheimburger-events-v1";
  const elements = {
    startDate: document.getElementById("startDate"),
    printFrom: document.getElementById("printFrom"),
    printTo: document.getElementById("printTo"),
    printTitle: document.getElementById("printTitle"),
    icsFile: document.getElementById("icsFile"),
    icsUrl: document.getElementById("icsUrl"),
    loadUrl: document.getElementById("loadUrl"),
    addRow: document.getElementById("addRow"),
    loadSample: document.getElementById("loadSample"),
    clearRows: document.getElementById("clearRows"),
    eventRows: document.getElementById("eventRows"),
    statusText: document.getElementById("statusText"),
    printMode: document.getElementById("printMode"),
    refreshPreview: document.getElementById("refreshPreview"),
    printButton: document.getElementById("printButton"),
    preview: document.getElementById("preview")
  };

  let events = loadEvents();

  const sampleEvents = [
    { date: "2026-09-13", time: "9:00", title: "Frühstück & Cafe" },
    { date: "2026-09-17", time: "16:00", title: "Literaturcafe" },
    { date: "2026-09-19", time: "14:00", title: "Nadelgeplapper" },
    { date: "2026-09-20", time: "14:00", title: "Cafe" },
    { date: "2026-09-24", time: "18:00", title: "Liederabend" },
    { date: "2026-10-01", time: "19:00", title: "Raum für Risse" },
    { date: "2026-10-03", time: "14:00", title: "Cafe & Kreativangebot" },
    { date: "2026-10-04", time: "14:00", title: "Cafe" },
    { date: "2026-10-08", time: "18:30", title: "Spieleabend" },
    { date: "2026-10-11", time: "9:00", title: "Frühstück & Cafe" },
    { date: "2026-10-15", time: "16:00", title: "Literaturcafe" },
    { date: "2026-10-17", time: "14:00", title: "Nadelgeplapper" },
    { date: "2026-10-18", time: "14:00", title: "Cafe" },
    { date: "2026-10-22", time: "18:00", title: "Liederabend" },
    { date: "2026-10-25", time: "9:00", title: "Frühstück & Cafe" }
  ];

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function addMonths(dateIso, count) {
    const date = new Date(`${dateIso}T12:00:00`);
    date.setMonth(date.getMonth() + count);
    return date.toISOString().slice(0, 10);
  }

  function loadEvents() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || [];
    } catch (error) {
      return [];
    }
  }

  function saveEvents() {
    localStorage.setItem(storageKey, JSON.stringify(events));
  }

  function formatDate(dateIso) {
    if (!dateIso) return "";
    const [year, month, day] = dateIso.split("-");
    return `${day}.${month}.${year}`;
  }

  function monthName(dateIso) {
    const date = new Date(`${dateIso}T12:00:00`);
    return date.toLocaleDateString("de-DE", { month: "long" });
  }

  function suggestedTitle() {
    const from = elements.printFrom.value;
    const to = elements.printTo.value;
    if (!from || !to) return "";
    const fromMonth = monthName(from);
    const toMonth = monthName(to);
    if (fromMonth === toMonth) return fromMonth;
    return `${fromMonth} / ${toMonth}`;
  }

  function normalizeTime(value) {
    if (!value) return "";
    return value.replace(/^0(\d:)/, "$1");
  }

  function sortEvents() {
    events.sort((a, b) => {
      const left = `${a.date || ""} ${a.time || ""}`;
      const right = `${b.date || ""} ${b.time || ""}`;
      return left.localeCompare(right);
    });
  }

  function filteredEvents() {
    const start = elements.startDate.value;
    return events.filter((event) => !start || event.date >= start);
  }

  function previewEvents() {
    const from = elements.printFrom.value;
    const to = elements.printTo.value;
    return filteredEvents().filter((event) => {
      if (from && event.date < from) return false;
      if (to && event.date > to) return false;
      return true;
    });
  }

  function renderEditor() {
    sortEvents();
    const list = filteredEvents();
    elements.eventRows.innerHTML = "";
    list.forEach((event) => {
      const sourceIndex = events.indexOf(event);
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><input type="date" value="${escapeHtml(event.date)}" data-field="date" data-index="${sourceIndex}"></td>
        <td><input type="text" value="${escapeHtml(event.time)}" data-field="time" data-index="${sourceIndex}" placeholder="14:00"></td>
        <td><input type="text" value="${escapeHtml(event.title)}" data-field="title" data-index="${sourceIndex}" placeholder="Veranstaltung"></td>
        <td><button class="delete-row" type="button" data-delete="${sourceIndex}" aria-label="Termin löschen">x</button></td>
      `;
      elements.eventRows.appendChild(row);
    });
    elements.statusText.textContent = `${list.length} Termine`;
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function eventTableRows(list) {
    if (!list.length) {
      return `<tr><td colspan="2">Keine Termine im gewählten Zeitraum</td></tr>`;
    }
    return list.map((event) => `
      <tr>
        <td>${formatDate(event.date)}</td>
        <td>${escapeHtml(normalizeTime(event.time))} ${escapeHtml(event.title)}</td>
      </tr>
    `).join("");
  }

  function printCopy(list, title) {
    return `
      <article class="print-copy">
        <header class="print-head">
          <img class="print-logo" src="/static/img/daheimburger-logo.png" alt="Daheimburger Dorfcafé">
          <div class="print-subtitle">Unsere Öffnungszeiten</div>
          <div class="print-title">${escapeHtml(title)}</div>
        </header>
        <table class="print-table">
          <thead>
            <tr>
              <th>Datum</th>
              <th>Veranstaltung</th>
            </tr>
          </thead>
          <tbody>${eventTableRows(list)}</tbody>
        </table>
        <footer class="print-foot">Telefon: 07808 9438037</footer>
      </article>
    `;
  }

  function renderPreview() {
    const mode = elements.printMode.value;
    const title = elements.printTitle.value.trim() || suggestedTitle() || "der nächsten Tage";
    const list = previewEvents();
    const copies = mode === "triple" ? 3 : 1;
    elements.preview.className = `preview ${mode}`;
    elements.preview.innerHTML = `
      <div class="print-sheet">
        ${Array.from({ length: copies }, () => printCopy(list, title)).join("")}
      </div>
    `;
  }

  function renderAll() {
    saveEvents();
    renderEditor();
    renderPreview();
  }

  function setDefaultDates() {
    const today = todayIso();
    elements.startDate.value = today;
    elements.printFrom.value = today;
    elements.printTo.value = addMonths(today, 2);
    elements.printTitle.value = suggestedTitle();
  }

  function parseIcsDate(value) {
    if (!value) return { date: "", time: "" };
    const clean = value.replace(/^.*:/, "").trim();
    const year = clean.slice(0, 4);
    const month = clean.slice(4, 6);
    const day = clean.slice(6, 8);
    let time = "";
    if (clean.includes("T")) {
      const hour = clean.slice(9, 11);
      const minute = clean.slice(11, 13);
      time = `${hour}:${minute}`;
    }
    return { date: `${year}-${month}-${day}`, time };
  }

  function dateFromIso(dateIso) {
    return new Date(`${dateIso}T12:00:00`);
  }

  function isoFromDate(date) {
    return date.toISOString().slice(0, 10);
  }

  function addDays(dateIso, days) {
    const date = dateFromIso(dateIso);
    date.setDate(date.getDate() + days);
    return isoFromDate(date);
  }

  function daysBetween(leftIso, rightIso) {
    const dayMs = 24 * 60 * 60 * 1000;
    return Math.round((dateFromIso(leftIso) - dateFromIso(rightIso)) / dayMs);
  }

  function addMonthsToIso(dateIso, months) {
    const date = dateFromIso(dateIso);
    date.setMonth(date.getMonth() + months);
    return isoFromDate(date);
  }

  function addYearsToIso(dateIso, years) {
    const date = dateFromIso(dateIso);
    date.setFullYear(date.getFullYear() + years);
    return isoFromDate(date);
  }

  function unfoldIcs(text) {
    return text.replace(/\r?\n[ \t]/g, "");
  }

  function parseIcs(text) {
    const normalized = unfoldIcs(text);
    const blocks = normalized.split("BEGIN:VEVENT").slice(1);
    const imported = [];
    blocks.forEach((block) => {
      const summary = matchIcs(block, "SUMMARY") || "Termin";
      const dateLine = matchIcsLine(block, "DTSTART");
      const parsed = parseIcsDate(dateLine);
      const event = {
        date: parsed.date,
        time: parsed.time,
        title: decodeIcs(summary)
      };
      if (!event.date) return;
      imported.push(...expandRecurringEvent(event, block));
    });
    return imported;
  }

  function expandRecurringEvent(event, block) {
    const rruleLine = matchIcs(block, "RRULE");
    if (!rruleLine) return [event];

    const rule = parseRrule(rruleLine);
    const interval = Number(rule.INTERVAL || 1);
    const countLimit = Number(rule.COUNT || 0);
    const until = rule.UNTIL ? parseIcsDate(`DTSTART:${rule.UNTIL}`).date : "";
    const importUntil = earliestDate([
      until,
      addYearsToIso(elements.printTo.value || elements.startDate.value || todayIso(), 3)
    ]);
    const excludedDates = new Set(matchIcsLines(block, "EXDATE").flatMap(parseIcsDateList));
    const dates = [];
    let cursor = event.date;
    let generated = 0;
    let guard = 0;

    while (cursor <= importUntil && guard < 2500) {
      guard += 1;
      if (matchesRruleDate(cursor, event.date, rule) && !excludedDates.has(cursor)) {
        dates.push(cursor);
        generated += 1;
        if (countLimit && generated >= countLimit) break;
      }
      cursor = nextRruleCursor(cursor, rule.FREQ, interval);
    }

    return dates.map((date) => ({ ...event, date }));
  }

  function parseRrule(value) {
    return value.split(";").reduce((rule, part) => {
      const [key, data] = part.split("=");
      if (key) rule[key] = data || "";
      return rule;
    }, {});
  }

  function earliestDate(values) {
    return values.filter(Boolean).sort()[0] || addYearsToIso(todayIso(), 3);
  }

  function parseIcsDateList(line) {
    const index = line.indexOf(":");
    if (index < 0) return [];
    return line.slice(index + 1).split(",").map((value) => parseIcsDate(`DTSTART:${value}`).date).filter(Boolean);
  }

  function matchesRruleDate(dateIso, startIso, rule) {
    if (dateIso < startIso) return false;
    const interval = Number(rule.INTERVAL || 1);
    if (rule.FREQ === "WEEKLY") {
      const weekDiff = Math.floor(daysBetween(dateIso, startIso) / 7);
      if (weekDiff % interval !== 0) return false;
    }
    if (!rule.BYDAY) return true;
    const dayCodes = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
    const dayCode = dayCodes[dateFromIso(dateIso).getDay()];
    return rule.BYDAY.split(",").some((value) => value.endsWith(dayCode));
  }

  function nextRruleCursor(dateIso, frequency, interval) {
    if (frequency === "MONTHLY") return addMonthsToIso(dateIso, interval);
    if (frequency === "YEARLY") return addYearsToIso(dateIso, interval);
    if (frequency === "WEEKLY") return addDays(dateIso, 1);
    return addDays(dateIso, frequency === "DAILY" ? interval : 1);
  }

  function matchIcsLine(block, key) {
    const line = block.split(/\r?\n/).find((item) => item.startsWith(key));
    return line || "";
  }

  function matchIcsLines(block, key) {
    return block.split(/\r?\n/).filter((item) => item.startsWith(key));
  }

  function matchIcs(block, key) {
    const line = matchIcsLine(block, key);
    const index = line.indexOf(":");
    return index >= 0 ? line.slice(index + 1) : "";
  }

  function decodeIcs(value) {
    return value
      .replaceAll("\\n", " ")
      .replaceAll("\\,", ",")
      .replaceAll("\\;", ";")
      .replaceAll("\\\\", "\\")
      .trim();
  }

  function mergeEvents(imported) {
    const before = events.length;
    const existing = new Set(events.map((event) => `${event.date}|${event.time}|${event.title}`));
    imported.forEach((event) => {
      const key = `${event.date}|${event.time}|${event.title}`;
      if (!existing.has(key)) {
        events.push(event);
        existing.add(key);
      }
    });
    renderAll();
    return events.length - before;
  }

  function importCalendarText(text) {
    const imported = parseIcs(text);
    const added = mergeEvents(imported);
    if (!imported.length) {
      alert("In dieser Datei wurden keine Kalendertermine gefunden. Bitte prüfen, ob wirklich eine .ics-Datei und keine Webseite gespeichert wurde.");
      return;
    }
    if (!added) {
      alert("Die Termine waren bereits in der Liste vorhanden oder liegen außerhalb des sichtbaren Startdatums.");
    }
  }

  elements.eventRows.addEventListener("input", (event) => {
    const target = event.target;
    if (!target.matches("input[data-field]")) return;
    const item = events[Number(target.dataset.index)];
    if (!item) return;
    item[target.dataset.field] = target.value;
    renderPreview();
    saveEvents();
  });

  elements.eventRows.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete]");
    if (!button) return;
    events.splice(Number(button.dataset.delete), 1);
    renderAll();
  });

  elements.addRow.addEventListener("click", () => {
    events.push({ date: elements.startDate.value || todayIso(), time: "14:00", title: "Cafe" });
    renderAll();
  });

  elements.loadSample.addEventListener("click", () => {
    mergeEvents(sampleEvents);
  });

  elements.clearRows.addEventListener("click", () => {
    if (confirm("Terminliste wirklich leeren?")) {
      events = [];
      renderAll();
    }
  });

  elements.icsFile.addEventListener("change", async () => {
    const file = elements.icsFile.files[0];
    if (!file) return;
    importCalendarText(await file.text());
    elements.icsFile.value = "";
  });

  elements.loadUrl.addEventListener("click", async () => {
    const url = elements.icsUrl.value.trim();
    if (!url) return;
    try {
      let response = await fetch(`/api/ics?url=${encodeURIComponent(url)}`);
      if (!response.ok) response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      importCalendarText(await response.text());
    } catch (error) {
      alert("Die Kalenderadresse konnte nicht geladen werden. Falls Google die Anfrage blockiert, bitte die ICS-Datei herunterladen und über 'ICS-Datei' importieren.");
    }
  });

  ["startDate", "printFrom", "printTo"].forEach((key) => {
    elements[key].addEventListener("change", () => {
      if (key !== "startDate") elements.printTitle.value = suggestedTitle();
      renderAll();
    });
  });

  elements.printTitle.addEventListener("input", renderPreview);
  elements.printMode.addEventListener("change", renderPreview);
  elements.refreshPreview.addEventListener("click", renderPreview);

  elements.printButton.addEventListener("click", () => {
    const mode = elements.printMode.value;
    const style = document.getElementById("dynamicPrintStyle") || document.createElement("style");
    style.id = "dynamicPrintStyle";
    style.textContent = `@page { size: A4 ${mode === "poster" ? "portrait" : "landscape"}; margin: 0; }`;
    document.head.appendChild(style);
    renderPreview();
    window.print();
  });

  setDefaultDates();
  if (!events.length) events = sampleEvents.slice();
  renderAll();
})();
