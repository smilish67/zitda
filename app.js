(() => {
  "use strict";

  const config = window.ZITDA_CONFIG || {};
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const won = (n) => Math.round(n).toLocaleString("ko-KR");

  /* ------------------------------------------------------------------
     Site config: logo, hero video, photo overrides
     ------------------------------------------------------------------ */
  function applySiteConfig() {
    if (config.logoUrl) {
      document.querySelectorAll("[data-logo-slot]").forEach((slot) => {
        const img = document.createElement("img");
        img.src = config.logoUrl;
        img.alt = config.logoAlt || "ZITDA 짓다";
        slot.replaceChildren(img);
      });
    }
    const brandMedia = document.querySelector("[data-hero-brand-media]");
    if (brandMedia && config.heroVideoUrl) {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;
      video.poster = config.heroBrand || "./assets/hero-brand-centered.jpg";
      video.src = config.heroVideoUrl;
      video.setAttribute("aria-label", "짓다 로컬 브랜드 스튜디오 영상");
      brandMedia.replaceChildren(video);
    } else if (brandMedia && config.heroBrand) {
      const img = brandMedia.querySelector("img");
      if (img) img.src = config.heroBrand;
    }
    if (config.networkPhotos) {
      Object.entries(config.networkPhotos).forEach(([key, url]) => {
        document.querySelectorAll(`[data-network-img="${key}"]`).forEach((img) => { img.src = url; });
      });
    }
  }

  /* ------------------------------------------------------------------
     04 상품 카드: site-config.js의 concepts로 트랙을 채움
     ------------------------------------------------------------------ */
  function buildProducts() {
    const track = document.querySelector("[data-products]");
    const index = document.querySelector(".product-index");
    if (!track || !index) return;
    (config.concepts || []).forEach((item) => {
      const card = document.createElement("article");
      card.className = "track-panel prod-card";
      card.id = "product-" + item.id;
      card.dataset.product = "";
      card.innerHTML = `
        <div class="prod-img"><img loading="lazy" width="1408" height="768" alt=""></div>
        <div class="prod-copy">
          <p class="prod-no"></p><h3></h3><p class="prod-desc"></p>
          <p class="prod-spec"></p><p class="prod-oem"></p>
        </div>`;
      const img = card.querySelector("img");
      img.src = item.image;
      img.alt = item.alt;
      card.querySelector(".prod-no").textContent = item.num + " · " + item.origin;
      card.querySelector("h3").textContent = item.title;
      card.querySelector(".prod-desc").textContent = item.desc;
      card.querySelector(".prod-spec").textContent = item.meta;
      card.querySelector(".prod-oem").textContent = item.oem;
      track.append(card);

      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.shortTitle || item.title;
      button.setAttribute("aria-controls", card.id);
      button.addEventListener("click", () => scrollToPanel(card));
      index.append(button);
    });
  }

  /* ------------------------------------------------------------------
     Hero curtain: 마우스·드래그·키보드로 커튼을 옮기고,
     스크롤하면 커튼이 왼쪽으로 완전히 걷힘
     ------------------------------------------------------------------ */
  const curtain = { pos: 56, scroll: 0, stage: null, divider: null, cards: [] };

  function renderCurtain() {
    const { stage, divider, cards } = curtain;
    if (!stage) return;
    const shown = curtain.pos * (1 - curtain.scroll);
    stage.style.setProperty("--curtain-pos", shown.toFixed(2) + "%");
    divider.setAttribute("aria-valuenow", String(Math.round(curtain.pos)));
    cards.forEach((card) => {
      const d = clamp01((Number(card.dataset.revealX) + 18 - shown) / 28);
      card.style.setProperty("--photo-scale", (1.06 - d * .06).toFixed(4));
    });
  }

  function initCurtain() {
    const stage = document.querySelector("[data-curtain-stage]");
    const divider = document.querySelector("[data-curtain-divider]");
    if (!stage || !divider) return;
    Object.assign(curtain, { stage, divider, cards: Array.from(stage.querySelectorAll(".doc-card")) });

    const toPercent = (x) => {
      const rect = stage.getBoundingClientRect();
      return rect.width ? ((x - rect.left) / rect.width) * 100 : 56;
    };
    const setPos = (v) => { curtain.pos = Math.min(100, Math.max(0, v)); renderCurtain(); };
    const interactive = (t) => Boolean(t && t.closest("a, button, input"));
    let down = false, locked = false, id = null, sx = 0, sy = 0;

    stage.addEventListener("pointerdown", (e) => {
      if (interactive(e.target) || (e.pointerType === "mouse" && e.button !== 0)) return;
      down = true; id = e.pointerId; sx = e.clientX; sy = e.clientY;
      locked = e.pointerType === "mouse";
      if (locked) { stage.classList.add("is-dragging"); setPos(toPercent(e.clientX)); }
    });
    stage.addEventListener("pointermove", (e) => {
      if (down && e.pointerId === id) {
        if (!locked) {
          const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy);
          if (dx > 6 && dx > dy) {
            locked = true;
            stage.classList.add("is-dragging");
            try { stage.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ }
          } else if (dy > 8) { down = false; return; }
        }
        if (locked) setPos(toPercent(e.clientX));
        return;
      }
      if (e.pointerType === "mouse" && !interactive(e.target) && curtain.scroll < .3) {
        setPos(Math.min(96, Math.max(4, toPercent(e.clientX))));
      }
    });
    const release = (e) => {
      if (!down || e.pointerId !== id) return;
      down = false; locked = false; id = null;
      stage.classList.remove("is-dragging");
    };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    divider.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 12 : 5;
      const map = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step };
      if (e.key in map) { e.preventDefault(); setPos(curtain.pos + map[e.key]); }
      else if (e.key === "Home") { e.preventDefault(); setPos(0); }
      else if (e.key === "End") { e.preventDefault(); setPos(100); }
    });
    renderCurtain();
  }

  /* ------------------------------------------------------------------
     Count-up
     ------------------------------------------------------------------ */
  function countUp(el) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || "";
    if (reducedQuery.matches) { el.textContent = target.toFixed(decimals) + suffix; return; }
    const start = performance.now();
    const step = (now) => {
      const t = clamp01((now - start) / 1100);
      el.textContent = (target * (1 - Math.pow(1 - t, 3))).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------
     Entrance reveals (.rv)
     ------------------------------------------------------------------ */
  function initReveals() {
    const targets = document.querySelectorAll(".rv");
    if (!("IntersectionObserver" in window)) {
      root.classList.add("no-io");
      targets.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        entry.target.querySelectorAll("[data-count]").forEach(countUp);
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -14% 0px", threshold: .05 });
    targets.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------
     Scroll engine
     ------------------------------------------------------------------ */
  const chapters = Array.from(document.querySelectorAll("[data-chapter]")).map((el) => ({
    el,
    id: el.id,
    num: el.dataset.num,
    label: el.dataset.label,
    ink: el.dataset.ink,
    bg: el.dataset.bg.split(",").map(Number),
    a: el.dataset.a.split(",").map(Number),
    b: el.dataset.b.split(",").map(Number)
  }));

  let pins = [];
  const hero = document.getElementById("hero");
  const heroStage = hero && hero.querySelector(".hero-stage");
  const heroCopyA = hero && hero.querySelector(".hero-copy-a");
  const heroCopyB = hero && hero.querySelector(".hero-copy-b");
  const pageBar = document.querySelector("[data-scroll-progress]");
  const edgeNum = document.querySelector("[data-edge-num]");
  const edgeLabel = document.querySelector("[data-edge-label]");
  const edgeMeta = document.querySelector(".edge-meta");
  const railLinks = Array.from(document.querySelectorAll("[data-rail]"));
  const navLinks = Array.from(document.querySelectorAll(".header-nav a"));
  const accents = { light: "#F0B478", dark: "#4EA85E" };
  let vw = window.innerWidth, vh = window.innerHeight;
  let lastY = window.scrollY, vel = 0, currentId = null, ticking = false;

  function collectPins() {
    pins = Array.from(document.querySelectorAll("[data-pin]")).map((el) => {
      const groups = new Map();
      el.querySelectorAll("[data-step-item]").forEach((item) => {
        const g = groups.get(item.parentElement) || [];
        g.push(item);
        groups.set(item.parentElement, g);
      });
      const trackInner = el.querySelector("[data-track-inner]");
      return {
        el,
        stage: el.querySelector(".pin-stage"),
        steps: Number(el.dataset.steps || 0),
        groups: Array.from(groups.values()),
        media: Array.from(el.querySelectorAll("[data-scene-media]")),
        deck: Array.from(el.querySelectorAll("[data-deck-card]")),
        track: trackInner,
        panels: trackInner ? Array.from(trackInner.querySelectorAll(".track-panel")) : [],
        products: Array.from(el.querySelectorAll("[data-product]")),
        buttons: Array.from(el.querySelectorAll(".product-index button")),
        railFill: el.querySelector(".track-rail"),
        fieldCount: el.querySelector("[data-field-count]"),
        rsCounter: el.querySelector("[data-rs-counter]"),
        travel: 0,
        step: -1,
        pinned: true
      };
    });
  }

  function setStep(pin, index) {
    if (pin.step === index) return;
    pin.step = index;
    pin.groups.forEach((items) => {
      items.forEach((item, i) => {
        const wasActive = item.classList.contains("is-active");
        item.classList.toggle("is-active", i === index);
        item.classList.toggle("is-past", i < index);
        if (item.matches("article")) item.setAttribute("aria-hidden", String(pin.pinned && i !== index));
        if (i === index && !wasActive && pin.pinned) item.querySelectorAll("[data-count]").forEach(countUp);
      });
    });
    if (pin.fieldCount) pin.fieldCount.textContent = String(index + 1).padStart(2, "0");
  }

  function layout() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    root.classList.add("is-measuring");
    pins.forEach((pin) => {
      pin.el.classList.remove("unpinned");
      pin.pinned = true;
      // Measure with the tallest step open, never with every step expanded at once.
      pin.groups.forEach((items) => items.forEach((item, i) => {
        item.classList.toggle("is-active", i === tallestStep(items));
        item.classList.remove("is-past");
      }));
      if (pin.track) {
        pin.track.style.setProperty("--tx", "0");
        pin.travel = Math.max(0, pin.track.scrollWidth - vw);
      }
    });
    // Unpin any stage whose content cannot fit in one screen (large text, zoom, short windows).
    pins.forEach((pin) => {
      const overflow = pin.stage.scrollHeight > pin.stage.clientHeight + 2;
      const trackReduced = pin.track && reducedQuery.matches;
      if (overflow || trackReduced) {
        pin.el.classList.add("unpinned");
        pin.pinned = false;
        pin.el.style.setProperty("--p", "1");
        pin.groups.forEach((items) => items.forEach((item) => {
          item.classList.add("is-active");
          item.classList.remove("is-past");
          item.removeAttribute("aria-hidden");
        }));
        pin.media.forEach((m) => m.style.setProperty("--rv", "1"));
        pin.deck.forEach((c) => { c.style.setProperty("--r", "1"); c.style.setProperty("--under", "0"); });
        pin.panels.forEach((p) => { p.style.removeProperty("--a"); p.style.removeProperty("--off"); });
        if (pin.track) pin.track.style.setProperty("--tx", "0");
        if (pin.rsCounter) pin.rsCounter.textContent = won(11760);
        pin.step = -2;
      } else {
        pin.step = -1;
      }
    });
    void root.offsetWidth;
    root.classList.remove("is-measuring");
    requestTick(true);
  }

  function tallestStep(items) {
    let best = 0, max = -1;
    items.forEach((item, i) => {
      const h = item.scrollHeight;
      if (h > max) { max = h; best = i; }
    });
    return best;
  }

  function scrollToPanel(panel) {
    const pin = pins.find((p) => p.panels.includes(panel));
    if (!pin) return;
    if (!pin.pinned) {
      panel.scrollIntoView({ behavior: reducedQuery.matches ? "auto" : "smooth", inline: "center", block: "nearest" });
      return;
    }
    const center = panel.offsetLeft + panel.offsetWidth / 2 - vw / 2;
    const pa = clamp01(center / Math.max(1, pin.travel));
    const p = .05 + pa * .9;
    const top = pin.el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + p * (pin.el.offsetHeight - vh) + 1, behavior: reducedQuery.matches ? "auto" : "smooth" });
  }

  function mix(a, b, t) {
    return [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], t))).join(",");
  }

  function drawAmbient(rects) {
    let k = 0;
    for (let i = 0; i < chapters.length; i++) if (rects[i].top <= 1) k = i;
    const next = chapters[k + 1];
    const t = next ? smooth(clamp01((vh - rects[k + 1].top) / vh)) : 0;
    const a = chapters[k], b = next || a;
    root.style.setProperty("--amb-bg", mix(a.bg, b.bg, t));
    root.style.setProperty("--amb-a", mix(a.a, b.a, t));
    root.style.setProperty("--amb-b", mix(a.b, b.b, t));
  }

  function drawHero() {
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    if (rect.bottom < 0) return;
    const hp = clamp01(-rect.top / Math.max(1, rect.height - vh));
    heroStage.style.setProperty("--hp", hp.toFixed(4));
    heroStage.style.setProperty("--hk", smooth(clamp01((hp - .2) / .38)).toFixed(4));
    heroStage.style.setProperty("--ha", clamp01((hp - .26) / .16).toFixed(4));
    heroStage.style.setProperty("--hb", smooth(clamp01((hp - .46) / .16)).toFixed(4));
    curtain.scroll = smooth(clamp01((hp - .14) / .34));
    renderCurtain();
    const isB = hp > .42;
    if (heroStage.classList.contains("is-b") !== isB) {
      heroStage.classList.toggle("is-b", isB);
      heroCopyA.setAttribute("aria-hidden", String(isB));
      heroCopyA.inert = isB;
      heroCopyB.setAttribute("aria-hidden", String(!isB));
    }
    const video = hero.querySelector("video");
    if (video && Number.isFinite(video.duration) && !reducedQuery.matches) {
      const time = hp * video.duration;
      if (Math.abs(video.currentTime - time) > .03) video.currentTime = time;
    }
  }

  function drawPin(pin, force) {
    if (!pin.pinned) return;
    const rect = pin.el.getBoundingClientRect();
    if (!force && pin.step >= 0 && (rect.top > vh * 1.2 || rect.bottom < -vh * .2)) return;
    const p = clamp01(-rect.top / Math.max(1, rect.height - vh));
    pin.el.style.setProperty("--p", p.toFixed(4));

    if (pin.steps) setStep(pin, Math.min(pin.steps - 1, Math.floor(p * pin.steps)));
    else if (pin.step < 0) pin.step = 0;

    // 03 현장: 장면 경계에서 다음 사진이 아래에서 닦이듯 올라옴
    if (pin.media.length) {
      const n = pin.media.length;
      pin.media.forEach((m, i) => {
        const rv = i === 0 ? 1 : smooth(clamp01((p * n - (i - .28)) / .56));
        m.style.setProperty("--rv", rv.toFixed(4));
        m.style.setProperty("--drift", clamp01(p * n - i).toFixed(4));
      });
    }

    // 05 운영: 다음 카드가 아래에서 올라와 이전 카드를 덮음
    if (pin.deck.length) {
      const n = pin.deck.length;
      const rs = pin.deck.map((c, i) => (i === 0 ? 1 : smooth(clamp01((p * n - (i - .3)) / .6))));
      pin.deck.forEach((c, i) => {
        const under = rs.slice(i + 1).reduce((s, v) => s + v, 0);
        c.style.setProperty("--r", rs[i].toFixed(4));
        c.style.setProperty("--under", under.toFixed(4));
      });
    }

    // 02 해법 / 04 상품: 세로 스크롤을 가로 이동으로
    if (pin.track) {
      const pa = clamp01((p - .05) / .9);
      const tx = -pa * pin.travel;
      pin.track.style.setProperty("--tx", tx.toFixed(1));
      if (pin.railFill) pin.railFill.style.setProperty("--pa", pa.toFixed(4));
      let best = -1, bestDist = Infinity;
      pin.panels.forEach((panel) => {
        const center = panel.offsetLeft + panel.offsetWidth / 2 + tx - vw / 2;
        const off = Math.max(-1.5, Math.min(1.5, center / vw));
        panel.style.setProperty("--off", off.toFixed(4));
        panel.style.setProperty("--a", clamp01(Math.abs(off) * 1.25).toFixed(4));
        const pi = pin.products.indexOf(panel);
        if (pi >= 0 && Math.abs(center) < bestDist) { bestDist = Math.abs(center); best = pi; }
      });
      pin.buttons.forEach((btn, i) => {
        const panel = pin.products[i];
        const center = panel.offsetLeft + panel.offsetWidth / 2 + tx - vw / 2;
        btn.style.setProperty("--fill", clamp01(1 - center / (vw * .8)).toFixed(3));
        const current = i === best;
        btn.classList.toggle("is-current", current);
        btn.setAttribute("aria-pressed", String(current));
      });
    }

    // 06 정산: 농가·가공소 몫 숫자가 막대와 함께 차오름
    if (pin.rsCounter) {
      const k = clamp01((p - .08) / .15);
      pin.rsCounter.textContent = won(11760 * smooth(k));
    }
  }

  function drawEdges(rects, y) {
    let cur = 0;
    for (let i = 0; i < chapters.length; i++) if (rects[i].top <= vh * .45) cur = i;
    const ch = chapters[cur];
    const r = rects[cur];
    const cp = r.height > vh * 1.2
      ? clamp01(-r.top / Math.max(1, r.height - vh))
      : clamp01((vh * .45 - r.top) / r.height);
    if (edgeMeta) edgeMeta.style.setProperty("--cp", cp.toFixed(4));
    pageBar.style.transform = `scaleX(${clamp01(y / Math.max(1, root.scrollHeight - vh)).toFixed(4)})`;

    if (ch.id === currentId) return;
    currentId = ch.id;
    document.body.dataset.ink = ch.ink;
    root.style.setProperty("--accent", accents[ch.ink]);
    if (edgeNum && edgeLabel) {
      edgeNum.textContent = ch.num;
      edgeLabel.textContent = ch.label;
      [edgeNum, edgeLabel].forEach((el) => {
        el.classList.remove("swap");
        void el.offsetWidth;
        el.classList.add("swap");
      });
    }
    railLinks.forEach((a) => {
      const on = a.dataset.rail === ch.id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
    navLinks.forEach((a) => a.classList.toggle("is-current", a.hash === "#" + ch.id));
  }

  function frame(force) {
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    vel = vel * .86 + Math.min(1, Math.abs(dy) / 55) * .14;
    if (vel < .003) vel = 0;
    root.style.setProperty("--vel", vel.toFixed(3));
    root.style.setProperty("--ruler", (y * .45).toFixed(1));
    if (!reducedQuery.matches) {
      root.style.setProperty("--ax1", (18 + 12 * Math.sin(y / 1100)).toFixed(2));
      root.style.setProperty("--ay1", (24 + 16 * Math.cos(y / 1400)).toFixed(2));
      root.style.setProperty("--ax2", (80 + 12 * Math.cos(y / 950)).toFixed(2));
      root.style.setProperty("--ay2", (74 + 14 * Math.sin(y / 1600)).toFixed(2));
    }
    const rects = chapters.map((c) => c.el.getBoundingClientRect());
    drawAmbient(rects);
    drawHero();
    pins.forEach((pin) => drawPin(pin, force));
    drawEdges(rects, y);
  }

  function tick() {
    frame(false);
    if (vel > 0) requestAnimationFrame(tick);
    else ticking = false;
  }

  function requestTick(force) {
    if (force) { frame(true); }
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  }

  function initScroll() {
    collectPins();
    let resizeTimer = 0;
    window.addEventListener("scroll", () => requestTick(false), { passive: true });
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 120);
    });
    window.addEventListener("pageshow", layout);
    window.addEventListener("load", layout);
    reducedQuery.addEventListener("change", layout);
    if (document.fonts) document.fonts.ready.then(layout);
    layout();
  }

  /* ------------------------------------------------------------------
     Partner form (정적 데모)
     ------------------------------------------------------------------ */
  function initPartnerForm() {
    const chips = Array.from(document.querySelectorAll("[data-partner-chip]"));
    const typeInput = document.getElementById("partner-type");
    const form = document.getElementById("partner-form");
    const feedback = document.getElementById("form-feedback");
    if (!form || !typeInput || !feedback) return;

    const sync = (value) => chips.forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.partnerChip === value.trim()));
    });
    chips.forEach((chip) => chip.addEventListener("click", () => {
      typeInput.value = chip.dataset.partnerChip || "";
      sync(typeInput.value);
      typeInput.focus();
    }));
    typeInput.addEventListener("input", () => sync(typeInput.value));

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = ["org", "type", "resource", "contact"].map((n) => form.elements[n]);
      feedback.hidden = false;
      feedback.classList.remove("is-error", "is-success");
      const empty = fields.find((el) => !el.value.trim());
      if (empty) {
        feedback.classList.add("is-error");
        feedback.textContent = "기관/농가명, 파트너 유형, 보유 원물·설비, 회신 연락처를 모두 입력해 주세요.";
        empty.focus();
        return;
      }
      feedback.classList.add("is-success");
      feedback.textContent = `데모용 정적 문의 폼입니다. 최종 도메인 연결 후 백엔드·이메일 폼과 연동됩니다. (${fields[0].value.trim()} · ${fields[1].value.trim()} 접수 시뮬레이션 완료)`;
      form.reset();
      sync("");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    applySiteConfig();
    buildProducts();
    initCurtain();
    initScroll();
    initReveals();
    initPartnerForm();
  });
})();
