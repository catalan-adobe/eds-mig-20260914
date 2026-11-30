import { createOptimizedPicture } from '../../scripts/aem.js';

const HERO_WIDTHS = [{ media: '(min-width: 1165px)', width: '2000' }, { width: '1200' }];
const DEFAULT_WIDTHS = [{ width: '750' }];

function soleChild(p) {
  const only = p.children.length === 1 ? p.firstElementChild : null;
  return only && p.textContent.trim() === only.textContent.trim() ? only : null;
}

function isAction(p) {
  const only = soleChild(p);
  if (!only) return false;
  return only.tagName === 'EM' || (only.tagName === 'STRONG' && !!only.querySelector('a[href]'));
}

function isPretitle(p, title) {
  const only = soleChild(p);
  return !!title && only?.tagName === 'STRONG'
    && title.compareDocumentPosition(p) === Node.DOCUMENT_POSITION_PRECEDING;
}

function buildAction(p) {
  const link = p.querySelector('a[href]');
  const action = document.createElement('p');
  action.className = 'teaser-action';
  if (link) {
    link.className = 'teaser-cta';
    action.append(link);
  } else {
    const label = document.createElement('span');
    label.className = 'teaser-cta';
    label.textContent = p.textContent.trim();
    action.append(label);
  }
  return action;
}

function buildContent(cell) {
  const content = document.createElement('div');
  content.className = 'teaser-content';
  const children = [...(cell?.children || [])];
  const title = cell?.querySelector('h1, h2, h3, h4, h5, h6');
  children.forEach((el) => {
    if (el === title) {
      el.classList.add('teaser-title');
    } else if (el.tagName === 'P' && isAction(el)) {
      el.replaceWith(buildAction(el));
    } else if (el.tagName === 'P' && isPretitle(el, title)) {
      el.classList.add('teaser-pretitle');
    } else if (el.tagName === 'P') {
      el.classList.add('teaser-description');
    }
  });
  content.append(...(cell?.children || []));
  return content;
}

function buildImage(cell, widths) {
  const image = document.createElement('div');
  image.className = 'teaser-image';
  const img = cell?.querySelector('img');
  if (img) {
    const picture = createOptimizedPicture(img.src, img.alt, false, widths);
    const { title } = img;
    if (title) picture.querySelector('img').title = title;
    image.append(picture);
  }
  return image;
}

export default function decorate(block) {
  const widths = block.classList.contains('hero') ? HERO_WIDTHS : DEFAULT_WIDTHS;
  const items = [...block.children].map((row) => {
    const [imageCell, contentCell] = [...row.children];
    const item = document.createElement('div');
    item.className = 'teaser-item';
    item.append(buildImage(imageCell, widths), buildContent(contentCell));
    return item;
  });
  block.replaceChildren(...items);
}
