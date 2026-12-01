import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  getMetadata,
  readBlockConfig,
  toCamelCase,
  toClassName,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
} from './aem.js';

export const SITE_ROOT = '/wknd-site-gc-0112-02';

const SUPPORTED_COUNTRIES = new Set(['us', 'ca', 'ch', 'de', 'fr', 'es', 'it']);
const SUPPORTED_LANGS = new Set(['en', 'es', 'fr', 'de', 'it']);

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * Resolves the site prefix and active locale info from a pathname.
 * @param {string} [pathname] Pathname to inspect
 * @returns {{ sitePrefix: string, country: string, lang: string, localePrefix: string }}
 */
export function getLocaleContext(pathname = window.location.pathname) {
  const hasSiteRoot = pathname === SITE_ROOT || pathname.startsWith(`${SITE_ROOT}/`);
  const sitePrefix = hasSiteRoot ? SITE_ROOT : '';
  const stripped = hasSiteRoot ? pathname.slice(SITE_ROOT.length) : pathname;
  const match = stripped.match(/^\/([a-z]{2})\/([a-z]{2})(?:\/|$|\.html$)/i);
  if (match) {
    const country = match[1].toLowerCase();
    const lang = match[2].toLowerCase();
    if (SUPPORTED_COUNTRIES.has(country) && SUPPORTED_LANGS.has(lang)) {
      return {
        sitePrefix,
        country,
        lang,
        localePrefix: `${sitePrefix}/${country}/${lang}`,
      };
    }
  }
  return {
    sitePrefix,
    country: 'us',
    lang: 'en',
    localePrefix: `${sitePrefix}/us/en`,
  };
}

/**
 * Resolves locale-aware fragment paths (`nav` or `footer`) with fallback candidates.
 * @param {'nav' | 'footer'} name Fragment name
 * @returns {string[]} Ordered candidate paths to try loading
 */
export function getFragmentPaths(name) {
  const candidates = [];
  const metaValue = getMetadata(name);
  if (metaValue) {
    try {
      candidates.push(new URL(metaValue, window.location.origin).pathname);
    } catch {
      candidates.push(metaValue);
    }
  }

  const { pathname } = window.location;
  const siteMatch = pathname.match(/^\/wknd-site-gc-0112-02\/([a-z]{2})\/([a-z]{2})(?:\/|$|\.html$)/i);
  if (siteMatch) {
    const country = siteMatch[1].toLowerCase();
    const lang = siteMatch[2].toLowerCase();
    candidates.push(`${SITE_ROOT}/${country}/${lang}/${name}`);
    candidates.push(`${SITE_ROOT}/${name}`);
  } else if (pathname === SITE_ROOT || pathname.startsWith(`${SITE_ROOT}/`)) {
    candidates.push(`${SITE_ROOT}/us/en/${name}`);
    candidates.push(`${SITE_ROOT}/${name}`);
  } else {
    const rootLocaleMatch = pathname.match(/^\/([a-z]{2})\/([a-z]{2})(?:\/|$|\.html$)/i);
    if (rootLocaleMatch) {
      const country = rootLocaleMatch[1].toLowerCase();
      const lang = rootLocaleMatch[2].toLowerCase();
      candidates.push(`/${country}/${lang}/${name}`);
    }
    candidates.push(`/${name}`);
    candidates.push(`${SITE_ROOT}/us/en/${name}`);
    candidates.push(`${SITE_ROOT}/${name}`);
  }

  return [...new Set(candidates)];
}

/**
 * Opens the accessible WKND Sign-In modal dialog (creating it lazily if needed).
 * @param {HTMLElement} [triggerEl] Element to restore focus to on close
 */
