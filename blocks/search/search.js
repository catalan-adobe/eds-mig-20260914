import { SITE_ROOT, getLocaleContext } from '../../scripts/scripts.js';

const DEFAULT_INDEX_PATH = `${SITE_ROOT}/query-index.json`;
const DEFAULT_PLACEHOLDER = 'Search WKND adventures, magazine stories, and more...';
const PAGE_SIZE = 12;

let searchCounter = 0;
const indexCache = new Map();

/**
 * Extracts authored placeholder text and index URL from the search block,
 * guarding against `:scope > a` and `:scope > p > a` Helix DOM quirks.
 * @param {Element} block Authored search block
 * @returns {{ placeholder: string, indexPath: string }}
 */
function parseSearchConfig(block) {
  let indexPath = DEFAULT_INDEX_PATH;
  let placeholder = DEFAULT_PLACEHOLDER;

  const cell = block.querySelector(':scope > div > div') || block;
  const link = cell.querySelector(':scope > a, :scope > p > a, a[href*=".json"]');
  if (link) {
    const rawHref = link.getAttribute('href') || '';
    try {
      indexPath = new URL(rawHref, window.location.origin).pathname;
    } catch {
      if (rawHref.startsWith('/')) indexPath = rawHref;
    }
  }

  const paragraphs = [...cell.querySelectorAll(':scope > p')];
  const textPara = paragraphs.find((p) => {
    const onlyLink = p.querySelector(':scope > a');
    if (onlyLink && p.textContent.trim() === onlyLink.textContent.trim()) {
      return false;
    }
    return Boolean(p.textContent.trim());
  });

  if (textPara) {
    placeholder = textPara.textContent.replace(/\s+/g, ' ').trim();
  } else if (!paragraphs.length) {
    const rawText = [...cell.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent.trim())
      .filter(Boolean)
      .join(' ');
    if (rawText) placeholder = rawText;
  }

  return { placeholder, indexPath };
}

/**
 * Fetches and caches `/wknd-site-gc-0112-02/query-index.json` (with `/query-index.json` fallback).
 * @param {string} primaryPath Primary index path
 * @returns {Promise<Array<object>>}
 */
async function fetchSearchIndex(primaryPath) {
  const candidates = [...new Set([
    primaryPath,
    DEFAULT_INDEX_PATH,
    '/query-index.json',
  ].filter(Boolean))];

  const cacheKey = candidates[0];
  if (!indexCache.has(cacheKey)) {
    const promise = (async () => {
      for (let i = 0; i < candidates.length; i += 1) {
        try {
          // eslint-disable-next-line no-await-in-loop
          const resp = await fetch(candidates[i]);
          if (resp.ok) {
            // eslint-disable-next-line no-await-in-loop
            const json = await resp.json();
            if (Array.isArray(json.data)) return json.data;
          }
        } catch {
          // try next candidate
        }
      }
      throw new Error('Unable to load search index.');
    })();
    indexCache.set(cacheKey, promise);
  }

  return indexCache.get(cacheKey);
}

/**
 * Formats an item path for clean display while preserving navigable `href`.
 * @param {string} rawPath Item path from query-index.json
 * @returns {{ href: string, displayPath: string }}
 */
function formatItemPaths(rawPath = '') {
  if (!rawPath) return { href: '#', displayPath: '' };
  const { sitePrefix } = getLocaleContext();
  let href = rawPath;
  if (!sitePrefix && rawPath.startsWith(`${SITE_ROOT}/`)) {
    href = rawPath;
  } else if (sitePrefix && !rawPath.startsWith(SITE_ROOT) && rawPath.startsWith('/')) {
    href = `${SITE_ROOT}${rawPath}`;
  }

  const displayPath = rawPath.startsWith(`${SITE_ROOT}/`)
    ? rawPath.slice(SITE_ROOT.length)
    : rawPath;

  return { href, displayPath };
}

