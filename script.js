'use strict';

document.documentElement.classList.add('js-enabled');

// Local fixtures demonstrate response-contract differences, never production data.
const fixtures = Object.freeze({
  write: {
    request: { operation: 'write', value: 42 },
    reference: { ok: true, value: 42 },
    candidate: { ok: true, value: 42 },
    explanation: 'Both responses have the same fields, types, and values.'
  },
  null: {
    request: { operation: 'read', field: 'nickname' },
    reference: { nickname: null },
    candidate: {},
    explanation: 'An explicit null is different from an absent field. Clients can depend on that distinction.'
  },
  number: {
    request: { operation: 'read', field: 'count' },
    reference: { count: 42 },
    candidate: { count: '42' },
    explanation: 'The value looks similar, but one response returns a number and the other returns a string.'
  },
  rounding: {
    request: { operation: 'add', values: [0.1, 0.2] },
    reference: { total: 0.3 },
    candidate: { total: 0.1 + 0.2 },
    explanation: 'Binary floating-point arithmetic produces 0.30000000000000004. A strict response comparison catches it.'
  }
});

// JSON object key order is irrelevant; array order, types, missing keys, and values matter.
function sameJson(left, right) {
  if (left === right) return true;
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return leftKeys.length === rightKeys.length && leftKeys.every(key => Object.prototype.hasOwnProperty.call(right, key) && sameJson(left[key], right[key]));
}

const caseSelect = document.getElementById('test-case');
const result = document.getElementById('comparison-result');
const resultTitle = document.getElementById('result-title');
const resultDescription = document.getElementById('result-description');
const resultSymbol = result.querySelector('.result-symbol');
const runButton = document.getElementById('replay-button');
let replayTimer;

