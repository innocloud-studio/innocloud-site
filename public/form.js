// Progressive enhancement: sync ARIA error states with native :user-invalid
// and submit inquiries cleanly to /api/contact when the Worker endpoint is enabled.
const form = document.querySelector('#contact-form');
const statusEl = document.querySelector('#form-status');

if (form) {
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);
  let announceTimer;

  const syncAria = (el, announce = false) => {
    if (!el?.matches?.('input, select, textarea')) return;
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    linkError(el, invalid);

    if (invalid && announce && el.dataset.error) {
      const errNode = document.getElementById(el.dataset.error);
      if (errNode) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
        announceTimer = setTimeout(() => {
          announcer.textContent = errNode.textContent.trim();
        }, 400);
      }
    }
  };

  form.querySelectorAll('input, select, textarea').forEach((el) => {
    el.setAttribute('aria-invalid', 'false');
  });

  form.addEventListener('blur', (e) => syncAria(e.target, true), true);
  form.addEventListener('input', (e) => {
    if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(':invalid');
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (!el.validity.valid) el.classList.add('user-invalid-fallback');
        syncAria(el);
      });
      if (firstInvalid) firstInvalid.focus();
      if (statusEl) statusEl.textContent = 'Please fix the highlighted fields above.';
      return;
    }

    if (statusEl) statusEl.textContent = 'Sending your inquiry...';
    const payload = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      if (statusEl) statusEl.textContent = 'Thanks! Your message has been sent.';
    } catch {
      if (statusEl) {
        statusEl.textContent =
          'Contact endpoint is not enabled yet. Email zeke@innocloud.com directly in the meantime.';
      }
    }
  });
}
