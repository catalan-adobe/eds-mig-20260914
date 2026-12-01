import {
  createOptimizedPicture,
  decorateIcons,
} from '../../scripts/aem.js';

const ICON_TOKEN_RE = /^:([a-z0-9-]+):$/i;

function resolveSocialIconName(link) {
  const iconSpan = link.querySelector('.icon');
  if (iconSpan) {
    const iconCls = [...iconSpan.classList].find((cls) => cls.startsWith('icon-'));
    if (iconCls) return iconCls.slice(5);
  }

  const rawText = link.textContent.trim();
  const tokenMatch = rawText.match(ICON_TOKEN_RE);
  if (tokenMatch) return tokenMatch[1].toLowerCase();

  const meta = `${link.title || ''} ${link.getAttribute('aria-label') || ''} ${link.getAttribute('href') || ''}`.toLowerCase();
  if (meta.includes('facebook')) return 'facebook';
  if (meta.includes('twitter') || meta.includes('x.com')) return 'twitter';
  if (meta.includes('insta')) return 'instagram';
  return '';
}

function buildSocialButton(srcLink, personName) {
  const btn = document.createElement('a');
  btn.className = 'contributors-social-btn';
  btn.href = srcLink.getAttribute('href') || '#';

  const iconName = resolveSocialIconName(srcLink);
  const platformLabel = srcLink.getAttribute('title')
    || srcLink.getAttribute('aria-label')
    || (iconName ? iconName.charAt(0).toUpperCase() + iconName.slice(1) : 'Social');

  btn.title = platformLabel;
  btn.setAttribute(
    'aria-label',
    personName ? `${personName} on ${platformLabel}` : `${platformLabel} Social Media`,
  );

  if (iconName && ['facebook', 'twitter', 'instagram'].includes(iconName)) {
    const glyph = document.createElement('span');
    glyph.className = `contributors-social-glyph wkndicon-${iconName}`;
    glyph.setAttribute('aria-hidden', 'true');
    btn.append(glyph);
  } else {
    const existingIcon = srcLink.querySelector('.icon');
    if (existingIcon) {
      btn.append(existingIcon.cloneNode(true));
    } else if (iconName) {
      const span = document.createElement('span');
      span.className = `icon icon-${iconName}`;
      btn.append(span);
      decorateIcons(btn);
    } else {
      btn.textContent = platformLabel;
    }
  }

  return btn;
}

function isSocialParagraph(p) {
  const links = [...p.querySelectorAll('a')];
  if (links.length === 0) return false;
  return links.every((a) => Boolean(resolveSocialIconName(a)));
}

export default function decorate(block) {
  const isByline = block.classList.contains('byline');
  const rows = [...block.querySelectorAll(':scope > div')];

  const ul = document.createElement('ul');
  ul.className = 'contributors-list';

  rows.forEach((row) => {
    const cols = [...row.children];
    const img = row.querySelector('picture img, img');
    const heading = row.querySelector('h1, h2, h3, h4, h5, h6');
    const personName = heading ? heading.textContent.trim() : (img?.alt || '').trim();

    const imgCol = cols.find((col) => col.querySelector('picture, img'));
    const textCol = cols.find((col) => col !== imgCol) || cols[cols.length - 1] || row;

    const li = document.createElement('li');
    li.className = 'contributors-item';

    // Avatar portrait
    if (img && img.src) {
      const avatarDiv = document.createElement('div');
      avatarDiv.className = 'contributors-avatar';
      avatarDiv.append(
        createOptimizedPicture(
          img.src,
          img.alt || personName || 'Contributor portrait',
          false,
          [{ width: isByline ? '240' : '400' }],
        ),
      );
      li.append(avatarDiv);
    }

    // Info container (Name + Role/Occupations)
    const infoDiv = document.createElement('div');
    infoDiv.className = 'contributors-info';

    if (personName) {
      const nameHeading = document.createElement('h3');
      nameHeading.className = 'contributors-name';
      nameHeading.textContent = personName;
      infoDiv.append(nameHeading);
    }

    const socialLinks = [];
    const roleTexts = [];

    // Unwrap button-wrapper links if decorateButtons ran on a single-icon paragraph
    const paragraphs = [...textCol.querySelectorAll('p')].filter(
      (p) => !p.querySelector('picture:not(.icon picture), img:not([data-icon-name])'),
    );

    paragraphs.forEach((p) => {
      if (isSocialParagraph(p)) {
        socialLinks.push(...p.querySelectorAll('a'));
      } else if (p.textContent.trim()) {
        roleTexts.push(p.textContent.trim());
      }
    });

    // Also handle direct :scope > a links if authored outside <p>
    textCol.querySelectorAll(':scope > a').forEach((a) => {
      if (resolveSocialIconName(a)) {
        socialLinks.push(a);
      }
    });

    if (roleTexts.length > 0) {
      const roleP = document.createElement('p');
      roleP.className = 'contributors-role';
      const joinedRoles = roleTexts.join(' | ');
      roleP.textContent = isByline
        ? joinedRoles.replace(/\s*\|\s*/g, ', ')
        : joinedRoles;
      infoDiv.append(roleP);
    }

    li.append(infoDiv);

    // Dark social icon buttons bar (#202020)
    if (socialLinks.length > 0) {
      const socialBar = document.createElement('div');
      socialBar.className = 'contributors-social';
      socialLinks.forEach((link) => {
        socialBar.append(buildSocialButton(link, personName));
      });
      li.append(socialBar);
    }

    if (li.children.length > 0) {
      ul.append(li);
    }
  });

  block.replaceChildren(ul);
}
