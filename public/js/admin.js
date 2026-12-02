if (!requireLogin(true)) throw new Error('not admin');

const content = document.getElementById('content');
let tab = 'subjects';
let selectedTopic = null;
let subjectsCache = [];
let topicsCache = [];
let questionsCache = [];

document.getElementById('tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-tab]');
  if (!btn) return;
  tab = btn.dataset.tab;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b === btn));
  show();
});

content.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = Number(btn.dataset.id);

  if (action === 'edit-subject') editSubject(id);
  else if (action === 'edit-topic') editTopic(id);
  else if (action === 'open-questions') openQuestions(id);
  else if (action === 'edit-question') editQuestion(id);
  else if (action === 'delete') delItem(btn.dataset.kind, id, btn.dataset.msg);
});

async function run(promise) {
  try {
    await promise;
  } catch (err) {
    alert(errMsg(err));
  }
  loadStats();
  show();
}

async function loadStats() {
  const { data } = await api.get('/admin/stats');
  const meta = {
    users: { icon: 'users', tone: 'blue', label: 'Users' },
    subjects: { icon: 'layers', tone: 'sky', label: 'Subjects' },
    topics: { icon: 'book-open', tone: 'teal', label: 'Topics' },
    questions: { icon: 'help-circle', tone: 'amber', label: 'Questions' },
    attempts: { icon: 'trophy', tone: 'green', label: 'Quiz Attempts' },
  };
  document.getElementById('stats').innerHTML = Object.entries(data)
    .map(([k, v]) => {
      const m = meta[k] || { icon: 'bar-chart', tone: 'blue', label: k };
      return `<div class="stat-card">
        <span class="stat-icon tone-${m.tone}">${iconSvg(m.icon)}</span>
        <div><div class="stat-val">${esc(v)}</div><div class="stat-lbl">${esc(m.label)}</div></div>
      </div>`;
    })
    .join('');
}

function show() {
  ({ subjects: showSubjects, topics: showTopics, questions: showQuestions, users: showUsers, results: showResults })[tab]();
}

// ---------- subjects ----------
async function showSubjects() {
  const { data } = await api.get('/subjects');
  subjectsCache = data;
  content.innerHTML = `
    <div class="card">
      <div class="card-header"><h2>${iconSvg('layers')} Add New Subject</h2></div>
      <form class="inline-form" id="f" style="margin-bottom:0">
        <input id="sname" placeholder="Subject name" maxlength="100" required>
        <input id="desc" placeholder="Short description" maxlength="255">
        <button class="btn">${iconSvg('plus')} Add Subject</button>
      </form>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>ID</th><th>Subject</th><th>Description</th><th>Topics</th><th>Questions</th><th>Actions</th></tr></thead>
      <tbody>
      ${data.map((s) => `<tr>
        <td>#${esc(s.id)}</td>
        <td><b>${esc(s.name)}</b></td>
        <td class="muted">${esc(s.description)}</td>
        <td><span class="pill blue">${esc(s.topics)} topics</span></td>
        <td><span class="pill">${esc(s.questions || 0)} Qs</span></td>
        <td class="row-actions">
          <button type="button" class="btn small secondary" data-action="edit-subject" data-id="${esc(s.id)}">${iconSvg('edit')} Edit</button>
          <button type="button" class="btn small danger" data-action="delete" data-kind="subjects" data-id="${esc(s.id)}" data-msg="Delete this subject with all its topics and questions?">${iconSvg('trash')} Delete</button>
        </td>
      </tr>`).join('')}
      </tbody>
    </table></div>`;
  document.getElementById('f').onsubmit = (e) => {
    e.preventDefault();
    const snameEl = document.getElementById('sname');
    const descEl = document.getElementById('desc');
    run(api.post('/admin/subjects', { name: snameEl.value, description: descEl.value }));
  };
}

function editSubject(id) {
  const s = subjectsCache.find((x) => x.id === id);
  if (!s) return;
  const n = prompt('Subject name', s.name);
  if (n === null) return;
  const d = prompt('Description', s.description);
  if (d === null) return;
  run(api.put(`/admin/subjects/${encodeURIComponent(id)}`, { name: n, description: d }));
}

function delItem(kind, id, msg) {
  const allowedKinds = new Set(['subjects', 'topics', 'questions', 'users']);
  if (!allowedKinds.has(kind)) return;
  if (confirm(msg || 'Delete this item?')) run(api.delete(`/admin/${kind}/${encodeURIComponent(id)}`));
}

