const PAGE_SIZE = 10;
const SOURCE_COUNT = 4;
const PLACEHOLDER = 'Search WKND adventures, magazine stories, and more...';
const DISCLAIMER = 'AI-generated responses may be inaccurate. '
  + 'Verify important information before you travel.';

const indexCache = new Map();

function loadIndex(url) {
  if (!indexCache.has(url)) {
    const request = fetch(url).then((resp) => {
      if (!resp.ok) throw new Error(`Failed to load search index ${url}: ${resp.status}`);
      return resp.json();
    }).then((json) => (Array.isArray(json) ? json : json.data || []));
    request.catch(() => indexCache.delete(url));
    indexCache.set(url, request);
  }
  return indexCache.get(url);
}

const tokenize = (query) => query.toLowerCase().split(/\s+/).filter(Boolean);

function scoreEntry(entry, tokens) {
  const fields = [
    [(entry.title || '').toLowerCase(), 5],
    [(entry.description || '').toLowerCase(), 3],
    [(entry.body || '').toLowerCase(), 1],
  ];
  const scores = tokens.map((token) => fields
    .reduce((sum, [text, weight]) => sum + (text.includes(token) ? weight : 0), 0));
  return { entry, scores };
}

/**
 * Case-insensitive token search over title, description, and body.
 * Entries matching every token rank first; otherwise entries matching any token are used.
 * @param {object[]} entries Index entries
 * @param {string} query Search text
 * @returns {object[]} Matching entries, best first
 */
