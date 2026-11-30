export default function decorate(block) {
  const [textRow, attributionRow] = [...block.children];
  if (!textRow) return;

  const blockquote = document.createElement('blockquote');
  blockquote.append(...textRow.firstElementChild.childNodes);
  const children = [blockquote];

  if (attributionRow) {
    const attribution = document.createElement('p');
    attribution.className = 'quote-attribution';
    const source = attributionRow.firstElementChild;
    const para = source.querySelector('p');
    attribution.append(...(para || source).childNodes);
    if (attribution.textContent.trim()) children.push(attribution);
  }

  block.replaceChildren(...children);
}
