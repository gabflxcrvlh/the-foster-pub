(function () {
  const STORAGE_KEY = "foster-lang";
  const LANGS = ["pt", "en", "es"];

  let dict = {};
  let lang = "pt";
  let resolveReady;
  const ready = new Promise(function (resolve) {
    resolveReady = resolve;
  });

  function detect() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (LANGS.indexOf(saved) !== -1) return saved;
    } catch (err) {
      /* private mode */
    }
    const nav = String(
      navigator.language || navigator.userLanguage || ""
    ).toLowerCase();
    if (nav.indexOf("es") === 0) return "es";
    if (nav.indexOf("en") === 0) return "en";
    return "pt";
  }

  function persist(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (err) {
      /* ignore */
    }
  }

  function t(key, vars) {
    const pack = dict[lang] || dict.pt || {};
    const fallback = dict.pt || {};
    let text = pack[key] || fallback[key] || "";
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        text = text.replace("{" + name + "}", vars[name]);
      });
    }
    return text;
  }

  function pick(value) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.pt || value.en || value.es || "";
  }

  function fill() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const text = t(el.getAttribute("data-i18n"));
      if (!text) return;
      if (el.tagName === "TITLE") {
        document.title = text;
      } else if (el.tagName === "META") {
        el.setAttribute("content", text);
      } else {
        el.textContent = text;
      }
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      const text = t(el.getAttribute("data-i18n-aria"));
      if (text) el.setAttribute("aria-label", text);
    });
    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      const on = btn.getAttribute("data-lang") === lang;
      if (on) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });
  }

  function setLang(next) {
    if (LANGS.indexOf(next) === -1) next = "pt";
    lang = next;
    persist(lang);
    fill();
    document.dispatchEvent(
      new CustomEvent("foster:lang", { detail: { lang: lang } })
    );
  }

  function bindSwitcher() {
    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLang(btn.getAttribute("data-lang"));
      });
    });
  }

  window.FosterI18n = {
    ready: ready,
    t: t,
    pick: pick,
    get lang() {
      return lang;
    },
    setLang: setLang,
  };

  lang = detect();
  persist(lang);
  bindSwitcher();

  fetch("data/i18n.json")
    .then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(function (data) {
      dict = data;
      fill();
      resolveReady();
    })
    .catch(function () {
      fill();
      resolveReady();
    });
})();
