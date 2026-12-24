(function () {
  "use strict";

  // Resolves and manages the active country, separate from the page language.
  // The active country drives the dataset, map centre, units and postcode
  // service. Resolution order: ?country= URL param, then localStorage, then
  // the page default.
  //
  // Other modules subscribe via GameClubCountry.onChange(cb); callbacks fire
  // with the new country profile object.

  var STORAGE_KEY = "gameclub.country";
  var URL_PARAM = "country";

  function getCountries() {
    return window.GameClubCountries || {};
  }

  function getProfile(code) {
    var countries = getCountries();
    var key = (code || "").toLowerCase();
    if (countries[key]) return countries[key];
    for (var k in countries) {
      if (countries[k] && countries[k].code === code) return countries[k];
    }
    return null;
  }

  // Map a few legacy/intuitive aliases to canonical codes (UK → GB).
  function canonicalise(code) {
    if (!code) return code;
    var up = code.toUpperCase();
    if (up === "UK") return "GB";
    return up;
  }

  function readUrlCode() {
    var params = new URLSearchParams(window.location.search);
    var c = canonicalise(params.get(URL_PARAM) || "");
    return c || null;
  }

  function readStoredCode() {
    try {
      var c = canonicalise(localStorage.getItem(STORAGE_KEY) || "");
      return c || null;
    } catch (e) {
      return null;
    }
  }

  function writeStoredCode(code) {
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) {}
  }

  // Always replaces the history entry: nothing restores a page to an earlier
  // country, so a pushed entry would only make Back look broken.
  function writeUrlCode(code) {
    var params = new URLSearchParams(window.location.search);
    var defaultCode = canonicalise((window.GameClub && window.GameClub.defaultCountryCode) || "GB");
    // Only drop the param when a param-less URL would resolve to the same
    // country anyway. On English pages localStorage outranks the page
    // default, so if a different saved choice exists (e.g. DE saved,
    // postcode-switched to GB with persist:false) the param must stay or
    // reload/back would silently revert to the saved country. Localised
    // and club pages ignore localStorage (see resolveInitial), so only
    // the default matters there.
    var pageLang = (window.GameClub && window.GameClub.language) || "en";
    var countryImplied = !!(window.GameClub && window.GameClub.countryImplied);
    var storedCode = (pageLang === "en" && !countryImplied) ? readStoredCode() : null;
    if (code === defaultCode && (!storedCode || storedCode === code)) {
      params.delete(URL_PARAM);
    } else {
      params.set(URL_PARAM, code);
    }
    var qs = params.toString();
    var newUrl = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash;
    // app.js keeps the location pin in history.state.
    history.replaceState(history.state, "", newUrl);
  }

  var resolvedFromExplicitSignal = false;

  function resolveInitial() {
    var defaultCode = canonicalise((window.GameClub && window.GameClub.defaultCountryCode) || "GB");
    var fromUrl = readUrlCode();
    if (fromUrl && getProfile(fromUrl)) { resolvedFromExplicitSignal = true; return fromUrl; }
    // On a localised page (/de/, /it/, …) the URL implies the country choice,
    // and a club page implies its club's country; either way any prior
    // localStorage selection is ignored in favour of the page default.
    // The English root falls back to localStorage as before.
    var pageLang = (window.GameClub && window.GameClub.language) || "en";
    var countryImplied = !!(window.GameClub && window.GameClub.countryImplied);
    if (pageLang !== "en" || countryImplied) { resolvedFromExplicitSignal = true; return defaultCode; }
    var fromStorage = readStoredCode();
    if (fromStorage && getProfile(fromStorage)) { resolvedFromExplicitSignal = true; return fromStorage; }
    return defaultCode;
  }

  // First-load IP geolocation for a fresh visitor with no explicit country
  // signal. Never blocks first paint, and only re-scopes if we support the
  // detected country. When detection fails or lands on a country we don't
  // cover, we ask the map to frame the whole world rather than leaving the
  // visitor parked on an arbitrary page default they never chose.
  var GEO_ENDPOINT = "https://ipapi.co/json/";

  // Subscribers (the map) that want to fall back to a global view when we
  // can't place a no-signal visitor in a supported country.
  var worldViewListeners = [];
  // Latch: IP detection can resolve before app.js registers its listener, so
  // remember a pending request and replay it to late subscribers.
  var worldViewRequested = false;

  function onWorldView(cb) {
    worldViewListeners.push(cb);
    if (worldViewRequested) {
      try { cb(); } catch (e) { console.error(e); }
    }
    return function unsubscribe() {
      var idx = worldViewListeners.indexOf(cb);
      if (idx !== -1) worldViewListeners.splice(idx, 1);
    };
  }

  function requestWorldView() {
    // Only meaningful for a visitor who gave us no explicit country signal;
    // anyone who picked a country (URL, storage, localised page) keeps it.
    if (resolvedFromExplicitSignal) return;
    worldViewRequested = true;
    for (var i = 0; i < worldViewListeners.length; i++) {
      try { worldViewListeners[i](); } catch (e) { console.error(e); }
    }
  }

  function maybeDetectCountry() {
    if (resolvedFromExplicitSignal) return;
    if (!window.fetch) { requestWorldView(); return; }
    fetch(GEO_ENDPOINT)
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (resolvedFromExplicitSignal) return;
        var code = data ? canonicalise(data.country_code || data.country || "") : "";
        // No usable country, or one we don't cover: show the whole globe.
        if (!code || !getProfile(code)) { requestWorldView(); return; }
        if (code === activeCode) return;
        setActive(code, { persist: false, detected: true });
      })
      .catch(function () { requestWorldView(); });
  }

  var activeCode = null;
  var listeners = [];

  function notify(profile, meta) {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](profile, meta || {}); } catch (e) { console.error(e); }
    }
  }

  // options.persist: false keeps the visitor's saved choice as it is.
  // options.detected: true marks an IP guess; anything else is the visitor's
  // own choice, even of the country already active, and outranks the guess.
  function setActive(code, options) {
    options = options || {};
    var profile = getProfile(code);
    if (!profile) return;
    if (!options.detected) resolvedFromExplicitSignal = true;
    if (options.persist !== false) {
      writeStoredCode(profile.code);
    }
    if (profile.code === activeCode) return;
    activeCode = profile.code;
    writeUrlCode(profile.code);
    updateNavLabel(profile);
    notify(profile, options);
  }

  function getActive() {
    if (!activeCode) activeCode = resolveInitial();
    return getProfile(activeCode);
  }

  function getActiveCode() {
    if (!activeCode) activeCode = resolveInitial();
    return activeCode;
  }

  function onChange(cb) {
    listeners.push(cb);
    return function unsubscribe() {
      var idx = listeners.indexOf(cb);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  // ── Nav dropdown wiring ──────────────────────────────────────────────

  // Short ISO-style label shown in the nav chip ("GB", "DE").
  function getCountryShortLabel(code) {
    var profile = getProfile(code);
    if (profile && profile.code) return profile.code;
    return code;
  }

  // Full human-readable label for tooltips / fallbacks.
  function getCountryLabel(code) {
    var i18n = window.GameClubI18n || {};
    var lang = (window.GameClub && window.GameClub.language) || "en";
    var key = "country_" + code.toLowerCase();
    if (i18n[key]) return i18n[key];
    var profile = getProfile(code);
    if (profile) {
      return profile["name_" + lang] || profile.name_en || profile.code;
    }
    return code;
  }

  function updateNavLabel(profile) {
    var el = document.getElementById("nav-country-current");
    if (el && profile) {
      el.textContent = getCountryShortLabel(profile.code);
    }
    var options = document.querySelectorAll(".nav-country-option");
    for (var i = 0; i < options.length; i++) {
      var opt = options[i];
      var isActive = opt.getAttribute("data-country") === profile.code;
      opt.classList.toggle("is-active", isActive);
    }
    updateNavLinks(profile);
  }

  // Localised pages ignore the saved country (see resolveInitial), so their
  // site links have to carry one that differs from the language's default.
  function updateNavLinks(profile) {
    var config = window.GameClub || {};
    if ((config.language || "en") === "en") return;
    // On a club or event page the default is the listing's country, not the
    // language's.
    var isDefault = !config.countryImplied && profile.code === config.defaultCountryCode;
    var links = document.querySelectorAll(".nav-menu a, .site-brand-wrap a, .footer-links a");
    for (var i = 0; i < links.length; i++) {
      var path = links[i].getAttribute("href").split("?")[0];
      if (path.charAt(0) !== "/") continue;
      links[i].setAttribute("href", isDefault ? path : path + "?" + URL_PARAM + "=" + profile.code);
    }
  }

  // Close any other open nav menu/dropdown before opening this one, so only
  // one is ever open at a time on mobile.
  function closeOtherMenus(keep) {
    if (keep !== "country") {
      var country = document.getElementById("nav-country");
      var countryToggle = document.getElementById("nav-country-toggle");
      if (country) country.classList.remove("is-open");
      if (countryToggle) countryToggle.setAttribute("aria-expanded", "false");
    }
    if (keep !== "burger") {
      var menu = document.getElementById("nav-menu");
      var burger = document.getElementById("nav-burger");
      if (menu) menu.classList.remove("is-open");
      if (burger) burger.setAttribute("aria-expanded", "false");
    }
  }

  function wireNav() {
    var container = document.getElementById("nav-country");
    if (!container) return;
    var toggle = document.getElementById("nav-country-toggle");
    var options = container.querySelectorAll(".nav-country-option");

    if (toggle) {
      toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        var isOpen = container.classList.toggle("is-open");
        if (isOpen) closeOtherMenus("country");
        toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    }

    for (var i = 0; i < options.length; i++) {
      options[i].addEventListener("click", function () {
        var code = this.getAttribute("data-country");
        container.classList.remove("is-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
        setActive(code);
      });
    }

    document.addEventListener("click", function (e) {
      if (!container.contains(e.target)) {
        container.classList.remove("is-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }
    });

    var active = getActive();
    if (active) updateNavLabel(active);
  }

  // ── Burger menu wiring ───────────────────────────────────────────────
  // Mobile-only dropdown holding the nav links, Add CTA and GitHub link.
  // The panel and burger are always in the DOM; CSS only shows them below
  // $bp-md. Toggling .is-open here does nothing on desktop, where the panel
  // is laid out inline anyway.

  function wireBurger() {
    var burger = document.getElementById("nav-burger");
    var menu = document.getElementById("nav-menu");
    if (!burger || !menu) return;

    function close() {
      menu.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    }

    burger.addEventListener("click", function (e) {
      e.stopPropagation();
      var isOpen = menu.classList.toggle("is-open");
      if (isOpen) closeOtherMenus("burger");
      burger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    // Close when a menu item is chosen (links navigate, but the panel should
    // not linger if the target is the current page or opens in a new tab).
    var links = menu.querySelectorAll("a");
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener("click", close);
    }

    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target) && e.target !== burger && !burger.contains(e.target)) {
        close();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  // ── Language banner ──────────────────────────────────────────────────
  // Suggests a localised site to browsers whose preferred language matches
  // one of our non-English locales, when they land on a different locale.
  // A dismiss persists in localStorage. We don't auto-redirect, since
  // bilingual users may genuinely prefer the English UI.

  var BANNER_DISMISS_KEY = "gameclub.lang_banner_dismissed";
  var BANNER_LOCALES = [
    { code: "de", path: "/de/", hreflang: "de-DE" },
    { code: "it", path: "/it/", hreflang: "it-IT" },
    { code: "fr", path: "/fr/", hreflang: "fr-FR" },
    { code: "es", path: "/es/", hreflang: "es-ES" },
    { code: "pl", path: "/pl/", hreflang: "pl-PL" }
  ];

  // Returns the locale entry matching the highest-priority browser language
  // that is in BANNER_LOCALES, or null. Skips the user's current page lang.
  function detectBannerLocale(currentPageLang) {
    var langs = [];
    if (navigator.languages && navigator.languages.length) {
      langs = navigator.languages;
    } else if (navigator.language) {
      langs = [navigator.language];
    }
    for (var i = 0; i < langs.length; i++) {
      var prefix = (langs[i] || "").toLowerCase().slice(0, 2);
      if (!prefix || prefix === currentPageLang) continue;
      for (var j = 0; j < BANNER_LOCALES.length; j++) {
        if (BANNER_LOCALES[j].code === prefix) return BANNER_LOCALES[j];
      }
    }
    return null;
  }

  function maybeShowLangBanner() {
    var pageLang = (window.GameClub && window.GameClub.language) || "en";
    var target = detectBannerLocale(pageLang);
    if (!target) return;
    if (window.location.pathname.indexOf(target.path) === 0) return;
    try {
      if (localStorage.getItem(BANNER_DISMISS_KEY) === "1") return;
    } catch (e) {}

    var i18n = window.GameClubI18n || {};
    var label = i18n["lang_banner_" + target.code];
    if (!label) return;
    var dismiss = i18n.lang_banner_dismiss || "Dismiss";

    var bar = document.createElement("div");
    bar.className = "lang-banner";
    bar.setAttribute("role", "complementary");
    bar.innerHTML =
      '<a class="lang-banner-link"></a>' +
      '<button type="button" class="lang-banner-dismiss" aria-label=""></button>';
    var link = bar.querySelector(".lang-banner-link");
    link.setAttribute("href", target.path);
    link.setAttribute("hreflang", target.hreflang);
    link.textContent = label;
    bar.querySelector(".lang-banner-dismiss").textContent = "×";
    bar.querySelector(".lang-banner-dismiss").setAttribute("aria-label", dismiss);
    bar.querySelector(".lang-banner-dismiss").addEventListener("click", function () {
      try { localStorage.setItem(BANNER_DISMISS_KEY, "1"); } catch (e) {}
      bar.remove();
      window.removeEventListener("resize", syncHeight);
      syncHeight();
    });
    document.body.insertBefore(bar, document.body.firstChild);

    // The home page is sized to the viewport, so its layout needs to know how
    // much of it the banner takes (see .home-layout in _layout.scss).
    function syncHeight() {
      document.documentElement.style.setProperty("--lang-banner-height", bar.offsetHeight + "px");
      if (window.GameClubMap) window.GameClubMap.invalidateSize();
    }
    window.addEventListener("resize", syncHeight);
    syncHeight();
  }

  // ── Public API ───────────────────────────────────────────────────────

  window.GameClubCountry = {
    getActive: getActive,
    getActiveCode: getActiveCode,
    getProfile: getProfile,
    setActive: setActive,
    onChange: onChange,
    onWorldView: onWorldView,
    getCountryLabel: getCountryLabel
  };

  function bootstrap() {
    activeCode = resolveInitial();
    // Ensure URL reflects the resolved code (so a localStorage-resolved
    // choice gets a ?country= param for bookmarking).
    writeUrlCode(activeCode);
    wireNav();
    wireBurger();
    maybeShowLangBanner();
    maybeDetectCountry();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
