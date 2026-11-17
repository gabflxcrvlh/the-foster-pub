(function () {
  const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const WEEK_ORDER = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

  let siteData = null;

  function t(key, vars) {
    return window.FosterI18n ? FosterI18n.t(key, vars) : "";
  }

  function pick(value) {
    return window.FosterI18n ? FosterI18n.pick(value) : value || "";
  }

  function lisbonNow(timeZone) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || "Europe/Lisbon",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type)?.value;
    const weekdayMap = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    return {
      dayIndex: weekdayMap[get("weekday")] ?? 0,
      minutes: Number(get("hour")) * 60 + Number(get("minute")),
    };
  }

  function toMinutes(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  }

  function formatRange(slot) {
    if (!slot) return t("closed") || "Encerrado";
    return slot.open + " – " + slot.close;
  }

  function openStatus(weekly, now) {
    const todayKey = DAY_KEYS[now.dayIndex];
    const yKey = DAY_KEYS[(now.dayIndex + 6) % 7];
    const today = weekly[todayKey];
    const yesterday = weekly[yKey];

    if (
      yesterday &&
      toMinutes(yesterday.close) < toMinutes(yesterday.open) &&
      now.minutes < toMinutes(yesterday.close)
    ) {
      return {
        open: true,
        todayKey,
        label: t("openUntil", { time: yesterday.close }),
      };
    }

    if (!today) {
      return { open: false, todayKey, label: t("closedToday") };
    }

    const openM = toMinutes(today.open);
    const closeM = toMinutes(today.close);
    const spansMidnight = closeM <= openM;
    const isOpen = spansMidnight
      ? now.minutes >= openM
      : now.minutes >= openM && now.minutes < closeM;

    if (isOpen) {
      return {
        open: true,
        todayKey,
        label: t("openRange", { range: formatRange(today) }),
      };
    }

    if (now.minutes < openM) {
      return {
        open: false,
        todayKey,
        label: t("opensAt", { time: today.open }),
      };
    }

    return { open: false, todayKey, label: t("closedToday") };
  }

  function renderHoursTable(weekly) {
    const body = document.querySelector("[data-hours-table]");
    if (!body) return;
    body.innerHTML = WEEK_ORDER.map((key) => {
      const label = t("day." + key);
      const value = formatRange(weekly[key]);
      return "<tr><th scope=\"row\">" + label + "</th><td>" + value + "</td></tr>";
    }).join("");
  }

  function applySite(site) {
    const weekly = site.hours?.weekly || {};
    const now = lisbonNow(site.hours?.timezone);
    const status = openStatus(weekly, now);

    document.querySelectorAll("[data-hours-note]").forEach((el) => {
      const note = pick(site.hours?.note);
      if (note) el.textContent = note;
    });

    const badge = document.querySelector("[data-open-badge]");
    const stateEl = document.querySelector("[data-open-state]");
    const todayEl = document.querySelector("[data-open-today]");
    if (stateEl) stateEl.textContent = status.open ? t("open") : t("shut");
    if (todayEl) todayEl.textContent = status.label;
    if (badge) {
      badge.classList.toggle("is-open", status.open);
      badge.classList.toggle("is-closed", !status.open);
    }

    renderHoursTable(weekly);
  }

  function paint() {
    if (siteData) applySite(siteData);
  }

  const sitePromise = fetch("data/site.json")
    .then((res) => {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then((site) => {
      siteData = site;
    })
    .catch(() => {
      /* Static November hours in the HTML remain visible. */
    });

  const i18nReady = window.FosterI18n
    ? FosterI18n.ready
    : Promise.resolve();

  Promise.all([sitePromise, i18nReady]).then(paint);
  document.addEventListener("foster:lang", paint);
})();
