import { getLocaleContext } from '../../scripts/scripts.js';

function humanizeSegment(segment) {
  return decodeURIComponent(segment)
    .replace(/\.html$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function buildFallbackItems() {
  const { localePrefix } = getLocaleContext();
  const cleanPath = window.location.pathname.replace(/\.html$/i, '').replace(/\/$/, '');
  const relative = cleanPath.startsWith(localePrefix)
    ? cleanPath.slice(localePrefix.length)
    : cleanPath;
  const segments = relative.split('/').filter(Boolean);
  if (!segments.length) return [];

  const items = [];
  let acc = localePrefix;
  segments.forEach((seg, idx) => {
    acc += `/${seg}`;
    const isLast = idx === segments.length - 1;
    const pageTitle = document.querySelector('main h1')?.textContent.trim()
      || document.title.split('|')[0].trim();
    items.push({
      label: isLast && pageTitle ? pageTitle : humanizeSegment(seg),
      href: isLast ? '' : acc,
    });
  });
  return items;
}

function extractAuthoredItems(block) {
  const listItems = [...block.querySelectorAll('ul > li, ol > li')];
  if (listItems.length) {
    return listItems
      .map((li) => {
        const link = li.querySelector(':scope > a, :scope > p > a');
        const label = (link ? link.textContent : li.textContent).trim();
        return {
          label,
          href: link ? link.getAttribute('href') || '' : '',
        };
      })
      .filter((item) => item.label);
  }

  const rowLinks = [...block.querySelectorAll(':scope > div > div')];
  if (rowLinks.length > 1) {
    return rowLinks
      .map((cell) => {
        const link = cell.querySelector(':scope > a, :scope > p > a');
        const label = (link ? link.textContent : cell.textContent).trim();
        return {
          label,
          href: link ? link.getAttribute('href') || '' : '',
        };
      })
      .filter((item) => item.label);
  }

  return [];
}

/**
 * Decorates the WKND breadcrumb block.
 * @param {Element} block The breadcrumb block element
 */
export default function decorate(block) {
  const rawItems = extractAuthoredItems(block);
  const items = rawItems.length ? rawItems : buildFallbackItems();

  const nav = document.createElement('nav');
  nav.className = 'breadcrumb-nav';
  nav.setAttribute('aria-label', 'Breadcrumb');

  const ol = document.createElement('ol');
  ol.className = 'breadcrumb-list';

  items.forEach((item, index) => {
    const isLast = index === items.length - 1;
    const li = document.createElement('li');
    li.className = 'breadcrumb-item';

    if (!isLast && item.href) {
      const a = document.createElement('a');
      a.className = 'breadcrumb-link';
      a.href = item.href;
      a.textContent = item.label;
      li.append(a);
    } else {
      li.classList.add('is-active');
      li.setAttribute('aria-current', 'page');
      const span = document.createElement('span');
      span.className = 'breadcrumb-current';
      span.textContent = item.label;
      li.append(span);
    }

    ol.append(li);
  });

  nav.append(ol);
  block.replaceChildren(nav);
}
