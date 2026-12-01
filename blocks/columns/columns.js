/**
 * Decorates formatted links inside a column cell into WKND buttons.
 * @param {HTMLElement} col Column element
 */
function decorateColumnButtons(col) {
  col.querySelectorAll('a[href]').forEach((a) => {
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
    } else if (a.parentElement === col && !a.querySelector('img')) {
      a.classList.add('button', 'primary');
    }
  });
}

/**
 * Decorates the WKND columns block with responsive multi-column layout.
 * @param {HTMLElement} block The columns block element
 */
export default function decorate(block) {
  const firstRow = block.firstElementChild;
  if (!firstRow) return;

  const cols = [...firstRow.children];
  block.classList.add(`columns-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    row.classList.add('columns-row');
    [...row.children].forEach((col) => {
      col.classList.add('columns-col');
      const pic = col.querySelector('picture, img');
      if (pic) {
        const picWrapper = pic.closest('div');
        const onlyPicture = picWrapper
          && picWrapper.children.length === 1
          && !picWrapper.textContent.trim();
        if (onlyPicture) {
          picWrapper.classList.add('columns-img-col');
        }
      }
      decorateColumnButtons(col);
    });
  });
}
