# Shaun Feldman · Portfolio

A concise portfolio for software, quantitative finance, and data/ML audiences. Hosted on GitHub Pages, with no build step or dependencies.

## Preview

Run `python3 -m http.server 4173` in this directory and open `http://localhost:4173`.

## Structure

A short introduction, four experience summaries with expandable technical details, three selected projects, three visual demos, brief education information, and direct contact links. Project illustrations are conceptual. Career claims come from the supplied December 1, 2026 résumé and previously checked repositories. Functional role summaries expand to show the fuller role titles.

## Demos

- **Software — pathfinder:** an editable 8×6 grid. Breadth-first search finds the shortest orthogonal route from S to E. The grid supports arrow-key navigation and Space to toggle walls. Start and end cannot become walls. Route length counts moves, not cells.
- **Quant — simulation:** 24 deterministic geometric Brownian motion paths start at 100. Volatility varies from 0% to 60%; expected drift is zero over a one-year horizon with 60 steps. Seed 42 fixes the shocks. Sample percentiles use linear interpolation. Chart axes expand when needed. Synthetic illustration, not a market forecast.
- **Data — outlier effect:** ordinary least squares fits a line to ten fixed synthetic points. A toggle adds or removes one outlier. The stated slope change is calculated from the two fits. No actual personal or financial data is used.

## Accessibility

Semantic headings, keyboard-operated tabs, native disclosures, one tab stop for the pathfinding grid, chart descriptions, live results, reduced-motion support, and readable content without JavaScript. Contact is a mailto link and clipboard action, with no simulated form submission.

The existing `#projects`, `#skills`, and `#education` anchors remain supported. Version asset URLs in index.html when CSS or JavaScript changes.

Syntax check: `node --check script.js`.
