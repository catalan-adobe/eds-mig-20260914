import { createOptimizedPicture } from '../../scripts/aem.js';

const SOCIAL_NETWORKS = {
  facebook: 'Facebook',
  twitter: 'Twitter',
  instagram: 'Instagram',
};

/**
 * Resolves a social network key from link text or href.
 * @param {HTMLAnchorElement} link The authored social link
 * @returns {string} Network key (`facebook`, `twitter`, `instagram`, or empty string)
 */
function resolveSocialNetwork(link) {
  const text = link.textContent.trim().toLowerCase();
  if (SOCIAL_NETWORKS[text]) return text;

  const href = (link.getAttribute('href') || '').toLowerCase();
  if (href.includes('facebook')) return 'facebook';
  if (href.includes('twitter')) return 'twitter';
  if (href.includes('insta')) return 'instagram';
  return '';
}

/**
 * Builds an accessible icon-only social button matching WKND cards.
 * @param {HTMLAnchorElement} sourceLink The authored link element
 * @returns {HTMLAnchorElement|null} Decorated social button or null
 */
function buildSocialButton(sourceLink) {
  const network = resolveSocialNetwork(sourceLink);
  if (!network) return null;

  const label = SOCIAL_NETWORKS[network];
  const button = document.createElement('a');
  button.className = `contributors-social-button contributors-social-${network}`;
  button.href = sourceLink.getAttribute('href') || '#';
  button.setAttribute('aria-label', label);

  const icon = document.createElement('span');
  icon.className = `contributors-social-icon contributors-social-icon-${network}`;
  icon.setAttribute('aria-hidden', 'true');

  const srText = document.createElement('span');
  srText.className = 'contributors-social-text';
  srText.textContent = label;

  button.append(icon, srText);
  return button;
}

/**
 * Decorates a single contributor row into a contributor card.
 * @param {HTMLElement} row The authored block row
 * @returns {HTMLElement|null} Decorated card element
 */
function buildContributorCard(row) {
  const cells = [...row.children];
  if (cells.length === 0) return null;

  const [imageCell, infoCell, socialCell] = cells;
  const card = document.createElement('article');
  card.className = 'contributors-card';

  if (imageCell) {
    const img = imageCell.querySelector('img');
    if (img) {
      const optimizedPic = createOptimizedPicture(
        img.src,
        img.alt || '',
        false,
        [{ width: '400' }],
      );
      const imageWrap = document.createElement('div');
      imageWrap.className = 'contributors-image';
      imageWrap.append(optimizedPic);
      card.append(imageWrap);
    }
  }

  if (infoCell) {
    const infoWrap = document.createElement('div');
    infoWrap.className = 'contributors-info';
    const heading = infoCell.querySelector('h1, h2, h3, h4');
    if (heading) {
      const h3 = document.createElement('h3');
      h3.className = 'contributors-name';
      h3.textContent = heading.textContent.trim();
      infoWrap.append(h3);
    }

    const roleEl = infoCell.querySelector('h5, h6, p');
    if (roleEl && roleEl !== heading) {
      const h5 = document.createElement('h5');
      h5.className = 'contributors-roles';
      h5.textContent = roleEl.textContent.trim();
      infoWrap.append(h5);
    }
    card.append(infoWrap);
  }

  if (socialCell) {
    const links = [...socialCell.querySelectorAll('a[href]')];
    if (links.length > 0) {
      const socialWrap = document.createElement('div');
      socialWrap.className = 'contributors-social';
      links.forEach((link) => {
        const btn = buildSocialButton(link);
        if (btn) socialWrap.append(btn);
      });
      if (socialWrap.children.length > 0) {
        card.append(socialWrap);
      }
    }
  }

  return card;
}

/**
 * Decorates the contributors grid block.
 * @param {HTMLElement} block The contributors block element
 */
export default function decorate(block) {
  const grid = document.createElement('div');
  grid.className = 'contributors-grid';

  [...block.children].forEach((row) => {
    const card = buildContributorCard(row);
    if (card) grid.append(card);
  });

  block.replaceChildren(grid);
}
