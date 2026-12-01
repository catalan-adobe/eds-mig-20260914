/**
 * Decorates the note semantic text wrapper block.
 * @param {HTMLElement} block The note block element
 */
export default function decorate(block) {
  const content = document.createElement('div');
  content.className = 'note-content';

  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => {
      while (cell.firstChild) {
        content.append(cell.firstChild);
      }
    });
  });

  if (content.childNodes.length > 0 && !content.querySelector('p')) {
    const p = document.createElement('p');
    while (content.firstChild) {
      p.append(content.firstChild);
    }
    content.append(p);
  }

  block.replaceChildren(...content.childNodes);
}
