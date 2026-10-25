const list = document.querySelector('#event-list');
const dialog = document.querySelector('#event-dialog');
const form = document.querySelector('#event-form');
const notice = document.querySelector('#notice');
const search = document.querySelector('#search');
const authDialog = document.querySelector('#auth-dialog');
const authForm = document.querySelector('#auth-form');
const authControl = document.querySelector('#auth-control');
let events = [];
let editingId = null;
let searchTimer;
let authMode = 'login';
let session = null;
try { session = JSON.parse(localStorage.getItem('univent-session') || 'null'); } catch { localStorage.removeItem('univent-session'); }

const isAdmin = () => ['club_admin', 'super_admin'].includes(session?.user?.role);

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const dateParts = (value) => {
  const date = new Date(value);
  return { day: new Intl.DateTimeFormat(undefined, { day: '2-digit' }).format(date), month: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date), full: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date) };
};

async function request(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  const response = await fetch(url, { ...options, headers });
  const raw = await response.text();
  let body;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    const contentType = response.headers.get('content-type') || 'unknown content type';
    const hint = contentType.includes('text/html')
      ? ' The page server may not be the Univent API server.'
      : '';
    throw new Error(`API returned a non-JSON response (HTTP ${response.status}, ${contentType}).${hint}`);
  }
  if (!body) {
    throw new Error(`API returned an empty response (HTTP ${response.status}). Check that the Univent backend is running.`);
  }
  if (!response.ok) {
    if (response.status === 401 && !url.startsWith('/api/auth/')) {
      session = null;
      localStorage.removeItem('univent-session');
      updateAuthUI();
    }
    throw new Error(body.error || 'Something went wrong.');
  }
  return body;
}

function render() {
  document.querySelector('#event-count').textContent = events.length;
  document.querySelector('#nav-count').textContent = events.length;
  document.querySelector('#upcoming-total').textContent = events.length;
  const seats = events.reduce((sum, event) => sum + Math.max(0, event.capacity - event.registeredCount), 0);
  document.querySelector('#seats-total').textContent = seats.toLocaleString();
  const next = events[0];
  document.querySelector('#next-title').textContent = next ? next.title : 'Nothing scheduled';
  document.querySelector('#next-date').textContent = next ? dateParts(next.startDate).full : 'Create your first event to begin';
  document.querySelector('#new-event').hidden = !isAdmin();

  if (!events.length) {
    list.innerHTML = `<div class="empty-state"><strong>No upcoming events yet</strong>Create an event to get your calendar started.</div>`;
    return;
  }
  list.innerHTML = events.map((event) => {
    const date = dateParts(event.startDate);
    const available = Math.max(0, event.capacity - event.registeredCount);
    return `<article class="event-card" data-id="${escapeHtml(event._id)}">
      <div class="date-tile"><span>${escapeHtml(date.month)}</span><strong>${escapeHtml(date.day)}</strong></div>
      <div class="event-info"><h3>${escapeHtml(event.title)}</h3><p>⌖ &nbsp;${escapeHtml(event.location)} &nbsp;·&nbsp; ${escapeHtml(date.full)}</p>${event.description ? `<div class="event-description">${escapeHtml(event.description)}</div>` : ''}</div>
      <div class="event-meta"><span class="status ${escapeHtml(event.status)}">${escapeHtml(event.status)}</span><span>${available} / ${event.capacity} seats free</span></div>
      ${isAdmin() ? `<div class="event-actions"><button class="icon-button edit" data-action="edit" aria-label="Edit ${escapeHtml(event.title)}" title="Edit">✎</button><button class="icon-button delete" data-action="delete" aria-label="Delete ${escapeHtml(event.title)}" title="Delete">×</button></div>` : ''}
    </article>`;
  }).join('');
}

