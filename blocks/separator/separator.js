export default function decorate(block) {
  const rule = document.createElement('hr');
  rule.className = 'separator-rule';
  if (block.classList.contains('hidden')) rule.setAttribute('aria-hidden', 'true');
  block.replaceChildren(rule);
}
