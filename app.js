/* Utilitaires */
const qs = s => document.querySelector(s);
const qsa = s => [...document.querySelectorAll(s)];

const state = {
  step: 0,
  steps: [],
  tips: [
    "Analyse des informations…",
    "Génération des sections…",
    "Mise en page & relecture…",
    "Préparation de l’aperçu…"
  ],
  delivery: "pdf",
  basePrice: 29,
  paperFees: 6
};

document.addEventListener("DOMContentLoaded", () => {
  // Année footer
  qs("#year").textContent = new Date().getFullYear();

  // Thème
  const themeBtn = qs("#themeToggle");
  themeBtn?.addEventListener("click", () => {
    const root = document.documentElement;
    const isDark = root.getAttribute("data-theme") === "dark";
    root.setAttribute("data-theme", isDark ? "light" : "dark");
    themeBtn.setAttribute("aria-pressed", String(!isDark));
  });

  // Onboarding
  const form = qs("#onboardingForm");
  state.steps = qsa(".step");
  updateProgress();

  qsa(".next").forEach(btn => btn.addEventListener("click", nextStep));
  qsa(".prev").forEach(btn => btn.addEventListener("click", prevStep));
  form?.addEventListener("submit", handleSubmit);

  // Delivery change
  qsa('input[name="delivery"]').forEach(radio => {
    radio.addEventListener("change", (e) => {
      state.delivery = e.target.value;
    });
  });

  // Preview actions
  qs("#refreshPreview")?.addEventListener("click", () => {
    pulseTimeline();
  });

  // Paiement
  const payForm = qs("#payForm");
  payForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const total = computeTotal();
    alert(`✅ Paiement de €${total} confirmé !\nVous recevrez un email avec votre PDF et les infos de suivi.`);
  });

  // Chatbot
  setupChatbot();
});

/* Étapes onboarding */
function nextStep(){
  // Validation minimale du step courant
  const current = state.steps[state.step];
  const required = [...current.querySelectorAll("[required]")];
  const invalid = required.find(el => !el.value?.trim());
  if(invalid){ invalid.focus(); invalid.setAttribute("aria-invalid","true"); return; }

  state.step = Math.min(state.step + 1, state.steps.length - 1);
  renderSteps();
}
function prevStep(){
  state.step = Math.max(state.step - 1, 0);
  renderSteps();
}
function renderSteps(){
  state.steps.forEach((s, i)=> s.classList.toggle("active", i === state.step));
  updateProgress();
}
function updateProgress(){
  const pct = Math.round((state.step) / (state.steps.length - 1) * 100);
  const bar = qs("#progressBar");
  const pr = qs(".progress");
  bar.style.width = `${pct}%`;
  pr.setAttribute("aria-valuenow", String(pct));
}

/* Soumission : simule la production + aperçu */
function handleSubmit(e){
  e.preventDefault();
  // Récupère infos
  const docType = qs("#docType").value || "—";
  const delivery = (qs('input[name="delivery"]:checked')?.value || "pdf").toUpperCase();
  qs("#sumDocType").textContent = docType;
  qs("#sumDelivery").textContent = delivery === "PDF" ? "PDF par email" : "Papier (suivi)";
  updateAmounts();

  // UI : processing
  showProcessing(true);
  simulateProcessing().then(()=>{
    showProcessing(false);
    showPreview(true);
    pulseTimeline(true);
  });
}
function showProcessing(show){
  const el = qs("#processing");
  el.hidden = !show;
}
function showPreview(show){
  qs("#preview").hidden = !show;
}
function simulateProcessing(){
  return new Promise(resolve=>{
    const tip = qs("#processingTip");
    let i = 0;
    const iv = setInterval(()=>{
      tip.textContent = state.tips[i % state.tips.length];
      i++;
      if(i>state.tips.length+2){
        clearInterval(iv);
        resolve();
      }
    }, 700);
  });
}
function pulseTimeline(reset){
  const items = qsa(".timeline li");
  if(reset){
    items.forEach(li=>{
      li.classList.remove("done","active");
    });
  }
  let idx = 0;
  const iv = setInterval(()=>{
    items.forEach((li,i)=>{
      li.classList.toggle("done", i < idx);
      li.classList.toggle("active", i === idx);
    });
    idx++;
    if(idx >= items.length){
      clearInterval(iv);
      // Marque tout complété
      items.forEach(li=> li.classList.add("done"));
      qs(".preview .status").textContent = "Prêt";
      qs(".preview .status").classList.add("ready");
    }
  }, 600);
}

/* Montants */
function updateAmounts(){
  const fees = (state.delivery === "paper") ? state.paperFees : 0;
  qs("#sumFees").textContent = `€${fees}`;
  const total = computeTotal();
  qs("#sumTotal").textContent = `€${total}`;
  qs("#payAmount").textContent = `${total}`;
}
function computeTotal(){
  const fees = (state.delivery === "paper") ? state.paperFees : 0;
  return state.basePrice + fees;
}

/* Chatbot (mock) */
function setupChatbot(){
  const toggle = qs("#chatToggle");
  const widget = qs("#chatWidget");
  const close = qs("#chatClose");
  const form = qs("#chatForm");
  const body = qs("#chatBody");

  const open = () => {
    widget.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    qs("#chatText").focus();
  };
  const hide = () => {
    widget.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  };

  toggle.addEventListener("click", () => widget.hidden ? open() : hide());
  close.addEventListener("click", hide);

  form.addEventListener("submit", (e)=>{
    e.preventDefault();
    const input = qs("#chatText");
    const text = input.value.trim();
    if(!text) return;
    appendMsg(text, "user");
    input.value = "";
    setTimeout(()=>{
      appendMsg("Je cherche l’info pour vous 🔎…", "bot");
      setTimeout(()=>{
        appendMsg("Astuce : vous pouvez choisir la livraison papier avec suivi dans l’étape 3.", "bot");
      }, 700);
    }, 300);
  });

  function appendMsg(text, role="bot"){
    const div = document.createElement("div");
    div.className = `msg ${role==="bot"?"bot":""}`;
    div.textContent = text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }
}
