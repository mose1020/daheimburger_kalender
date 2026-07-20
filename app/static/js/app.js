(function () {
  const storageKey = "daheimburger-events-v1";
  const elements = {
    printFrom: document.getElementById("printFrom"),
    printTo: document.getElementById("printTo"),
    reloadCalendar: document.getElementById("reloadCalendar"),
    addRow: document.getElementById("addRow"),
    clearRows: document.getElementById("clearRows"),
    eventRows: document.getElementById("eventRows"),
    statusText: document.getElementById("statusText"),
    manualHint: document.getElementById("manualHint"),
    printMode: document.getElementById("printMode"),
    printButton: document.getElementById("printButton"),
    preview: document.getElementById("preview")
  };

  let events = loadEvents();
  let editingEvent = null;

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

  function autoTitle() {
    // Überschrift aus den tatsächlich gelisteten Terminen ableiten:
    // ein Monat -> "September", Spanne -> "September / Oktober".
    const dates = previewEvents()
      .map((event) => event.date)
      .filter(Boolean)
      .sort();
    const from = dates[0] || elements.printFrom.value;
    const to = dates[dates.length - 1] || elements.printTo.value;
    if (!from || !to) return "";
    const fromMonth = monthName(from);
    const toMonth = monthName(to);
    return fromMonth === toMonth ? fromMonth : `${fromMonth} / ${toMonth}`;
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
    const from = elements.printFrom.value;
    const to = elements.printTo.value;
    return events.filter((event) => {
      if (from && event.date < from) return false;
      if (to && event.date > to) return false;
      return true;
    });
  }

  function previewEvents() {
    return filteredEvents();
  }

  function renderEditor() {
    sortEvents();
    const list = filteredEvents();
    elements.eventRows.innerHTML = "";
    list.forEach((event) => {
      const sourceIndex = events.indexOf(event);
      const row = document.createElement("tr");
      if (event.manual) row.className = "row-manual";
      if (event === editingEvent) {
        row.className = "row-editing";
        row.innerHTML = `
          <td><input type="date" value="${escapeHtml(event.date)}" data-edit-field="date"></td>
          <td><input type="text" value="${escapeHtml(event.time)}" data-edit-field="time" placeholder="14:00"></td>
          <td><input type="text" value="${escapeHtml(event.title)}" data-edit-field="title" placeholder="Veranstaltung"></td>
          <td class="row-actions">
            <button class="btn-save" type="button" data-save>Speichern</button>
            <button class="btn-ghost" type="button" data-cancel>Abbrechen</button>
          </td>
        `;
      } else {
        const manualBadge = event.manual
          ? ' <span class="manual-badge" title="Manuell hinzugefügt – steht nicht im Google-Kalender">manuell</span>'
          : "";
        row.innerHTML = `
          <td>${escapeHtml(weekdayShort(event.date))} ${escapeHtml(formatDate(event.date))}</td>
          <td>${event.time ? escapeHtml(normalizeTime(event.time)) + " Uhr" : ""}</td>
          <td>${escapeHtml(event.title)}${manualBadge}</td>
          <td class="row-actions">
            <button class="btn-edit" type="button" data-edit="${sourceIndex}">Bearbeiten</button>
            <button class="btn-delete" type="button" data-delete="${sourceIndex}">Löschen</button>
          </td>
        `;
      }
      elements.eventRows.appendChild(row);
    });
    const manualCount = list.filter((event) => event.manual).length;
    elements.statusText.textContent = manualCount
      ? `${list.length} Termine · ${manualCount} manuell`
      : `${list.length} Termine`;
    elements.manualHint.hidden = manualCount === 0;
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function weekdayShort(dateIso) {
    if (!dateIso) return "";
    const date = new Date(`${dateIso}T12:00:00`);
    return date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
  }

  function shortDate(dateIso) {
    if (!dateIso) return "";
    const [, month, day] = dateIso.split("-");
    return `${day}.${month}.`;
  }

  function eventTableRows(list) {
    if (!list.length) {
      return `<tr><td class="empty-row" colspan="3">Zurzeit keine Termine im gewählten Zeitraum</td></tr>`;
    }
    return list.map((event) => `
      <tr>
        <td class="col-day"><span class="wday">${escapeHtml(weekdayShort(event.date))}</span><span class="dnum">${escapeHtml(shortDate(event.date))}</span></td>
        <td class="col-time">${event.time ? escapeHtml(normalizeTime(event.time)) + " Uhr" : ""}</td>
        <td class="col-title">${escapeHtml(event.title)}</td>
      </tr>
    `).join("");
  }

  function printCopy(list, title) {
    return `
      <article class="print-copy">
        <header class="print-head">
          <img class="print-logo" src="/static/img/daheimburger-logo.png" alt="Daheimburger Dorfcafé">
          <div class="print-headings">
            <div class="print-eyebrow">Unsere Öffnungszeiten</div>
            <div class="print-title">${escapeHtml(title)}</div>
          </div>
          <div class="print-qr">
            <img src="/static/img/qr-reservierung.png" alt="QR-Code zur Reservierung unter daheimburger.de/reservierung">
            <div class="print-qr-label">Reservierung</div>
          </div>
        </header>
        <table class="print-table">
          <tbody>${eventTableRows(list)}</tbody>
        </table>
        <footer class="print-foot">Telefon: 07808 9438037</footer>
      </article>
    `;
  }

  function renderPreview() {
    const mode = elements.printMode.value;
    const title = autoTitle();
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
    elements.printFrom.value = today;
    elements.printTo.value = addMonths(today, 2);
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
      const summary = decodeIcs(matchIcs(block, "SUMMARY") || "Termin");
      const dateLine = matchIcsLine(block, "DTSTART");
      const parsed = parseIcsDate(dateLine);
      // Ganztägige Termine haben keine Uhrzeit im DTSTART – dann steht sie
      // meist vorne im Titel ("14:00 Cafe", "14:00 - 18:00 geöffnet").
      const split = parsed.time
        ? { time: parsed.time, title: summary }
        : splitTimeFromTitle(summary);
      const event = { date: parsed.date, time: split.time, title: split.title };
      if (!event.date) return;
      imported.push(...expandRecurringEvent(event, block));
    });
    return imported;
  }

  function splitTimeFromTitle(text) {
    const match = text.match(
      /^\s*(\d{1,2}[:.]\d{2})\s*(?:(?:-|–|—|bis)\s*(\d{1,2}[:.]\d{2}))?\s*(.*)$/i
    );
    if (!match) return { time: "", title: text.trim() };
    const rest = match[3].trim();
    if (!rest) return { time: "", title: text.trim() };
    const start = match[1].replace(".", ":");
    const end = match[2] ? match[2].replace(".", ":") : "";
    return { time: end ? `${start}–${end}` : start, title: rest };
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
      addYearsToIso(elements.printTo.value || elements.printFrom.value || todayIso(), 3)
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

  function eventKey(event) {
    return `${event.date}|${(event.title || "").trim().toLowerCase()}`;
  }

  async function loadCalendar(showErrors) {
    elements.reloadCalendar.disabled = true;
    const previousLabel = elements.reloadCalendar.textContent;
    elements.reloadCalendar.textContent = "Lädt …";
    try {
      const response = await fetch("/api/ics");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const imported = parseIcs(await response.text());
      if (imported.length) {
        // Manuell hinzugefügte Termine überleben das Aktualisieren.
        // Taucht ein Termin inzwischen im Google-Kalender auf (gleicher
        // Tag und Titel), gilt die Kalender-Version und die manuelle
        // Kopie entfällt.
        const importedKeys = new Set(imported.map(eventKey));
        const manualEvents = events.filter(
          (event) => event.manual && !importedKeys.has(eventKey(event))
        );
        events = [...imported, ...manualEvents];
        renderAll();
      } else if (showErrors) {
        alert("Im Google-Kalender wurden keine Termine gefunden.");
      }
    } catch (error) {
      if (showErrors) {
        alert("Der Google-Kalender konnte nicht geladen werden. Bitte die Internetverbindung prüfen.");
      }
    } finally {
      elements.reloadCalendar.textContent = previousLabel;
      elements.reloadCalendar.disabled = false;
    }
  }

  function saveEditingRow(row) {
    if (!row || !editingEvent) return;
    editingEvent.date = row.querySelector("[data-edit-field='date']").value;
    editingEvent.time = row.querySelector("[data-edit-field='time']").value;
    editingEvent.title = row.querySelector("[data-edit-field='title']").value.trim();
    editingEvent = null;
    renderAll();
  }

  function startEditing(event) {
    editingEvent = event || null;
    renderEditor();
    const first = elements.eventRows.querySelector(".row-editing input");
    if (first) first.focus();
  }

  elements.eventRows.addEventListener("click", (event) => {
    const editBtn = event.target.closest("[data-edit]");
    if (editBtn) {
      startEditing(events[Number(editBtn.dataset.edit)]);
      return;
    }
    if (event.target.closest("[data-cancel]")) {
      editingEvent = null;
      renderEditor();
      return;
    }
    if (event.target.closest("[data-save]")) {
      saveEditingRow(event.target.closest("tr"));
      return;
    }
    const deleteBtn = event.target.closest("[data-delete]");
    if (deleteBtn) {
      const item = events[Number(deleteBtn.dataset.delete)];
      if (editingEvent === item) editingEvent = null;
      events.splice(Number(deleteBtn.dataset.delete), 1);
      renderAll();
    }
  });

  elements.eventRows.addEventListener("keydown", (event) => {
    if (!event.target.matches("[data-edit-field]")) return;
    if (event.key === "Enter") {
      event.preventDefault();
      saveEditingRow(event.target.closest("tr"));
    } else if (event.key === "Escape") {
      editingEvent = null;
      renderEditor();
    }
  });

  elements.addRow.addEventListener("click", () => {
    const newEvent = { date: elements.printFrom.value || todayIso(), time: "14:00", title: "Cafe", manual: true };
    events.push(newEvent);
    saveEvents();
    startEditing(newEvent);
  });

  elements.reloadCalendar.addEventListener("click", () => {
    loadCalendar(true);
  });

  elements.clearRows.addEventListener("click", () => {
    if (confirm("Terminliste wirklich leeren?")) {
      events = [];
      renderAll();
    }
  });

  ["printFrom", "printTo"].forEach((key) => {
    elements[key].addEventListener("change", () => {
      renderAll();
    });
  });

  elements.printMode.addEventListener("change", renderPreview);

  elements.printButton.addEventListener("click", () => {
    const mode = elements.printMode.value;
    const style = document.getElementById("dynamicPrintStyle") || document.createElement("style");
    style.id = "dynamicPrintStyle";
    style.textContent = `@page { size: A4 ${mode === "poster" ? "portrait" : "landscape"}; margin: 0; }`;
    document.head.appendChild(style);
    renderPreview();
    window.print();
  });

  const stopButton = document.getElementById("stopApp");

  function closePage() {
    // Hinweis zuerst anzeigen: Verweigert der Browser window.close()
    // (z. B. weil der Tab nicht von der App geöffnet wurde), bleibt
    // wenigstens die Meldung stehen.
    document.body.innerHTML =
      '<div class="app-stopped">Die App wurde beendet.<br>Sie können dieses Fenster jetzt schließen.</div>';
    window.close();
  }

  if (stopButton) {
    stopButton.addEventListener("click", async () => {
      if (!confirm("App wirklich beenden? Dieses Browser-Fenster schließt sich danach von selbst.")) return;
      try {
        await fetch("/api/shutdown", { method: "POST" });
      } catch (error) {
        // Der Server bricht die Verbindung beim Beenden ab – das ist in Ordnung.
      }
      closePage();
    });

    // Wird die App über das Steuerfenster (oder dessen X) beendet, bleibt
    // der Ping aus und die Seite schließt sich von selbst.
    let missedPings = 0;
    const pingTimer = setInterval(async () => {
      try {
        const response = await fetch("/api/ping", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        missedPings = 0;
      } catch (error) {
        missedPings += 1;
        if (missedPings >= 2) {
          clearInterval(pingTimer);
          closePage();
        }
      }
    }, 1000);
  }

  function initDatePickers() {
    if (!window.flatpickr) return;
    const options = {
      locale: "de",
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "j. F Y",
      onChange: renderAll,
    };
    window.flatpickr(elements.printFrom, options);
    window.flatpickr(elements.printTo, options);
  }

  setDefaultDates();
  initDatePickers();
  renderAll();
  loadCalendar(false);
})();
