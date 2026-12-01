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
