/* ═══════════════════════════════════════════════════════════════════
   SURUKO: behaviour
   Menu, tabs, form checks, saving requests, contact form, FAQ, languages.
   Settings are in site-config.js. Tamil and Hindi text is in translations.js.
═══════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  /* ── Config ─────────────────────────────────────────────────── */
  var cfg      = window.SURUKO_CONFIG || {};
  var I18N     = window.SURUKO_TRANSLATIONS || { en: {} };
  var LEAD_URL = String(cfg.leadEndpoint || "");
  var CONTACT_URL = String(cfg.contactEndpoint || "");
  var EMAIL    = String(cfg.contactEmail || "hello@suruko.in");
  var PHONE    = String(cfg.contactPhoneDisplay || "+91 93442 40701");
  var PKEY     = "suruko_pending_v5";
  var AGE_MIN  = Number(cfg.workerAgeMin || 18);
  var AGE_MAX  = Number(cfg.workerAgeMax || 35);

  /* ── DOM shortcuts ───────────────────────────────────────────── */
  function $(s, p) { return (p || document).querySelector(s); }
  function $$(s, p) { return Array.prototype.slice.call((p || document).querySelectorAll(s)); }

  /* ── Header line on scroll ───────────────────────────────────── */
  var header = $("#siteHeader");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ── Mobile menu ─────────────────────────────────────────────── */
  var navToggle  = $("#navToggle");
  var mobileMenu = $("#mobileMenu");
  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", function () {
      var open = mobileMenu.hidden;
      mobileMenu.hidden = !open;
      navToggle.setAttribute("aria-expanded", String(open));
    });
    $$("a", mobileMenu).forEach(function (a) {
      a.addEventListener("click", function () {
        mobileMenu.hidden = true;
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ── Worker age dropdown ─────────────────────────────────────── */
  var ageSelect = $("#w-ag");
  if (ageSelect) {
    for (var a = AGE_MIN; a <= AGE_MAX; a++) {
      var o = document.createElement("option");
      o.value = String(a); o.textContent = String(a);
      ageSelect.appendChild(o);
    }
  }

  /* ── Date minimums ───────────────────────────────────────────── */
  var today = new Date();
  var iso   = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
                .toISOString().slice(0, 10);
  $$("[data-min-today]").forEach(function (el) { el.min = iso; });

  /* ── "Other" field reveal ────────────────────────────────────── */
  $$("[data-other-target]").forEach(function (sel) {
    var targetId = sel.dataset.otherTarget;
    var inp      = $("#" + targetId);
    if (!inp) return;
    sel.addEventListener("change", function () {
      var isOther = sel.value === "Other";
      inp.classList.toggle("show", isOther);
      inp.required = isOther;
      if (!isOther) { inp.value = ""; clearError(inp); }
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     TABS
  ═══════════════════════════════════════════════════════════════ */
  var tabs = $$(".ftab");

  function activateTab(type, scrollTo) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === type;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    $$(".fpanel").forEach(function (p) {
      var expectedPanel = type === "business" ? "panel-biz" : "panel-wrk";
      var on = p.id === expectedPanel;
      p.classList.toggle("active", on);
      p.hidden = !on;
    });
    var ind = $(".ftab-indicator");
    if (ind) ind.classList.toggle("right", type === "worker");
    if (scrollTo) {
      var sec = $("#start");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { activateTab(tab.dataset.tab); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(i + 1) % tabs.length];
      if (e.key === "ArrowLeft"  || e.key === "ArrowUp")   next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === "Home") next = tabs[0];
      if (e.key === "End")  next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); activateTab(next.dataset.tab, false); next.focus(); }
    });
  });

  /* Buttons outside the form that open a tab */
  $$("[data-open-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      activateTab(btn.dataset.openTab, true);
    });
  });

  /* Initialise */
  activateTab("business", false);

  /* ═══════════════════════════════════════════════════════════════
     VALIDATION
  ═══════════════════════════════════════════════════════════════ */
  /* Letters only: English, Tamil and Hindi, plus common name marks */
  var NAME_STRIP = /[^A-Za-z\u0900-\u097F\u0B80-\u0BFF\u00C0-\u024F .'\-]/g;
  var NAME_OK    = /^[A-Za-z\u0900-\u097F\u0B80-\u0BFF\u00C0-\u024F][A-Za-z\u0900-\u097F\u0B80-\u0BFF\u00C0-\u024F .'\-]{1,}$/;

  function fieldOf(el) { return el.closest(".fld"); }

  function setError(el, msg) {
    var wrap = fieldOf(el); if (!wrap) return;
    wrap.classList.toggle("invalid", !!msg);
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    var slot = $(".ferr", wrap);
    if (slot) slot.textContent = msg ? tr(msg) : "";
  }

  function clearError(el) { setError(el, ""); }

  function validateField(el) {
    var v    = (el.value || "").trim();
    var type = el.dataset.validate;

    /* A hidden "other" box must not wipe the message of the list above it */
    if (el.classList.contains("other-input") && !el.classList.contains("show")) return true;

    if (!v && el.required) {
      setError(el, el.tagName === "SELECT" ? "Please choose an option" : "Please fill this in");
      return false;
    }

    if (type === "name" && v) {
      if (v.length < 3) { setError(el, "Please enter your full name"); return false; }
      if (!NAME_OK.test(v)) { setError(el, "Use letters only, no numbers or symbols"); return false; }
    }

    if (type === "phone" && v) {
      if (!/^\d+$/.test(v))        { setError(el, "Use digits only, no spaces"); return false; }
      if (v.length !== 10)         { setError(el, "Enter exactly 10 digits"); return false; }
      if (!/^[6-9]/.test(v))       { setError(el, "Indian numbers start with 6, 7, 8 or 9"); return false; }
    }

    if (el.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      setError(el, "Please check the email address"); return false;
    }

    if (el.type === "date" && v && el.min && v < el.min) {
      setError(el, "Please pick today or a later date"); return false;
    }

    clearError(el); return true;
  }

  /* Real-time: strip invalid characters while typing */
  document.addEventListener("input", function (e) {
    var el = e.target;
    if (el.dataset.validate === "name") {
      var c = el.value.replace(NAME_STRIP, "").replace(/\s{2,}/g, " ").replace(/^[\s.'\-]+/, "");
      if (c !== el.value) {
        var pos = Math.max(0, (el.selectionStart || 0) - (el.value.length - c.length));
        el.value = c;
        try { el.setSelectionRange(pos, pos); } catch (_) {}
      }
    }
    if (el.dataset.validate === "phone") {
      var d = el.value.replace(/\D/g, "");
      if (d !== el.value) el.value = d;
    }
    /* clear error once user fixes it */
    if (fieldOf(el) && fieldOf(el).classList.contains("invalid")) validateField(el);
  });

  document.addEventListener("blur", function (e) {
    if (e.target.dataset && (e.target.dataset.validate || e.target.required)) {
      validateField(e.target);
    }
  }, true);

  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el.tagName === "SELECT" || el.type === "date") {
      if (fieldOf(el) && fieldOf(el).classList.contains("invalid")) validateField(el);
    }
  });

  function validateForm(form) {
    var ok = true;
    $$("input, select, textarea", form).forEach(function (el) {
      if (el.name === "bot-field" || el.type === "hidden" || el.type === "checkbox") return;
      if (!validateField(el)) ok = false;
    });
    var cb = $('input[type="checkbox"][name="consent"]', form);
    if (cb && !cb.checked) {
      var slot = $(".consent-ferr", form);
      if (slot) { slot.textContent = tr("Please tick this to continue"); slot.classList.add("show"); }
      ok = false;
    } else if (cb) {
      var slot2 = $(".consent-ferr", form);
      if (slot2) { slot2.textContent = ""; slot2.classList.remove("show"); }
    }
    if (!ok) {
      var first = $(".fld.invalid input, .fld.invalid select, .fld.invalid textarea", form);
      if (first) first.focus();
    }
    return ok;
  }

  /* ═══════════════════════════════════════════════════════════════
     DATA COLLECTION
  ═══════════════════════════════════════════════════════════════ */
  function leadRef() {
    var d = new Date(), p = function (n) { return ("0" + n).slice(-2); };
    return "SK" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate())
           + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function collect(form) {
    var data = {};
    new FormData(form).forEach(function (v, k) {
      data[k] = typeof v === "string" ? v.trim() : v;
    });
    delete data["bot-field"];
    /* merge "other" free-text into the main field */
    if (data.location === "Other" && data.locationOther) data.location = data.locationOther;
    if (data.area     === "Other" && data.areaOther)     data.area     = data.areaOther;
    if (data.workType === "Other" && data.workTypeOther) data.workType = "Other: " + data.workTypeOther;
    delete data.locationOther; delete data.areaOther; delete data.workTypeOther;

    data.submittedAt = new Date().toISOString();
    data.page        = location.href;

    /* The Cloudflare Worker and Airtable still expect these names */
    data["form-name"] = form.getAttribute("name");
    if (data.type === "business") {
      data.shift = ""; data.payRange = ""; data.estimatedCost = "";
    }
    return data;
  }

  /* ── Network helpers ─────────────────────────────────────────── */
  function withTimeout(promise, ms) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(false); } }, ms);
      promise.then(
        function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } },
        function ()  { if (!done) { done = true; clearTimeout(t); resolve(false); } }
      );
    });
  }

  /* Sends JSON and answers true only when the server says it was saved */
  function send(url, data) {
    if (!url) return Promise.resolve(false);
    var req = fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) console.error("Save failed with status", r.status);
      return r.ok;
    }).catch(function (err) {
      console.error("Save failed:", err);
      return false;
    });
    return withTimeout(req, 10000);
  }

  /* ── Requests that did not go through ────────────────────────────
     Kept on this phone only and tried again on the next visit. */
  function readQueue() {
    try { return JSON.parse(localStorage.getItem(PKEY) || "[]"); } catch (_) { return []; }
  }
  function writeQueue(q) {
    try {
      if (q.length) localStorage.setItem(PKEY, JSON.stringify(q.slice(-30)));
      else localStorage.removeItem(PKEY);
    } catch (_) {}
  }
  function dequeue(ref) {
    writeQueue(readQueue().filter(function (item) { return item.leadRef !== ref; }));
  }
  function queue(data) { dequeue(data.leadRef); writeQueue(readQueue().concat(data)); }

  function flushQueue() {
    var maxAge = (Number(cfg.pendingLeadMaxAgeHours) || 24) * 3600000;
    var fresh  = readQueue().filter(function (item) {
      return !item.submittedAt || (Date.now() - new Date(item.submittedAt).getTime()) < maxAge;
    });
    writeQueue(fresh);
    fresh.forEach(function (item) {
      send(LEAD_URL, item).then(function (ok) {
        if (!ok) return;
        dequeue(item.leadRef);
        showToast(tr("Your earlier request has now been sent."));
      });
    });
  }

  /* ── Toast ───────────────────────────────────────────────────── */
  var toastTimer;
  function showToast(msg, warn, ms) {
    var el = $("#toast"); if (!el) return;
    el.textContent = msg;
    el.classList.toggle("warn", !!warn);
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, ms || (warn ? 7000 : 4000));
  }

  /* ── Result panel ────────────────────────────────────────────── */
  function showResult(panel, title, text, opts) {
    if (!panel) return;
    opts = opts || {};
    panel.classList.toggle("is-error", !!opts.error);
    panel.textContent = "";
    var h = document.createElement("h4"); h.textContent = title; panel.appendChild(h);
    if (opts.ref) {
      var r = document.createElement("p"); r.textContent = tr("Reference:") + " " + opts.ref; panel.appendChild(r);
    }
    var p = document.createElement("p"); p.textContent = text; panel.appendChild(p);
    if (opts.again) {
      var row = document.createElement("div"); row.className = "result-actions";
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn-reset"; b.dataset.reset = "1"; b.textContent = tr("Send another");
      row.appendChild(b); panel.appendChild(row);
    }
    panel.hidden = false;
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function isBot(form) {
    var trap = form.elements["bot-field"];
    return !!(trap && trap.value);
  }

  /* Shows "Sending" on the button, then puts its own text and icon back */
  function busy(btn, on) {
    if (!btn) return;
    btn.disabled = on;
    if (on) {
      btn.__nodes = Array.prototype.slice.call(btn.childNodes);
      btn.textContent = tr("Sending");
    } else {
      btn.textContent = "";
      btn.__nodes.forEach(function (n) { btn.appendChild(n); });
    }
  }

  /* ─────────────────────────────────────────────────────────────
     REQUEST AND REGISTRATION FORMS
  ───────────────────────────────────────────────────────────── */
  function handleSubmit(e) {
    e.preventDefault();
    var form = e.target;
    if (isBot(form) || !validateForm(form)) return;

    var isBiz = form.elements.type.value === "business";
    var panel = $(isBiz ? "#res-biz" : "#res-wrk");
    var btn   = $(".btn-submit", form);

    /* A second try keeps the same reference, so one request is never counted twice */
    if (!form.elements.leadRef.value) form.elements.leadRef.value = leadRef();
    var data = collect(form);

    busy(btn, true);
    send(LEAD_URL, data).then(function (saved) {
      busy(btn, false);
      if (saved) {
        dequeue(data.leadRef);
        btn.hidden = true;
        showResult(panel,
          tr(isBiz ? "Request received." : "Registration received."),
          tr(isBiz ? "Your request is saved. We will call you to confirm." : "Your details are saved. We will contact you when a suitable job comes up."),
          { ref: data.leadRef, again: true });
      } else {
        queue(data);
        showResult(panel,
          tr("We could not send this."),
          tr("Please check your internet and press the button again, or call us:") + " " + PHONE,
          { error: true });
      }
    });
  }

  /* ─────────────────────────────────────────────────────────────
     CONTACT FORM
     Without a contactEndpoint in site-config.js, it opens the
     visitor's email app with the message already written.
  ───────────────────────────────────────────────────────────── */
  function handleContact(e) {
    e.preventDefault();
    var form = e.target;
    if (isBot(form) || !validateForm(form)) return;
    var panel = $("#res-contact");
    var btn   = $("button[type=submit]", form);
    var d     = collect(form);

    if (!CONTACT_URL) {
      var body = [d.message, "", "Name: " + d.name, "Phone: +91 " + d.phone, d.email ? "Email: " + d.email : "", "I am: " + d.role]
        .filter(function (l, i) { return l || i === 1; }).join("\n");
      location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Question from " + d.name) + "&body=" + encodeURIComponent(body);
      showResult(panel, tr("Your email app is opening."),
        tr("Press Send there and your message will reach us. If it does not open, call us:") + " " + PHONE);
      return;
    }

    busy(btn, true);
    send(CONTACT_URL, d).then(function (saved) {
      busy(btn, false);
      if (saved) {
        form.reset();
        showResult(panel, tr("Message sent."), tr("We will call you back."));
      } else {
        showResult(panel, tr("We could not send this."),
          tr("Please check your internet and press the button again, or call us:") + " " + PHONE, { error: true });
      }
    });
  }

  /* Start again after "Send another" */
  document.addEventListener("click", function (e) {
    if (!e.target.dataset || !e.target.dataset.reset) return;
    var panel = e.target.closest(".form-result");
    if (panel) panel.hidden = true;
    var formPanel = e.target.closest(".fpanel");
    if (!formPanel) return;
    var form = $("form", formPanel);
    if (!form) return;
    form.reset();
    $$(".fld.invalid", form).forEach(function (f) { f.classList.remove("invalid"); });
    $$(".other-input.show", form).forEach(function (f) { f.classList.remove("show"); f.required = false; });
    var ref = $('[name="leadRef"]', form);
    if (ref) ref.value = "";
    var submit = $(".btn-submit", form);
    if (submit) submit.hidden = false;
    $$("[data-min-today]", form).forEach(function (el) { el.min = iso; });
  });

  /* Attach submit listeners */
  $$("form#form-biz, form#form-wrk").forEach(function (form) {
    form.addEventListener("submit", handleSubmit);
  });
  var contactForm = $("#form-contact");
  if (contactForm) contactForm.addEventListener("submit", handleContact);

  /* ── FAQ accordion ───────────────────────────────────────────── */
  $$(".faq-question").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      var answer = item ? $(".faq-answer", item) : null;
      if (!item || !answer) return;

      var willOpen = btn.getAttribute("aria-expanded") !== "true";

      $$(".faq-item.open").forEach(function (other) {
        if (other === item) return;
        other.classList.remove("open");
        var otherBtn = $(".faq-question", other);
        var otherAnswer = $(".faq-answer", other);
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        if (otherAnswer) otherAnswer.hidden = true;
      });

      item.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
      answer.hidden = !willOpen;
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     LANGUAGES (English / Tamil / Hindi)
     The English text on the page is the key into translations.js.
  ═══════════════════════════════════════════════════════════════ */
  var currentLang = "en";
  var i18nTextNodes = [];
  var i18nAttrNodes = [];

  function tr(text) {
    var dict = I18N[currentLang] || {};
    return dict[text] || text;
  }

  function captureI18n(root) {
    root = root || document.body;
    if (!root) return;

    $$("option", root).forEach(function (opt) {
      if (!opt.hasAttribute("value")) opt.setAttribute("value", opt.textContent.trim());
    });

    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (/^(SCRIPT|STYLE|NOSCRIPT|SVG)$/.test(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (parent.closest && parent.closest(".lang-btn")) return NodeFilter.FILTER_REJECT;
        return node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var node;
    while ((node = walker.nextNode())) {
      if (node.__surukoI18nCaptured) continue;
      node.__surukoI18nCaptured = true;
      node.__surukoI18nSource = node.nodeValue.trim();
      i18nTextNodes.push(node);
    }

    $$("[placeholder]", root).forEach(function (el) {
      if (el.__surukoPlaceholderCaptured) return;
      el.__surukoPlaceholderCaptured = true;
      el.__surukoPlaceholderSource = el.getAttribute("placeholder") || "";
      i18nAttrNodes.push(el);
    });
  }

  function applyLanguage(lang) {
    currentLang = I18N[lang] ? lang : "en";
    var dict = I18N[currentLang] || {};
    document.documentElement.lang = currentLang === "ta" ? "ta-IN" : currentLang === "hi" ? "hi-IN" : "en-IN";

    i18nTextNodes.forEach(function (node) {
      var source = node.__surukoI18nSource || "";
      var raw = node.nodeValue;
      var lead = (raw.match(/^\s*/) || [""])[0];
      var trail = (raw.match(/\s*$/) || [""])[0];
      node.nodeValue = lead + (dict[source] || source) + trail;
    });
    i18nAttrNodes.forEach(function (el) {
      var source = el.__surukoPlaceholderSource || "";
      el.setAttribute("placeholder", dict[source] || source);
    });

    $$("[data-lang]").forEach(function (btn) {
      var active = btn.dataset.lang === currentLang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    try { localStorage.setItem("suruko_language", currentLang); } catch (_) {}
  }

  captureI18n(document.body);
  $$("[data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () { applyLanguage(btn.dataset.lang); });
  });
  var savedLang = "en";
  try { savedLang = localStorage.getItem("suruko_language") || "en"; } catch (_) {}

  applyLanguage(savedLang);

  /* ── Boot ────────────────────────────────────────────────────── */
  flushQueue();

})();
