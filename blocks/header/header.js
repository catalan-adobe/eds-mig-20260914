import {
  SITE_ROOT,
  getFragmentPaths,
  getLocaleContext,
  openSignInModal,
} from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(min-width: 1025px)');

const DEFAULT_COUNTRIES = [
  {
    name: 'United States',
    flag: 'us',
    locales: [
      { code: 'en-US', country: 'us', lang: 'en' },
      { code: 'es-US', country: 'us', lang: 'es' },
    ],
  },
  {
    name: 'Canada',
    flag: 'ca',
    locales: [
      { code: 'en-CA', country: 'ca', lang: 'en' },
      { code: 'fr-CA', country: 'ca', lang: 'fr' },
    ],
  },
  {
    name: 'Switzerland',
    flag: 'ch',
    locales: [
      { code: 'de-CH', country: 'ch', lang: 'de' },
      { code: 'fr-CH', country: 'ch', lang: 'fr' },
      { code: 'it-CH', country: 'ch', lang: 'it' },
    ],
  },
  {
    name: 'Germany',
    flag: 'de',
    locales: [{ code: 'de-DE', country: 'de', lang: 'de' }],
  },
  {
    name: 'France',
    flag: 'fr',
    locales: [{ code: 'fr-FR', country: 'fr', lang: 'fr' }],
  },
  {
    name: 'Spain',
    flag: 'es',
    locales: [{ code: 'es-ES', country: 'es', lang: 'es' }],
  },
  {
    name: 'Italy',
    flag: 'it',
    locales: [{ code: 'it-IT', country: 'it', lang: 'it' }],
  },
];

const COUNTRY_NAME_TO_FLAG = {
  'united states': 'us',
  canada: 'ca',
  switzerland: 'ch',
  germany: 'de',
  france: 'fr',
  spain: 'es',
  italy: 'it',
};

function cleanPath(pathname) {
  return pathname.replace(/\.html$/i, '').replace(/\/$/, '') || '/';
}

async function loadFirstAvailableFragment(paths) {
  for (let i = 0; i < paths.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const frag = await loadFragment(paths[i]);
    if (frag) return frag;
  }
  return null;
}

/**
 * Parses authored country/locale nested lists in the utility section,
 * falling back to the 11 WKND locales.
 * Guards against Helix wrapping parent items/links in `<p>` (`:scope > a, :scope > p > a`).
 * @param {Element|null} utilitySection Authored utility section element
 * @returns {Array<object>}
 */
function parseCountries(utilitySection) {
  const rootList = utilitySection ? utilitySection.querySelector('ul') : null;
  if (rootList) {
    const groups = [];
    rootList.querySelectorAll(':scope > li').forEach((countryLi) => {
      const nestedUl = countryLi.querySelector(':scope > ul');
      let countryName = '';
      const directP = countryLi.querySelector(':scope > p');
      if (directP) {
        countryName = directP.textContent.trim();
      } else {
        countryLi.childNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            countryName += node.textContent;
          }
        });
        countryName = countryName.trim();
      }

      const locales = [];
      if (nestedUl) {
        nestedUl.querySelectorAll(':scope > li').forEach((localeLi) => {
          const link = localeLi.querySelector(':scope > a, :scope > p > a');
          if (!link) return;
          const code = link.textContent.trim();
          const rawHref = link.getAttribute('href') || '';
          const match = rawHref.match(/\/([a-z]{2})\/([a-z]{2})(?:\/|$|\.html$)/i);
          const country = match ? match[1].toLowerCase() : (code.split('-')[1] || 'us').toLowerCase();
          const lang = match ? match[2].toLowerCase() : (code.split('-')[0] || 'en').toLowerCase();
          const href = rawHref.startsWith(SITE_ROOT) ? rawHref : `${SITE_ROOT}/${country}/${lang}`;
          locales.push({
            code,
            href,
            country,
            lang,
          });
        });
      }

      if (locales.length > 0) {
        const flag = COUNTRY_NAME_TO_FLAG[countryName.toLowerCase()] || locales[0].country || 'us';
        groups.push({ name: countryName, flag, locales });
      }
    });
    if (groups.length > 0) return groups;
  }

  return DEFAULT_COUNTRIES.map((group) => ({
    name: group.name,
    flag: group.flag,
    locales: group.locales.map((loc) => ({
      ...loc,
      href: `${SITE_ROOT}/${loc.country}/${loc.lang}`,
    })),
  }));
}

