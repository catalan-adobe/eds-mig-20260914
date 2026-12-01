import { toClassName } from '../../scripts/aem.js';
import {
  decorateImageCaptions,
  decorateUnderlinedHeadings,
} from '../../scripts/scripts.js';

let tabsInstanceCount = 0;

/**
 * Finds the tab index that matches a URL hash. If no tab matches, returns -1.
 * @param {string} hash Current window.location.hash
 * @param {HTMLElement[]} tabs Tab list item elements
 * @param {HTMLElement[]} panels Tab panel elements
 * @returns {number} Matching tab index or -1
 */
function findTabIndexForHash(hash, tabs, panels) {
  if (!hash || hash.length <= 1) return -1;
  const targetId = decodeURIComponent(hash.slice(1));
  if (!targetId) return -1;

  const directIdx = tabs.findIndex((tab, idx) => (
    tab.id === targetId
    || panels[idx].id === targetId
    || tab.dataset.tabSlug === targetId
  ));
  if (directIdx !== -1) return directIdx;

  const targetEl = document.getElementById(targetId);
  if (!targetEl) return -1;

  return panels.findIndex((panel) => panel.contains(targetEl));
}

function createTabPair(baseId, label, contentCell, slug) {
  const tabId = `${baseId}-${slug}-tab`;
  const panelId = `${baseId}-${slug}-tabpanel`;

  const tab = document.createElement('li');
  tab.id = tabId;
  tab.className = 'tabs-tab';
  tab.dataset.tabSlug = slug;
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panelId);
  tab.setAttribute('aria-selected', 'false');
  tab.setAttribute('tabindex', '-1');
  tab.textContent = label;

  const panel = document.createElement('div');
  panel.id = panelId;
  panel.className = 'tabs-panel';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tabId);
  panel.setAttribute('aria-hidden', 'true');
  panel.setAttribute('tabindex', '0');
  panel.append(...contentCell.childNodes);

  decorateUnderlinedHeadings(panel);
  decorateImageCaptions(panel);

  return { tab, panel };
}

function getTargetIndexForKey(key, activeIndex, currentIdx, total) {
  if (key === 'ArrowLeft' || key === 'ArrowUp') return Math.max(0, activeIndex - 1);
  if (key === 'ArrowRight' || key === 'ArrowDown') return Math.min(total - 1, activeIndex + 1);
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  if (key === 'Enter' || key === ' ') return currentIdx;
  return -1;
}

/**
 * Decorates the tabs block with accessible tablist, panels, keyboard controls, and hash sync.
 * @param {Element} block The tabs block element
 */
export default function decorate(block) {
  tabsInstanceCount += 1;
  const baseId = `tabs-${tabsInstanceCount}`;

  const tablist = document.createElement('ol');
  tablist.className = 'tabs-list';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-multiselectable', 'false');

  const tabs = [];
  const panels = [];
  const usedSlugs = new Map();

  [...block.children].forEach((row, index) => {
    const cells = [...row.children];
    if (cells.length < 2) return;

    const label = cells[0].textContent.trim();
    if (!label) return;

    const rawSlug = toClassName(label) || `item-${index + 1}`;
    const count = usedSlugs.get(rawSlug) || 0;
    usedSlugs.set(rawSlug, count + 1);
    const slug = count > 0 ? `${rawSlug}-${count + 1}` : rawSlug;

    const { tab, panel } = createTabPair(baseId, label, cells[1], slug);
    tablist.append(tab);
    tabs.push(tab);
    panels.push(panel);
  });

  if (!tabs.length) {
    block.textContent = '';
    return;
  }

  let activeIndex = 0;

  const activateTab = (nextIndex, { focus = false, updateHash = false } = {}) => {
    if (nextIndex < 0 || nextIndex >= tabs.length) return;
    activeIndex = nextIndex;

    tabs.forEach((tab, idx) => {
      const isActive = idx === activeIndex;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      tab.setAttribute('tabindex', isActive ? '0' : '-1');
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

    const activeTab = tabs[activeIndex];
    if (updateHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', `#${activeTab.id}`);
    }
    if (focus) {
      activeTab.focus({ preventScroll: true });
    }
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      activateTab(idx, { focus: true, updateHash: true });
    });

    tab.addEventListener('keydown', (event) => {
      const targetIdx = getTargetIndexForKey(event.key, activeIndex, idx, tabs.length);
      if (targetIdx !== -1) {
        event.preventDefault();
        activateTab(targetIdx, { focus: true, updateHash: true });
      }
    });
  });

  block.replaceChildren(tablist, ...panels);

  const initialHashIndex = findTabIndexForHash(window.location.hash, tabs, panels);
  activateTab(initialHashIndex !== -1 ? initialHashIndex : 0);

  window.addEventListener('hashchange', () => {
    const hashIndex = findTabIndexForHash(window.location.hash, tabs, panels);
    if (hashIndex !== -1 && hashIndex !== activeIndex) {
      activateTab(hashIndex);
    }
  });
}
