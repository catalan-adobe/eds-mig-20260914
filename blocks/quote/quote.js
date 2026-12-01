/**
 * Unwraps direct paragraph elements inside a blockquote while preserving line breaks.
 * @param {HTMLElement} blockquote Blockquote element to normalize
 */
function unwrapBlockquoteParagraphs(blockquote) {
  const paragraphs = [...blockquote.querySelectorAll(':scope > p')];
  paragraphs.forEach((p, index) => {
    if (index > 0) {
      p.before(document.createElement('br'));
    }
    p.replaceWith(...p.childNodes);
  });
}

/**
 * Extracts blockquote and attribution elements from authored block rows.
 * @param {Element} block The quote block element
 * @param {Element[]} rows Direct row elements inside the block
 * @returns {{ blockquote: HTMLElement, attribution: Element | null }}
 */
function extractQuoteParts(block, rows) {
  const firstCell = rows[0].firstElementChild || rows[0];
  let blockquote = block.querySelector('blockquote');
  let attribution = null;

  if (blockquote) {
    const sibling = blockquote.nextElementSibling;
    if (sibling && sibling.tagName === 'P') {
      attribution = sibling;
    } else if (rows[1]) {
      attribution = rows[1].querySelector('p') || rows[1].firstElementChild;
    }
    return { blockquote, attribution };
  }

  blockquote = document.createElement('blockquote');
  const paragraphs = [...firstCell.querySelectorAll(':scope > p')];
  if (paragraphs.length > 0) {
    blockquote.append(...paragraphs[0].childNodes);
    [, attribution] = paragraphs;
  } else {
    blockquote.append(...firstCell.childNodes);
  }
  if (!attribution && rows[1]) {
    attribution = rows[1].querySelector('p') || rows[1].firstElementChild;
  }

  return { blockquote, attribution };
}

/**
 * Decorates the quote block in default pull-quote or plain mode.
 * @param {Element} block The quote block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  const { blockquote, attribution } = extractQuoteParts(block, rows);
  unwrapBlockquoteParagraphs(blockquote);

  const nodes = [blockquote];
  if (attribution && attribution.textContent.trim()) {
    let attributionParagraph = attribution;
    if (attributionParagraph.tagName !== 'P') {
      attributionParagraph = document.createElement('p');
      attributionParagraph.append(...attribution.childNodes);
    }
    nodes.push(attributionParagraph);
  }

  block.replaceChildren(...nodes);
}
