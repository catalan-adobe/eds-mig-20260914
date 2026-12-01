import {
  createOptimizedPicture,
  readBlockConfig,
} from '../../scripts/aem.js';
import {
  SITE_ROOT,
  getLocaleContext,
} from '../../scripts/scripts.js';

const CONFIG_KEYS = new Set(['path', 'limit', 'category', 'template', 'locale', 'exclude']);

function isDynamicConfigBlock(block) {
  const rows = [...block.querySelectorAll(':scope > div')];
  if (rows.length === 0) return false;
  return rows.every((row) => {
    const cols = [...row.children];
    if (cols.length !== 2) return false;
    if (row.querySelector('picture, img, h1, h2, h3, h4')) return false;
    const key = cols[0].textContent.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    return CONFIG_KEYS.has(key);
  });
}

async function fetchQueryIndex() {
  const { sitePrefix } = getLocaleContext();
  const candidates = [...new Set([
    `${sitePrefix}/query-index.json`,
    '/query-index.json',
    `${SITE_ROOT}/query-index.json`,
  ])];
  for (let i = 0; i < candidates.length; i += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const resp = await fetch(candidates[i]);
      if (resp.ok) {
        // eslint-disable-next-line no-await-in-loop
        const json = await resp.json();
        if (Array.isArray(json?.data)) return json.data;
      }
    } catch {
      // try next candidate
    }
  }
  return [];
}

function buildUpNextItem({ href, title, dateText }) {
  const li = document.createElement('li');
  li.className = 'article-cards-upnext-item';

  const link = document.createElement('a');
  link.className = 'article-cards-upnext-link';
  link.href = href || '#';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'article-cards-upnext-title';
  titleSpan.textContent = title;
  link.append(titleSpan);

  if (dateText) {
    const dateSpan = document.createElement('span');
    dateSpan.className = 'article-cards-upnext-date';
    dateSpan.textContent = dateText;
    link.append(dateSpan);
  }

  li.append(link);
  return li;
}

function buildGridCard({
  href,
  title,
  description,
  imgSrc,
  imgAlt,
}) {
  const li = document.createElement('li');
  li.className = 'article-cards-item';

  const article = document.createElement('article');
  article.className = 'article-cards-card';

  if (imgSrc) {
    const imageLink = document.createElement('a');
    imageLink.className = 'article-cards-image-link';
    imageLink.href = href || '#';
    imageLink.setAttribute('aria-label', title || imgAlt || 'Article');

    const imageWrapper = document.createElement('div');
    imageWrapper.className = 'article-cards-image';
    imageWrapper.append(
      createOptimizedPicture(imgSrc, imgAlt || title || '', false, [{ width: '750' }]),
    );
    imageLink.append(imageWrapper);
    article.append(imageLink);
  }

  const body = document.createElement('div');
  body.className = 'article-cards-body';

  if (title) {
    const h3 = document.createElement('h3');
    h3.className = 'article-cards-title';
    const titleLink = document.createElement('a');
    titleLink.href = href || '#';
    titleLink.textContent = title;
    h3.append(titleLink);
    body.append(h3);
  }

  if (description) {
    const desc = document.createElement('p');
    desc.className = 'article-cards-description';
    desc.textContent = description;
    body.append(desc);
  }

  article.append(body);
  li.append(article);
  return li;
}

function extractRowData(row) {
  const cols = [...row.children];
  const img = row.querySelector('picture img, img');
  const heading = row.querySelector('h1, h2, h3, h4, h5, h6');
  const linkEl = heading?.querySelector('a[href]')
    || row.querySelector(':scope > div > a[href], :scope > div > p > a[href], strong > a[href], a[href]');

  const href = linkEl ? linkEl.getAttribute('href') : '#';
  const title = (heading ? heading.textContent : linkEl?.textContent || '').trim();

  // Locate text cell (prefer cell without image when multiple columns exist)
  const textCol = cols.find((col) => !col.querySelector('picture, img')) || cols[cols.length - 1] || row;
  const paragraphs = [...textCol.querySelectorAll('p')].filter((p) => {
    if (p.querySelector('picture, img')) return false;
    const directA = p.querySelector(':scope > a, :scope > strong > a');
    if (!heading && directA && p.textContent.trim() === directA.textContent.trim()) return false;
    return Boolean(p.textContent.trim());
  });
  const description = paragraphs.map((p) => p.textContent.trim()).join(' ');

  return {
    href,
    title,
    description,
    imgSrc: img?.src || '',
    imgAlt: img?.alt || title,
  };
}

export default async function decorate(block) {
  const isUpNext = block.classList.contains('up-next');
  const ul = document.createElement('ul');
  ul.className = isUpNext ? 'article-cards-upnext-list' : 'article-cards-list';

  if (isDynamicConfigBlock(block)) {
    const config = readBlockConfig(block);
    const allEntries = await fetchQueryIndex();
    const { localePrefix } = getLocaleContext();
    const pathPrefix = config.path || `${localePrefix}/magazine`;
    const limit = Number.parseInt(config.limit, 10) || (isUpNext ? 4 : 12);
    const currentPath = window.location.pathname.replace(/\.html$/i, '').replace(/\/$/, '');

    const filtered = allEntries
      .filter((entry) => {
        if (!entry.path || !entry.path.startsWith(`${pathPrefix}/`)) return false;
        if (config.exclude === 'self' && entry.path === currentPath) return false;
        if (entry.template && entry.template.endsWith('-list')) return false;
        return true;
      })
      .slice(0, limit);

    filtered.forEach((entry) => {
      if (isUpNext) {
        ul.append(buildUpNextItem({
          href: entry.path,
          title: entry.title,
          dateText: entry.publishDate || '',
        }));
      } else {
        ul.append(buildGridCard({
          href: entry.path,
          title: entry.title,
          description: entry.description || '',
          imgSrc: entry.image || '',
          imgAlt: entry.title || '',
        }));
      }
    });
  } else {
    [...block.querySelectorAll(':scope > div')].forEach((row) => {
      const data = extractRowData(row);
      if (!data.title && !data.imgSrc) return;
      if (isUpNext) {
        ul.append(buildUpNextItem({
          href: data.href,
          title: data.title,
          dateText: data.description,
        }));
      } else {
        ul.append(buildGridCard(data));
      }
    });
  }

  block.replaceChildren(ul);
}
