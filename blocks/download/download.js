function buildTitle(cell) {
  const title = document.createElement('div');
  title.className = 'download-title';
  const heading = cell.querySelector('h3');
  if (heading) heading.className = 'download-title-heading';
  const description = [...cell.children].filter((el) => el !== heading);
  const wrap = document.createElement('div');
  wrap.className = 'download-description';
  wrap.append(...description);
  title.append(...(heading ? [heading] : []), wrap);
  return title;
}

function buildProperties(cell) {
  const list = document.createElement('ul');
  list.className = 'download-properties';
  cell.textContent.split('|').map((part) => part.trim()).filter(Boolean).forEach((text) => {
    const item = document.createElement('li');
    item.className = 'download-property';
    item.textContent = text;
    list.append(item);
  });
  return list;
}

function buildAction(cell, fallbackHref) {
  const source = cell?.querySelector('a');
  const href = source?.href || fallbackHref;
  if (!href) return null;
  const action = document.createElement('a');
  action.className = 'download-action';
  action.href = href;
  action.setAttribute('download', '');
  const text = document.createElement('span');
  text.className = 'download-action-text';
  text.textContent = source?.textContent.trim() || 'Download';
  action.append(text);
  return action;
}

/**
 * Renders a download card: title, description, file properties, and action button.
 * @param {Element} block The download block
 */
export default function decorate(block) {
  const [titleRow, propsRow, actionRow] = [...block.children].map((row) => row.firstElementChild);
  const fragment = document.createDocumentFragment();
  if (titleRow) fragment.append(buildTitle(titleRow));
  if (propsRow) fragment.append(buildProperties(propsRow));
  const action = buildAction(actionRow, titleRow?.querySelector('a')?.href);
  if (action) fragment.append(action);
  block.replaceChildren(fragment);
}
