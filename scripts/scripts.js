import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  getMetadata,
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

async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // ignore storage errors
  }
}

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
 * Decorates WKND typography conventions preserved through DA inline markers.
 * @param {Element} root Container element
 */
export function decorateWkndTypography(root) {
  root.querySelectorAll('h1 > u, h2 > u, h3 > u, h4 > u').forEach((u) => {
    const heading = u.parentElement;
    if (heading.childNodes.length === 1) {
      heading.classList.add('title-underline');
      u.replaceWith(...u.childNodes);
    }
  });

  root.querySelectorAll('p > sub').forEach((sub) => {
    const p = sub.parentElement;
    if (p.childNodes.length === 1) {
      p.classList.add('text-small');
      sub.replaceWith(...sub.childNodes);
    }
  });

  root.querySelectorAll('p > sup').forEach((sup) => {
    const p = sup.parentElement;
    if (p.childNodes.length === 1) {
      p.classList.add('text-xsmall');
      sup.replaceWith(...sup.childNodes);
    }
  });

  root.querySelectorAll('p > em > code').forEach((code) => {
    const em = code.parentElement;
    const p = em.parentElement;
    if (em.childNodes.length === 1 && p.childNodes.length === 1) {
      p.classList.add('image-caption-wrapper');
      const span = document.createElement('span');
      span.className = 'image-caption';
      span.textContent = code.textContent;
      p.replaceChildren(span);
    }
  });
}

function wrapTwoColumnSections(main) {
  const pairs = [
    ['article-main', 'article-sidebar', 'wknd-article-layout'],
    ['faq-main', 'faq-sidebar', 'wknd-faq-layout'],
    ['adventure-sidebar', 'adventure-tabs-col', 'wknd-adventure-layout'],
  ];
  pairs.forEach(([leftCls, rightCls, wrapperCls]) => {
    const left = main.querySelector(`:scope > .section.${leftCls}`);
    const right = main.querySelector(`:scope > .section.${rightCls}`);
    if (left && right) {
      const wrapper = document.createElement('div');
      wrapper.className = `wknd-two-col-layout ${wrapperCls}`;
      left.before(wrapper);
      wrapper.append(left, right);
    }
  });
}

function decorateButtons(main) {
  main.querySelectorAll('.default-content-wrapper p a[href]').forEach((a) => {
    a.title = a.title || a.textContent.trim();
    const p = a.closest('p');
    const text = a.textContent.trim();

    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch {
      // ignore invalid URL
    }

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

function initScrollStickyHeader() {
  const updateScrolly = () => {
    if (window.scrollY > 15) {
      document.body.classList.add('scrolly');
    } else {
      document.body.classList.remove('scrolly');
    }
  };
  updateScrolly();
  document.addEventListener('scroll', updateScrolly, { capture: false, passive: true });
}

export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateWkndTypography(main);
  decorateBlocks(main);
  decorateButtons(main);
  wrapTwoColumnSections(main);
}

async function loadEager(doc) {
  const langMeta = getMetadata('lang');
  document.documentElement.lang = langMeta || 'en-US';
  document.body.classList.add('anonymous');
  decorateTemplateAndTheme();
  initScrollStickyHeader();

  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    const firstSection = main.querySelector('.section');
    if (firstSection) {
      await loadSection(firstSection, waitForFirstImage);
    }
  }

  try {
    loadFonts();
  } catch (e) {
    // ignore
  }
}

async function loadLazy(doc) {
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

function loadDelayed() {
  import('./consent-check.js');
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
