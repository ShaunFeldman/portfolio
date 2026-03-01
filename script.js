// ===========================
// Scroll Progress Bar
// ===========================
const progressBar = document.getElementById('progress-bar');
window.addEventListener('scroll', () => {
  const pct = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight) * 100;
  progressBar.style.width = pct + '%';
}, { passive: true });

// ===========================
// Navbar scroll effect
// ===========================
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 50);
}, { passive: true });

// ===========================
// Custom Cursor
// ===========================
const cursorDot  = document.getElementById('cursor-dot');
const cursorRing = document.getElementById('cursor-ring');
const isMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (isMouse) {
  let mx = 0, my = 0, rx = 0, ry = 0;

  document.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    cursorDot.style.left = mx + 'px';
    cursorDot.style.top  = my + 'px';
  });

  (function animRing() {
    rx += (mx - rx) * 0.11;
    ry += (my - ry) * 0.11;
    cursorRing.style.left = rx + 'px';
    cursorRing.style.top  = ry + 'px';
    requestAnimationFrame(animRing);
  })();

  document.querySelectorAll('a, button').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });
} else {
  cursorDot.style.display  = 'none';
  cursorRing.style.display = 'none';
}

// ===========================
// Particle Canvas (Hero)
// ===========================
const canvas = document.getElementById('particle-canvas');
const ctx    = canvas.getContext('2d');
const hero   = document.getElementById('hero');

let particles = [];
let heroMouse = { x: -9999, y: -9999 };
const COUNT   = 75;
const MAX_D   = 145;
const PALETTE = ['247,127,0', '214,40,40', '123,45,139', '58,12,163', '6,182,212'];

class Particle {
  constructor() { this.reset(); }
  reset() {
    this.x  = Math.random() * canvas.width;
    this.y  = Math.random() * canvas.height;
    this.vx = (Math.random() - 0.5) * 0.5;
    this.vy = (Math.random() - 0.5) * 0.5;
    this.r  = Math.random() * 1.6 + 0.4;
    this.c  = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;

    // Mouse repulsion
    const dx = this.x - heroMouse.x;
    const dy = this.y - heroMouse.y;
    const d  = Math.hypot(dx, dy);
    if (d < 110) {
      const f = (110 - d) / 110;
      this.x += dx * f * 0.03;
      this.y += dy * f * 0.03;
    }

    // Wrap
    if (this.x < 0) this.x = canvas.width;
    else if (this.x > canvas.width)  this.x = 0;
    if (this.y < 0) this.y = canvas.height;
    else if (this.y > canvas.height) this.y = 0;
  }
  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${this.c},0.75)`;
    ctx.fill();
  }
}

function resizeCanvas() {
  canvas.width  = hero.offsetWidth;
  canvas.height = hero.offsetHeight;
}

function initParticles() {
  resizeCanvas();
  particles = Array.from({ length: COUNT }, () => new Particle());
}

function drawLines() {
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const d  = Math.hypot(dx, dy);
      if (d < MAX_D) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = `rgba(247,127,0,${(1 - d / MAX_D) * 0.28})`;
        ctx.lineWidth   = 0.6;
        ctx.stroke();
      }
    }
  }
}

function animateCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => { p.update(); p.draw(); });
  drawLines();
  requestAnimationFrame(animateCanvas);
}

hero.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  heroMouse.x = e.clientX - rect.left;
  heroMouse.y = e.clientY - rect.top;
});
hero.addEventListener('mouseleave', () => {
  heroMouse.x = -9999;
  heroMouse.y = -9999;
});

window.addEventListener('resize', initParticles, { passive: true });
initParticles();
animateCanvas();

// ===========================
// Typewriter Effect
// ===========================
const typeEl  = document.getElementById('typewriter');
const phrases = ['Quant Analyst', 'Data Scientist', 'ML Engineer', 'Applied Mathematician', 'Software Engineer'];
let pIdx = 0, cIdx = 0, deleting = false;

function typewrite() {
  const phrase = phrases[pIdx];
  typeEl.textContent = deleting
    ? phrase.substring(0, cIdx - 1)
    : phrase.substring(0, cIdx + 1);
  deleting ? cIdx-- : cIdx++;

  let delay = deleting ? 55 : 95;
  if (!deleting && cIdx === phrase.length) { delay = 1900; deleting = true; }
  else if (deleting && cIdx === 0) { deleting = false; pIdx = (pIdx + 1) % phrases.length; delay = 380; }
  setTimeout(typewrite, delay);
}
typewrite();

// ===========================
// Stat Counter Animation
// ===========================
function animateCounters() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target   = +el.dataset.count;
    const suffix   = el.dataset.suffix || '';
    const duration = 1400;
    const start    = performance.now();
    const tick = (now) => {
      const t      = Math.min((now - start) / duration, 1);
      const eased  = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.floor(eased * target) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

const counterObs = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) { animateCounters(); counterObs.disconnect(); }
}, { threshold: 0.4 });
counterObs.observe(document.querySelector('.about-stats'));

// ===========================
// 3D Card Tilt
// ===========================
function addTilt(selector, intensity) {
  document.querySelectorAll(selector).forEach(el => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width  - 0.5;
      const y = (e.clientY - r.top)  / r.height - 0.5;
      el.style.transition = 'transform 0.08s ease';
      el.style.transform  = `perspective(700px) rotateX(${-y * intensity}deg) rotateY(${x * intensity}deg) translateZ(12px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transition = 'transform 0.55s cubic-bezier(0.23,1,0.32,1)';
      el.style.transform  = 'perspective(700px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
    });
  });
}

