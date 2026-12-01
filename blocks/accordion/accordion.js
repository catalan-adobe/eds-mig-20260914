let accordionCount = 0;

/**
 * Toggles an accordion item between expanded and collapsed states.
 * @param {HTMLButtonElement} button The accordion header button
 * @param {HTMLElement} panel The accordion content panel
 */
function toggleAccordionItem(button, panel) {
  const isExpanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!isExpanded));
  panel.hidden = isExpanded;
}

/**
 * Handles keyboard navigation across accordion header buttons.
 * @param {KeyboardEvent} event The keydown event
 * @param {HTMLButtonElement[]} buttons All accordion buttons in the block
 * @param {number} index Current button index
 */
function handleAccordionKeydown(event, buttons, index) {
  let targetIndex = -1;

  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    targetIndex = (index + 1) % buttons.length;
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    targetIndex = (index - 1 + buttons.length) % buttons.length;
  } else if (event.key === 'Home') {
    targetIndex = 0;
  } else if (event.key === 'End') {
    targetIndex = buttons.length - 1;
  }

  if (targetIndex >= 0) {
    event.preventDefault();
    buttons[targetIndex].focus();
  }
}

/**
 * Decorates the WKND accordion block.
 * @param {HTMLElement} block The accordion block element
 */
export default function decorate(block) {
  accordionCount += 1;
  const blockId = `accordion-${accordionCount}`;
  const items = [];
  const buttons = [];

  [...block.children].forEach((row, index) => {
    const cells = [...row.children];
    const questionCell = cells[0];
    const answerCell = cells[1];
    if (!questionCell) return;

    const heading = questionCell.querySelector('h1, h2, h3, h4, h5, h6');
    const questionText = (heading || questionCell).textContent.trim();
    if (!questionText) return;

    const itemId = `${blockId}-item-${index + 1}`;
    const buttonId = `${itemId}-button`;
    const panelId = `${itemId}-panel`;

    const item = document.createElement('div');
    item.className = 'accordion-item';

    const header = document.createElement('h3');
    header.className = 'accordion-header';

    const button = document.createElement('button');
    button.type = 'button';
    button.id = buttonId;
    button.className = 'accordion-button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', panelId);

    const title = document.createElement('span');
    title.className = 'accordion-title';
    title.textContent = questionText;

    const icon = document.createElement('span');
    icon.className = 'accordion-icon';
    icon.setAttribute('aria-hidden', 'true');

    button.append(title, icon);
    header.append(button);

    const panel = document.createElement('div');
    panel.id = panelId;
    panel.className = 'accordion-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-labelledby', buttonId);

    if (answerCell) {
      while (answerCell.firstChild) {
        panel.append(answerCell.firstChild);
      }
    }

    const buttonIndex = buttons.length;
    buttons.push(button);

    button.addEventListener('click', () => {
      toggleAccordionItem(button, panel);
    });

    button.addEventListener('keydown', (event) => {
      handleAccordionKeydown(event, buttons, buttonIndex);
    });

    item.append(header, panel);
    items.push(item);
  });

  block.replaceChildren(...items);
}