/**
 * Builds the top dark utility bar with Sign In trigger and 11-locale Language Switcher dropdown.
 * @param {Element|null} utilitySection Authored utility section
 * @returns {HTMLElement}
 */
function buildUtilityBar(utilitySection) {
  const bar = document.createElement('div');
  bar.className = 'header-utility';

  const inner = document.createElement('div');
  inner.className = 'header-utility-inner';

  // Sign In / Auth controls
  const authWrap = document.createElement('div');
  authWrap.className = 'header-auth';

  const authoredSignIn = utilitySection
    ? utilitySection.querySelector('a[href="#sign-in"], :scope a')
    : null;
  const signInLabel = authoredSignIn && authoredSignIn.getAttribute('href') === '#sign-in'
    ? authoredSignIn.textContent.trim()
    : 'Sign In';

  const greetingEl = document.createElement('span');
  greetingEl.className = 'header-greeting';
  greetingEl.hidden = true;

  const signInBtn = document.createElement('button');
  signInBtn.type = 'button';
  signInBtn.className = 'header-signin-btn';
  signInBtn.textContent = signInLabel;

  const signOutBtn = document.createElement('button');
  signOutBtn.type = 'button';
  signOutBtn.className = 'header-signout-btn';
  signOutBtn.textContent = 'Sign Out';
  signOutBtn.hidden = true;

  const syncUserState = () => {
    let username = '';
    try {
      username = sessionStorage.getItem('wknd-user') || '';
    } catch {
      username = '';
    }
    if (username) {
      greetingEl.textContent = `Welcome, ${username}`;
      greetingEl.hidden = false;
      signInBtn.hidden = true;
      signOutBtn.hidden = false;
    } else {
      greetingEl.hidden = true;
      signInBtn.hidden = false;
      signOutBtn.hidden = true;
    }
  };

  signInBtn.addEventListener('click', () => openSignInModal(signInBtn));
  signOutBtn.addEventListener('click', () => {
    try {
      sessionStorage.removeItem('wknd-user');
    } catch {
      // ignore
    }
    syncUserState();
  });
  document.addEventListener('wknd:signin', syncUserState);
  syncUserState();

  authWrap.append(greetingEl, signInBtn, signOutBtn);

  // Language Switcher
  const countries = parseCountries(utilitySection);
  const { country: activeCountry, lang: activeLang } = getLocaleContext();
  const activeCode = `${activeLang.toLowerCase()}-${activeCountry.toUpperCase()}`;

  const langWrap = document.createElement('div');
  langWrap.className = 'header-lang';

  const langBtn = document.createElement('button');
  langBtn.type = 'button';
  langBtn.className = 'header-lang-toggle';
  langBtn.setAttribute('aria-expanded', 'false');
  langBtn.setAttribute('aria-haspopup', 'true');
  langBtn.setAttribute('aria-label', `Language: ${activeCode}`);
  langBtn.innerHTML = `
    <img class="header-lang-flag" src="${window.hlx.codeBasePath}/icons/${activeCountry}.svg" alt="" width="25" height="17">
    <span class="header-lang-label">${activeCode}</span>
  `;

  const langMenu = document.createElement('div');
  langMenu.className = 'header-lang-menu';
  langMenu.hidden = true;

  const countryUl = document.createElement('ul');
  countryUl.className = 'header-lang-countries';

  countries.forEach((group) => {
    const li = document.createElement('li');
    li.className = 'header-lang-country';

    const flagImg = document.createElement('img');
    flagImg.className = 'header-lang-country-flag';
    flagImg.src = `${window.hlx.codeBasePath}/icons/${group.flag}.svg`;
    flagImg.alt = '';
    flagImg.width = 25;
    flagImg.height = 17;

    const groupBody = document.createElement('div');
    groupBody.className = 'header-lang-country-body';

    const title = document.createElement('span');
    title.className = 'header-lang-country-title';
    title.textContent = group.name;

    const localeUl = document.createElement('ul');
    localeUl.className = 'header-lang-locales';

    group.locales.forEach((loc) => {
      const locLi = document.createElement('li');
      const a = document.createElement('a');
      a.href = loc.href;
      a.textContent = loc.code;
      if (loc.country === activeCountry && loc.lang === activeLang) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'true');
      }
      locLi.append(a);
      localeUl.append(locLi);
    });

    groupBody.append(title, localeUl);
    li.append(flagImg, groupBody);
    countryUl.append(li);
  });

  langMenu.append(countryUl);
  langWrap.append(langBtn, langMenu);

  const setLangOpen = (open) => {
    langBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    langMenu.hidden = !open;
  };

  langBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = langBtn.getAttribute('aria-expanded') === 'true';
    setLangOpen(!isOpen);
  });

  document.addEventListener('click', (e) => {
    if (!langWrap.contains(e.target)) setLangOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && langBtn.getAttribute('aria-expanded') === 'true') {
      setLangOpen(false);
      langBtn.focus();
    }
  });

  inner.append(authWrap, langWrap);
  bar.append(inner);
  return bar;
}

