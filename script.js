/* Tamagotchi del Reporterito — juego local, sin dependencias. */

const STORAGE_KEY = "reporterito-save-v1";
const STAT_INFO = {
  hugs: { label: "Abrazos", icon: "🫂" },
  affection: { label: "Cariño", icon: "💗" },
  messages: { label: "Mensajes", icon: "💬" },
  energy: { label: "Energía emocional", icon: "⚡" },
  trust: { label: "Confianza", icon: "🔐" }
};

const DEFAULT_STATE = {
  stats: { hugs: 68, affection: 72, messages: 61, energy: 66, trust: 74 },
  achievements: [], counts: { hugs: 0, messages: 0, piojitos: 0, thoughts: 0 },
  rewardOpened: false, startedAt: Date.now(), lastSaved: Date.now(), highLoveSince: null,
  petTaps: 0, daringUntil: 0
};

const achievementInfo = {
  firstHug: ["🫂", "Primer abrazo", "El protocolo de apapacho comenzó"],
  teAmo: ["💘", "Te amo", "Declaración oficial registrada"],
  perfectDay: ["💯", "Día perfecto", "Todas las barras al máximo"],
  survivor: ["🏅", "Sobreviviente", "Una larga guardia de amor"],
  spoiled: ["👑", "Consentido", "Recibió muchos abrazos"],
  simp: ["📸", "Simp", "Pensó demasiado en la directiva"],
  speedrun: ["💍", "Matrimonio speedrun", "Amor alto sin interrupciones"],
  burger: ["🍔", "Hamburguesa salvadora", "La energía volvió al sistema"],
  present: ["🚪", "Directiva presente", "La mejor visita del día"]
};

const moodMessages = {
  enamorado: ["El reporterito está viendo fotos de la directiva otra vez.", "Nivel de enamoramiento: peligrosamente alto.", "El reporterito sobrevivió otro día gracias a la directiva."],
  feliz: ["El reporterito anda sonriendo como menso por culpa de la directiva.", "La directiva acaba de salvar emocionalmente al reporterito.", "El reporterito recibió amor y ahora está brillando."],
  tranquilo: ["El reporterito está trabajando, pero pensando en la directiva cada 5 minutos.", "El reporterito está estable, pero necesita cariñito preventivo.", "Todo tranquilo en el departamento de amor."],
  triste: ["El reporterito está triste porque extraña a la directiva.", "El reporterito extraña a la directiva.", "Se detectó ausencia grave de amor."],
  "muy-triste": ["El reporterito lleva horas esperando un mensaje.", "Emergencia emocional: la directiva debe intervenir.", "El reporterito está en modo dramático."],
  abrazos: ["Se detectó una severa falta de abrazos.", "El reporterito necesita un abrazo urgentemente.", "Sin abrazos, el sistema del reporterito empieza a fallar."],
  esperando: ["El reporterito revisó WhatsApp por décima vez.", "El reporterito está esperando mensajito de la directiva.", "Notificación fantasma detectada."],
  dormido: ["El reporterito sueña con la directiva.", "El reporterito duerme abrazando recuerdos bonitos.", "Modo sueño activado: pensando en la directiva."],
  enfermo: ["Diagnóstico: enamorado hasta las orejas.", "El reporterito tiene sobredosis de amor.", "No hay cura. Solo más besitos."],
  atrevido: ["La directiva se veía demasiado guapa hoy.", "Pensamientos impuros detectados.", "Alerta: reporterito extremadamente enamorado."]
};

const ambientMessages = [
  "El reporterito está escribiendo un mensaje de 4 párrafos.",
  "El reporterito acaba de presumir a la directiva.",
  "El reporterito encontró una foto de ustedes y se quedó viendo 10 minutos.",
  "El reporterito fue productivo durante 3 minutos antes de pensar en la directiva.",
  "El reporterito está escuchando canciones románticas otra vez.",
  "El reporterito recibió piojito imaginario.",
  "El reporterito está contando los días para volver a verla.",
  "El reporterito activó el modo extrañar.",
  "El reporterito acaba de sonreír viendo una notificación.",
  "El reporterito está orgulloso de la directiva.",
  "Última hora: periodista local pierde la concentración por una mujer guapísima.",
  "El reporterito redactó un boletín titulado: ‘La amo mucho’."
];

let state = loadState();
let currentMood = "tranquilo";
let currentEvent = null;
let messageTimer;

