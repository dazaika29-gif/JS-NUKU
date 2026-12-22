const $ = (id) => document.getElementById(id);

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+?"
};
const COMMON = ["123456", "password", "qwerty", "111111", "123456789", "12345678", "1234", "0000", "qwerty123", "пароль"];
const NAMES = { weak: "Слабый", medium: "Средний", strong: "Сильный" };


function randomInt(max) {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do { crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
  return buffer[0] % max;
}

const pick = (text) => text[randomInt(text.length)];

function generate() {
  const length = Number($("length").value);
  const groups = $("type").value === "pin"
    ? [SETS.digits]
    : Object.keys(SETS).filter((key) => $(key).checked).map((key) => SETS[key]);

  if (groups.length === 0) {
    $("message").textContent = "Выберите хотя бы один набор символов.";
    return;
  }

  const chars = groups.map(pick);
  const all = groups.join("");
  while (chars.length < length) chars.push(pick(all));

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  const value = chars.join("");
  $("result").textContent = value;
  $("message").textContent = "";
  addToHistory(value);
}


function evaluate(value) {
  const tips = [];
  const isPin = /^\d+$/.test(value);
  let level;

  if (isPin) {
    level = value.length >= 8 ? "strong" : value.length >= 6 ? "medium" : "weak";
    if (value.length < 6) tips.push("Сделайте PIN не короче 6 цифр");
  } else {
    let kinds = 0;
    if (/[a-zа-яё]/.test(value)) kinds++;
    if (/[A-ZА-ЯЁ]/.test(value)) kinds++;
    if (/\d/.test(value)) kinds++;
    if (/[^a-zA-Zа-яА-ЯёЁ\d]/.test(value)) kinds++;

    if (value.length >= 12 && kinds >= 3) level = "strong";
    else if (value.length >= 8 && kinds >= 2) level = "medium";
    else level = "weak";

    if (value.length < 12) tips.push("Увеличьте длину до 12 символов и больше");
    if (kinds < 3) tips.push("Смешайте буквы разного регистра, цифры и символы");
  }

  if (COMMON.includes(value.toLowerCase())) {
    level = "weak";
    tips.push("Это один из самых популярных паролей");
  }
  if (/(.)\1\1/.test(value)) {
    level = "weak";
    tips.push("Не повторяйте один символ 3 раза подряд");
  }
  if (/1234|2345|3456|4567|5678|6789|abcd|qwer/i.test(value)) {
    level = "weak";
    tips.push("Уберите последовательности вроде 1234 или qwer");
  }
  return { level, tips };
}

function showStrength() {
  const value = $("check").value;
  $("tips").innerHTML = "";

  if (!value) {
    $("bar").className = "";
    $("strength").className = "";
    $("strength").textContent = "Начните вводить";
    return;
  }

  const { level, tips } = evaluate(value);
  $("bar").className = level;
  $("strength").className = level;
  $("strength").textContent = NAMES[level];
  tips.forEach((tip) => {
    const li = document.createElement("li");
    li.textContent = tip;
    $("tips").append(li);
  });
}


let history_ = [];
try {
  history_ = JSON.parse(localStorage.getItem("passwordHistory")) || [];
} catch (e) {}

function saveHistory() {
  try {
    localStorage.setItem("passwordHistory", JSON.stringify(history_));
  } catch (e) {}
}

function addToHistory(value) {
  history_.unshift({ value, level: evaluate(value).level, date: new Date().toLocaleString("ru-RU") });
  history_ = history_.slice(0, 10);
  saveHistory();
  renderHistory();
}

function renderHistory() {
  $("history").innerHTML = "";
  if (history_.length === 0) {
    $("history").innerHTML = "<li>Пока пусто. Сгенерируйте первый пароль.</li>";
    return;
  }
  history_.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item.value;
    const info = document.createElement("small");
    info.className = item.level;
    info.textContent = `${NAMES[item.level]}, ${item.date}`;
    li.append(info);
    $("history").append(li);
  });
}


$("generate").addEventListener("click", generate);
$("check").addEventListener("input", showStrength);

$("length").addEventListener("input", () => {
  $("lengthValue").textContent = $("length").value;
});

$("type").addEventListener("change", () => {
  const isPin = $("type").value === "pin";
  $("options").hidden = isPin;
  $("length").min = isPin ? 4 : 6;
  $("length").max = isPin ? 12 : 32;
  $("length").value = isPin ? 6 : 12;
  $("lengthValue").textContent = $("length").value;
});

$("copy").addEventListener("click", async () => {
  const value = $("result").textContent;
  if (value === "—") return;
  try {
    await navigator.clipboard.writeText(value);
    $("message").textContent = "Скопировано";
  } catch (e) {
    $("message").textContent = "Не удалось скопировать. Выделите текст вручную.";
  }
});

$("show").addEventListener("click", () => {
  const hidden = $("check").type === "password";
  $("check").type = hidden ? "text" : "password";
  $("show").textContent = hidden ? "Скрыть" : "Показать";
});

$("clear").addEventListener("click", () => {
  history_ = [];
  saveHistory();
  renderHistory();
});

renderHistory();