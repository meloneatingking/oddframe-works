// Resolve the game or store language first. Only generic entry points consult the browser.
(() => {
  const {locale, languages} = document.documentElement.dataset;
  const codes = languages.split(" ");
  function match(value) {
    const tag = value.toLowerCase().replace(/_/g, "-").split("-");
    if (tag[0] === "zht" || tag[0] === "zh" && !tag.includes("hans") &&
        tag.some(part => ["hant","tw","hk","mo"].includes(part))) return "zh-Hant";
    return codes.find(code => code.split("-")[0] === tag[0]);
  }
  const requested = new URLSearchParams(location.search).get("lang");
  if (requested || locale === "en") {
    const next = (requested ? match(requested) :
      (navigator.languages || [navigator.language]).map(match).find(Boolean)) || "en";
    if (next !== locale) {
      const file = next === "en" ? "index.html?lang=en" : next + ".html";
      location.replace(file + location.hash);
      return;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const menu = document.querySelector(".languages");
    const summary = menu.querySelector("summary");
    const preserveTopic = () => menu.querySelectorAll("a").forEach(a => a.hash = location.hash);
    preserveTopic();
    window.addEventListener("hashchange", preserveTopic);
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && menu.open) {
        menu.open = false;
        summary.focus();
      }
    });
    const dismiss = e => {
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    };
    document.addEventListener("click", dismiss);
    document.addEventListener("focusin", dismiss);
    window.addEventListener("pageshow", () => { menu.open = false; });
    const trial = document.getElementById("trial");
    if (trial) {
      const update = () => {
        document.getElementById("play").href = "./play/?lang=" + trial.value;
      };
      trial.addEventListener("change", update);
      window.addEventListener("pageshow", update);
      update();
    }
  });
})();
