import { getMetadata } from '../../scripts/aem.js';
import { decorateWkndTypography } from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/wknd-site-gc2/us/en/footer';
  const fragment = await loadFragment(footerPath);

  block.textContent = '';
  if (!fragment) return;

  decorateWkndTypography(fragment);
  const [topSec, legalSec] = [...fragment.children];

  const container = document.createElement('div');
  container.className = 'wknd-footer-container';

  const grid = document.createElement('div');
  grid.className = 'wknd-footer-grid';

  // 1. Light logo
  const logoCol = document.createElement('div');
  logoCol.className = 'wknd-footer-logo';
  const srcLogoA = topSec?.querySelector('a');
  const logoA = document.createElement('a');
  logoA.href = srcLogoA?.getAttribute('href') || '/wknd-site-gc2/us/en';
  const logoImg = document.createElement('img');
  logoImg.src = `${window.hlx.codeBasePath}/icons/wknd-logo-light.svg`;
  logoImg.alt = 'WKND Logo';
  logoA.append(logoImg);
  logoCol.append(logoA);

  // 2. Footer navigation
  const navCol = document.createElement('div');
  navCol.className = 'wknd-footer-nav';
  const navEl = document.createElement('nav');
  navEl.setAttribute('aria-label', 'Footer navigation');
  const ul = document.createElement('ul');
  ul.className = 'wknd-footer-nav-list';
  const currentPath = window.location.pathname.replace(/\/$/, '');

  topSec?.querySelectorAll('ul > li > ul > li > a').forEach((a) => {
    const li = document.createElement('li');
    const href = a.getAttribute('href');
    const cleanHref = href.replace(/\/$/, '');
    if (currentPath === cleanHref || currentPath.startsWith(`${cleanHref}/`)) {
      li.classList.add('active');
    }
    const link = document.createElement('a');
    link.href = href;
    link.textContent = a.textContent.trim();
    li.append(link);
    ul.append(li);
  });
  navEl.append(ul);
  navCol.append(navEl);

  // 3. Follow Us heading
  const followCol = document.createElement('div');
  followCol.className = 'wknd-footer-follow';
  const h4 = document.createElement('h4');
  h4.textContent = topSec?.querySelector('h4')?.textContent.trim() || 'Follow Us';
  followCol.append(h4);

  // 4. Social icon-only buttons
  const socialCol = document.createElement('div');
  socialCol.className = 'wknd-footer-social';
  const socialPs = [...(topSec?.querySelectorAll('p') || [])];
  const socialP = socialPs[socialPs.length - 1];
  if (socialP) {
    socialP.querySelectorAll('a').forEach((a) => {
      const net = a.textContent.trim().toLowerCase();
      const btn = document.createElement('a');
      btn.href = a.getAttribute('href') || '#';
      btn.className = `wknd-social-btn wknd-social-${net}`;
      btn.setAttribute('aria-label', a.title || net);
      const ic = document.createElement('span');
      ic.className = `wknd-icon wknd-icon-${net}`;
      ic.setAttribute('aria-hidden', 'true');
      btn.append(ic);
      socialCol.append(btn);
    });
  }

  // 5. Legal / copyright section
  const legalCol = document.createElement('div');
  legalCol.className = 'wknd-footer-legal';
  if (legalSec) {
    const wrapper = legalSec.querySelector('.default-content-wrapper') || legalSec;
    legalCol.append(...wrapper.children);
  }

  grid.append(logoCol, navCol, followCol, socialCol);
  container.append(grid, legalCol);
  block.append(container);
}
