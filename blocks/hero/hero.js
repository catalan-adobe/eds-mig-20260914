/**
 * Decorates a teaser action link into a primary WKND CTA button if not yet buttonized.
 * @param {HTMLElement} root Container element
 */
function decorateHeroButtons(root) {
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
 * Decorates the WKND hero block (including `image-bottom` and `banner` variants).
 * @param {HTMLElement} block The hero block element
 */
export default function decorate(block) {
  const isBanner = block.classList.contains('banner');
  const picture = block.querySelector('picture');
  const rawImg = !picture ? block.querySelector('img') : null;
  const mediaEl = picture || rawImg;

  const mediaWrapper = document.createElement('div');
  mediaWrapper.className = 'hero-image';

  if (mediaEl) {
    const parentP = mediaEl.closest('p');
    const linkParent = mediaEl.closest('a');
    if (linkParent && block.contains(linkParent) && linkParent.children.length === 1) {
      mediaWrapper.append(linkParent);
    } else {
      mediaWrapper.append(mediaEl);
    }
    if (parentP && !parentP.textContent.trim() && parentP.children.length === 0) {
      parentP.remove();
    }
  }

  const card = document.createElement('div');
  card.className = 'hero-card';

  [...block.querySelectorAll(':scope > div')].forEach((row) => {
    [...row.children].forEach((cell) => {
      [...cell.children].forEach((child) => {
        const isEmpty = !child.textContent.trim() && !child.querySelector('img, picture, a');
        if (!isEmpty) {
          card.append(child);
        }
      });
    });
  });

  decorateHeroButtons(card);

  const elements = [];
  if (mediaWrapper.hasChildNodes()) {
    const heroImg = mediaWrapper.querySelector('img');
    if (heroImg && !heroImg.getAttribute('loading')) {
      heroImg.setAttribute('loading', 'eager');
    }
    elements.push(mediaWrapper);
  }

  if (!isBanner && card.children.length > 0) {
    elements.push(card);
  } else {
    block.classList.add('hero-no-card');
  }

  block.replaceChildren(...elements);
}
