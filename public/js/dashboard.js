const list = document.getElementById('list');
const title = document.getElementById('title');
const crumbs = document.getElementById('crumbs');
const backAction = document.getElementById('backAction');
let myResults = [];

list.addEventListener('click', (e) => {
  const subjectCard = e.target.closest('[data-subject-id]');
  if (subjectCard && isPositiveIntStr(subjectCard.dataset.subjectId)) {
    showTopics(subjectCard.dataset.subjectId);
    return;
  }
  const topicCard = e.target.closest('[data-topic-id]');
  if (topicCard && isPositiveIntStr(topicCard.dataset.topicId)) {
    location.href = `/quiz.html?topic=${encodeURIComponent(topicCard.dataset.topicId)}`;
  }
});

crumbs.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="subjects"]')) showSubjects();
});

backAction.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="subjects"]')) showSubjects();
});

async function init() {
  document.getElementById('welcome').textContent = `Welcome back, ${getUser().name}!`;
  await loadResults();
  const subjectId = new URLSearchParams(location.search).get('subject');
  if (isPositiveIntStr(subjectId)) showTopics(subjectId);
  else showSubjects();
}

async function showSubjects() {
  crumbs.innerHTML = `${iconSvg('home')} <span>All Subjects</span>`;
  title.innerHTML = `${iconSvg('layers')} Choose a Subject`;
  backAction.innerHTML = '';

  const { data } = await api.get('/subjects');
  list.innerHTML =
    data
      .map((s) => {
        const m = subjectMeta(s.name);
        return `
          <article class="subject-card" data-subject-id="${esc(s.id)}">
            <div class="subject-thumb">
              <img src="${m.img}" alt="${esc(s.name)} illustration">
              <span class="subject-pill">${iconSvg(m.icon)} ${esc(m.label)}</span>
            </div>
            <div class="subject-body">
              <h3>${esc(s.name)}</h3>
              <p>${esc(s.description || 'Pick a topic inside this subject to start a quiz.')}</p>
              <div class="subject-foot">
                <span>${esc(s.topics)} topics &bull; ${esc(s.questions || 0)} Qs</span>
                <span class="subject-go">View Topics ${iconSvg('arrow-right')}</span>
              </div>
            </div>
          </article>`;
      })
      .join('') || '<p class="muted">No subjects available.</p>';
}

async function showTopics(subjectId) {
  if (!isPositiveIntStr(String(subjectId))) {
    showSubjects();
    return;
  }
  let data;
  try {
    ({ data } = await api.get(`/subjects/${encodeURIComponent(subjectId)}/topics`));
  } catch {
    showSubjects();
    return;
  }
  if (!data.subject) { showSubjects(); return; }

  const m = subjectMeta(data.subject.name);
  crumbs.innerHTML = `<a data-action="subjects">${iconSvg('layers')} Subjects</a> ${iconSvg('chevron-right')} <span>${esc(data.subject.name)}</span>`;
  title.innerHTML = `${iconSvg(m.icon)} Topics in ${esc(data.subject.name)}`;
  backAction.innerHTML = `<button class="btn secondary small" data-action="subjects">${iconSvg('arrow-left')} Back to Subjects</button>`;

  list.innerHTML =
    data.topics
      .map((t) => {
        const past = myResults.filter((r) => r.topic === t.name && r.subject === data.subject.name);
        const best = past.length
          ? Math.max(...past.map((r) => Math.round((r.score / (r.total || 1)) * 100)))
          : null;
        return `
          <div class="topic-card" data-topic-id="${esc(t.id)}">
            <div class="topic-top">
              <div>
                <h3>${esc(t.name)}</h3>
                <span class="muted">${esc(data.subject.name)}</span>
              </div>
              <span class="stat-icon tone-${m.tone}" style="width:40px;height:40px">${iconSvg(m.icon)}</span>
            </div>
            <div class="topic-meta">
              <span class="pill blue">${iconSvg('help-circle')} ${esc(t.questions)} questions</span>
              ${best !== null
                ? `<span class="pill ${best >= 70 ? 'green' : best >= 40 ? 'amber' : 'red'}">${iconSvg('trophy')} Best: ${best}%</span>`
                : `<span class="pill">${iconSvg('sparkles')} Not attempted</span>`}
            </div>
            <div class="subject-foot" style="margin-top:auto">
              <span>${past.length ? `${past.length} attempt(s)` : 'Ready to start'}</span>
              <span class="subject-go">Start Quiz ${iconSvg('play')}</span>
            </div>
          </div>`;
      })
      .join('') || '<p class="muted">No topics in this subject yet.</p>';
}

async function loadResults() {
  const { data } = await api.get('/my-results');
  myResults = data;

  const attempts = data.length;
  const pcts = data.map((r) => (r.total ? Math.round((r.score / r.total) * 100) : 0));
  const avg = attempts ? Math.round(pcts.reduce((a, b) => a + b, 0) / attempts) : 0;
  const best = attempts ? Math.max(...pcts) : 0;
  const uniqueTopics = new Set(data.map((r) => `${r.subject}::${r.topic}`)).size;

  document.getElementById('statAttempts').textContent = attempts;
  document.getElementById('statAvg').textContent = avg + '%';
  document.getElementById('statBest').textContent = best + '%';
  document.getElementById('statTopics').textContent = uniqueTopics;
  document.getElementById('resultCount').textContent = attempts ? `${attempts} total attempt(s)` : '';

  document.getElementById('results').innerHTML =
    data
      .map((r) => {
        const pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
        const badge = pct >= 70 ? 'green' : pct >= 40 ? 'amber' : 'red';
        const label = pct >= 70 ? 'Great' : pct >= 40 ? 'Good' : 'Practice';
        return `<tr>
          <td><b>${esc(r.subject)}</b></td>
          <td>${esc(r.topic)}</td>
          <td><b>${esc(r.score)} / ${esc(r.total)}</b></td>
          <td><span class="pill ${badge}">${pct}% &bull; ${label}</span></td>
          <td class="muted">${esc(fmtDate(r.created_at))}</td>
        </tr>`;
      })
      .join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:28px">No quizzes taken yet. Pick a subject above to start!</td></tr>';
}

if (requireLogin()) init();
