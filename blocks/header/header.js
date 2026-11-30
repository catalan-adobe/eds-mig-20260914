import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

function parsePageLangLinks() {
  const raw = getMetadata('lang-links');
  const map = new Map();
  if (!raw) return map;
  raw.split(',').forEach((entry) => {
    const idx = entry.indexOf(':');
    if (idx > 0) {
      const keyPart = entry.slice(0, idx).trim();
      const href = entry.slice(idx + 1).trim();
      const active = keyPart.endsWith('*');
      const code = active ? keyPart.slice(0, -1) : keyPart;
      map.set(code, { href, active });
    }
  });
  return map;
}

function showSignModal(kind) {
  let modal = document.getElementById('wknd-modal');
  if (modal) modal.remove();

  modal = document.createElement('div');
  modal.id = 'wknd-modal';

  if (kind === 'sign-in') {
    modal.innerHTML = `
      <div class="wknd-modal-box">
        <h1 class="title-underline">Sign In</h1>
        <h3>Welcome Back</h3>
        <form class="wknd-sign-in-form" autocomplete="off">
          <div class="wknd-form-row">
            <input type="text" name="j_username" placeholder="USERNAME" aria-label="USERNAME" class="wknd-form-input" required />
          </div>
          <div class="wknd-form-row">
            <input type="password" name="j_password" placeholder="PASSWORD" aria-label="PASSWORD" class="wknd-form-input" required />
          </div>
          <div class="wknd-form-forgot">
            <p><a href="#">FORGOT YOUR PASSWORD?</a></p>
          </div>
          <div class="wknd-form-actions">
            <button type="submit" class="wknd-form-button">SIGN IN</button>
          </div>
        </form>
        <hr class="wknd-modal-hr" />
      </div>
    `;
  } else {
    modal.innerHTML = `
      <div class="wknd-modal-box">
        <h1 class="title-underline">Sign Out</h1>
        <h3>Sure you want to sign out?</h3>
        <p class="wknd-modal-copy">There's a bunch of great content only available to signed in users you'll miss out on!</p>
        <hr class="wknd-modal-hr" />
        <form class="wknd-sign-in-form">
          <div class="wknd-form-actions">
            <button type="submit" class="wknd-form-button">YES, SIGN ME OUT</button>
          </div>
        </form>
      </div>
    `;
  }

  document.body.append(modal);
  requestAnimationFrame(() => {
    modal.classList.add('open');
  });

  const form = modal.querySelector('form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (kind === 'sign-in') {
      const user = (form.querySelector('input[name="j_username"]')?.value || 'WKND Member').trim();
      sessionStorage.setItem('wknd-user', user);
      document.body.classList.remove('anonymous');
    } else {
      sessionStorage.removeItem('wknd-user');
      document.body.classList.add('anonymous');
    }
    window.dispatchEvent(new CustomEvent('wknd-auth-change'));
    modal.remove();
  });

  const onOutsideClick = (e) => {
    if (!modal.contains(e.target) && !e.target.closest('.wknd-sign-in-buttons')) {
      modal.remove();
      document.removeEventListener('click', onOutsideClick);
    }
  };
  setTimeout(() => {
    document.addEventListener('click', onOutsideClick);
  }, 0);
}

