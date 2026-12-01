/**
 * Decorates the FAQ sidebar contact block.
 * @param {HTMLElement} block The faq-sidebar block element
 */
export default function decorate(block) {
  const content = document.createElement('div');
  content.className = 'faq-sidebar-content';

  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => {
      while (cell.firstChild) {
        content.append(cell.firstChild);
      }
    });
  });

  block.replaceChildren(content);
}
