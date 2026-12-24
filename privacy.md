---
layout: default
title: "Privacy Policy"
description: "How Board Game Clubs handles your data. The short version: we don't collect personal information, use cookies, or sell anything."
permalink: /privacy/
---

<div class="content-page" markdown="1">

# Privacy Policy

_Last updated: {{ site.time | date: "%-d %B %Y" }}_

Board Game Clubs is a free, community-maintained directory. We've designed the site to collect as little information about you as possible.

## The short version

- We don't ask you to create an account.
- We don't use cookies for tracking or advertising.
- We don't sell, share, or rent any data.
- We use a privacy-friendly analytics tool that doesn't identify individual visitors.
- Some features (postcode search, "use my location") send data to third-party services only when you choose to use them.
- Until you pick a country, a third-party service guesses it from your IP address.

## What we collect

### Anonymous usage statistics

We use [GoatCounter](https://www.goatcounter.com/) to count visits to the site. GoatCounter is an open-source, privacy-friendly analytics service that:

- Does **not** use cookies.
- Does **not** collect or store IP addresses (only a temporary salted hash, used to de-duplicate page views, which is rotated daily).
- Does **not** track you across other websites.
- Does **not** sell or share data.

What we see: anonymised counts of which pages were viewed, referrers, and rough device/browser categories.

You can read [GoatCounter's privacy policy](https://www.goatcounter.com/help/privacy) for full details.

### Server logs

The site is hosted on [GitHub Pages](https://docs.github.com/en/pages). GitHub may collect basic web server logs (such as IP addresses and request timestamps) for abuse prevention and security. See [GitHub's Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) for details.

### Country detection

If you open an English page and haven't chosen a country yet, your browser asks [ipapi.co](https://ipapi.co/) which country you are in, so we can show clubs near you. ipapi.co receives your IP address to answer this. We only use the country, and we don't store it. Once you pick a country from the menu, the request is no longer made. See the [ipapi.co privacy policy](https://ipapi.co/privacy/) for details.

## Optional features that involve third parties

The following features only run when you choose to use them.

### Postcode search

When you type a postcode into the search box while browsing UK clubs, we send it to [postcodes.io](https://postcodes.io/) to look up the coordinates so we can sort clubs by distance from you. postcodes.io is an open-data service operated by [Ideal Postcodes](https://ideal-postcodes.co.uk/). For every other country we use [Nominatim](https://nominatim.openstreetmap.org/), the OpenStreetMap geocoding service, to look up postal codes and place names the same way. We do not store the postcode on our servers.

### "Use my location"

If you click "Use my location", your browser asks for your permission and (if granted) provides your approximate coordinates to the page so we can sort clubs by distance. Your location is used only in your browser. It is **not** sent to our servers or any third party. It is cleared when you close or reload the page.

### Map tiles

The map is rendered using map tiles from [CARTO](https://carto.com/) and data from [OpenStreetMap](https://www.openstreetmap.org/). When the map loads, your browser requests tile images directly from CARTO, which may log standard web request information. See the [CARTO privacy notice](https://carto.com/privacy/) and the [OpenStreetMap privacy policy](https://wiki.osmfoundation.org/wiki/Privacy_Policy).

### Embedded fonts and scripts

Fonts, the map library and icons are served from this site itself, so loading a page doesn't send requests to any font or script CDN.

## Children

The site is a public directory and is not directed at children under 13. We do not knowingly collect any information from children.

## Changes to this policy

If we change how the site handles data, we'll update this page and bump the "last updated" date at the top.

## Contact

The site is run by volunteers. If you have a question about privacy, please [open an issue on GitHub](https://github.com/BoardGameClubs/BoardGameClubs/issues) or reach out via the contribute page.

</div>
