import { createOptimizedPicture } from '../../scripts/aem.js';

function buildImageListItem(imageCell, textCell) {
  const li = document.createElement('li');
  li.className = 'image-list-item';

  const link = imageCell?.querySelector('a');
  const img = imageCell?.querySelector('img');
  if (img) {
    const picture = createOptimizedPicture(img.src, img.alt, false, [{ width: '520' }]);
    picture.className = 'image-list-image';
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
  title.className = 'image-list-title';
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
    description.className = 'image-list-description';
    description.textContent = descriptionText;
    li.append(description);
  }
  return li;
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'image-list-items';
  [...block.children].forEach((row) => {
    const [imageCell, textCell] = row.children;
    ul.append(buildImageListItem(imageCell, textCell));
  });
  block.replaceChildren(ul);
}
