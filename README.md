# Shaun Feldman · Portfolio

A concise portfolio for software, quantitative finance, and data/ML audiences. Static GitHub Pages hosting, no install or build step, no external model service.

## Preview and validation

Run `python3 -m http.server 4173` from this directory and open `http://localhost:4173`.

Run `node --test tests/*.test.cjs` to validate protocol behavior, the neural network, and worker lifecycle. JavaScript syntax can be checked with `node --check <file.js>`.

## Interactive labs

### Software: replicated log

Five independent state machines simulate Raft-style RequestVote and AppendEntries messages. Randomized election timers, term fencing, log matching, up-to-date voting rules, and current-term majority commitment drive the visualization. Animated packets correspond to actual queued messages. Stop individual nodes, stop the observed leader, partition the network 2–3, restore communication, or submit writes.

Node logs survive a simulated stop. Delayed messages may arrive out of order, and unavailable links drop messages. A partition may temporarily display leaders from different terms; only a reachable majority can commit new writes. Restoring connectivity reconciles uncommitted tails. Leader no-op entries appear in replica logs but are excluded from the committed-write count. Commit timing is simulated, and p95 uses the latest 300 observed write latencies.

This is a fixed-membership, in-memory educational simulation. It does not implement disk persistence, snapshots, membership changes, or a production client retry protocol. The reference is Ongaro and Ousterhout's [Raft paper](https://raft.github.io/raft.pdf). Tests check committed-prefix safety, one leader per term, failures, partitions, recovery, and loss of quorum.

### Data: live neural field

A 2–24–24–1 neural network has 697 trainable parameters, tanh hidden activations, a sigmoid output, binary cross-entropy, and minibatch Adam optimization. Model training and the 64×64 probability field run in a classic Web Worker. The boundary is a contour of the model's current predictions, not a canned animation.

Moons, rings, and spirals each use 160 training and 80 held-out synthetic observations with a fixed seed. Accuracy is computed on held-out points. Clicking or drawing adds training points only; arrow keys and Enter provide a keyboard alternative. Dataset changes fence stale worker messages. Training pauses when the demo leaves view or the page is hidden. Automatic runs stop at 5,000 optimizer updates, and an explicit Continue action adds a bounded training budget.

Synthetic results describe these demonstration datasets, not performance on real tasks. Gradient checks compare backpropagation to a finite difference; learning tests use held-out data. The worker tests cover pause cancellation, adding points, and reset generation fencing.

### Quant: simulation

The existing quant demo is unchanged: 24 seeded geometric Brownian motion paths, start 100, zero expected drift, one-year horizon, 60 steps, adjustable volatility, and final-value sample percentiles. This is an illustration, not a market forecast.

## Content and accessibility

Career and project content remains grounded in the supplied résumé and checked repositories. The short page structure, selected projects, education, and contact options are retained. The page includes keyboard tabs, native disclosures, semantic chart descriptions, reduced-motion support, live results, and direct email contact. Existing `#projects`, `#skills`, and `#education` anchors are retained.

Version all changed asset URLs in index.html; also version the worker's importScripts dependency. No credentials are required.