function showFixture() {
  clearTimeout(replayTimer);
  runButton.disabled = false;
  runButton.textContent = 'Run comparison';
  const fixture = fixtures[caseSelect.value];
  document.getElementById('request-output').textContent = JSON.stringify(fixture.request);
  document.getElementById('reference-output').textContent = JSON.stringify(fixture.reference, null, 2);
  document.getElementById('candidate-output').textContent = JSON.stringify(fixture.candidate, null, 2);
  result.className = 'comparison-result';
  resultSymbol.textContent = '◎';
  resultTitle.textContent = 'Ready when you are.';
  resultDescription.textContent = 'Run the comparison to check these responses.';
}
caseSelect.addEventListener('change', showFixture);
document.getElementById('replay-form').addEventListener('submit', event => {
  event.preventDefault();
  clearTimeout(replayTimer);
  runButton.disabled = true;
  runButton.textContent = 'Comparing…';
  result.className = 'comparison-result';
  resultSymbol.textContent = '◎';
  resultTitle.textContent = 'Checking the response contract…';
  resultDescription.textContent = 'Comparing fields, types, and values.';
  const selectedCase = caseSelect.value;
  replayTimer = setTimeout(() => {
    const fixture = fixtures[selectedCase];
    const matches = sameJson(fixture.reference, fixture.candidate);
    result.classList.add(matches ? 'match' : 'mismatch');
    resultSymbol.textContent = matches ? '✓' : '≠';
    resultTitle.textContent = matches ? 'Match. The behavior holds.' : 'Mismatch. A small difference matters.';
    resultDescription.textContent = fixture.explanation;
    runButton.disabled = false;
    runButton.textContent = 'Run again';
  }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380);
});
showFixture();

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.getElementById('navigation');
function closeMenu() {
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open menu');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  navigation.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
window.matchMedia('(min-width: 601px)').addEventListener('change', closeMenu);

const email = 'shaun.feldman@mail.utoronto.ca';
const copyButton = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');
copyButton.addEventListener('click', async () => {
  copyStatus.textContent = '';
  try {
    if (!navigator.clipboard || !window.isSecureContext) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(email);
    copyStatus.textContent = 'Email copied.';
  } catch {
    copyStatus.textContent = 'Select the email to copy it, or click it to open your email app.';
  }
});
document.getElementById('year').textContent = new Date().getFullYear();

// Project lenses expose relevant work without changing the underlying content.
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const projectCards = [...document.querySelectorAll('.project[data-focus]')];
filterButtons.forEach(button => button.addEventListener('click', () => {
  const focus = button.dataset.filter;
  filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  let visible = 0;
  projectCards.forEach(card => {
    const show = focus === 'all' || card.dataset.focus.split(' ').includes(focus);
    card.hidden = !show;
    if (show) visible++;
  });
  document.getElementById('project-filter-status').textContent = focus === 'all'
    ? `Showing all ${visible} projects.`
    : `Showing ${visible} ${button.textContent} project${visible === 1 ? '' : 's'}.`;
}));

// Tabs support pointer and standard Left/Right/Home/End keyboard navigation.
const experimentTabs = [...document.querySelectorAll('[data-experiment]')];
function activateExperiment(tab, moveFocus = false) {
  experimentTabs.forEach(item => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
  if (moveFocus) tab.focus();
}
experimentTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateExperiment(tab));
  tab.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % experimentTabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + experimentTabs.length) % experimentTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = experimentTabs.length - 1;
    if (next !== undefined) { event.preventDefault(); activateExperiment(experimentTabs[next], true); }
  });
});

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return (state + 0.5) / 4294967296; };
}
function simulatePaths(volatility, seed = 42, count = 24, steps = 60) {
  const random = seededRandom(seed);
  const dt = 1 / steps;
  return Array.from({length:count}, () => {
    const path = [100];
    for (let step = 0; step < steps; step++) {
      const normal = Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
      path.push(path[path.length - 1] * Math.exp(-0.5 * volatility * volatility * dt + volatility * Math.sqrt(dt) * normal));
    }
    return path;
  });
}
function quantile(sorted, p) {
  const index = (sorted.length - 1) * p;
  const low = Math.floor(index);
  return sorted[low] + (sorted[Math.ceil(index)] - sorted[low]) * (index - low);
}
const svgNamespace = 'http://www.w3.org/2000/svg';
function svgElement(tag, attributes, text) {
  const element = document.createElementNS(svgNamespace, tag);
  Object.entries(attributes).forEach(([key,value]) => element.setAttribute(key, String(value)));
  if (text !== undefined) element.textContent = text;
  return element;
}
function updateSimulation(announce = false) {
  const slider = document.getElementById('volatility');
  const percentage = Number(slider.value);
  document.getElementById('volatility-value').textContent = `${percentage}%`;
  slider.setAttribute('aria-valuetext', `${percentage} percent annualized volatility`);
  const paths = simulatePaths(percentage / 100);
  const ends = paths.map(path => path[path.length - 1]).sort((a,b) => a-b);
  const low = quantile(ends, 0.1), median = quantile(ends, 0.5), high = quantile(ends, 0.9);
  document.getElementById('simulation-low').textContent = low.toFixed(1);
  document.getElementById('simulation-median').textContent = median.toFixed(1);
  document.getElementById('simulation-high').textContent = high.toFixed(1);
  const chart = document.getElementById('simulation-chart');
  chart.querySelectorAll('[data-generated]').forEach(node => node.remove());
  const group = svgElement('g', {'data-generated':'true','aria-hidden':'true'});
  const left = 42, top = 20, width = 458, height = 220;
  const maxValue = Math.max(...paths.flat());
  const yMax = Math.max(250, Math.ceil(maxValue / 50) * 50);
  const x = step => left + step / 60 * width;
  const y = value => top + height - value / yMax * height;
  for (let i = 0; i <= 5; i++) {
    const value = yMax * i / 5;
    group.appendChild(svgElement('line',{x1:left,x2:left+width,y1:y(value),y2:y(value),stroke:'#e1e8f6','stroke-width':1}));
    group.appendChild(svgElement('text',{x:left-8,y:y(value)+4,'text-anchor':'end',fill:'#65758e','font-size':12,'font-family':'sans-serif'},String(Math.round(value))));
  }
  group.appendChild(svgElement('line',{x1:left,x2:left+width,y1:y(100),y2:y(100),stroke:'#b0c1e6','stroke-dasharray':'4 4'}));
  paths.forEach((path,index) => {
    const points = path.map((value,step)=>`${x(step).toFixed(2)},${y(value).toFixed(2)}`).join(' ');
    group.appendChild(svgElement('polyline',{points,fill:'none',stroke:index%3===0?'#2354f4':index%3===1?'#38a78b':'#9b7bd5','stroke-width':1.4,opacity:0.48}));
  });
  group.appendChild(svgElement('text',{x:left,y:264,fill:'#65758e','font-size':12,'font-family':'sans-serif'},'Start · 100'));
  group.appendChild(svgElement('text',{x:left+width,y:264,'text-anchor':'end',fill:'#65758e','font-size':12,'font-family':'sans-serif'},'One year · 60 steps'));
  chart.appendChild(group);
  const summary = `24 simulated paths at ${percentage}% annualized volatility, starting at 100. Final sample 10th percentile ${low.toFixed(1)}, median ${median.toFixed(1)}, 90th percentile ${high.toFixed(1)}. Vertical axis 0 to ${yMax}.`;
  document.getElementById('simulation-description').textContent = summary;
  if (announce) document.getElementById('simulation-status').textContent = summary;
}
document.getElementById('volatility').addEventListener('input', () => updateSimulation());
document.getElementById('volatility').addEventListener('change', () => updateSimulation(true));
updateSimulation();

