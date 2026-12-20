// Progressive enhancement for the project inquiry form. (public/studio.js is the other script of our own.)
// Without it the form still posts to /api/contact, and the Worker redirects back to
// /contact#sent, #not-sent or #invalid.
const form = document.querySelector('#contact-form');

if (form) {
  const status = document.querySelector('#form-status');
  const fallback = document.querySelector('#form-fallback');
  const mailto = document.querySelector('#form-mailto');
  const button = form.querySelector('button[type="submit"]');
  const slot = form.querySelector('.turnstile-slot');
  const fields = [...form.querySelectorAll('#name, #email, #business, #projectType, #message')];
  const address = mailto.getAttribute('href').slice('mailto:'.length);
  // The same shape the Worker accepts; the browser's own email check allows "a@b".
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  form.noValidate = true;

  const isValid = (el) => {
    const value = el.value.trim();
    if (el.required && value.length < Math.max(el.minLength, 1)) return false;
    if (el.type === 'email') return EMAIL.test(value);
    return true;
  };

  const mark = (el, invalid) => {
    const error = document.getElementById(`${el.id}-error`);
    if (!error) return;
    el.setAttribute('aria-invalid', String(invalid));
    if (invalid) el.setAttribute('aria-describedby', error.id);
    else el.removeAttribute('aria-describedby');
  };

  form.addEventListener('focusout', (event) => {
    const el = event.target;
    if (fields.includes(el) && el.value !== '') mark(el, !isValid(el));
  });

  form.addEventListener('input', (event) => {
    const el = event.target;
    if (el.getAttribute('aria-invalid') === 'true' && isValid(el)) mark(el, false);
  });

  // Turnstile is third-party script, so it waits until someone actually starts the form.
  if (slot) {
    form.addEventListener(
      'focusin',
      () => {
        window.onTurnstileLoad = () => window.turnstile.render(slot, { sitekey: slot.dataset.sitekey });
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad';
        script.async = true;
        document.head.append(script);
      },
      { once: true },
    );
  }

  /** Keeps what the person typed: a ready-made email they can send themselves. */
  const offerEmail = (data) => {
    const type = form.querySelector('#projectType').selectedOptions[0].textContent;
    const lines = [data.message, '', `Name: ${data.name}`, `Email: ${data.email}`];
    if (data.business) lines.push(`Organization / website: ${data.business}`);
    lines.push(`Project type: ${type}`);
    const subject = `Project inquiry from ${data.name}`;
    mailto.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
    fallback.hidden = false;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const invalid = fields.filter((el) => !isValid(el));
    fields.forEach((el) => mark(el, invalid.includes(el)));
    if (invalid.length > 0) {
      invalid[0].focus();
      status.textContent = 'Please fix the highlighted fields.';
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    button.disabled = true;
    fallback.hidden = true;
    status.textContent = 'Sending your inquiry…';
    try {
      const response = await fetch(form.getAttribute('action'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        // The Worker gives up on its own calls after 8 seconds each (worker/http.ts); this outlasts both, so a hung
        // request ends in the message and ready-made email below instead of a button that stays disabled.
        ...(typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(20000) } : {}),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok) {
        form.reset();
        status.textContent = `Thanks. Your message is on its way to ${address}.`;
      } else {
        for (const name of result.fields ?? []) {
          const el = form.querySelector(`#${CSS.escape(name)}`);
          if (el) mark(el, true);
        }
        status.textContent = result.message ?? `Your message was not sent. Please email ${address}.`;
        offerEmail(data);
      }
    } catch {
      status.textContent = `Your message was not sent. Check your connection, or email ${address}.`;
      offerEmail(data);
    } finally {
      button.disabled = false;
      // A Turnstile token works once.
      window.turnstile?.reset();
    }
  });
}