export function searchEntries(entries, query) {
  const tokens = tokenize(query);
  if (!tokens.length) return [];
  const scored = entries
    .filter((entry) => !entry.path?.endsWith('/ai-powered-search'))
    .map((entry) => scoreEntry(entry, tokens));
  const total = (item) => item.scores.reduce((a, b) => a + b, 0);
  let matches = scored.filter((item) => item.scores.every((s) => s > 0));
  if (!matches.length) matches = scored.filter((item) => total(item) > 0);
  return matches.sort((a, b) => total(b) - total(a)).map((item) => item.entry);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildForm(id) {
  const form = el('form', 'search-form');
  form.setAttribute('role', 'search');
  form.autocomplete = 'off';
  const field = el('div', 'search-field');
  const label = el('label', 'search-input-label', 'Search');
  label.htmlFor = `${id}-input`;
  const icon = el('i', 'search-icon');
  icon.setAttribute('aria-hidden', 'true');
  const input = el('input', 'search-input');
  Object.assign(input, {
    id: `${id}-input`, type: 'text', name: 'q', placeholder: PLACEHOLDER, autocomplete: 'off',
  });
  const clear = el('button', 'search-clear');
  clear.type = 'button';
  clear.hidden = true;
  clear.setAttribute('aria-label', 'Clear');
  const clearIcon = el('i', 'search-clear-icon');
  clearIcon.setAttribute('aria-hidden', 'true');
  clear.append(clearIcon);
  field.append(label, icon, input, clear);
  const toggleLabel = el('label', 'search-ai-toggle');
  const toggle = el('input', 'search-ai-toggle-input');
  toggle.type = 'checkbox';
  toggle.checked = true;
  toggleLabel.append(toggle, el('span', 'search-ai-toggle-text', 'Show AI-generated summary'));
  form.append(field, toggleLabel);
  return {
    form, input, clear, toggle,
  };
}

function buildSummary() {
  const summary = el('div', 'search-summary');
  summary.hidden = true;
  const card = el('div', 'search-summary-card');
  const header = el('div', 'search-summary-header');
  const icon = el('span', 'search-summary-icon');
  icon.setAttribute('aria-hidden', 'true');
  const heading = el('div', 'search-summary-heading');
  heading.append(
    el('p', 'search-summary-title', 'Generative answer'),
    el('p', 'search-summary-attribution', 'Powered by Content AI'),
  );
  header.append(icon, heading);
  const text = el('div', 'search-summary-text');
  const sources = el('ul', 'search-sources');
  const section = el('div', 'search-sources-section');
  section.append(el('p', 'search-sources-label', 'Sources'), sources);
  card.append(header, text, section, el('p', 'search-disclaimer', DISCLAIMER));
  summary.append(card);
  return { summary, text, sources };
}

function buildResults() {
  const section = el('div', 'search-results-section');
  section.hidden = true;
  const toolbar = el('div', 'search-results-toolbar');
  const group = el('div', 'search-layout-toggle');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Results layout');
  const buttons = {
    card: el('button', 'search-layout-btn', 'Cards'),
    list: el('button', 'search-layout-btn', 'List'),
  };
  Object.values(buttons).forEach((btn) => { btn.type = 'button'; });
  group.append(buttons.card, buttons.list);
  toolbar.append(group);
  const list = el('ul', 'search-results');
  list.setAttribute('aria-label', 'Search results');
  const more = el('button', 'search-load-more', 'Load more results');
  more.type = 'button';
  more.hidden = true;
  section.append(toolbar, list, more);
  return {
    section, list, more, buttons,
  };
}

function renderItem(entry, layout) {
  const item = el('li', 'search-item');
  const link = el('a', layout === 'list' ? 'search-row' : 'search-card');
  link.href = entry.path;
  const prefix = layout === 'list' ? 'search-row' : 'search-card';
  if (entry.image) {
    const img = el('img', `${prefix}-image`);
    Object.assign(img, { src: entry.image, alt: '', loading: 'lazy' });
    link.append(img);
  } else if (layout === 'card') {
    const placeholder = el('div', 'search-card-image search-card-image-placeholder');
    placeholder.setAttribute('aria-hidden', 'true');
    link.append(placeholder);
  }
  const body = el('div', `${prefix}-body`);
  body.append(el('h3', `${prefix}-title`, entry.title || entry.path));
  if (entry.description) body.append(el('p', `${prefix}-description`, entry.description));
  link.append(body);
  item.append(link);
  return item;
}

function renderSummary(ui, query, matches) {
  const top = matches.slice(0, SOURCE_COUNT);
  ui.summary.text.replaceChildren();
  const intro = el('p', '', `Top WKND matches for “${query}”:`);
  const list = el('ul');
  top.forEach((entry) => {
    const li = el('li');
    const link = el('a', '', entry.title || entry.path);
    link.href = entry.path;
    li.append(link);
    if (entry.description) li.append(` – ${entry.description}`);
    list.append(li);
  });
  ui.summary.text.append(intro, list);
  ui.summary.sources.replaceChildren(...top.map((entry) => {
    const li = el('li');
    const chip = el('a', 'search-source-chip', entry.title || entry.path);
    chip.href = entry.path;
    li.append(chip);
    return li;
  }));
}

function syncLayout(ui, state) {
  ui.block.classList.toggle('search-layout-list', state.layout === 'list');
  ui.block.classList.toggle('search-layout-card', state.layout === 'card');
  Object.entries(ui.results.buttons).forEach(([name, btn]) => {
    btn.setAttribute('aria-pressed', String(name === state.layout));
  });
}

function renderPage(ui, state, reset) {
  const { list } = ui.results;
  if (reset) {
    list.replaceChildren();
    state.shown = 0;
  }
  const next = state.matches.slice(state.shown, state.shown + PAGE_SIZE);
  next.forEach((entry) => list.append(renderItem(entry, state.layout)));
  state.shown += next.length;
  ui.results.more.hidden = state.shown >= state.matches.length;
}

function showNoResults(ui, query) {
  ui.summary.summary.hidden = true;
  ui.results.section.hidden = false;
  ui.results.list.replaceChildren(el('li', 'search-empty', `No results found for “${query}”.`));
  ui.results.more.hidden = true;
}

async function runSearch(ui, state, query) {
  ui.error.hidden = true;
  if (!query.trim()) {
    ui.summary.summary.hidden = true;
    ui.results.section.hidden = true;
    return;
  }
  try {
    const entries = await loadIndex(state.indexUrl);
    state.matches = searchEntries(entries, query);
    if (!state.matches.length) {
      showNoResults(ui, query);
      return;
    }
    ui.results.section.hidden = false;
    renderPage(ui, state, true);
    ui.summary.summary.hidden = !ui.toggle.checked;
    if (ui.toggle.checked) renderSummary(ui.summary, query, state.matches);
  } catch (e) {
    ui.error.textContent = `Search is unavailable right now. ${e.message}`;
    ui.error.hidden = false;
  }
}

function bindEvents(ui, state) {
  const submit = () => runSearch(ui, state, ui.input.value);
  ui.form.addEventListener('submit', (e) => {
    e.preventDefault();
    submit();
  });
  ui.input.addEventListener('input', () => { ui.clear.hidden = !ui.input.value; });
  ui.clear.addEventListener('click', () => {
    ui.input.value = '';
    ui.clear.hidden = true;
    submit();
    ui.input.focus();
  });
  ui.toggle.addEventListener('change', submit);
  ui.results.more.addEventListener('click', () => renderPage(ui, state, false));
  Object.entries(ui.results.buttons).forEach(([name, btn]) => {
    btn.addEventListener('click', () => {
      state.layout = name;
      syncLayout(ui, state);
      if (state.matches.length) renderPage(ui, state, true);
    });
  });
}

/**
 * Content AI style search over a JSON index (path, title, description, image, body).
 * @param {Element} block The search block; its text is the index URL
 */
export default function decorate(block) {
  const indexUrl = block.textContent.trim();
  const id = `search-${Math.random().toString(36).slice(2, 10)}`;
  const form = buildForm(id);
  const ui = {
    block,
    ...form,
    summary: buildSummary(),
    results: buildResults(),
    error: el('div', 'search-error'),
  };
  ui.error.hidden = true;
  const state = {
    indexUrl, layout: 'list', matches: [], shown: 0,
  };
  block.replaceChildren(form.form, ui.summary.summary, ui.error, ui.results.section);
  syncLayout(ui, state);
  bindEvents(ui, state);
  const query = new URLSearchParams(window.location.search).get('q');
  if (query) {
    ui.input.value = query;
    ui.clear.hidden = false;
    runSearch(ui, state, query);
  }
}
