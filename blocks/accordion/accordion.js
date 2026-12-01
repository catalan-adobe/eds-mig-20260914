let accordionCounter = 0;

/**
 * Extracts question text from an authored question cell.
 * Guards against Helix wrapping content in `<p>`, headings, or links.
 * @param {Element} cell Authored question cell
 * @returns {string}
 */
function getQuestionText(cell) {
  if (!cell) return '';
  return cell.textContent.replace(/\s+/g, ' ').trim();
}

/**
 * Normalizes link wrappers inside answer bodies and marks external/prose links cleanly.
 * Guards against `:scope > a` and `:scope > p > a` Helix DOM quirks.
 * @param {Element} container Answer body container
 */
function normalizeAnswerContent(container) {
  container.querySelectorAll(':scope > a').forEach((directLink) => {
    const p = document.createElement('p');
    directLink.replaceWith(p);
    p.append(directLink);
  });

  container.querySelectorAll(':scope > p > a, a[href]').forEach((link) => {
    if (!link.title) {
      link.title = link.textContent.trim();
    }
  });
}

/**
 * Decorates the WKND FAQ accordion block with accessible ARIA buttons,
 * smooth expand/collapse animation, +/- toggle icons, and keyboard navigation.
 * @param {Element} block The accordion block element
 */
export default function decorate(block) {
  accordionCounter += 1;
  const blockUid = `accordion-${accordionCounter}`;
  const isSingleExpansion = block.classList.contains('single');
  const items = [];
  const triggers = [];

  [...block.children].forEach((row, index) => {
    const cells = [...row.children];
    if (cells.length === 0) return;

    const questionCell = cells[0];
    const answerCell = cells[1] || null;
    const questionText = getQuestionText(questionCell);
    if (!questionText) return;

    const itemUid = `${blockUid}-item-${index + 1}`;
    const buttonId = `${itemUid}-button`;
    const panelId = `${itemUid}-panel`;

    const item = document.createElement('div');
    item.className = 'accordion-item';

    const header = document.createElement('h3');
    header.className = 'accordion-header';

    const button = document.createElement('button');
    button.type = 'button';
    button.id = buttonId;
    button.className = 'accordion-trigger';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', panelId);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'accordion-title';
    titleSpan.textContent = questionText;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'accordion-icon';
    iconSpan.setAttribute('aria-hidden', 'true');

    button.append(titleSpan, iconSpan);
    header.append(button);

    const panel = document.createElement('div');
    panel.id = panelId;
    panel.className = 'accordion-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-labelledby', buttonId);
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;

    const panelInner = document.createElement('div');
    panelInner.className = 'accordion-panel-inner';

    const panelBody = document.createElement('div');
    panelBody.className = 'accordion-body';

    if (answerCell) {
      if (answerCell.children.length > 0) {
        while (answerCell.firstChild) {
          panelBody.append(answerCell.firstChild);
        }
      } else {
        const text = answerCell.textContent.trim();
        if (text) {
          const p = document.createElement('p');
          p.textContent = text;
          panelBody.append(p);
        }
      }
      normalizeAnswerContent(panelBody);
    }

    panelInner.append(panelBody);
    panel.append(panelInner);
    item.append(header, panel);

    items.push({ item, button, panel });
    triggers.push(button);
  });

  const setExpanded = (entry, expanded) => {
    entry.item.classList.toggle('is-open', expanded);
    entry.button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    entry.panel.setAttribute('aria-hidden', expanded ? 'false' : 'true');
    entry.panel.inert = !expanded;
  };

  items.forEach((entry, idx) => {
    entry.button.addEventListener('click', () => {
      const nextState = entry.button.getAttribute('aria-expanded') !== 'true';
      if (isSingleExpansion && nextState) {
        items.forEach((other) => {
          if (other !== entry) setExpanded(other, false);
        });
      }
      setExpanded(entry, nextState);
    });

    entry.button.addEventListener('keydown', (e) => {
      const total = triggers.length;
      if (!total) return;

      let targetIndex = -1;
      if (e.key === 'ArrowDown') {
        targetIndex = (idx + 1) % total;
      } else if (e.key === 'ArrowUp') {
        targetIndex = (idx - 1 + total) % total;
      } else if (e.key === 'Home') {
        targetIndex = 0;
      } else if (e.key === 'End') {
        targetIndex = total - 1;
      }

      if (targetIndex >= 0) {
        e.preventDefault();
        triggers[targetIndex].focus();
      }
    });
  });

  block.replaceChildren(...items.map((entry) => entry.item));
}
