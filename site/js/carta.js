(function () {
  const nav = document.querySelector("[data-carta-nav]");
  const list = document.querySelector("[data-carta-list]");
  const note = document.querySelector("[data-carta-note]");
  const fallback = document.querySelector("[data-carta-fallback]");

  let cartaData = null;

  function pick(value) {
    return window.FosterI18n ? FosterI18n.pick(value) : value || "";
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function render(carta) {
    if (note && carta.note) note.textContent = pick(carta.note);
    if (!list || !nav) return;

    nav.innerHTML = carta.categories
      .map(function (cat) {
        return (
          '<a href="#' +
          encodeURIComponent(cat.id) +
          '">' +
          escapeHtml(pick(cat.title)) +
          "</a>"
        );
      })
      .join("");

    list.innerHTML = carta.categories
      .map(function (cat) {
        const rows = cat.items
          .map(function (item) {
            const detailText = pick(item.detail);
            const detail = detailText
              ? '<p class="menu-item__detail">' +
                escapeHtml(detailText) +
                "</p>"
              : "";
            let priceHtml;
            if (item.sizes && item.sizes.length) {
              priceHtml =
                '<ul class="menu-item__sizes">' +
                item.sizes
                  .map(function (size) {
                    return (
                      "<li><span>" +
                      escapeHtml(pick(size.label)) +
                      "</span> " +
                      escapeHtml(size.priceLabel) +
                      "</li>"
                    );
                  })
                  .join("") +
                "</ul>";
            } else {
              priceHtml =
                '<p class="menu-item__price">' +
                escapeHtml(item.priceLabel) +
                "</p>";
            }
            return (
              '<div class="menu-item">' +
              '<div class="menu-item__text">' +
              "<h3>" +
              escapeHtml(item.name) +
              "</h3>" +
              detail +
              "</div>" +
              priceHtml +
              "</div>"
            );
          })
          .join("");
        return (
          '<section class="menu-cat" id="' +
          escapeHtml(cat.id) +
          '">' +
          "<h2>" +
          escapeHtml(pick(cat.title)) +
          "</h2>" +
          rows +
          "</section>"
        );
      })
      .join("");
  }

  function paint() {
    if (cartaData) render(cartaData);
  }

  const cartaPromise = fetch("data/carta.json", { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(function (carta) {
      cartaData = carta;
    })
    .catch(function () {
      if (fallback) fallback.hidden = false;
    });

  const i18nReady = window.FosterI18n
    ? FosterI18n.ready
    : Promise.resolve();

  Promise.all([cartaPromise, i18nReady]).then(paint);
  document.addEventListener("foster:lang", paint);
})();