/**
 * Resolves a thumbnail image URL so media paths work across EDS hosts and local preview.
 * @param {string} rawImage Image URL from query-index.json
 * @returns {string}
 */
function resolveThumbnailUrl(rawImage = '') {
  if (!rawImage) return '';
  try {
    const parsed = new URL(rawImage, window.location.origin);
    if (parsed.pathname.startsWith(`${SITE_ROOT}/media/`)) {
      return rawImage;
    }
    return parsed.href;
  } catch {
    return rawImage;
  }
}

/**
 * Tokenizes a search query string into lowercase terms.
 * @param {string} query Search query
 * @returns {string[]}
 */
function tokenizeQuery(query) {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Scores and filters index entries for a given search query, preferring active-locale pages
 * before other locales when scores tie.
 * @param {Array<object>} data Search index rows
 * @param {string} query Raw search query
 * @returns {Array<object>}
 */
function filterAndRankResults(data, query) {
  const terms = tokenizeQuery(query);
  if (!terms.length) return [];

  const fullNeedle = terms.join(' ');
  const { country, lang } = getLocaleContext();
  const preferredLocale = `${lang.toLowerCase()}-${country.toUpperCase()}`;

  const scored = [];

  data.forEach((entry) => {
    if (!entry || !entry.path) return;
    if (entry.category === 'search' || entry.template === 'ai-powered-search') return;
    if (entry.template === 'home-placeholder') return;

    const title = String(entry.title || '');
    const description = String(entry.description || '');
    const tags = String(entry.tags || '');
    const category = String(entry.category || '');
    const activity = String(entry.activity || '');
    const author = String(entry.author || '');
    const difficulty = String(entry.difficulty || '');
    const path = String(entry.path || '');

    const titleLower = title.toLowerCase();
    const descLower = description.toLowerCase();
    const metaLower = `${tags} ${category} ${activity} ${author} ${difficulty} ${path}`.toLowerCase();
    const combined = `${titleLower} ${descLower} ${metaLower}`;

    const matchesAll = terms.every((term) => combined.includes(term));
    if (!matchesAll) return;

    let score = 0;
    if (titleLower === fullNeedle) score += 120;
    else if (titleLower.startsWith(fullNeedle)) score += 80;
    else if (titleLower.includes(fullNeedle)) score += 60;

    if (descLower.includes(fullNeedle)) score += 25;

    terms.forEach((term) => {
      if (titleLower.includes(term)) score += 30;
      if (metaLower.includes(term)) score += 15;
      if (descLower.includes(term)) score += 10;
    });

    const isPreferredLocale = String(entry.locale || '').toLowerCase() === preferredLocale.toLowerCase();
    if (isPreferredLocale) score += 8;

    scored.push({ entry, score, isPreferredLocale });
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.isPreferredLocale !== b.isPreferredLocale) return a.isPreferredLocale ? -1 : 1;
    return String(a.entry.title || '').localeCompare(String(b.entry.title || ''));
  });

  // Deduplicate identical locale variants only when both locales match identically?
  // Keep all matching pages, ordered with active locale first!
  return scored.map((item) => item.entry);
}

/**
 * Appends text with `<mark>` highlights for matching query terms safely via DOM nodes.
 * @param {HTMLElement} target Target element
 * @param {string} text Plain text to render
 * @param {string[]} terms Search terms
 */
function appendHighlightedText(target, text, terms) {
  target.textContent = '';
  if (!text) return;
  if (!terms.length) {
    target.textContent = text;
    return;
  }

  const escaped = terms
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter(Boolean);
  if (!escaped.length) {
    target.textContent = text;
    return;
  }

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  const termSet = new Set(terms.map((t) => t.toLowerCase()));

  parts.forEach((part) => {
    if (!part) return;
    if (termSet.has(part.toLowerCase())) {
      const mark = document.createElement('mark');
      mark.className = 'search-highlight';
      mark.textContent = part;
      target.append(mark);
    } else {
      target.append(document.createTextNode(part));
    }
  });
}

