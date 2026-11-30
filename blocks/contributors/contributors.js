const SOCIAL_NETWORKS = ['facebook', 'twitter', 'instagram'];

function decorateSocialLinks(container) {
  container.querySelectorAll('a').forEach((link) => {
    const name = link.textContent.trim().toLowerCase();
    if (SOCIAL_NETWORKS.includes(name)) link.classList.add(`social-${name}`);
    link.setAttribute('aria-label', link.title || link.textContent.trim());
  });
}

export default function decorate(block) {
  [...block.children].forEach((card) => {
    const [avatar, body] = [...card.children];
    if (avatar) avatar.className = 'contributors-avatar';
    if (body) {
      body.className = 'contributors-body';
      decorateSocialLinks(body);
    }
  });
}
