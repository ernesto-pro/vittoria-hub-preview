/* ==========================================================================
   VITTORIA HUB — Platform interactions
   Global search, Program Finder, startup directory, application, partners.
   ========================================================================== */
(function () {
  "use strict";

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const base = (document.querySelector('meta[name="vh-base"]')?.content || "");
  const lang = document.documentElement.lang === "en" ? "en" : "it";
  const t = {
    it: {
      page: "Pagina", startup: "Startup", partner: "Partner", news: "News",
      program: "Programma", sector: "Ecosistema", team: "Team",
      results: (n) => n === 1 ? "1 risultato" : n + " risultati",
      none: "Nessun risultato. Prova con un settore, un programma o il nome di un partner.",
      required: "Seleziona una risposta per continuare.",
      draft: "Bozza salvata su questo dispositivo.",
      draftRestored: "Bozza ripristinata.",
      review: "Riepilogo della candidatura",
      missing: "Completa i campi obbligatori prima di continuare.",
      copied: "Riepilogo copiato.",
      copyFail: "Copia non disponibile: seleziona il testo manualmente.",
      download: "candidatura-vittoria-hub.txt",
      openMail: "Si sta aprendo il client email con il riepilogo. Se non si apre, copia il testo o usa il portale ufficiale.",
    },
    en: {
      page: "Page", startup: "Startup", partner: "Partner", news: "News",
      program: "Programme", sector: "Ecosystem", team: "Team",
      results: (n) => n === 1 ? "1 result" : n + " results",
      none: "No results. Try a sector, a programme or a partner name.",
      required: "Choose an answer to continue.",
      draft: "Draft saved on this device.",
      draftRestored: "Draft restored.",
      review: "Application summary",
      missing: "Complete the required fields before continuing.",
      copied: "Summary copied.",
      copyFail: "Copy unavailable: select the text manually.",
      download: "vittoria-hub-application.txt",
      openMail: "Your mail client is opening with the summary. If it does not open, copy the text or use the official portal.",
    },
  }[lang];

  /* ---------------------------------------------------------------- search */
  const modal = $("#search-modal");
  if (modal) {
    const input = $("#site-search", modal);
    const results = $("[data-search-results]", modal);
    const empty = $("[data-search-empty]", modal);
    const quick = $("[data-search-quick]", modal);
    const status = $("[data-search-status]", modal);
    let index = null;
    let loading = null;
    let selected = -1;
    let items = [];

    const load = () => {
      if (index) return Promise.resolve(index);
      if (loading) return loading;
      loading = fetch(base + "assets/data/search.json")
        .then((r) => r.ok ? r.json() : Promise.reject(new Error("search index " + r.status)))
        .then((data) => {
          index = (data.items || []).filter((i) => !i.lang || i.lang === lang);
          return index;
        })
        .catch(() => { index = []; return index; });
      return loading;
    };

    const normalize = (s) => (s || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const score = (item, q) => {
      const title = normalize(item.title);
      const text = normalize(item.text || "");
      const weight = { startup: 26, sector: 22, program: 20, partner: 18, news: 8, team: 6, page: 0 }[item.type] || 0;
      if (title === q) return 100 + weight;
      if (title.startsWith(q)) return 80 + weight;
      if (title.includes(q)) return 60 + weight;
      if (text.includes(q)) return 30 + weight;
      return 0;
    };

    const render = (list) => {
      items = list;
      selected = -1;
      results.innerHTML = "";
      list.forEach((item, i) => {
        const a = document.createElement("a");
        a.className = "search-result";
        a.href = base + item.url;
        a.dataset.index = String(i);
        a.innerHTML =
          '<span class="search-result__type">' + (t[item.type] || t.page) + "</span>" +
          "<span><b></b><p></p></span>" +
          '<span class="search-result__arrow" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
        $("b", a).textContent = item.title;
        $("p", a).textContent = item.text || "";
        results.appendChild(a);
      });
      empty.hidden = list.length > 0;
      if (quick) quick.hidden = list.length > 0;
      if (status) status.textContent = input.value.trim().length >= 2 ? t.results(list.length) : "";
    };

    const run = () => {
      const q = normalize(input.value.trim());
      if (q.length < 2) { render([]); if (empty) empty.hidden = true; if (quick) quick.hidden = false; if (status) status.textContent = ""; return; }
      load().then(() => {
        const seen = new Set();
        const list = index
          .map((item) => ({ item, s: score(item, q) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((x) => x.item)
          .filter((item) => {
            // Keep one record per title: section headings repeat across detail
            // pages and would otherwise flood the result list.
            const key = normalize(item.title) + "|" + item.type;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .slice(0, 12);
        render(list);
      });
    };

    let debounce = null;
    if (input) {
      input.addEventListener("input", () => {
        clearTimeout(debounce);
        debounce = setTimeout(run, 120);
      });
      input.addEventListener("keydown", (e) => {
        const links = $$(".search-result", results);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          if (!links.length) return;
          e.preventDefault();
          selected = e.key === "ArrowDown"
            ? (selected + 1) % links.length
            : (selected - 1 + links.length) % links.length;
          links.forEach((l, i) => l.classList.toggle("is-selected", i === selected));
          links[selected].scrollIntoView({ block: "nearest" });
          links[selected].setAttribute("tabindex", "-1");
          links[selected].focus({ preventScroll: true });
        }
      });
      results.addEventListener("keydown", (e) => {
        const links = $$(".search-result", results);
        const i = links.indexOf(document.activeElement);
        if (e.key === "ArrowDown" && i > -1) { e.preventDefault(); (links[i + 1] || links[0]).focus(); }
        if (e.key === "ArrowUp" && i > -1) { e.preventDefault(); (links[i - 1] || links[links.length - 1]).focus(); }
      });
    }

    const open = () => {
      document.body.classList.add("search-open");
      document.body.classList.remove("menu-open");
      $(".nav__burger")?.setAttribute("aria-expanded", "false");
      modal.showModal();
      setTimeout(() => { if (input) { input.focus(); input.select(); } }, 40);
      load().then(run);
    };
    const close = () => {
      modal.close();
      document.body.classList.remove("search-open");
    };

    $$("[data-search-open]").forEach((btn) => btn.addEventListener("click", open));
    $$("[data-search-close]", modal).forEach((btn) => btn.addEventListener("click", close));
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    modal.addEventListener("close", () => document.body.classList.remove("search-open"));
    $("[data-search-form]", modal)?.addEventListener("submit", (e) => {
      e.preventDefault();
      const first = $(".search-result", results);
      if (first) location.href = first.href; else run();
    });

    document.addEventListener("keydown", (e) => {
      const typing = /^(input|textarea|select)$/i.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        modal.open ? close() : open();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        open();
      }
    });

    // Deep link: /?q=mobility opens the global search with the query.
    const initialQuery = new URLSearchParams(location.search).get("q");
    if (initialQuery && input) {
      input.value = initialQuery;
      open();
    }
  }

  /* --------------------------------------------------------- program finder */
  const finder = $("[data-finder]");
  if (finder) {
    const form = $("[data-finder-form]", finder);
    const panels = $$("[data-finder-panel]", finder);
    const next = $("[data-finder-next]", finder);
    const prev = $("[data-finder-prev]", finder);
    const submit = $("[data-finder-submit]", finder);
    const bar = $("[data-finder-bar]", finder);
    const stepLabel = $("[data-finder-step]", finder);
    const error = $("[data-finder-error]", finder);
    const result = $("[data-finder-result]", finder);
    const dataEl = $("[data-finder-data]");
    const data = dataEl ? JSON.parse(dataEl.textContent) : {};
    let current = 0;

    const answered = () => {
      const panel = panels[current];
      return !!panel.querySelector("input[type=radio]:checked");
    };
    const show = (i) => {
      current = Math.max(0, Math.min(i, panels.length - 1));
      panels.forEach((p, idx) => {
        p.hidden = idx !== current;
        p.classList.toggle("is-active", idx === current);
      });
      if (bar) bar.style.width = ((current + 1) / panels.length) * 100 + "%";
      if (stepLabel) stepLabel.textContent = String(current + 1).padStart(2, "0");
      if (prev) prev.disabled = current === 0;
      if (next) next.hidden = current === panels.length - 1;
      if (submit) submit.hidden = current !== panels.length - 1;
      if (error) error.textContent = "";
    };
    const values = () => {
      const out = {};
      new FormData(form).forEach((v, k) => { out[k] = v; });
      return out;
    };
    const compute = () => {
      const v = values();
      if (v.ready === "no") return "prepare";
      if (v.goal === "funding") return "investor";
      if (v.goal === "space") return "spazi";
      if (v.goal === "partnership") return "red-carpet";
      if (v.stage === "market") return "red-carpet";
      if (v.stage === "poc") return "accelerazione";
      if (v.goal === "integrate") return "adozione";
      return "incubazione";
    };
    const reveal = (key) => {
      const r = data[key] || data.prepare;
      if (!r) return;
      $("[data-finder-label]", finder).textContent = r.label;
      $("[data-finder-title]", finder).textContent = r.title;
      $("[data-finder-text]", finder).textContent = r.text;
      const why = $("[data-finder-why]", finder);
      why.innerHTML = "";
      (r.why || []).forEach((w) => {
        const li = document.createElement("li");
        li.textContent = w;
        why.appendChild(li);
      });
      const link = $("[data-finder-link]", finder);
      if (link) { link.href = r.href; link.firstChild.textContent = r.cta + " "; }
      form.hidden = true;
      result.hidden = false;
      result.tabIndex = -1;
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    };

    if (next) next.addEventListener("click", () => {
      if (!answered()) { if (error) error.textContent = t.required; panels[current].querySelector("input")?.focus(); return; }
      show(current + 1);
    });
    if (prev) prev.addEventListener("click", () => show(current - 1));
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      for (let i = 0; i < panels.length; i++) {
        if (!panels[i].querySelector("input[type=radio]:checked")) {
          show(i);
          if (error) error.textContent = t.required;
          return;
        }
      }
      reveal(compute());
    });
    $$("[data-finder-restart]", finder).forEach((btn) => btn.addEventListener("click", () => {
      form.reset();
      form.hidden = false;
      result.hidden = true;
      show(0);
      form.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    }));
    $$("input[type=radio]", form || finder).forEach((radio) => radio.addEventListener("change", () => {
      if (error) error.textContent = "";
    }));
    show(0);
  }

  /* -------------------------------------------------------------- directory */
  const dir = $("[data-directory]");
  if (dir) {
    const search = $("[data-dir-search]", dir);
    const cards = $$("[data-dir-card]", dir);
    const sectorButtons = $$("[data-dir-sector]", dir);
    const programButtons = $$("[data-dir-program]", dir);
    const count = $("[data-dir-count]", dir);
    const empty = $("[data-dir-empty]", dir);
    const reset = $("[data-dir-reset]", dir);
    const state = { q: "", sector: "all", program: "all" };
    const normalize = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const apply = () => {
      let visible = 0;
      cards.forEach((card) => {
        const showSector = state.sector === "all" || card.dataset.sector.split(" ").includes(state.sector);
        const showProgram = state.program === "all" || card.dataset.program === state.program;
        const hay = normalize(card.dataset.name + " " + card.textContent);
        const showQuery = !state.q || hay.includes(normalize(state.q));
        const show = showSector && showProgram && showQuery;
        card.hidden = !show;
        if (show) visible++;
      });
      if (count) count.textContent = String(visible);
      if (empty) empty.hidden = visible > 0;
    };

    const syncButtons = (buttons, attr, value) => {
      buttons.forEach((b) => {
        const on = b.dataset[attr] === value;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
    };

    sectorButtons.forEach((b) => b.addEventListener("click", () => {
      state.sector = b.dataset.dirSector;
      syncButtons(sectorButtons, "dirSector", state.sector);
      apply();
    }));
    programButtons.forEach((b) => b.addEventListener("click", () => {
      state.program = b.dataset.dirProgram;
      syncButtons(programButtons, "dirProgram", state.program);
      apply();
    }));
    if (search) search.addEventListener("input", () => { state.q = search.value.trim(); apply(); });
    if (reset) reset.addEventListener("click", () => {
      state.q = ""; state.sector = "all"; state.program = "all";
      if (search) search.value = "";
      syncButtons(sectorButtons, "dirSector", "all");
      syncButtons(programButtons, "dirProgram", "all");
      apply();
    });
    const q = new URLSearchParams(location.search).get("q");
    if (q && search) { search.value = q; state.q = q; }
    apply();
  }

  /* -------------------------------------------------------------- application */
  const app = $("[data-application]");
  if (app) {
    const steps = $$("[data-apply-step]", app);
    const progressBar = $("[data-apply-bar]");
    const progressItems = $$("[data-apply-steps] li");
    const next = $("[data-apply-next]", app);
    const prev = $("[data-apply-prev]", app);
    const submit = $("[data-apply-submit]", app);
    const error = $("[data-apply-error]", app);
    const review = $("[data-apply-review]", app);
    const saveNote = $("[data-apply-save]", app);
    const card = app.closest(".apply-card") || app.parentElement;
    const result = $("[data-apply-result]", card) || $("[data-apply-result]");
    let current = 0;
    const storageKey = "vh-application-" + lang;

    const labels = {
      startup: "Startup", website: "Sito web", country: "Paese", sector: "Ecosistema",
      stage: "Fase", team_size: "Team", pitch: "Pitch", problem: "Problema",
      solution: "Soluzione", technology: "Tecnologia", traction: "Traction",
      metrics: "Metriche", fit: "Perché Vittoria hub", founder: "Nome",
      role: "Ruolo", email: "Email", phone: "Telefono", city: "Città",
      linkedin: "LinkedIn", notes: "Note",
    };
    const labelsEn = {
      startup: "Startup", website: "Website", country: "Country", sector: "Ecosystem",
      stage: "Stage", team_size: "Team", pitch: "One-liner", problem: "Problem",
      solution: "Solution", technology: "Technology", traction: "Traction",
      metrics: "Metrics", fit: "Why Vittoria hub", founder: "Name",
      role: "Role", email: "Email", phone: "Phone", city: "City",
      linkedin: "LinkedIn", notes: "Notes",
    };
    const L = lang === "en" ? labelsEn : labels;

    const fields = () => $$("input, select, textarea", app).filter((el) => el.type !== "checkbox");
    const values = () => {
      const out = {};
      fields().forEach((el) => { if (el.name) out[el.name] = (el.value || "").trim(); });
      return out;
    };
    const displayValues = () => {
      const out = {};
      fields().forEach((el) => {
        if (!el.name) return;
        if (el.tagName === "SELECT" && el.selectedOptions && el.selectedOptions[0]) {
          out[el.name] = el.selectedOptions[0].textContent.trim();
        } else {
          out[el.name] = (el.value || "").trim();
        }
      });
      return out;
    };

    const save = () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(values()));
        if (saveNote) saveNote.textContent = t.draft;
      } catch (e) { /* storage may be unavailable */ }
    };
    const restore = () => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return;
        const data = JSON.parse(raw);
        fields().forEach((el) => {
          if (el.name && data[el.name] != null) el.value = data[el.name];
        });
        if (saveNote) saveNote.textContent = t.draftRestored;
      } catch (e) { /* ignore malformed draft */ }
    };

    const stepValid = (index) => {
      const step = steps[index];
      let ok = true;
      $$("input, select, textarea", step).forEach((el) => {
        if (el.type === "checkbox" ? el.required && !el.checked : !el.checkValidity()) ok = false;
      });
      return ok;
    };

    const show = (i) => {
      current = Math.max(0, Math.min(i, steps.length - 1));
      steps.forEach((s, idx) => {
        s.hidden = idx !== current;
        s.classList.toggle("is-active", idx === current);
      });
      progressItems.forEach((li, idx) => {
        li.classList.toggle("is-active", idx === current);
        li.classList.toggle("is-done", idx < current);
      });
      if (progressBar) progressBar.style.width = ((current + 1) / steps.length) * 100 + "%";
      if (prev) prev.disabled = current === 0;
      if (next) next.hidden = current === steps.length - 1;
      if (submit) submit.hidden = current !== steps.length - 1;
      if (error) error.textContent = "";
      if (current === 3) buildReview();
    };

    const buildReview = () => {
      if (!review) return;
      const v = displayValues();
      const groups = [
        ["La startup", ["startup", "website", "country", "sector", "stage", "team_size", "pitch"]],
        ["Il progetto", ["problem", "solution", "technology", "traction", "metrics", "fit"]],
        ["Contatti", ["founder", "role", "email", "phone", "city", "linkedin", "notes"]],
      ];
      const heading = lang === "en" ? ["The startup", "The project", "Contacts"] : groups.map((g) => g[0]);
      review.innerHTML = "<h3>" + t.review + "</h3>";
      groups.forEach((g, gi) => {
        const rows = g[1].filter((k) => v[k]).map((k) => {
          const dt = document.createElement("dt");
          dt.textContent = L[k] || k;
          const dd = document.createElement("dd");
          dd.textContent = v[k];
          const div = document.createElement("div");
          div.append(dt, dd);
          return div;
        });
        if (!rows.length) return;
        const title = document.createElement("h3");
        title.textContent = heading[gi];
        title.style.marginTop = gi ? "12px" : "0";
        review.appendChild(title);
        rows.forEach((r) => review.appendChild(r));
      });
    };

    const summaryText = () => {
      const v = displayValues();
      const lines = [t.review.toUpperCase(), ""];
      Object.keys(v).forEach((k) => {
        if (v[k]) lines.push((L[k] || k) + ": " + v[k]);
      });
      lines.push("", (lang === "en" ? "Page: " : "Pagina: ") + location.href);
      return lines.join("\n");
    };

    restore();
    $$("input, select, textarea", app).forEach((el) => {
      el.addEventListener("change", save);
      el.addEventListener("input", () => {
        clearTimeout(el._vhSave);
        el._vhSave = setTimeout(save, 500);
      });
    });

    if (next) next.addEventListener("click", () => {
      if (!stepValid(current)) {
        if (error) error.textContent = t.missing;
        const bad = $$("input, select, textarea", steps[current]).find((el) => el.type === "checkbox" ? el.required && !el.checked : !el.checkValidity());
        if (bad) bad.reportValidity();
        return;
      }
      show(current + 1);
      card?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    });
    if (prev) prev.addEventListener("click", () => show(current - 1));

    app.addEventListener("submit", (e) => {
      e.preventDefault();
      for (let i = 0; i < steps.length; i++) {
        if (!stepValid(i)) { show(i); if (error) error.textContent = t.missing; return; }
      }
      save();
      const href = "mailto:" + (app.dataset.mailto || "info@vittoriahub.com") +
        "?subject=" + encodeURIComponent(app.dataset.subject || "Pre-candidatura startup") +
        "&body=" + encodeURIComponent(summaryText());
      app.hidden = true;
      result.hidden = false;
      const mail = $("[data-apply-mail]", result);
      if (mail) mail.href = href;
      result.tabIndex = -1;
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
      window.location.href = href;
      if (progressBar) progressBar.style.width = "100%";
      progressItems.forEach((li) => { li.classList.remove("is-active"); li.classList.add("is-done"); });
    });

    $("[data-apply-copy]", result)?.addEventListener("click", async () => {
      const note = $(".apply-result__note", result);
      try {
        await navigator.clipboard.writeText(summaryText());
        if (note) note.textContent = t.copied;
      } catch (err) {
        if (note) note.textContent = t.copyFail;
      }
    });
    $("[data-apply-download]", result)?.addEventListener("click", () => {
      const blob = new Blob([summaryText()], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = t.download;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });

    show(0);
  }

  /* ------------------------------------------------------- partner directory */
  const partnerWidget = $("[data-partner-tools]");
  if (partnerWidget) {
    const search = $("[data-partner-search]");
    const buttons = $$("[data-partner-filter]");
    const items = $$("[data-partner-item]");
    const groups = $$("[data-partner-group]");
    const count = $("[data-partner-count]");
    const empty = $("[data-partner-empty]");
    const reset = $("[data-partner-reset]");
    const state = { q: "", cat: "all" };
    const normalize = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const apply = () => {
      let visible = 0;
      items.forEach((item) => {
        const showCat = state.cat === "all" || item.dataset.partnerCat === state.cat;
        const showQuery = !state.q || normalize(item.dataset.name).includes(normalize(state.q));
        const show = showCat && showQuery;
        item.hidden = !show;
        if (show) visible++;
      });
      groups.forEach((g) => {
        g.hidden = !$$("[data-partner-item]", g).some((i) => !i.hidden);
      });
      if (count) count.textContent = String(visible);
      if (empty) empty.hidden = visible > 0;
    };
    buttons.forEach((b) => b.addEventListener("click", () => {
      state.cat = b.dataset.partnerFilter;
      buttons.forEach((x) => {
        x.classList.toggle("is-active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      apply();
    }));
    if (search) search.addEventListener("input", () => { state.q = search.value.trim(); apply(); });
    if (reset) reset.addEventListener("click", () => {
      state.q = ""; state.cat = "all";
      if (search) search.value = "";
      buttons.forEach((b) => {
        const on = b.dataset.partnerFilter === "all";
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      apply();
    });
    apply();
  }
})();

/* --------------------------------------------------- language switch parity */
(function () {
  const itToEn = {
    "index.html": "index.html",
    "programma.html": "program.html",
    "ecosistemi.html": "ecosystems.html",
    "partner.html": "partners.html",
    "investor.html": "investors.html",
    "spazi.html": "spaces.html",
    "contatti.html": "contacts.html",
    "candidatura.html": "apply.html",
    "cookie.html": "cookies.html",
  };
  const enToIt = Object.fromEntries(Object.entries(itToEn).map(([a, b]) => [b, a]));
  const file = (location.pathname.split("/").pop() || "index.html");
  const isEn = document.documentElement.lang === "en";
  const target = file.startsWith("storia-")
    ? "story-" + file.slice("storia-".length)
    : file.startsWith("story-")
      ? "storia-" + file.slice("story-".length)
      : (isEn ? (enToIt[file] || file) : (itToEn[file] || file));
  const href = isEn ? "../" + target : "en/" + target;
  document.querySelectorAll('a.nav__lang, .footer__bottom-links a[hreflang], .mobile-menu__tools a[hreflang]').forEach((a) => {
    a.href = href;
  });
})();
