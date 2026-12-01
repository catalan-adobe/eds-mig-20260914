const AUTO_ROTATE_MS = 5000;
let carouselCount = 0;

/**
 * Decorates formatted links inside a slide card into WKND buttons.
 * @param {HTMLElement} root Slide card element
 */
function decorateSlideButtons(root) {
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
 * Builds a single carousel slide element from an authored block row.
 * @param {HTMLElement} row Authored row element
 * @param {number} index Zero-based slide index
 * @param {number} total Total slide count
 * @param {string} carouselId Unique carousel identifier
 * @param {boolean} isMini Whether the carousel uses the `mini` variant
 * @returns {{ slide: HTMLElement, label: string }}
 */
function buildSlide(row, index, total, carouselId, isMini) {
  const slide = document.createElement('div');
  slide.id = `${carouselId}-slide-${index}`;
  slide.className = 'hero-carousel-slide';
  slide.setAttribute('role', 'tabpanel');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `Slide ${index + 1} of ${total}`);
  if (index !== 0) {
    slide.hidden = true;
  }

  const picture = row.querySelector('picture');
  const rawImg = !picture ? row.querySelector('img') : null;
  const mediaEl = picture || rawImg;

  const mediaWrapper = document.createElement('div');
  mediaWrapper.className = 'hero-carousel-image';

  if (mediaEl) {
    const parentP = mediaEl.closest('p');
    const linkParent = mediaEl.closest('a');
    if (linkParent && row.contains(linkParent) && linkParent.children.length === 1) {
      mediaWrapper.append(linkParent);
    } else {
      mediaWrapper.append(mediaEl);
    }
    if (parentP && !parentP.textContent.trim() && parentP.children.length === 0) {
      parentP.remove();
    }

    const img = mediaWrapper.querySelector('img');
    if (img) {
      img.setAttribute('loading', index === 0 ? 'eager' : 'lazy');
    }
  }

  if (mediaWrapper.hasChildNodes()) {
    slide.append(mediaWrapper);
  }

  const card = document.createElement('div');
  card.className = 'hero-carousel-card';

  [...row.children].forEach((cell) => {
    [...cell.children].forEach((child) => {
      const isEmpty = !child.textContent.trim() && !child.querySelector('img, picture, a');
      if (!isEmpty) {
        card.append(child);
      }
    });
  });

  decorateSlideButtons(card);

  const heading = card.querySelector('h1, h2, h3, h4');
  const imgAlt = mediaWrapper.querySelector('img')?.getAttribute('alt') || '';
  const label = (heading && heading.textContent.trim()) || imgAlt || `Slide ${index + 1}`;

  if (!isMini && card.children.length > 0) {
    slide.append(card);
  }

  return { slide, label };
}

/**
 * Decorates the WKND hero-carousel block (home hero carousel and `mini` adventure gallery).
 * @param {HTMLElement} block The hero-carousel block element
 */
export default function decorate(block) {
  carouselCount += 1;
  const carouselId = `hero-carousel-${carouselCount}`;
  const isMini = block.classList.contains('mini');
  const rows = [...block.querySelectorAll(':scope > div')];
  if (!rows.length) return;

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.setAttribute('aria-label', isMini ? 'Adventure photo gallery' : 'Featured highlights');

  const viewport = document.createElement('div');
  viewport.className = 'hero-carousel-viewport';
  viewport.setAttribute('aria-live', 'polite');
  viewport.setAttribute('aria-atomic', 'false');

  const slidesData = rows.map((row, idx) => buildSlide(row, idx, rows.length, carouselId, isMini));
  slidesData.forEach(({ slide }) => viewport.append(slide));

  const elements = [viewport];
  if (slidesData.length <= 1 && !isMini) {
    block.classList.add('hero-carousel-single');
    block.replaceChildren(...elements);
    return;
  }

  let activeIndex = 0;
  let timerId = null;
  let isPaused = false;
  const indicators = [];

  const controlsBar = document.createElement('div');
  controlsBar.className = 'hero-carousel-controls';

  const tablist = document.createElement('div');
  tablist.className = 'hero-carousel-indicators';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Choose a slide to display');

  const setSlide = (nextIndex, focusTab = false) => {
    const count = slidesData.length;
    activeIndex = ((nextIndex % count) + count) % count;
    slidesData.forEach(({ slide }, idx) => {
      const isActive = idx === activeIndex;
      slide.hidden = !isActive;
      slide.classList.toggle('is-active', isActive);
    });
    indicators.forEach((btn, idx) => {
      const isActive = idx === activeIndex;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.setAttribute('tabindex', isActive ? '0' : '-1');
      if (isActive && focusTab) {
        btn.focus();
      }
    });
  };

  slidesData.forEach(({ slide, label }, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.id = `${carouselId}-tab-${idx}`;
    dot.className = `hero-carousel-indicator${idx === 0 ? ' is-active' : ''}`;
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-controls', slide.id);
    dot.setAttribute('aria-label', `Slide ${idx + 1}: ${label}`);
    dot.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
    dot.setAttribute('tabindex', idx === 0 ? '0' : '-1');
    slide.setAttribute('aria-labelledby', dot.id);

    dot.addEventListener('click', () => {
      viewport.setAttribute('aria-live', 'polite');
      setSlide(idx);
    });
    indicators.push(dot);
    tablist.append(dot);
  });

  tablist.addEventListener('keydown', (e) => {
    const count = slidesData.length;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSlide(activeIndex + 1, true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSlide(activeIndex - 1, true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSlide(0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      setSlide(count - 1, true);
    }
  });

  const actions = document.createElement('div');
  actions.className = 'hero-carousel-actions';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'hero-carousel-action hero-carousel-prev';
  prevBtn.setAttribute('aria-label', 'Previous slide');
  prevBtn.innerHTML = '<span class="wkndicon-left-arrow" aria-hidden="true"></span>';
  prevBtn.addEventListener('click', () => {
    viewport.setAttribute('aria-live', 'polite');
    setSlide(activeIndex - 1);
  });

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'hero-carousel-action hero-carousel-next';
  nextBtn.setAttribute('aria-label', 'Next slide');
  nextBtn.innerHTML = '<span class="wkndicon-right-arrow" aria-hidden="true"></span>';
  nextBtn.addEventListener('click', () => {
    viewport.setAttribute('aria-live', 'polite');
    setSlide(activeIndex + 1);
  });

  actions.append(prevBtn, nextBtn);
  controlsBar.append(tablist, actions);
  elements.push(controlsBar);

  block.addEventListener('keydown', (e) => {
    if (tablist.contains(e.target)) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSlide(activeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSlide(activeIndex + 1);
    }
  });

  const stopAutoRotate = () => {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const startAutoRotate = () => {
    stopAutoRotate();
    if (isMini || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timerId = window.setInterval(() => {
      if (!isPaused && document.visibilityState !== 'hidden' && block.isConnected) {
        viewport.setAttribute('aria-live', 'off');
        setSlide(activeIndex + 1);
      }
    }, AUTO_ROTATE_MS);
  };

  block.addEventListener('mouseenter', () => { isPaused = true; });
  block.addEventListener('mouseleave', () => { isPaused = false; });
  block.addEventListener('focusin', () => { isPaused = true; });
  block.addEventListener('focusout', (e) => {
    if (!block.contains(e.relatedTarget)) {
      isPaused = false;
    }
  });

  slidesData[0].slide.classList.add('is-active');
  block.replaceChildren(...elements);
  startAutoRotate();
}
