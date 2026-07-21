(function () {
  const storageKey = "daheimburger-events-v1";
  const elements = {
    printFrom: document.getElementById("printFrom"),
    printTo: document.getElementById("printTo"),
    printTitle: document.getElementById("printTitle"),
    reloadCalendar: document.getElementById("reloadCalendar"),
    addRow: document.getElementById("addRow"),
    clearRows: document.getElementById("clearRows"),
    eventRows: document.getElementById("eventRows"),
    statusText: document.getElementById("statusText"),
    manualHint: document.getElementById("manualHint"),
    editedHint: document.getElementById("editedHint"),
    deletedHint: document.getElementById("deletedHint"),
    dialog: document.getElementById("appDialog"),
    printMode: document.getElementById("printMode"),
    printButton: document.getElementById("printButton"),
    printHint: document.getElementById("printHint"),
    preview: document.getElementById("preview")
  };

  let events = loadEvents();
  let editingEvent = null;
  let lastAutoTitle = "";

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function addDays(dateIso, count) {
    const date = new Date(`${dateIso}T12:00:00`);
    date.setDate(date.getDate() + count);
    return date.toISOString().slice(0, 10);
  }

  // Hinzugefügte, bearbeitete und gelöschte Termine gelten nur für die
  // laufende Sitzung (sessionStorage übersteht das Neuladen der Seite,
  // nicht aber einen Neustart der App) – danach zählt wieder der
  // aktuelle Google-Kalender.
  function loadEvents() {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey)) || [];
    } catch (error) {
      return [];
    }
  }

  function saveEvents() {
    sessionStorage.setItem(storageKey, JSON.stringify(events));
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

  function syncTitle() {
    // Überschrift mit dem Monat vorbelegen. Eine selbst eingetragene
    // Überschrift bleibt stehen; ein geleertes Feld füllt sich wieder
    // automatisch.
    const auto = autoTitle();
    const current = elements.printTitle.value.trim();
    if (!current || current === lastAutoTitle) {
      elements.printTitle.value = auto;
    }
    lastAutoTitle = auto;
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
    // Gelöschte Termine bleiben in der Terminliste sichtbar, tauchen in
    // Vorschau und Druck aber nicht auf.
    return filteredEvents().filter((event) => !event.deleted);
  }

  function renderEditor() {
    sortEvents();
    const list = filteredEvents();
    elements.eventRows.innerHTML = "";
    list.forEach((event) => {
      const sourceIndex = events.indexOf(event);
      const row = document.createElement("tr");
      if (event.deleted) row.className = "row-deleted";
      else if (event.manual) row.className = "row-manual";
      else if (event.original) row.className = "row-edited";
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
        let badge = "";
        let actionButtons = `
            <button class="btn-edit" type="button" data-edit="${sourceIndex}">Bearbeiten</button>
            <button class="btn-delete" type="button" data-delete="${sourceIndex}">Löschen</button>`;
        if (event.deleted) {
          badge = ' <span class="deleted-badge" title="Steht noch im Google-Kalender, wird in Vorschau und Druck aber nicht aufgeführt">gelöscht</span>';
          actionButtons = `
            <button class="btn-restore" type="button" data-undelete="${sourceIndex}" title="Termin wieder in Vorschau und Druck aufnehmen">Wieder anzeigen</button>`;
        } else if (event.manual) {
          badge = ' <span class="manual-badge" title="Manuell hinzugefügt – steht nicht im Google-Kalender">manuell</span>';
        } else if (event.original) {
          badge = ' <span class="edited-badge" title="Hier angepasst – steht im Google-Kalender noch anders">geändert</span>';
          actionButtons = `
            <button class="btn-edit" type="button" data-edit="${sourceIndex}">Bearbeiten</button>
            <button class="btn-restore" type="button" data-restore="${sourceIndex}" title="Ursprungstermin aus dem Google-Kalender wiederherstellen">Wiederherstellen</button>
            <button class="btn-delete" type="button" data-delete="${sourceIndex}">Löschen</button>`;
        }
        row.innerHTML = `
          <td>${escapeHtml(weekdayShort(event.date))} ${escapeHtml(formatDate(event.date))}</td>
          <td>${event.time ? escapeHtml(normalizeTime(event.time)) + " Uhr" : ""}</td>
          <td>${escapeHtml(event.title)}${badge}</td>
          <td class="row-actions">${actionButtons}
          </td>
        `;
      }
      elements.eventRows.appendChild(row);
    });
    const manualCount = list.filter((event) => event.manual).length;
    const editedCount = list.filter((event) => event.original).length;
    const deletedCount = list.filter((event) => event.deleted).length;
    const parts = [`${list.length} Termine`];
    if (manualCount) parts.push(`${manualCount} manuell`);
    if (editedCount) parts.push(`${editedCount} geändert`);
    if (deletedCount) parts.push(`${deletedCount} gelöscht`);
    elements.statusText.textContent = parts.join(" · ");
    elements.manualHint.hidden = manualCount === 0;
    elements.editedHint.hidden = editedCount === 0;
    elements.deletedHint.hidden = deletedCount === 0;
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

  function eventTableRows(list, truncated) {
    if (!list.length && !truncated) {
      return `<tr><td class="empty-row" colspan="3">Zurzeit keine Termine im gewählten Zeitraum</td></tr>`;
    }
    const rows = list.map((event) => `
      <tr>
        <td class="col-day"><span class="wday">${escapeHtml(weekdayShort(event.date))}</span><span class="dnum">${escapeHtml(formatDate(event.date))}</span></td>
        <td class="col-time">${event.time ? escapeHtml(normalizeTime(event.time)) : ""}</td>
        <td class="col-title">${escapeHtml(event.title)}</td>
      </tr>
    `);
    if (truncated) {
      rows.push(`<tr><td class="more-row" colspan="3">… weitere Termine auf daheimburger.de</td></tr>`);
    }
    return rows.join("");
  }

  function reserveBlock() {
    return `
      <div class="print-reserve">
        <div class="print-reserve-title">Fürs Frühstück reservieren</div>
        <div class="print-reserve-note">Eine Tischreservierung ist nur fürs Frühstück nötig.</div>
        <div class="print-reserve-row">
          <div class="print-reserve-option">
            <div class="print-reserve-label">per Telefon</div>
            <div class="print-reserve-phone">07808 9438037</div>
          </div>
          <div class="print-reserve-option">
            <div class="print-reserve-label">per Webseite</div>
            <img src="/static/img/qr-reservierung.png" alt="QR-Code zur Reservierung unter daheimburger.de/reservierung">
          </div>
        </div>
      </div>
    `;
  }

  function printCopy(list, title, options) {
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
              <th class="col-day">Datum</th>
              <th class="col-time">Uhrzeit</th>
              <th class="col-title">Veranstaltung</th>
            </tr>
          </thead>
          <tbody>${eventTableRows(list, options.truncated)}</tbody>
        </table>
        ${options.reserve ? reserveBlock() : ""}
      </article>
    `;
  }

  function sheetHtml(mode, list, title, options) {
    const copies = mode === "triple" ? 3 : 1;
    return `
      <div class="print-sheet">
        ${Array.from({ length: copies }, () => printCopy(list, title, options)).join("")}
      </div>
    `;
  }

  function reserveSheetHtml(count) {
    const cards = Array.from({ length: count }, () => `
      <article class="reserve-card">
        <div class="reserve-card-brand">Daheimburger Dorfcafé</div>
        ${reserveBlock()}
      </article>
    `);
    return `<div class="print-sheet">${cards.join("")}</div>`;
  }

  // Unsichtbarer Mess-Container in exakten Druckmaßen (CSS-mm): Was hier
  // überläuft, würde auch beim Drucken abgeschnitten.
  const measure = document.createElement("div");
  measure.setAttribute("aria-hidden", "true");
  document.body.appendChild(measure);

  function fitsOnSheet(mode, html) {
    measure.className = `preview ${mode} measure`;
    measure.innerHTML = html;
    const sheet = measure.querySelector(".print-sheet");
    const fits = sheet.scrollHeight <= sheet.clientHeight + 1;
    measure.innerHTML = "";
    return fits;
  }

  function setPrintHint(text) {
    elements.printHint.textContent = text;
    elements.printHint.hidden = !text;
  }

  // So viele Reservieren-Kärtchen, wie auf ein A4-Hochblatt passen.
  function fittedReserveCount() {
    let count = 1;
    while (count < 40 && fitsOnSheet("reserve", reserveSheetHtml(count + 1))) {
      count += 1;
    }
    return count;
  }

  function renderPreview() {
    const mode = elements.printMode.value;
    elements.preview.className = `preview ${mode}`;

    if (mode === "reserve") {
      elements.preview.innerHTML = reserveSheetHtml(fittedReserveCount());
      setPrintHint("");
      return;
    }

    const title = elements.printTitle.value.trim() || autoTitle();
    const list = previewEvents();
    let hint = "";
    let html = sheetHtml(mode, list, title, { reserve: true });

    // Stufe 2: Passt nicht alles aufs Blatt, fällt zuerst der
    // "Reservieren"-Block weg.
    if (!fitsOnSheet(mode, html)) {
      html = sheetHtml(mode, list, title, { reserve: false });
      hint = "Damit alles auf eine A4-Seite passt, wird der „Reservieren“-Block weggelassen.";

      // Stufe 3: Reicht auch das nicht, werden die hintersten Termine
      // weggelassen und durch eine Hinweiszeile ersetzt.
      if (!fitsOnSheet(mode, html)) {
        let shown = list.length;
        while (shown > 0) {
          shown -= 1;
          html = sheetHtml(mode, list.slice(0, shown), title, { reserve: false, truncated: true });
          if (fitsOnSheet(mode, html)) break;
        }
        const hidden = list.length - shown;
        hint = `${hidden} ${hidden === 1 ? "Termin passt" : "Termine passen"} nicht mehr auf die A4-Seite: `
          + "Der „Reservieren“-Block wird weggelassen und die Liste endet mit "
          + "„… weitere Termine auf daheimburger.de“. Tipp: Zeitraum verkürzen.";
      }
    }

    elements.preview.innerHTML = html;
    setPrintHint(hint);
  }

  function renderAll() {
    saveEvents();
    syncTitle();
    renderEditor();
    renderPreview();
  }

  function setDefaultDates() {
    const today = todayIso();
    elements.printFrom.value = today;
    elements.printTo.value = addDays(today, 30);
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

  function exactEventKey(event) {
    return `${event.date}|${event.time || ""}|${(event.title || "").trim()}`;
  }

  async function loadCalendar(showErrors) {
    elements.reloadCalendar.disabled = true;
    const previousLabel = elements.reloadCalendar.textContent;
    elements.reloadCalendar.textContent = "Synchronisiert …";
    try {
      const response = await fetch("/api/ics");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const imported = parseIcs(await response.text());
      if (imported.length) {
        // Hier bearbeitete oder gelöschte Kalender-Termine überleben das
        // Synchronisieren: Steht der Ursprungstermin unverändert im
        // Kalender, ersetzt die lokale Fassung den frischen Import. Wurde
        // er im Kalender geändert oder gelöscht, gilt wieder der Kalender.
        const byExactKey = new Map(imported.map((event, index) => [exactEventKey(event), index]));
        events.forEach((event) => {
          let key = null;
          if (event.original) key = exactEventKey(event.original);
          else if (event.deleted && !event.manual) key = exactEventKey(event);
          if (!key) return;
          const index = byExactKey.get(key);
          if (index !== undefined) imported[index] = event;
        });
        // Manuell hinzugefügte Termine überleben das Synchronisieren.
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
        showAlert("Kalender synchronisieren", "Im Google-Kalender wurden keine Termine gefunden.");
      }
    } catch (error) {
      if (showErrors) {
        showAlert(
          "Kalender synchronisieren",
          "Der Google-Kalender konnte nicht geladen werden. Bitte die Internetverbindung prüfen."
        );
      }
    } finally {
      elements.reloadCalendar.textContent = previousLabel;
      elements.reloadCalendar.disabled = false;
    }
  }

  function saveEditingRow(row) {
    if (!row || !editingEvent) return;
    const date = row.querySelector("[data-edit-field='date']").value;
    const time = row.querySelector("[data-edit-field='time']").value;
    const title = row.querySelector("[data-edit-field='title']").value.trim();
    const changed =
      date !== editingEvent.date || time !== editingEvent.time || title !== editingEvent.title;
    // Kalender-Termine merken sich beim ersten Anpassen ihren Ursprung,
    // damit "Wiederherstellen" möglich ist und die Änderung das
    // Aktualisieren übersteht.
    if (changed && !editingEvent.manual && !editingEvent.original) {
      editingEvent.original = {
        date: editingEvent.date,
        time: editingEvent.time,
        title: editingEvent.title
      };
    }
    editingEvent.date = date;
    editingEvent.time = time;
    editingEvent.title = title;
    // Wieder exakt wie im Kalender? Dann ist es kein geänderter Termin mehr.
    if (
      editingEvent.original &&
      date === editingEvent.original.date &&
      time === editingEvent.original.time &&
      title === editingEvent.original.title
    ) {
      delete editingEvent.original;
    }
    editingEvent = null;
    renderAll();
  }

  async function restoreOriginal(item) {
    if (!item || !item.original) return;
    const when = `${formatDate(item.original.date)}${
      item.original.time ? `, ${normalizeTime(item.original.time)} Uhr` : ""
    }`;
    const ok = await showConfirm(
      "Ursprungstermin wiederherstellen",
      `Der Termin wird auf den Stand aus dem Google-Kalender zurückgesetzt: ${when} – ${item.original.title}.`,
      "Wiederherstellen"
    );
    if (!ok) return;
    item.date = item.original.date;
    item.time = item.original.time;
    item.title = item.original.title;
    delete item.original;
    if (editingEvent === item) editingEvent = null;
    renderAll();
  }

  function startEditing(event) {
    editingEvent = event || null;
    renderEditor();
    const first = elements.eventRows.querySelector(".row-editing input");
    if (first) first.focus();
  }

  // Eigenes Nachfrage-Fenster statt der Browser-Dialoge alert()/confirm().
  function showDialog({ title, message, confirmLabel, cancelLabel, danger }) {
    const dialog = elements.dialog;
    dialog.querySelector(".dialog-title").textContent = title;
    dialog.querySelector(".dialog-message").textContent = message;
    const confirmButton = dialog.querySelector("[data-dialog-confirm]");
    const cancelButton = dialog.querySelector("[data-dialog-cancel]");
    confirmButton.textContent = confirmLabel;
    confirmButton.classList.toggle("danger", Boolean(danger));
    cancelButton.hidden = !cancelLabel;
    if (cancelLabel) cancelButton.textContent = cancelLabel;
    return new Promise((resolve) => {
      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        dialog.close();
        resolve(result);
      };
      confirmButton.onclick = () => finish(true);
      cancelButton.onclick = () => finish(false);
      dialog.onclose = () => finish(false); // deckt auch die Esc-Taste ab
      dialog.showModal();
      confirmButton.focus();
    });
  }

  function showAlert(title, message) {
    return showDialog({ title, message, confirmLabel: "OK" });
  }

  function showConfirm(title, message, confirmLabel, danger) {
    return showDialog({ title, message, confirmLabel, cancelLabel: "Abbrechen", danger });
  }

  elements.eventRows.addEventListener("click", (event) => {
    const editBtn = event.target.closest("[data-edit]");
    if (editBtn) {
      startEditing(events[Number(editBtn.dataset.edit)]);
      return;
    }
    const restoreBtn = event.target.closest("[data-restore]");
    if (restoreBtn) {
      restoreOriginal(events[Number(restoreBtn.dataset.restore)]);
      return;
    }
    const undeleteBtn = event.target.closest("[data-undelete]");
    if (undeleteBtn) {
      delete events[Number(undeleteBtn.dataset.undelete)].deleted;
      renderAll();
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
      const index = Number(deleteBtn.dataset.delete);
      const item = events[index];
      if (editingEvent === item) editingEvent = null;
      if (item.manual) {
        // Manuelle Termine stehen nirgendwo sonst – wirklich entfernen.
        events.splice(index, 1);
      } else {
        // Kalender-Termine nur ausblenden: durchgestrichen anzeigen und in
        // Vorschau/Druck weglassen – sonst kämen sie beim Synchronisieren
        // ohnehin wieder. Vorherige Anpassungen werden dabei verworfen.
        if (item.original) {
          item.date = item.original.date;
          item.time = item.original.time;
          item.title = item.original.title;
          delete item.original;
        }
        item.deleted = true;
      }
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

  elements.clearRows.addEventListener("click", async () => {
    const ok = await showConfirm(
      "Liste leeren",
      "Terminliste wirklich leeren? Manuelle Termine und Anpassungen gehen verloren; die Kalender-Termine kommen beim nächsten Synchronisieren wieder.",
      "Liste leeren",
      true
    );
    if (!ok) return;
    events = [];
    renderAll();
  });

  ["printFrom", "printTo"].forEach((key) => {
    elements[key].addEventListener("change", () => {
      renderAll();
    });
  });

  elements.printTitle.addEventListener("input", renderPreview);
  // Beim Verlassen des Feldes ein geleertes Feld wieder mit dem Monat füllen.
  elements.printTitle.addEventListener("change", renderAll);

  elements.printMode.addEventListener("change", renderPreview);

  elements.printButton.addEventListener("click", () => {
    const mode = elements.printMode.value;
    const style = document.getElementById("dynamicPrintStyle") || document.createElement("style");
    style.id = "dynamicPrintStyle";
    style.textContent = `@page { size: A4 ${mode === "poster" || mode === "reserve" ? "portrait" : "landscape"}; margin: 0; }`;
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
      const ok = await showConfirm(
        "App beenden",
        "App wirklich beenden? Dieses Browser-Fenster schließt sich danach von selbst.",
        "App beenden",
        true
      );
      if (!ok) return;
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

  // Altbestand aus früheren Versionen aufräumen, als die Termine noch
  // dauerhaft im localStorage lagen.
  localStorage.removeItem(storageKey);

  setDefaultDates();
  initDatePickers();
  renderAll();
  loadCalendar(false);

  // Logo und QR-Code vorladen und danach neu messen: Vorher steht die
  // tatsächliche Logo-Höhe nicht fest, und die A4-Messung wäre zu knapp.
  ["/static/img/daheimburger-logo.png", "/static/img/qr-reservierung.png"].forEach((src) => {
    const img = new Image();
    img.onload = renderPreview;
    img.src = src;
  });
})();
