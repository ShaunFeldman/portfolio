# Shaun Feldman · Portfolio

A responsive, dependency-free portfolio for software engineering, quantitative finance, and data/ML roles. Hosted on GitHub Pages.

## Preview

Run `python3 -m http.server 4173` from this directory and open `http://localhost:4173`. There is no install or build step.

## Content

Career content is grounded in FeldmanShaun_Resume(20261201-203742).pdf, supplied December 1, 2026. Older UTMIST and DataAnnotation roles are retained from the previous portfolio. Project descriptions are checked against their GitHub source. There is no MIT/MITx education claim.

The homepage gives equal prominence to software, quantitative finance, and data/ML. Project filters support overlapping areas. Experience highlights open the relevant native disclosure. Project artwork is conceptual, not a benchmark or result chart.

## Interactive playground

- **Quant:** 24 seeded geometric Brownian motion paths, starting at 100, with zero expected drift, a one-year horizon, and 60 time steps. Annualized volatility is adjustable. Final-value sample percentiles use linear interpolation. The pseudo-random seed stays fixed at 42 so changing volatility compares the same shocks. These are synthetic paths, not investment forecasts; chart axes are labeled and expand when needed.
- **Data & ML:** 100 fixed synthetic labeled cases with illustrative scores. The threshold changes the confusion matrix, precision, and recall. There are 35 positive and 65 negative labels. Undefined precision displays N/A. This does not train a model or use personal data.
- **Software:** local JSON fixtures illustrate response-contract differences. Object key order is ignored; field presence, types, array order, and values are compared. No proprietary AWS code or traffic is included.

## Accessibility and delivery

Includes keyboard-operated experiment tabs, live summaries for controls, native range inputs and experience disclosures, semantic chart descriptions, reduced-motion support, and a no-JavaScript reading experience. Contact is a direct email link and clipboard control. No backend or contact form submission is claimed.

Existing `#projects`, `#skills`, and `#education` anchors remain supported. Update the CSS/JavaScript query version in index.html whenever changing deployed assets.

Syntax check: `node --check script.js`.
