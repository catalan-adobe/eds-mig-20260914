const TOKEN_ICON_MAP = {
  facebook: 'wkndicon-facebook',
  twitter: 'wkndicon-twitter',
  instagram: 'wkndicon-instagram',
  pinterest: 'wkndicon-social-share',
  share: 'wkndicon-share',
  'social-share': 'wkndicon-social-share',
  email: 'wkndicon-email',
};

function stripIconTokens(text) {
  return text.replace(/:[a-z0-9-]+:/gi, '').trim();
}

function resolveActionType(href, title, rawText) {
  const combined = `${href} ${title} ${rawText}`.toLowerCase();
  if (combined.includes('facebook')) return 'facebook';
  if (combined.includes('pinterest') || combined.includes('pin')) return 'pinterest';
  if (combined.includes('twitter') || combined.includes('x.com')) return 'twitter';
  if (combined.includes('copy') || combined.includes('link')) return 'copy';
  return 'share';
}

function resolveIconClass(actionType, existingIcon, rawText) {
  if (existingIcon) {
    const iconCls = [...existingIcon.classList].find((c) => c.startsWith('icon-'));
    const iconKey = iconCls ? iconCls.slice(5) : '';
    if (TOKEN_ICON_MAP[iconKey]) return TOKEN_ICON_MAP[iconKey];
  }

  const tokenMatch = rawText.match(/:([a-z0-9-]+):/i);
  if (tokenMatch && TOKEN_ICON_MAP[tokenMatch[1].toLowerCase()]) {
    return TOKEN_ICON_MAP[tokenMatch[1].toLowerCase()];
  }

  if (actionType === 'facebook') return 'wkndicon-facebook';
  if (actionType === 'twitter') return 'wkndicon-twitter';
  if (actionType === 'pinterest') return 'wkndicon-social-share';
  return 'wkndicon-share';
}

function buildShareIntentUrl(actionType) {
  const pageUrl = encodeURIComponent(window.location.href);
  const pageTitle = encodeURIComponent(document.title || '');

  if (actionType === 'facebook') {
    return `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;
  }
  if (actionType === 'pinterest') {
    const mediaEl = document.querySelector('meta[property="og:image"]');
    const mediaParam = mediaEl?.content ? `&media=${encodeURIComponent(mediaEl.content)}` : '';
    return `https://pinterest.com/pin/create/button/?url=${pageUrl}&description=${pageTitle}${mediaParam}`;
  }
  if (actionType === 'twitter') {
    return `https://twitter.com/intent/tweet?url=${pageUrl}&text=${pageTitle}`;
  }
  return '';
}

async function copyCurrentUrl(statusEl, triggerBtn) {
  const url = window.location.href;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.append(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    triggerBtn.classList.add('is-copied');
    statusEl.textContent = 'Link copied';
    window.setTimeout(() => {
      triggerBtn.classList.remove('is-copied');
      statusEl.textContent = '';
    }, 2200);
  } catch {
    statusEl.textContent = url;
  }
}

function createActionButton({
  actionType,
  iconClass,
  ariaLabel,
  statusEl,
}) {
  if (actionType === 'copy' || actionType === 'share') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `share-buttons-btn share-buttons-btn-${actionType}`;
    btn.title = ariaLabel;
    btn.setAttribute('aria-label', ariaLabel);

    const icon = document.createElement('span');
    icon.className = `share-buttons-icon ${iconClass}`;
    icon.setAttribute('aria-hidden', 'true');
    btn.append(icon);

    btn.addEventListener('click', async () => {
      if (actionType === 'share' && navigator.share) {
        try {
          await navigator.share({
            title: document.title,
            url: window.location.href,
          });
          return;
        } catch {
          // Fall back to copying the link when native share is dismissed or unavailable
        }
      }
      await copyCurrentUrl(statusEl, btn);
    });

    return btn;
  }

  const link = document.createElement('a');
  link.className = `share-buttons-btn share-buttons-btn-${actionType}`;
  link.href = buildShareIntentUrl(actionType);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.title = ariaLabel;
  link.setAttribute('aria-label', ariaLabel);

  const icon = document.createElement('span');
  icon.className = `share-buttons-icon ${iconClass}`;
  icon.setAttribute('aria-hidden', 'true');
  link.append(icon);

  return link;
}

/**
 * Decorates the WKND share-buttons block.
 * @param {Element} block The share-buttons block element
 */
export default function decorate(block) {
  const authoredHeading = block.querySelector('h1, h2, h3, h4, h5, h6');
  const headingText = authoredHeading
    ? authoredHeading.textContent.trim()
    : 'SHARE THIS STORY';

  const heading = document.createElement('h5');
  heading.className = 'share-buttons-heading';
  heading.textContent = headingText;

  const list = document.createElement('div');
  list.className = 'share-buttons-list';

  const statusEl = document.createElement('span');
  statusEl.className = 'share-buttons-status';
  statusEl.setAttribute('role', 'status');
  statusEl.setAttribute('aria-live', 'polite');

  const authoredLinks = [...block.querySelectorAll('a[href]')];
  let hasCopyAction = false;

  if (authoredLinks.length) {
    authoredLinks.forEach((a) => {
      const href = a.getAttribute('href') || '';
      const rawText = a.textContent.trim();
      const title = a.getAttribute('title') || stripIconTokens(rawText) || 'Share';
      const actionType = resolveActionType(href, title, rawText);
      if (actionType === 'copy' || actionType === 'share') hasCopyAction = true;

      const existingIcon = a.querySelector('.icon');
      const iconClass = resolveIconClass(actionType, existingIcon, rawText);

      list.append(
        createActionButton({
          actionType,
          iconClass,
          ariaLabel: title,
          statusEl,
        }),
      );
    });
  } else {
    [
      { actionType: 'facebook', iconClass: 'wkndicon-facebook', ariaLabel: 'Share on Facebook' },
      { actionType: 'pinterest', iconClass: 'wkndicon-social-share', ariaLabel: 'Pin on Pinterest' },
    ].forEach((cfg) => {
      list.append(createActionButton({ ...cfg, statusEl }));
    });
  }

  if (!hasCopyAction) {
    list.append(
      createActionButton({
        actionType: 'copy',
        iconClass: 'wkndicon-share',
        ariaLabel: 'Copy link',
        statusEl,
      }),
    );
  }

  block.replaceChildren(heading, list, statusEl);
}