function buildUtilityBar(utilitySection) {
  const bar = document.createElement('div');
  bar.className = 'wknd-utility';

  const grid = document.createElement('div');
  grid.className = 'wknd-utility-inner';

  // Auth buttons column
  const signCol = document.createElement('div');
  signCol.className = 'wknd-sign-in-buttons';
  const greeting = document.createElement('span');
  greeting.className = 'wknd-greeting';
  const signInBtn = document.createElement('a');
  signInBtn.href = '#sign-in';
  signInBtn.className = 'wknd-auth-link wknd-sign-in';
  signInBtn.textContent = 'Sign In';
  const signOutBtn = document.createElement('a');
  signOutBtn.href = '#sign-out';
  signOutBtn.className = 'wknd-auth-link wknd-sign-out';
  signOutBtn.textContent = 'Sign Out';

  const syncAuthUI = () => {
    const user = sessionStorage.getItem('wknd-user');
    if (user) {
      document.body.classList.remove('anonymous');
      greeting.textContent = `Welcome, ${user}`;
      greeting.hidden = false;
      signInBtn.hidden = true;
      signOutBtn.hidden = false;
    } else {
      document.body.classList.add('anonymous');
      greeting.hidden = true;
      signInBtn.hidden = false;
      signOutBtn.hidden = true;
    }
  };
  syncAuthUI();
  window.addEventListener('wknd-auth-change', syncAuthUI);

  signInBtn.addEventListener('click', (e) => {
    e.preventDefault();
    showSignModal('sign-in');
  });
  signOutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    showSignModal('sign-out');
  });

  signCol.append(greeting, signInBtn, signOutBtn);

  // Language navigation column
  const langCol = document.createElement('div');
  langCol.className = 'wknd-langnav';
  const pageLangLinks = parsePageLangLinks();
  let activeLangCode = getMetadata('lang') || 'en-US';
  let activeCountryCode = 'us';

  const navPanel = document.createElement('nav');
  navPanel.className = 'wknd-langnav-panel';
  navPanel.setAttribute('aria-label', 'Language switcher');
  const rootUl = document.createElement('ul');
  rootUl.className = 'wknd-langnav-group';

  const srcList = utilitySection?.querySelector('ul');
  if (srcList) {
    [...srcList.children].forEach((li) => {
      const labelEl = li.querySelector(':scope > p') || li.firstChild;
      const rawLabel = (labelEl?.textContent || '').trim();
      const [countryName, ccRaw] = rawLabel.split('|');
      const cc = (ccRaw || 'US').trim().toLowerCase();

      const countryLi = document.createElement('li');
      countryLi.className = `wknd-langnav-country wknd-flag-${cc}`;

      const titleSpan = document.createElement('span');
      titleSpan.className = 'wknd-langnav-country-title';
      titleSpan.textContent = (countryName || '').trim();
      countryLi.append(titleSpan);

      const subUl = document.createElement('ul');
      subUl.className = 'wknd-langnav-sub';
      li.querySelectorAll(':scope > ul > li').forEach((subLi) => {
        const a = subLi.querySelector('a');
        if (!a) return;
        const code = a.textContent.trim();
        const override = pageLangLinks.get(code);
        const href = override ? override.href : a.getAttribute('href');
        const isActive = override ? override.active : Boolean(subLi.querySelector('strong'));

        if (isActive) {
          activeLangCode = code;
          activeCountryCode = cc;
          countryLi.classList.add('active');
        }

        const itemLi = document.createElement('li');
        itemLi.className = `wknd-langnav-item${isActive ? ' active' : ''}`;
        const link = document.createElement('a');
        link.href = href;
        link.lang = code;
        link.title = a.title || code;
        link.textContent = code;
        itemLi.append(link);
        subUl.append(itemLi);
      });

      countryLi.append(subUl);
      rootUl.append(countryLi);
    });
  }
  navPanel.append(rootUl);

  const toggleWrap = document.createElement('div');
  toggleWrap.className = 'wknd-langnav-toggle';
  const toggleLink = document.createElement('a');
  toggleLink.href = '#langNavToggle';
  toggleLink.className = `wknd-flag-${activeCountryCode}`;
  toggleLink.setAttribute('aria-label', `Toggle Language ${activeLangCode}`);
  toggleLink.setAttribute('aria-expanded', 'false');
  toggleLink.textContent = activeLangCode;

  toggleLink.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const isOpen = navPanel.classList.toggle('show-menu');
    toggleLink.classList.toggle('open', isOpen);
    toggleLink.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      const rect = toggleLink.getBoundingClientRect();
      const leftPos = Math.max(8, Math.min(window.innerWidth - 368, rect.left - 240));
      navPanel.style.left = `${leftPos}px`;
    }
  });

  document.addEventListener('click', (e) => {
    if (!langCol.contains(e.target) && toggleLink.classList.contains('open')) {
      navPanel.classList.remove('show-menu');
      toggleLink.classList.remove('open');
      toggleLink.setAttribute('aria-expanded', 'false');
    }
  });

  toggleWrap.append(toggleLink);
  langCol.append(toggleWrap, navPanel);
  grid.append(signCol, langCol);
  bar.append(grid);
  return bar;
}