function updateAuthUI() {
  const user = session?.user;
  document.querySelector('#profile-avatar').textContent = user?.name?.[0]?.toUpperCase() || 'G';
  document.querySelector('#profile-name').textContent = user?.name || 'Guest';
  document.querySelector('#profile-role').textContent = user ? user.role.replace('_', ' ') : 'Event workspace';
  authControl.innerHTML = user
    ? `<div class="signed-in"><span class="role-pill">${escapeHtml(user.role.replace('_', ' '))}</span><strong>${escapeHtml(user.name)}</strong><button class="secondary logout-button" data-auth-action="logout">Sign out</button></div>`
    : '<button class="secondary auth-open" data-auth-action="open">Sign in</button>';
  document.querySelector('#new-event').hidden = !isAdmin();
  render();
}

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === 'register';
  document.querySelector('#auth-title').textContent = registering ? 'Create your account' : 'Welcome back';
  document.querySelector('#auth-name-row').hidden = !registering;
  authForm.elements.name.required = registering;
  authForm.elements.password.autocomplete = registering ? 'new-password' : 'current-password';
  document.querySelector('#auth-submit').textContent = registering ? 'Create account' : 'Sign in';
  document.querySelector('#auth-mode-toggle').textContent = registering ? 'I have an account' : 'Create account';
  document.querySelector('#auth-error').hidden = true;
}

async function refreshSession() {
  if (!session?.token) return;
  try {
    const result = await request('/api/users/profile');
    session.user = result.data;
    localStorage.setItem('univent-session', JSON.stringify(session));
  } catch {
    session = null;
    localStorage.removeItem('univent-session');
  }
}

async function loadEvents() {
  notice.hidden = true;
  try {
    const query = new URLSearchParams({ q: search.value.trim() });
    const result = await request(`/api/events?${query}`);
    events = result.data;
    render();
  } catch (error) {
    notice.textContent = `${error.message} Check that MongoDB is running and the server is configured.`;
    notice.hidden = false;
    list.innerHTML = '<div class="empty-state"><strong>Could not load events</strong>The API connection is unavailable.</div>';
  }
}

function openCreate() {
  editingId = null;
  form.reset();
  document.querySelector('#dialog-title').textContent = 'Create an event';
  document.querySelector('#save-event').textContent = 'Save event';
  document.querySelector('#form-error').hidden = true;
  dialog.showModal();
}

function openEdit(event) {
  editingId = event._id;
  form.reset();
  document.querySelector('#dialog-title').textContent = 'Edit event';
  document.querySelector('#save-event').textContent = 'Update event';
  document.querySelector('#form-error').hidden = true;
  for (const key of ['title', 'description', 'location', 'capacity', 'status']) form.elements[key].value = event[key] ?? '';
  for (const key of ['startDate', 'endDate']) {
    const date = new Date(event[key]);
    form.elements[key].value = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  dialog.showModal();
}

document.querySelector('#today').textContent = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date());
document.querySelector('#new-event').addEventListener('click', openCreate);
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
document.querySelector('#cancel-dialog').addEventListener('click', () => dialog.close());
search.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadEvents, 250); });
document.querySelector('#auth-close').addEventListener('click', () => authDialog.close());
document.querySelector('#auth-mode-toggle').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'register' : 'login'));
authControl.addEventListener('click', (event) => {
  const action = event.target.closest('[data-auth-action]')?.dataset.authAction;
  if (action === 'open') {
    authForm.reset();
    setAuthMode('login');
    authDialog.showModal();
  } else if (action === 'logout') {
    session = null;
    localStorage.removeItem('univent-session');
    updateAuthUI();
  }
});

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const error = document.querySelector('#auth-error');
  const values = Object.fromEntries(new FormData(authForm));
  try {
    const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const result = await request(endpoint, { method: 'POST', body: JSON.stringify(values) });
    session = result.data;
    localStorage.setItem('univent-session', JSON.stringify(session));
    authDialog.close();
    updateAuthUI();
    await loadEvents();
  } catch (err) {
    error.textContent = err.message;
    error.hidden = false;
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(form));
  payload.capacity = Number(payload.capacity);
  if (editingId) payload.registeredCount = events.find((item) => item._id === editingId)?.registeredCount ?? 0;
  const error = document.querySelector('#form-error');
  try {
    await request(editingId ? `/api/events/${editingId}` : '/api/events', { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload) });
    dialog.close();
    await loadEvents();
  } catch (err) {
    error.textContent = err.message;
    error.hidden = false;
  }
});

list.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const card = button.closest('[data-id]');
  const record = events.find((item) => item._id === card.dataset.id);
  if (button.dataset.action === 'edit') return openEdit(record);
  if (!window.confirm(`Delete “${record.title}”? This cannot be undone.`)) return;
  try {
    await request(`/api/events/${record._id}`, { method: 'DELETE' });
    await loadEvents();
  } catch (error) {
    notice.textContent = error.message;
    notice.hidden = false;
  }
});

refreshSession().finally(() => {
  updateAuthUI();
  loadEvents();
});
