let tabsCount = 0;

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

export default function decorate(block) {
  tabsCount += 1;
  const id = `tabs-${tabsCount}`;
  const tablist = document.createElement('ol');
  tablist.className = 'tabs-list';
  tablist.setAttribute('role', 'tablist');

  const tabs = [];
  const panels = [];
  [...block.children].forEach((row, i) => {
    const [labelCell, contentCell] = row.children;
    const label = labelCell?.textContent.trim() || `Tab ${i + 1}`;

    const tab = document.createElement('li');
    tab.className = 'tabs-tab';
    tab.id = `${id}-tab-${i}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `${id}-panel-${i}`);
    tab.textContent = label;

    const panel = document.createElement('div');
    panel.className = 'tabs-panel';
    panel.id = `${id}-panel-${i}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    if (contentCell) panel.append(...contentCell.childNodes);

    tabs.push(tab);
    panels.push(panel);
    tablist.append(tab);
  });

  block.replaceChildren(tablist, ...panels);
  wireTabs(tabs, panels);
}
