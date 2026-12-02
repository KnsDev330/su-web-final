if (getUser()) {
  document.getElementById('cta').innerHTML = `
    <a class="btn" href="/dashboard.html">${iconSvg('layout-dashboard')} Go to Dashboard</a>
    <a class="btn secondary" href="#subjects-section">${iconSvg('compass')} Browse Subjects</a>`;
  document.getElementById('ctaBottom').innerHTML = `
    <a class="btn white" href="/dashboard.html">${iconSvg('layout-dashboard')} Open Dashboard</a>
    <a class="btn outline-white" href="/about.html">${iconSvg('info')} About Project</a>`;
}

api.get('/public-stats').then(({ data }) => {
  document.getElementById('stSubjects').textContent = data.subjects;
  document.getElementById('stTopics').textContent = data.topics;
  document.getElementById('stQuestions').textContent = data.questions;
  document.getElementById('stAttempts').textContent = data.attempts;
}).catch(() => {});

const subjectsEl = document.getElementById('subjects');
subjectsEl.addEventListener('click', (e) => {
  const card = e.target.closest('[data-subject-id]');
  if (card && isPositiveIntStr(card.dataset.subjectId)) {
    location.href = `/dashboard.html?subject=${encodeURIComponent(card.dataset.subjectId)}`;
  }
});

api.get('/subjects').then(({ data }) => {
  if (!data.length) {
    subjectsEl.innerHTML = "<p class='muted'>No subjects available yet.</p>";
    return;
  }
  subjectsEl.innerHTML = data.map((s) => {
    const m = subjectMeta(s.name);
    return `
      <article class="subject-card" data-subject-id="${esc(s.id)}">
        <div class="subject-thumb">
          <img src="${m.img}" alt="${esc(s.name)} illustration">
          <span class="subject-pill">${iconSvg(m.icon)} ${esc(m.label)}</span>
        </div>
        <div class="subject-body">
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.description || 'Explore topics and test your understanding with 10-question quizzes.')}</p>
          <div class="subject-foot">
            <span>${esc(s.topics)} topics &bull; ${esc(s.questions || 0)} Qs</span>
            <span class="subject-go">Start Quiz ${iconSvg('arrow-right')}</span>
          </div>
        </div>
      </article>`;
  }).join('');
});
