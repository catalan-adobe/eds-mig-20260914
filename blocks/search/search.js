import { readBlockConfig } from '../../scripts/aem.js';
import { getSitePrefix } from '../../scripts/scripts.js';

const PAGE_SIZE = 8;
const SPINNER_DELAY_MS = 250;
const SVG_NS = 'http://www.w3.org/2000/svg';

const SEARCH_ICON_PATH = 'M672,0C406.903,0,192,214.903,192,480c0,95.7,28.011,184.855,76.275,'
  + '259.725C181.646,826.354,48.075,959.925,36,972c-18,18-36,36-36,72s18,54,36,72s36.012,36,'
  + '72,36s54-18,72-36c12.075-12.075,145.646-145.646,232.275-232.275C487.144,931.988,576.3,'
  + '960,672,960c265.097,0,480-214.903,480-480C1152,214.903,937.097,0,672,0z M672,816c-185.568,'
  + '0-336-150.433-336-336c0-185.568,150.432-336,336-336c185.567,0,336,150.432,336,336C1008,'
  + '665.567,857.567,816,672,816z';

const CLEAR_ICON_PATH = 'M82.6,937.2l362-362L84,214.8c-14.1-14.1-14.1-36.9,0-51l81.2-81.2'
  + 'c14.1-14.1,36.9-14.1,51,0l360.5,360.5L937.2,82.6c14.1-14.1,36.9-14.1,51,0l81.2,81.2c14.1,'
  + '14.1,14.1,36.9,0,51L708.9,575.3l360.5,360.5c14.1,14.1,14.1,36.9,0,51l-81.2,81.2c-14.1,'
  + '14.1-36.9,14.1-51,0L576.7,707.5l-362,362c-14.1,14.1-36.9,14.1-51,0l-81.2-81.2C68.5,974.2,'
  + '68.5,951.3,82.6,937.2z';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'for', 'from',
  'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'our', 'show',
  'tell', 'that', 'the', 'their', 'these', 'this', 'to', 'us', 'we', 'what',
  'when', 'where', 'which', 'who', 'with', 'you', 'your',
]);

const LOCALE_KEYWORDS = {
  'en-ca': ['canada', 'canadian', 'alaskan', 'alaska', 'amazon', 'members'],
  'fr-ca': ['francais', 'french', 'canada', 'quebec'],
  'fr-fr': ['francais', 'french', 'france'],
  'fr-ch': ['francais', 'french', 'switzerland', 'swiss', 'suisse', 'schweiz'],
  'de-de': ['deutsch', 'german', 'germany', 'deutschland'],
  'de-ch': ['deutsch', 'german', 'switzerland', 'swiss', 'schweiz'],
  'es-es': ['espanol', 'spanish', 'spain', 'espana'],
  'es-us': ['espanol', 'spanish'],
  'it-it': ['italiano', 'italian', 'italy', 'italia'],
  'it-ch': ['italiano', 'italian', 'switzerland', 'swiss', 'svizzera', 'schweiz'],
};

const SYNONYM_MAP = {
  bike: 'cycl',
  biking: 'cycl',
  bicycle: 'cycl',
  brew: 'beer',
  brewery: 'beer',
  breweries: 'beer',
  beervana: 'beer',
  hike: 'backpack',
  hiking: 'backpack',
  skateboard: 'skate',
  skateboarding: 'skate',
  skateparks: 'skate',
  skatepark: 'skate',
  snow: 'ski',
  foodie: 'gastronom',
  food: 'gastronom',
  faq: 'faqs',
  question: 'faqs',
  questions: 'faqs',
  team: 'contributors',
  guide: 'guides',
};

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function stemWord(word) {
  if (SYNONYM_MAP[word]) return SYNONYM_MAP[word];
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ers')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('er')) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') && word !== 'faqs') {
    return word.slice(0, -1);
  }
  return word;
}

function tokenize(query) {
  const normalized = stripDiacritics(query);
  const rawTokens = normalized.split(/[^a-z0-9]+/).filter(Boolean);
  const filtered = rawTokens.filter((tok) => !STOP_WORDS.has(tok));
  const active = filtered.length > 0 ? filtered : rawTokens;
  return active.map((raw) => ({ raw, stem: stemWord(raw) }));
}

