import { createOptimizedPicture, toClassName } from '../../scripts/aem.js';

let tabsInstanceCounter = 0;

function optimizePanelImages(panel) {
  panel.querySelectorAll('picture > img').forEach((img) => {
    const pic = img.closest('picture');
    if (pic && img.src) {
      pic.replaceWith(
        createOptimizedPicture(img.src, img.alt || '', false, [
          { media: '(min-width: 600px)', width: '1200' },
          { width: '750' },
        ]),
      );
    }
  });
}

function activateTab(tabs, panels, nextIndex, shouldFocus = false) {
  tabs.forEach((tab, idx) => {
    const isActive = idx === nextIndex;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    tab.tabIndex = isActive ? 0 : -1;
    if (isActive && shouldFocus) {
      tab.focus();
    }
  });

  panels.forEach((panel, idx) => {
    panel.hidden = idx !== nextIndex;
  });
}

/**
 * Decorates the WKND adventure-tabs block with accessible ARIA tabs.
 * @param {Element} block The adventure-tabs block element
 */
export default function decorate(block) {
  tabsInstanceCounter += 1;
  const instanceId = tabsInstanceCounter;

  const tablist = document.createElement('div');
  tablist.className = 'adventure-tabs-tablist';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Adventure trip details');

  const panelsContainer = document.createElement('div');
  panelsContainer.className = 'adventure-tabs-panels';

  const tabs = [];
  const panels = [];

  [...block.children].forEach((row, index) => {
    const cells = [...row.children];
    if (!cells.length) return;

    const labelCell = cells[0];
    const contentCell = cells[1] || cells[0];
    const labelLink = labelCell.querySelector(':scope > a, :scope > p > a');
    const title = (labelLink ? labelLink.textContent : labelCell.textContent).trim()
      || `Tab ${index + 1}`;
    const slug = toClassName(title) || `tab-${index + 1}`;
    const tabId = `adventure-tab-${instanceId}-${slug}-${index}`;
    const panelId = `adventure-tabpanel-${instanceId}-${slug}-${index}`;

    const button = document.createElement('button');
    button.type = 'button';
    button.id = tabId;
    button.className = 'adventure-tabs-tab';
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panelId);
    button.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
    button.tabIndex = index === 0 ? 0 : -1;
    button.textContent = title;
    if (index === 0) button.classList.add('is-active');

    const panel = document.createElement('div');
    panel.id = panelId;
    panel.className = 'adventure-tabs-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.tabIndex = 0;
    panel.hidden = index !== 0;

    if (cells.length > 1) {
      while (contentCell.firstChild) {
        panel.append(contentCell.firstChild);
      }
    }
    optimizePanelImages(panel);

    button.addEventListener('click', () => {
      activateTab(tabs, panels, index, false);
    });

    tabs.push(button);
    panels.push(panel);
    tablist.append(button);
    panelsContainer.append(panel);
  });

  tablist.addEventListener('keydown', (e) => {
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    let targetIndex = -1;
    if (e.key === 'ArrowRight') {
      targetIndex = (currentIndex + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = tabs.length - 1;
    }

    if (targetIndex !== -1) {
      e.preventDefault();
      activateTab(tabs, panels, targetIndex, true);
    }
  });

  block.replaceChildren(tablist, panelsContainer);
}
