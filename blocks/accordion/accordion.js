let accordionCount = 0;

function toggle(button, panel) {
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', !expanded);
  panel.hidden = expanded;
}

export default function decorate(block) {
  accordionCount += 1;
  const id = `accordion-${accordionCount}`;

  [...block.children].forEach((row, i) => {
    const [questionCell, answerCell] = row.children;
    if (!questionCell || !answerCell) return;

    const header = document.createElement('h3');
    header.className = 'accordion-header';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'accordion-trigger';
    button.id = `${id}-trigger-${i}`;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', `${id}-panel-${i}`);
    const title = document.createElement('span');
    title.className = 'accordion-title';
    title.textContent = questionCell.textContent.trim();
    const icon = document.createElement('span');
    icon.className = 'accordion-icon';
    icon.setAttribute('aria-hidden', 'true');
    button.append(title, icon);
    header.append(button);

    answerCell.className = 'accordion-panel';
    answerCell.id = `${id}-panel-${i}`;
    answerCell.setAttribute('role', 'region');
    answerCell.setAttribute('aria-labelledby', button.id);
    answerCell.hidden = true;

    button.addEventListener('click', () => toggle(button, answerCell));
    row.className = 'accordion-item';
    row.replaceChildren(header, answerCell);
  });
}
