# Shaun Feldman · Portfolio

A responsive, dependency-free portfolio hosted on GitHub Pages.

## Preview

From this directory, run `python3 -m http.server 4173`, then open `http://localhost:4173`.
There is no install or build step. `index.html`, `styles.css`, `script.js`, and `favicon.svg` are the deployed site.

## Content and design

- Light interface with blue accents, responsive project layouts, native experience disclosures, keyboard navigation, and reduced-motion support.
- Career details updated using Shaun_Feldman_SWE_Resume.docx (December 1, 2026), with older roles retained from the previous portfolio. Project descriptions checked against their GitHub repositories. Performance figures describe the AWS internship; project illustrations are conceptual, not benchmark charts.
- The Behavior Lab compares local JSON fixtures. Object key order is ignored; field presence, types, array order, and values are compared. The fixtures contain no AWS source code, traffic, or proprietary data. This demo is independent of the original differential-testing harness.
- Contact uses a mailto link and clipboard button. No form submission or backend is claimed.
- Existing `#projects`, `#skills`, and `#education` anchors remain supported.

## Updating

Edit the semantic HTML for content and the CSS custom properties for the palette. The site works without JavaScript except for the replay demo, mobile menu toggle, and clipboard action; primary navigation remains accessible through the visible sections and links.

JavaScript syntax check: `node --check script.js`.
