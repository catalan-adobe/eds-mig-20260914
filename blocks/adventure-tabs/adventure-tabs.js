import { createOptimizedPicture, toClassName } from '../../scripts/aem.js';

let tabsInstanceCount = 0;

function createAdventureCardItem(imageCol, bodyCol) {
  const li = document.createElement('li');
  li.className = 'adventure-tabs-card';

  const article = document.createElement('article');
  article.className = 'adventure-tabs-card-content';

  const existingLink = imageCol?.querySelector('a[href]')
    || bodyCol?.querySelector('a[href]');
  const href = existingLink ? existingLink.getAttribute('href') : '';

  let picture = imageCol?.querySelector('picture');
  if (!picture) {
    const img = imageCol?.querySelector('img');
    if (img) {
      picture = createOptimizedPicture(img.src, img.alt || '', false, [{ width: '750' }]);
    }
  }

  if (picture) {
    const imageDiv = document.createElement('div');
    imageDiv.className = 'adventure-tabs-card-image';
    imageDiv.append(picture);

    if (href) {
      const imageLink = document.createElement('a');
      imageLink.className = 'adventure-tabs-card-image-link';
      imageLink.href = href;
      imageLink.append(imageDiv);
      article.append(imageLink);
    } else {
      article.append(imageDiv);
    }
  }

  if (bodyCol) {
    const paragraphs = [...bodyCol.querySelectorAll('p')];
    const titleAnchor = bodyCol.querySelector('a[href]');
    const titleSource = titleAnchor || bodyCol.querySelector('strong') || paragraphs[0];
    const titleText = titleSource ? titleSource.textContent.trim() : '';

    if (titleText) {
      const titleSpan = document.createElement('span');
      titleSpan.className = 'adventure-tabs-card-title';
      titleSpan.textContent = titleText;

      const titleHref = titleAnchor ? titleAnchor.getAttribute('href') : href;
      if (titleHref) {
        const titleLink = document.createElement('a');
        titleLink.className = 'adventure-tabs-card-title-link';
        titleLink.href = titleHref;
        titleLink.append(titleSpan);
        article.append(titleLink);
      } else {
        article.append(titleSpan);
      }
    }

    const descParagraph = paragraphs.find((p) => {
      if (titleAnchor && p.contains(titleAnchor)) return false;
      if (!titleAnchor && p === paragraphs[0] && titleSource) return false;
      return Boolean(p.textContent.trim());
    });

    if (descParagraph) {
      const descSpan = document.createElement('span');
      descSpan.className = 'adventure-tabs-card-description';
      descSpan.textContent = descParagraph.textContent.trim();
      article.append(descSpan);
    }
  }

  li.append(article);
  return li;
}

export default function decorate(block) {
  tabsInstanceCount += 1;
  const instancePrefix = tabsInstanceCount === 1
    ? 'adventure-tabs'
    : `adventure-tabs-${tabsInstanceCount}`;

  const groups = new Map();
  [...block.children].forEach((row) => {
    const [catCol, imageCol, bodyCol] = [...row.children];
    const label = catCol ? catCol.textContent.trim() : '';
    if (!label) return;
    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label).push({ imageCol, bodyCol });
  });

  if (groups.size === 0) {
    block.textContent = '';
    return;
  }

  const tablist = document.createElement('ol');
  tablist.className = 'adventure-tabs-list';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-multiselectable', 'false');

  const tabs = [];
  const panels = [];
  const slugs = [];

  let index = 0;
  groups.forEach((items, label) => {
    const slug = toClassName(label) || `tab-${index + 1}`;
    const tabId = `${instancePrefix}-${slug}-tab`;
    const panelId = `${instancePrefix}-${slug}-tabpanel`;

    const tab = document.createElement('li');
    tab.id = tabId;
    tab.className = 'adventure-tabs-tab';
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panelId);
    tab.textContent = label;

    const panel = document.createElement('div');
    panel.id = panelId;
    panel.className = 'adventure-tabs-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.setAttribute('tabindex', '0');

    const grid = document.createElement('ul');
    grid.className = 'adventure-tabs-grid';
    items.forEach(({ imageCol, bodyCol }) => {
      grid.append(createAdventureCardItem(imageCol, bodyCol));
    });
    panel.append(grid);

    tabs.push(tab);
    panels.push(panel);
    slugs.push(slug);
    tablist.append(tab);
    index += 1;
  });

  const activateTab = (activeIndex, { focus = false, updateHash = false } = {}) => {
    tabs.forEach((tab, idx) => {
      const isActive = idx === activeIndex;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      tab.setAttribute('tabindex', isActive ? '0' : '-1');
      if (isActive && focus) {
        tab.focus({ preventScroll: true });
      }
    });

    panels.forEach((panel, idx) => {
      const isActive = idx === activeIndex;
      panel.classList.toggle('is-active', isActive);
      if (isActive) {
        panel.removeAttribute('aria-hidden');
      } else {
        panel.setAttribute('aria-hidden', 'true');
      }
    });

    if (updateHash && tabs[activeIndex]) {
      window.history.replaceState(null, '', `#${tabs[activeIndex].id}`);
    }
  };

  const resolveHashIndex = (hash) => {
    const raw = (hash || '').replace(/^#/, '').trim();
    if (!raw) return -1;
    const lower = raw.toLowerCase();
    return tabs.findIndex((tab, idx) => {
      const panel = panels[idx];
      if (
        tab.id.toLowerCase() === lower
        || panel.id.toLowerCase() === lower
        || slugs[idx] === lower
      ) {
        return true;
      }
      const target = document.getElementById(raw);
      return Boolean(target && panel.contains(target));
    });
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      activateTab(idx, { focus: true, updateHash: true });
    });

    tab.addEventListener('keydown', (event) => {
      let nextIdx = -1;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        nextIdx = Math.max(0, idx - 1);
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        nextIdx = Math.min(tabs.length - 1, idx + 1);
      } else if (event.key === 'Home') {
        nextIdx = 0;
      } else if (event.key === 'End') {
        nextIdx = tabs.length - 1;
      }

      if (nextIdx !== -1) {
        event.preventDefault();
        if (nextIdx !== idx) {
          activateTab(nextIdx, { focus: true, updateHash: true });
        }
      }
    });
  });

  const initialHashIndex = resolveHashIndex(window.location.hash);
  activateTab(initialHashIndex >= 0 ? initialHashIndex : 0);

  window.addEventListener('hashchange', () => {
    const hashIndex = resolveHashIndex(window.location.hash);
    if (hashIndex >= 0) {
      activateTab(hashIndex);
    }
  });

  block.replaceChildren(tablist, ...panels);
}