/**
 * Truncates text cleanly at a word boundary for summary snippets.
 * @param {string} text Input text
 * @param {number} maxLen Maximum character count
 * @returns {string}
 */
function truncateSnippet(text, maxLen = 220) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

/**
 * Populates the extractive Content AI summary card from top matching results.
 * @param {object} els Summary DOM elements
 * @param {Array<object>} results Ranked search results
 * @param {string} query Active query string
 */
function renderAiSummary(els, results, query) {
  const {
    summaryWrap,
    summaryText,
    sourcesList,
  } = els;

  if (!results.length) {
    summaryWrap.hidden = true;
    return;
  }

  const topItems = results.slice(0, 3);
  summaryText.textContent = '';

  const lead = document.createElement('p');
  const primary = topItems[0];
  const leadDesc = truncateSnippet(primary.description, 240);
  lead.textContent = `Top WKND match for "${query}": ${primary.title} — ${leadDesc}`;
  summaryText.append(lead);

  if (topItems.length > 1) {
    const bulletList = document.createElement('ul');
    topItems.slice(1).forEach((item) => {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = `${item.title}: `;
      li.append(strong, document.createTextNode(truncateSnippet(item.description, 150)));
      bulletList.append(li);
    });
    summaryText.append(bulletList);
  }

  sourcesList.textContent = '';
  topItems.forEach((item) => {
    const { href } = formatItemPaths(item.path);
    const li = document.createElement('li');
    const chip = document.createElement('a');
    chip.className = 'search-source-chip';
    chip.href = href;
    chip.textContent = item.title || href;
    li.append(chip);
    sourcesList.append(li);
  });

  summaryWrap.hidden = false;
}

/**
 * Builds a single search result `<li>` element with thumbnail, title, description, and path.
 * @param {object} item Search index item
 * @param {string[]} terms Highlight terms
 * @returns {HTMLLIElement}
 */
function buildResultItem(item, terms) {
  const { href, displayPath } = formatItemPaths(item.path);
  const imageUrl = resolveThumbnailUrl(item.image);

  const li = document.createElement('li');
  li.className = 'search-result-item';

  const link = document.createElement('a');
  link.className = 'search-result-link';
  link.href = href;

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'search-result-media';

  if (imageUrl) {
    const img = document.createElement('img');
    img.className = 'search-result-image';
    img.src = imageUrl;
    img.alt = item.title || '';
    img.loading = 'lazy';
    img.width = 320;
    img.height = 180;
    img.addEventListener('error', () => {
      img.remove();
      mediaWrap.classList.add('search-result-media-placeholder');
    }, { once: true });
    mediaWrap.append(img);
  } else {
    mediaWrap.classList.add('search-result-media-placeholder');
  }

  const body = document.createElement('div');
  body.className = 'search-result-body';

  if (item.category || item.activity) {
    const badge = document.createElement('span');
    badge.className = 'search-result-eyebrow';
    badge.textContent = item.activity || item.category;
    body.append(badge);
  }

  const titleEl = document.createElement('h3');
  titleEl.className = 'search-result-title';
  appendHighlightedText(titleEl, item.title || displayPath, terms);

  const pathEl = document.createElement('p');
  pathEl.className = 'search-result-path';
  pathEl.textContent = displayPath;

  body.append(titleEl, pathEl);

  if (item.description) {
    const descEl = document.createElement('p');
    descEl.className = 'search-result-description';
    appendHighlightedText(descEl, truncateSnippet(item.description, 220), terms);
    body.append(descEl);
  }

  link.append(mediaWrap, body);
  li.append(link);
  return li;
}

/**
 * Updates the browser URL `?q=` query parameter without reloading the page.
 * @param {string} query Search query string
 */
