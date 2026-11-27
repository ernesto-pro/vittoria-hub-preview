/* ==========================================================================
   VITTORIA HUB — Interactions
   ========================================================================== */
(function () {
  "use strict";

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const en = document.documentElement.lang === "en";
  const locale = en ? "en-GB" : "it-IT";
  const msg = {
    required: en ? "Check the required fields highlighted." : "Controlla i campi obbligatori evidenziati.",
    sending: en ? "Sending…" : "Invio in corso…",
    sent: en ? "Request sent. The team will reply shortly." : "Richiesta inviata. Il team ti risponderà al più presto.",
    failed: en ? "Sending failed. You can write directly to info@vittoriahub.com." : "Invio non riuscito. Puoi scriverci direttamente a info@vittoriahub.com.",
    mailto: en ? "Your mail client is opening with the message ready. If it does not open, write to " : "Si sta aprendo il tuo client email con il messaggio già compilato. Se non si apre, scrivi a ",
  };

  /* ---------- Header + progress ---------- */
  const header = $(".site-header");
  const progress = $(".scroll-progress");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || 0;
      if (header) header.classList.toggle("is-scrolled", y > 24);
      if (progress) {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${h > 0 ? Math.min(y / h, 1) : 0})`;
      }
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const burger = $(".nav__burger");
  const mobileMenu = $(".mobile-menu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    if (burger) burger.setAttribute("aria-expanded", String(open));
    if (open && mobileMenu) {
      setTimeout(() => mobileMenu.focus({ preventScroll: true }), 350);
    }
  };
  if (burger) {
    burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  }
  const here = location.pathname.split("/").pop() || "index.html";
  $$(".mobile-menu a").forEach((a) => {
    const href = a.getAttribute("href") || "";
    if (href.split("#")[0] === here) {
      a.classList.add("is-active");
      a.setAttribute("aria-current", "page");
    }
  });
  $$(".mobile-menu a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setMenu(false);
      $$("dialog[open]").forEach((d) => d.close());
    }
    if (e.key === "Tab" && document.body.classList.contains("menu-open") && mobileMenu) {
      const focusables = $$('a[href], button:not([disabled])', mobileMenu).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Hero word rotator ---------- */
  const rotator = $(".rotator");
  if (rotator) {
    const words = (rotator.dataset.words || "grow.").split("|");
    let i = 0;
    let timer;
    const node = $(".rotator__word", rotator) || rotator;
    const swap = () => {
      node.classList.remove("is-in");
      node.classList.add("is-out");
      setTimeout(() => {
        i = (i + 1) % words.length;
        node.textContent = words[i];
        node.classList.remove("is-out");
        node.classList.add("is-in");
      }, 310);
    };
    const start = () => {
      if (prefersReduced || words.length < 2) return;
      timer = setInterval(swap, 2800);
    };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearInterval(timer);
      else { clearInterval(timer); start(); }
    });
    setTimeout(start, 2200);
  }

  /* ---------- VIA² journey ---------- */
  $$("[data-via]").forEach((wrap) => {
    const tabs = $$('[role="tab"]', wrap);
    const bars = $$("[data-meter]", wrap);
    const legends = $$("[data-meter-legend]", wrap);
    const meter = $(".via__meter", wrap);
    const totalEl = $("[data-via-total]", wrap);
    const timeline = $(".via__timeline", wrap);
    const values = (meter?.dataset.values || "25,60,100").split(",").map(Number);
    let tween = null;
    let shown = false;

    const euro = (n) => "€" + (Math.round(n) * 1000).toLocaleString(locale);

    const setTotal = (value, instant) => {
      if (!totalEl) return;
      const from = Number(totalEl.dataset.value || 0);
      totalEl.dataset.value = String(value);
      if (instant || prefersReduced) {
        if (tween) cancelAnimationFrame(tween);
        totalEl.textContent = euro(value);
        return;
      }
      if (tween) cancelAnimationFrame(tween);
      const start = performance.now();
      const dur = 420;
      const step = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        totalEl.textContent = euro(from + (value - from) * eased);
        if (p < 1) tween = requestAnimationFrame(step);
      };
      tween = requestAnimationFrame(step);
    };

    const sync = (instant) => {
      const active = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
      if (active < 0) return;
      const current = values[active] ?? 100;
      bars.forEach((bar, i) => {
        bar.classList.toggle("is-reached", i <= active);
        bar.classList.toggle("is-current", i === active);
      });
      legends.forEach((item, i) => {
        item.classList.toggle("is-reached", i <= active);
        item.classList.toggle("is-current", i === active);
      });
      if (timeline) {
        timeline.style.setProperty("--via-fill", ((active + 1) / tabs.length).toFixed(3));
      }
      if (meter) {
        const bar = $(".via__meter-bar", meter);
        if (bar) {
          bar.setAttribute("aria-valuenow", String(current));
          bar.setAttribute("aria-valuetext", euro(current) + (en ? " of " : " di ") + euro(100));
        }
      }
      setTotal(current, instant || !shown);
    };

    wrap.addEventListener("tabchange", () => sync(false));
    sync(true);

    if (meter && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting || shown) return;
        shown = true;
        wrap.classList.add("is-in");
        const current = Number(totalEl?.dataset.value || 0);
        if (totalEl) {
          totalEl.dataset.value = "0";
          totalEl.textContent = euro(0);
        }
        setTotal(current, false);
        io.disconnect();
      }, { threshold: 0.3 });
      io.observe(meter);
    } else {
      shown = true;
      wrap.classList.add("is-in");
    }
  });

  /* ---------- Hero connection field ---------- */
  const heroCanvas = $(".hero__canvas");
  if (heroCanvas && heroCanvas.getContext && !prefersReduced) {
    const ctx = heroCanvas.getContext("2d");
    const hero = heroCanvas.closest(".hero");
    let w = 0, h = 0, dpr = 1, nodes = [], raf = null, visible = true, last = 0;
    const pointer = { x: -9999, y: -9999 };

    const size = () => {
      const rect = heroCanvas.getBoundingClientRect();
      const mobile = rect.width < 760;
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      w = Math.max(rect.width, 1);
      h = Math.max(rect.height, 1);
      heroCanvas.width = Math.round(w * dpr);
      heroCanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = mobile ? 24 : w < 1200 ? 38 : 52;
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.6 + 0.7,
        cyan: Math.random() > 0.32,
      }));
    };

    const frame = (time) => {
      // Background field: cap mobile to ~30fps, keep desktop at 60fps.
      if (w < 760 && time - last < 32) {
        raf = requestAnimationFrame(frame);
        return;
      }
      last = time;
      ctx.clearRect(0, 0, w, h);
      const reach = w < 760 ? 120 : 165;
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = w + 20;
        if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        if (n.y > h + 20) n.y = -20;
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < reach) {
            const alpha = (1 - dist / reach) * 0.32;
            ctx.strokeStyle = a.cyan && b.cyan
              ? `rgba(0, 240, 230, ${alpha})`
              : `rgba(190, 215, 255, ${alpha * 0.5})`;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        const pd = Math.hypot(a.x - pointer.x, a.y - pointer.y);
        if (pd < 150) {
          ctx.strokeStyle = `rgba(0, 240, 230, ${(1 - pd / 150) * 0.34})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.fillStyle = a.cyan ? "rgba(0, 240, 230, 0.85)" : "rgba(220, 236, 255, 0.7)";
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };

    const play = () => {
      if (raf === null && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const pause = () => {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    };

    size();
    const resize = () => { pause(); size(); play(); };
    window.addEventListener("resize", resize, { passive: true });
    hero.addEventListener("pointermove", (e) => {
      const rect = heroCanvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { pointer.x = -9999; pointer.y = -9999; });
    document.addEventListener("visibilitychange", () => { document.hidden ? pause() : play(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        visible ? play() : pause();
      }, { threshold: 0.02 }).observe(hero);
    }
    play();
  }

  /* ---------- Hero video (deferred, skipped on mobile/save-data) ---------- */
  const heroVideo = $("[data-hero-video]");
  if (heroVideo) {
    const source = $("source[data-src]", heroVideo);
    const connection = navigator.connection || {};
    const saveData = connection.saveData;
    const slowConnection = /(^|-)2g$/.test(connection.effectiveType || "");
    const smallViewport = window.matchMedia("(max-width: 767px)").matches;
    if (!prefersReduced && !saveData && !slowConnection && !smallViewport) {
      const start = () => {
        if (source && !source.src) {
          const small = source.dataset.smallMax && window.matchMedia("(max-width: " + source.dataset.smallMax + "px)").matches;
          source.src = (small && source.dataset.srcSmall) || source.dataset.src;
          // A <source> changed after parsing only takes effect on load().
          heroVideo.load();
        }
        const attempt = heroVideo.play();
        if (attempt && attempt.catch) attempt.catch(() => {});
      };
      if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2500 });
      else setTimeout(start, 1200);
    }
  }

  /* ---------- Back to top ---------- */
  const toTop = $("[data-to-top]");
  if (toTop) {
    const syncTop = () => toTop.classList.toggle("is-visible", window.scrollY > 900);
    window.addEventListener("scroll", syncTop, { passive: true });
    syncTop();
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    });
  }

  /* ---------- Scroll reveals ---------- */
  const revealEls = $$("[data-reveal]");
  if (revealEls.length && "IntersectionObserver" in window && !prefersReduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Counters ---------- */
  const counters = $$("[data-count]");
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    if (prefersReduced) { el.textContent = prefix + formatCount(target, decimals) + suffix; return; }
    const formatCount = (value, digits) => {
      const text = value.toFixed(digits);
      return digits && !en ? text.replace(".", ",") : text;
    };
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = target * eased;
      el.textContent = prefix + formatCount(val, decimals) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (counters.length) {
    if ("IntersectionObserver" in window) {
      const co = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { animateCount(entry.target); co.unobserve(entry.target); }
        });
      }, { threshold: 0.6 });
      counters.forEach((el) => co.observe(el));
    } else counters.forEach(animateCount);
  }

  /* ---------- Accordions ---------- */
  $$("[data-accordion]").forEach((group) => {
    const items = $$("[data-acc-item]", group);
    items.forEach((item) => {
      const trigger = $("[data-acc-trigger]", item);
      if (!trigger) return;
      trigger.addEventListener("click", () => {
        const open = item.classList.contains("is-open");
        const single = group.dataset.accordion !== "multi";
        if (single) {
          items.forEach((other) => {
            other.classList.remove("is-open");
            const t = $("[data-acc-trigger]", other);
            if (t) t.setAttribute("aria-expanded", "false");
          });
        }
        if (!open) {
          item.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
        }
      });
    });
    const firstOpen = $(".is-open [data-acc-trigger]", group);
    if (firstOpen) firstOpen.setAttribute("aria-expanded", "true");
  });

  /* ---------- Tabs ---------- */
  $$("[data-tabs]").forEach((wrap) => {
    const tabs = $$('[role="tab"]', wrap);
    const panels = $$('[role="tabpanel"]', wrap);
    const activate = (tab) => {
      const id = tab.getAttribute("aria-controls");
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach((p) => { p.hidden = p.id !== id; });
      wrap.dispatchEvent(new CustomEvent("tabchange", { detail: { id } }));
    };
    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight") next = tabs[(idx + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(idx - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); next.focus(); activate(next); }
      });
    });
  });

  /* ---------- Interactive ecosystem map ---------- */
  const ecomap = $("[data-ecomap]");
  if (ecomap) {
    const mapNodes = $$('[role="tab"]', ecomap);
    const mapPaths = $$("[data-eco-path]", ecomap);
    const mapCounter = $("[data-eco-index]", ecomap);
    const mapStage = $(".ecomap__stage", ecomap);
    const mapInspector = $(".ecomap__inspector", ecomap);

    const syncMap = () => {
      const active = mapNodes.find((n) => n.getAttribute("aria-selected") === "true");
      const activeId = active?.dataset.ecoNode || "hub";
      ecomap.dataset.active = activeId;
      mapPaths.forEach((path) => {
        path.classList.toggle("is-active", path.dataset.ecoPath === activeId);
      });
      if (mapCounter && active) {
        mapCounter.textContent = String(mapNodes.indexOf(active) + 1).padStart(2, "0");
      }
    };
    ecomap.addEventListener("tabchange", syncMap);
    syncMap();

    // Keyboard: the map is spatial, so vertical arrows should work too.
    mapNodes.forEach((tab, idx) => {
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowDown") next = mapNodes[(idx + 1) % mapNodes.length];
        if (e.key === "ArrowUp") next = mapNodes[(idx - 1 + mapNodes.length) % mapNodes.length];
        if (next) { e.preventDefault(); next.focus(); next.click(); }
      });
      // On narrow screens the inspector sits below the map: reveal it on selection.
      tab.addEventListener("click", () => {
        if (!mapInspector || !window.matchMedia("(max-width: 1023px)").matches) return;
        requestAnimationFrame(() => {
          mapInspector.scrollIntoView({ block: "nearest", behavior: prefersReduced ? "auto" : "smooth" });
        });
      });
    });

    // Selective CSS 3D: a restrained plane tilt on precise pointers only.
    if (mapStage && !prefersReduced && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let tiltFrame = null;
      let tx = 0;
      let ty = 0;
      const applyTilt = () => {
        tiltFrame = null;
        mapStage.style.setProperty("--tilt-x", tx.toFixed(2) + "deg");
        mapStage.style.setProperty("--tilt-y", ty.toFixed(2) + "deg");
      };
      mapStage.addEventListener("pointermove", (e) => {
        const rect = mapStage.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        tx = -py * 2.6;
        ty = px * 2.6;
        if (tiltFrame === null) tiltFrame = requestAnimationFrame(applyTilt);
      }, { passive: true });
      mapStage.addEventListener("pointerleave", () => {
        tx = 0;
        ty = 0;
        if (tiltFrame === null) tiltFrame = requestAnimationFrame(applyTilt);
      });
    }

    // Only run the connection flow while the map is on screen.
    if ("IntersectionObserver" in window) {
      const mapIO = new IntersectionObserver((entries) => {
        ecomap.classList.toggle("is-live", entries[0].isIntersecting);
      }, { threshold: 0.08 });
      mapIO.observe(ecomap);
    } else {
      ecomap.classList.add("is-live");
    }
  }

  /* ---------- Filters ---------- */
  $$("[data-filter-group]").forEach((group) => {
    const buttons = $$("[data-filter]", group);
    const targetSel = group.dataset.filterTarget;
    const target = targetSel ? $(targetSel) : null;
    if (!target) return;
    const items = $$("[data-cat]", target);
    const count = group.dataset.filterCount ? $(group.dataset.filterCount) : null;
    const apply = (btn) => {
      const filter = btn.dataset.filter;
      buttons.forEach((b) => b.classList.toggle("is-active", b === btn));
      let visible = 0;
      items.forEach((item) => {
        const show = filter === "all" || item.dataset.cat.split(" ").includes(filter);
        item.hidden = !show;
        if (show) visible++;
      });
      if (count) count.textContent = String(visible).padStart(2, "0");
    };
    buttons.forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.classList.contains("is-active") ? "true" : "false");
      btn.addEventListener("click", () => {
        buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        apply(btn);
      });
    });
  });

  /* ---------- Media archive ---------- */
  const archive = $("[data-archive]");
  if (archive) {
    const list = $("[data-arc-list]");
    const rows = list ? $$(".arc__row", list) : [];
    const years = list ? $$("[data-arc-year]", list) : [];
    const buttons = $$("[data-arc-filter]", archive);
    const search = $("[data-arc-search]", archive);
    const count = $("[data-arc-count]");
    const empty = $("[data-arc-empty]");
    let kind = "all";
    const apply = () => {
      const term = (search && search.value ? search.value : "").trim().toLowerCase();
      let visible = 0;
      rows.forEach((row) => {
        const ok = (kind === "all" || row.dataset.kind === kind) &&
          (!term || row.dataset.search.indexOf(term) !== -1);
        row.hidden = !ok;
        if (ok) visible++;
      });
      years.forEach((group) => {
        group.hidden = !$$(".arc__row", group).some((row) => !row.hidden);
      });
      if (count) count.textContent = String(visible);
      if (empty) empty.hidden = visible > 0;
    };
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        kind = btn.dataset.arcFilter;
        buttons.forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        apply();
      });
    });
    if (search) search.addEventListener("input", apply);
    apply();
  }

  /* ---------- Rail ---------- */
  $$("[data-rail]").forEach((rail) => {
    const scope = rail.closest("[data-rail-scope]") || document;
    const prev = $("[data-rail-prev]", scope);
    const next = $("[data-rail-next]", scope);
    const step = () => {
      const card = $(".rail-card", rail);
      if (!card) return 400;
      return card.getBoundingClientRect().width + 16;
    };
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth - 2;
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max;
    };
    if (prev) prev.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: "smooth" }));
    if (next) next.addEventListener("click", () => rail.scrollBy({ left: step(), behavior: "smooth" }));
    rail.addEventListener("scroll", update, { passive: true });
    update();

    // drag to scroll (desktop)
    let down = false, startX = 0, startLeft = 0, moved = false;
    rail.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;
      down = true; moved = false;
      startX = e.clientX; startLeft = rail.scrollLeft;
      rail.classList.add("is-dragging");
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      rail.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      rail.classList.remove("is-dragging");
      update();
    });
    rail.addEventListener("click", (e) => { if (moved) e.preventDefault(); }, true);
  });

  /* ---------- Lightbox ---------- */
  const lightbox = $("#lightbox");
  if (lightbox) {
    const img = $(".lightbox__img", lightbox);
    const cap = $(".lightbox__caption", lightbox);
    $$("[data-lightbox]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (img) { img.src = btn.dataset.lightbox; img.alt = btn.dataset.caption || ""; }
        if (cap) cap.textContent = btn.dataset.caption || "";
        lightbox.showModal();
        document.body.style.overflow = "hidden";
      });
    });
    lightbox.addEventListener("close", () => { document.body.style.overflow = ""; });
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });
  }

  /* ---------- Member modal ---------- */
  const memberModal = $("#member-modal");
  if (memberModal) {
    const photo = $(".member-modal__photo img", memberModal);
    const role = $(".member-modal__role", memberModal);
    const name = $(".member-modal__body h3", memberModal);
    const bio = $(".member-modal__bio", memberModal);
    const quote = $(".member-modal__quote", memberModal);
    $$("[data-member]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (photo) { photo.src = btn.dataset.photo; photo.alt = btn.dataset.name || ""; }
        if (role) role.textContent = btn.dataset.role || "";
        if (name) name.textContent = btn.dataset.name || "";
        if (bio) bio.textContent = btn.dataset.bio || "";
        if (quote) quote.textContent = btn.dataset.quote || "";
        memberModal.showModal();
        document.body.style.overflow = "hidden";
      });
    });
    memberModal.addEventListener("close", () => { document.body.style.overflow = ""; });
    memberModal.addEventListener("click", (e) => { if (e.target === memberModal) memberModal.close(); });
  }

  /* ---------- Forms ----------
     No form fakes a successful submission. If a real endpoint is configured
     (data-endpoint) the form POSTs JSON and reports the actual response.
     Otherwise it composes a complete email in the user's mail client and says
     so explicitly. */
  const formStatus = (form, message, state) => {
    const note = form.querySelector("[data-form-status]") ||
      (form.parentElement && form.parentElement.querySelector("[data-form-status]"));
    if (!note) return;
    note.textContent = message;
    note.classList.toggle("is-ok", state === "ok");
    note.classList.toggle("is-error", state === "error");
  };
  const fieldLabel = (form, el) => {
    if (el.id) {
      const label = form.querySelector(`label[for="${el.id}"]`);
      if (label) {
        return label.textContent.replace(/\s*\*\s*$/, "").replace(/\s+/g, " ").trim();
      }
    }
    const wrap = el.closest("label");
    if (wrap) return wrap.textContent.replace(/\s*\*\s*$/, "").replace(/\s+/g, " ").trim();
    return el.name.replace(/_/g, " ");
  };
  const collectForm = (form) => {
    const data = {};
    new FormData(form).forEach((value, key) => {
      if (key === "privacy") return;
      data[key] = String(value).trim();
    });
    return data;
  };
  const mailtoFor = (form, data) => {
    const to = form.dataset.mailto || "info@vittoriahub.com";
    const subject = form.dataset.subject || "Messaggio dal sito Vittoria hub";
    const lines = Object.entries(data)
      .filter(([, v]) => v)
      .map(([k, v]) => {
        const el = form.elements.namedItem(k);
        const control = el && el.tagName ? el : null;
        let value = v;
        if (control && control.tagName === "SELECT" && control.selectedOptions[0]) {
          value = control.selectedOptions[0].textContent.trim();
        }
        return `${control ? fieldLabel(form, control) : k.replace(/_/g, " ")}: ${value}`;
      });
    lines.push("");
    lines.push(`${document.documentElement.lang === "en" ? "Page" : "Pagina"}: ${location.href}`);
    return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
  };
  $$("form[data-form]").forEach((form) => {
    const endpoint = form.dataset.endpoint || "";
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        formStatus(form, msg.required, "error");
        return;
      }
      const data = collectForm(form);
      const btn = form.querySelector('button[type="submit"]');
      const original = btn ? btn.innerHTML : "";
      if (endpoint) {
        if (btn) { btn.disabled = true; btn.innerHTML = msg.sending; }
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.assign({}, data, { page: location.href, lang: document.documentElement.lang })),
          });
          if (!res.ok) throw new Error("HTTP " + res.status);
          formStatus(form, msg.sent, "ok");
          form.reset();
        } catch (err) {
          formStatus(form, msg.failed, "error");
        } finally {
          if (btn) { btn.disabled = false; btn.innerHTML = original; }
        }
        return;
      }
      const href = mailtoFor(form, data);
      formStatus(form, msg.mailto + (form.dataset.mailto || "info@vittoriahub.com") + ".", "ok");
      window.location.href = href;
    });
  });

  /* ---------- Cookie ---------- */
  const cookie = $(".cookie");
  if (cookie) {
    const key = "vh-cookie-choice";
    if (!localStorage.getItem(key)) {
      setTimeout(() => cookie.classList.add("is-visible"), 1400);
    } else {
      cookie.classList.add("is-hidden");
    }
    $$("[data-cookie]", cookie).forEach((btn) => {
      btn.addEventListener("click", () => {
        localStorage.setItem(key, btn.dataset.cookie);
        cookie.classList.remove("is-visible");
        setTimeout(() => cookie.classList.add("is-hidden"), 450);
      });
    });
  }

  /* ---------- Anchor nav active state ---------- */
  const anchorNav = $(".anchor-nav");
  if (anchorNav) {
    const links = $$("a[href^='#']", anchorNav);
    const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
    if (sections.length && "IntersectionObserver" in window) {
      const so = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === "#" + entry.target.id));
        });
      }, { rootMargin: "-35% 0px -55% 0px" });
      sections.forEach((s) => so.observe(s));
    }
  }

  /* ---------- Year ---------- */
  $$("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  /* ---------- External links ---------- */
  $$('a[target="_blank"]').forEach((a) => {
    if (!a.rel) a.rel = "noopener noreferrer";
  });
})();
