const PROPERTY_LABELS = ['Filename', 'Size', 'Format'];

function cleanButtonLabel(text) {
  return text.replace(/:[a-z0-9-]+:/gi, '').trim() || 'Download PDF';
}

function inferFilenameFromUrl(href) {
  if (!href) return '';
  try {
    const { pathname } = new URL(href, window.location.origin);
    const base = pathname.split('/').filter(Boolean).pop() || '';
    return decodeURIComponent(base.replace(/^[0-9a-f]{8}-/i, ''));
  } catch {
    return '';
  }
}

/**
 * Decorates the WKND PDF/asset download card block.
 * @param {Element} block The download block element
 */
export default function decorate(block) {
  const heading = block.querySelector('h1, h2, h3, h4, h5, h6');
  const headingLink = heading ? heading.querySelector('a[href]') : null;
  const allLinks = [...block.querySelectorAll('a[href]')];
  const ctaLink = [...allLinks].reverse().find((a) => a !== headingLink)
    || headingLink
    || block.querySelector(':scope > a, :scope > p > a');

  const downloadHref = ctaLink?.getAttribute('href')
    || headingLink?.getAttribute('href')
    || '#';
  const titleText = (heading ? heading.textContent : 'Download PDF').trim();
  const ctaLabel = ctaLink ? cleanButtonLabel(ctaLink.textContent) : 'Download PDF';

  const paragraphs = [...block.querySelectorAll('p')].filter((p) => {
    if (ctaLink && p.contains(ctaLink) && p.textContent.trim() === ctaLink.textContent.trim()) {
      return false;
    }
    return Boolean(p.textContent.trim());
  });

  let descriptionText = '';
  let properties = [];

  paragraphs.forEach((p) => {
    const text = p.textContent.trim();
    if (!properties.length && text.includes('|')) {
      properties = text.split('|').map((part) => part.trim()).filter(Boolean);
    } else if (!descriptionText) {
      descriptionText = text;
    }
  });

  if (!properties.length) {
    const inferred = inferFilenameFromUrl(downloadHref);
    if (inferred) properties = [inferred];
  }

  const card = document.createElement('div');
  card.className = 'download-card';

  const titleEl = document.createElement('h3');
  titleEl.className = 'download-title';
  const titleAnchor = document.createElement('a');
  titleAnchor.className = 'download-title-link';
  titleAnchor.href = downloadHref;
  titleAnchor.textContent = titleText;
  titleAnchor.setAttribute('download', '');
  titleEl.append(titleAnchor);
  card.append(titleEl);

  if (descriptionText) {
    const descEl = document.createElement('p');
    descEl.className = 'download-description';
    descEl.textContent = descriptionText;
    card.append(descEl);
  }

  if (properties.length) {
    const dl = document.createElement('dl');
    dl.className = 'download-properties';

    properties.forEach((propValue, idx) => {
      const item = document.createElement('div');
      item.className = 'download-property';

      const dt = document.createElement('dt');
      dt.className = 'download-property-label';
      dt.textContent = PROPERTY_LABELS[idx] || 'Detail';

      const dd = document.createElement('dd');
      dd.className = 'download-property-value';
      dd.textContent = propValue;

      item.append(dt, dd);
      dl.append(item);
    });

    card.append(dl);
  }

  const actionLink = document.createElement('a');
  actionLink.className = 'download-action';
  actionLink.href = downloadHref;
  actionLink.setAttribute('download', '');

  const iconEl = document.createElement('span');
  iconEl.className = 'download-action-icon wkndicon-download';
  iconEl.setAttribute('aria-hidden', 'true');

  const textEl = document.createElement('span');
  textEl.className = 'download-action-text';
  textEl.textContent = ctaLabel;

  actionLink.append(iconEl, textEl);
  card.append(actionLink);

  block.replaceChildren(card);
}
