import { getMetadata } from '../../scripts/aem.js';
import { getSitePrefix, syncAuthState } from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

const COUNTRIES = [
  {
    code: 'US',
    title: 'United States',
    links: [
      {
        label: 'en-US', lang: 'en-US', locale: 'us/en', fullTree: true, title: 'WKND Adventures and Travel',
      },
      {
        label: 'es-US', lang: 'es-US', locale: 'us/es', fullTree: false, title: 'Español',
      },
    ],
  },
  {
    code: 'CA',
    title: 'Canada',
    links: [
      {
        label: 'en-CA', lang: 'en-CA', locale: 'ca/en', fullTree: true, title: 'WKND Adventures and Travel',
      },
      {
        label: 'fr-CA', lang: 'fr-CA', locale: 'ca/fr', fullTree: false, title: 'Français',
      },
    ],
  },
  {
    code: 'CH',
    title: 'Switzerland',
    links: [
      {
        label: 'de-CH', lang: 'de-CH', locale: 'ch/de', fullTree: false, title: 'Deutsch',
      },
      {
        label: 'fr-CH', lang: 'fr-CH', locale: 'ch/fr', fullTree: false, title: 'Français',
      },
      {
        label: 'it-CH', lang: 'it-CH', locale: 'ch/it', fullTree: false, title: 'Italiano',
      },
    ],
  },
  {
    code: 'DE',
    title: 'Germany',
    links: [{
      label: 'de-DE', lang: 'de-DE', locale: 'de/de', fullTree: false, title: 'Deutsch',
    }],
  },
  {
    code: 'FR',
    title: 'France',
    links: [{
      label: 'fr-FR', lang: 'fr-FR', locale: 'fr/fr', fullTree: false, title: 'Français',
    }],
  },
  {
    code: 'ES',
    title: 'Spain',
    links: [{
      label: 'es-ES', lang: 'es-ES', locale: 'es/es', fullTree: false, title: 'Español',
    }],
  },
  {
    code: 'IT',
    title: 'Italy',
    links: [{
      label: 'it-IT', lang: 'it-IT', locale: 'it/it', fullTree: false, title: 'Italiano',
    }],
  },
];

function computeLanguageHref(targetLocale, fullTree, prefix) {
  const currentPath = window.location.pathname;
  const relAfterPrefix = prefix && currentPath.startsWith(prefix)
    ? currentPath.slice(prefix.length)
    : currentPath;
  if (!fullTree) {
    return `${prefix}/${targetLocale}`;
  }
  const match = relAfterPrefix.match(/^\/(?:us|ca)\/en(\/.*)?$/i);
  const subPath = match && match[1] ? match[1] : '';
  if (subPath === '/ai-powered-search' && targetLocale !== 'us/en') {
    return `${prefix}/${targetLocale}`;
  }
  if (subPath.startsWith('/magazine/members-only') && targetLocale !== 'ca/en') {
    return `${prefix}/${targetLocale}/magazine`;
  }
  return `${prefix}/${targetLocale}${subPath}`;
}

async function openModalFragment(fragPath) {
  const existing = document.getElementById('wknd-modal');
  if (existing) existing.remove();

  const frag = await loadFragment(fragPath);
  if (!frag) return;

  const modal = document.createElement('div');
  modal.id = 'wknd-modal';
  modal.style.opacity = '0';
  modal.style.transition = 'opacity 0.3s ease';
  while (frag.firstElementChild) {
    modal.append(frag.firstElementChild);
  }
  document.body.append(modal);
  requestAnimationFrame(() => {
    modal.style.opacity = '1';
  });

  const onOutsideClick = (e) => {
    const active = document.getElementById('wknd-modal');
    if (!active) {
      document.removeEventListener('click', onOutsideClick);
      return;
    }
    if (!active.contains(e.target) && !e.target.closest('.wknd-sign-in-trigger')) {
      e.preventDefault();
      active.style.opacity = '0';
      setTimeout(() => active.remove(), 200);
      document.removeEventListener('click', onOutsideClick);
    }
  };

  setTimeout(() => {
    document.addEventListener('click', onOutsideClick);
  }, 50);
}

