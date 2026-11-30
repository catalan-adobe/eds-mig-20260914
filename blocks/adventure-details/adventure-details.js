/**
 * Renders the [label, value] rows as a definition list.
 * @param {Element} block The adventure-details block
 */
export default function decorate(block) {
  const list = document.createElement('dl');
  list.className = 'adventure-details-list';
  [...block.children].forEach((row) => {
    const [label, value] = [...row.children];
    if (!label || !value) return;
    const item = document.createElement('div');
    item.className = 'adventure-details-item';
    const dt = document.createElement('dt');
    dt.textContent = label.textContent.trim();
    const dd = document.createElement('dd');
    dd.textContent = value.textContent.trim();
    item.append(dt, dd);
    list.append(item);
  });
  block.replaceChildren(list);
}