// ---------- topics ----------
async function showTopics() {
  const [{ data: topics }, { data: subjects }] = await Promise.all([api.get('/admin/topics'), api.get('/subjects')]);
  topicsCache = topics;
  content.innerHTML = `
    <div class="card">
      <div class="card-header"><h2>${iconSvg('book-open')} Add New Topic</h2></div>
      <form class="inline-form" id="f" style="margin-bottom:0">
        <select id="subject">${subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select>
        <input id="tname" placeholder="Topic name" maxlength="100" required>
        <button class="btn">${iconSvg('plus')} Add Topic</button>
      </form>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>ID</th><th>Subject</th><th>Topic</th><th>Questions</th><th>Actions</th></tr></thead>
      <tbody>
      ${topics.map((t) => `<tr>
        <td>#${esc(t.id)}</td>
        <td><span class="pill sky">${esc(t.subject)}</span></td>
        <td><b>${esc(t.name)}</b></td>
        <td><span class="pill ${t.questions >= 10 ? 'green' : 'amber'}">${esc(t.questions)} Qs</span></td>
        <td class="row-actions">
          <button type="button" class="btn small secondary" data-action="open-questions" data-id="${esc(t.id)}">${iconSvg('help-circle')} Questions</button>
          <button type="button" class="btn small secondary" data-action="edit-topic" data-id="${esc(t.id)}">${iconSvg('edit')} Rename</button>
          <button type="button" class="btn small danger" data-action="delete" data-kind="topics" data-id="${esc(t.id)}" data-msg="Delete this topic and its questions?">${iconSvg('trash')} Delete</button>
        </td>
      </tr>`).join('')}
      </tbody>
    </table></div>`;
  document.getElementById('f').onsubmit = (e) => {
    e.preventDefault();
    const subjectEl = document.getElementById('subject');
    const tnameEl = document.getElementById('tname');
    run(api.post('/admin/topics', { subject_id: subjectEl.value, name: tnameEl.value }));
  };
}

function editTopic(id) {
  const t = topicsCache.find((x) => x.id === id);
  if (!t) return;
  const n = prompt('Topic name', t.name);
  if (n !== null) run(api.put(`/admin/topics/${encodeURIComponent(id)}`, { subject_id: t.subject_id, name: n }));
}

function openQuestions(topicId) {
  selectedTopic = topicId;
  tab = 'questions';
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'questions'));
  show();
}

// ---------- questions ----------
async function showQuestions() {
  const { data: topics } = await api.get('/admin/topics');
  if (!topics.length) { content.innerHTML = '<div class="card"><p>Create a topic first.</p></div>'; return; }
  if (!selectedTopic || !topics.find((t) => t.id === selectedTopic)) selectedTopic = topics[0].id;
  const { data: questions } = await api.get(`/admin/topics/${encodeURIComponent(selectedTopic)}/questions`);
  questionsCache = questions;

  content.innerHTML = `
    <div class="card" style="padding:16px 20px">
      <label style="margin-top:0">Select Topic to Manage</label>
      <select id="topicSel">
        ${topics.map((t) => `<option value="${esc(t.id)}" ${t.id === selectedTopic ? 'selected' : ''}>${esc(t.subject)} - ${esc(t.name)} (${esc(t.questions)} questions)</option>`).join('')}
      </select>
    </div>
    <div class="card">
      <div class="card-header"><h2 id="formTitle">${iconSvg('plus')} Add Question</h2></div>
      <form id="f">
        <input type="hidden" id="qid">
        <label>Question prompt</label><textarea id="question" rows="2" maxlength="500" placeholder="Enter question..." required></textarea>
        <div class="two-col">
          <div><label>Option A</label><input id="a" maxlength="255" required></div>
          <div><label>Option B</label><input id="b" maxlength="255" required></div>
          <div><label>Option C</label><input id="c" maxlength="255" required></div>
          <div><label>Option D</label><input id="d" maxlength="255" required></div>
        </div>
        <label>Correct answer</label>
        <select id="correct"><option value="a">A</option><option value="b">B</option><option value="c">C</option><option value="d">D</option></select>
        <div style="margin-top:18px;display:flex;gap:10px">
          <button class="btn">${iconSvg('check')} Save Question</button>
          <button type="button" class="btn secondary" id="cancel" style="display:none">${iconSvg('x')} Cancel Edit</button>
        </div>
      </form>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>#</th><th>Question</th><th>Options</th><th>Correct</th><th>Actions</th></tr></thead>
      <tbody>
      ${questions.map((q, i) => `<tr>
        <td><b>${i + 1}</b></td>
        <td>${esc(q.question)}</td>
        <td class="muted"><b>A.</b> ${esc(q.option_a)}<br><b>B.</b> ${esc(q.option_b)}<br><b>C.</b> ${esc(q.option_c)}<br><b>D.</b> ${esc(q.option_d)}</td>
        <td><span class="pill green">${esc(q.correct.toUpperCase())}</span></td>
        <td class="row-actions">
          <button type="button" class="btn small secondary" data-action="edit-question" data-id="${esc(q.id)}">${iconSvg('edit')} Edit</button>
          <button type="button" class="btn small danger" data-action="delete" data-kind="questions" data-id="${esc(q.id)}">${iconSvg('trash')} Delete</button>
        </td>
      </tr>`).join('')}
      </tbody>
    </table></div>`;

  document.getElementById('topicSel').onchange = (e) => { selectedTopic = Number(e.target.value); show(); };
  document.getElementById('cancel').onclick = show;
  document.getElementById('f').onsubmit = (e) => {
    e.preventDefault();
    const qidEl = document.getElementById('qid');
    const body = {
      topic_id: selectedTopic,
      question: document.getElementById('question').value,
      option_a: document.getElementById('a').value,
      option_b: document.getElementById('b').value,
      option_c: document.getElementById('c').value,
      option_d: document.getElementById('d').value,
      correct: document.getElementById('correct').value,
    };
    run(
      qidEl.value
        ? api.put(`/admin/questions/${encodeURIComponent(qidEl.value)}`, body)
        : api.post('/admin/questions', body)
    );
  };
}