/**
 * Builds the WKND brand logo link using local `/icons/wknd-logo-dk.svg`.
 * @param {Element|null} brandSection Authored brand section
 * @returns {HTMLElement}
 */
function buildBrand(brandSection) {
  const { country, lang } = getLocaleContext();
  const brand = document.createElement('div');
  brand.className = 'nav-brand';

  const authoredLink = brandSection ? brandSection.querySelector('a[href]') : null;
  const homeHref = authoredLink
    ? authoredLink.getAttribute('href')
    : `${SITE_ROOT}/${country}/${lang}`;

  const link = document.createElement('a');
  link.href = homeHref;
  link.setAttribute('aria-label', 'WKND Home');

  const img = document.createElement('img');
  img.src = `${window.hlx.codeBasePath}/icons/wknd-logo-dk.svg`;
  img.alt = 'WKND Logo';
  img.width = 128;
  img.height = 48;

  link.append(img);
  brand.append(link);
  return brand;
}

/**
 * Builds the main navigation sections list, guarding against `<p>`-wrapped
 * parent links (`:scope > a, :scope > p > a`).
 * @param {Element|null} sectionsEl Authored sections container
 * @returns {HTMLElement}
 */
function buildNavSections(sectionsEl) {
  const wrapper = document.createElement('div');
  wrapper.className = 'nav-sections';

  const ul = document.createElement('ul');
  ul.className = 'nav-list';

  const currentPath = cleanPath(window.location.pathname);
  const sourceList = sectionsEl ? sectionsEl.querySelector('ul') : null;

  if (sourceList) {
    sourceList.querySelectorAll(':scope > li').forEach((item) => {
      const link = item.querySelector(':scope > a, :scope > p > a');
      if (!link) return;

      const li = document.createElement('li');
      li.className = 'nav-item';

      const a = document.createElement('a');
      a.className = 'nav-link';
      a.href = link.getAttribute('href') || '#';
      a.textContent = link.textContent.trim();

      const linkPath = cleanPath(new URL(a.href, window.location.origin).pathname);
      const isSectionMatch = linkPath.split('/').filter(Boolean).length > 3
        && currentPath.startsWith(`${linkPath}/`);
      if (currentPath === linkPath || isSectionMatch) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }

      li.append(a);

      const subList = item.querySelector(':scope > ul');
      if (subList) {
        li.classList.add('nav-drop');
        li.setAttribute('aria-expanded', 'false');
        const childUl = document.createElement('ul');
        childUl.className = 'nav-sublist';
        subList.querySelectorAll(':scope > li').forEach((subLi) => {
          const subLink = subLi.querySelector(':scope > a, :scope > p > a');
          if (!subLink) return;
          const cLi = document.createElement('li');
          const cA = document.createElement('a');
          cA.href = subLink.getAttribute('href') || '#';
          cA.textContent = subLink.textContent.trim();
          cLi.append(cA);
          childUl.append(cLi);
        });
        li.append(childUl);
      }

      ul.append(li);
    });
  } else {
    const { country, lang } = getLocaleContext();
    const base = `${SITE_ROOT}/${country}/${lang}`;
    [
      ['Magazine', `${base}/magazine`],
      ['Adventures', `${base}/adventures`],
      ['FAQs', `${base}/faqs`],
      ['About Us', `${base}/about-us`],
    ].forEach(([label, href]) => {
      const li = document.createElement('li');
      li.className = 'nav-item';
      const a = document.createElement('a');
      a.className = 'nav-link';
      a.href = href;
      a.textContent = label;
      if (currentPath === href || currentPath.startsWith(`${href}/`)) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
      li.append(a);
      ul.append(li);
    });
  }

  wrapper.append(ul);
  return wrapper;
}