function createIconSvg(pathData) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1152 1152');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', pathData);
  svg.append(path);
  return svg;
}

function normalizeEntryPath(rawPath, sitePrefix) {
  if (!rawPath) return '#';
  let clean = rawPath.replace(/\.html$/i, '');
  if (sitePrefix && !clean.startsWith(sitePrefix) && clean.startsWith('/')) {
    clean = `${sitePrefix}${clean}`;
  } else if (!sitePrefix && /^\/wknd-site-[a-z0-9-]+\//i.test(clean)) {
    clean = clean.replace(/^\/wknd-site-[a-z0-9-]+/i, '');
  }
  return clean || '/';
}

function normalizeImageUrl(rawImage, sitePrefix) {
  if (!rawImage) return '';
  try {
    const currentHost = window.location.hostname;
    const isLocalOrEds = /\.aem\.(page|live)$/i.test(currentHost);
    const parsed = new URL(rawImage, window.location.origin);
    if (/\.aem\.(page|live)$/i.test(parsed.hostname) && isLocalOrEds) {
      return normalizeEntryPath(parsed.pathname, sitePrefix);
    }
  } catch {
    // Keep original image string when URL parsing fails.
  }
  return rawImage;
}

function formatPrice(rawPrice) {
  if (!rawPrice) return '';
  const num = Number.parseFloat(String(rawPrice).replace(/[^0-9.]/g, ''));
  if (Number.isNaN(num)) return String(rawPrice);
  const hasCents = Math.round(num * 100) % 100 !== 0;
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
  return `$${formatted} USD`;
}

function parsePriceNumber(rawPrice) {
  const num = Number.parseFloat(String(rawPrice || '').replace(/[^0-9.]/g, ''));
  return Number.isNaN(num) ? null : num;
}

function cleanSnippetText(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/([a-z])([A-Z])/g, '$1. $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateSentence(text, maxChars = 190) {
  const cleaned = cleanSnippetText(text);
  if (!cleaned) return '';
  if (cleaned.length <= maxChars) return cleaned;
  const slice = cleaned.slice(0, maxChars);
  const lastPeriod = slice.lastIndexOf('. ');
  if (lastPeriod > 70) return `${slice.slice(0, lastPeriod + 1)}`;
  const lastSpace = slice.lastIndexOf(' ');
  return `${slice.slice(0, lastSpace > 40 ? lastSpace : maxChars).replace(/[.,;:\s]+$/, '')}...`;
}

function matchesToken(fieldNorm, token) {
  if (!fieldNorm) return false;
  if (fieldNorm.includes(token.raw)) return true;
  if (token.stem && token.stem.length >= 3 && fieldNorm.includes(token.stem)) return true;
  return false;
}

function extractIntent(normalizedQuery) {
  let maxBudget = null;
  const underMatch = normalizedQuery.match(/(?:under|below|less than|max)\s*\$?\s*(\d+)/);
  if (underMatch) {
    maxBudget = Number.parseInt(underMatch[1], 10);
  } else if (/\b(?:cheap|budget|affordable|low cost)\b/.test(normalizedQuery)) {
    maxBudget = 600;
  }
  const wantsLuxury = /\b(?:luxury|expensive|premium)\b/.test(normalizedQuery);
  const wantsDayTrip = /\b(?:day trip|1 day|one day|single day)\b/.test(normalizedQuery);
  const wantsBeginner = /\b(?:beginner|easy|first time|novice)\b/.test(normalizedQuery);
  const wantsIntermediate = /\bintermediate\b/.test(normalizedQuery);
  const wantsAdvanced = /\b(?:advanced|expert|hard|extreme)\b/.test(normalizedQuery);
  const wantsArticle = /\b(?:article|articles|magazine|story|stories|read)\b/.test(normalizedQuery);
  const wantsAdventure = /\b(?:adventure|adventures|trip|trips|tour|tours|camp)\b/
    .test(normalizedQuery);

  return {
    maxBudget,
    wantsLuxury,
    wantsDayTrip,
    wantsBeginner,
    wantsIntermediate,
    wantsAdvanced,
    wantsArticle,
    wantsAdventure,
  };
}

