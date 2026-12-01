/**
 * Decorates the adventure-specs block into a definition list and optional share heading.
 * @param {Element} block The adventure-specs block element
 */
export default function decorate(block) {
  const wrapper = document.createElement('div');
  wrapper.className = 'adventure-specs-content';

  const listWrap = document.createElement('div');
  listWrap.className = 'adventure-specs-main';

  const dl = document.createElement('dl');
  dl.className = 'adventure-specs-list';

  let shareText = '';

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length < 2) return;

    const label = cells[0].textContent.trim();
    const value = cells[1].textContent.trim();
    if (!label) return;

    if (label === '__share__') {
      shareText = value;
      return;
    }

    const item = document.createElement('div');
    item.className = 'adventure-specs-item';

    const dt = document.createElement('dt');
    dt.textContent = label;

    const dd = document.createElement('dd');
    dd.textContent = value;

    item.append(dt, dd);
    dl.append(item);
  });

  listWrap.append(dl);
  wrapper.append(listWrap);

  if (shareText) {
    const shareDiv = document.createElement('div');
    shareDiv.className = 'adventure-specs-share';

    const h5 = document.createElement('h5');
    h5.textContent = shareText;
    shareDiv.append(h5);

    wrapper.append(shareDiv);
  }

  block.replaceChildren(wrapper);
}
