/**
 * Decorates the WKND adventure-details sidebar metadata list block.
 * @param {Element} block The adventure-details block element
 */
export default function decorate(block) {
  const dl = document.createElement('dl');
  dl.className = 'adventure-details-list';

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length < 2) return;

    const labelText = cells[0].textContent.trim();
    const valueText = cells[1].textContent.trim();
    if (!labelText && !valueText) return;

    const item = document.createElement('div');
    item.className = 'adventure-details-item';

    const dt = document.createElement('dt');
    dt.className = 'adventure-details-label';
    dt.textContent = labelText;

    const dd = document.createElement('dd');
    dd.className = 'adventure-details-value';
    const valueLink = cells[1].querySelector(':scope > a, :scope > p > a');
    if (valueLink && cells[1].textContent.trim() === valueLink.textContent.trim()) {
      dd.append(valueLink.cloneNode(true));
    } else {
      dd.textContent = valueText;
    }

    item.append(dt, dd);
    dl.append(item);
  });

  block.replaceChildren(dl);
}
