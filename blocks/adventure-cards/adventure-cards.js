import {
  createOptimizedPicture,
  readBlockConfig,
  toClassName,
} from '../../scripts/aem.js';
import {
  SITE_ROOT,
  getLocaleContext,
} from '../../scripts/scripts.js';

const CANONICAL_CATEGORIES = ['Climbing', 'Cycling', 'Skiing', 'Surfing', 'Travel'];
const CONFIG_KEYS = new Set(['path', 'limit', 'category', 'filterable']);

let instanceCounter = 0;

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

function parseCategories(rawText) {
  if (!rawText) return [];
  return rawText
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function extractRowAdventure(row) {
  const cols = [...row.children];
  const img = row.querySelector('picture img, img');
  const heading = row.querySelector('h1, h2, h3, h4, h5, h6');
  const linkEl = heading?.querySelector('a[href]')
    || row.querySelector(':scope > div > a[href], :scope > div > p > a[href], strong > a[href], a[href]');

  const href = linkEl ? linkEl.getAttribute('href') : '#';
  const title = (heading ? heading.textContent : linkEl?.textContent || '').trim();

  // Identify image col, content col, and optional 3rd category col
  const imgCol = cols.find((col) => col.querySelector('picture, img'));
  const nonImgCols = cols.filter((col) => col !== imgCol);
  const contentCol = nonImgCols[0] || cols[1] || cols[0] || row;
  const categoryCol = nonImgCols.length > 1 ? nonImgCols[1] : null;

  const paragraphs = [...contentCol.querySelectorAll('p')].filter((p) => {
    if (p.querySelector('picture, img')) return false;
    const directA = p.querySelector(':scope > a, :scope > strong > a');
    if (!heading && directA && p.textContent.trim() === directA.textContent.trim()) return false;
    return Boolean(p.textContent.trim());
  });

  const description = paragraphs.map((p) => p.textContent.trim()).join(' ');
  const categories = categoryCol ? parseCategories(categoryCol.textContent) : [];

  return {
    href,
    title,
    description,
    imgSrc: img?.src || '',
    imgAlt: img?.alt || title,
    categories,
  };
}

function buildAdventureCard({
  href,
  title,
  description,
  imgSrc,
  imgAlt,
  categories,
}) {
  const li = document.createElement('li');
  li.className = 'adventure-cards-item';
  const normalizedSlugs = categories.map((cat) => toClassName(cat)).filter(Boolean);
  if (normalizedSlugs.length > 0) {
    li.dataset.categories = normalizedSlugs.join(',');
  }

  const article = document.createElement('article');
  article.className = 'adventure-cards-card';

  if (imgSrc) {
    const imageLink = document.createElement('a');
    imageLink.className = 'adventure-cards-image-link';
    imageLink.href = href || '#';
    imageLink.setAttribute('aria-label', title || imgAlt || 'Adventure');

    const imageWrapper = document.createElement('div');
    imageWrapper.className = 'adventure-cards-image';
    imageWrapper.append(
      createOptimizedPicture(imgSrc, imgAlt || title || '', false, [{ width: '750' }]),
    );
    imageLink.append(imageWrapper);
    article.append(imageLink);
  }

  const body = document.createElement('div');
  body.className = 'adventure-cards-body';

  if (title) {
    const h3 = document.createElement('h3');
    h3.className = 'adventure-cards-title';
    const titleLink = document.createElement('a');
    titleLink.href = href || '#';
    titleLink.textContent = title;
    h3.append(titleLink);
    body.append(h3);
  }

  if (description) {
    const desc = document.createElement('p');
    desc.className = 'adventure-cards-description';
    desc.textContent = description;
    body.append(desc);
  }

  article.append(body);
  li.append(article);
  return li;
}

function getOrderedCategories(adventures) {
  const seenBySlug = new Map();
  adventures.forEach((adv) => {
    adv.categories.forEach((cat) => {
      const slug = toClassName(cat);
      if (slug && !seenBySlug.has(slug)) {
        seenBySlug.set(slug, cat);
      }
    });
  });

  const ordered = [];
  CANONICAL_CATEGORIES.forEach((canonical) => {
    const slug = toClassName(canonical);
    if (seenBySlug.has(slug)) {
      ordered.push({ slug, label: canonical });
      seenBySlug.delete(slug);
    }
  });

  [...seenBySlug.entries()]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .forEach(([slug, label]) => {
      ordered.push({ slug, label });
    });

  return ordered;
}

function buildFilterBar(categories, cards, panelId, instanceId) {
  const tablist = document.createElement('div');
  tablist.className = 'adventure-cards-tabs';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Adventure categories');

  const allTabs = [{ slug: 'all', label: 'All' }, ...categories];
  const tabButtons = [];

  const activateTab = (targetIndex, moveFocus = false) => {
    const chosen = allTabs[targetIndex];
    if (!chosen) return;

    tabButtons.forEach((btn, idx) => {
      const active = idx === targetIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
      if (active && moveFocus) btn.focus();
    });

    cards.forEach((cardEl) => {
      if (chosen.slug === 'all') {
        cardEl.hidden = false;
        return;
      }
      const itemCats = (cardEl.dataset.categories || '').split(',').filter(Boolean);
      cardEl.hidden = !itemCats.includes(chosen.slug);
    });
  };

  allTabs.forEach((tab, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `adventure-tab-${instanceId}-${tab.slug}`;
    btn.className = 'adventure-cards-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-controls', panelId);
    btn.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
    btn.tabIndex = index === 0 ? 0 : -1;
    if (index === 0) btn.classList.add('is-active');
    btn.dataset.filter = tab.slug;
    btn.textContent = tab.label;

    btn.addEventListener('click', () => activateTab(index, false));
    btn.addEventListener('keydown', (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') {
        nextIdx = (index + 1) % allTabs.length;
      } else if (e.key === 'ArrowLeft') {
        nextIdx = (index - 1 + allTabs.length) % allTabs.length;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = allTabs.length - 1;
      }
      if (nextIdx >= 0) {
        e.preventDefault();
        activateTab(nextIdx, true);
      }
    });

    tabButtons.push(btn);
    tablist.append(btn);
  });

  return tablist;
}

