/**
 * Decorates the WKND editorial pull-quote block.
 * @param {Element} block The quote block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  const authoredQuote = block.querySelector('blockquote');

  let quoteText = '';
  let attributionText = '';

  if (authoredQuote) {
    quoteText = authoredQuote.textContent.trim();
    const paragraphs = [...block.querySelectorAll('p')].filter((p) => !authoredQuote.contains(p));
    if (paragraphs.length) {
      attributionText = paragraphs.map((p) => p.textContent.trim()).filter(Boolean).join(' ');
    } else if (rows.length > 1) {
      attributionText = rows.slice(1).map((r) => r.textContent.trim()).filter(Boolean).join(' ');
    }
  } else if (rows.length > 1) {
    quoteText = rows[0].textContent.trim();
    attributionText = rows.slice(1).map((r) => r.textContent.trim()).filter(Boolean).join(' ');
  } else {
    const paragraphs = [...block.querySelectorAll('p')];
    if (paragraphs.length) {
      quoteText = paragraphs[0].textContent.trim();
      attributionText = paragraphs.slice(1).map((p) => p.textContent.trim()).filter(Boolean).join(' ');
    } else {
      quoteText = block.textContent.trim();
    }
  }

  const figure = document.createElement('figure');
  figure.className = 'quote-figure';

  const blockquote = document.createElement('blockquote');
  blockquote.className = 'quote-quotation';
  const quoteP = document.createElement('p');
  quoteP.textContent = quoteText;
  blockquote.append(quoteP);
  figure.append(blockquote);

  if (attributionText) {
    const figcaption = document.createElement('figcaption');
    figcaption.className = 'quote-attribution';
    figcaption.textContent = attributionText.replace(/^[-\u2013\u2014]\s*/, '');
    figure.append(figcaption);
  }

  block.replaceChildren(figure);
}
