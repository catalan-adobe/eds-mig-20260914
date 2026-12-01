const SOCIAL_PLATFORMS = [
  { match: 'facebook', key: 'facebook', label: 'Facebook' },
  { match: 'twitter', key: 'twitter', label: 'Twitter' },
  { match: 'insta', key: 'instagram', label: 'Instagram' },
];

/**
 * Resolves social platform metadata from an anchor element.
 * @param {HTMLAnchorElement} anchor Social link element
 * @returns {{ key: string, label: string }}
 */
function resolveSocialPlatform(anchor) {
  const rawText = anchor.textContent.trim();
  const haystack = `${rawText} ${anchor.getAttribute('href') || ''}`.toLowerCase();
  const found = SOCIAL_PLATFORMS.find((item) => haystack.includes(item.match));
  if (found) return found;
  return {
    key: rawText.toLowerCase().replace(/[^a-z0-9-]+/g, '') || 'social',
    label: rawText || 'Social link',
  };
}

/**
 * Builds the left author info container with avatar, name, and occupations.
 * @param {Element | undefined} imageCell First table cell with author avatar
 * @param {Element | undefined} textCell Second table cell with name and roles
 * @returns {HTMLDivElement}
 */
function buildAuthorInfo(imageCell, textCell) {
  const info = document.createElement('div');
  info.className = 'byline-info';

  const media = imageCell?.querySelector('picture') || imageCell?.querySelector('img');
  if (media) {
    const imageWrap = document.createElement('div');
    imageWrap.className = 'byline-image';
    imageWrap.append(media);
    info.append(imageWrap);
  } else {
    info.classList.add('byline-info-no-image');
  }

  const headingSource = textCell?.querySelector('h1, h2, h3, h4, h5, h6');
  const paragraphs = [...(textCell?.querySelectorAll('p') || [])];
  const nameText = headingSource?.textContent.trim() || paragraphs[0]?.textContent.trim() || '';
  const occupationsSource = headingSource ? paragraphs[0] : paragraphs[1];
  const occupationsText = occupationsSource?.textContent.trim() || '';

  if (nameText) {
    const h2 = document.createElement('h2');
    h2.className = 'byline-name';
    h2.textContent = nameText;
    info.append(h2);
  }

  if (occupationsText) {
    const p = document.createElement('p');
    p.className = 'byline-occupations';
    p.textContent = occupationsText;
    info.append(p);
  }

  return info;
}

/**
 * Builds the dark icon-only social button bar.
 * @param {Element | undefined} socialCell Third table cell with social links
 * @returns {HTMLDivElement | null}
 */
function buildSocialBar(socialCell) {
  const links = [...(socialCell?.querySelectorAll('a[href]') || [])];
  if (!links.length) return null;

  const social = document.createElement('div');
  social.className = 'byline-social';

  links.forEach((link) => {
    const { key, label } = resolveSocialPlatform(link);
    const a = document.createElement('a');
    a.className = 'byline-social-button';
    a.href = link.getAttribute('href') || '#';
    a.setAttribute('aria-label', label);

    const icon = document.createElement('span');
    icon.className = `byline-social-icon byline-social-icon-${key}`;
    icon.setAttribute('aria-hidden', 'true');
    a.append(icon);

    social.append(a);
  });

  return social;
}

/**
 * Decorates the article author byline block.
 * @param {Element} block The byline block element
 */
export default function decorate(block) {
  const row = block.firstElementChild;
  if (!row) return;

  const cells = [...row.children];
  const info = buildAuthorInfo(cells[0], cells[1]);
  const social = buildSocialBar(cells[2]);

  const children = [info];
  if (social) children.push(social);
  block.replaceChildren(...children);
}
