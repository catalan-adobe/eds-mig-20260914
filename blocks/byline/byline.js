const SOCIAL_NETWORKS = ['facebook', 'twitter', 'instagram'];

function decorateSocialLinks(container) {
  container.querySelectorAll('a').forEach((link) => {
    const name = link.textContent.trim().toLowerCase();
    if (SOCIAL_NETWORKS.includes(name)) link.classList.add(`social-${name}`);
    link.setAttribute('aria-label', link.title || link.textContent.trim());
  });
}

export default function decorate(block) {
  const row = block.firstElementChild;
  if (!row) return;
  const [avatar, text, social] = [...row.children];

  const author = document.createElement('div');
  author.className = 'byline-author';
  if (avatar) {
    avatar.className = 'byline-avatar';
    author.append(avatar);
  }
  if (text) {
    text.className = 'byline-text';
    author.append(text);
  }
  row.replaceChildren(author);

  if (social) {
    social.className = 'byline-social';
    decorateSocialLinks(social);
    row.append(social);
  }
}
