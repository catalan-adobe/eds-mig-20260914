import { createOptimizedPicture } from '../../scripts/aem.js';

function createCardItem(imageCol, bodyCol) {
  const li = document.createElement('li');
  li.className = 'cards-item';

  const article = document.createElement('article');
  article.className = 'cards-item-content';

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
    imageDiv.className = 'cards-item-image';
    imageDiv.append(picture);

    if (href) {
      const imageLink = document.createElement('a');
      imageLink.className = 'cards-item-image-link';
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
      titleSpan.className = 'cards-item-title';
      titleSpan.textContent = titleText;

      const titleHref = titleAnchor ? titleAnchor.getAttribute('href') : href;
      if (titleHref) {
        const titleLink = document.createElement('a');
        titleLink.className = 'cards-item-title-link';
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
      descSpan.className = 'cards-item-description';
      descSpan.textContent = descParagraph.textContent.trim();
      article.append(descSpan);
    }
  }

  li.append(article);
  return li;
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-image-list';

  [...block.children].forEach((row) => {
    const [imageCol, bodyCol] = [...row.children];
    if (!imageCol && !bodyCol) return;
    ul.append(createCardItem(imageCol, bodyCol));
  });

  block.replaceChildren(ul);
}
