export default function decorate(block) {
  const hr = document.createElement('hr');
  hr.className = 'separator-line-hr';
  block.replaceChildren(hr);
}