function editQuestion(id) {
  const q = questionsCache.find((x) => x.id === id);
  if (!q) return;
  document.getElementById('qid').value = q.id;
  document.getElementById('question').value = q.question;
  document.getElementById('a').value = q.option_a;
  document.getElementById('b').value = q.option_b;
  document.getElementById('c').value = q.option_c;
  document.getElementById('d').value = q.option_d;
  document.getElementById('correct').value = q.correct;
  document.getElementById('formTitle').innerHTML = `${iconSvg('edit')} Edit Question`;
  document.getElementById('cancel').style.display = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- users ----------
async function showUsers() {
  const { data } = await api.get('/admin/users');
  const currentId = getUser().id;
  content.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>ID</th><th>User</th><th>Email</th><th>Role</th><th>Attempts</th><th>Joined</th><th>Actions</th></tr></thead>
    <tbody>
    ${data.map((u) => `<tr>
      <td>#${esc(u.id)}</td>
      <td><div style="display:flex;align-items:center;gap:8px"><span class="avatar-pill">${esc(initials(u.name))}</span><b>${esc(u.name)}</b></div></td>
      <td class="muted">${esc(u.email)}</td>
      <td><span class="pill ${u.role === 'admin' ? 'sky' : ''}">${esc(u.role)}</span></td>
      <td>${esc(u.attempts)}</td>
      <td class="muted">${esc(fmtDate(u.created_at))}</td>
      <td>${
        u.id === currentId
          ? '<span class="muted">Current</span>'
          : u.role === 'admin'
            ? '<span class="muted">Protected</span>'
            : `<button type="button" class="btn small danger" data-action="delete" data-kind="users" data-id="${esc(u.id)}" data-msg="Delete this user?">${iconSvg('trash')} Delete</button>`
      }</td>
    </tr>`).join('')}
    </tbody>
  </table></div>`;
}

// ---------- results ----------
async function showResults() {
  const { data } = await api.get('/admin/results');
  content.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Student</th><th>Subject</th><th>Topic</th><th>Score</th><th>Date</th></tr></thead>
    <tbody>
    ${data.map((r) => {
      const pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
      const cls = pct >= 70 ? 'green' : pct >= 40 ? 'amber' : 'red';
      return `<tr>
        <td><b>${esc(r.user)}</b></td>
        <td>${esc(r.subject)}</td>
        <td>${esc(r.topic)}</td>
        <td><span class="pill ${cls}">${esc(r.score)}/${esc(r.total)} (${pct}%)</span></td>
        <td class="muted">${esc(fmtDate(r.created_at))}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:28px">No attempts yet.</td></tr>'}
    </tbody>
  </table></div>`;
}

loadStats();
show();