function buildUtilityBar(prefix, activeLocale, activeLang) {
  const util = document.createElement('div');
  util.className = 'header-utility';
  const inner = document.createElement('div');
  inner.className = 'header-utility-inner';

  // Sign-In / Sign-Out controls
  const authBox = document.createElement('div');
  authBox.className = 'header-signin-buttons';
  const greeting = document.createElement('span');
  greeting.className = 'header-greeting';
  const signInA = document.createElement('a');
  signInA.href = '#sign-in';
  signInA.className = 'header-signin-link wknd-sign-in-trigger';
  signInA.textContent = 'Sign In';
  const signOutA = document.createElement('a');
  signOutA.href = '#sign-out';
  signOutA.className = 'header-signout-link wknd-sign-in-trigger';
  signOutA.textContent = 'Sign Out';

  const refreshAuthUi = () => {
    const user = syncAuthState();
    if (user) {
      greeting.textContent = `Welcome, ${user}`;
      greeting.hidden = false;
      signInA.hidden = true;
      signOutA.hidden = false;
    } else {
      greeting.hidden = true;
      signInA.hidden = false;
      signOutA.hidden = true;
    }
  };
  refreshAuthUi();
  document.addEventListener('wknd-auth-change', refreshAuthUi);

  signInA.addEventListener('click', (e) => {
    e.preventDefault();
    openModalFragment(`${prefix}/fragments/sign-in`);
  });
  signOutA.addEventListener('click', (e) => {
    e.preventDefault();
    openModalFragment(`${prefix}/fragments/sign-out`);
  });

  authBox.append(greeting, signInA, signOutA);

  // Language Switcher
  const langCol = document.createElement('div');
  langCol.className = 'header-langnav-col';

  const activeCountry = COUNTRIES.find(
    (c) => c.links.some((l) => l.locale === activeLocale),
  ) || COUNTRIES[0];
  const activeFlagUrl = `${window.hlx.codeBasePath}/icons/country-flags/${activeCountry.code}.svg`;

  const toggleWrap = document.createElement('div');
  toggleWrap.className = 'header-langnav-toggle-wrap';
  const toggleBtn = document.createElement('a');
  toggleBtn.id = 'lang-nav-toggle-header';
  toggleBtn.href = '#langNavToggle';
  toggleBtn.className = 'header-langnav-toggle';
  toggleBtn.style.backgroundImage = `url('${activeFlagUrl}')`;
  toggleBtn.setAttribute('aria-label', `Toggle Language ${activeLang}`);
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.textContent = activeLang;
  toggleWrap.append(toggleBtn);

  const dropdown = document.createElement('nav');
  dropdown.className = 'header-langnav-menu';
  dropdown.setAttribute('role', 'navigation');
  const groupUl = document.createElement('ul');
  groupUl.className = 'header-langnav-countries';

  COUNTRIES.forEach((c) => {
    const cLi = document.createElement('li');
    cLi.className = 'header-langnav-country';
    const flagUrl = `${window.hlx.codeBasePath}/icons/country-flags/${c.code}.svg`;
    cLi.style.backgroundImage = `url('${flagUrl}')`;
    if (c.code === activeCountry.code) cLi.classList.add('is-active');

    const cTitle = document.createElement('span');
    cTitle.className = 'header-langnav-country-title';
    cTitle.textContent = c.title;
    cLi.append(cTitle);

    const subUl = document.createElement('ul');
    subUl.className = 'header-langnav-locales';
    c.links.forEach((l) => {
      const lLi = document.createElement('li');
      lLi.className = 'header-langnav-locale';
      if (l.locale === activeLocale) lLi.classList.add('is-active');
      const a = document.createElement('a');
      a.className = 'header-langnav-link';
      a.href = computeLanguageHref(l.locale, l.fullTree, prefix);
      a.hreflang = l.lang;
      a.lang = l.lang;
      a.title = l.title;
      a.textContent = l.label;
      lLi.append(a);
      subUl.append(lLi);
    });
    cLi.append(subUl);
    groupUl.append(cLi);
  });
  dropdown.append(groupUl);

  toggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const isOpen = dropdown.classList.toggle('show-menu');
    toggleBtn.classList.toggle('open', isOpen);
    toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) {
      const rect = toggleBtn.getBoundingClientRect();
      const desiredLeft = Math.max(8, Math.min(window.innerWidth - 368, rect.left - 240));
      dropdown.style.left = `${desiredLeft}px`;
    }
  });

  document.addEventListener('click', (e) => {
    if (!langCol.contains(e.target) && dropdown.classList.contains('show-menu')) {
      dropdown.classList.remove('show-menu');
      toggleBtn.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
  });

  langCol.append(toggleWrap, dropdown);
  inner.append(authBox, langCol);
  util.append(inner);
  return util;
}

function setupMobileDrawer(navItems) {
  const existingToggle = document.getElementById('toggle-nav');
  if (existingToggle) existingToggle.remove();
  const existingDrawer = document.getElementById('mobile-nav');
  if (existingDrawer) existingDrawer.remove();

  const toggleDiv = document.createElement('div');
  toggleDiv.id = 'toggle-nav';
  const toggleA = document.createElement('a');
  toggleA.href = '#mobile-nav';
  toggleA.className = 'mobile-toggle-btn';
  toggleA.setAttribute('aria-label', 'Open hidden mobile navigation');
  const iconI = document.createElement('i');
  iconI.className = 'header-icon-menu';
  iconI.setAttribute('aria-hidden', 'true');
  toggleA.append(iconI);
  toggleDiv.append(toggleA);

  const drawer = document.createElement('div');
  drawer.id = 'mobile-nav';
  drawer.className = 'header-mobile-drawer';
  const mNav = document.createElement('nav');
  const mUl = document.createElement('ul');
  navItems.forEach((item) => {
    const li = document.createElement('li');
    li.className = `mobile-nav-level-${item.level}`;
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.text;
    li.append(a);
    mUl.append(li);
  });
  mNav.append(mUl);
  drawer.append(mNav);

  const closeDrawer = () => {
    document.body.classList.remove('nav-panel-visible');
  };

  toggleA.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    document.body.classList.toggle('nav-panel-visible');
  });

  document.addEventListener('click', (e) => {
    if (
      document.body.classList.contains('nav-panel-visible')
      && !drawer.contains(e.target)
      && !toggleDiv.contains(e.target)
    ) {
      closeDrawer();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) closeDrawer();
  });

  document.body.append(toggleDiv, drawer);
}

