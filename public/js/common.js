// Shared helpers used by every page (axios + icons are loaded before this file)

const THEMES = [
  { id: 'navy-blue', label: 'Navy Blue', swatch: '#1e3a8a', themeColor: '#1d4ed8' },
  { id: 'amber', label: 'Amber', swatch: '#d97706', themeColor: '#b45309' },
  { id: 'gold', label: 'Gold', swatch: 'linear-gradient(135deg, #fde047 0%, #a16207 100%)', themeColor: '#a16207' },
  { id: 'purple', label: 'Purple', swatch: '#7c3aed', themeColor: '#7c3aed' },
  { id: 'yellow', label: 'Yellow', swatch: '#facc15', themeColor: '#eab308' },
  { id: 'orange', label: 'Orange', swatch: '#f97316', themeColor: '#c2410c' },
];
const THEME_STORAGE_KEY = 'quizbd_theme';

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return THEMES.some((t) => t.id === saved) ? saved : 'navy-blue';
  } catch {
    return 'navy-blue';
  }
}

function updateThemePickerUI(theme) {
  const swatchEl = document.getElementById('themeBtnSwatch');
  const labelEl = document.getElementById('themeBtnLabel');
  if (swatchEl) swatchEl.style.background = theme.swatch;
  if (labelEl) labelEl.textContent = theme.label;

  document.querySelectorAll('.theme-option[data-theme-id]').forEach((opt) => {
    const active = opt.dataset.themeId === theme.id;
    opt.classList.toggle('active', active);
    opt.setAttribute('aria-selected', String(active));
  });
}

function applyTheme(themeId, persist = true) {
  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  document.documentElement.setAttribute('data-theme', theme.id);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme.themeColor);
  if (persist) {
    try { localStorage.setItem(THEME_STORAGE_KEY, theme.id); } catch {}
  }
  updateThemePickerUI(theme);
}

applyTheme(getSavedTheme(), false);

const api = axios.create({ baseURL: '/api', withCredentials: true });

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !location.pathname.match(/login|register/)) {
      clearSessionAndRedirect();
    }
    return Promise.reject(err);
  }
);

function getUser() {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
}

function saveLogin(data) {
  // Remove any legacy JWT previously stored in localStorage; auth now uses HttpOnly cookies
  localStorage.removeItem('token');
  localStorage.setItem('user', JSON.stringify(data.user));
}

function clearSessionAndRedirect() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  location.href = '/login.html';
}

async function logout() {
  try {
    await api.post('/auth/logout');
  } catch {
    // Ignore network/auth errors while clearing local session
  }
  clearSessionAndRedirect();
}

function requireLogin(adminOnly = false) {
  const u = getUser();
  if (!u) { location.href = '/login.html'; return false; }
  if (adminOnly && u.role !== 'admin') { location.href = '/dashboard.html'; return false; }
  return true;
}

function isPositiveIntStr(val) {
  return typeof val === 'string' && /^\d+$/.test(val) && Number(val) > 0;
}

