const PROPERTY_LABELS = ['Filename', 'Size', 'Format'];

/**
 * Builds the share section heading element.
 * @param {Element[]} cells Row cells for a share entry
 * @returns {HTMLHeadingElement}
 */
function buildShareHeading(cells) {
  const h5 = document.createElement('h5');
  h5.className = 'article-sidebar-share';
  h5.textContent = cells[2]?.textContent.trim()
    || cells[1]?.textContent.trim()
    || 'SHARE THIS STORY';
  return h5;
}

/**
 * Builds the hidden vertical spacer element.
 * @returns {HTMLDivElement}
 */
function buildSeparator() {
  const sep = document.createElement('div');
  sep.className = 'article-sidebar-separator';
  sep.setAttribute('aria-hidden', 'true');
  return sep;
}

/**
 * Builds the metadata definition list for a PDF download block.
 * @param {string} rawMeta Pipe-delimited metadata text
 * @returns {HTMLDListElement | null}
 */
function buildDownloadProperties(rawMeta) {
  const items = rawMeta
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);
  if (!items.length) return null;

  const dl = document.createElement('dl');
  dl.className = 'article-download-properties';

  items.forEach((value, index) => {
    const item = document.createElement('div');
    item.className = 'article-download-property';

    const dt = document.createElement('dt');
    dt.textContent = PROPERTY_LABELS[index] || 'Property';

    const dd = document.createElement('dd');
    dd.textContent = value;

    item.append(dt, dd);
    dl.append(item);
  });

  return dl;
}

/**
 * Builds the PDF download block from row cells.
 * @param {Element[]} cells Row cells for a download entry
 * @returns {HTMLDivElement | null}
 */
function buildDownload(cells) {
  const infoCell = cells[1];
  const actionCell = cells[2];
  const paragraphs = [...(infoCell?.querySelectorAll('p') || [])];
  const titleAnchor = paragraphs[0]?.querySelector('a[href]') || infoCell?.querySelector('a[href]');
  const actionAnchor = actionCell?.querySelector('a[href]') || titleAnchor;
  const href = titleAnchor?.getAttribute('href') || actionAnchor?.getAttribute('href') || '';
  const titleText = (titleAnchor || paragraphs[0])?.textContent.trim() || '';

  if (!href && !titleText) return null;

  const wrap = document.createElement('div');
  wrap.className = 'article-download';

  if (titleText) {
    const h3 = document.createElement('h3');
    h3.className = 'article-download-title';
    if (href) {
      const titleLink = document.createElement('a');
      titleLink.className = 'article-download-title-link';
      titleLink.href = href;
      titleLink.textContent = titleText;
      h3.append(titleLink);
    } else {
      h3.textContent = titleText;
    }
    wrap.append(h3);
  }

  const descriptionText = paragraphs[1]?.textContent.trim() || '';
  if (descriptionText) {
    const desc = document.createElement('p');
    desc.className = 'article-download-description';
    desc.textContent = descriptionText;
    wrap.append(desc);
  }

  const properties = buildDownloadProperties(paragraphs[2]?.textContent.trim() || '');
  if (properties) wrap.append(properties);

  if (href) {
    const actionText = (actionAnchor || actionCell)?.textContent.trim() || titleText || 'Download PDF';
    const action = document.createElement('a');
    action.className = 'article-download-action';
    action.href = href;
    action.textContent = actionText;
    wrap.append(action);
  }

  return wrap;
}

/**
 * Builds a single related article list item.
 * @param {Element[]} cells Row cells for an upnext entry
 * @returns {HTMLLIElement | null}
 */
function buildUpNextItem(cells) {
  const linkSource = cells[1]?.querySelector('a[href]');
  const titleText = (linkSource || cells[1])?.textContent.trim() || '';
  if (!titleText) return null;

  const li = document.createElement('li');
  li.className = 'article-upnext-item';

  const a = document.createElement('a');
  a.className = 'article-upnext-link';
  a.href = linkSource?.getAttribute('href') || '#';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'article-upnext-title';
  titleSpan.textContent = titleText;
  a.append(titleSpan);

  const dateText = cells[2]?.textContent.trim() || '';
  if (dateText) {
    const dateSpan = document.createElement('span');
    dateSpan.className = 'article-upnext-date';
    dateSpan.textContent = dateText;
    a.append(dateSpan);
  }

  li.append(a);
  return li;
}

/**
 * Decorates the magazine article right sidebar block.
 * @param {Element} block The article-sidebar block element
 */
export default function decorate(block) {
  const fragment = document.createDocumentFragment();
  let upNextList = null;

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const type = cells[0]?.textContent.trim().toLowerCase() || '';

    if (type === 'share') {
      fragment.append(buildShareHeading(cells));
    } else if (type === 'separator') {
      fragment.append(buildSeparator());
    } else if (type === 'download') {
      const downloadEl = buildDownload(cells);
      if (downloadEl) fragment.append(downloadEl);
    } else if (type === 'upnext') {
      if (!upNextList) {
        upNextList = document.createElement('ul');
        upNextList.className = 'article-upnext-list';
        fragment.append(upNextList);
      }
      const item = buildUpNextItem(cells);
      if (item) upNextList.append(item);
    }
  });

  block.replaceChildren(fragment);
}
