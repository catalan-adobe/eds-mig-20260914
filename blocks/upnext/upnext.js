function buildItem(row) {
  const [linkCell, dateCell] = [...row.children];
  const source = linkCell?.querySelector('a');
  if (!source) return null;
  const link = document.createElement('a');
  link.href = source.getAttribute('href');
  const title = document.createElement('span');
  title.className = 'upnext-title';
  title.textContent = source.textContent.trim();
  link.append(title);
  const date = dateCell?.textContent.trim();
  if (date) {
    const time = document.createElement('span');
    time.className = 'upnext-date';
    time.textContent = date;
    link.append(time);
  }
  const item = document.createElement('li');
  item.className = 'upnext-item';
  item.append(link);
  return item;
}

/**
 * Renders [link, date] rows as a list of article links.
 * @param {Element} block The upnext block
 */
export default function decorate(block) {
  const list = document.createElement('ul');
  list.className = 'upnext-list';
  list.append(...[...block.children].map(buildItem).filter(Boolean));
  block.replaceChildren(list);
}
