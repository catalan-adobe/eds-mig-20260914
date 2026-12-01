export default function decorate(block) {
  const nav = document.createElement('nav');
  nav.className = 'breadcrumb-nav';
  nav.setAttribute('aria-label', 'Breadcrumb');

  const ol = document.createElement('ol');
  ol.className = 'breadcrumb-list';

  const sourceItems = [...block.querySelectorAll('li')];
  sourceItems.forEach((sourceItem, idx) => {
    const li = document.createElement('li');
    li.className = 'breadcrumb-item';
    const isLast = idx === sourceItems.length - 1;

    const anchor = sourceItem.querySelector('a[href]');
    const labelText = sourceItem.textContent.trim();

    if (anchor && !isLast) {
      const link = document.createElement('a');
      link.className = 'breadcrumb-link';
      link.href = anchor.getAttribute('href');
      const span = document.createElement('span');
      span.textContent = anchor.textContent.trim() || labelText;
      link.append(span);
      li.append(link);
    } else {
      if (isLast) {
        li.classList.add('breadcrumb-item-active');
        li.setAttribute('aria-current', 'page');
      }
      const span = document.createElement('span');
      span.textContent = labelText;
      li.append(span);
    }

    ol.append(li);
  });

  nav.append(ol);
  block.replaceChildren(nav);
}
