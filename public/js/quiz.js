const rawTopicId = new URLSearchParams(location.search).get('topic');
const topicId = isPositiveIntStr(rawTopicId) ? rawTopicId : null;
const box = document.getElementById('box');
let questions = [];
let answers = {}; // questionId -> 'a'..'d'
let current = 0;
let autoNextTimer = null;

if (requireLogin()) load();

async function load() {
  if (!topicId) {
    box.innerHTML = `<div style="text-align:center;padding:24px"><p>Invalid or missing topic ID.</p><a class="btn secondary" href="/dashboard.html">${iconSvg('arrow-left')} Back to Dashboard</a></div>`;
    return;
  }
  try {
    const { data } = await api.get(`/topics/${encodeURIComponent(topicId)}/questions`);
    if (!data.topic) {
      box.innerHTML = `<div style="text-align:center;padding:24px"><p>Topic not found.</p><a class="btn secondary" href="/dashboard.html">${iconSvg('arrow-left')} Back to Dashboard</a></div>`;
      return;
    }
    questions = data.questions;
    document.getElementById('crumbs').innerHTML =
      `<a href="/dashboard.html">${iconSvg('layout-dashboard')} Dashboard</a> ${iconSvg('chevron-right')} <span>${esc(data.topic.subject)}</span> ${iconSvg('chevron-right')} <span>${esc(data.topic.name)}</span>`;
    if (!questions.length) {
      box.innerHTML = `<div style="text-align:center;padding:24px"><p>This topic has no questions yet.</p><a class="btn secondary" href="/dashboard.html">${iconSvg('arrow-left')} Back to Dashboard</a></div>`;
    } else {
      render();
    }
  } catch (err) {
    box.textContent = errMsg(err);
  }
}

function clearAutoNext() {
  if (autoNextTimer) {
    clearTimeout(autoNextTimer);
    autoNextTimer = null;
  }
}

function render() {
  clearAutoNext();
  const q = questions[current];
  const last = current === questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  const pills = questions
    .map((item, idx) => {
      const cls = idx === current ? 'current' : answers[item.id] ? 'answered' : '';
      return `<button type="button" class="q-pill ${cls}" data-idx="${idx}">${idx + 1}</button>`;
    })
    .join('');

  const opts = ['a', 'b', 'c', 'd']
    .map(
      (l) => `<label class="option ${answers[q.id] === l ? 'selected' : ''}" data-val="${l}">
        <input type="radio" name="opt" value="${l}" ${answers[q.id] === l ? 'checked' : ''} hidden>
        <span class="opt-letter">${l.toUpperCase()}</span>
        <span class="opt-text">${esc(q['option_' + l])}</span>
      </label>`
    )
    .join('');

  box.innerHTML = `
    <div class="quiz-head">
      <span class="pill blue">${iconSvg('help-circle')} Question ${current + 1} of ${questions.length}</span>
      <span class="pill ${answeredCount === questions.length ? 'green' : ''}" id="answeredBadge">${iconSvg('check-circle')} ${answeredCount}/${questions.length} answered</span>
    </div>
    <div class="progress"><div style="width:${((current + 1) / questions.length) * 100}%"></div></div>
    <div class="q-pills">${pills}</div>
    <h2 style="font-size:21px;margin-bottom:16px">${esc(q.question)}</h2>
    ${opts}
    <div class="quiz-nav">
      <button class="btn secondary" id="prev" ${current === 0 ? 'disabled' : ''}>${iconSvg('arrow-left')} Previous</button>
      ${last
        ? `<button class="btn" id="submit">${iconSvg('check-circle')} Submit Quiz</button>`
        : `<button class="btn" id="next">Next ${iconSvg('arrow-right')}</button>`}
    </div>`;

  box.querySelectorAll('.q-pill').forEach((b) =>
    b.addEventListener('click', () => {
      clearAutoNext();
      current = Number(b.dataset.idx);
      render();
    })
  );

  box.querySelectorAll('.option[data-val]').forEach((optEl) =>
    optEl.addEventListener('click', (e) => {
      e.preventDefault();
      clearAutoNext();
      const val = optEl.dataset.val;
      answers[q.id] = val;

      // Update selected option & answered indicator immediately before advancing
      box.querySelectorAll('.option[data-val]').forEach((el) => {
        const picked = el.dataset.val === val;
        el.classList.toggle('selected', picked);
        const inp = el.querySelector('input[name=opt]');
        if (inp) inp.checked = picked;
      });
      const count = Object.keys(answers).length;
      const badge = document.getElementById('answeredBadge');
      if (badge) {
        badge.className = `pill ${count === questions.length ? 'green' : ''}`;
        badge.innerHTML = `${iconSvg('check-circle')} ${count}/${questions.length} answered`;
      }

      if (!last) {
        autoNextTimer = setTimeout(() => {
          autoNextTimer = null;
          document.getElementById('next')?.click();
        }, 180);
      }
    })
  );

  document.getElementById('prev').onclick = () => {
    clearAutoNext();
    current--;
    render();
  };
  if (last) {
    document.getElementById('submit').onclick = () => {
      clearAutoNext();
      submit();
    };
  } else {
    document.getElementById('next').onclick = () => {
      clearAutoNext();
      current++;
      render();
    };
  }
}

