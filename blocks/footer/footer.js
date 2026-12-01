import { decorateIcons } from '../../scripts/aem.js';
import {
  SITE_ROOT,
  getFragmentPaths,
  getLocaleContext,
} from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

function cleanPath(pathname) {
  return pathname.replace(/\.html$/i, '').replace(/\/$/, '') || '/';
}

async function loadFirstAvailableFragment(paths) {
  for (let i = 0; i < paths.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const frag = await loadFragment(paths[i]);
    if (frag) return frag;
  }
  return null;
}

/**
 * Loads and decorates the WKND dark footer block.
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fragment = await loadFirstAvailableFragment(getFragmentPaths('footer'));
  block.textContent = '';

  const { country, lang } = getLocaleContext();
  const localeBase = `${SITE_ROOT}/${country}/${lang}`;
  const currentPath = cleanPath(window.location.pathname);

  const sections = fragment ? [...fragment.children] : [];
  const topSection = sections[0] || null;
  const legalSection = sections[1] || null;

  const container = document.createElement('div');
  container.className = 'footer-inner';

  // Top row: WKND light logo + horizontal nav + Follow Us social buttons
  const topRow = document.createElement('div');
  topRow.className = 'footer-top';

  // 1. Light WKND Logo
  const brand = document.createElement('div');
  brand.className = 'footer-brand';
  const authoredBrandLink = topSection ? topSection.querySelector('a[href] img')?.closest('a') : null;
  const brandLink = document.createElement('a');
  brandLink.href = authoredBrandLink ? authoredBrandLink.getAttribute('href') : localeBase;
  brandLink.setAttribute('aria-label', 'WKND Home');

  const logoImg = document.createElement('img');
  logoImg.src = `${window.hlx.codeBasePath}/icons/wknd-logo-light.svg`;
  logoImg.alt = 'WKND Logo';
  logoImg.width = 128;
  logoImg.height = 48;
  brandLink.append(logoImg);
  brand.append(brandLink);

  // 2. Horizontal Footer Navigation
  const nav = document.createElement('nav');
  nav.className = 'footer-nav';
  nav.setAttribute('aria-label', 'Footer navigation');
  const navUl = document.createElement('ul');

  const sourceList = topSection ? topSection.querySelector('ul') : null;
  if (sourceList) {
    sourceList.querySelectorAll(':scope > li').forEach((li) => {
      const link = li.querySelector(':scope > a, :scope > p > a');
      if (!link) return;
      const itemLi = document.createElement('li');
      const a = document.createElement('a');
      a.href = link.getAttribute('href') || '#';
      a.textContent = link.textContent.trim();
      const linkPath = cleanPath(new URL(a.href, window.location.origin).pathname);
      if (
        currentPath === linkPath
        || (linkPath.split('/').filter(Boolean).length > 3 && currentPath.startsWith(`${linkPath}/`))
      ) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
      itemLi.append(a);
      navUl.append(itemLi);
    });
  } else {
    [
      ['Magazine', `${localeBase}/magazine`],
      ['Adventures', `${localeBase}/adventures`],
      ['FAQs', `${localeBase}/faqs`],
      ['About Us', `${localeBase}/about-us`],
    ].forEach(([label, href]) => {
      const itemLi = document.createElement('li');
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      itemLi.append(a);
      navUl.append(itemLi);
    });
  }
  nav.append(navUl);

  // 3. Follow Us + Social Buttons
  const socialZone = document.createElement('div');
  socialZone.className = 'footer-social';

  const socialHeading = document.createElement('h4');
  socialHeading.className = 'footer-social-title';
  const authoredHeading = topSection ? topSection.querySelector('h4, h3, h5') : null;
  socialHeading.textContent = authoredHeading ? authoredHeading.textContent.trim() : 'Follow Us';

  const socialButtons = document.createElement('div');
  socialButtons.className = 'footer-social-buttons';

  const authoredSocialLinks = topSection
    ? [...topSection.querySelectorAll('p a')].filter((a) => a.querySelector('.icon'))
    : [];

  if (authoredSocialLinks.length > 0) {
    authoredSocialLinks.forEach((srcA) => {
      const btn = document.createElement('a');
      btn.className = 'footer-social-btn';
      btn.href = srcA.getAttribute('href') || '#';
      const label = srcA.getAttribute('title') || srcA.getAttribute('aria-label') || 'Social link';
      btn.title = label;
      btn.setAttribute('aria-label', label);
      const iconSpan = srcA.querySelector('.icon');
      if (iconSpan) {
        btn.append(iconSpan.cloneNode(true));
      }
      socialButtons.append(btn);
    });
  } else {
    [
      ['Facebook', '#facebookwknd', 'facebook'],
      ['Twitter', '#twitterWKND', 'twitter'],
      ['Instagram', '#instagramwknd', 'instagram'],
    ].forEach(([label, href, iconName]) => {
      const btn = document.createElement('a');
      btn.className = 'footer-social-btn';
      btn.href = href;
      btn.title = label;
      btn.setAttribute('aria-label', label);
      const span = document.createElement('span');
      span.className = `icon icon-${iconName}`;
      btn.append(span);
      socialButtons.append(btn);
    });
    decorateIcons(socialButtons);
  }

  socialZone.append(socialHeading, socialButtons);
  topRow.append(brand, nav, socialZone);

  // Horizontal rule separator
  const divider = document.createElement('hr');
  divider.className = 'footer-divider';

  // Copyright & legal paragraphs
  const legal = document.createElement('div');
  legal.className = 'footer-legal';

  if (legalSection) {
    legalSection.querySelectorAll('p').forEach((p) => {
      legal.append(p.cloneNode(true));
    });
  } else {
    const p1 = document.createElement('p');
    p1.textContent = '© 2019, WKND Site.';
    legal.append(p1);
  }

  container.append(topRow, divider, legal);
  block.append(container);
}
