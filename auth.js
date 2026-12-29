/* Auth — the account layer for this demo site.

   Accounts, the session and each user's own data live in localStorage.
   Passwords are hashed with SHA-256 through SubtleCrypto and never stored in
   clear. This is a front-end demo, not real security: anyone who opens the
   browser's dev tools can read and change everything stored here. */

const Auth = (() => {
  'use strict';

  const SITE = 'matjar';
  const APP = 'Matjar';
  const HOME = '#/';
  const DEMO_USERS = [{"name": "Nour Adel", "email": "nour@matjar.app", "password": "nour1234", "joined": "2025-11-08T09:00:00.000Z"}, {"name": "Hana Fathy", "email": "hana@matjar.app", "password": "hana1234", "joined": "2026-01-22T09:00:00.000Z"}, {"name": "Omar Selim", "email": "omar@matjar.app", "password": "omar1234", "joined": "2026-03-14T09:00:00.000Z"}, {"name": "Yara Kamal", "email": "yara@matjar.app", "password": "yara1234", "joined": "2026-05-02T09:00:00.000Z"}, {"name": "Tarek Mostafa", "email": "tarek@matjar.app", "password": "tarek1234", "joined": "2026-07-19T09:00:00.000Z"}, {"name": "Salma Nabil", "email": "salma@matjar.app", "password": "salma1234", "joined": "2026-09-27T09:00:00.000Z"}];
  const DEMO = DEMO_USERS[0];
  const EXTRA_LINKS = [{"href": "#/orders", "label": "My orders"}];

  const USERS_KEY = SITE + '.auth.v1';
  const SESSION_KEY = SITE + '.session.v1';
  const AUTH_PAGES = ['signin', 'signup', 'forgot', 'account'];

  let store = { users: [], seeded: false };
  let user = null;
  const listeners = [];

  /* ---------- Storage ---------- */

  function readStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(USERS_KEY) || 'null');
      if (raw && Array.isArray(raw.users)) return { users: raw.users, seeded: !!raw.seeded };
    } catch (err) {
      console.warn('Could not read saved accounts', err);
    }
    return { users: [], seeded: false };
  }

  function writeStore() {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(store));
    } catch (err) {
      console.warn('Could not save accounts', err);
    }
  }

  function readSession() {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const saved = JSON.parse(raw);
      return saved && saved.userId ? saved.userId : null;
    } catch (err) {
      return null;
    }
  }

  function saveSession(userId, remember) {
    const payload = JSON.stringify({ userId: userId, at: Date.now() });
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    try {
      (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, payload);
    } catch (err) {
      console.warn('Could not save the session', err);
    }
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  /* ---------- Hashing ---------- */

  function toHex(buffer) {
    return Array.prototype.map.call(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');
  }

  function randomSalt() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return toHex(bytes.buffer);
  }

  async function hashPassword(password, salt) {
    const input = salt + ':' + password + ':' + SITE;
    if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
      const data = new TextEncoder().encode(input);
      return 'sha256:' + toHex(await window.crypto.subtle.digest('SHA-256', data));
    }
    /* A page opened from a plain-http origin has no SubtleCrypto. This keeps the
       demo usable there; it is a stand-in, not a secure hash. */
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) { h ^= input.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'fallback:' + (h >>> 0).toString(16) + ':' + input.length;
  }

  function newId() {
    return 'u-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /* ---------- Users and session ---------- */

  function normaliseEmail(value) {
    return String(value || '').trim().toLowerCase();
  }

  function findByEmail(email) {
    const key = normaliseEmail(email);
    return store.users.find(u => u.email === key) || null;
  }

  function publicUser(record) {
    return record ? { id: record.id, name: record.name, email: record.email, createdAt: record.createdAt } : null;
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return parts.map(p => p.charAt(0).toUpperCase()).join('') || '?';
  }

  function notify() {
    renderHeader();
    listeners.forEach(fn => {
      try { fn(publicUser(user)); } catch (err) { console.warn('Auth listener failed', err); }
    });
  }

  /* ---------- Public actions ---------- */

  async function signIn(email, password, remember) {
    const record = findByEmail(email);
    if (!record) return { ok: false, error: 'Email or password is not right.' };
    const hash = await hashPassword(password, record.salt);
    if (hash !== record.hash) return { ok: false, error: 'Email or password is not right.' };
    saveSession(record.id, remember);
    user = record;
    notify();
    return { ok: true, user: publicUser(record) };
  }

  async function signUp(values) {
    const email = normaliseEmail(values.email);
    if (findByEmail(email)) {
      return { ok: false, error: 'An account with that email already exists. Sign in instead.' };
    }
    const salt = randomSalt();
    const record = {
      id: newId(),
      name: String(values.name || '').trim(),
      email: email,
      salt: salt,
      hash: await hashPassword(values.password, salt),
      createdAt: new Date().toISOString()
    };
    store.users.push(record);
    writeStore();
    saveSession(record.id, values.remember !== false);
    user = record;
    notify();
    return { ok: true, user: publicUser(record) };
  }

  function signOut() {
    clearSession();
    user = null;
    notify();
  }

  function rename(name) {
    if (!user) return { ok: false, error: 'You are not signed in.' };
    const clean = String(name || '').trim();
    if (clean.length < 2) return { ok: false, error: 'Use at least 2 characters for your name.' };
    user.name = clean;
    writeStore();
    notify();
    return { ok: true };
  }

  async function changePassword(currentPassword, nextPassword) {
    if (!user) return { ok: false, error: 'You are not signed in.' };
    const current = await hashPassword(currentPassword, user.salt);
    if (current !== user.hash) return { ok: false, error: 'Your current password is not right.' };
    const salt = randomSalt();
    user.salt = salt;
    user.hash = await hashPassword(nextPassword, salt);
    writeStore();
    return { ok: true };
  }

  function requestReset(email) {
    /* Demo only: nothing is sent. Always answers the same way, so the page
       never reveals whether an address has an account. */
    return { ok: true, email: normaliseEmail(email) };
  }

  function dataKey(base) {
    return user ? base + '.u.' + user.id : base;
  }

  function go(hash) {
    if (location.hash === hash) return;
    location.hash = hash;
  }

  function guard(hash) {
    if (user) return true;
    go('#/signin?next=' + encodeURIComponent(hash || HOME));
    return false;
  }

  /* ---------- Validation ---------- */

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

  function emailError(value) {
    const v = String(value || '').trim();
    if (!v) return 'Enter your email address.';
    if (!EMAIL_RE.test(v)) return 'That does not look like an email address.';
    return '';
  }

  function passwordError(value) {
    const v = String(value || '');
    if (!v) return 'Enter a password.';
    if (v.length < 8) return 'Use at least 8 characters.';
    return '';
  }

  function strength(password) {
    const v = String(password || '');
    let score = 0;
    if (v.length >= 8) score++;
    if (v.length >= 12) score++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;
    if (/\d/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v)) score++;
    if (!v) return { score: 0, label: 'Empty', hint: 'Use 8 or more characters, with a letter and a number.' };
    if (v.length < 8) return { score: 1, label: 'Too short', hint: 'Add a few more characters: 8 is the minimum.' };
    const labels = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    return {
      score: Math.min(score, 5),
      label: labels[Math.min(score, 4)],
      hint: score >= 4 ? 'Good password for a demo.' : 'Mix in capitals, a number or a symbol to make it stronger.'
    };
  }

  /* ---------- Header ---------- */

  function headerMarkup() {
    if (!user) {
      return '<a class="acct-signin" href="#/signin">Sign in</a>';
    }
    const links = EXTRA_LINKS.map(l => '<a href="' + l.href + '">' + l.label + '</a>').join('');
    return [
      '<div class="acct" data-acct>',
      '  <button class="acct-btn" type="button" data-acct-toggle aria-expanded="false" aria-haspopup="true" aria-controls="acctMenu">',
      '    <span class="acct-avatar" aria-hidden="true">' + initials(user.name) + '</span>',
      '    <span class="acct-name">' + escapeHtml(user.name) + '</span>',
      '    <svg class="acct-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
      '  </button>',
      '  <div class="acct-menu" id="acctMenu" data-acct-menu hidden>',
      '    <p class="acct-menu-head"><span>' + escapeHtml(user.name) + '</span><span>' + escapeHtml(user.email) + '</span></p>',
      links,
      '    <a href="#/account">Account settings</a>',
      '    <button type="button" data-auth="signout">Sign out</button>',
      '  </div>',
      '</div>'
    ].join('');
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function renderHeader() {
    document.querySelectorAll('[data-auth-slot]').forEach(slot => { slot.innerHTML = headerMarkup(); });
  }

  function toast(message) {
    let host = document.getElementById('authToast');
    if (!host) {
      host = document.createElement('p');
      host.id = 'authToast';
      host.className = 'auth-toast';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    host.textContent = message;
    host.dataset.show = 'true';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { host.dataset.show = 'false'; }, 2600);
  }

  function greeting() {
    if (!user) return '';
    return 'Welcome back, ' + String(user.name).split(' ')[0];
  }

  function accounts() {
    return store.users.map(publicUser);
  }

  function demoAccounts() {
    return store.users.filter(u => u.id.indexOf('demo-') === 0).map(publicUser);
  }

  function closeMenu() {
    document.querySelectorAll('[data-acct-menu]').forEach(menu => { menu.hidden = true; });
    document.querySelectorAll('[data-acct-toggle]').forEach(btn => { btn.setAttribute('aria-expanded', 'false'); });
  }

  /* ---------- Auth pages ---------- */

  function authRoot() { return document.getElementById('authView'); }
  function appRoot() { return document.querySelector('[data-app-root]'); }

  function fieldError(input, message) {
    const box = document.getElementById(input.id + '-error');
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (box) { box.hidden = false; box.textContent = message; }
    } else {
      input.removeAttribute('aria-invalid');
      if (box) { box.hidden = true; box.textContent = ''; }
    }
    return !message;
  }

  function formError(formId, message) {
    const box = document.getElementById(formId + '-error');
    if (!box) return;
    box.hidden = !message;
    box.textContent = message || '';
  }

  function passwordField(id, label, autocomplete, hint) {
    return [
      '<div class="field">',
      '  <label for="' + id + '">' + label + '</label>',
      '  <div class="pw-wrap">',
      '    <input id="' + id + '" name="' + id + '" type="password" autocomplete="' + autocomplete + '" required>',
      '    <button class="pw-toggle" type="button" data-pw="' + id + '" aria-pressed="false">Show</button>',
      '  </div>',
      hint || '',
      '  <p class="field-error" id="' + id + '-error" hidden></p>',
      '</div>'
    ].join('');
  }

  function pageShell(kicker, title, lede, body) {
    return [
      '<div class="auth-card">',
      '  <p class="auth-brand"><span class="auth-branddot" aria-hidden="true"></span>' + APP + '</p>',
      '  <p class="auth-kicker">' + kicker + '</p>',
      '  <h1>' + title + '</h1>',
      '  <p class="auth-lede">' + lede + '</p>',
      body,
      '</div>'
    ].join('');
  }

  function demoList() {
    const rows = DEMO_USERS.map(p => '<li><span class="demo-name">' + escapeHtml(p.name) + '</span><span class="demo-creds"><code>' + escapeHtml(p.email) + '</code><code>' + escapeHtml(p.password) + '</code></span></li>').join('');
    return '<div class="auth-demo"><p class="demo-title">Demo accounts, all seeded with their own history</p><ul class="demo-list">' + rows + '</ul></div>';
  }

  function signInPage(params) {
    return pageShell('Sign in', 'Welcome back', 'Sign in to ' + APP + '.',
      [
        '<form id="signinForm" novalidate>',
        '  <div class="field">',
        '    <label for="si-email">Email</label>',
        '    <input id="si-email" name="email" type="email" autocomplete="username" value="' + escapeHtml(DEMO.email) + '" required>',
        '    <p class="field-error" id="si-email-error" hidden></p>',
        '  </div>',
        passwordField('si-password', 'Password', 'current-password'),
        '  <div class="auth-row">',
        '    <label class="check"><input type="checkbox" id="si-remember" checked> Remember me</label>',
        '    <a class="auth-link" href="#/forgot">Forgot password?</a>',
        '  </div>',
        '  <p class="form-error" id="signinForm-error" role="alert" hidden></p>',
        '  <button class="btn btn-primary btn-block" type="submit">Sign in</button>',
        '</form>',
        '<p class="auth-alt">New here? <a class="auth-link" href="#/signup">Create an account</a></p>',
        demoList()
      ].join('')
    );
  }

  function signUpPage() {
    return pageShell('Create an account', 'Start an account', 'One account keeps your own data on this device.',
      [
        '<form id="signupForm" novalidate>',
        '  <div class="field">',
        '    <label for="su-name">Name</label>',
        '    <input id="su-name" name="name" autocomplete="name" required>',
        '    <p class="field-error" id="su-name-error" hidden></p>',
        '  </div>',
        '  <div class="field">',
        '    <label for="su-email">Email</label>',
        '    <input id="su-email" name="email" type="email" autocomplete="username" required>',
        '    <p class="field-error" id="su-email-error" hidden></p>',
        '  </div>',
        passwordField('su-password', 'Password', 'new-password',
          '<div class="pw-meter" aria-hidden="true"><span id="su-meter"></span></div><p class="pw-hint" id="su-hint">Use 8 or more characters, with a letter and a number.</p>'),
        passwordField('su-confirm', 'Confirm password', 'new-password'),
        '  <label class="check check-block"><input type="checkbox" id="su-terms"> I accept the terms of this demo.</label>',
        '  <p class="field-error" id="su-terms-error" hidden></p>',
        '  <p class="form-error" id="signupForm-error" role="alert" hidden></p>',
        '  <button class="btn btn-primary btn-block" type="submit">Create account</button>',
        '</form>',
        '<p class="auth-alt">Already have an account? <a class="auth-link" href="#/signin">Sign in</a></p>'
      ].join('')
    );
  }

  function forgotPage() {
    return pageShell('Password reset', 'Forgot your password?', 'Type the email you signed up with.',
      [
        '<form id="forgotForm" novalidate>',
        '  <div class="field">',
        '    <label for="fp-email">Email</label>',
        '    <input id="fp-email" name="email" type="email" autocomplete="username" required>',
        '    <p class="field-error" id="fp-email-error" hidden></p>',
        '  </div>',
        '  <button class="btn btn-primary btn-block" type="submit">Send reset link</button>',
        '</form>',
        '<div id="forgotDone" hidden>',
        '  <div class="auth-done">',
        '    <h2>Check your inbox</h2>',
        '    <p>If that address has an account, we sent it a link to reset the password.</p>',
        '  </div>',
        '  <a class="btn btn-block" href="#/signin">Back to sign in</a>',
        '</div>',
        '<p class="auth-demo">This is a demo: no email is actually sent.</p>',
        '<p class="auth-alt"><a class="auth-link" href="#/signin">Back to sign in</a></p>'
      ].join('')
    );
  }

  function accountPage() {
    return pageShell('Your account', 'Account settings', 'Signed in as <strong>' + escapeHtml(user.email) + '</strong>.',
      [
        '<form id="accNameForm" novalidate>',
        '  <div class="field">',
        '    <label for="ac-name">Display name</label>',
        '    <input id="ac-name" name="name" autocomplete="name" value="' + escapeHtml(user.name) + '" required>',
        '    <p class="field-error" id="ac-name-error" hidden></p>',
        '  </div>',
        '  <p class="form-error" id="accNameForm-error" role="alert" hidden></p>',
        '  <p class="form-ok" id="accNameForm-ok" role="status" hidden>Name saved.</p>',
        '  <button class="btn" type="submit">Save name</button>',
        '</form>',
        '<hr class="auth-rule">',
        '<h2 class="auth-sub">Change password</h2>',
        '<form id="accPassForm" novalidate>',
        passwordField('ac-current', 'Current password', 'current-password'),
        passwordField('ac-next', 'New password', 'new-password',
          '<div class="pw-meter" aria-hidden="true"><span id="ac-meter"></span></div><p class="pw-hint" id="ac-hint">Use 8 or more characters, with a letter and a number.</p>'),
        passwordField('ac-confirm', 'Confirm new password', 'new-password'),
        '  <p class="form-error" id="accPassForm-error" role="alert" hidden></p>',
        '  <p class="form-ok" id="accPassForm-ok" role="status" hidden>Password changed.</p>',
        '  <button class="btn" type="submit">Change password</button>',
        '</form>',
        '<hr class="auth-rule">',
        '<p class="auth-alt">Member since ' + new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '.</p>',
        '<button class="btn btn-block" type="button" data-auth="signout">Sign out</button>'
      ].join('')
    );
  }

  /* ---------- Page wiring ---------- */

  function wireToggles(root) {
    root.querySelectorAll('[data-pw]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.pw);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(show));
        btn.textContent = show ? 'Hide' : 'Show';
      });
    });
  }

  function wireMeter(inputId, meterId, hintId) {
    const input = document.getElementById(inputId);
    const meter = document.getElementById(meterId);
    const hint = document.getElementById(hintId);
    if (!input) return;
    const paint = () => {
      const s = strength(input.value);
      if (meter) {
        meter.style.width = (s.score * 20) + '%';
        meter.dataset.score = String(s.score);
      }
      if (hint) hint.textContent = input.value ? s.label + '. ' + s.hint : 'Use 8 or more characters, with a letter and a number.';
    };
    input.addEventListener('input', paint);
    paint();
  }

  function finish(next) {
    const target = next || HOME;
    if (location.hash === target) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = target;
  }

  function wireSignIn(next) {
    const form = document.getElementById('signinForm');
    const email = document.getElementById('si-email');
    const pass = document.getElementById('si-password');
    const button = form.querySelector('button[type="submit"]');
    email.addEventListener('blur', () => fieldError(email, email.value ? emailError(email.value) : ''));
    pass.addEventListener('blur', () => fieldError(pass, pass.value ? '' : 'Enter your password.'));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      formError('signinForm', '');
      const badEmail = fieldError(email, emailError(email.value));
      const badPass = fieldError(pass, pass.value ? '' : 'Enter your password.');
      if (!badEmail) { email.focus(); return; }
      if (!badPass) { pass.focus(); return; }
      button.disabled = true;
      button.textContent = 'Signing in…';
      const result = await signIn(email.value, pass.value, document.getElementById('si-remember').checked);
      button.disabled = false;
      button.textContent = 'Sign in';
      if (!result.ok) {
        formError('signinForm', result.error);
        pass.value = '';
        pass.focus();
        return;
      }
      toast('Signed in as ' + result.user.name);
      finish(next);
    });
  }

  function wireSignUp() {
    const form = document.getElementById('signupForm');
    const name = document.getElementById('su-name');
    const email = document.getElementById('su-email');
    const pass = document.getElementById('su-password');
    const confirm = document.getElementById('su-confirm');
    const terms = document.getElementById('su-terms');
    const button = form.querySelector('button[type="submit"]');
    wireMeter('su-password', 'su-meter', 'su-hint');

    const checkConfirm = () => fieldError(confirm, confirm.value === pass.value ? '' : 'The two passwords are not the same.');
    pass.addEventListener('blur', () => fieldError(pass, passwordError(pass.value)));
    confirm.addEventListener('blur', () => { if (confirm.value) checkConfirm(); });
    email.addEventListener('blur', () => fieldError(email, email.value ? emailError(email.value) : ''));
    name.addEventListener('blur', () => fieldError(name, name.value.trim().length >= 2 ? '' : 'Enter your name.'));

    form.addEventListener('submit', async event => {
      event.preventDefault();
      formError('signupForm', '');
      let firstBad = null;
      if (!fieldError(name, name.value.trim().length >= 2 ? '' : 'Enter your name.')) firstBad = firstBad || name;
      if (!fieldError(email, emailError(email.value))) firstBad = firstBad || email;
      if (!fieldError(pass, passwordError(pass.value))) firstBad = firstBad || pass;
      if (!fieldError(confirm, confirm.value === pass.value ? '' : 'The two passwords are not the same.')) firstBad = firstBad || confirm;
      const termsBox = document.getElementById('su-terms-error');
      if (!terms.checked) {
        termsBox.hidden = false;
        termsBox.textContent = 'Please accept the terms to continue.';
        firstBad = firstBad || terms;
      } else {
        termsBox.hidden = true;
        termsBox.textContent = '';
      }
      if (firstBad) { firstBad.focus(); return; }

      button.disabled = true;
      button.textContent = 'Creating account…';
      const result = await signUp({ name: name.value, email: email.value, password: pass.value, remember: true });
      button.disabled = false;
      button.textContent = 'Create account';
      if (!result.ok) { formError('signupForm', result.error); email.focus(); return; }
      toast('Welcome, ' + result.user.name.split(' ')[0]);
      finish(HOME);
    });
  }

  function wireForgot() {
    const form = document.getElementById('forgotForm');
    const email = document.getElementById('fp-email');
    email.addEventListener('blur', () => fieldError(email, email.value ? emailError(email.value) : ''));
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!fieldError(email, emailError(email.value))) { email.focus(); return; }
      requestReset(email.value);
      form.hidden = true;
      const done = document.getElementById('forgotDone');
      done.hidden = false;
      const heading = done.querySelector('h2');
      if (heading) heading.focus ? heading.setAttribute('tabindex', '-1') : null;
      if (heading) heading.focus();
    });
  }

  function wireAccount() {
    const nameForm = document.getElementById('accNameForm');
    const nameInput = document.getElementById('ac-name');
    nameForm.addEventListener('submit', event => {
      event.preventDefault();
      const okBox = document.getElementById('accNameForm-ok');
      okBox.hidden = true;
      formError('accNameForm', '');
      if (!fieldError(nameInput, nameInput.value.trim().length >= 2 ? '' : 'Enter at least 2 characters.')) return;
      const result = rename(nameInput.value);
      if (!result.ok) { formError('accNameForm', result.error); return; }
      okBox.hidden = false;
      toast('Name saved');
    });

    const passForm = document.getElementById('accPassForm');
    const current = document.getElementById('ac-current');
    const next = document.getElementById('ac-next');
    const confirm = document.getElementById('ac-confirm');
    const button = passForm.querySelector('button[type="submit"]');
    wireMeter('ac-next', 'ac-meter', 'ac-hint');
    passForm.addEventListener('submit', async event => {
      event.preventDefault();
      formError('accPassForm', '');
      document.getElementById('accPassForm-ok').hidden = true;
      let firstBad = null;
      if (!fieldError(current, current.value ? '' : 'Enter your current password.')) firstBad = current;
      if (!fieldError(next, passwordError(next.value))) firstBad = firstBad || next;
      if (!fieldError(confirm, confirm.value === next.value ? '' : 'The two passwords are not the same.')) firstBad = firstBad || confirm;
      if (firstBad) { firstBad.focus(); return; }
      button.disabled = true;
      button.textContent = 'Saving…';
      const result = await changePassword(current.value, next.value);
      button.disabled = false;
      button.textContent = 'Change password';
      if (!result.ok) { formError('accPassForm', result.error); current.focus(); return; }
      passForm.reset();
      document.getElementById('accPassForm-ok').hidden = false;
      toast('Password changed');
    });
  }

  /* ---------- Routing ---------- */

  function hidePages() {
    const root = authRoot();
    if (root && !root.hidden) {
      root.hidden = true;
      root.innerHTML = '';
    }
    const app = appRoot();
    if (app && app.hidden) app.hidden = false;
  }

  function showPage(name, params) {
    const root = authRoot();
    const app = appRoot();
    if (!root) return;
    const next = params ? params.get('next') || '' : '';
    root.innerHTML = name === 'signin' ? signInPage(params)
      : name === 'signup' ? signUpPage()
      : name === 'forgot' ? forgotPage()
      : accountPage();
    root.hidden = false;
    if (app) app.hidden = true;
    if (name === 'signin') { wireSignIn(next); wireToggles(root); }
    if (name === 'signup') { wireSignUp(); wireToggles(root); }
    if (name === 'forgot') { wireForgot(); }
    if (name === 'account') { wireAccount(); wireToggles(root); }
    document.title = { signin: 'Sign in', signup: 'Create an account', forgot: 'Reset your password', account: 'Your account' }[name] + ' — ' + APP;
    const first = root.querySelector('input, button');
    if (first) first.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  function handleRoute(hash) {
    const raw = String(hash || '');
    const cut = raw.split('?');
    const name = cut[0].replace(/^#\/?/, '').split('/')[0];
    if (AUTH_PAGES.indexOf(name) === -1) { hidePages(); return false; }
    const params = new URLSearchParams(cut[1] || '');
    if (name === 'account' && !user) { go('#/signin?next=' + encodeURIComponent('#/account')); return true; }
    if (user && name !== 'account') { go(HOME); return true; }
    showPage(name, params);
    return true;
  }

  /* ---------- Setup ---------- */

  let readyResolve;
  const ready = new Promise(resolve => { readyResolve = resolve; });

  async function boot() {
    store = readStore();
    if (!store.seeded) {
      for (const person of DEMO_USERS) {
        if (findByEmail(person.email)) continue;
        const salt = randomSalt();
        store.users.push({
          id: 'demo-' + person.email.split('@')[0].replace(/[^a-z0-9]/g, ''),
          name: person.name,
          email: normaliseEmail(person.email),
          salt: salt,
          hash: await hashPassword(person.password, salt),
          createdAt: person.joined || new Date().toISOString()
        });
      }
      store.seeded = true;
      writeStore();
    }
    const id = readSession();
    user = id ? store.users.find(u => u.id === id) || null : null;
    if (id && !user) clearSession();
    renderHeader();
    readyResolve();
  }

  function mount() {
    renderHeader();
    document.addEventListener('click', event => {
      const toggle = event.target.closest('[data-acct-toggle]');
      if (toggle) {
        const menu = toggle.parentElement.querySelector('[data-acct-menu]');
        const open = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!open));
        if (menu) menu.hidden = open;
        return;
      }
      if (!event.target.closest('[data-acct]')) closeMenu();
      const out = event.target.closest('[data-auth="signout"]');
      if (out) {
        event.preventDefault();
        closeMenu();
        signOut();
        go('#/signin');
        toast('Signed out');
      }
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
    window.addEventListener('hashchange', closeMenu);
  }

  boot();

  return {
    ready: ready,
    current: () => publicUser(user),
    isSignedIn: () => !!user,
    onChange: fn => { listeners.push(fn); },
    dataKey: dataKey,
    signIn: signIn,
    signUp: signUp,
    signOut: signOut,
    rename: rename,
    changePassword: changePassword,
    requestReset: requestReset,
    guard: guard,
    go: go,
    handleRoute: handleRoute,
    mount: mount,
    emailError: emailError,
    passwordError: passwordError,
    strength: strength,
    initials: initials,
    greeting: greeting,
    toast: toast,
    demoAccounts: demoAccounts,
    accounts: accounts,
    escapeHtml: escapeHtml,
    demo: DEMO
  };
})();