function syncUrlQueryParam(query) {
  const url = new URL(window.location.href);
  if (query) {
    url.searchParams.set('q', query);
  } else {
    url.searchParams.delete('q');
  }
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

/**
 * Decorates the WKND AI-Powered Search block.
 * @param {Element} block The search block element
 */
export default async function decorate(block) {
  searchCounter += 1;
  const inputId = `wknd-search-input-${searchCounter}`;
  const isMinimal = block.classList.contains('minimal');
  const { placeholder, indexPath } = parseSearchConfig(block);

  block.classList.add('search-layout-cards');

  // Search form
  const form = document.createElement('form');
  form.className = 'search-form';
  form.setAttribute('role', 'search');
  form.setAttribute('autocomplete', 'off');

  const bar = document.createElement('div');
  bar.className = 'search-bar';

  const field = document.createElement('div');
  field.className = 'search-field';

  const label = document.createElement('label');
  label.className = 'search-visually-hidden';
  label.setAttribute('for', inputId);
  label.textContent = 'Search WKND';

  const iconEl = document.createElement('span');
  iconEl.className = 'search-field-icon';
  iconEl.setAttribute('aria-hidden', 'true');
  const iconImg = document.createElement('img');
  iconImg.src = `${window.hlx.codeBasePath}/icons/search.svg`;
  iconImg.alt = '';
  iconImg.width = 16;
  iconImg.height = 16;
  iconEl.append(iconImg);

  const input = document.createElement('input');
  input.id = inputId;
  input.type = 'search';
  input.name = 'q';
  input.className = 'search-input';
  input.placeholder = placeholder;
  input.autocomplete = 'off';

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'search-clear-btn';
  clearBtn.setAttribute('aria-label', 'Clear search');
  clearBtn.hidden = true;
  clearBtn.innerHTML = '&times;';

  field.append(label, iconEl, input, clearBtn);

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'search-submit-btn';
  submitBtn.textContent = 'Search';

  bar.append(field, submitBtn);
  form.append(bar);

  // AI Summary toggle
  const aiToggleLabel = document.createElement('label');
  aiToggleLabel.className = 'search-ai-toggle';
  const aiToggleInput = document.createElement('input');
  aiToggleInput.type = 'checkbox';
  aiToggleInput.className = 'search-ai-toggle-input';
  aiToggleInput.checked = true;
  aiToggleInput.setAttribute('aria-label', 'Show AI-generated summary');
  const aiToggleText = document.createElement('span');
  aiToggleText.textContent = 'Show AI-generated summary';
  aiToggleLabel.append(aiToggleInput, aiToggleText);

  if (!isMinimal) {
    form.append(aiToggleLabel);
  }

  // AI Summary Card
  const summaryWrap = document.createElement('div');
  summaryWrap.className = 'search-summary';
  summaryWrap.hidden = true;

  const summaryCard = document.createElement('div');
  summaryCard.className = 'search-summary-card';

  const summaryHeader = document.createElement('div');
  summaryHeader.className = 'search-summary-header';

  const summaryIcon = document.createElement('span');
  summaryIcon.className = 'search-summary-icon';
  summaryIcon.setAttribute('aria-hidden', 'true');
  summaryIcon.textContent = '✦';

  const summaryHeadingWrap = document.createElement('div');
  summaryHeadingWrap.className = 'search-summary-heading';

  const summaryTitle = document.createElement('p');
  summaryTitle.className = 'search-summary-title';
  summaryTitle.textContent = 'Generative answer';

  const summaryAttr = document.createElement('p');
  summaryAttr.className = 'search-summary-attribution';
  summaryAttr.textContent = 'Powered by Content AI';

  summaryHeadingWrap.append(summaryTitle, summaryAttr);
  summaryHeader.append(summaryIcon, summaryHeadingWrap);

  const summaryText = document.createElement('div');
  summaryText.className = 'search-summary-text';

  const sourcesSection = document.createElement('div');
  sourcesSection.className = 'search-sources-section';

  const sourcesLabel = document.createElement('p');
  sourcesLabel.className = 'search-sources-label';
  sourcesLabel.textContent = 'Sources';

  const sourcesList = document.createElement('ul');
  sourcesList.className = 'search-sources-list';

  sourcesSection.append(sourcesLabel, sourcesList);

  const disclaimer = document.createElement('p');
  disclaimer.className = 'search-summary-disclaimer';
  disclaimer.textContent = 'AI-generated responses may be inaccurate. Verify important information before you travel.';

  summaryCard.append(summaryHeader, summaryText, sourcesSection, disclaimer);
  summaryWrap.append(summaryCard);

  // Status / Empty-state / Error region
  const statusEl = document.createElement('div');
  statusEl.className = 'search-status';
  statusEl.setAttribute('role', 'status');
  statusEl.setAttribute('aria-live', 'polite');

  // Results Section + Toolbar + Cards/List toggle + Load More
  const resultsSection = document.createElement('div');
  resultsSection.className = 'search-results-section';
  resultsSection.hidden = true;

  const toolbar = document.createElement('div');
  toolbar.className = 'search-results-toolbar';

  const countEl = document.createElement('p');
  countEl.className = 'search-results-count';

  const layoutGroup = document.createElement('div');
  layoutGroup.className = 'search-layout-toggle';
  layoutGroup.setAttribute('role', 'group');
  layoutGroup.setAttribute('aria-label', 'Results layout');

  const cardsBtn = document.createElement('button');
  cardsBtn.type = 'button';
  cardsBtn.className = 'search-layout-btn';
  cardsBtn.setAttribute('aria-pressed', 'true');
  cardsBtn.textContent = 'Cards';

  const listBtn = document.createElement('button');
  listBtn.type = 'button';
  listBtn.className = 'search-layout-btn';
  listBtn.setAttribute('aria-pressed', 'false');
  listBtn.textContent = 'List';

  layoutGroup.append(cardsBtn, listBtn);
  toolbar.append(countEl, layoutGroup);

  const resultsList = document.createElement('ul');
  resultsList.className = 'search-results';
  resultsList.setAttribute('aria-label', 'Search results');

  const loadMoreBtn = document.createElement('button');
  loadMoreBtn.type = 'button';
  loadMoreBtn.className = 'search-load-more';
  loadMoreBtn.textContent = 'Load more results';
  loadMoreBtn.hidden = true;

  resultsSection.append(toolbar, resultsList, loadMoreBtn);

  // Empty state container
  const emptyState = document.createElement('div');
  emptyState.className = 'search-empty-state';
  emptyState.hidden = true;

  block.replaceChildren(form, summaryWrap, statusEl, emptyState, resultsSection);

  // Runtime state
  let currentResults = [];
  let currentQuery = '';
  let visibleLimit = PAGE_SIZE;
  let activeRunId = 0;

  const updateResultsView = () => {
    const terms = tokenizeQuery(currentQuery);
    const slice = currentResults.slice(0, visibleLimit);

    resultsList.textContent = '';
    slice.forEach((item) => {
      resultsList.append(buildResultItem(item, terms));
    });

    const total = currentResults.length;
    const noun = total === 1 ? 'result' : 'results';
    countEl.textContent = `${total} ${noun} for "${currentQuery}"`;
    statusEl.textContent = `${total} ${noun} found for "${currentQuery}".`;

    loadMoreBtn.hidden = visibleLimit >= total;
    resultsSection.hidden = false;
    emptyState.hidden = true;

    if (!isMinimal && aiToggleInput.checked) {
      renderAiSummary({ summaryWrap, summaryText, sourcesList }, currentResults, currentQuery);
    } else {
      summaryWrap.hidden = true;
    }
  };

  const runSearch = async (rawQuery, { syncUrl = true } = {}) => {
    const trimmed = rawQuery.trim();
    clearBtn.hidden = rawQuery.length === 0;
    if (syncUrl) syncUrlQueryParam(trimmed);

    activeRunId += 1;
    const runId = activeRunId;

    if (!trimmed) {
      currentQuery = '';
      currentResults = [];
      summaryWrap.hidden = true;
      resultsSection.hidden = true;
      emptyState.hidden = true;
      statusEl.textContent = '';
      resultsList.textContent = '';
      return;
    }

    statusEl.textContent = 'Searching WKND…';

    try {
      const indexData = await fetchSearchIndex(indexPath);
      if (runId !== activeRunId) return;

      currentQuery = trimmed;
      visibleLimit = PAGE_SIZE;
      currentResults = filterAndRankResults(indexData, trimmed);

      if (currentResults.length === 0) {
        summaryWrap.hidden = true;
        resultsSection.hidden = true;
        resultsList.textContent = '';
        emptyState.textContent = '';

        const emptyTitle = document.createElement('p');
        emptyTitle.className = 'search-empty-title';
        emptyTitle.textContent = `No results found for "${trimmed}".`;

        const emptyHint = document.createElement('p');
        emptyHint.className = 'search-empty-hint';
        emptyHint.textContent = 'Try searching for destinations or activities like surfing, skiing, cycling, climbing, camping, or magazine.';

        emptyState.append(emptyTitle, emptyHint);
        emptyState.hidden = false;
        statusEl.textContent = `No results found for "${trimmed}".`;
        return;
      }

      updateResultsView();
    } catch {
      if (runId !== activeRunId) return;
      summaryWrap.hidden = true;
      resultsSection.hidden = true;
      emptyState.textContent = '';
      const errPara = document.createElement('p');
      errPara.className = 'search-error-message';
      errPara.textContent = 'Unable to load search results right now. Please try again.';
      emptyState.append(errPara);
      emptyState.hidden = false;
      statusEl.textContent = 'Unable to load search results.';
    }
  };

  // Layout switcher
  const setLayout = (mode) => {
    const isCards = mode === 'cards';
    block.classList.toggle('search-layout-cards', isCards);
    block.classList.toggle('search-layout-list', !isCards);
    cardsBtn.setAttribute('aria-pressed', isCards ? 'true' : 'false');
    listBtn.setAttribute('aria-pressed', isCards ? 'false' : 'true');
  };

  cardsBtn.addEventListener('click', () => setLayout('cards'));
  listBtn.addEventListener('click', () => setLayout('list'));

  aiToggleInput.addEventListener('change', () => {
    if (!currentQuery || !currentResults.length) {
      summaryWrap.hidden = true;
      return;
    }
    if (aiToggleInput.checked) {
      renderAiSummary({ summaryWrap, summaryText, sourcesList }, currentResults, currentQuery);
    } else {
      summaryWrap.hidden = true;
    }
  });

  loadMoreBtn.addEventListener('click', () => {
    visibleLimit += PAGE_SIZE;
    updateResultsView();
  });

  let debounceTimer = null;
  input.addEventListener('input', () => {
    clearBtn.hidden = input.value.length === 0;
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      runSearch(input.value, { syncUrl: true });
    }, 120);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) {
      e.preventDefault();
      window.clearTimeout(debounceTimer);
      input.value = '';
      runSearch('', { syncUrl: true });
    }
  });

  clearBtn.addEventListener('click', () => {
    window.clearTimeout(debounceTimer);
    input.value = '';
    input.focus();
    runSearch('', { syncUrl: true });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    window.clearTimeout(debounceTimer);
    runSearch(input.value, { syncUrl: true });
  });

  // Read initial `?q=` query parameter from URL
  const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
  if (initialQuery.trim()) {
    input.value = initialQuery;
    clearBtn.hidden = false;
    await runSearch(initialQuery, { syncUrl: false });
  }
}
