import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  getMetadata,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s,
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
 * Resolves the site base prefix (for example `/wknd-site-gc-v2` or empty string).
 * @returns {string} Site prefix without trailing slash
 */
export function getSitePrefix() {
  const m = window.location.pathname.match(/^\/(wknd-site-[a-z0-9-]+)(?:\/|$)/i);
  return m ? `/${m[1]}` : '';
}

/**
 * Syncs auth state from sessionStorage onto body (`anonymous` vs signed-in).
 */
export function syncAuthState() {
  let user = '';
  try {
    user = sessionStorage.getItem('wknd-user') || '';
  } catch {
    user = '';
  }
  if (user) {
    document.body.classList.remove('anonymous');
  } else {
    document.body.classList.add('anonymous');
  }
  return user;
}

/**
 * Unwraps `<u>` inside headings into `.title-underline` so WKND yellow underline CSS applies.
 * @param {Element} container Root element to process
 */
export function decorateUnderlinedHeadings(container) {
  container.querySelectorAll('h1, h2, h3').forEach((h) => {
    if (h.children.length === 1 && h.firstElementChild.tagName === 'U') {
      const u = h.firstElementChild;
      if (u.textContent.trim() === h.textContent.trim()) {
        h.classList.add('title-underline');
        u.replaceWith(...u.childNodes);
      }
    }
  });
}

/**
 * Marks standalone italic paragraphs immediately following a picture paragraph as `.image-caption`.
 * @param {Element} container Root element to process
 */
export function decorateImageCaptions(container) {
  container.querySelectorAll('p > picture').forEach((pic) => {
    const picP = pic.parentElement;
    const next = picP.nextElementSibling;
    if (
      next
      && next.tagName === 'P'
      && next.children.length === 1
      && next.firstElementChild.tagName === 'EM'
      && next.firstElementChild.children.length === 0
      && next.textContent.trim() === next.firstElementChild.textContent.trim()
    ) {
      next.classList.add('image-caption');
    }
  });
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
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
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
 * Decorates formatted links in default content to style them as buttons.
 * @param {Element} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('.default-content-wrapper p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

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
  decorateUnderlinedHeadings(main);
  decorateImageCaptions(main);
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
 * Attaches passive scroll listener for `body.scrolly` sticky header shrink.
 */
function initScrollShrink() {
  const update = () => {
    if (window.scrollY > 15) {
      document.body.classList.add('scrolly');
    } else {
      document.body.classList.remove('scrolly');
    }
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/**
 * Loads everything needed to get to LCP.
 * @param {Document} doc The container document
 */
async function loadEager(doc) {
  const langMeta = getMetadata('lang');
  document.documentElement.lang = langMeta || 'en-US';
  decorateTemplateAndTheme();
  syncAuthState();
  initScrollShrink();

  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }
}

/**
 * Loads everything that does not need to be delayed.
 * @param {Document} doc The container document
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
}

/**
 * Loads everything that happens later without impacting user experience.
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