export function openSignInModal(triggerEl = document.activeElement) {
  let backdrop = document.getElementById('wknd-sign-in-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'wknd-sign-in-backdrop';
    backdrop.className = 'wknd-modal-backdrop';
    backdrop.hidden = true;
    backdrop.innerHTML = `
      <div class="wknd-modal" role="dialog" aria-modal="true" aria-labelledby="wknd-modal-title">
        <button type="button" class="wknd-modal-close" aria-label="Close Sign In dialog">&times;</button>
        <h2 id="wknd-modal-title" class="wknd-modal-title">Sign In</h2>
        <hr class="wknd-modal-separator">
        <p>Welcome back! Sign in with your WKND account to unlock exclusive member articles.</p>
        <form class="wknd-modal-form" novalidate>
          <div class="wknd-modal-field">
            <label for="wknd-username">Username or Email</label>
            <input id="wknd-username" name="j_username" type="text" autocomplete="username" placeholder="Username" required>
          </div>
          <div class="wknd-modal-field">
            <label for="wknd-password">Password</label>
            <input id="wknd-password" name="j_password" type="password" autocomplete="current-password" placeholder="Password" required>
          </div>
          <div class="wknd-modal-error" role="alert" aria-live="polite"></div>
          <button type="submit" class="wknd-modal-submit">Sign In</button>
        </form>
      </div>
    `;
    document.body.append(backdrop);

    const closeBtn = backdrop.querySelector('.wknd-modal-close');
    const form = backdrop.querySelector('.wknd-modal-form');
    const userField = backdrop.querySelector('#wknd-username');
    const passField = backdrop.querySelector('#wknd-password');
    const errorEl = backdrop.querySelector('.wknd-modal-error');

    const closeModal = () => {
      backdrop.hidden = true;
      document.body.style.overflow = '';
      const returnTarget = backdrop.returnFocusEl;
      if (returnTarget && typeof returnTarget.focus === 'function') {
        returnTarget.focus();
      }
    };

    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (backdrop.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = [...backdrop.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])')];
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = userField.value.trim();
      const password = passField.value.trim();
      userField.setAttribute('aria-invalid', username ? 'false' : 'true');
      passField.setAttribute('aria-invalid', password ? 'false' : 'true');
      if (!username || !password) {
        errorEl.textContent = 'Please enter both username and password.';
        (username ? passField : userField).focus();
        return;
      }
      errorEl.textContent = '';
      try {
        sessionStorage.setItem('wknd-user', username);
      } catch {
        // ignore storage restrictions
      }
      document.dispatchEvent(new CustomEvent('wknd:signin', { detail: { username } }));
      closeModal();
    });
  }

  backdrop.returnFocusEl = triggerEl;
  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';
  const firstInput = backdrop.querySelector('#wknd-username');
  if (firstInput) firstInput.focus();
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            if (frag) fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Applies `.section-metadata` blocks if present (local HTML fallback) and removes
 * page-level `.metadata` blocks BEFORE `decorateBlocks` runs.
 * @param {Element} main The main container element
 */
function applySectionMetadata(main) {
  main.querySelectorAll(':scope > .section').forEach((section) => {
    const metadataBlock = section.querySelector(':scope > div > .section-metadata, :scope > .section-metadata');
    if (metadataBlock) {
      const meta = readBlockConfig(metadataBlock);
      Object.keys(meta).forEach((key) => {
        if (key === 'style') {
          const styles = Array.isArray(meta.style) ? meta.style : meta.style.split(',');
          styles.forEach((style) => {
            const cls = toClassName(style.trim());
            if (cls) section.classList.add(cls);
          });
        } else {
          section.dataset[toCamelCase(key)] = meta[key];
        }
      });
      const wrapper = metadataBlock.parentElement;
      metadataBlock.remove();
      if (wrapper && wrapper !== section && wrapper.children.length === 0) {
        wrapper.remove();
      }
    }

    // Remove pure page-level `.metadata` blocks when serving un-transformed DA HTML locally
    const pageMetaBlock = section.querySelector(':scope > div > .metadata, :scope > .metadata');
    if (pageMetaBlock) {
      const wrapper = pageMetaBlock.parentElement;
      pageMetaBlock.remove();
      if (wrapper && wrapper !== section && wrapper.children.length === 0) {
        wrapper.remove();
      }
      if (section.children.length === 0) {
        section.remove();
      }
    }
  });
}

