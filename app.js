'use strict';
const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
const compact = matchMedia('(max-width: 690px)');
function closeMenu(returnFocus) {
  menu.setAttribute('aria-expanded','false');
  if (returnFocus) menu.focus();
}
function syncMenu() { menu.hidden = !compact.matches; closeMenu(false); }
syncMenu();
compact.addEventListener('change',syncMenu);
menu.addEventListener('click',() => menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded') !== 'true')));
nav.addEventListener('click',e => { if (compact.matches && e.target.closest('a')) closeMenu(false); });
document.addEventListener('keydown',e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') closeMenu(true); });
document.addEventListener('click',e => { if (!e.target.closest('.header') && menu.getAttribute('aria-expanded') === 'true') closeMenu(false); });
const moments = [...document.querySelectorAll('#moments details')];
moments.forEach(detail => detail.addEventListener('toggle',() => { if (detail.open) moments.forEach(other => { if (other !== detail) other.open = false; }); }));
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(({isIntersecting,target}) => {
    if (isIntersecting) { target.classList.add('seen'); observer.unobserve(target); }
  }),{threshold:0.055});
  document.documentElement.classList.add('motion-ready');
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  document.addEventListener('focusin', e => e.target.closest('.reveal')?.classList.add('seen'));
}

const motionFigure = document.querySelector('.hero-visual');
const runner = document.querySelector('.hero-run');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let figureVisible = !('IntersectionObserver' in window);
let loadFailed = false;
function syncRunner() {
  if (reduceMotion.matches || !figureVisible || document.hidden || loadFailed) {
    runner.pause();
    return;
  }
  if (!runner.hasAttribute('src')) runner.src = runner.dataset.src;
  runner.muted = true;
  runner.play().catch(() => {});
}
runner.addEventListener('playing', () => motionFigure.setAttribute('data-video-ready',''));
runner.addEventListener('error', () => {
  loadFailed = true;
  motionFigure.removeAttribute('data-video-ready');
});
reduceMotion.addEventListener('change', syncRunner);
document.addEventListener('visibilitychange', syncRunner);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => { figureVisible = entry.isIntersecting; syncRunner(); }).observe(motionFigure);
} else syncRunner();
