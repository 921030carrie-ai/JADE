let rulesData = null;
let currentStepIndex = 0;
const selectedAnswers = {};

async function init() {
  const res = await fetch("./data/jade_rules.json");
  rulesData = await res.json();
  renderStep();
}

function renderStep() {
  const quizArea = document.getElementById("quiz-area");
  const resultArea = document.getElementById("result-area");
  resultArea.classList.add("hidden");
  quizArea.classList.remove("hidden");

  const step = rulesData.steps[currentStepIndex];
  const savedChoice = selectedAnswers[step.id];

  const optionsHtml = step.options
    .map((opt, idx) => {
      const checked = savedChoice === idx ? "checked" : "";
      return `
        <label class="option-card">
          <input type="radio" name="${step.id}" value="${idx}" ${checked} />
          <span>${opt.label}</span>
        </label>
      `;
    })
    .join("");

  quizArea.innerHTML = `
    <section class="card">
      <div class="progress">第 ${currentStepIndex + 1} / ${rulesData.steps.length} 步</div>
      <h2>${step.title}</h2>
      <p class="guide">${step.guide}</p>
      <div class="options">${optionsHtml}</div>
      <div class="actions">
        ${currentStepIndex > 0 ? `<button id="prev-btn" type="button">上一題</button>` : ""}
        <button id="next-btn" type="button">${
          currentStepIndex === rulesData.steps.length - 1 ? "查看分析結果" : "下一步"
        }</button>
      </div>
    </section>
  `;

  if (currentStepIndex > 0) {
    document.getElementById("prev-btn").addEventListener("click", () => {
      currentStepIndex -= 1;
      renderStep();
    });
  }

  document.getElementById("next-btn").addEventListener("click", () => {
    const selected = document.querySelector(`input[name="${step.id}"]:checked`);
    if (!selected) {
      alert("請先選擇一項觀察結果再繼續。");
      return;
    }
    selectedAnswers[step.id] = Number(selected.value);

    if (currentStepIndex < rulesData.steps.length - 1) {
      currentStepIndex += 1;
      renderStep();
    } else {
      renderResult();
    }
  });
}

function renderResult() {
  const quizArea = document.getElementById("quiz-area");
  const resultArea = document.getElementById("result-area");
  quizArea.classList.add("hidden");
  resultArea.classList.remove("hidden");

  const totals = { xinjiang: 0, russia: 0, qinghai: 0, korea: 0 };

  ["step1", "step2"].forEach((stepId) => {
    const step = rulesData.steps.find((s) => s.id === stepId);
    const opt = step.options[selectedAnswers[stepId]];
    if (opt && opt.scores) {
      Object.keys(totals).forEach((key) => {
        totals[key] += opt.scores[key] || 0;
      });
    }
  });

  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const topScore = sorted[0][1];
  const topOrigins = sorted.filter(([, score]) => score === topScore).map(([key]) => key);

  const step3 = rulesData.steps.find((s) => s.id === "step3");
  const fakeChoice = step3.options[selectedAnswers["step3"]];

  const originCardsHtml = topOrigins
    .map((key) => {
      const info = rulesData.origins[key];
      return `
        <div class="result-box">
          <h3>產地傾向：${info.name}（得分：${totals[key]}）</h3>
          <p>${info.summary}</p>
          <p class="tip"><strong>實操提醒：</strong>${info.tips}</p>
        </div>
      `;
    })
    .join("");

  const riskBadgeClass =
    fakeChoice.fakeRisk === "high" ? "risk-high" : "risk-normal";

  resultArea.innerHTML = `
    <section class="card">
      <h2>分析結果總覽</h2>
      ${originCardsHtml}
      <div class="result-box ${riskBadgeClass}">
        <h3>假籽料排查提示</h3>
        <p>${fakeChoice.fakeNote}</p>
      </div>
      <div class="actions">
        <button id="restart-btn" type="button">重新分析另一件</button>
      </div>
    </section>
  `;

  document.getElementById("restart-btn").addEventListener("click", () => {
    currentStepIndex = 0;
    Object.keys(selectedAnswers).forEach((k) => delete selectedAnswers[k]);
    renderStep();
  });
}

init();