/**
 * Builds the WKND Search input form in the header tools area.
 * Submitting navigates to `/wknd-site-gc-0112-02/us/en/ai-powered-search?q=...`.
 * @param {Element|null} toolsSection Authored tools section
 * @returns {HTMLElement}
 */
function buildSearchTools(toolsSection) {
  const tools = document.createElement('div');
  tools.className = 'nav-tools';

  const authoredSearchLink = toolsSection ? toolsSection.querySelector('a[href]') : null;
  let searchAction = `${SITE_ROOT}/us/en/ai-powered-search`;
  if (authoredSearchLink) {
    const rawHref = authoredSearchLink.getAttribute('href') || '';
    if (rawHref.startsWith('/')) {
      searchAction = rawHref.startsWith(SITE_ROOT)
        ? rawHref.split('?')[0]
        : `${SITE_ROOT}${rawHref.split('?')[0]}`;
    }
  }

  const form = document.createElement('form');
  form.className = 'header-search-form';
  form.setAttribute('role', 'search');
  form.setAttribute('action', searchAction);
  form.setAttribute('method', 'get');

  const input = document.createElement('input');
  input.type = 'search';
  input.name = 'q';
  input.className = 'header-search-input';
  input.placeholder = 'Search';
  input.setAttribute('aria-label', 'Search');
  input.autocomplete = 'off';

  const iconBtn = document.createElement('button');
  iconBtn.type = 'submit';
  iconBtn.className = 'header-search-submit';
  iconBtn.setAttribute('aria-label', 'Submit search');
  iconBtn.innerHTML = '<span class="wkndicon-search" aria-hidden="true"></span>';

  const existingQuery = new URLSearchParams(window.location.search).get('q');
  if (existingQuery) {
    input.value = existingQuery;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    const isExpanded = form.classList.contains('is-open');
    if (!q && !isExpanded && document.activeElement !== input) {
      form.classList.add('is-open');
      input.focus();
      return;
    }
    const targetUrl = new URL(searchAction, window.location.origin);
    if (q) {
      targetUrl.searchParams.set('q', q);
    }
    window.location.href = `${targetUrl.pathname}${targetUrl.search}`;
  });

  form.addEventListener('focusout', (e) => {
    if (!form.contains(e.relatedTarget) && !input.value.trim()) {
      form.classList.remove('is-open');
    }
  });

  form.append(iconBtn, input);
  tools.append(form);
  return tools;
}