function scoreEntry(entry, phrase, tokens, intent) {
  const title = stripDiacritics(entry.title);
  const category = stripDiacritics(`${entry.category || ''} ${entry.activity || ''}`);
  const keywords = stripDiacritics(`${entry.keywords || ''} ${entry.author || ''}`);
  const description = stripDiacritics(entry.description);
  const specs = stripDiacritics(
    `${entry.difficulty || ''} ${entry.tripLength || ''} ${entry.adventureType || ''} ${entry.price || ''}`,
  );
  const body = stripDiacritics(
    `${entry.bodyExcerpt || ''} ${entry.itinerarySummary || ''} ${entry.whatToBring || ''}`,
  );
  const pathText = stripDiacritics(entry.path);

  let score = 0;
  let matchedTokens = 0;

  if (phrase.length >= 2) {
    if (title.includes(phrase)) score += 40;
    if (description.includes(phrase)) score += 12;
    if (body.includes(phrase)) score += 6;
  }

  tokens.forEach((tok) => {
    let tokenHit = false;
    if (matchesToken(title, tok)) {
      score += 18;
      tokenHit = true;
    }
    if (matchesToken(category, tok)) {
      score += 15;
      tokenHit = true;
    }
    if (matchesToken(keywords, tok)) {
      score += 12;
      tokenHit = true;
    }
    if (matchesToken(description, tok)) {
      score += 7;
      tokenHit = true;
    }
    if (matchesToken(specs, tok)) {
      score += 6;
      tokenHit = true;
    }
    if (matchesToken(body, tok) || matchesToken(pathText, tok)) {
      score += 3;
      tokenHit = true;
    }
    if (tokenHit) matchedTokens += 1;
  });

  const priceNum = parsePriceNumber(entry.price);
  if (intent.maxBudget !== null && entry.contentType === 'adventure' && priceNum !== null) {
    if (priceNum <= intent.maxBudget) {
      score += 14;
    } else if (score > 0) {
      score *= 0.4;
    }
  }
  if (intent.wantsLuxury && entry.contentType === 'adventure' && priceNum !== null && priceNum >= 3000) {
    score += 12;
  }
  if (intent.wantsDayTrip && stripDiacritics(entry.adventureType).includes('day trip')) {
    score += 12;
  }
  if (intent.wantsBeginner && stripDiacritics(entry.difficulty) === 'beginner') {
    score += 10;
  }
  if (intent.wantsIntermediate && stripDiacritics(entry.difficulty) === 'intermediate') {
    score += 10;
  }
  if (intent.wantsAdvanced && stripDiacritics(entry.difficulty) === 'advanced') {
    score += 10;
  }

  if (score <= 0) return 0;

  if (tokens.length > 1 && matchedTokens === tokens.length) {
    score *= 1.25;
  }

  const typeMultipliers = {
    adventure: intent.wantsArticle && !intent.wantsAdventure ? 0.95 : 1.15,
    article: intent.wantsArticle ? 1.25 : 1.1,
    overview: 0.9,
    page: 0.9,
  };
  const mult = typeMultipliers[entry.contentType] || 1;
  return score * mult;
}

function detectTargetLocales(tokens) {
  const matched = new Set();
  Object.entries(LOCALE_KEYWORDS).forEach(([locale, words]) => {
    const hit = tokens.some((tok) => words.some((w) => w === tok.raw || w.startsWith(tok.raw)));
    if (hit) matched.add(locale);
  });
  return matched;
}

function searchEntries(allEntries, rawQuery, defaultLocale = 'en-us') {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const phrase = stripDiacritics(trimmed);
  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return [];

  const intent = extractIntent(phrase);
  const explicitLocales = detectTargetLocales(tokens);

  const usable = allEntries.filter(
    (item) => item.path && !/\/ai-powered-search(?:\.html)?$/i.test(item.path),
  );

  const primaryPool = usable.filter((item) => {
    const loc = (item.locale || '').toLowerCase();
    if (!loc || loc === defaultLocale) return true;
    return explicitLocales.has(loc);
  });

  const rankPool = (pool) => pool
    .map((entry) => {
      let extra = 0;
      const loc = (entry.locale || '').toLowerCase();
      if (explicitLocales.has(loc) && loc !== defaultLocale) {
        extra = 16;
      }
      return { entry, score: scoreEntry(entry, phrase, tokens, intent) + extra };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));

  const primaryHits = rankPool(primaryPool);
  if (primaryHits.length > 0) {
    const seenSlugs = new Set();
    return primaryHits
      .filter(({ entry }) => {
        const dedupeKey = `${entry.title}::${entry.locale || ''}`;
        if (seenSlugs.has(dedupeKey)) return false;
        seenSlugs.add(dedupeKey);
        return true;
      })
      .map((item) => item.entry);
  }

  // Fall back to other locales when no primary locale entry matches.
  const fallbackHits = rankPool(usable.filter((item) => (item.locale || '').toLowerCase() !== defaultLocale));
  const seenTitles = new Set();
  return fallbackHits
    .filter(({ entry }) => {
      const key = `${entry.title}::${entry.path}`;
      if (seenTitles.has(key)) return false;
      seenTitles.add(key);
      return true;
    })
    .map((item) => item.entry);
}