function setupMobileDrawer(navListClone) {
  document.getElementById('toggle-nav')?.remove();
  document.getElementById('mobile-nav')?.remove();

  const toggleDiv = document.createElement('div');
  toggleDiv.id = 'toggle-nav';
  const toggleBtn = document.createElement('a');
  toggleBtn.href = '#mobile-nav';
  toggleBtn.className = 'toggle';
  toggleBtn.setAttribute('aria-label', 'Open hidden mobile navigation');
  const icon = document.createElement('i');
  icon.className = 'wknd-icon wknd-icon-menu';
  icon.setAttribute('aria-hidden', 'true');
  toggleBtn.append(icon);
  toggleDiv.append(toggleBtn);

  const drawer = document.createElement('div');
  drawer.id = 'mobile-nav';
  drawer.className = 'wknd-mobile-nav';
  const mobileNavEl = document.createElement('nav');
  mobileNavEl.setAttribute('aria-label', 'Mobile navigation');
  mobileNavEl.append(navListClone);
  drawer.append(mobileNavEl);

  toggleBtn.addEventListener('click', (e) => {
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
      document.body.classList.remove('nav-panel-visible');
    }
  });

  document.body.append(toggleDiv, drawer);
}

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/wknd-site-gc2/us/en/nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';
  if (!fragment) return;

  const sections = [...fragment.children];
  const [utilitySec, brandSec, navSec, toolsSec] = sections;

  const wrapper = document.createElement('div');
  wrapper.className = 'wknd-header-fixed';

  // 1. Utility dark bar
  wrapper.append(buildUtilityBar(utilitySec));

  // 2. Main white bar
  const mainBar = document.createElement('div');
  mainBar.className = 'wknd-header-bar';
  const inner = document.createElement('div');
  inner.className = 'wknd-header-inner';

  // Brand logo (use repo crisp SVG directly so there is zero network delay)
  const logoCol = document.createElement('div');
  logoCol.className = 'wknd-header-logo';
  const srcBrandLink = brandSec?.querySelector('a');
  const logoLink = document.createElement('a');
  logoLink.href = srcBrandLink?.getAttribute('href') || '/wknd-site-gc2/us/en';
  const logoImg = document.createElement('img');
  logoImg.src = `${window.hlx.codeBasePath}/icons/wknd-logo-dk.svg`;
  logoImg.alt = 'WKND Logo';
  logoLink.append(logoImg);
  logoCol.append(logoLink);

  // Navigation items
  const navCol = document.createElement('div');
  navCol.className = 'wknd-header-nav';
  const navEl = document.createElement('nav');
  navEl.setAttribute('aria-label', 'Primary navigation');
  const groupUl = document.createElement('ul');
  groupUl.className = 'wknd-nav-group';

  const currentPath = window.location.pathname.replace(/\/$/, '');
  const srcL0 = navSec?.querySelector('ul > li');
  if (srcL0) {
    const l0Li = document.createElement('li');
    l0Li.className = 'wknd-nav-l0';
    const a0 = srcL0.querySelector(':scope > p > a, :scope > a');
    if (a0) {
      const homeLink = document.createElement('a');
      homeLink.href = a0.getAttribute('href');
      homeLink.className = 'wknd-nav-link wknd-nav-link-l0';
      homeLink.textContent = a0.textContent.trim();
      l0Li.append(homeLink);
    }

    const subUl = document.createElement('ul');
    subUl.className = 'wknd-nav-sub';
    srcL0.querySelectorAll(':scope > ul > li > a').forEach((a1) => {
      const li1 = document.createElement('li');
      li1.className = 'wknd-nav-l1';
      const href1 = a1.getAttribute('href');
      const cleanHref = href1.replace(/\/$/, '');
      if (currentPath === cleanHref || currentPath.startsWith(`${cleanHref}/`)) {
        li1.classList.add('active');
      }
      const link1 = document.createElement('a');
      link1.href = href1;
      link1.className = 'wknd-nav-link';
      link1.textContent = a1.textContent.trim();
      if (currentPath === cleanHref) link1.setAttribute('aria-current', 'page');
      li1.append(link1);
      subUl.append(li1);
    });
    l0Li.append(subUl);
    groupUl.append(l0Li);
  }
  navEl.append(groupUl);
  navCol.append(navEl);

  // Setup mobile drawer using a clean clone of the nav list
  setupMobileDrawer(groupUl.cloneNode(true));

  // Search icon button
  const searchCol = document.createElement('div');
  searchCol.className = 'wknd-header-search';
  const srcSearchA = toolsSec?.querySelector('a');
  const searchBtn = document.createElement('a');
  searchBtn.href = srcSearchA?.getAttribute('href') || '/wknd-site-gc2/us/en/ai-powered-search';
  searchBtn.className = 'wknd-search-btn';
  searchBtn.title = 'Search';
  searchBtn.setAttribute('aria-label', 'Search');
  const sIcon = document.createElement('span');
  sIcon.className = 'wknd-icon wknd-icon-search';
  sIcon.setAttribute('aria-hidden', 'true');
  searchBtn.append(sIcon);
  searchCol.append(searchBtn);

  inner.append(logoCol, navCol, searchCol);
  mainBar.append(inner);
  wrapper.append(mainBar);
  block.append(wrapper);
}
