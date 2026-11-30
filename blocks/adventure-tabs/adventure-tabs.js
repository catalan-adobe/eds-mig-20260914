import { createOptimizedPicture } from '../../scripts/aem.js';

let adventureTabsCount = 0;

function buildCard(imageCell, textCell) {
  const li = document.createElement('li');
  li.className = 'adventure-tabs-item';

  const link = imageCell?.querySelector('a');
  const img = imageCell?.querySelector('img');
  if (img) {
    const picture = createOptimizedPicture(img.src, img.alt, false, [{ width: '520' }]);
    picture.className = 'adventure-tabs-image';
    if (link) {
      const anchor = document.createElement('a');
      anchor.href = link.href;
      anchor.tabIndex = -1;
      anchor.setAttribute('aria-hidden', 'true');
      anchor.append(picture);
      li.append(anchor);
    } else {
      li.append(picture);
    }
  }

  const titleLink = textCell?.querySelector('a');
  const title = document.createElement('div');
  title.className = 'adventure-tabs-title';
  if (titleLink) {
    title.append(titleLink);
  } else if (textCell?.querySelector('strong')) {
    title.textContent = textCell.querySelector('strong').textContent;
  }
  li.append(title);

  const descriptionText = [...(textCell?.querySelectorAll('p') || [])]
    .filter((p) => !p.querySelector('strong'))
    .map((p) => p.textContent.trim())
    .join(' ');
  if (descriptionText) {
    const description = document.createElement('div');
    description.className = 'adventure-tabs-description';
    description.textContent = descriptionText;
    li.append(description);
  }
  return li;
}

function activateTab(tabs, panels, index, focus = false) {
  tabs.forEach((tab, i) => {
    const active = i === index;
    tab.setAttribute('aria-selected', active);
    tab.tabIndex = active ? 0 : -1;
    tab.classList.toggle('active', active);
    panels[i].hidden = !active;
    panels[i].classList.toggle('active', active);
  });
  if (focus) tabs[index].focus();
}

function onTabKeydown(e, tabs, panels, index) {
  const last = tabs.length - 1;
  const targets = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last,
  };
  if (e.key in targets) {
    e.preventDefault();
    activateTab(tabs, panels, targets[e.key], true);
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    activateTab(tabs, panels, index);
  }
}

function wireTabs(tabs, panels) {
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activateTab(tabs, panels, i));
    tab.addEventListener('keydown', (e) => onTabKeydown(e, tabs, panels, i));
  });
  activateTab(tabs, panels, 0);
}

function groupRows(block) {
  const groups = new Map();
  [...block.children].forEach((row) => {
    const [nameCell, imageCell, textCell] = row.children;
    const name = nameCell?.textContent.trim();
    if (!name) return;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(buildCard(imageCell, textCell));
  });
  return groups;
}

export default function decorate(block) {
  adventureTabsCount += 1;
  const id = `adventure-tabs-${adventureTabsCount}`;
  const groups = groupRows(block);

  const tablist = document.createElement('ol');
  tablist.className = 'adventure-tabs-list';
  tablist.setAttribute('role', 'tablist');

  const tabs = [];
  const panels = [];
  [...groups.entries()].forEach(([name, items], i) => {
    const tab = document.createElement('li');
    tab.className = 'adventure-tabs-tab';
    tab.id = `${id}-tab-${i}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `${id}-panel-${i}`);
    tab.textContent = name;

    const panel = document.createElement('div');
    panel.className = 'adventure-tabs-panel';
    panel.id = `${id}-panel-${i}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    const ul = document.createElement('ul');
    ul.className = 'adventure-tabs-items';
    ul.append(...items);
    panel.append(ul);

    tabs.push(tab);
    panels.push(panel);
    tablist.append(tab);
  });

  block.replaceChildren(tablist, ...panels);
  wireTabs(tabs, panels);
}