/**
 * Loads and decorates the WKND header block.
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const fragment = await loadFirstAvailableFragment(getFragmentPaths('nav'));
  block.textContent = '';

  const sections = fragment ? [...fragment.children] : [];
  let utilitySection = null;
  let brandSection = null;
  let navSectionEl = null;
  let toolsSection = null;

  if (sections.length >= 4) {
    [utilitySection, brandSection, navSectionEl, toolsSection] = sections;
  } else {
    [brandSection, navSectionEl, toolsSection] = sections;
  }

  const headerShell = document.createElement('div');
  headerShell.className = 'header-shell';

  const utilityBar = buildUtilityBar(utilitySection);

  const navBar = document.createElement('div');
  navBar.className = 'nav-wrapper';

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.setAttribute('aria-expanded', 'false');

  // Mobile hamburger button (< 1025px)
  const hamburger = document.createElement('div');
  hamburger.className = 'nav-hamburger';
  const hamburgerBtn = document.createElement('button');
  hamburgerBtn.type = 'button';
  hamburgerBtn.setAttribute('aria-controls', 'mobile-nav-drawer');
  hamburgerBtn.setAttribute('aria-expanded', 'false');
  hamburgerBtn.setAttribute('aria-label', 'Open navigation');
  hamburgerBtn.innerHTML = '<span class="wkndicon-menu" aria-hidden="true"></span>';
  hamburger.append(hamburgerBtn);

  const brand = buildBrand(brandSection);
  const navSections = buildNavSections(navSectionEl);
  const tools = buildSearchTools(toolsSection);

  // Mobile slide-out drawer (< 1025px)
  const drawerBackdrop = document.createElement('div');
  drawerBackdrop.className = 'mobile-nav-backdrop';
  drawerBackdrop.hidden = true;

  const drawer = document.createElement('aside');
  drawer.id = 'mobile-nav-drawer';
  drawer.className = 'mobile-nav-drawer';
  drawer.setAttribute('aria-label', 'Mobile navigation');
  drawer.setAttribute('aria-hidden', 'true');

  const drawerClose = document.createElement('button');
  drawerClose.type = 'button';
  drawerClose.className = 'mobile-nav-close';
  drawerClose.setAttribute('aria-label', 'Close navigation');
  drawerClose.innerHTML = '&times;';

  const drawerList = navSections.querySelector('ul').cloneNode(true);
  drawer.append(drawerClose, drawerList);

  const setMobileOpen = (open) => {
    const shouldOpen = Boolean(open) && !isDesktop.matches;
    nav.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    hamburgerBtn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    hamburgerBtn.setAttribute('aria-label', shouldOpen ? 'Close navigation' : 'Open navigation');
    drawer.classList.toggle('open', shouldOpen);
    drawer.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
    drawerBackdrop.hidden = !shouldOpen;
    document.body.classList.toggle('nav-drawer-open', shouldOpen);
  };

  hamburgerBtn.addEventListener('click', () => {
    const isOpen = nav.getAttribute('aria-expanded') === 'true';
    setMobileOpen(!isOpen);
  });

  drawerClose.addEventListener('click', () => {
    setMobileOpen(false);
    hamburgerBtn.focus();
  });

  drawerBackdrop.addEventListener('click', () => setMobileOpen(false));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.getAttribute('aria-expanded') === 'true') {
      setMobileOpen(false);
      hamburgerBtn.focus();
    }
  });

  isDesktop.addEventListener('change', () => {
    if (isDesktop.matches) setMobileOpen(false);
  });

  // Sticky scroll-shrink behavior (`header.scrolled` and `body.scrolly`)
  const headerEl = block.closest('header');
  const updateScrolled = () => {
    const scrolled = window.scrollY > 15;
    if (headerEl) headerEl.classList.toggle('scrolled', scrolled);
    block.classList.toggle('scrolled', scrolled);
    document.body.classList.toggle('scrolly', scrolled);
  };
  updateScrolled();
  window.addEventListener('scroll', updateScrolled, { passive: true });

  nav.append(hamburger, brand, navSections, tools);
  navBar.append(nav);
  headerShell.append(utilityBar, navBar, drawerBackdrop, drawer);
  block.append(headerShell);
}
