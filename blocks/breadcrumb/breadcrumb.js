export default function decorate(block) {
  const list = block.querySelector('ol');
  if (!list) return;

  const items = list.querySelectorAll('li');
  if (items.length) items[items.length - 1].setAttribute('aria-current', 'page');

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Breadcrumb');
  nav.append(list);
  block.replaceChildren(nav);
}
