const ratesToUsd = {
  USD: 1,
  EUR: 1.08,
  RUB: 0.0108,
  CNY: 0.138,
  KZT: 0.0022,
  TRY: 0.031,
  AED: 0.2723,
  SAR: 0.2666,
  MYR: 0.213,
};

const currencyLabels = {
  USD: "USD - Доллар США",
  EUR: "EUR - Евро",
  RUB: "RUB - Российский рубль",
  CNY: "CNY - Китайский юань",
  KZT: "KZT - Казахстанский тенге",
  TRY: "TRY - Турецкая лира",
  AED: "AED - Дирхам ОАЭ",
  SAR: "SAR - Саудовский риял",
  MYR: "MYR - Малайзийский ринггит",
};

const corridorPairs = [
  ["RUB", "AED", "Россия - ОАЭ"],
  ["RUB", "SAR", "Россия - Саудовская Аравия"],
  ["USD", "RUB", "Долларовые контракты"],
  ["CNY", "RUB", "Китайский экспорт"],
  ["MYR", "USD", "Малайзия - международные сделки"],
  ["KZT", "RUB", "ЕАЭС логистика"],
];

let isHostSessionActive = true;
let latestConversion = null;

const elements = {
  sessionDot: document.querySelector("#sessionDot"),
  sessionStatus: document.querySelector("#sessionStatus"),
  userName: document.querySelector("#userName"),
  userRole: document.querySelector("#userRole"),
  miniappName: document.querySelector("#miniappName"),
  amountInput: document.querySelector("#amountInput"),
  fromCurrency: document.querySelector("#fromCurrency"),
  toCurrency: document.querySelector("#toCurrency"),
  resultValue: document.querySelector("#resultValue"),
  rateLine: document.querySelector("#rateLine"),
  corridorList: document.querySelector("#corridorList"),
  swapBtn: document.querySelector("#swapBtn"),
  calculateBtn: document.querySelector("#calculateBtn"),
};

function setSessionState(mode) {
  const labels = {
    host: "SSO активен через host bridge",
    launch_token: "SSO активен через launch token",
    access_token: "SSO активен через access token админки",
    no_context: "SSO контекст не получен",
    logout: "Сессия завершена host-приложением",
  };

  elements.sessionStatus.textContent = labels[mode] || labels.no_context;
  elements.sessionDot.dataset.mode = mode;
}

function normalizeContext(context) {
  const user = context?.user || {};
  const miniapp = context?.miniapp || {};

  return {
    user: {
      id: user.id || user.user_id || "",
      name: user.name || user.email || "Гость форума",
      email: user.email || "",
      role: user.role || "-",
    },
    miniapp: {
      id: miniapp.id || "forum-currency-calculator",
      title: miniapp.title || miniapp.name || "Forum Currency Calculator",
    },
  };
}

function applyContext(context, mode) {
  const normalized = normalizeContext(context);

  elements.userName.textContent = normalized.user.name;
  elements.userRole.textContent = normalized.user.role;
  elements.miniappName.textContent = normalized.miniapp.title;
  setSessionState(mode);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatMoney(value, currency) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency,
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value);
}

function getRate(from, to) {
  return ratesToUsd[from] / ratesToUsd[to];
}

function getAmount() {
  return Number(String(elements.amountInput.value || "0").replace(",", ".")) || 0;
}

function renderCurrencyOptions() {
  const options = Object.keys(ratesToUsd)
    .map((code) => `<option value="${code}">${escapeHtml(currencyLabels[code])}</option>`)
    .join("");

  elements.fromCurrency.innerHTML = options;
  elements.toCurrency.innerHTML = options;
  elements.fromCurrency.value = "RUB";
  elements.toCurrency.value = "AED";
}

function renderCorridors() {
  elements.corridorList.innerHTML = corridorPairs
    .map(([from, to, label]) => {
      const rate = getRate(from, to);

      return `
        <button class="corridor-card" type="button" data-from="${from}" data-to="${to}">
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(from)} → ${escapeHtml(to)}</strong>
          <small>1 ${escapeHtml(from)} ≈ ${rate.toFixed(4)} ${escapeHtml(to)}</small>
        </button>
      `;
    })
    .join("");

  window.MiniappSDK.reportHeight();
}

function calculate(options = {}) {
  const amount = getAmount();
  const from = elements.fromCurrency.value;
  const to = elements.toCurrency.value;
  const rate = getRate(from, to);
  const result = amount * rate;

  latestConversion = {
    id: `fx_${Date.now()}`,
    amount,
    from_currency: from,
    to_currency: to,
    rate,
    result,
    user_id: normalizeContext(window.MiniappSDK.getContext()).user.id,
  };

  elements.resultValue.textContent = formatMoney(result, to);
  elements.rateLine.textContent = `1 ${from} ≈ ${rate.toFixed(4)} ${to} · индикативный курс`;

  if (options.emit && isHostSessionActive) {
    window.MiniappSDK.emit("CURRENCY_CONVERSION_CALCULATED", latestConversion);
  }

  window.MiniappSDK.reportHeight();
}

function setControlsEnabled(isEnabled) {
  document.querySelectorAll("button, input, select").forEach((control) => {
    control.disabled = !isEnabled;
  });
}

function setupEvents() {
  elements.amountInput.addEventListener("input", () => calculate());
  elements.fromCurrency.addEventListener("change", () => calculate());
  elements.toCurrency.addEventListener("change", () => calculate());

  elements.swapBtn.addEventListener("click", () => {
    const oldFrom = elements.fromCurrency.value;
    elements.fromCurrency.value = elements.toCurrency.value;
    elements.toCurrency.value = oldFrom;
    calculate({ emit: true });
  });

  elements.calculateBtn.addEventListener("click", () => calculate({ emit: true }));

  document.querySelectorAll("[data-amount]").forEach((button) => {
    button.addEventListener("click", () => {
      elements.amountInput.value = button.dataset.amount;
      calculate({ emit: true });
    });
  });

  elements.corridorList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-from][data-to]");

    if (!button) {
      return;
    }

    elements.fromCurrency.value = button.dataset.from;
    elements.toCurrency.value = button.dataset.to;
    calculate({ emit: true });
  });

  window.MiniappSDK.on("logout", () => {
    isHostSessionActive = false;
    setSessionState("logout");
    setControlsEnabled(false);
  });
}

async function init() {
  window.MiniappSDK.on("context", ({ context, mode }) => {
    applyContext(context, mode);
  });

  const result = await window.MiniappSDK.init({
    miniappId: "forum-currency-calculator",
    miniappName: "Forum Currency Calculator",
  });

  applyContext(result.context, result.mode);
  renderCurrencyOptions();
  renderCorridors();
  setupEvents();
  calculate();

  window.MiniappSDK.emit("MINIAPP_OPENED", {
    miniapp_id: "forum-currency-calculator",
    mode: result.mode,
    launch_token_present: Boolean(window.MiniappSDK.getLaunchToken()),
    access_token_present: Boolean(window.MiniappSDK.getAccessToken()),
  });
}

init();
