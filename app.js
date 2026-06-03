(function () {
  const STORAGE_KEY = "spiritualGifts.surveys.v1";
  const CURRENT_KEY = "spiritualGifts.currentId.v1";

  const app = document.getElementById("app");
  const navHome = document.getElementById("nav-home");
  const navAbout = document.getElementById("nav-about");

  navHome.addEventListener("click", () => renderHome());
  navAbout.addEventListener("click", () => renderAbout());

  function setActiveNav(which) {
    navHome.classList.toggle("active", which === "home");
    navAbout.classList.toggle("active", which === "about");
  }

  // ---------- Storage ----------
  function loadAll() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return [];
    }
  }
  function saveAll(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
  function getById(id) {
    return loadAll().find(s => s.id === id);
  }
  function upsert(survey) {
    const list = loadAll();
    const idx = list.findIndex(s => s.id === survey.id);
    survey.updatedAt = Date.now();
    if (idx >= 0) list[idx] = survey;
    else list.unshift(survey);
    saveAll(list);
  }
  function remove(id) {
    saveAll(loadAll().filter(s => s.id !== id));
  }
  function newSurvey() {
    return {
      id: "s_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      name: "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      completedAt: null,
      currentIndex: 0,
      answers: new Array(QUESTIONS.length).fill(null)
    };
  }

  // ---------- Helpers ----------
  function fmtDate(ts) {
    const d = new Date(ts);
    return d.toLocaleString();
  }
  function answeredCount(survey) {
    return survey.answers.filter(a => a !== null).length;
  }
  function isComplete(survey) {
    return answeredCount(survey) === QUESTIONS.length;
  }

  // ---------- Views ----------
  function renderHome() {
    setActiveNav("home");
    const tpl = document.getElementById("tpl-home").content.cloneNode(true);
    app.innerHTML = "";
    app.appendChild(tpl);

    document.getElementById("start-new").addEventListener("click", () => {
      const s = newSurvey();
      upsert(s);
      localStorage.setItem(CURRENT_KEY, s.id);
      renderSurvey(s.id);
    });

    const list = loadAll().sort((a, b) => b.updatedAt - a.updatedAt);
    const container = document.getElementById("saved-list");
    if (list.length === 0) {
      container.innerHTML = `<p class="muted">No saved surveys yet. Click "Start New Survey" to begin.</p>`;
      return;
    }
    container.innerHTML = "";
    list.forEach(s => {
      const row = document.createElement("div");
      row.className = "saved-row";
      const status = isComplete(s)
        ? `Completed ${fmtDate(s.completedAt || s.updatedAt)}`
        : `In progress (${answeredCount(s)}/${QUESTIONS.length}) — saved ${fmtDate(s.updatedAt)}`;
      row.innerHTML = `
        <div class="saved-meta">
          <span class="saved-name">${escapeHtml(s.name || "(unnamed)")}</span>
          <span class="saved-status">${status}</span>
        </div>
        <div class="actions" style="margin:0;">
          <button data-action="open">${isComplete(s) ? "View Results" : "Continue"}</button>
          <button data-action="delete" class="danger">Delete</button>
        </div>
      `;
      row.querySelector('[data-action="open"]').addEventListener("click", () => {
        if (isComplete(s)) renderResults(s.id);
        else renderSurvey(s.id);
      });
      row.querySelector('[data-action="delete"]').addEventListener("click", () => {
        if (confirm(`Delete survey for "${s.name || "(unnamed)"}"? This cannot be undone.`)) {
          remove(s.id);
          renderHome();
        }
      });
      container.appendChild(row);
    });
  }

  function renderAbout() {
    setActiveNav("about");
    const tpl = document.getElementById("tpl-about").content.cloneNode(true);
    app.innerHTML = "";
    app.appendChild(tpl);
  }

  function renderSurvey(id) {
    setActiveNav("home");
    const survey = getById(id);
    if (!survey) return renderHome();
    if (isComplete(survey)) return renderResults(id);

    // Find first unanswered if currentIndex is past it
    if (survey.currentIndex >= QUESTIONS.length) {
      survey.currentIndex = survey.answers.findIndex(a => a === null);
      if (survey.currentIndex < 0) survey.currentIndex = QUESTIONS.length - 1;
    }

    const idx = survey.currentIndex;
    const answered = answeredCount(survey);
    const pct = Math.round((answered / QUESTIONS.length) * 100);
    const currentValue = survey.answers[idx];

    app.innerHTML = `
      <section class="card">
        <div class="progress-wrap">
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div class="progress-label">
            <span>Question ${idx + 1} of ${QUESTIONS.length}</span>
            <span>${answered} answered (${pct}%)</span>
          </div>
        </div>

        <div class="name-block" style="margin-bottom:1.25rem;">
          <label class="muted" for="survey-name">Your name (optional)</label>
          <input id="survey-name" class="name-input" type="text" maxlength="80"
            placeholder="e.g. Alex" value="${escapeHtml(survey.name || "")}" />
        </div>

        <div class="question-num">Statement ${idx + 1}</div>
        <p class="question-text">${escapeHtml(QUESTIONS[idx])}</p>

        <div class="choices" id="choices"></div>

        <div class="nav-buttons">
          <button id="prev-btn" ${idx === 0 ? "disabled" : ""}>← Previous</button>
          <button id="exit-btn">Save &amp; Exit</button>
          <button id="next-btn" class="primary" ${currentValue == null ? "disabled" : ""}>
            ${idx === QUESTIONS.length - 1 ? "Finish →" : "Next →"}
          </button>
        </div>
      </section>
    `;

    const choicesEl = document.getElementById("choices");
    SCALE.forEach(opt => {
      const btn = document.createElement("button");
      btn.className = "choice" + (currentValue === opt.value ? " selected" : "");
      btn.innerHTML = `<span class="num">${opt.value}</span><span class="label">${escapeHtml(opt.label)}</span>`;
      btn.addEventListener("click", () => {
        const s = getById(id);
        s.answers[idx] = opt.value;
        upsert(s);
        // auto-advance after a brief tick, but only if not the last unanswered question
        if (idx < QUESTIONS.length - 1) {
          s.currentIndex = idx + 1;
          upsert(s);
          renderSurvey(id);
        } else {
          renderSurvey(id); // re-render to enable Finish button
        }
      });
      choicesEl.appendChild(btn);
    });

    document.getElementById("survey-name").addEventListener("input", (e) => {
      const s = getById(id);
      s.name = e.target.value;
      upsert(s);
    });

    document.getElementById("prev-btn").addEventListener("click", () => {
      const s = getById(id);
      s.currentIndex = Math.max(0, idx - 1);
      upsert(s);
      renderSurvey(id);
    });

    document.getElementById("exit-btn").addEventListener("click", () => {
      renderHome();
    });

    document.getElementById("next-btn").addEventListener("click", () => {
      const s = getById(id);
      if (s.answers[idx] == null) return;
      if (idx === QUESTIONS.length - 1) {
        if (isComplete(s)) {
          s.completedAt = Date.now();
          upsert(s);
          renderResults(id);
        } else {
          // jump to first unanswered
          const firstMissing = s.answers.findIndex(a => a === null);
          s.currentIndex = firstMissing;
          upsert(s);
          renderSurvey(id);
        }
      } else {
        s.currentIndex = idx + 1;
        upsert(s);
        renderSurvey(id);
      }
    });
  }

  function computeScores(survey) {
    return GIFTS.map(g => {
      const total = g.items.reduce((sum, n) => sum + (survey.answers[n - 1] || 0), 0);
      return { name: g.name, total, items: g.items };
    });
  }

  function renderResults(id) {
    setActiveNav("home");
    const survey = getById(id);
    if (!survey) return renderHome();
    const scores = computeScores(survey);
    const sorted = [...scores].sort((a, b) => b.total - a.total);
    const topThree = sorted.slice(0, 3);
    const maxScore = 25;

    app.innerHTML = `
      <section class="card">
        <h2>Results${survey.name ? ` — ${escapeHtml(survey.name)}` : ""}</h2>
        <p class="muted results-summary">
          Completed ${fmtDate(survey.completedAt || survey.updatedAt)} · Each gift is scored 5–25
        </p>

        <div class="top-gifts">
          <h3>Your Top Gifts</h3>
          <ol>
            ${topThree.map(g => `<li><strong>${escapeHtml(g.name)}</strong> — ${g.total}</li>`).join("")}
          </ol>
        </div>

        <h3>Profile</h3>
        <div class="legend"><span>0</span><span>5</span><span>10</span><span>15</span><span>20</span><span>25</span></div>
        <div id="chart"></div>

        <h3 style="margin-top:1.5rem;">Reflection</h3>
        <p class="muted">Gifts with longer bars are areas where you appear strongest. Shorter bars indicate gifts in which you appear less strong. Take time to pray about how God might use the gifts you've begun to discover.</p>

        <div class="actions">
          <button id="back-btn" class="primary">Back to Home</button>
          <button id="retake-btn">Retake</button>
        </div>
      </section>
    `;

    const chart = document.getElementById("chart");
    const topNames = new Set(topThree.map(g => g.name));
    scores.forEach(g => {
      const pct = (g.total / maxScore) * 100;
      const row = document.createElement("div");
      row.className = "gift-row";
      row.innerHTML = `
        <div class="gift-name">${escapeHtml(g.name)}</div>
        <div class="gift-bar-wrap"><div class="gift-bar ${topNames.has(g.name) ? "top" : ""}" style="width:${pct}%"></div></div>
        <div class="gift-score">${g.total}</div>
      `;
      chart.appendChild(row);
    });

    document.getElementById("back-btn").addEventListener("click", renderHome);
    document.getElementById("retake-btn").addEventListener("click", () => {
      const s = newSurvey();
      s.name = survey.name;
      upsert(s);
      renderSurvey(s.id);
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  // ---------- Init ----------
  renderHome();
})();
