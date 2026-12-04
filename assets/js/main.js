/* WoodlAndVillage – Mock-Logik: Cookie-Einwilligung, Warenkorb, Formulare. Kein Backend. */
(function () {
  "use strict";

  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* Speicher nicht verfügbar */ } }
  };
  const euro = (n) => n.toLocaleString("de-AT", { style: "currency", currency: "EUR" });
  const announce = (msg) => { const el = document.getElementById("live-status"); if (el) { el.textContent = ""; setTimeout(() => { el.textContent = msg; }, 50); } };

  /* ---------- Cookie-Einwilligung (TKG 2021 § 165 Abs 3 / DSGVO Art 6 Abs 1 lit a) ---------- */
  const banner = document.getElementById("cookie-banner");
  const statsBox = document.getElementById("consent-stats");
  function applyConsent(c) {
    if (c && c.stats) { console.info("[Mock-Analytics] Seitenaufruf erfasst (nur Demo, keine Datenübertragung):", location.pathname); }
  }
  function saveConsent(stats) {
    const c = { necessary: true, stats: !!stats, date: new Date().toISOString() };
    store.set("wav-consent", c);
    banner.hidden = true;
    applyConsent(c);
    announce(stats ? "Einstellungen gespeichert: Statistik erlaubt." : "Einstellungen gespeichert: nur notwendige Speicherung.");
  }
  if (banner) {
    const consent = store.get("wav-consent", null);
    if (!consent) banner.hidden = false; else applyConsent(consent);
    banner.querySelector("[data-consent='all']").addEventListener("click", () => saveConsent(true));
    banner.querySelector("[data-consent='necessary']").addEventListener("click", () => saveConsent(false));
    banner.querySelector("[data-consent='save']").addEventListener("click", () => saveConsent(statsBox.checked));
    document.querySelectorAll("[data-open-consent]").forEach((b) => b.addEventListener("click", () => {
      const c = store.get("wav-consent", null);
      statsBox.checked = !!(c && c.stats);
      banner.hidden = false;
      banner.querySelector("h2").focus();
    }));
  }

  /* ---------- Warenkorb ---------- */
  const PRODUCTS = {
    "standard": { name: "WoodlAndVillage – Digital Standard", price: 39.99, unit: "Einmalkauf, Download", physical: false },
    "deluxe": { name: "WoodlAndVillage – Digital Deluxe", price: 59.99, unit: "Einmalkauf, Download + Soundtrack + Artbook", physical: false },
    "box": { name: "WoodlAndVillage – Box-Edition (physisch)", price: 49.99, unit: "Einmalkauf, Versand per Post", physical: true }
  };
  const SHIPPING = 4.90;
  let cart = store.get("wav-cart", {});
  const saveCart = () => store.set("wav-cart", cart);
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const hasPhysical = () => Object.keys(cart).some((id) => PRODUCTS[id] && PRODUCTS[id].physical && cart[id] > 0);
  const hasDigital = () => Object.keys(cart).some((id) => PRODUCTS[id] && !PRODUCTS[id].physical && cart[id] > 0);
  const total = () => Object.entries(cart).reduce((s, [id, q]) => s + (PRODUCTS[id] ? PRODUCTS[id].price * q : 0), 0) + (hasPhysical() ? SHIPPING : 0);
  function toggleSections() {
    const addr = document.getElementById("address-fields"), dig = document.getElementById("digital-consent"), ship = document.getElementById("shipping-line");
    if (addr) addr.hidden = !hasPhysical();
    if (dig) dig.hidden = !hasDigital();
    if (ship) ship.hidden = !hasPhysical();
  }

  function renderBadge() { document.querySelectorAll("[data-cart-count]").forEach((el) => { el.textContent = count(); }); }

  function renderCart() {
    const list = document.getElementById("cart-items");
    if (!list) return;
    list.innerHTML = "";
    const ids = Object.keys(cart).filter((id) => PRODUCTS[id] && cart[id] > 0);
    document.getElementById("cart-empty").hidden = ids.length > 0;
    document.getElementById("checkout").hidden = ids.length === 0;
    ids.forEach((id) => {
      const p = PRODUCTS[id];
      const li = document.createElement("li");
      li.innerHTML =
        '<span><strong></strong><br><span class="hint"></span></span>' +
        '<span><label class="visually-hidden" for="qty-' + id + '"></label>' +
        '<input type="number" id="qty-' + id + '" min="1" max="99" inputmode="numeric" style="width:6rem"></span>' +
        '<button type="button" class="btn btn-secondary btn-small"></button>';
      li.querySelector("strong").textContent = p.name;
      li.querySelector(".hint").textContent = euro(p.price) + " " + p.unit;
      li.querySelector("label").textContent = "Menge für " + p.name;
      const input = li.querySelector("input");
      input.value = cart[id];
      input.addEventListener("change", () => {
        const q = Math.max(1, Math.min(99, parseInt(input.value, 10) || 1));
        cart[id] = q; saveCart(); renderBadge(); toggleSections();
        document.getElementById("cart-total").textContent = euro(total());
        announce("Menge geändert. Neue Summe: " + euro(total()));
      });
      const btn = li.querySelector("button");
      btn.textContent = "Entfernen";
      btn.setAttribute("aria-label", p.name + " entfernen");
      btn.addEventListener("click", () => {
        delete cart[id]; saveCart(); renderBadge(); renderCart();
        announce(p.name + " wurde entfernt.");
        document.getElementById("cart-heading").focus();
      });
      list.appendChild(li);
    });
    document.getElementById("cart-total").textContent = euro(total());
    toggleSections();
  }

  document.querySelectorAll("[data-add]").forEach((btn) => btn.addEventListener("click", () => {
    const id = btn.getAttribute("data-add");
    cart[id] = (cart[id] || 0) + 1; saveCart(); renderBadge();
    announce(PRODUCTS[id].name + " wurde in den Warenkorb gelegt. Artikel im Warenkorb: " + count() + ".");
  }));

  /* ---------- Formularvalidierung (3.3.1 / 3.3.3) ---------- */
  function validate(form) {
    const errors = [];
    form.querySelectorAll("[data-required]").forEach((field) => {
      if (field.closest("[hidden]")) return;
      const errId = field.id + "-error";
      let errEl = document.getElementById(errId);
      let msg = "";
      if (field.type === "checkbox" && !field.checked) msg = field.getAttribute("data-required");
      else if (field.type === "radio") {
        const group = form.querySelectorAll('input[name="' + field.name + '"]');
        if (![...group].some((r) => r.checked)) msg = field.getAttribute("data-required");
      } else if (field.type !== "checkbox" && !field.value.trim()) msg = field.getAttribute("data-required");
      else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())) msg = "Bitte geben Sie eine gültige E-Mail-Adresse ein, z. B. name@beispiel.at.";
      if (msg) {
        if (!errEl) { errEl = document.createElement("p"); errEl.className = "field-error"; errEl.id = errId; field.closest(".form-row, fieldset").appendChild(errEl); }
        errEl.textContent = "Fehler: " + msg;
        field.setAttribute("aria-invalid", "true");
        const d = (field.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
        if (!d.includes(errId)) field.setAttribute("aria-describedby", d.concat(errId).join(" "));
        errors.push({ id: field.id, msg });
      } else {
        field.removeAttribute("aria-invalid");
        if (errEl) errEl.remove();
        const d = (field.getAttribute("aria-describedby") || "").split(" ").filter((x) => x && x !== errId);
        if (d.length) field.setAttribute("aria-describedby", d.join(" ")); else field.removeAttribute("aria-describedby");
      }
    });
    const summary = form.querySelector(".error-summary");
    if (errors.length) {
      summary.hidden = false;
      const ul = summary.querySelector("ul"); ul.innerHTML = "";
      errors.forEach((e) => { const li = document.createElement("li"); const a = document.createElement("a"); a.href = "#" + e.id; a.textContent = e.msg; li.appendChild(a); ul.appendChild(li); });
      summary.querySelector("h2").textContent = errors.length === 1 ? "Bitte korrigieren Sie 1 Eingabe:" : "Bitte korrigieren Sie " + errors.length + " Eingaben:";
      summary.focus();
      return false;
    }
    summary.hidden = true;
    return true;
  }

  document.querySelectorAll("form[data-mock]").forEach((form) => {
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!validate(form)) return;
      const done = document.getElementById(form.getAttribute("data-mock"));
      if (form.id === "checkout-form") {
        done.querySelector("[data-order-total]").textContent = euro(total());
        done.querySelector("[data-order-no]").textContent = "WAV-" + Date.now().toString().slice(-6);
        cart = {}; saveCart(); renderBadge();
        document.getElementById("cart-section").hidden = true;
      }
      form.hidden = true;
      done.hidden = false;
      done.querySelector("h2").focus();
    });
  });

  renderBadge();
  renderCart();
})();