function deriveEntryTitle(entry) {
  const base = (entry.title && entry.title.trim())
    || ((entry.path || '').split('/').filter(Boolean).pop() || 'Source')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  const loc = (entry.locale || '').toUpperCase();
  if (loc && !loc.startsWith('EN-') && entry.contentType === 'overview') {
    const country = loc.split('-')[1];
    return country ? `${base} (${country})` : base;
  }
  return base;
}

function appendStrongLink(parent, title, href) {
  const strong = document.createElement('strong');
  const link = document.createElement('a');
  link.href = href;
  link.textContent = title;
  strong.append(link);
  parent.append(strong);
}

function buildAdventureBullet(entry, sitePrefix) {
  const li = document.createElement('li');
  const href = normalizeEntryPath(entry.path, sitePrefix);
  appendStrongLink(li, entry.title, href);

  const metaParts = [];
  if (entry.tripLength) metaParts.push(entry.tripLength);
  const diffAndType = [entry.difficulty, entry.adventureType].filter(Boolean).join(' ');
  if (diffAndType) metaParts.push(diffAndType);

  const parenParts = [];
  if (entry.groupSize) parenParts.push(`group of ${entry.groupSize}`);
  const formattedPrice = formatPrice(entry.price);
  if (formattedPrice) parenParts.push(`priced at ${formattedPrice}`);

  let specLine = '';
  if (metaParts.length > 0) {
    specLine += ` — ${metaParts.join(', ')}`;
  }
  if (parenParts.length > 0) {
    specLine += `${specLine ? ' ' : ' — '}(${parenParts.join(', ')})`;
  }
  specLine += '. ';

  const detailSource = entry.itinerarySummary || entry.description || entry.bodyExcerpt;
  const highlight = truncateSentence(detailSource, 185);
  const packing = entry.whatToBring ? ` Bring: ${truncateSentence(entry.whatToBring, 95)}` : '';

  li.append(document.createTextNode(`${specLine}${highlight}${packing}`.trimEnd()));
  return li;
}

function buildArticleBullet(entry, sitePrefix) {
  const li = document.createElement('li');
  const href = normalizeEntryPath(entry.path, sitePrefix);
  li.append(document.createTextNode('In WKND Magazine, read '));
  appendStrongLink(li, entry.title, href);
  const authorText = entry.author ? ` by ${entry.author}` : '';
  const summary = truncateSentence(entry.description || entry.bodyExcerpt, 175);
  li.append(document.createTextNode(`${authorText}${summary ? `: ${summary}` : '.'}`));
  return li;
}

function buildPageBullet(entry, sitePrefix) {
  const li = document.createElement('li');
  const href = normalizeEntryPath(entry.path, sitePrefix);
  appendStrongLink(li, deriveEntryTitle(entry), href);
  const excerpt = truncateSentence(entry.bodyExcerpt || entry.description, 210);
  li.append(document.createTextNode(excerpt ? ` — ${excerpt}` : '.'));
  return li;
}

