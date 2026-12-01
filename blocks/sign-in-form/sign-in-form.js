import { readBlockConfig } from '../../scripts/aem.js';
import { syncAuthState } from '../../scripts/scripts.js';

function closeActiveModal() {
  const modal = document.getElementById('wknd-modal');
  if (!modal) return;
  modal.style.opacity = '0';
  modal.style.transition = 'opacity 0.2s ease';
  setTimeout(() => {
    modal.remove();
    document.dispatchEvent(new CustomEvent('wknd-auth-change'));
  }, 200);
}

export default function decorate(block) {
  const cfg = readBlockConfig(block);
  const mode = cfg.mode || 'sign-in';
  const title = cfg.title || (mode === 'sign-out' ? 'Sign Out' : 'Sign In');
  const subtitle = cfg.subtitle || '';
  const message = cfg.message || '';
  const forgot = cfg.forgot || 'FORGOT YOUR PASSWORD?';
  const submitLabel = cfg.submit || (mode === 'sign-out' ? 'YES, SIGN ME OUT' : 'SIGN IN');

  block.textContent = '';

  const card = document.createElement('div');
  card.className = 'sign-in-form-card';

  const h1 = document.createElement('h1');
  h1.className = 'title-underline';
  h1.textContent = title;
  card.append(h1);

  if (subtitle) {
    const h3 = document.createElement('h3');
    h3.textContent = subtitle;
    card.append(h3);
  }

  const form = document.createElement('form');
  form.className = 'sign-in-form-element';
  form.noValidate = true;

  if (mode === 'sign-in') {
    const userWrap = document.createElement('div');
    userWrap.className = 'sign-in-form-field';
    const userInput = document.createElement('input');
    userInput.type = 'text';
    userInput.name = 'j_username';
    userInput.placeholder = 'USERNAME';
    userInput.setAttribute('aria-label', 'USERNAME');
    userWrap.append(userInput);

    const passWrap = document.createElement('div');
    passWrap.className = 'sign-in-form-field';
    const passInput = document.createElement('input');
    passInput.type = 'password';
    passInput.name = 'j_password';
    passInput.placeholder = 'PASSWORD';
    passInput.setAttribute('aria-label', 'PASSWORD');
    passWrap.append(passInput);

    const forgotP = document.createElement('p');
    forgotP.className = 'sign-in-form-forgot';
    const forgotA = document.createElement('a');
    forgotA.href = '#';
    forgotA.textContent = forgot;
    forgotA.addEventListener('click', (e) => e.preventDefault());
    forgotP.append(forgotA);

    const btnWrap = document.createElement('div');
    btnWrap.className = 'sign-in-form-actions';
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'sign-in-form-submit';
    submitBtn.textContent = submitLabel;
    btnWrap.append(submitBtn);

    form.append(userWrap, passWrap, forgotP, btnWrap);
    card.append(form);

    const hrWrap = document.createElement('div');
    hrWrap.className = 'sign-in-form-separator';
    hrWrap.append(document.createElement('hr'));
    card.append(hrWrap);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const uname = userInput.value.trim();
      if (!uname) {
        userInput.classList.add('input-error');
        passInput.classList.add('input-error');
        return;
      }
      try {
        sessionStorage.setItem('wknd-user', uname);
      } catch {
        // Ignore storage error.
      }
      syncAuthState();
      closeActiveModal();
    });
  } else {
    if (message) {
      const msgDiv = document.createElement('div');
      msgDiv.className = 'sign-in-form-message';
      const p1 = document.createElement('p');
      p1.textContent = message;
      const p2 = document.createElement('p');
      p2.innerHTML = '&nbsp;';
      const p3 = document.createElement('p');
      p3.innerHTML = '&nbsp;';
      msgDiv.append(p1, p2, p3);
      card.append(msgDiv);
    }

    const hrWrap = document.createElement('div');
    hrWrap.className = 'sign-in-form-separator';
    hrWrap.append(document.createElement('hr'));
    card.append(hrWrap);

    const btnWrap = document.createElement('div');
    btnWrap.className = 'sign-in-form-actions';
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'sign-in-form-submit';
    submitBtn.textContent = submitLabel;
    btnWrap.append(submitBtn);
    form.append(btnWrap);
    card.append(form);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        sessionStorage.removeItem('wknd-user');
      } catch {
        // Ignore storage error.
      }
      syncAuthState();
      closeActiveModal();
    });
  }

  block.append(card);
}
