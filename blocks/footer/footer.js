import { getMetadata } from '../../scripts/aem.js';
import { getSitePrefix } from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

export default async function decorate(block) {
  const prefix = getSitePrefix();
  const activeLocale = getMetadata('locale') || 'us/en';
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : `${prefix}/${activeLocale}/footer`;

  const fragment = await loadFragment(footerPath);
  block.textContent = '';

  const inner = document.createElement('div');
  inner.className = 'footer-inner';

  const topRow = document.createElement('div');
  topRow.className = 'footer-top-grid';

  let rootHref = `${prefix}/${activeLocale}`;
  let followTitle = 'Follow Us';
  const navItems = [];
  const socialItems = [];
  let legalParagraphs = [];

  if (fragment) {
    const sections = [...fragment.children];
    const topSec = sections[0];
    const legalSec = sections[1];

    if (topSec) {
      const logoA = topSec.querySelector('p a');
      if (logoA) rootHref = logoA.getAttribute('href') || rootHref;

      const uls = [...topSec.querySelectorAll(':scope .default-content-wrapper > ul')];
      const navRootLi = uls[0]?.querySelector(':scope > li');
      if (navRootLi) {
        navRootLi.querySelectorAll(':scope > ul > li').forEach((subLi) => {
          const a = subLi.querySelector(':scope > a, :scope > p > a');
          if (!a) return;
          navItems.push({
            href: a.getAttribute('href') || '#',
            text: a.textContent.trim(),
          });
        });
      }

      const h4 = topSec.querySelector('h4');
      if (h4) followTitle = h4.textContent.trim();

      const socialUl = uls[1];
      if (socialUl) {
        socialUl.querySelectorAll('li > a').forEach((a) => {
          const text = a.textContent.trim();
          socialItems.push({
            href: a.getAttribute('href') || '#',
            text,
            icon: text.toLowerCase(),
          });
        });
      }
    }

    if (legalSec) {
      legalParagraphs = [...legalSec.querySelectorAll('p')].map((p) => p.cloneNode(true));
    }
  }

  // 1. Logo column (2/12 desktop, 4/12 tablet & phone)
  const logoCol = document.createElement('div');
  logoCol.className = 'footer-logo-col';
  const logoLink = document.createElement('a');
  logoLink.href = rootHref;
  const logoImg = document.createElement('img');
  logoImg.src = `${window.hlx.codeBasePath}/icons/wknd-logo-light.svg`;
  logoImg.alt = 'WKND Logo';
  logoImg.width = 128;
  logoImg.height = 48;
  logoLink.append(logoImg);
  logoCol.append(logoLink);

  // 2. Navigation column (6/12 desktop, 8/12 tablet & phone)
  const navCol = document.createElement('div');
  navCol.className = 'footer-nav-col';
  const navEl = document.createElement('nav');
  navEl.setAttribute('aria-label', 'Footer navigation');
  const navUl = document.createElement('ul');
  const curPath = window.location.pathname.replace(/\/+$/, '');
  navItems.forEach((item) => {
    const li = document.createElement('li');
    const cleanHref = item.href.replace(/\/+$/, '');
    if (curPath === cleanHref || curPath.startsWith(`${cleanHref}/`)) {
      li.classList.add('is-active');
    }
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.text;
    li.append(a);
    navUl.append(li);
  });
  navEl.append(navUl);
  navCol.append(navEl);

  // 3. Follow Us Heading column (2/12 desktop, 12/12 tablet & phone)
  const followCol = document.createElement('div');
  followCol.className = 'footer-follow-col';
  const h4 = document.createElement('h4');
  h4.textContent = followTitle;
  followCol.append(h4);

  // 4. Social Buttons column (2/12 desktop, 12/12 tablet & phone)
  const socialCol = document.createElement('div');
  socialCol.className = 'footer-social-col';
  const socialList = document.createElement('div');
  socialList.className = 'footer-social-buttons';
  socialItems.forEach((s) => {
    const a = document.createElement('a');
    a.href = s.href;
    a.className = `footer-social-btn footer-social-${s.icon}`;
    a.setAttribute('aria-label', `${s.text} WKND`);
    const iconSpan = document.createElement('span');
    iconSpan.className = `footer-icon footer-icon-${s.icon}`;
    iconSpan.setAttribute('aria-hidden', 'true');
    a.append(iconSpan);
    socialList.append(a);
  });
  socialCol.append(socialList);

  topRow.append(logoCol, navCol, followCol, socialCol);
  inner.append(topRow);

  // Hidden small spacer
  const spacer = document.createElement('div');
  spacer.className = 'footer-spacer';
  inner.append(spacer);

  // Legal xsmall text
  const legalDiv = document.createElement('div');
  legalDiv.className = 'footer-legal';
  legalParagraphs.forEach((p) => legalDiv.append(p));
  inner.append(legalDiv);

  block.append(inner);
}
