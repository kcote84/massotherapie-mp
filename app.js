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
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(({isIntersecting,target}) => {
    if (isIntersecting) { target.classList.add('seen'); observer.unobserve(target); }
  }),{rootMargin:'0px 0px -16px 0px', threshold:0.06});
  document.documentElement.classList.add('motion-ready');
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  document.addEventListener('focusin', e => e.target.closest('.reveal')?.classList.add('seen'));
}

const hero = document.querySelector('.hero');
const tabList = hero.querySelector('.approach-tabs');
const tabs = [...tabList.querySelectorAll('.approach-tab')];
const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clips = new Map();

function updateMotionButton(clip) {
  clip.button.textContent = clip.video.paused ? 'Lire la vidéo' : 'Pause vidéo';
}

function syncClip(clip) {
  const active = hero.dataset.approach === clip.panel.id;
  clip.button.hidden = !active || Boolean(clip.video.error);
  const wantsPlayback = clip.preference === 'play' || (clip.preference === 'auto' && !reduceMotion.matches);
  if (!active || !clip.visible || document.hidden || clip.video.error || !wantsPlayback) {
    if (!clip.video.paused) clip.video.pause();
  } else if (clip.video.paused) {
    if (!clip.video.hasAttribute('src')) clip.video.src = clip.source;
    clip.video.play().catch(() => updateMotionButton(clip));
  }
}

const clipObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    const clip = clips.get(entry.target);
    clip.visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
    syncClip(clip);
  }
}, {threshold: 0.1}) : null;

for (const panel of panels) {
  const video = panel.querySelector('video');
  const link = panel.querySelector('.motion-toggle');
  const button = document.createElement('button');
  button.className = link.className;
  button.type = 'button';
  button.textContent = link.textContent;
  button.hidden = true;
  link.replaceWith(button);
  const clip = {panel, video, button, source: link.href, visible: !clipObserver, preference: 'auto'};
  clips.set(video, clip);
  video.muted = true;
  clipObserver?.observe(video);
  video.addEventListener('play', () => updateMotionButton(clip));
  video.addEventListener('pause', () => updateMotionButton(clip));
  video.addEventListener('error', () => {
    clipObserver?.unobserve(video);
    button.hidden = true;
    const poster = new Image();
    poster.src = video.poster;
    poster.alt = video.getAttribute('aria-label');
    video.replaceWith(poster);
  }, {once: true});
  button.addEventListener('click', () => {
    clip.preference = video.paused ? 'play' : 'pause';
    syncClip(clip);
    updateMotionButton(clip);
  });
}

function syncClips() { clips.forEach(syncClip); }
reduceMotion.addEventListener('change', () => {
  for (const clip of clips.values()) {
    if (clip.preference === 'play') clip.preference = 'auto';
    syncClip(clip);
  }
});
document.addEventListener('visibilitychange', syncClips);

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
  syncClips();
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