// Fixed synthetic labels and scores: only the decision threshold changes.
function syntheticExamples() {
  const random = seededRandom(2026);
  return Array.from({length:100}, (_,index) => {
    const positive = index < 35;
    return {positive, score: Math.max(0.01, Math.min(0.99, (positive ? 0.37 : 0.05) + random() * 0.57))};
  });
}
const classifierExamples = syntheticExamples();
function classify(examples, threshold) {
  const counts = {tp:0,fp:0,fn:0,tn:0};
  examples.forEach(example => {
    const flagged = example.score >= threshold;
    counts[example.positive ? (flagged ? 'tp' : 'fn') : (flagged ? 'fp' : 'tn')]++;
  });
  return {...counts, precision:counts.tp+counts.fp ? counts.tp/(counts.tp+counts.fp) : null, recall:counts.tp+counts.fn ? counts.tp/(counts.tp+counts.fn) : null};
}
function updateClassifier(announce = false) {
  const slider = document.getElementById('threshold');
  const threshold = Number(slider.value);
  const metrics = classify(classifierExamples, threshold);
  document.getElementById('threshold-value').textContent = threshold.toFixed(2);
  slider.setAttribute('aria-valuetext', `Flag scores at or above ${threshold.toFixed(2)}`);
  [['true-positives','tp'],['false-positives','fp'],['false-negatives','fn'],['true-negatives','tn']].forEach(([id,key]) => document.getElementById(id).textContent = String(metrics[key]));
  const percent = value => value === null ? 'N/A' : `${Math.round(value*100)}%`;
  document.getElementById('precision-value').textContent = percent(metrics.precision);
  document.getElementById('recall-value').textContent = percent(metrics.recall);
  if (announce) document.getElementById('classifier-status').textContent = `Threshold ${threshold.toFixed(2)}. ${metrics.tp} true positives, ${metrics.fp} false positives, ${metrics.fn} false negatives, ${metrics.tn} true negatives. Precision ${percent(metrics.precision)}, recall ${percent(metrics.recall)}.`;
}
document.getElementById('threshold').addEventListener('input', () => updateClassifier());
document.getElementById('threshold').addEventListener('change', () => updateClassifier(true));
updateClassifier();

// Deep links from the three experience highlights open the matching disclosure.
function openLinkedExperience() {
  const id = window.location.hash.slice(1);
  if (!['aws-experience','rbc-experience','cibc-experience'].includes(id)) return;
  document.getElementById(id).open = true;
}
document.querySelectorAll('a[href$="-experience"]').forEach(link => link.addEventListener('click', () => {
  const target = document.getElementById(link.getAttribute('href').slice(1));
  if (target) target.open = true;
}));
window.addEventListener('hashchange', openLinkedExperience);
openLinkedExperience();
