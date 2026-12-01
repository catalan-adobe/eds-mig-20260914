/**
 * Decorates formatted links inside the featured teaser panel into WKND CTA buttons.
 * @param {HTMLElement} root Content panel element
 */
function decorateTeaserButtons(root) {
  root.querySelectorAll('a[href]').forEach((a) => {
    const p = a.closest('p');
    const strong = a.closest('strong');
    const em = a.closest('em');

    if (p) {
      const hasImg = [...a.querySelectorAll('img')].some((img) => !img.closest('.icon'));
      if (hasImg || p.textContent.trim() !== a.textContent.trim()) return;

      if (strong || em) {
        p.classList.add('button-wrapper');
        a.classList.add('button');
        if (strong && em) {
          a.classList.add('accent');
          const outer = strong.contains(em) ? strong : em;
          outer.replaceWith(a);
        } else if (strong) {
          a.classList.add('primary');
          strong.replaceWith(a);
        } else {
          a.classList.add('secondary');
          em.replaceWith(a);
        }
      }
    } else if (a.parentElement === root && !a.querySelector('img')) {
      a.classList.add('button', 'primary');
    }
  });
}

/**
 * Decorates the WKND featured-teaser block (split ~65% image + ~35% #ebebeb content panel).
 * @param {HTMLElement} block The featured-teaser block element
 */
export default function decorate(block) {
  const picture = block.querySelector('picture');
  const rawImg = !picture ? block.querySelector('img') : null;
  const mediaEl = picture || rawImg;

  const imagePanel = document.createElement('div');
  imagePanel.className = 'featured-teaser-image';

  if (mediaEl) {
    const parentP = mediaEl.closest('p');
    const linkParent = mediaEl.closest('a');
    if (linkParent && block.contains(linkParent) && linkParent.children.length === 1) {
      imagePanel.append(linkParent);
    } else {
      imagePanel.append(mediaEl);
    }
    if (parentP && !parentP.textContent.trim() && parentP.children.length === 0) {
      parentP.remove();
    }
  }

  const contentPanel = document.createElement('div');
  contentPanel.className = 'featured-teaser-content';

  [...block.querySelectorAll(':scope > div')].forEach((row) => {
    [...row.children].forEach((cell) => {
      [...cell.children].forEach((child) => {
        const isEmpty = !child.textContent.trim() && !child.querySelector('img, picture, a');
        if (!isEmpty) {
          contentPanel.append(child);
        }
      });
    });
  });

  decorateTeaserButtons(contentPanel);

  const heading = contentPanel.querySelector('h1, h2, h3, h4');
  if (heading) {
    let node = contentPanel.firstElementChild;
    while (node && node !== heading) {
      if (node.tagName === 'P' && !node.classList.contains('button-wrapper')) {
        node.classList.add('featured-teaser-pretitle');
      }
      node = node.nextElementSibling;
    }

    let after = heading.nextElementSibling;
    while (after) {
      if (
        after.tagName === 'P'
        && !after.classList.contains('button-wrapper')
        && !after.querySelector('a.button')
      ) {
        after.classList.add('featured-teaser-description');
      }
      after = after.nextElementSibling;
    }
  }

  const elements = [];
  if (imagePanel.hasChildNodes()) {
    elements.push(imagePanel);
  }
  if (contentPanel.hasChildNodes()) {
    elements.push(contentPanel);
  }

  block.replaceChildren(...elements);
}