const $ = (selector) => document.querySelector(selector);
const randomFrom = (array) => array[Math.floor(Math.random() * array.length)];
const clamp = (number) => Math.max(0, Math.min(100, Math.round(number)));
const average = () => Object.values(state.stats).reduce((a, b) => a + b, 0) / 5;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return structuredClone(DEFAULT_STATE);
    const elapsedMinutes = Math.min(240, (Date.now() - (saved.lastSaved || Date.now())) / 60000);
    const merged = { ...structuredClone(DEFAULT_STATE), ...saved, stats: { ...DEFAULT_STATE.stats, ...saved.stats }, counts: { ...DEFAULT_STATE.counts, ...saved.counts } };
    Object.keys(merged.stats).forEach(key => merged.stats[key] = clamp(merged.stats[key] - elapsedMinutes * .22));
    return merged;
  } catch { return structuredClone(DEFAULT_STATE); }
}

function saveState() {
  state.lastSaved = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function buildInterface() {
  $("#statusPanel").innerHTML = Object.entries(STAT_INFO).map(([key, info]) => `
    <div class="stat" data-stat="${key}">
      <div class="stat-label"><span>${info.icon} ${info.label}</span><b>0%</b></div>
      <div class="stat-track"><div class="stat-fill"></div></div>
    </div>`).join("");
  $("#achievementGrid").innerHTML = Object.entries(achievementInfo).map(([key, info]) => `
    <div class="achievement" data-achievement="${key}">
      <span class="achievement-icon">${info[0]}</span><div><strong>${info[1]}</strong><small>${info[2]}</small></div>
    </div>`).join("");
  createSky();
  render(true);
}

function createSky() {
  const sky = $("#skyEffects");
  sky.innerHTML = Array.from({ length: 34 }, (_, i) => `<i class="sky-speck" style="left:${(i * 37) % 100}%;top:${(i * 61) % 100}%;animation-delay:-${i * .17}s">${i % 3 ? "·" : "✦"}</i>`).join("") +
    Array.from({ length: 9 }, (_, i) => `<i class="sky-heart" style="left:${(i * 23 + 4) % 100}%;animation-delay:-${i * 1.1}s">♥</i>`).join("");
}

function determineMood() {
  const s = state.stats;
  const hour = new Date().getHours();
  const redBars = Object.values(s).filter(value => value < 25).length;
  if (Date.now() < state.daringUntil) return "atrevido";
  if (hour >= 23 || hour < 6) return "dormido";
  if (s.affection >= 100) return "enfermo";
  if (redBars >= 3) return "muy-triste";
  if (s.hugs < 25) return "abrazos";
  if (s.messages < 25) return "esperando";
  if (Object.values(s).every(value => value > 80)) return "enamorado";
  const avg = average();
  if (avg >= 60) return "feliz";
  if (avg >= 40) return "tranquilo";
  return "triste";
}

const moodLabel = mood => ({ enamorado: "ENAMORADO", feliz: "FELIZ", tranquilo: "TRANQUILO", triste: "TRISTE", "muy-triste": "MUY TRISTE", abrazos: "NECESITA ABRAZOS", esperando: "ESPERANDO MENSAJE", dormido: "DORMIDO", enfermo: "ENFERMO DE AMOR", atrevido: "MODO ATREVIDO" }[mood]);
const visualMood = mood => mood === "abrazos" || mood === "esperando" ? "triste" : mood === "enfermo" ? "enamorado" : mood;

function render(forceMessage = false) {
  Object.entries(state.stats).forEach(([key, value]) => {
    const element = document.querySelector(`[data-stat="${key}"]`);
    element.querySelector("b").textContent = `${clamp(value)}%`;
    element.querySelector(".stat-fill").style.width = `${clamp(value)}%`;
    element.classList.toggle("low", value < 30);
    element.classList.toggle("medium", value >= 30 && value < 55);
  });
  const newMood = determineMood();
  if (forceMessage || newMood !== currentMood) setMessage(randomFrom(moodMessages[newMood]));
  currentMood = newMood;
  const viewMood = visualMood(newMood);
  document.body.dataset.mood = viewMood;
  $("#screen").dataset.mood = viewMood;
  $("#statusChip").textContent = moodLabel(newMood);
  $("#loveLevel").textContent = Math.round(average());
  $("#pet").classList.toggle("sad", ["triste", "muy-triste", "abrazos", "esperando"].includes(newMood));
  $("#pet").classList.toggle("sleepy", newMood === "dormido");
  $("#rewardButton").classList.toggle("hidden", !(state.stats.affection > 90 && state.stats.trust > 80 && !state.rewardOpened));
  renderWeather(viewMood);
  renderAchievements();
  checkAchievements();
  saveState();
}

function renderWeather(mood) {
  const layer = $("#weatherLayer");
  if (["triste", "muy-triste"].includes(mood)) {
    if (!layer.querySelector(".rain-drop")) layer.innerHTML = Array.from({ length: 15 }, (_, i) => `<i class="rain-drop" style="left:${i * 7}%;animation-delay:-${i * .09}s"></i>`).join("");
  } else if (mood === "dormido") {
    layer.innerHTML = Array.from({ length: 16 }, (_, i) => `<i class="sky-speck" style="left:${(i * 29) % 100}%;top:${(i * 43) % 75}%">✦</i>`).join("");
  } else if (["feliz", "enamorado"].includes(mood)) {
    layer.innerHTML = Array.from({ length: 8 }, (_, i) => `<i class="sky-heart" style="left:${i * 13}%;animation-delay:-${i}s">♥</i>`).join("");
  } else layer.innerHTML = "";
}

function changeStats(changes) {
  Object.entries(changes).forEach(([key, amount]) => state.stats[key] = clamp(state.stats[key] + amount));
}

const actionMap = {
  hug: () => { changeStats({ hugs: 24, energy: 10 }); state.counts.hugs++; unlock("firstHug"); if (state.counts.hugs >= 10) unlock("spoiled"); react("Abrazo recibido. Sistema calentito.", "🫂"); },
  message: () => { changeStats({ messages: 25, affection: 9 }); state.counts.messages++; react("¡Mensajito de la directiva! +25 mensajes", "💬"); },
  love: () => { changeStats({ affection: 28, trust: 5 }); unlock("teAmo"); react("El reporterito se puso rojo. +28 cariño", "💘"); },
  piojito: () => { changeStats({ affection: 15, hugs: 13, trust: 12 }); state.counts.piojitos++; react("Piojito premium aplicado con éxito.", "✨"); },
  visit: () => { Object.keys(state.stats).forEach(key => state.stats[key] = Math.max(state.stats[key], 96)); unlock("present"); react("¡LA DIRECTIVA ESTÁ AQUÍ!", "🚪", 18); },
  burger: () => { changeStats({ energy: 30, affection: 5 }); unlock("burger"); react("Hamburguesa táctica entregada. +30 energía", "🍔"); },
  reward: openReward
};

function handleAction(action) {
  if (!actionMap[action]) return;
  actionMap[action]();
  render();
}

function react(message, icon = "♥", hearts = 7) {
  setMessage(message);
  $("#pet").classList.remove("jump");
  void $("#pet").offsetWidth;
  $("#pet").classList.add("jump");
  $("#screen").classList.add("flash");
  setTimeout(() => $("#screen").classList.remove("flash"), 450);
  burstHearts(hearts, icon);
}

function burstHearts(count = 8, icon = "♥") {
  const box = $("#heartBurst");
  const rect = $("#pet").getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const heart = document.createElement("i");
    heart.className = "burst-heart";
    heart.textContent = icon;
    heart.style.left = `${rect.left + rect.width / 2}px`; heart.style.top = `${rect.top + rect.height / 2}px`;
    heart.style.setProperty("--x", `${(Math.random() - .5) * 260}px`); heart.style.setProperty("--y", `${-60 - Math.random() * 180}px`); heart.style.setProperty("--r", `${(Math.random() - .5) * 90}deg`);
    box.appendChild(heart); setTimeout(() => heart.remove(), 1500);
  }
}