function errMsg(err) {
  return err.response?.data?.error || err.message;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function initials(name) {
  return (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

// Match a subject name to a custom cover image, icon, and accent color
function subjectMeta(name) {
  const n = (name || '').toLowerCase();
  if (/computer|system|network|os|hardware/.test(n)) {
    return { img: '/images/subject-programming.jpg', icon: 'server', tone: 'blue', label: 'CS & Systems' };
  }
  if (/program|coding|\bcode\b|\bweb\b|\bjs\b|javascript|html|\bcss\b|python|java|\bcs\b/.test(n)) {
    return { img: '/images/subject-programming.jpg', icon: 'code', tone: 'blue', label: 'Tech & Code' };
  }
  if (/math|algebra|geometry|calc|stat|number/.test(n)) {
    return { img: '/images/subject-math.jpg', icon: 'calculator', tone: 'sky', label: 'Mathematics' };
  }
  if (/science|phys|chem|bio|eco/.test(n)) {
    return { img: '/images/subject-science.jpg', icon: 'atom', tone: 'teal', label: 'Sciences' };
  }
  if (/english|grammar|vocab|literature/.test(n)) {
    return { img: '/images/subject-default.jpg', icon: 'book-open', tone: 'amber', label: 'Language' };
  }
  if (/general|knowledge|bangladesh|history|geo/.test(n)) {
    return { img: '/images/subject-default.jpg', icon: 'globe', tone: 'teal', label: 'General Knowledge' };
  }
  return { img: '/images/subject-default.jpg', icon: 'book-open', tone: 'amber', label: 'General Study' };
}

function activeNavClass(href) {
  const path = location.pathname === '/' ? '/index.html' : location.pathname;
  const target = href === '/' ? '/index.html' : href;
  return path === target ? 'active' : '';
}

function renderNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const u = getUser();
  const activeTheme = THEMES.find((t) => t.id === getSavedTheme()) || THEMES[0];

  const themeDropdown = `
    <div class="theme-dropdown" id="themeDropdown">
      <button type="button" class="theme-btn" id="themeBtn" aria-haspopup="listbox" aria-expanded="false" aria-label="Theme selector" title="Switch color theme">
        <span class="theme-swatch" id="themeBtnSwatch" style="background:${esc(activeTheme.swatch)}"></span>
        <span class="theme-btn-label" id="themeBtnLabel">${esc(activeTheme.label)}</span>
        ${iconSvg('chevron-down', 'theme-chevron')}
      </button>
      <div class="theme-menu" id="themeMenu" role="listbox" aria-label="Choose theme">
        <div class="theme-menu-head">${iconSvg('palette')} <span>Color Theme</span></div>
        ${THEMES.map((t) => `
          <button type="button" class="theme-option ${t.id === activeTheme.id ? 'active' : ''}" role="option" data-theme-id="${esc(t.id)}" aria-selected="${t.id === activeTheme.id}">
            <span class="theme-swatch" style="background:${esc(t.swatch)}"></span>
            <span class="theme-option-label">${esc(t.label)}</span>
            <span class="theme-check">${iconSvg('check')}</span>
          </button>
        `).join('')}
      </div>
    </div>`;

  const links = u
    ? `<a href="/" class="nav-link ${activeNavClass('/')}">${iconSvg('home')}<span>Home</span></a>
       <a href="/dashboard.html" class="nav-link ${activeNavClass('/dashboard.html')}">${iconSvg('layout-dashboard')}<span>Dashboard</span></a>
       <a href="/about.html" class="nav-link ${activeNavClass('/about.html')}">${iconSvg('info')}<span>About</span></a>
       ${u.role === 'admin' ? `<a href="/admin.html" class="nav-link nav-admin ${activeNavClass('/admin.html')}">${iconSvg('shield')}<span>Admin</span></a>` : ''}
       ${themeDropdown}
       <div class="nav-user">
         <span class="avatar-pill">${esc(initials(u.name))}</span>
         <span class="nav-user-name">${esc(u.name)}</span>
       </div>
       <button class="btn btn-ghost small" id="logoutBtn">${iconSvg('log-out')}<span>Logout</span></button>`
    : `<a href="/" class="nav-link ${activeNavClass('/')}">${iconSvg('home')}<span>Home</span></a>
       <a href="/about.html" class="nav-link ${activeNavClass('/about.html')}">${iconSvg('info')}<span>About</span></a>
       ${themeDropdown}
       <a href="/login.html" class="nav-link ${activeNavClass('/login.html')}">${iconSvg('log-in')}<span>Login</span></a>
       <a href="/register.html" class="btn small">${iconSvg('sparkles')}<span>Get Started</span></a>`;

  nav.innerHTML = `
    <div class="nav-inner">
      <a class="logo" href="/">
        <span class="logo-badge">${iconSvg('brain')}</span>
        <span>Quiz<span class="logo-accent">BD</span></span>
      </a>
      <button class="nav-toggle" id="navToggle" aria-label="Toggle menu">${iconSvg('menu')}</button>
      <div class="links" id="navLinks">${links}</div>
    </div>`;

  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  const dropdown = document.getElementById('themeDropdown');
  const themeBtn = document.getElementById('themeBtn');
  const themeMenu = document.getElementById('themeMenu');

  function closeThemeMenu() {
    if (!dropdown || !themeBtn) return;
    dropdown.classList.remove('open');
    themeBtn.setAttribute('aria-expanded', 'false');
  }

  themeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dropdown.classList.toggle('open');
    themeBtn.setAttribute('aria-expanded', String(open));
  });

  themeMenu?.addEventListener('click', (e) => {
    const opt = e.target.closest('.theme-option[data-theme-id]');
    if (!opt) return;
    applyTheme(opt.dataset.themeId, true);
    closeThemeMenu();
    themeBtn?.focus();
  });

  if (!window.__quizbdThemeListenersBound) {
    window.__quizbdThemeListenersBound = true;
    document.addEventListener('click', (e) => {
      const dd = document.getElementById('themeDropdown');
      const btn = document.getElementById('themeBtn');
      if (dd && !dd.contains(e.target)) {
        dd.classList.remove('open');
        btn?.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const dd = document.getElementById('themeDropdown');
        const btn = document.getElementById('themeBtn');
        if (dd?.classList.contains('open')) {
          dd.classList.remove('open');
          btn?.setAttribute('aria-expanded', 'false');
          btn?.focus();
        }
      }
    });
  }

  const toggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  toggle?.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    toggle.innerHTML = iconSvg(open ? 'x' : 'menu');
  });
}

function renderFooter() {
  const footer = document.getElementById('footer');
  if (!footer) return;
  const u = getUser();
  footer.innerHTML = `
    <div class="footer-inner">
      <div class="footer-brand">
        <a class="logo" href="/">
          <span class="logo-badge">${iconSvg('brain')}</span>
          <span>Quiz<span class="logo-accent">BD</span></span>
        </a>
        <p class="muted">An interactive university quiz platform to master programming, math, and science through focused 10-question practice sessions.</p>
      </div>
      <div class="footer-col">
        <h4>Platform</h4>
        <a href="/">Home</a>
        <a href="/about.html">About Project</a>
        <a href="${u ? '/dashboard.html' : '/login.html'}">Browse Subjects</a>
        <a href="${u ? '/dashboard.html' : '/register.html'}">Start a Quiz</a>
      </div>
      <div class="footer-col">
        <h4>Account</h4>
        ${u
          ? `<a href="/dashboard.html">My Dashboard</a>
             ${u.role === 'admin' ? '<a href="/admin.html">Admin Panel</a>' : ''}
             <a href="#" id="footerLogoutBtn">Sign Out</a>`
          : `<a href="/login.html">Student Login</a>
             <a href="/register.html">Create Account</a>`}
      </div>
      <div class="footer-col">
        <h4>Built With</h4>
        <span class="footer-meta">${iconSvg('server')} Node.js &amp; Express</span>
        <span class="footer-meta">${iconSvg('database')} MySQL &amp; mysql2</span>
        <span class="footer-meta">${iconSvg('shield')} bcrypt &amp; JWT Auth</span>
      </div>
    </div>
    <div class="footer-bottom">
      <span>&copy; 2026 QuizBD &mdash; University Web Project</span>
      <span>10 Questions Per Topic &bull; Instant Answer Review</span>
    </div>`;

  document.getElementById('footerLogoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderNav();
  renderFooter();
});