function renderSummaryDom(container, query, hits, sitePrefix) {
  container.textContent = '';

  if (hits.length === 0) {
    const emptyP = document.createElement('p');
    emptyP.textContent = `No matching WKND adventures, magazine stories, or pages were found for "${query}". Try searching for activities such as surfing, skiing, cycling, climbing, camping, or wine tasting.`;
    container.append(emptyP);
    return [];
  }

  const topSlice = hits.slice(0, 6);
  const adventures = topSlice.filter((item) => item.contentType === 'adventure').slice(0, 3);
  const articles = topSlice.filter((item) => item.contentType === 'article').slice(0, 2);
  const pages = topSlice
    .filter((item) => item.contentType !== 'adventure' && item.contentType !== 'article')
    .slice(0, adventures.length === 0 && articles.length === 0 ? 3 : 1);

  const usedSources = [];
  const pushSource = (entry) => {
    if (usedSources.length < 5 && !usedSources.includes(entry)) {
      usedSources.push(entry);
    }
  };

  if (adventures.length > 0) {
    const ul = document.createElement('ul');
    const leadLi = document.createElement('li');
    const countLabel = adventures.length === 1 ? '1 matching WKND adventure' : `${adventures.length} matching WKND adventures`;
    leadLi.textContent = `WKND offers ${countLabel} for "${query}":`;
    ul.append(leadLi);

    adventures.forEach((adv) => {
      ul.append(buildAdventureBullet(adv, sitePrefix));
      pushSource(adv);
    });
    container.append(ul);
  }

  if (articles.length > 0 || pages.length > 0) {
    const extraUl = document.createElement('ul');
    articles.forEach((art) => {
      extraUl.append(buildArticleBullet(art, sitePrefix));
      pushSource(art);
    });
    pages.forEach((pg) => {
      extraUl.append(buildPageBullet(pg, sitePrefix));
      pushSource(pg);
    });
    container.append(extraUl);
  }

  hits.slice(0, 5).forEach((hit) => pushSource(hit));

  if (hits.length > 1) {
    const closingP = document.createElement('p');
    closingP.textContent = 'Select any source or search result below to explore full itineraries, packing lists, and trip details.';
    container.append(closingP);
  }

  return usedSources.slice(0, 5);
}

function buildResultItem(entry, layout, sitePrefix) {
  const li = document.createElement('li');
  li.className = 'search-item';

  const href = normalizeEntryPath(entry.path, sitePrefix);

  if (layout === 'card') {
    const link = document.createElement('a');
    link.className = 'search-card';
    link.href = href;

    const imgUrl = normalizeImageUrl(entry.image, sitePrefix);
    if (imgUrl) {
      const img = document.createElement('img');
      img.className = 'search-card-image';
      img.src = imgUrl;
      img.alt = entry.imageAlt || entry.title || '';
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        const placeholder = document.createElement('div');
        placeholder.className = 'search-card-placeholder';
        placeholder.setAttribute('aria-hidden', 'true');
        img.replaceWith(placeholder);
      });
      link.append(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'search-card-placeholder';
      placeholder.setAttribute('aria-hidden', 'true');
      link.append(placeholder);
    }

    const body = document.createElement('div');
    body.className = 'search-card-body';

    const title = document.createElement('h3');
    title.className = 'search-card-title';
    title.textContent = deriveEntryTitle(entry);
    body.append(title);

    const descText = cleanSnippetText(entry.description || entry.bodyExcerpt);
    if (descText) {
      const desc = document.createElement('p');
      desc.className = 'search-card-description';
      desc.textContent = descText;
      body.append(desc);
    }

    link.append(body);
    li.append(link);
    return li;
  }

  const row = document.createElement('a');
  row.className = 'search-row';
  row.href = href;

  const rowBody = document.createElement('div');
  rowBody.className = 'search-row-body';

  const rowTitle = document.createElement('h3');
  rowTitle.className = 'search-row-title';
  rowTitle.textContent = deriveEntryTitle(entry);
  rowBody.append(rowTitle);

  const rowDescText = cleanSnippetText(entry.description || entry.bodyExcerpt);
  if (rowDescText) {
    const rowDesc = document.createElement('p');
    rowDesc.className = 'search-row-description';
    rowDesc.textContent = rowDescText;
    rowBody.append(rowDesc);
  }

  row.append(rowBody);
  li.append(row);
  return li;
}