function setMessage(message) {
  const output = $("#moodMessage");
  output.textContent = "";
  let index = 0;
  clearInterval(messageTimer);
  messageTimer = setInterval(() => { output.textContent += message[index++] || ""; if (index >= message.length) clearInterval(messageTimer); }, 15);
}

function unlock(key) {
  if (state.achievements.includes(key)) return;
  state.achievements.push(key);
  const info = achievementInfo[key];
  toast(info[0], "LOGRO DESBLOQUEADO", info[1]);
  renderAchievements();
}

function renderAchievements() {
  document.querySelectorAll("[data-achievement]").forEach(card => card.classList.toggle("unlocked", state.achievements.includes(card.dataset.achievement)));
}

function checkAchievements() {
  if (Object.values(state.stats).every(value => value === 100)) unlock("perfectDay");
  if (Date.now() - state.startedAt > 12 * 60 * 1000) unlock("survivor");
  if (state.counts.thoughts >= 8) unlock("simp");
  if (state.stats.affection > 90 && state.stats.trust > 80) {
    if (!state.highLoveSince) state.highLoveSince = Date.now();
    if (Date.now() - state.highLoveSince > 4 * 60 * 1000) unlock("speedrun");
  } else state.highLoveSince = null;
}

function toast(icon, title, text) {
  const element = document.createElement("div");
  element.className = "toast";
  element.innerHTML = `<span>${icon}</span><div><b>${title}</b><small>${text}</small></div>`;
  $("#toastStack").appendChild(element);
  setTimeout(() => element.remove(), 3700);
}

