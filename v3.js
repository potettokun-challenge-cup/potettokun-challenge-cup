const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --- Header state + mobile menu --- */
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });
const toggle = document.querySelector('.menu-toggle');
const navigation = document.getElementById('navigation');
function closeMenu() {
  navigation.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
}
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});
navigation.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { closeMenu(); toggle.focus(); }
});

/* --- Preloader: fast, once per session --- */
const preloader = document.getElementById('preloader');
function finishLoad() {
  document.body.classList.add('loaded');
  if (!preloader || preloader.classList.contains('done')) return;
  preloader.classList.add('done');
  setTimeout(() => preloader.classList.add('gone'), 950);
  try { sessionStorage.setItem('cup2027seen', '1'); } catch (e) {}
}
let seen = null;
try { seen = sessionStorage.getItem('cup2027seen'); } catch (e) {}
if (reduceMotion || seen) {
  preloader?.remove();
  document.body.classList.add('loaded');
} else {
  window.addEventListener('load', () => setTimeout(finishLoad, 1150));
  setTimeout(finishLoad, 3200);
}

/* --- Generic crossfade slideshow --- */
function slideshow(slideEls, barEls, intervalMs, onShow) {
  if (slideEls.length < 2 || reduceMotion) return { stop() {}, start() {} };
  let current = 0, timer = null;
  const show = next => {
    slideEls[current].classList.remove('is-active');
    barEls?.[current]?.classList.remove('is-active');
    current = ((next % slideEls.length) + slideEls.length) % slideEls.length;
    slideEls[current].classList.add('is-active');
    barEls?.[current]?.classList.add('is-active');
    onShow?.(current);
  };
  const api = {
    show,
    start() { if (!timer) timer = setInterval(() => show(current + 1), intervalMs); },
    stop() { clearInterval(timer); timer = null; },
    get current() { return current; }
  };
  return api;
}
function watchVisibility(el, api) {
  new IntersectionObserver(entries => {
    entries[0].isIntersecting ? api.start() : api.stop();
  }).observe(el);
  document.addEventListener('visibilitychange', () => document.hidden ? api.stop() : api.start());
}

/* Hero */
const heroApi = slideshow(
  [...document.querySelectorAll('.hslide')],
  [...document.querySelectorAll('.hero .bar')], 6500);
watchVisibility(document.querySelector('.hero'), heroApi);

/* Respect: auto-advance + dots + counter */
const rSlides = [...document.querySelectorAll('.rslide')];
const rDots = [...document.querySelectorAll('.rdot')];
const rNow = document.getElementById('rNow');
const respectApi = slideshow(rSlides, rDots, 5200, i => {
  if (rNow) rNow.textContent = String(i + 1).padStart(2, '0');
});
rDots.forEach((dot, i) => dot.addEventListener('click', () => {
  respectApi.stop(); respectApi.show(i); respectApi.start();
}));
watchVisibility(document.querySelector('.respect-stage'), respectApi);

/* --- Hero parallax --- */
const heroSlides = document.querySelector('.hero-slides');
if (heroSlides && !reduceMotion) {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = Math.min(window.scrollY, window.innerHeight);
      heroSlides.style.setProperty('--py', (y * 0.16).toFixed(1));
      ticking = false;
    });
  }, { passive: true });
}

/* --- Reveals: headings (.in on section) + .reveal blocks --- */
const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }
}, { threshold: 0.22 });
document.querySelectorAll('section').forEach(sec => io.observe(sec));
document.querySelectorAll('.reveal').forEach(el => io.observe(el));
/* stagger lines inside each heading */
document.querySelectorAll('h2 .line-inner').forEach((el, i) => {
  const siblings = [...el.closest('h2').querySelectorAll('.line-inner')];
  el.style.setProperty('--d', siblings.indexOf(el));
});

/* --- Count-up --- */
const counted = new WeakSet();
function countUp(el) {
  if (counted.has(el)) return; counted.add(el);
  const target = Number(el.dataset.count);
  const comma = el.dataset.format === 'comma';
  const decimals = Number(el.dataset.decimals || 0);
  const format = v => decimals ? v.toFixed(decimals) : (comma ? Math.round(v).toLocaleString('ja-JP') : String(Math.round(v)));
  if (reduceMotion) { el.textContent = format(target); return; }
  const t0 = performance.now(), dur = 1500;
  (function tick(t) {
    const p = Math.min((t - t0) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = format(target * eased);
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}
const cio = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); }
}, { threshold: 0.4 });
document.querySelectorAll('[data-count]').forEach(el => cio.observe(el));

/* --- Burst gallery: spread is triggered by the section observer (.in) --- */
/* --- Lightbox --- */
const burstPhotos = [...document.querySelectorAll('.burst-photo')];
const lightbox = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
const lbCap = document.getElementById('lbCap');
let lbIndex = 0, lbReturnFocus = null;
function lbShow(i) {
  lbIndex = ((i % burstPhotos.length) + burstPhotos.length) % burstPhotos.length;
  const img = burstPhotos[lbIndex].querySelector('img');
  lbImg.src = img.currentSrc || img.src;
  lbCap.textContent = burstPhotos[lbIndex].dataset.cap || '';
}
function lbOpen(i) {
  lbReturnFocus = document.activeElement;
  lbShow(i);
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
  lightbox.querySelector('.lb-close').focus();
}
function lbClose() {
  lightbox.hidden = true;
  document.body.style.overflow = '';
  lbReturnFocus?.focus();
}
burstPhotos.forEach((btn, i) => btn.addEventListener('click', () => lbOpen(i)));
lightbox.querySelector('.lb-close').addEventListener('click', lbClose);
lightbox.querySelector('.lb-prev').addEventListener('click', () => lbShow(lbIndex - 1));
lightbox.querySelector('.lb-next').addEventListener('click', () => lbShow(lbIndex + 1));
lightbox.addEventListener('click', e => { if (e.target === lightbox) lbClose(); });
document.addEventListener('keydown', e => {
  if (lightbox.hidden) return;
  if (e.key === 'Escape') lbClose();
  if (e.key === 'ArrowLeft') lbShow(lbIndex - 1);
  if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
});