addTilt('.project-card',   12);
addTilt('.edu-card',        8);
addTilt('.skill-category',  8);
addTilt('.about-card',      8);

// ===========================
// Magnetic Buttons
// ===========================
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('mousemove', (e) => {
    const r  = btn.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width  / 2);
    const dy = e.clientY - (r.top  + r.height / 2);
    btn.style.transition = 'transform 0.15s ease';
    btn.style.transform  = `translate(${dx * 0.28}px, ${dy * 0.28}px)`;
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.transition = 'transform 0.55s cubic-bezier(0.23,1,0.32,1), box-shadow 0.3s ease';
    btn.style.transform  = '';
    setTimeout(() => { btn.style.transition = ''; }, 560);
  });
});

// ===========================
// Click Ripple on Buttons
// ===========================
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const r      = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className    = 'btn-ripple';
    ripple.style.left   = (e.clientX - r.left) + 'px';
    ripple.style.top    = (e.clientY - r.top)  + 'px';
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
});

// ===========================
// Hamburger / Mobile Menu
// ===========================
const hamburger  = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
hamburger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
document.querySelectorAll('.mobile-link').forEach(link => {
  link.addEventListener('click', () => mobileMenu.classList.remove('open'));
});

// ===========================
// Scroll Reveal Animation
// ===========================
const revealEls = document.querySelectorAll(
  '.section-label, .section-title, .about-text, .about-card, ' +
  '.skill-category, .timeline-item, .project-card, .edu-card, ' +
  '.contact-sub, .contact-item, .contact-form, .about-stats'
);
revealEls.forEach(el => el.classList.add('reveal'));

const revealObs = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObs.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });
revealEls.forEach(el => revealObs.observe(el));

// ===========================
// Active Nav Link Highlight
// ===========================
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');

const sectionObs = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => {
        link.style.color = '';
        if (link.getAttribute('href') === '#' + entry.target.id) {
          link.style.color = '#f77f00';
        }
      });
    }
  });
}, { rootMargin: '-40% 0px -55% 0px' });
sections.forEach(s => sectionObs.observe(s));

// ===========================
// Contact Form
// ===========================
function handleSubmit(e) {
  e.preventDefault();
  const success = document.getElementById('formSuccess');
  success.style.display = 'block';
  e.target.reset();
  setTimeout(() => { success.style.display = 'none'; }, 4000);
}

// ===========================
// Smooth Scroll
// ===========================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});
