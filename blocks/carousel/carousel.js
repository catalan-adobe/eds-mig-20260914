import { createOptimizedPicture } from '../../scripts/aem.js';

const IMAGE_WIDTHS = [{ media: '(min-width: 1165px)', width: '2000' }, { width: '1200' }];

function buildImage(cell, widths) {
  const image = document.createElement('div');
  image.className = 'carousel-slide-image';
  const img = cell?.querySelector('img');
  if (img) {
    const picture = createOptimizedPicture(img.src, img.alt, false, widths);
    if (img.title) picture.querySelector('img').title = img.title;
    image.append(picture);
  }
  return image;
}

function buildContent(cell) {
  const content = document.createElement('div');
  content.className = 'carousel-slide-content';
  [...(cell?.children || [])].forEach((el) => {
    if (/^H[1-6]$/.test(el.tagName)) {
      el.classList.add('carousel-slide-title');
    } else if (el.tagName === 'P' && el.querySelector(':scope > strong > a[href]')) {
      const link = el.querySelector('a[href]');
      link.className = 'carousel-slide-cta';
      el.className = 'carousel-slide-action';
      el.replaceChildren(link);
    } else if (el.tagName === 'P') {
      el.classList.add('carousel-slide-description');
    }
  });
  if (cell) content.append(...cell.children);
  return content;
}

function buildSlide(row, isHero) {
  const [imageCell, contentCell] = [...row.children];
  const slide = document.createElement('li');
  slide.className = 'carousel-slide';
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.append(buildImage(imageCell, IMAGE_WIDTHS));
  if (isHero && contentCell) slide.append(buildContent(contentCell));
  return slide;
}

function buildButton(className, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  return button;
}

function showSlide(block, index) {
  const slides = [...block.querySelectorAll('.carousel-slide')];
  const target = (index + slides.length) % slides.length;
  block.dataset.active = target;
  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === target);
    slide.setAttribute('aria-hidden', i !== target);
  });
  block.querySelectorAll('.carousel-indicator').forEach((dot, i) => {
    dot.classList.toggle('active', i === target);
    dot.setAttribute('aria-current', i === target);
  });
}

function buildControls(block, count) {
  const controls = document.createElement('div');
  controls.className = 'carousel-controls';

  const indicators = document.createElement('div');
  indicators.className = 'carousel-indicators';
  for (let i = 0; i < count; i += 1) {
    const dot = buildButton('carousel-indicator', `Slide ${i + 1}`);
    dot.addEventListener('click', () => showSlide(block, i));
    indicators.append(dot);
  }

  const actions = document.createElement('div');
  actions.className = 'carousel-actions';
  const prev = buildButton('carousel-action carousel-prev', 'Previous');
  const next = buildButton('carousel-action carousel-next', 'Next');
  prev.addEventListener('click', () => showSlide(block, Number(block.dataset.active) - 1));
  next.addEventListener('click', () => showSlide(block, Number(block.dataset.active) + 1));
  actions.append(prev, next);

  controls.append(indicators, actions);
  return controls;
}

export default function decorate(block) {
  const isHero = block.classList.contains('hero');
  const slides = [...block.children].map((row) => buildSlide(row, isHero));
  const list = document.createElement('ul');
  list.className = 'carousel-slides';
  list.append(...slides);

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.replaceChildren(list, buildControls(block, slides.length));
  block.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') showSlide(block, Number(block.dataset.active) - 1);
    if (e.key === 'ArrowRight') showSlide(block, Number(block.dataset.active) + 1);
  });
  showSlide(block, 0);
}