export default async function decorate(block) {
  const prefix = getSitePrefix();
  const activeLocale = getMetadata('locale') || 'us/en';
  const activeLang = getMetadata('lang') || 'en-US';
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : `${prefix}/${activeLocale}/nav`;

  const fragment = await loadFragment(navPath);
  block.textContent = '';

  const outer = document.createElement('div');
  outer.className = 'header-fixed-shell';

  // 1. Top dark utility bar
  outer.append(buildUtilityBar(prefix, activeLocale, activeLang));

  // 2. Main white header bar
  const mainBar = document.createElement('div');
  mainBar.className = 'header-main-bar';
  const mainInner = document.createElement('div');
  mainInner.className = 'header-main-inner';

  let rootHref = `${prefix}/${activeLocale}`;
  let searchHref = `${prefix}/us/en/ai-powered-search`;
  const allNavItems = [];
  const desktopNavItems = [];

  if (fragment) {
    const sections = [...fragment.children];
    const brandSec = sections[0];
    const navSec = sections[1];
    const toolsSec = sections[2];

    const brandA = brandSec?.querySelector('a');
    if (brandA) rootHref = brandA.getAttribute('href') || rootHref;

    if (navSec) {
      const rootLi = navSec.querySelector('ul > li');
      if (rootLi) {
        const rootA = rootLi.querySelector(':scope > a, :scope > p > a');
        if (rootA) {
          allNavItems.push({
            level: 0,
            href: rootA.getAttribute('href') || rootHref,
            text: rootA.textContent.trim(),
          });
        }
        rootLi.querySelectorAll(':scope > ul > li').forEach((subLi) => {
          const a = subLi.querySelector(':scope > a, :scope > p > a');
          if (!a) return;
          const item = {
            level: 1,
            href: a.getAttribute('href') || '#',
            text: a.textContent.trim(),
          };
          allNavItems.push(item);
          desktopNavItems.push(item);
        });
      }
    }

    const searchA = toolsSec?.querySelector('a');
    if (searchA) searchHref = searchA.getAttribute('href') || searchHref;
  }

  // Logo column (uses crisp repo SVG `/icons/wknd-logo-dk.svg`)
  const logoCol = document.createElement('div');
  logoCol.className = 'header-logo-col';
  const logoLink = document.createElement('a');
  logoLink.className = 'header-logo-link';
  logoLink.href = rootHref;
  const logoImg = document.createElement('img');
  logoImg.src = `${window.hlx.codeBasePath}/icons/wknd-logo-dk.svg`;
  logoImg.alt = 'WKND Logo';
  logoImg.width = 128;
  logoImg.height = 48;
  logoLink.append(logoImg);
  logoCol.append(logoLink);

  // Desktop Navigation column
  const navCol = document.createElement('div');
  navCol.className = 'header-nav-col';
  const navEl = document.createElement('nav');
  navEl.className = 'header-desktop-nav';
  navEl.setAttribute('role', 'navigation');
  const navUl = document.createElement('ul');
  const curPath = window.location.pathname.replace(/\/+$/, '');

  desktopNavItems.forEach((item) => {
    const li = document.createElement('li');
    const cleanHref = item.href.replace(/\/+$/, '');
    if (curPath === cleanHref || curPath.startsWith(`${cleanHref}/`)) {
      li.classList.add('is-active');
    }
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.text;
    li.append(a);
    navUl.append(li);
  });
  navEl.append(navUl);
  navCol.append(navEl);

  // Search Icon Button column
  const searchCol = document.createElement('div');
  searchCol.className = 'header-search-col';
  const searchBtn = document.createElement('a');
  searchBtn.className = 'header-search-btn';
  searchBtn.href = searchHref;
  searchBtn.title = 'Search';
  searchBtn.setAttribute('aria-label', 'Search');
  const searchIcon = document.createElement('span');
  searchIcon.className = 'header-icon-search';
  searchIcon.setAttribute('aria-hidden', 'true');
  searchBtn.append(searchIcon);
  searchCol.append(searchBtn);

  mainInner.append(logoCol, navCol, searchCol);
  mainBar.append(mainInner);
  outer.append(mainBar);
  block.append(outer);

  setupMobileDrawer(allNavItems);
}
