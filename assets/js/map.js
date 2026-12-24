(function () {
  "use strict";

  var typeColors = {
    "Board Games": "#ed8936",
    "RPG": "#8b5cf6",
    "Wargames": "#ef4444",
    "BOTC": "#ec4899",
    "TCG": "#3b82f6",
    "Events": "#0d9488"
  };

  var typeIcons = {
    "Board Games": '<rect width="12" height="12" x="2" y="10" rx="2" ry="2"/><path d="m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6"/><path d="M6 18h.01"/><path d="M10 14h.01"/><path d="M15 6h.01"/><path d="M18 9h.01"/>',
    "RPG": '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
    "Wargames": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    "BOTC": '<path d="m12.5 17-.5-1-.5 1h1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
    "TCG": '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    "Events": '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'
  };

  function getTypeColor(club) {
    var types = club.type || ["Board Games"];
    return typeColors[types[0]] || typeColors["Board Games"];
  }

  function getTypeIcon(club) {
    var types = club.type || ["Board Games"];
    return typeIcons[types[0]] || typeIcons["Board Games"];
  }

  var tilePalette = [
    ["#ffedd5", "#c2410c"],
    ["#fef3c7", "#b45309"],
    ["#ecfccb", "#4d7c0f"],
    ["#dcfce7", "#15803d"],
    ["#ccfbf1", "#0f766e"],
    ["#e0f2fe", "#0369a1"],
    ["#dbeafe", "#1d4ed8"],
    ["#ede9fe", "#6d28d9"],
    ["#fae8ff", "#a21caf"],
    ["#ffe4e6", "#be123c"],
    ["#e2e8f0", "#334155"]
  ];

  var initialsStopWords = {
    "the": 1, "a": 1, "an": 1, "of": 1, "and": 1, "for": 1, "at": 1, "in": 1,
    "de": 1, "der": 1, "die": 1, "das": 1, "den": 1, "des": 1, "du": 1,
    "la": 1, "le": 1, "les": 1, "el": 1, "los": 1, "las": 1, "del": 1,
    "di": 1, "da": 1, "il": 1, "lo": 1, "i": 1, "e": 1, "y": 1, "et": 1,
    "und": 1, "im": 1, "am": 1, "zum": 1, "zur": 1, "het": 1, "van": 1,
    "op": 1, "en": 1, "och": 1, "og": 1, "af": 1, "w": 1, "z": 1, "na": 1,
    "v": 1
  };

  // A character "is a letter" when it has case, which covers accented Latin,
  // Greek and Cyrillic without ES2018 Unicode property escapes.
  function firstLetter(word) {
    for (var i = 0; i < word.length; i++) {
      var c = word.charAt(i);
      if (c.toUpperCase() !== c.toLowerCase() || /[0-9]/.test(c)) return c.toUpperCase();
    }
    return "";
  }

  function clubInitials(name) {
    var words = (name || "").replace(/\([^)]*\)/g, " ").split(/[\s\/\-@.&+_]+/)
      .filter(function (w) { return w; });
    if (words.length === 1) {
      words = words[0].replace(/([a-z])([A-Z][a-z])/g, "$1 $2").split(" ");
    }
    var initials = "";
    for (var i = 0; i < words.length && initials.length < 2; i++) {
      var word = words[i].replace(/^[ldj]['’]/i, "");
      if (initialsStopWords[word.toLowerCase()]) continue;
      initials += firstLetter(word);
    }
    return initials || firstLetter(name || "") || "?";
  }

  function initialsTile(name, className) {
    var hash = 0;
    for (var i = 0; i < (name || "").length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    var colours = tilePalette[Math.abs(hash) % tilePalette.length];
    return '<div class="' + className + '" style="background:' + colours[0] + ';color:' + colours[1] + '" aria-hidden="true">' +
      clubInitials(name) + "</div>";
  }

  // "Tuesday, Sunday · Monthly" in the page language. Free-form frequencies
  // ("Monthly (first Saturday)") have no translation and show as written.
  function scheduleText(club) {
    var i18n = window.GameClubI18n || {};
    var dayNames = i18n.days || {};
    var frequencies = i18n.frequencies || {};
    var text = club.days.map(function (d) { return dayNames[d] || d; }).join(", ");
    if (club.frequency && club.frequency !== "Weekly") {
      text += " · " + (frequencies[club.frequency] || club.frequency);
    }
    return text;
  }

  function createPinIcon(color, iconSvg) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="31" height="46" viewBox="0 0 31 46">' +
      '<path d="M15.5 0C6.9 0 0 6.9 0 15.5C0 27.1 15.5 46 15.5 46S31 27.1 31 15.5C31 6.9 24.1 0 15.5 0z" fill="' + color + '"/>' +
      '<svg x="7" y="7" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + iconSvg + '</svg>' +
      '</svg>';
    return L.divIcon({
      html: svg,
      className: "map-pin-icon",
      iconSize: [31, 46],
      iconAnchor: [15, 46],
      popupAnchor: [1, -38]
    });
  }

  var pinIconCache = {};

  function pinIconFor(club) {
    var types = club.type || ["Board Games"];
    var key = typeIcons[types[0]] ? types[0] : "Board Games";
    if (!pinIconCache[key]) pinIconCache[key] = createPinIcon(getTypeColor(club), getTypeIcon(club));
    return pinIconCache[key];
  }

  var GameClubMap = {
    map: null,
    markers: null,
    tiles: null,
    firstTiles: null,
    markerMap: {},
    userMarker: null,

    init: function (countryProfile) {
      if (this.map) return this;
      var profile = countryProfile || (window.GameClubCountry && window.GameClubCountry.getActive()) || {};
      var center = profile.map_center || [53.8, -1.58];
      var zoom = profile.map_zoom || 9;

      // No tile fade: tiles show as soon as they load, so the first view
      // paints ~200ms sooner and the data fetch (gated on firstTiles below)
      // can't start before that paint.
      this.map = L.map("map", { worldCopyJump: true, fadeAnimation: false });
      // Open on the same framing fitToBounds() gives the country's clubs once
      // they load, so that later fit doesn't move the map and refetch tiles.
      var b = window.GameClubClubBounds && window.GameClubClubBounds[profile.code];
      if (b && b.n >= 3) {
        this.map.fitBounds([[b.south, b.west], [b.north, b.east]], { padding: [30, 30] });
      } else {
        this.map.setView(center, zoom);
      }

      // One tile host (preconnected in head.html) beats four: HTTP/2 multiplexes
      // tiles over a single connection instead of opening one per subdomain.
      // The URL template lives in home.html, which prefetches the first tiles.
      this.tiles = L.tileLayer(window.GameClubTileUrl, {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
        maxZoom: 19,
        crossOrigin: true
      }).addTo(this.map);

      // Resolves once a map tile has painted as the page's largest paint (or
      // after a second). Recorded here because it can happen before app.js
      // runs. Where the browser doesn't report LCP, the tiles' load event
      // plus two frames stands in for the paint.
      var tiles = this.tiles;
      this.firstTiles = new Promise(function (resolve) {
        setTimeout(resolve, 1000);
        var types = window.PerformanceObserver && PerformanceObserver.supportedEntryTypes;
        if (types && types.indexOf("largest-contentful-paint") !== -1) {
          var observer = new PerformanceObserver(function (list) {
            var entries = list.getEntries();
            for (var i = 0; i < entries.length; i++) {
              var el = entries[i].element;
              if (el && el.classList && el.classList.contains("leaflet-tile")) {
                observer.disconnect();
                resolve();
                return;
              }
            }
          });
          observer.observe({ type: "largest-contentful-paint", buffered: true });
        } else {
          tiles.once("load", function () {
            requestAnimationFrame(function () { requestAnimationFrame(resolve); });
          });
        }
      });

      this.markers = L.markerClusterGroup({
        maxClusterRadius: 40,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        // No chunkedLoading: clearLayers() doesn't cancel the chunks still to
        // come, so a redraw during loading would add those pins twice.
      });

      this.map.addLayer(this.markers);

      return this;
    },

    getView: function () {
      if (!this.map) return null;
      var c = this.map.getCenter();
      return { lat: c.lat, lng: c.lng, zoom: this.map.getZoom() };
    },

    setView: function (lat, lng, zoom) {
      if (!this.map) return;
      this.map.setView([lat, lng], zoom);
    },

    // Fires after any pan/zoom settles (user drag or programmatic fit).
    onViewChange: function (cb) {
      if (this.map) this.map.on("moveend", cb);
    },

    recenterToCountry: function (profile) {
      if (!this.map || !profile) return;
      this.map.setView(profile.map_center, profile.map_zoom, { animate: true });
    },

    addClubs: function (clubs) {
      var self = this;
      var layers = [];
      this.markers.clearLayers();
      this.markerMap = {};

      clubs.forEach(function (club) {
        if (!club.location.lat || !club.location.lng) return;

        var marker = L.marker([club.location.lat, club.location.lng], {
          icon: pinIconFor(club),
          title: club.name
        }).bindPopup(function () { return self.popupHtml(club); });

        layers.push(marker);
        self.markerMap[club.slug] = marker;
      });

      this.markers.addLayers(layers);
    },

    popupHtml: function (club) {
      var self = this;
      var isEvent = club._kind === "event";

      var popupIcon = "";
      if (club.image) {
        var baseurl = window.GameClub ? window.GameClub.baseurl : "";
        var imgSrc = club.image.indexOf("://") !== -1
          ? self.escapeHtml(club.image)
          : baseurl + "/assets/images/" + (isEvent ? "events" : "clubs") + "/" + encodeURIComponent(club.image);
        popupIcon = '<div class="popup-icon-wrap"><img src="' + imgSrc + '" alt="" onload="window.GameClub.applyImgBg(this)"></div>';
      } else if (!isEvent) {
        popupIcon = initialsTile(club.name, "popup-icon-wrap popup-icon-initials");
      } else {
        popupIcon = '<div class="popup-icon-wrap popup-icon-placeholder">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          getTypeIcon(club) + "</svg></div>";
      }

      var daysText;
      if (isEvent) {
        daysText = window.GameClubEvents && window.GameClubEvents.formatDateRange
          ? window.GameClubEvents.formatDateRange(club.start_date, club.end_date, false)
          : (club.end_date && club.end_date !== club.start_date
              ? club.start_date + " - " + club.end_date
              : club.start_date);
      } else {
        daysText = scheduleText(club);
      }
      var daysLine = '<div class="popup-days">' + window.GameClubIcons.svg("calendar") + '<span>' + self.escapeHtml(daysText) + '</span></div>';

      var clubHref = window.GameClubApp && window.GameClubApp.localiseClubUrl
        ? window.GameClubApp.localiseClubUrl(club.url)
        : club.url;
      var popupContent =
        '<a class="popup-card" href="' + clubHref + '" data-club-country="' + self.escapeHtml(club.country || "") + '">' +
        '<div class="popup-body">' +
        popupIcon +
        '<div class="popup-content">' +
        '<div class="popup-name">' +
        self.escapeHtml(club.name) +
        "</div>" +
        daysLine +
        "</div>" +
        "</div>" +
        "</a>";
      return popupContent;
    },

    fitToMarkers: function () {
      if (this.markers.getLayers().length > 0) {
        this.map.fitBounds(this.markers.getBounds(), { padding: [30, 30] });
      }
    },

    // Zoom right out to the whole world. Used as the first-load fallback for a
    // visitor we couldn't place in a supported country, so they see the global
    // map rather than an arbitrary country default.
    fitWorld: function () {
      if (this.userMarker) return;
      this.map.setView([20, 0], 2);
    },

    // Frame the map around a subset of clubs (e.g. just the active country's)
    // even when the marker layer holds more. Falls back to country defaults
    // when the subset is empty or too small to make meaningful bounds, since
    // a single pin would zoom in past the country view.
    fitToBounds: function (clubs) {
      var coords = [];
      for (var i = 0; i < clubs.length; i++) {
        var c = clubs[i];
        if (c && c.location && c.location.lat != null && c.location.lng != null) {
          coords.push([c.location.lat, c.location.lng]);
        }
      }
      var profile = (window.GameClubCountry && window.GameClubCountry.getActive()) || null;
      if (coords.length < 3) {
        // 0, 1, or 2 clubs: country framing is more useful than a tight zoom.
        if (profile) this.recenterToCountry(profile);
        return;
      }
      this.map.fitBounds(L.latLngBounds(coords), { padding: [30, 30] });
    },

    removeUserLocation: function () {
      if (this.userMarker) {
        this.map.removeLayer(this.userMarker);
        this.userMarker = null;
      }
    },

    // Drops the location pin and frames it with `nearby` (the closest clubs).
    // Never fit to the marker layer here: it holds every country's pins.
    showUserLocation: function (lat, lng, nearby) {
      if (this.userMarker) {
        this.map.removeLayer(this.userMarker);
      }

      var icon = L.divIcon({
        className: "user-location-marker",
        html: '<div class="user-pulse"></div><div class="user-dot"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        popupAnchor: [0, -12]
      });

      this.userMarker = L.marker([lat, lng], { icon: icon, zIndexOffset: 1000 })
        .addTo(this.map);

      var bounds = L.latLngBounds([[lat, lng]]);
      nearby.forEach(function (club) {
        bounds.extend([club.location.lat, club.location.lng]);
      });
      this.map.fitBounds(bounds, { padding: [30, 30], maxZoom: 12 });
    },

    escapeHtml: function (text) {
      if (!text) return "";
      return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },

    invalidateSize: function () {
      if (this.map) {
        this.map.invalidateSize();
      }
    },
  };

  window.GameClubMap = GameClubMap;

  // Start the map as soon as Leaflet and the active country are known
  // (home.html loads this right after them) instead of after every deferred
  // script: one slow script download must not hold back the map's first
  // paint. app.js's init() call then reuses this instance.
  if (document.getElementById("map") && window.L) GameClubMap.init();
  window.GameClubMap.createPinIcon = createPinIcon;
  window.GameClubMap.typeColors = typeColors;
  window.GameClubMap.typeIcons = typeIcons;
  window.GameClubMap.initialsTile = initialsTile;
  window.GameClubMap.scheduleText = scheduleText;
})();