function updateQueryUrl(query) {
  const url = new URL(window.location.href);
  if (query) {
    url.searchParams.set('q', query);
  } else {
    url.searchParams.delete('q');
  }
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

function resolveIndexUrl(configuredIndex, sitePrefix) {
  if (!configuredIndex) return `${sitePrefix}/query-index.json`;
  try {
    const parsed = new URL(configuredIndex, window.location.origin);
    return normalizeEntryPath(parsed.pathname, sitePrefix);
  } catch {
    return configuredIndex;
  }
}

function detectPageLocale() {
  const docLang = (document.documentElement.lang || '').toLowerCase();
  if (docLang && docLang.includes('-')) return docLang;
  const pathMatch = window.location.pathname.match(/\/([a-z]{2})\/([a-z]{2})(?:\/|$)/i);
  if (pathMatch) {
    return `${pathMatch[2].toLowerCase()}-${pathMatch[1].toLowerCase()}`;
  }
  return 'en-us';
}

export default function decorate(block) {
  const sitePrefix = getSitePrefix();
  const cfg = readBlockConfig(block);
  const indexUrl = resolveIndexUrl(cfg.index, sitePrefix);
  const pageLocale = detectPageLocale();

  block.textContent = '';

  const uid = `search-${Math.random().toString(36).slice(2, 9)}`;

  const root = document.createElement('section');
  root.className = 'search-root is-list';
  root.setAttribute('role', 'search');

  // Search form with input, icon, spinner, clear button, and AI pill switch.
  const form = document.createElement('form');
  form.className = 'search-form';
  form.autocomplete = 'off';

  const field = document.createElement('div');
  field.className = 'search-field';

  const inputLabel = document.createElement('label');
  inputLabel.className = 'search-input-label';
  inputLabel.htmlFor = `${uid}-input`;
  inputLabel.textContent = 'Search';

  const searchIcon = document.createElement('span');
  searchIcon.className = 'search-icon';
  searchIcon.setAttribute('aria-hidden', 'true');
  searchIcon.append(createIconSvg(SEARCH_ICON_PATH));

  const fieldSpinner = document.createElement('span');
  fieldSpinner.className = 'search-loading-indicator';
  fieldSpinner.setAttribute('aria-hidden', 'true');
  fieldSpinner.hidden = true;

  const input = document.createElement('input');
  input.id = `${uid}-input`;
  input.className = 'search-input';
  input.type = 'text';
  input.name = 'q';
  input.placeholder = 'Search WKND adventures, magazine stories, and more...';
  input.autocomplete = 'off';

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'search-clear';
  clearBtn.setAttribute('aria-label', 'Clear');
  clearBtn.hidden = true;
  clearBtn.append(createIconSvg(CLEAR_ICON_PATH));

  field.append(inputLabel, searchIcon, fieldSpinner, input, clearBtn);

  const aiToggleLabel = document.createElement('label');
  aiToggleLabel.className = 'search-ai-toggle';
  const aiToggleInput = document.createElement('input');
  aiToggleInput.type = 'checkbox';
  aiToggleInput.className = 'search-ai-toggle-input';
  aiToggleInput.checked = true;
  aiToggleInput.setAttribute('aria-label', 'Show AI-generated summary');
  aiToggleLabel.append(aiToggleInput, document.createTextNode('Show AI-generated summary'));

  form.append(field, aiToggleLabel);

  // Generative summary loading card.
  const summaryLoading = document.createElement('div');
  summaryLoading.className = 'search-summary-loading';
  summaryLoading.setAttribute('aria-live', 'polite');
  summaryLoading.hidden = true;

  const summaryLoadingCard = document.createElement('div');
  summaryLoadingCard.className = 'search-summary-card';
  const summaryLoadingContent = document.createElement('div');
  summaryLoadingContent.className = 'search-summary-loading-content';
  const summarySpinner = document.createElement('span');
  summarySpinner.className = 'search-summary-loading-indicator';
  summarySpinner.setAttribute('aria-hidden', 'true');
  const summaryLoadingText = document.createElement('p');
  summaryLoadingText.className = 'search-summary-loading-text';
  summaryLoadingText.textContent = 'Generating answer...';
  summaryLoadingContent.append(summarySpinner, summaryLoadingText);
  summaryLoadingCard.append(summaryLoadingContent);
  summaryLoading.append(summaryLoadingCard);

  // Generative summary card.
  const summaryWrap = document.createElement('div');
  summaryWrap.className = 'search-summary';
  summaryWrap.setAttribute('aria-live', 'polite');
  summaryWrap.hidden = true;

  const summaryCard = document.createElement('div');
  summaryCard.className = 'search-summary-card';

  const summaryHeader = document.createElement('div');
  summaryHeader.className = 'search-summary-header';
  const summaryIcon = document.createElement('span');
  summaryIcon.className = 'search-summary-icon';
  summaryIcon.setAttribute('aria-hidden', 'true');
  const summaryHeading = document.createElement('div');
  summaryHeading.className = 'search-summary-heading';
  const summaryTitle = document.createElement('p');
  summaryTitle.className = 'search-summary-title';
  summaryTitle.textContent = 'Generative answer';
  const summaryAttr = document.createElement('p');
  summaryAttr.className = 'search-summary-attribution';
  summaryAttr.textContent = 'Powered by Content AI';
  summaryHeading.append(summaryTitle, summaryAttr);
  summaryHeader.append(summaryIcon, summaryHeading);

  const summaryBody = document.createElement('div');
  summaryBody.className = 'search-summary-body';

  const sourcesSection = document.createElement('div');
  sourcesSection.className = 'search-sources-section';
  const sourcesLabel = document.createElement('p');
  sourcesLabel.className = 'search-sources-label';
  sourcesLabel.textContent = 'Sources';
  const sourcesList = document.createElement('ul');
  sourcesList.className = 'search-sources';
  sourcesSection.append(sourcesLabel, sourcesList);

  const disclaimer = document.createElement('p');
  disclaimer.className = 'search-disclaimer';
  disclaimer.textContent = 'AI-generated responses may be inaccurate. Verify important information before you travel.';

  summaryCard.append(summaryHeader, summaryBody, sourcesSection, disclaimer);
  summaryWrap.append(summaryCard);

  // Results section with Cards / List toggle, results list, and Load more button.
  const resultsSection = document.createElement('div');
  resultsSection.className = 'search-results-section';
  resultsSection.hidden = true;

  const toolbar = document.createElement('div');
  toolbar.className = 'search-results-toolbar';
  const layoutGroup = document.createElement('div');
  layoutGroup.className = 'search-layout-toggle';
  layoutGroup.setAttribute('role', 'group');
  layoutGroup.setAttribute('aria-label', 'Results layout');

  const cardsBtn = document.createElement('button');
  cardsBtn.type = 'button';
  cardsBtn.className = 'search-layout-btn';
  cardsBtn.setAttribute('aria-pressed', 'false');
  cardsBtn.textContent = 'Cards';

  const listBtn = document.createElement('button');
  listBtn.type = 'button';
  listBtn.className = 'search-layout-btn';
  listBtn.setAttribute('aria-pressed', 'true');
  listBtn.textContent = 'List';

  layoutGroup.append(cardsBtn, listBtn);
  toolbar.append(layoutGroup);

  const resultsList = document.createElement('ul');
  resultsList.className = 'search-results';
  resultsList.setAttribute('aria-label', 'Search results');

  const loadMoreBtn = document.createElement('button');
  loadMoreBtn.type = 'button';
  loadMoreBtn.className = 'search-load-more';
  loadMoreBtn.textContent = 'Load more results';
  loadMoreBtn.hidden = true;

  resultsSection.append(toolbar, resultsList, loadMoreBtn);

  root.append(form, summaryLoading, summaryWrap, resultsSection);
  block.append(root);

  // Runtime state.
  let indexPromise = null;
  let currentLayout = 'list';
  let activeQuery = '';
  let matchedEntries = [];
  let visibleCount = PAGE_SIZE;
  let runToken = 0;

  const loadIndex = () => {
    if (!indexPromise) {
      indexPromise = fetch(indexUrl)
        .then((resp) => {
          if (!resp.ok) throw new Error(`Index HTTP ${resp.status}`);
          return resp.json();
        })
        .then((payload) => (Array.isArray(payload.data) ? payload.data : []))
        .catch(() => {
          indexPromise = null;
          return [];
        });
    }
    return indexPromise;
  };

  const renderResults = () => {
    resultsList.textContent = '';
    if (matchedEntries.length === 0) {
      resultsSection.hidden = true;
      loadMoreBtn.hidden = true;
      return;
    }

    const slice = matchedEntries.slice(0, visibleCount);
    slice.forEach((entry) => {
      resultsList.append(buildResultItem(entry, currentLayout, sitePrefix));
    });

    resultsSection.hidden = false;
    loadMoreBtn.hidden = visibleCount >= matchedEntries.length;
  };

  const renderGenerativeSummary = (query, hits) => {
    const sources = renderSummaryDom(summaryBody, query, hits, sitePrefix);
    sourcesList.textContent = '';

    if (sources.length > 0) {
      sources.forEach((src) => {
        const li = document.createElement('li');
        const chip = document.createElement('a');
        chip.className = 'search-source-chip';
        chip.href = normalizeEntryPath(src.path, sitePrefix);
        chip.textContent = deriveEntryTitle(src);
        li.append(chip);
        sourcesList.append(li);
      });
      sourcesSection.hidden = false;
    } else {
      sourcesSection.hidden = true;
    }

    summaryLoading.hidden = true;
    summaryWrap.hidden = false;
  };

  const resetAll = () => {
    runToken += 1;
    activeQuery = '';
    matchedEntries = [];
    visibleCount = PAGE_SIZE;
    fieldSpinner.hidden = true;
    searchIcon.hidden = false;
    summaryLoading.hidden = true;
    summaryWrap.hidden = true;
    resultsSection.hidden = true;
    loadMoreBtn.hidden = true;
    resultsList.textContent = '';
    summaryBody.textContent = '';
    sourcesList.textContent = '';
  };

  const executeSearch = async (rawQuery, syncHistory = true) => {
    const query = rawQuery.trim();
    clearBtn.hidden = input.value.length === 0;

    if (!query) {
      resetAll();
      if (syncHistory) updateQueryUrl('');
      return;
    }

    runToken += 1;
    const myToken = runToken;
    activeQuery = query;
    visibleCount = PAGE_SIZE;

    if (syncHistory) updateQueryUrl(query);

    // Show field spinner and optional AI summary loading card.
    searchIcon.hidden = true;
    fieldSpinner.hidden = false;
    summaryWrap.hidden = true;
    if (aiToggleInput.checked) {
      summaryLoading.hidden = false;
    } else {
      summaryLoading.hidden = true;
    }

    const minDelay = new Promise((resolve) => {
      setTimeout(resolve, SPINNER_DELAY_MS);
    });

    const [entries] = await Promise.all([loadIndex(), minDelay]);
    if (myToken !== runToken) return;

    fieldSpinner.hidden = true;
    searchIcon.hidden = false;

    matchedEntries = searchEntries(entries, query, pageLocale);
    renderResults();

    if (aiToggleInput.checked) {
      renderGenerativeSummary(query, matchedEntries);
    } else {
      summaryLoading.hidden = true;
      summaryWrap.hidden = true;
    }
  };

  // Event listeners.
  input.addEventListener('input', () => {
    clearBtn.hidden = input.value.length === 0;
  });

  // Warm the query index on first focus without blocking initial page render.
  input.addEventListener('focus', () => {
    loadIndex();
  }, { once: true });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    executeSearch(input.value, true);
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    clearBtn.hidden = true;
    resetAll();
    updateQueryUrl('');
    input.focus();
  });

  aiToggleInput.addEventListener('change', () => {
    if (!aiToggleInput.checked) {
      summaryLoading.hidden = true;
      summaryWrap.hidden = true;
      return;
    }
    if (activeQuery) {
      renderGenerativeSummary(activeQuery, matchedEntries);
    }
  });

  const setLayout = (nextLayout) => {
    if (currentLayout === nextLayout) return;
    currentLayout = nextLayout;
    const isCard = nextLayout === 'card';
    root.classList.toggle('is-card', isCard);
    root.classList.toggle('is-list', !isCard);
    cardsBtn.setAttribute('aria-pressed', String(isCard));
    listBtn.setAttribute('aria-pressed', String(!isCard));
    if (matchedEntries.length > 0) {
      renderResults();
    }
  };

  cardsBtn.addEventListener('click', () => setLayout('card'));
  listBtn.addEventListener('click', () => setLayout('list'));

  loadMoreBtn.addEventListener('click', () => {
    visibleCount += PAGE_SIZE;
    renderResults();
  });

  // Support deep links via ?q=<term> on initial load.
  const initialQuery = new URLSearchParams(window.location.search).get('q');
  if (initialQuery && initialQuery.trim()) {
    input.value = initialQuery.trim();
    clearBtn.hidden = false;
    executeSearch(initialQuery, false);
  }
}