async function submit() {
  const answered = Object.keys(answers).length;
  if (answered === 0) {
    alert('Please answer at least one question before submitting.');
    return;
  }
  const unanswered = questions.length - answered;
  if (unanswered && !confirm(`You left ${unanswered} question(s) unanswered. Submit anyway?`)) return;
  try {
    const { data } = await api.post(`/topics/${encodeURIComponent(topicId)}/submit`, { answers });
    showResult(data);
  } catch (err) {
    alert(errMsg(err));
  }
}

function showResult(result) {
  const byId = Object.fromEntries(result.review.map((r) => [r.id, r]));
  const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
  const msg = pct >= 70 ? 'Awesome work! You nailed it!' : pct >= 40 ? 'Good effort — review the missed questions below.' : 'Keep practicing — every attempt makes you sharper!';

  const review = questions
    .map((q, i) => {
      const r = byId[q.id];
      const isRight = r.chosen === r.correct;
      const statusBadge = isRight
        ? `<span class="pill green">${iconSvg('check-circle')} Correct</span>`
        : r.chosen
          ? `<span class="pill red">${iconSvg('x-circle')} Incorrect</span>`
          : `<span class="pill amber">${iconSvg('alert-circle')} Skipped</span>`;

      const opts = ['a', 'b', 'c', 'd']
        .map((l) => {
          let cls = '';
          let tag = '';
          if (l === r.correct) {
            cls = 'correct';
            tag = `<span class="opt-tag" style="color:var(--green-dark)">${iconSvg('check')} Correct answer</span>`;
          } else if (l === r.chosen) {
            cls = 'wrong';
            tag = `<span class="opt-tag" style="color:var(--red)">${iconSvg('x')} Your choice</span>`;
          }
          return `<div class="option ${cls}" style="cursor:default">
            <span class="opt-letter">${l.toUpperCase()}</span>
            <span class="opt-text">${esc(q['option_' + l])}</span>
            ${tag}
          </div>`;
        })
        .join('');

      return `<div class="review-item">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">
          <h3 style="margin:0">${i + 1}. ${esc(q.question)}</h3>
          ${statusBadge}
        </div>
        ${opts}
      </div>`;
    })
    .join('');

  box.innerHTML = `
    <div class="result-banner"><img src="/images/trophy-celebrate.jpg" alt="Quiz celebration trophy"></div>
    <div class="score">${esc(result.score)} / ${esc(result.total)}</div>
    <p style="text-align:center;font-weight:700;font-size:18px;margin:8px 0 4px">${pct}% Score</p>
    <p style="text-align:center" class="muted">${msg}</p>
    <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:22px 0 28px">
      <a class="btn" href="/quiz.html?topic=${encodeURIComponent(topicId)}">${iconSvg('zap')} Try Again</a>
      <a class="btn secondary" href="/dashboard.html">${iconSvg('layout-dashboard')} Back to Dashboard</a>
    </div>
    <hr style="border:none;border-top:1px solid var(--border);margin:24px 0">
    <h2 style="display:flex;align-items:center;gap:8px;margin-bottom:16px">${iconSvg('file-text')} Detailed Answer Review</h2>
    ${review}`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