const events = [
  { icon: "🍽️", title: "Hambre", text: "El reporterito tiene hambre.", choices: [{ label: "Mandar hamburguesa", result: () => { changeStats({ energy: 30, affection: 5 }); unlock("burger"); react("¡Hamburguesa salvadora! +30 energía", "🍔"); } }] },
  { icon: "📞", title: "Llamada de la directiva", text: "La directiva está llamando.", choices: [{ label: "Contestar", result: () => { changeStats({ affection: 30, messages: 20, trust: 10 }); react("Su voz arregló todo. +30 cariño", "💞"); } }] },
  { icon: "💌", title: "Carta inesperada", text: "La directiva dejó una carta.", choices: [{ label: "Abrir carta", result: () => showLetter("Una carta inesperada", "Hola, reporterito: solo paso a recordarte que te quiero muchísimo, que estoy orgullosa de ti y que siempre quiero verte sonreír. Sigue siendo tú, que así me encantas.") }] },
  { icon: "⚠️", title: "Directiva enojada", text: "La directiva parece molesta.", choices: [
    { label: "Escuchar", result: () => { changeStats({ trust: 40 }); react("Escucha activa: +40 confianza", "💚"); } },
    { label: "Discutir", danger: true, result: () => { changeStats({ trust: -20, affection: -5 }); react("-20 inteligencia emocional", "💥", 4); } }
  ] },
  { icon: "💋", title: "Bono de besitos", text: "La directiva aprobó un bono extraordinario.", choices: [{ label: "Recibir bono", result: () => { state.stats.affection = 100; changeStats({ hugs: 18, energy: 15 }); react("¡Bono depositado! Cariño al máximo.", "💋", 14); } }] }
];

function showRandomEvent() {
  if (currentEvent || document.visibilityState === "hidden") return;
  currentEvent = randomFrom(events);
  $("#eventIcon").textContent = currentEvent.icon;
  $("#eventTitle").textContent = currentEvent.title;
  $("#eventText").textContent = currentEvent.text;
  $("#eventActions").innerHTML = currentEvent.choices.map((choice, index) => `<button data-choice="${index}" class="${choice.danger ? "danger" : ""}">${choice.label}</button>`).join("");
  openModal("eventModal");
}

function resolveEvent(index) {
  if (!currentEvent) return;
  const choice = currentEvent.choices[index];
  closeModal("eventModal");
  currentEvent = null;
  choice.result(); render();
}

function openReward() {
  state.rewardOpened = true;
  showLetter("Recompensa secreta", "La directiva ha aprobado oficialmente que el reporterito reciba besitos ilimitados. Gracias por cuidarlo, quererlo y hacerlo sobrevivir otro día. Este reporterito vive más bonito porque existe usted.");
  burstHearts(20, "♥"); render();
}

function showLetter(title, text) {
  $("#letterTitle").textContent = title; $("#letterText").textContent = text; openModal("letterModal");
}
function openModal(id) { $("#" + id).classList.remove("hidden"); }
function closeModal(id) { $("#" + id).classList.add("hidden"); }

function tapPet() {
  state.petTaps++;
  react(randomFrom(["El reporterito recibió una caricia digital.", "Je. La directiva lo tocó.", "El reporterito intenta mantener la compostura."]), "♥", 3);
  if (state.petTaps >= 7 && state.stats.affection > 70) {
    state.petTaps = 0; state.daringUntil = Date.now() + 25000;
    toast("🚨", "ESTADO RARO", "Modo atrevido desbloqueado");
  }
  render();
}

function updateClock() {
  const now = new Date();
  $("#clock").textContent = now.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
  $("#dayCounter").textContent = `DÍA ${Math.max(1, Math.floor((Date.now() - state.startedAt) / 86400000) + 1)}`;
}

function decay() {
  const rates = { hugs: -.8, affection: -.45, messages: -.75, energy: -.6, trust: -.25 };
  changeStats(rates); render();
}

document.addEventListener("click", event => {
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) handleAction(actionButton.dataset.action);
  const choiceButton = event.target.closest("[data-choice]");
  if (choiceButton) resolveEvent(Number(choiceButton.dataset.choice));
  const closeButton = event.target.closest("[data-close]");
  if (closeButton) closeModal(closeButton.dataset.close);
});

$("#pet").addEventListener("click", tapPet);
$("#helpButton").addEventListener("click", () => openModal("helpModal"));
document.querySelectorAll(".modal-backdrop").forEach(modal => modal.addEventListener("click", event => { if (event.target === modal && modal.id !== "eventModal") closeModal(modal.id); }));
document.addEventListener("keydown", event => { if (event.key === "Escape") document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach(modal => { if (modal.id !== "eventModal") closeModal(modal.id); }); });
window.addEventListener("beforeunload", saveState);

buildInterface(); updateClock();
setInterval(updateClock, 30000);
setInterval(decay, 20000);
setInterval(() => {
  if (!currentEvent) {
    setMessage(randomFrom(ambientMessages)); state.counts.thoughts++; checkAchievements(); saveState();
  }
}, 24000);
setTimeout(showRandomEvent, 35000);
setInterval(showRandomEvent, 70000 + Math.random() * 25000);