/**
 * Ensures the Adventures hub page renders its top-level `<h1>Adventures</h1>` heading
 * above the full-bleed hero and demotes `Current Adventures` to `<h2>` matching REF.
 * @param {Element} main The main container element
 */
function normalizeAdventuresHub(main) {
  const firstSection = main.querySelector(':scope > .section');
  const filterableBlock = main.querySelector('.adventure-cards.filterable');
  if (!firstSection || !filterableBlock) return;

  if (
    firstSection.classList.contains('full-bleed')
    && !firstSection.querySelector('h1')
    && firstSection.querySelector('.hero')
  ) {
    const titleSection = document.createElement('div');
    titleSection.className = 'section';
    titleSection.dataset.sectionStatus = 'initialized';
    titleSection.style.display = 'none';
    const wrapper = document.createElement('div');
    wrapper.className = 'default-content-wrapper';
    const h1 = document.createElement('h1');
    h1.id = 'adventures';
    h1.textContent = getMetadata('og:title') || 'Adventures';
    wrapper.append(h1);
    titleSection.append(wrapper);
    main.prepend(titleSection);
  }

  const currentHeading = main.querySelector('h1#current-adventures');
  if (currentHeading) {
    const h2 = document.createElement('h2');
    h2.id = currentHeading.id;
    h2.textContent = currentHeading.textContent;
    currentHeading.replaceWith(h2);
  }
}

/**
 * Pairs `.section.two-column-article` with an immediately following `.section.article-sidebar`
 * AFTER `decorateBlocks` has initialized all blocks in both sections.
 * @param {Element} main The main container element
 */
function pairTwoColumnSections(main) {
  main.querySelectorAll(':scope > .section.two-column-article').forEach((articleSection) => {
    const nextSection = articleSection.nextElementSibling;
    if (nextSection && nextSection.classList.contains('article-sidebar')) {
      const grid = document.createElement('div');
      grid.className = 'two-column-article-grid';

      const mainCol = document.createElement('div');
      mainCol.className = 'two-column-article-main';
      while (articleSection.firstElementChild) {
        mainCol.append(articleSection.firstElementChild);
      }

      const asideCol = document.createElement('aside');
      asideCol.className = 'two-column-article-aside';
      while (nextSection.firstElementChild) {
        asideCol.append(nextSection.firstElementChild);
      }

      grid.append(mainCol, asideCol);
      articleSection.append(grid);
      articleSection.classList.add('two-column-article-layout');
      nextSection.remove();
    }
  });

  // Remove empty trailing sections produced by empty trailing `<div></div>` in DA HTML
  main.querySelectorAll(':scope > .section').forEach((section) => {
    if (section.children.length === 0) {
      section.remove();
    }
  });
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent.trim();
    const p = a.closest('p');
    const text = a.textContent.trim();

    // allow `:icon:` spans inside button links, skip real content images
    const hasContentImg = [...a.querySelectorAll('img')].some((img) => !img.closest('.icon'));
    if (hasContentImg || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) {
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  applySectionMetadata(main);
  normalizeAdventuresHub(main);
  decorateBlocks(main);
  decorateButtons(main);
  pairTwoColumnSections(main);
}

/**
 * Binds global `#sign-in` link clicks (e.g. Members Only teaser CTAs) to the Sign-In modal.
 */
function bindSignInTriggers() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href="#sign-in"]');
    if (!link) return;
    e.preventDefault();
    openSignInModal(link);
  });
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  const { lang } = getLocaleContext();
  document.documentElement.lang = lang || 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  bindSignInTriggers();
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
