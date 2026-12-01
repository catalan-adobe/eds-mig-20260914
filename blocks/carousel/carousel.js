let carouselCount = 0;

function extractPicture(cell) {
  if (!cell) return null;
  const picture = cell.querySelector('picture');
  if (picture) return picture;
  const img = cell.querySelector('img');
  return img || null;
}

function buildHeroSlideBody(contentCell) {
  const content = document.createElement('div');
  content.className = 'carousel-hero-content';
  if (!contentCell) return content;

  const heading = contentCell.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    heading.classList.add('carousel-hero-title');
    content.append(heading);
  }

  let ctaLink = null;
  const strongLink = contentCell.querySelector('strong a[href], b a[href]');
  if (strongLink) {
    ctaLink = strongLink;
  } else {
    const paragraphs = [...contentCell.querySelectorAll('p')];
    const lastP = paragraphs[paragraphs.length - 1];
    if (lastP) {
      const onlyLink = lastP.querySelector('a[href]');
      if (onlyLink && lastP.textContent.trim() === onlyLink.textContent.trim()) {
        ctaLink = onlyLink;
      }
    }
  }

  let ctaParagraph = null;
  if (ctaLink) {
    ctaParagraph = ctaLink.closest('p');
  }

  const descParagraphs = [...contentCell.querySelectorAll('p')].filter((p) => {
    if (p === ctaParagraph) return false;
    if (!p.textContent.trim() && !p.children.length) return false;
    return true;
  });

  if (descParagraphs.length > 0) {
    const desc = document.createElement('div');
    desc.className = 'carousel-hero-description';
    descParagraphs.forEach((p) => desc.append(p));
    content.append(desc);
  }

  if (ctaLink) {
    const actionWrap = document.createElement('div');
    actionWrap.className = 'carousel-hero-action-container';
    ctaLink.className = 'carousel-hero-action-link';
    actionWrap.append(ctaLink);
    content.append(actionWrap);
  }

  return content;
}

function createActionButton(direction, label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `carousel-action carousel-action-${direction}`;
  btn.setAttribute('aria-label', label);

  const icon = document.createElement('span');
  icon.className = 'carousel-action-icon';
  icon.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'carousel-action-text';
  text.textContent = label;

  btn.append(icon, text);
  return btn;
}

function activateCarouselSlide(slides, indicators, index, focusIndicator = false) {
  if (slides.length === 0) return 0;
  const bounded = ((index % slides.length) + slides.length) % slides.length;

  slides.forEach((slide, i) => {
    const active = i === bounded;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', active ? 'false' : 'true');
  });

  indicators.forEach((dot, i) => {
    const active = i === bounded;
    dot.classList.toggle('is-active', active);
    dot.setAttribute('aria-selected', active ? 'true' : 'false');
    dot.setAttribute('tabindex', active ? '0' : '-1');
    if (active && focusIndicator) {
      dot.focus({ preventScroll: true });
    }
  });

  return bounded;
}

function buildSlideAndIndicator(row, idx, total, carouselId, isHero) {
  const cells = [...row.children];
  const mediaNode = extractPicture(cells[0]);
  const slideId = `${carouselId}-slide-${idx + 1}`;
  const tabId = `${carouselId}-tab-${idx + 1}`;
  const isActive = idx === 0;

  if (mediaNode) {
    const img = mediaNode.tagName === 'IMG' ? mediaNode : mediaNode.querySelector('img');
    if (img) {
      img.loading = idx === 0 ? 'eager' : 'lazy';
      if (idx === 0) {
        img.setAttribute('fetchpriority', 'high');
      }
    }
  }

  const slide = document.createElement('div');
  slide.id = slideId;
  slide.className = `carousel-slide${isActive ? ' is-active' : ''}`;
  slide.setAttribute('role', 'tabpanel');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `Slide ${idx + 1} of ${total}`);
  slide.setAttribute('aria-labelledby', tabId);
  slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');

  let slideTitleText = '';
  if (isHero) {
    const heroWrap = document.createElement('div');
    heroWrap.className = 'carousel-hero-item';

    const contentEl = buildHeroSlideBody(cells[1]);
    const titleEl = contentEl.querySelector('.carousel-hero-title');
    if (titleEl) slideTitleText = titleEl.textContent.trim();

    const imageWrap = document.createElement('div');
    imageWrap.className = 'carousel-hero-image';
    if (mediaNode) imageWrap.append(mediaNode);

    heroWrap.append(contentEl, imageWrap);
    slide.append(heroWrap);
  } else {
    const imageWrap = document.createElement('div');
    imageWrap.className = 'carousel-mini-image';
    if (mediaNode) imageWrap.append(mediaNode);
    slide.append(imageWrap);
  }

  const dot = document.createElement('li');
  dot.id = tabId;
  dot.className = `carousel-indicator${isActive ? ' is-active' : ''}`;
  dot.setAttribute('role', 'tab');
  dot.setAttribute('aria-controls', slideId);
  dot.setAttribute('aria-label', `Slide ${idx + 1}`);
  dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
  dot.setAttribute('tabindex', isActive ? '0' : '-1');
  dot.textContent = slideTitleText || `Slide ${idx + 1}`;

  return { slide, dot };
}

export default function decorate(block) {
  carouselCount += 1;
  const carouselId = `carousel-${carouselCount}`;
  const isHero = block.classList.contains('hero');
  const rows = [...block.children];
  const total = rows.length;

  block.setAttribute('role', 'group');
  block.setAttribute('aria-live', 'polite');
  block.setAttribute('aria-roledescription', 'carousel');

  const slidesContainer = document.createElement('div');
  slidesContainer.className = 'carousel-slides';
  slidesContainer.setAttribute('aria-atomic', 'false');
  slidesContainer.setAttribute('aria-live', 'polite');

  const indicators = document.createElement('ol');
  indicators.className = 'carousel-indicators';
  indicators.setAttribute('role', 'tablist');
  indicators.setAttribute('aria-label', 'Choose a slide to display');

  const slideEls = [];
  const indicatorEls = [];

  rows.forEach((row, idx) => {
    const { slide, dot } = buildSlideAndIndicator(row, idx, total, carouselId, isHero);
    slidesContainer.append(slide);
    indicators.append(dot);
    slideEls.push(slide);
    indicatorEls.push(dot);
  });

  const actions = document.createElement('div');
  actions.className = 'carousel-actions';
  const prevBtn = createActionButton('previous', 'Previous');
  const nextBtn = createActionButton('next', 'Next');
  actions.append(prevBtn, nextBtn);

  let activeIndex = 0;

  prevBtn.addEventListener('click', () => {
    activeIndex = activateCarouselSlide(slideEls, indicatorEls, activeIndex - 1);
  });

  nextBtn.addEventListener('click', () => {
    activeIndex = activateCarouselSlide(slideEls, indicatorEls, activeIndex + 1);
  });

  indicatorEls.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      activeIndex = activateCarouselSlide(slideEls, indicatorEls, idx, true);
    });
  });

  indicators.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = activateCarouselSlide(slideEls, indicatorEls, activeIndex - 1, true);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = activateCarouselSlide(slideEls, indicatorEls, activeIndex + 1, true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      activeIndex = activateCarouselSlide(slideEls, indicatorEls, 0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      activeIndex = activateCarouselSlide(slideEls, indicatorEls, slideEls.length - 1, true);
    }
  });

  block.replaceChildren(slidesContainer, actions, indicators);
}
