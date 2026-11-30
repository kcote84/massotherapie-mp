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

const hero = document.querySelector('.hero');
const tabList = hero.querySelector('.approach-tabs');
const tabs = [...tabList.querySelectorAll('.approach-tab')];
const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
const sportFigure = hero.querySelector('.sport-visual');
const runner = sportFigure.querySelector('.hero-run');
const motionButton = sportFigure.querySelector('.motion-toggle');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let figureVisible = !('IntersectionObserver' in window);
let pausedByVisitor = false;
let loadFailed = false;

function updateMotionButton() {
  motionButton.textContent = runner.paused ? 'Lire la vidéo' : 'Pause vidéo';
}

function syncRunner() {
  const canPlay = hero.dataset.approach === 'massage-sportif' &&
    figureVisible && !reduceMotion.matches && !document.hidden && !loadFailed;
  motionButton.hidden = !canPlay;
  if (!canPlay || pausedByVisitor) {
    runner.pause();
    return;
  }
  if (!runner.hasAttribute('src')) runner.src = runner.dataset.src;
  runner.muted = true;
  runner.play().catch(updateMotionButton);
}

runner.addEventListener('playing', () => {
  sportFigure.setAttribute('data-video-ready', '');
  updateMotionButton();
});
runner.addEventListener('pause', updateMotionButton);
runner.addEventListener('error', () => {
  loadFailed = true;
  sportFigure.removeAttribute('data-video-ready');
  syncRunner();
});
motionButton.addEventListener('click', () => {
  pausedByVisitor = !runner.paused;
  syncRunner();
});
reduceMotion.addEventListener('change', syncRunner);
document.addEventListener('visibilitychange', syncRunner);

function activateApproach(tab) {
  const activeId = tab.hash.slice(1);
  if (panels.some(panel => panel.id !== activeId && panel.contains(document.activeElement))) {
    tab.focus({preventScroll: true});
  }
  hero.style.setProperty('--approach-index', tabs.indexOf(tab));
  hero.dataset.approach = activeId;
  tabs.forEach((item, index) => {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    panels[index].inert = !active;
    panels[index].setAttribute('aria-hidden', String(!active));
    panels[index].tabIndex = active ? 0 : -1;
  });
  syncRunner();
}

function followTab(tab) {
  activateApproach(tab);
  if (location.hash !== tab.hash) history.replaceState(history.state, '', tab.hash);
}

tabList.setAttribute('role', 'tablist');
tabList.setAttribute('aria-label', 'Approches de massage');
hero.style.setProperty('--approach-count', tabs.length);
tabs.forEach((tab, index) => {
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panels[index].id);
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    followTab(tab);
  });
  tab.addEventListener('keydown', event => {
    let next;
    switch (event.key) {
      case 'ArrowRight': next = tabs[(index + 1) % tabs.length]; break;
      case 'ArrowLeft': next = tabs[(index + tabs.length - 1) % tabs.length]; break;
      case 'Home': next = tabs[0]; break;
      case 'End': next = tabs[tabs.length - 1]; break;
      case ' ': next = tab; break;
      default: return;
    }
    event.preventDefault();
    next.focus({preventScroll: true});
    followTab(next);
  });
});

function tabForLocation() { return tabs.find(tab => tab.hash === location.hash); }
activateApproach(tabForLocation() || document.getElementById('choix-therapeutique'));
window.addEventListener('hashchange', () => {
  const tab = tabForLocation();
  if (tab) activateApproach(tab);
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    figureVisible = entry.isIntersecting;
    syncRunner();
  }).observe(sportFigure);
}
