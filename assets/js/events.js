(function () {
  "use strict";

  // Events calendar (/events/) and shared date helpers for event detail pages.
  //
  // The calendar fetches /api/events.json once, scopes it to the active
  // country (window.GameClubCountry) and re-renders in place when the nav
  // globe changes country; country changes never navigate. Dates are ISO
  // "YYYY-MM-DD" strings; Intl.DateTimeFormat renders month names in the
  // page language so there are no per-language month tables.

  var baseurl = window.GameClub ? window.GameClub.baseurl : "";
  var lang = (window.GameClub && window.GameClub.language) || "en";
  // Full locales so Intl picks the regional convention (a bare "en" would
  // render US-style "Mar 14, 2027"; the site's English is en-GB).
  var LOCALES = { en: "en-GB", de: "de-DE", it: "it-IT", fr: "fr-FR", es: "es-ES", pl: "pl-PL" };
  var locale = LOCALES[lang] || lang;
  var i18n = window.GameClubEventsI18n || {};
  var ALL_EVENTS = [];

  function escapeHtml(text) {
    if (!text) return "";
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function langPrefix() {
    return lang === "en" ? "" : "/" + lang;
  }

  // "/events/<slug>/" → "/<lang>/events/<slug>/" (every event exists at every
  // language URL, see _plugins/language_clones.rb).
  function localiseUrl(url) {
    var prefix = langPrefix();
    if (!prefix || !url) return url;
    var idx = url.indexOf("/events/");
    if (idx === -1) return url;
    return url.slice(0, idx) + prefix + url.slice(idx);
  }

  function todayIso() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  // Parse "YYYY-MM-DD" as a local date (avoids the UTC shift of Date.parse).
  function parseIso(iso) {
    var p = String(iso).split("-");
    return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
  }

  function fmt(date, opts) {
    try {
      return new Intl.DateTimeFormat(locale, opts).format(date);
    } catch (e) {
      return date.toDateString();
    }
  }

  // Labels are set in sentence case, but it/fr/es/pl month and weekday names
  // come back lowercase from Intl.
  function fmtCapitalised(date, opts) {
    var s = fmt(date, opts);
    return s.charAt(0).toLocaleUpperCase(locale) + s.slice(1);
  }

  // "11-14 Mar 2027", "30 Dec 2026 - 2 Jan 2027", "4.-6. Juni 2027": Intl's
  // formatRange collapses shared parts per locale. Single-day events render
  // as one full date. Fallback (old browsers) is two full dates.
  function formatDateRange(startIso, endIso, long) {
    var start = parseIso(startIso);
    var end = parseIso(endIso || startIso);
    var opts = { day: "numeric", month: long ? "long" : "short", year: "numeric" };
    if (start.getTime() === end.getTime()) {
      return fmt(start, opts);
    }
    try {
      var f = new Intl.DateTimeFormat(locale, opts);
      // Intl joins ranges with an en dash; house style is a plain hyphen.
      if (typeof f.formatRange === "function") return f.formatRange(start, end).replace(/[\u2013\u2014]/g, "-");
    } catch (e) {}
    return fmt(start, opts) + " - " + fmt(end, opts);
  }

  function formatMonthHeading(yyyymm) {
    var p = yyyymm.split("-");
    return fmtCapitalised(new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, 1), { month: "long", year: "numeric" });
  }

  function localiseDateSpans() {
    var spans = document.querySelectorAll("[data-event-dates]");
    for (var i = 0; i < spans.length; i++) {
      var s = spans[i];
      var start = s.getAttribute("data-start");
      var end = s.getAttribute("data-end");
      if (!start) continue;
      s.textContent = formatDateRange(start, end, s.getAttribute("data-long") === "1");
    }
  }

  function getActiveCode() {
    if (window.GameClubCountry && window.GameClubCountry.getActiveCode) {
      return window.GameClubCountry.getActiveCode();
    }
    return (window.GameClub && window.GameClub.defaultCountryCode) || "GB";
  }

  function countryLabel(code) {
    if (window.GameClubCountry && window.GameClubCountry.getCountryLabel) {
      return window.GameClubCountry.getCountryLabel(code);
    }
    return code;
  }

  function contributeUrl() {
    return "https://github.com/BoardGameClubs/BoardGameClubs/issues/new?template=add-event.yml";
  }

  function renderCard(ev, past) {
    // Date block: "11-14 / Mar" for a same-month range, "30-2 / Dec-Jan"
    // across a month boundary, "4 / Jun" for a single day.
    var start = parseIso(ev.start_date);
    var end = parseIso(ev.end_date || ev.start_date);
    var multi = end.getTime() !== start.getTime();
    var day = fmt(start, { day: "numeric" });
    var mon = fmtCapitalised(start, { month: "short" });
    if (multi) {
      day += "-" + fmt(end, { day: "numeric" });
      if (end.getMonth() !== start.getMonth() || end.getFullYear() !== start.getFullYear()) {
        mon += "-" + fmtCapitalised(end, { month: "short" });
      }
    }

    var tags = "";
    if (ev.format) {
      var fmtLabel = i18n["event_format_" + ev.format.toLowerCase().replace(/ /g, "_")] || ev.format;
      tags += '<span class="tag">' + escapeHtml(fmtLabel) + "</span>";
    }
    (ev.type || []).forEach(function (t) {
      tags += '<span class="tag">' + escapeHtml(t) + "</span>";
    });
    if (ev.price) tags += '<span class="tag">' + escapeHtml(ev.price) + "</span>";
    if (ev.tickets) tags += '<span class="tag tag-tickets"><i data-lucide="ticket"></i>' + escapeHtml(i18n.tickets || "Tickets") + "</span>";

    var venue = ev.location && ev.location.name
      ? '<div class="club-venue"><i data-lucide="map-pin"></i><span>' + escapeHtml(ev.location.name) + "</span></div>"
      : "";

    return (
      '<a class="event-card' + (past ? " event-card-past" : "") + '" href="' + escapeHtml(localiseUrl(ev.url)) + '">' +
        '<div class="event-card-date' + (multi ? " event-card-date-multi" : "") + '">' +
          '<span class="event-card-day">' + escapeHtml(day) + "</span>" +
          '<span class="event-card-month">' + escapeHtml(mon) + "</span>" +
        "</div>" +
        '<div class="event-card-content">' +
          '<div class="event-card-name">' + escapeHtml(ev.name) + "</div>" +
          (venue ? '<div class="club-card-meta">' + venue + "</div>" : "") +
          (tags ? '<div class="club-tags">' + tags + "</div>" : "") +
        "</div>" +
        '<i data-lucide="chevron-right" class="event-card-chevron"></i>' +
      "</a>"
    );
  }

  // Pill links that jump to later month sections. The first month is always
  // in view already, so it gets no link; the nav only appears once there are
  // at least three months. Labels show the year only once it differs from
  // the first month's.
  function renderMonthNav(months) {
    if (months.length < 3) return "";
    var firstYear = months[0].slice(0, 4);
    var links = months.slice(1).map(function (month) {
      var p = month.split("-");
      var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, 1);
      var opts = month.slice(0, 4) === firstYear ? { month: "short" } : { month: "short", year: "numeric" };
      return '<a href="#events-month-' + month + '" data-month-target="events-month-' + month + '">' + escapeHtml(fmt(d, opts)) + "</a>";
    });
    return (
      '<nav class="events-month-nav" aria-label="' + escapeHtml(i18n.events_jump || "Jump to month") + '">' +
        '<span class="events-month-nav-label" aria-hidden="true">' + escapeHtml(i18n.events_jump_label || "Jump to") + "</span>" +
        links.join("") +
      "</nav>"
    );
  }

  function renderEmpty(code) {
    return (
      '<div class="empty-state">' +
        '<div class="empty-state-icon"><i data-lucide="calendar-x"></i></div>' +
        '<p class="empty-state-title">' + escapeHtml(i18n.events_none || "No upcoming events listed here yet.") + "</p>" +
        '<p class="empty-state-hint">' + escapeHtml(i18n.events_none_hint || "") + "</p>" +
        '<a href="' + contributeUrl() + '" target="_blank" rel="noopener" class="empty-state-cta">' +
          '<i data-lucide="plus"></i><span>' + escapeHtml(i18n.events_add || "Add an event") + "</span>" +
        "</a>" +
      "</div>"
    );
  }

  // ─── Month grid calendar ───
  //
  // Day arithmetic uses UTC day numbers so DST changes never shift a cell.
  // Each week row is a CSS grid: day cells span every row as the clickable
  // background, the day number sits in row 1, event bars take one lane row
  // each (CAL_LANES of them, matching the lane rows in _events.scss), and the
  // "+N more" overflow sits in the last row.
  var CAL_LANES = 3;
  var SUNDAY_START = { US: true, CA: true, BR: true };
  var cal = { code: null, month: null, selected: null, events: [] };

  function isoToDay(iso) {
    var p = String(iso).split("-");
    return Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10)) / 864e5;
  }

  function dayToIso(n) {
    return new Date(n * 864e5).toISOString().slice(0, 10);
  }

  function shiftMonth(yyyymm, delta) {
    var p = yyyymm.split("-");
    var d = new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1 + delta, 1));
    return d.toISOString().slice(0, 7);
  }

  function eventsOnDay(day) {
    return cal.events.filter(function (x) { return x.s <= day && x.e >= day; });
  }

  // Matches the phone breakpoint in _events.scss ($bp-md - 1px).
  var phoneQuery = window.matchMedia("(max-width: 767px)");

  function renderCalendar() {
    var el = document.getElementById("events-calendar");
    if (!el) return;
    if (!cal.events.length) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    el.hidden = false;

    var today = isoToDay(todayIso());
    var thisMonth = todayIso().slice(0, 7);
    var minMonth = cal.events[0].ev.start_date.slice(0, 7);
    var maxMonth = thisMonth;
    cal.events.forEach(function (x) {
      var m = dayToIso(x.e).slice(0, 7);
      if (m > maxMonth) maxMonth = m;
    });
    if (thisMonth < minMonth) minMonth = thisMonth;

    var p = cal.month.split("-");
    var y = parseInt(p[0], 10);
    var mo = parseInt(p[1], 10) - 1;
    var first = Date.UTC(y, mo, 1) / 864e5;
    var last = Date.UTC(y, mo + 1, 0) / 864e5;
    var sundayStart = !!SUNDAY_START[cal.code];
    var dow = new Date(first * 864e5).getUTCDay();
    var gridStart = first - (sundayStart ? dow : (dow + 6) % 7);
    var weeks = Math.ceil((last - gridStart + 1) / 7);
    var compact = phoneQuery.matches;

    var html =
      '<div class="cal-head">' +
        '<h2 class="cal-title">' + escapeHtml(formatMonthHeading(cal.month)) + "</h2>" +
        '<div class="cal-controls">' +
          '<button type="button" class="cal-today" data-cal-nav="today"' + (cal.month === thisMonth ? " disabled" : "") + ">" +
            escapeHtml(i18n.events_cal_today || "Today") + "</button>" +
          '<button type="button" class="cal-arrow" data-cal-nav="-1" aria-label="' + escapeHtml(i18n.events_cal_prev || "Previous month") + '"' + (cal.month <= minMonth ? " disabled" : "") + '><i data-lucide="chevron-left"></i></button>' +
          '<button type="button" class="cal-arrow" data-cal-nav="1" aria-label="' + escapeHtml(i18n.events_cal_next || "Next month") + '"' + (cal.month >= maxMonth ? " disabled" : "") + '><i data-lucide="chevron-right"></i></button>' +
        "</div>" +
      "</div>";

    // 1 Jan 2024 was a Monday, 7 Jan 2024 a Sunday.
    html += '<div class="cal-weekdays" aria-hidden="true">';
    for (var w = 0; w < 7; w++) {
      var wd = new Date(2024, 0, (sundayStart ? 7 : 1) + w);
      html += '<span><span class="cal-wd-long">' + escapeHtml(fmtCapitalised(wd, { weekday: "short" })) + '</span><span class="cal-wd-short">' + escapeHtml(fmtCapitalised(wd, { weekday: "narrow" })) + "</span></span>";
    }
    html += "</div>";

    html += '<div class="cal-grid">';
    for (var wk = 0; wk < weeks; wk++) {
      var ws = gridStart + wk * 7;
      var we = ws + 6;
      var counts = [0, 0, 0, 0, 0, 0, 0];
      var hidden = [0, 0, 0, 0, 0, 0, 0];
      var laneEnds = [];
      var bars = "";

      cal.events.forEach(function (x) {
        if (x.s > we || x.e < ws) return;
        var c0 = Math.max(x.s, ws) - ws;
        var c1 = Math.min(x.e, we) - ws;
        var c;
        for (c = c0; c <= c1; c++) counts[c]++;
        var lane = 0;
        while (laneEnds[lane] !== undefined && laneEnds[lane] >= c0) lane++;
        laneEnds[lane] = c1;
        if (lane >= CAL_LANES) {
          for (c = c0; c <= c1; c++) hidden[c]++;
          return;
        }
        var cls = "cal-bar";
        if (x.e < today) cls += " cal-bar-past";
        if (x.s < ws) cls += " cal-bar-cont-l";
        if (x.e > we) cls += " cal-bar-cont-r";
        var place = ' style="grid-column:' + (c0 + 1) + " / span " + (c1 - c0 + 1) + ";grid-row:" + (lane + 2) + '"';
        // Phone bars are 4px strips under the day buttons, which open a panel
        // listing that day's events, so they stay out of the tab order.
        bars += compact
          ? '<span class="' + cls + '" aria-hidden="true"' + place + "></span>"
          : '<a class="' + cls + '" href="' + escapeHtml(localiseUrl(x.ev.url)) + '" title="' + escapeHtml(x.ev.name) + '"' +
            place + ">" + escapeHtml(x.ev.name) + "</a>";
      });

      html += '<div class="cal-week">';
      for (var i = 0; i < 7; i++) {
        var d = ws + i;
        var iso = dayToIso(d);
        var cls = "cal-day";
        if (iso.slice(0, 7) !== cal.month) cls += " cal-day-out";
        if (d < today) cls += " cal-day-past";
        if (d === today) cls += " cal-day-today";
        if (cal.selected === iso) cls += " cal-day-selected";
        var col = ' style="grid-column:' + (i + 1) + '"';
        if (counts[i]) {
          var label = fmt(parseIso(iso), { weekday: "long", day: "numeric", month: "long" }) + ", " + counts[i];
          html += '<button type="button" class="' + cls + '" data-day="' + iso + '" aria-pressed="' + (cal.selected === iso) + '" aria-label="' + escapeHtml(label) + '"' + col + "></button>";
        } else {
          html += '<div class="' + cls + '"' + col + "></div>";
        }
        html += '<span class="cal-num' + (d === today ? " cal-num-today" : "") + (iso.slice(0, 7) !== cal.month ? " cal-num-out" : "") + '"' + col + ">" + parseInt(iso.slice(8), 10) + "</span>";
        if (hidden[i]) {
          html += '<span class="cal-more"' + col + '><span class="cal-more-long">' +
            escapeHtml((i18n.events_cal_more || "+%N% more").replace("%N%", hidden[i])) +
            '</span><span class="cal-more-short">+' + hidden[i] + "</span></span>";
        }
      }
      html += bars + "</div>";
    }
    html += "</div>";

    if (cal.selected) {
      var sel = isoToDay(cal.selected);
      var onDay = eventsOnDay(sel);
      html +=
        '<div class="cal-panel">' +
          '<div class="cal-panel-head">' +
            '<h3 class="cal-panel-title">' + escapeHtml(fmt(parseIso(cal.selected), { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + "</h3>" +
            '<button type="button" class="cal-arrow" data-cal-close aria-label="' + escapeHtml(i18n.events_cal_close || "Close") + '"><i data-lucide="x"></i></button>' +
          "</div>" +
          '<div class="events-month-list">' + onDay.map(function (x) { return renderCard(x.ev, x.e < today); }).join("") + "</div>" +
        "</div>";
    }

    el.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  }

  function setCalendarEvents(code, scoped) {
    if (cal.code !== code) {
      cal.code = code;
      cal.month = todayIso().slice(0, 7);
      cal.selected = null;
    }
    // Longer events first among same-day starts so spans claim the top lanes.
    cal.events = scoped.map(function (ev) {
      return { ev: ev, s: isoToDay(ev.start_date), e: isoToDay(ev.end_date || ev.start_date) };
    }).sort(function (a, b) { return a.s - b.s || (b.e - b.s) - (a.e - a.s); });
    renderCalendar();
  }

  function initCalendarGrid() {
    var el = document.getElementById("events-calendar");
    if (!el) return;
    var onBreakpoint = function () { if (cal.events.length) renderCalendar(); };
    if (phoneQuery.addEventListener) phoneQuery.addEventListener("change", onBreakpoint);
    else if (phoneQuery.addListener) phoneQuery.addListener(onBreakpoint);
    // Rendering replaces the button that had focus.
    var focusDay = function (iso) {
      var btn = el.querySelector('[data-day="' + iso + '"]');
      if (btn) btn.focus({ preventScroll: true });
    };
    el.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target : null;
      if (!t) return;
      var nav = t.closest("[data-cal-nav]");
      if (nav) {
        var v = nav.getAttribute("data-cal-nav");
        cal.month = v === "today" ? todayIso().slice(0, 7) : shiftMonth(cal.month, parseInt(v, 10));
        cal.selected = null;
        renderCalendar();
        var again = el.querySelector('[data-cal-nav="' + v + '"]');
        if (again && !again.disabled) again.focus();
        return;
      }
      if (t.closest("[data-cal-close]")) {
        var closed = cal.selected;
        cal.selected = null;
        renderCalendar();
        focusDay(closed);
        return;
      }
      var day = t.closest("[data-day]");
      if (day) {
        var iso = day.getAttribute("data-day");
        cal.selected = cal.selected === iso ? null : iso;
        if (cal.selected && iso.slice(0, 7) !== cal.month) cal.month = iso.slice(0, 7);
        renderCalendar();
        focusDay(iso);
        var panel = el.querySelector(".cal-panel");
        if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  function render(code) {
    var container = document.getElementById("events-list");
    if (!container) return;

    var countryEl = document.getElementById("events-country");
    if (countryEl) countryEl.textContent = countryLabel(code);

    var today = todayIso();
    var scoped = ALL_EVENTS.filter(function (ev) { return ev.country === code; });
    scoped.sort(function (a, b) { return a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0; });

    setCalendarEvents(code, scoped);

    var upcoming = [];
    var past = [];
    scoped.forEach(function (ev) {
      ((ev.end_date || ev.start_date) < today ? past : upcoming).push(ev);
    });

    var html = "";
    if (upcoming.length === 0) {
      html += renderEmpty(code);
    } else {
      var months = [];
      var currentMonth = null;
      upcoming.forEach(function (ev) {
        var month = ev.start_date.slice(0, 7);
        if (month !== currentMonth) {
          if (currentMonth !== null) html += "</div></section>";
          currentMonth = month;
          months.push(month);
          html += '<section class="events-month" id="events-month-' + month + '"><h2 class="events-month-heading">' + escapeHtml(formatMonthHeading(month)) + '</h2><div class="events-month-list">';
        }
        html += renderCard(ev, false);
      });
      html += "</div></section>";
      html = renderMonthNav(months) + html;
    }

    if (past.length > 0) {
      past.reverse();
      html +=
        '<details class="events-past">' +
          "<summary>" + escapeHtml(i18n.events_past || "Past events") + " (" + past.length + ")</summary>" +
          '<div class="events-month-list">' + past.map(function (ev) { return renderCard(ev, true); }).join("") + "</div>" +
        "</details>";
    }

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  }

  function removeLoading() {
    var el = document.getElementById("events-loading");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function initCalendar() {
    var container = document.getElementById("events-list");
    if (!container) return;
    initCalendarGrid();

    // Delegated so the links keep working across country-change re-renders.
    container.addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest("[data-month-target]") : null;
      if (!link) return;
      var target = document.getElementById(link.getAttribute("data-month-target"));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    fetch(baseurl + "/api/events.json")
      .then(function (res) { return res.json(); })
      .then(function (events) {
        ALL_EVENTS = events || [];
        removeLoading();
        render(getActiveCode());
        if (window.GameClubCountry && window.GameClubCountry.onChange) {
          window.GameClubCountry.onChange(function (profile) {
            if (profile && profile.code) render(profile.code);
          });
          // Apply a country that async geo-detection resolved before the
          // listener was registered.
          render(getActiveCode());
        }
      })
      .catch(function (err) {
        console.error("Failed to load events:", err);
        removeLoading();
        container.innerHTML = renderEmpty(getActiveCode());
        if (window.lucide) lucide.createIcons();
      });
  }

  // DTEND is exclusive for all-day events, so it's the day after the end date.
  function initIcsLink() {
    var el = document.querySelector("[data-event-ics]");
    if (!el || !window.Blob || !window.URL || !URL.createObjectURL) return;

    function icsText(s) {
      return (s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
    }

    el.addEventListener("click", function (e) {
      e.preventDefault();
      var start = el.getAttribute("data-start");
      var end = el.getAttribute("data-end") || start;
      var p = end.split("-");
      var endEx = new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10) + 1))
        .toISOString().slice(0, 10);
      var slug = window.location.pathname.replace(/\/$/, "").split("/").pop() || "event";
      var ics =
        "BEGIN:VCALENDAR\r\n" +
        "VERSION:2.0\r\n" +
        "PRODID:-//boardgameclubs.org//EN\r\n" +
        "BEGIN:VEVENT\r\n" +
        "UID:" + slug + "@boardgameclubs.org\r\n" +
        "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z\r\n" +
        "DTSTART;VALUE=DATE:" + start.replace(/-/g, "") + "\r\n" +
        "DTEND;VALUE=DATE:" + endEx.replace(/-/g, "") + "\r\n" +
        "SUMMARY:" + icsText(el.getAttribute("data-name")) + "\r\n" +
        "LOCATION:" + icsText(el.getAttribute("data-location")) + "\r\n" +
        "URL:" + window.location.href.split("#")[0] + "\r\n" +
        "END:VEVENT\r\n" +
        "END:VCALENDAR\r\n";
      var blobUrl = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
      var a = document.createElement("a");
      a.href = blobUrl;
      a.download = slug + ".ics";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(blobUrl); }, 1000);
    });
  }

  function boot() {
    localiseDateSpans();
    initIcsLink();
    initCalendar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.GameClubEvents = {
    formatDateRange: formatDateRange,
    localiseUrl: localiseUrl
  };
})();
