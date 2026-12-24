(function () {
  "use strict";

  var GameClubLocation = {
    input: null,
    suggestions: null,
    pill: null,
    pillLabel: null,
    clearBtn: null,
    locateBtn: null,
    debounceTimer: null,
    onLocationSet: null,
    onLocationClear: null,
    countryAt: null,
    // Bumped when the query changes or the dropdown is dismissed, so a slow
    // reply for an earlier query can't replace the current suggestions.
    lookupSeq: 0,
    // Likewise for the pin: only the latest pick or locate click may set it.
    pickSeq: 0,
    activeLabel: null,

    // Country-driven; populated by setCountry().
    postcodeRegex: /^[A-Z]{1,2}\d/i,
    postcodeService: "postcodes_io",
    geocodeCountryCode: "GB",

    // countryAt(lat, lng) returns the country code to browse for a device
    // position.
    init: function (onLocationSet, onLocationClear, countryAt) {
      this.onLocationSet = onLocationSet;
      this.onLocationClear = onLocationClear;
      this.countryAt = countryAt;

      var profile = (window.GameClubCountry && window.GameClubCountry.getActive()) || {};
      this.setCountry(profile);

      this.input = document.getElementById("search-input");
      this.suggestions = document.getElementById("location-suggestions");
      this.pill = document.getElementById("location-pill");
      this.pillLabel = document.getElementById("location-pill-label");
      this.clearBtn = document.getElementById("location-clear");
      this.locateBtn = document.getElementById("locate-btn");

      if (!this.input) return this;

      this.bindEvents();
      return this;
    },

    setCountry: function (profile) {
      if (!profile) return;
      if (profile.postcode) {
        if (profile.postcode.regex) {
          try {
            this.postcodeRegex = new RegExp(profile.postcode.regex, "i");
          } catch (e) {}
        }
        if (profile.postcode.service) {
          this.postcodeService = profile.postcode.service;
        }
      }
      if (profile.geocode_country_code) {
        this.geocodeCountryCode = profile.geocode_country_code;
      }
    },

    // postcode.regex may accept a partial code (GB's does, for prefix
    // autocomplete); postcode.full_regex then recognises a complete one.
    matchesPostcode: function (profile, query, complete) {
      var postcode = (profile && profile.postcode) || {};
      var pattern = (complete && postcode.full_regex) || postcode.regex;
      return !!pattern && new RegExp(pattern, "i").test(query);
    },

    // Given a user-typed string, return the country profiles whose postcode
    // regex matches it. Postcode formats aren't unique (a 5-digit US ZIP is
    // also a valid DE/IT/FR/ES/... code), so:
    // - if the active country's format matches, return only the active
    //   profile: a valid local code must never switch the country;
    // - otherwise return every country it is a complete code in. One match →
    //   the caller auto-switches (e.g. a UK user typing a Canadian code).
    //   Several → the caller looks the code up in all of them and lets the
    //   user pick;
    // - a partial code only ever counts for the active country, or "K1" on
    //   the way to a Canadian "K1A 0B1" would switch to the UK.
    detectCountriesFromQuery: function (query) {
      var countries = window.GameClubCountries || {};
      var activeCode = window.GameClubCountry &&
        window.GameClubCountry.getActiveCode &&
        window.GameClubCountry.getActiveCode();
      var active = activeCode && countries[activeCode.toLowerCase()];
      if (this.matchesPostcode(active, query, true)) return [active];
      var matches = [];
      for (var k in countries) {
        if (this.matchesPostcode(countries[k], query, true)) matches.push(countries[k]);
      }
      if (matches.length === 0 && this.matchesPostcode(active, query)) return [active];
      return matches;
    },

    bindInputEvents: function (input, suggestionsEl) {
      var self = this;
      if (!input || !suggestionsEl) return;

      input.addEventListener("input", function () {
        self.cancelLookup();
        var query = input.value.trim();
        if (query.length < 2) {
          self.hideSuggestionsEl(suggestionsEl);
          return;
        }

        var profiles = self.detectCountriesFromQuery(query);

        // Nominatim's usage policy forbids autocomplete, so place names are
        // only looked up when the visitor asks for it (this option or Enter).
        if (profiles.length === 0) {
          if (self.isPlaceLikeQuery(query)) {
            self.showPlaceSearchIn(query, suggestionsEl, input);
          } else {
            self.hideSuggestionsEl(suggestionsEl);
          }
          return;
        }

        self.showLoadingIn(suggestionsEl);

        // Unambiguous foreign postcode: switch country. The country-change
        // callback in app.js re-initialises us with the new profile, so the
        // lookup then runs against the new service. An ambiguous format
        // (shared by several countries) doesn't switch; we look it up
        // everywhere it could be and the picked suggestion decides.
        var single = profiles.length === 1 ? profiles[0] : null;
        var isForeign = single && window.GameClubCountry &&
          single.code !== window.GameClubCountry.getActiveCode();
        // Nominatim allows ~1 request a second.
        var delay = single && single.postcode.service === "postcodes_io" ? 300 : 1100;
        self.debounceTimer = setTimeout(function () {
          if (!single) {
            self.fetchPostcodeMulti(query, profiles, suggestionsEl);
            return;
          }
          if (isForeign) {
            // Not persisted: don't clobber the user's saved choice.
            window.GameClubCountry.setActive(single.code, { persist: false });
          }
          self.fetchSuggestionsFor(query, suggestionsEl);
        }, delay);
      });

      input.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          self.cancelLookup();
          self.hideSuggestionsEl(suggestionsEl);
          return;
        }
        if (e.key === "Enter") {
          var query = input.value.trim();
          if (!query) return;
          var firstBtn = suggestionsEl.querySelector(".location-suggestion");
          if (firstBtn) {
            e.preventDefault();
            firstBtn.click();
            return;
          }
          if (suggestionsEl.querySelector(".location-suggestion-loading")) return;
          // The dropdown was dismissed: Enter still searches for the place.
          if (self.detectCountriesFromQuery(query).length === 0 && self.isPlaceLikeQuery(query)) {
            e.preventDefault();
            self.searchPlace(query, suggestionsEl, input);
          }
        }
      });

      document.addEventListener("click", function (e) {
        if (
          suggestionsEl &&
          !input.contains(e.target) &&
          !suggestionsEl.contains(e.target)
        ) {
          self.cancelLookup();
          self.hideSuggestionsEl(suggestionsEl);
        }
      });
    },

    bindEvents: function () {
      var self = this;

      this.bindInputEvents(this.input, this.suggestions);

      if (this.clearBtn) {
        this.clearBtn.addEventListener("click", function () {
          self.clearLocation();
        });
      }

      if (this.locateBtn) {
        this.locateBtn.addEventListener("click", function () {
          self.geolocate();
        });
      }
    },

    cancelLookup: function () {
      clearTimeout(this.debounceTimer);
      this.lookupSeq++;
    },

    // Fetch `url` and show what toSuggestions() makes of the reply, unless a
    // newer query has replaced this one in the meantime.
    lookup: function (url, toSuggestions, suggestionsEl) {
      var self = this;
      var seq = ++this.lookupSeq;
      fetch(url, {
        headers: { "Accept": "application/json" }
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (seq !== self.lookupSeq) return;
          var suggestions = toSuggestions(data);
          if (suggestions.length > 0) {
            self.showSuggestionsIn(suggestions, suggestionsEl);
            return;
          }
          self.hideSuggestionsEl(suggestionsEl);
        })
        .catch(function () {
          if (seq === self.lookupSeq) self.hideSuggestionsEl(suggestionsEl);
        });
    },

    fetchSuggestionsFor: function (query, suggestionsEl) {
      if (this.postcodeService === "nominatim") {
        this.fetchNominatim(query, suggestionsEl);
      } else {
        this.fetchPostcodesIo(query, suggestionsEl);
      }
    },

    // A postcode format shared by several countries (none of them the active
    // one): look it up in all of them at once and label each hit with its
    // country. Picking a suggestion switches the active country via the
    // countryCode handling in selectSuggestion.
    fetchPostcodeMulti: function (query, profiles, suggestionsEl) {
      var codes = [];
      for (var i = 0; i < profiles.length; i++) {
        var c = profiles[i].geocode_country_code || profiles[i].code;
        if (c) codes.push(c.toLowerCase());
      }
      var url = "https://nominatim.openstreetmap.org/search" +
        "?postalcode=" + encodeURIComponent(query) +
        "&countrycodes=" + encodeURIComponent(codes.join(",")) +
        "&format=json&limit=8&addressdetails=1";
      this.lookup(url, function (results) {
        var seen = {};
        var suggestions = [];
        for (var i = 0; i < results.length; i++) {
          var r = results[i];
          var lat = parseFloat(r.lat);
          var lng = parseFloat(r.lon);
          if (isNaN(lat) || isNaN(lng)) continue;
          var addr = r.address || {};
          var country = (addr.country_code || "").toUpperCase();
          var place = addr.city || addr.town || addr.village ||
                      addr.municipality || addr.county || "";
          var label = query + (place ? " · " + place : "") +
                      (country ? " (" + country + ")" : "");
          if (seen[label]) continue;
          seen[label] = true;
          suggestions.push({ label: label, lat: lat, lng: lng, countryCode: country });
        }
        return suggestions;
      }, suggestionsEl);
    },

    fetchPostcodesIo: function (query, suggestionsEl) {
      var url = "https://api.postcodes.io/postcodes/" + encodeURIComponent(query) + "/autocomplete";
      this.lookup(url, function (data) {
        return (data.result || []).map(function (pc) {
          return { label: pc, lookup: pc };
        });
      }, suggestionsEl);
    },

    // Heuristic for a plausible place name: has a letter and is long enough
    // to be worth a geocoder hit. Avoids triggering on "1", "ab" and so on.
    isPlaceLikeQuery: function (query) {
      if (!query || query.length < 3) return false;
      return /[A-Za-zÀ-ÿ]/.test(query);
    },

    // Country codes (upper-case) we have datasets for. Used to filter
    // place-name results so we don't suggest cities with no clubs.
    supportedCountryCodes: function () {
      var codes = [];
      var countries = window.GameClubCountries || {};
      for (var k in countries) {
        if (countries[k] && countries[k].geocode_country_code) {
          codes.push(countries[k].geocode_country_code.toUpperCase());
        }
      }
      return codes;
    },

    searchPlace: function (query, suggestionsEl, input) {
      this.cancelLookup();
      // The option just clicked is about to be replaced; keep focus nearby.
      input.focus();
      this.hideSuggestionsEl(suggestionsEl);
      this.showLoadingIn(suggestionsEl);
      this.fetchPlaceName(query, suggestionsEl);
    },

    fetchPlaceName: function (query, suggestionsEl) {
      var self = this;
      // Nominatim rejects 'q' combined with structured filters like 'country',
      // so don't pre-filter by country; drop unsupported countries client-side
      // and let selection switch the active country if needed.
      var url = "https://nominatim.openstreetmap.org/search" +
        "?q=" + encodeURIComponent(query) +
        "&format=json&limit=8&addressdetails=1";
      this.lookup(url, function (results) {
        var supported = self.supportedCountryCodes();
        var seen = {};
        var suggestions = [];
        for (var i = 0; i < results.length; i++) {
          var r = results[i];
          var lat = parseFloat(r.lat);
          var lng = parseFloat(r.lon);
          if (isNaN(lat) || isNaN(lng)) continue;
          var addr = r.address || {};
          var country = (addr.country_code || "").toUpperCase();
          if (supported.length && supported.indexOf(country) === -1) continue;
          var place = addr.city || addr.town || addr.village ||
                      addr.municipality || addr.county || "";
          var region = addr.state || addr.region || "";
          var label = place || (r.display_name || "").split(",")[0];
          if (region && region !== label) label += ", " + region;
          if (country) label += " (" + country + ")";
          if (!label || seen[label]) continue;
          seen[label] = true;
          suggestions.push({ label: label, lat: lat, lng: lng, countryCode: country });
        }
        return suggestions;
      }, suggestionsEl);
    },

    fetchNominatim: function (query, suggestionsEl) {
      var url = "https://nominatim.openstreetmap.org/search" +
        "?postalcode=" + encodeURIComponent(query) +
        "&country=" + encodeURIComponent(this.geocodeCountryCode) +
        "&format=json&limit=5&addressdetails=1";
      this.lookup(url, function (results) {
        var seen = {};
        var suggestions = [];
        for (var i = 0; i < results.length; i++) {
          var r = results[i];
          var place = (r.address && (r.address.city || r.address.town ||
                        r.address.village || r.address.municipality)) || "";
          var label = query + (place ? " · " + place : "");
          if (seen[label]) continue;
          seen[label] = true;
          suggestions.push({ label: label, lat: parseFloat(r.lat), lng: parseFloat(r.lon) });
        }
        return suggestions;
      }, suggestionsEl);
    },

    showLoadingIn: function (suggestionsEl) {
      if (!suggestionsEl) return;
      if (suggestionsEl.querySelector(".location-suggestion-loading")) return;
      var i18n = window.GameClubI18n || {};
      suggestionsEl.innerHTML =
        '<div class="location-suggestion-loading" role="status" aria-live="polite">' +
          '<span class="location-spinner-ring"></span>' +
          '<span>' + this.escapeHtml(i18n.searching || "Searching…") + '</span>' +
        '</div>';
      suggestionsEl.classList.add("is-visible");
    },

    showSuggestionsIn: function (suggestions, suggestionsEl) {
      var self = this;
      this.showOptionsIn(suggestions.map(function (s) {
        return { label: s.label, icon: "map-pin", pick: function () { self.selectSuggestion(s); } };
      }), suggestionsEl);
    },

    showPlaceSearchIn: function (query, suggestionsEl, input) {
      var self = this;
      var i18n = window.GameClubI18n || {};
      var label = (i18n.search_places || "Find places matching “%QUERY%”")
        .replace("%QUERY%", function () { return query; });
      this.showOptionsIn([{
        label: label,
        icon: "search",
        pick: function () { self.searchPlace(query, suggestionsEl, input); }
      }], suggestionsEl);
    },

    showOptionsIn: function (options, suggestionsEl) {
      var self = this;
      suggestionsEl.innerHTML = options
        .map(function (o, i) {
          return '<button class="location-suggestion" type="button" data-idx="' + i + '">' +
            '<i data-lucide="' + o.icon + '" style="width:14px;height:14px;"></i>' +
            self.escapeHtml(o.label) + '</button>';
        })
        .join("");

      suggestionsEl.classList.add("is-visible");

      if (window.lucide) lucide.createIcons();

      var buttons = suggestionsEl.querySelectorAll(".location-suggestion");
      for (var i = 0; i < buttons.length; i++) {
        (function (idx) {
          buttons[idx].addEventListener("click", function (e) {
            // Picking re-renders the dropdown, so by the time the click got to
            // the document this button would look like it was outside it.
            e.stopPropagation();
            options[idx].pick();
          });
        })(i);
      }
    },

    hideSuggestionsEl: function (el) {
      if (!el) return;
      el.innerHTML = "";
      el.classList.remove("is-visible");
    },

    hideAllSuggestions: function () {
      this.hideSuggestionsEl(this.suggestions);
    },

    selectSuggestion: function (suggestion) {
      var self = this;
      if (this.input) this.input.value = "";
      this.cancelLookup();
      this.hideAllSuggestions();
      var seq = ++this.pickSeq;

      if (!suggestion.lookup) {
        this.placePin(suggestion.lat, suggestion.lng, suggestion.label, suggestion.countryCode);
        return;
      }

      fetch("https://api.postcodes.io/postcodes/" + encodeURIComponent(suggestion.lookup))
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (!data.result || seq !== self.pickSeq) return;
          self.placePin(data.result.latitude, data.result.longitude, suggestion.label);
        })
        .catch(function (err) {
          console.error("Failed to look up postcode:", err);
        });
    },

    // The country goes first: a country change drops a pin that lies outside
    // the new country. Setting it even when it is already active tells
    // GameClubCountry the visitor chose it, so a late IP lookup can't move them.
    placePin: function (lat, lng, label, countryCode, isDevice) {
      if (window.GameClubCountry) {
        window.GameClubCountry.setActive(
          countryCode || window.GameClubCountry.getActiveCode(),
          { persist: false }
        );
      }
      this.setActive(label);
      if (this.onLocationSet) this.onLocationSet(lat, lng, label, !!isDevice);
    },

    setLocateBtnsDisabled: function (disabled) {
      if (this.locateBtn) this.locateBtn.disabled = disabled;
    },

    geolocate: function () {
      var self = this;
      var i18n = window.GameClubI18n || {};

      if (!navigator.geolocation) {
        alert(i18n.geolocation_unsupported || "Geolocation is not supported by your browser.");
        return;
      }

      self.setLocateBtnsDisabled(true);
      var seq = ++self.pickSeq;

      navigator.geolocation.getCurrentPosition(
        function (pos) {
          var lat = pos.coords.latitude;
          var lng = pos.coords.longitude;
          self.setLocateBtnsDisabled(false);
          if (seq !== self.pickSeq) return;
          self.placePin(lat, lng, i18n.my_location || "My location",
            self.countryAt && self.countryAt(lat, lng), true);
        },
        function () {
          self.setLocateBtnsDisabled(false);
          alert(i18n.geolocation_failed || "Unable to retrieve your location.");
        }
      );
    },

    setActive: function (label) {
      this.activeLabel = label;
      if (this.pill) {
        this.pillLabel.textContent = label;
        this.pill.style.display = "";
      }
    },

    // opts are passed through to onLocationClear so programmatic callers
    // (e.g. dismissal when the map pans out of the country) can ask the
    // app not to re-fit the map.
    clearLocation: function (opts) {
      this.activeLabel = null;
      if (this.pill) {
        this.pill.style.display = "none";
      }
      if (this.onLocationClear) {
        this.onLocationClear(opts || {});
      }
    },

    getActiveLabel: function () {
      return this.activeLabel;
    },

    escapeHtml: function (text) {
      if (!text) return "";
      var div = document.createElement("div");
      div.appendChild(document.createTextNode(text));
      return div.innerHTML;
    },
  };

  window.GameClubLocation = GameClubLocation;
})();
