import { createOptimizedPicture } from '../../scripts/aem.js';

function isSignedIn() {
  try {
    return Boolean(sessionStorage.getItem('wknd-user'));
  } catch {
    return false;
  }
}

export default function decorate(block) {
  const isSecure = block.classList.contains('secure');
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);

    [...li.children].forEach((div) => {
      const hasPicture = Boolean(div.querySelector('picture, img'));
      const hasHeadingOrMultiple = Boolean(div.querySelector('h1, h2, h3, h4, h5, h6')) || div.children.length > 1;
      if (hasPicture && !hasHeadingOrMultiple) {
        div.className = 'cards-card-image';
      } else {
        div.className = 'cards-card-body';
      }
    });

    const imageContainer = li.querySelector('.cards-card-image');
    const bodyContainer = li.querySelector('.cards-card-body');

    // Secure teasers place body above image; regular cards place image above body
    if (isSecure) {
      if (imageContainer && bodyContainer && li.firstElementChild !== bodyContainer) {
        li.prepend(bodyContainer);
      }
    } else if (imageContainer && bodyContainer && li.firstElementChild !== imageContainer) {
      li.prepend(imageContainer);
    }

    // Ensure card image links to primary card link when image wasn't explicitly linked
    if (imageContainer && !imageContainer.querySelector(':scope > a, :scope > p > a')) {
      const cardLink = bodyContainer?.querySelector('h1 a, h2 a, h3 a, h4 a, p a, :scope > a');
      const picture = imageContainer.querySelector('picture') || imageContainer.querySelector('img');
      if (cardLink && picture) {
        const imgLink = document.createElement('a');
        imgLink.href = cardLink.getAttribute('href') || '#';
        const titleText = bodyContainer?.querySelector('h1, h2, h3, h4, h5, h6')?.textContent.trim();
        if (titleText) imgLink.setAttribute('aria-label', titleText);
        picture.replaceWith(imgLink);
        imgLink.append(picture);
      }
    }

    // Tag description and CTA paragraphs inside card body
    if (bodyContainer) {
      const paragraphs = [...bodyContainer.querySelectorAll(':scope > p')];
      paragraphs.forEach((p) => {
        const directLink = p.querySelector(':scope > a, :scope > strong > a, :scope > em > a');
        if (directLink && p.textContent.trim() === directLink.textContent.trim()) {
          p.classList.add('cards-card-cta');
        } else {
          p.classList.add('cards-card-description');
        }
      });
    }

    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const picture = img.closest('picture');
    if (picture && img.src) {
      picture.replaceWith(
        createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]),
      );
    }
  });

  if (isSecure) {
    const syncAuthState = () => {
      block.classList.toggle('is-authenticated', isSignedIn());
    };
    syncAuthState();
    document.addEventListener('wknd:signin', syncAuthState);
    document.addEventListener('wknd:signout', syncAuthState);
  }

  block.replaceChildren(ul);
}