export default async function decorate(block) {
  instanceCounter += 1;
  const instanceId = instanceCounter;
  let adventures = [];

  if (isDynamicConfigBlock(block)) {
    const config = readBlockConfig(block);
    const allEntries = await fetchQueryIndex();
    const { localePrefix } = getLocaleContext();
    const pathPrefix = config.path || `${localePrefix}/adventures`;
    const limit = Number.parseInt(config.limit, 10) || 24;

    adventures = allEntries
      .filter((entry) => {
        if (!entry.path || !entry.path.startsWith(`${pathPrefix}/`)) return false;
        if (entry.template && entry.template.endsWith('-list')) return false;
        return true;
      })
      .slice(0, limit)
      .map((entry) => {
        const tagList = parseCategories(entry.tags || '')
          .filter((tag) => tag.toLowerCase() !== 'adventures');
        const cats = tagList.length > 0 ? tagList : parseCategories(entry.activity || '');
        return {
          href: entry.path,
          title: entry.title,
          description: entry.description || '',
          imgSrc: entry.image || '',
          imgAlt: entry.title || '',
          categories: cats,
        };
      });
  } else {
    adventures = [...block.querySelectorAll(':scope > div')]
      .map(extractRowAdventure)
      .filter((item) => item.title || item.imgSrc);
  }

  const categories = getOrderedCategories(adventures);
  const isFilterable = block.classList.contains('filterable') || categories.length > 0;

  const panelId = `adventure-cards-panel-${instanceId}`;
  const ul = document.createElement('ul');
  ul.id = panelId;
  ul.className = 'adventure-cards-list';

  const cardElements = adventures.map((adv) => {
    const li = buildAdventureCard(adv);
    ul.append(li);
    return li;
  });

  if (isFilterable && categories.length > 0) {
    const tablist = buildFilterBar(categories, cardElements, panelId, instanceId);
    const panelWrapper = document.createElement('div');
    panelWrapper.className = 'adventure-cards-panel';
    panelWrapper.setAttribute('role', 'tabpanel');
    panelWrapper.setAttribute('aria-labelledby', `adventure-tab-${instanceId}-all`);
    panelWrapper.append(ul);
    block.replaceChildren(tablist, panelWrapper);
  } else {
    block.replaceChildren(ul);
  }
}
