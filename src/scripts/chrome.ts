// Shared theme, masthead and visit trace.
import { initTrace } from './trace';

const root = document.documentElement;

/* ───────── theme ───────── */

const theme = document.querySelector<HTMLButtonElement>('.theme');
if (theme) {
  theme.setAttribute('aria-pressed', String(root.dataset.theme === 'light'));
  theme.addEventListener('click', () => {
    const light = root.dataset.theme !== 'light';
    const next = light ? 'light' : 'dark';
    // Keep the reader in the same section when the diagrams and archives reflow.
    const anchor = document.elementsFromPoint(innerWidth / 2, innerHeight * .4)
      .find(el => el.matches('main > section, .part, .paper, .shelf-rows li'));
    const offset = anchor?.getBoundingClientRect().top ?? 0;
    function apply() {
      root.dataset.theme = next;
      theme?.setAttribute('aria-pressed', String(light));
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#ffffff' : '#0f0f0e');
      try {
        localStorage.setItem('theme', next);
      } catch {}
      window.dispatchEvent(new Event('themechange'));
      if (anchor && scrollY > 90) {
        const rect = anchor.getBoundingClientRect();
        const top = Math.max(offset, Math.min(90, innerHeight * .4 - rect.height / 2));
        window.scrollBy({ top: rect.top - top, behavior: 'instant' });
      }
    }
    if (light && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = theme.getBoundingClientRect();
      root.style.setProperty('--switch-origin', `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`);
      document.startViewTransition(apply);
    } else {
      apply();
    }
  });
}

/* ───────── masthead ───────── */

const masthead = document.querySelector<HTMLElement>('.masthead');
// the bottom edge of the masthead is the trace of this visit, one span per section (see trace.ts)
const onScroll = () => masthead?.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// on the home page the links are sections of the page; mark the one being read
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.masthead nav a[href^="#"]')];
if (navLinks.length) {
  const sectionIO = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const id = (e.target as HTMLElement).id;
        navLinks.forEach((a) => a.classList.toggle('is-current', a.hash === `#${id}`));
      }
    },
    { rootMargin: '-50% 0px -50% 0px' },
  );
  document.querySelectorAll('main > section[id]').forEach((s) => sectionIO.observe(s));
}

/* ───────── this visit as a trace ───────── */

initTrace();

const menu = document.querySelector<HTMLButtonElement>('.menu')!;
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target as Node)) closeMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
masthead?.addEventListener('focusout', e => {
  if (e.relatedTarget && !masthead.contains(e.relatedTarget as Node)) closeMenu();
});

const local = document.querySelector<HTMLTimeElement>('.local-time time')!;
const formatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
const tick = () => { local.textContent = formatter.format(new Date()); };
tick();
setInterval(tick, 30000);
