function extractMedia(cell) {
  if (!cell) return { mediaNode: null, mediaHref: '' };
  const picture = cell.querySelector('picture');
  const img = cell.querySelector('img');
  const mediaNode = picture || img || null;
  let mediaHref = '';
  if (mediaNode) {
    const link = mediaNode.closest('a[href]');
    if (link) mediaHref = link.getAttribute('href') || '';
  }
  return { mediaNode, mediaHref };
}

function findActionData(contentCell, isSecureGrid) {
  const result = { link: null, textOnly: '', sourceParagraph: null };
  if (!contentCell) return result;

  const strongLink = contentCell.querySelector('strong a[href], b a[href]');
  if (strongLink) {
    result.link = strongLink;
    result.sourceParagraph = strongLink.closest('p');
    return result;
  }

  const paragraphs = [...contentCell.querySelectorAll('p')];
  const lastP = paragraphs[paragraphs.length - 1];
  if (!lastP) return result;

  const onlyLink = lastP.querySelector('a[href]');
  if (onlyLink && lastP.textContent.trim() === onlyLink.textContent.trim()) {
    result.link = onlyLink;
    result.sourceParagraph = lastP;
    return result;
  }

  if (isSecureGrid) {
    const strong = lastP.querySelector('strong, b');
    if (strong && lastP.textContent.trim() === strong.textContent.trim()) {
      result.textOnly = strong.textContent.trim();
      result.sourceParagraph = lastP;
    }
  }

  return result;
}

function buildTeaserItem(row, options) {
  const { isSecureGrid, eager } = options;
  const cells = [...row.children];
  let imageCell = null;
  let contentCell = null;

  if (cells.length >= 2) {
    [imageCell, contentCell] = cells;
  } else if (cells.length === 1) {
    const hasHeadingOrText = cells[0].querySelector('h1, h2, h3, h4, h5, h6, p');
    if (hasHeadingOrText && !cells[0].querySelector('picture, img')) {
      [contentCell] = cells;
    } else {
      [imageCell] = cells;
    }
  }

  const item = document.createElement('div');
  item.className = 'teaser-item';

  const content = document.createElement('div');
  content.className = 'teaser-content';

  if (contentCell) {
    const heading = contentCell.querySelector('h1, h2, h3, h4, h5, h6');
    const action = findActionData(contentCell, isSecureGrid);

    if (heading) {
      let cursor = contentCell.firstElementChild;
      while (cursor && cursor !== heading) {
        const next = cursor.nextElementSibling;
        if (cursor.tagName === 'P' && cursor !== action.sourceParagraph && cursor.textContent.trim()) {
          cursor.classList.add('teaser-pretitle');
          content.append(cursor);
        }
        cursor = next;
      }

      heading.classList.add('teaser-title');
      const headingLink = heading.querySelector('a[href]');
      if (headingLink) {
        headingLink.classList.add('teaser-title-link');
      }
      content.append(heading);
    }

    const descParagraphs = [...contentCell.querySelectorAll('p')].filter((p) => {
      if (p.classList.contains('teaser-pretitle')) return false;
      if (p === action.sourceParagraph) return false;
      if (!p.textContent.trim() && !p.children.length) return false;
      return true;
    });

    if (descParagraphs.length > 0) {
      const desc = document.createElement('div');
      desc.className = 'teaser-description';
      descParagraphs.forEach((p) => desc.append(p));
      content.append(desc);
    }

    if (action.link || action.textOnly) {
      const actionWrap = document.createElement('div');
      actionWrap.className = 'teaser-action-container';
      if (action.link) {
        action.link.className = 'teaser-action-link';
        actionWrap.append(action.link);
      } else {
        actionWrap.textContent = action.textOnly;
      }
      content.append(actionWrap);
    }
  }

  const imageWrap = document.createElement('div');
  imageWrap.className = 'teaser-image';
  const { mediaNode, mediaHref } = extractMedia(imageCell);
  if (mediaNode) {
    const img = mediaNode.tagName === 'IMG' ? mediaNode : mediaNode.querySelector('img');
    if (img && eager) {
      img.loading = 'eager';
      img.setAttribute('fetchpriority', 'high');
    }
    if (mediaHref) {
      const link = document.createElement('a');
      link.href = mediaHref;
      link.className = 'teaser-image-link';
      link.append(mediaNode);
      imageWrap.append(link);
    } else {
      imageWrap.append(mediaNode);
    }
  }

  item.append(content, imageWrap);
  return item;
}

export default function decorate(block) {
  const isSecureGrid = block.classList.contains('secure-grid');
  const isHero = block.classList.contains('hero');
  const firstSection = document.querySelector('main > .section');
  const isTopHero = Boolean(isHero && firstSection && firstSection.contains(block));
  const rows = [...block.children];

  if (isSecureGrid) {
    const grid = document.createElement('div');
    grid.className = 'teaser-secure-items';
    rows.forEach((row) => {
      const card = document.createElement('div');
      card.className = 'teaser-secure-card';
      const item = buildTeaserItem(row, { isSecureGrid: true, eager: false });
      card.append(item);
      grid.append(card);
    });
    block.replaceChildren(grid);
    return;
  }

  const firstRow = rows[0];
  if (!firstRow) {
    block.textContent = '';
    return;
  }

  const item = buildTeaserItem(firstRow, { isSecureGrid: false, eager: isTopHero });
  block.replaceChildren(item);
}
