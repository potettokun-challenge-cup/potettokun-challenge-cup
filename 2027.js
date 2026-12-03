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
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
window.matchMedia('(min-width: 761px)').addEventListener('change', closeMenu);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Hero slideshow: slow crossfade, pauses off-screen and when the tab is hidden */
const slides = [...document.querySelectorAll('.hero-photo .slide')];
const bars = [...document.querySelectorAll('.slide-bars .bar')];
if (slides.length > 1 && !reduceMotion) {
  let current = 0, timer = null;
  const show = next => {
    slides[current].classList.remove('is-active');
    bars[current]?.classList.remove('is-active');
    current = next % slides.length;
    slides[current].classList.add('is-active');
    bars[current]?.classList.add('is-active');
  };
  const start = () => { if (!timer) timer = setInterval(() => show(current + 1), 6500); };
  const stop = () => { clearInterval(timer); timer = null; };
  new IntersectionObserver(entries => {
    entries[0].isIntersecting ? start() : stop();
  }).observe(document.querySelector('.hero-photo'));
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
}

/* Scroll reveal + count-up, one shared motion language */
const counted = new WeakSet();
function countUp(el) {
  if (counted.has(el)) return; counted.add(el);
  const target = Number(el.dataset.count);
  const comma = el.dataset.format === 'comma';
  const t0 = performance.now(), dur = 1400;
  (function tick(t) {
    const p = Math.min((t - t0) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    const v = Math.round(target * eased);
    el.textContent = comma ? v.toLocaleString('ja-JP') : String(v);
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}
const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(countUp);
    io.unobserve(e.target);
  }
}, { threshold: 0.18 });
document.querySelectorAll('.reveal').forEach(el => reduceMotion ? el.classList.add('in') : io.observe(el));
if (reduceMotion) document.querySelectorAll('[data-count]').forEach(el => counted.add(el));
