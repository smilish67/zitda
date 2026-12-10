(() => {
  "use strict";

  const config = window.ZITDA_CONFIG || {};
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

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
        document.querySelectorAll(`[data-network-img="${key}"]`).forEach((img) => {
          img.src = url;
        });
      });
    }
  }

  function initHeroCurtain() {
    const stage = document.querySelector("[data-curtain-stage]");
    const divider = document.querySelector("[data-curtain-divider]");
    const docCards = Array.from(document.querySelectorAll(".doc-card"));
    if (!stage || !divider) return;

    let currentPos = 52;

    let pointerDown = false;
    let dragLocked = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;

    const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

    function renderPos(pos) {
      currentPos = clamp(pos, 0, 100);
      stage.style.setProperty("--curtain-pos", currentPos + "%");
      divider.setAttribute("aria-valuenow", String(Math.round(currentPos)));
      docCards.forEach(card => {
        const distance = limit((Number(card.dataset.revealX) + 18 - currentPos) / 28);
        card.style.setProperty("--photo-scale", (1.03 - distance * .03).toFixed(4));
      });
    }

    function clientXToPercent(clientX) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width) return 52;
      return ((clientX - rect.left) / rect.width) * 100;
    }

    function isInteractiveTarget(target) {
      return Boolean(target && target.closest("a, button, input, textarea, select"));
    }

    stage.addEventListener("pointerdown", (event) => {
      if (isInteractiveTarget(event.target)) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      pointerDown = true;
      activePointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;

      if (event.pointerType === "mouse") {
        dragLocked = true;
        stage.classList.add("is-dragging");
        try {
          stage.setPointerCapture(event.pointerId);
        } catch (_) {
          // Ignore on synthetic events
        }
        renderPos(clientXToPercent(event.clientX));
      } else {
        dragLocked = false;
      }
    });

    stage.addEventListener("pointermove", (event) => {
      if (pointerDown && event.pointerId === activePointerId) {
        if (!dragLocked) {
          const dx = Math.abs(event.clientX - startX);
          const dy = Math.abs(event.clientY - startY);
          if (dx > 6 && dx > dy) {
            dragLocked = true;
            stage.classList.add("is-dragging");
            try {
              stage.setPointerCapture(event.pointerId);
            } catch (_) {
              // Ignore
            }
          } else if (dy > 8 && dy >= dx) {
            pointerDown = false;
            activePointerId = null;
            return;
          }
        }

        if (dragLocked) {
          renderPos(clientXToPercent(event.clientX));
        }
        return;
      }
      if (!pointerDown && event.pointerType === "mouse" && !isInteractiveTarget(event.target)) {
        renderPos(clamp(clientXToPercent(event.clientX), 2, 98));
      }
    });

    function releaseDrag(event) {
      if (!pointerDown || (event.pointerId !== undefined && event.pointerId !== activePointerId)) {
        return;
      }
      pointerDown = false;
      dragLocked = false;
      stage.classList.remove("is-dragging");
      if (activePointerId !== null && stage.hasPointerCapture(activePointerId)) {
        try {
          stage.releasePointerCapture(activePointerId);
        } catch (_) {
          // Ignore
        }
      }
      activePointerId = null;
    }

    stage.addEventListener("pointerup", releaseDrag);
    stage.addEventListener("pointercancel", releaseDrag);

    divider.addEventListener("keydown", (event) => {
      const step = event.shiftKey ? 12 : 5;
      let next = null;
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        next = currentPos - step;
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        next = currentPos + step;
      } else if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = 100;
      }

      if (next !== null) {
        event.preventDefault();
        renderPos(next);
      }
    });

    renderPos(52);
  }

  const limit = (value) => Math.min(1, Math.max(0, value));

  function updateCount(el, progress) {
    const value = Number(el.dataset.countup) * (reducedMotionQuery.matches ? 1 : progress);
    const formatted = value.toFixed(Number(el.dataset.decimals || 0)) + (el.dataset.suffix || "");
    if (el.textContent !== formatted) el.textContent = formatted;
  }

  function initEntranceReveals() {
    if (!("IntersectionObserver" in window)) return;
    const targets = document.querySelectorAll(
      ".stage-problem h2, .editorial-col, .service-intro h2, .service-route li, .reveal"
    );
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target;
        observer.unobserve(element);
        const count = element.querySelector("[data-countup]");
        const start = performance.now();
        function paint(now) {
          const duration = reducedMotionQuery.matches ? 220 : 640;
          const elapsed = limit((now - start) / duration);
          const progress = 1 - (1 - elapsed) ** 3;
          element.style.setProperty("--appearance", progress.toFixed(4));
          if (count) updateCount(count, progress);
          if (elapsed < 1) window.requestAnimationFrame(paint);
        }
        window.requestAnimationFrame(paint);
      }
    });
    targets.forEach(element => {
      element.style.setProperty("--appearance", "0");
      observer.observe(element);
    });
  }

  function initConceptShowcase() {
    const section = document.getElementById("concepts");
    const stack = section.querySelector("[data-products]");
    const index = section.querySelector(".product-index");
    const concepts = config.concepts || [];

    concepts.forEach((item, i) => {
      const article = document.createElement("article");
      article.className = "product-scene";
      article.dataset.scene = "";
      article.id = "product-" + item.id;
      article.innerHTML = `
        <div class="product-image"><img loading="lazy" width="1408" height="768" alt=""></div>
        <div class="product-copy">
          <p class="scene-label"></p><h3></h3><p class="scene-desc"></p>
          <p class="product-spec"></p><small></small>
        </div>`;
      const img = article.querySelector("img");
      img.src = item.image;
      img.alt = item.alt;
      article.querySelector(".scene-label").textContent = item.num + " / " + item.origin;
      article.querySelector("h3").textContent = item.title;
      article.querySelector(".scene-desc").textContent = item.desc;
      article.querySelector(".product-spec").textContent = item.meta;
      article.querySelector("small").textContent = item.oem;
      stack.append(article);
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.shortTitle || item.title;
      button.setAttribute("aria-controls", article.id);
      button.addEventListener("click", () => {
        const position = i / Math.max(1, concepts.length - 1);
        const range = section.offsetHeight - section.firstElementChild.offsetHeight;
        window.scrollBy({top: section.getBoundingClientRect().top + position * range, behavior: "instant"});
      });
      index.append(button);
    });
  }

  function initScrollChoreography() {
    const pageBar = document.querySelector("[data-scroll-progress]");
    const hero = document.getElementById("hero");
    const heroVideo = hero.querySelector("video");
    if (heroVideo) heroVideo.addEventListener("loadedmetadata", schedule);
    const heroFill = document.querySelector('[data-dwell-fill="hero"]');
    const chapters = Array.from(document.querySelectorAll("[data-chapter]"));
    const rail = document.querySelector("[data-chapter-rail]");
    const nav = document.querySelectorAll("[data-rail-target], .header-nav a");
    const team = document.getElementById("team");
    const overview = document.getElementById("problem");
    const overviewFill = overview.querySelector("[data-overview-fill]");
    const overviewStage = overview.querySelector(".hold-stage");
    const sequences = Array.from(document.querySelectorAll(".sequence"), section => ({
      section,
      stage: section.querySelector(".sequence-stage"),
      scenes: Array.from(section.querySelectorAll("[data-scene]")),
      marks: Array.from(section.querySelectorAll(".scene-meter i, .product-index button")),
      last: null
    }));

    function drawSequence(sequence, progress) {
      const { scenes, marks } = sequence;
      const position = progress * (scenes.length - 1);
      // The first and last part of each interval hold a still frame for reading.
      const fraction = limit((position % 1 - 0.27) / 0.46);
      const mix = fraction * fraction * (3 - 2 * fraction);
      const frame = Math.floor(position) + mix;
      const active = Math.round(frame);
      const key = frame.toFixed(4);
      if (sequence.last === key) return;
      sequence.last = key;

      scenes.forEach((scene, i) => {
        const offset = i - frame;
        const distance = Math.min(1, Math.abs(offset));
        scene.style.setProperty("--slide", (offset * 100).toFixed(2) + "%");
        scene.style.setProperty("--overlay", (1 - limit(offset)).toFixed(4));
        scene.inert = i !== active;
        scene.style.visibility = distance < 1 ? "visible" : "hidden";
        scene.setAttribute("aria-hidden", String(i !== active));
      });
      marks.forEach((mark, i) => {
        mark.classList.toggle("current", i === active);
        if (mark.tagName === "BUTTON") mark.setAttribute("aria-pressed", String(i === active));
      });
    }

    let scheduled = false;
    function render() {
      scheduled = false;
      const view = window.innerHeight;
      const scrollable = document.documentElement.scrollHeight - view;
      pageBar.style.transform = `scaleX(${limit(window.scrollY / Math.max(1, scrollable))})`;
      const rect = hero.getBoundingClientRect();
      if (rect.bottom >= 0) {
        const travel = window.innerWidth >= 960 ? rect.height - view : rect.height;
        const progress = limit(-rect.top / Math.max(1, travel));
        heroFill.style.transform = `scaleX(${progress})`;
        if (heroVideo && Number.isFinite(heroVideo.duration)) {
          const time = reducedMotionQuery.matches ? 0 : progress * heroVideo.duration;
          if (Math.abs(heroVideo.currentTime - time) > .01) heroVideo.currentTime = time;
        }
      }
      for (const sequence of sequences) {
        const {section, stage} = sequence;
        if (!section.classList.contains("is-pinned")) continue;
        const bounds = section.getBoundingClientRect();
        if (sequence.last !== null && (bounds.top > view || bounds.bottom < 0)) continue;
        const progress = limit(-bounds.top / Math.max(1, bounds.height - stage.offsetHeight));
        drawSequence(sequence, progress);
      }
      const overviewBounds = overview.getBoundingClientRect();
      if (overviewBounds.top <= view && overviewBounds.bottom >= 0) {
        const travel = overviewBounds.height - overviewStage.offsetHeight;
        const held = limit(-overviewBounds.top / Math.max(1, travel));
        overviewFill.style.transform = `scaleX(${held})`;
      }
      const current = chapters.filter(ch => ch.getBoundingClientRect().top <= view * 0.48).pop() || hero;
      const currentId = current.id;
      const navId = team.getBoundingClientRect().top <= view * 0.48 ? "team" : currentId;
      rail.classList.toggle("is-on-light", !["hero", "rs"].includes(currentId));
      nav.forEach(link => {
        const active = link.dataset.railTarget ? link.dataset.railTarget === currentId : link.hash === "#" + navId;
        link.classList.toggle(link.dataset.railTarget ? "is-active" : "is-current", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }

    function schedule() {
      if (!scheduled) {
        scheduled = true;
        window.requestAnimationFrame(render);
      }
    }

    function setup() {
      for (const sequence of sequences) {
        const {section, stage, scenes} = sequence;
        const pin = scenes.length > 1;
        section.classList.toggle("is-pinned", pin);
        if (section.id === "story" && window.matchMedia("(max-width: 740px)").matches) {
          // Align the photo edges even when one caption wraps onto another line.
          section.style.removeProperty("--story-copy-height");
          const copies = Array.from(section.querySelectorAll(".story-text"));
          section.style.setProperty("--story-copy-height", Math.max(...copies.map(copy => copy.offsetHeight)) + "px");
        }
        // Large type, zoom and short landscape windows can need more than one screen.
        if (pin && (stage.scrollHeight > stage.clientHeight + 2 ||
            scenes.some(scene => scene.scrollHeight > scene.clientHeight + 2))) {
          section.classList.remove("is-pinned");
        }
        sequence.last = null;
        if (!section.classList.contains("is-pinned")) {
          scenes.forEach(scene => {
            scene.inert = false;
            scene.removeAttribute("aria-hidden");
            scene.removeAttribute("style");
          });
        }
      }
      schedule();
    }
    window.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("resize", setup);
    window.addEventListener("pageshow", setup);
    reducedMotionQuery.addEventListener("change", setup);
    if (document.fonts) document.fonts.ready.then(setup);
    setup();
  }

  function initRsInteractions() {
    const wrap = document.querySelector("[data-rs-bar-wrap]");
    if (!wrap) return;

    const bar = wrap.querySelector(".rs-full-bar");
    const segs = Array.from(wrap.querySelectorAll("[data-rs-seg]"));
    const btns = Array.from(wrap.querySelectorAll("[data-rs-legend]"));

    let pinnedKey = null;

    function applyHighlight(key) {
      if (!bar) return;
      bar.classList.toggle("has-highlight", Boolean(key));
      segs.forEach((seg) => seg.classList.toggle("is-highlighted", seg.dataset.rsSeg === key));
      btns.forEach((btn) => btn.classList.toggle("is-highlighted", btn.dataset.rsLegend === key));
    }

    btns.forEach((btn) => {
      const key = btn.dataset.rsLegend;
      btn.addEventListener("mouseenter", () => applyHighlight(key));
      btn.addEventListener("mouseleave", () => applyHighlight(pinnedKey));
      btn.addEventListener("focus", () => applyHighlight(key));
      btn.addEventListener("blur", () => applyHighlight(pinnedKey));
      btn.addEventListener("click", () => {
        pinnedKey = pinnedKey === key ? null : key;
        applyHighlight(pinnedKey);
      });
    });
  }

  function initPartnerForm() {
    const chips = Array.from(document.querySelectorAll("[data-partner-chip]"));
    const typeInput = document.getElementById("partner-type");
    const form = document.getElementById("partner-form");
    const feedback = document.getElementById("form-feedback");

    if (!form || !typeInput || !feedback) return;

    function syncChips(value) {
      const normalized = value.trim();
      chips.forEach((chip) => {
        const isMatch = chip.dataset.partnerChip === normalized;
        chip.setAttribute("aria-pressed", isMatch ? "true" : "false");
      });
    }

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const value = chip.dataset.partnerChip || "";
        typeInput.value = value;
        syncChips(value);
        typeInput.focus();
      });
    });

    typeInput.addEventListener("input", () => {
      syncChips(typeInput.value);
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const org = form.elements.org.value.trim();
      const type = form.elements.type.value.trim();
      const resource = form.elements.resource.value.trim();
      const contact = form.elements.contact.value.trim();

      feedback.hidden = false;
      feedback.classList.remove("is-error", "is-success");

      if (!org || !type || !resource || !contact) {
        feedback.classList.add("is-error");
        feedback.textContent = "기관/농가명, 파트너 유형, 보유 원물·설비, 회신 연락처를 모두 입력해 주세요.";
        const firstEmpty = [
          form.elements.org,
          form.elements.type,
          form.elements.resource,
          form.elements.contact
        ].find((el) => !el.value.trim());
        if (firstEmpty) firstEmpty.focus();
        return;
      }

      feedback.classList.add("is-success");
      feedback.textContent = `데모용 정적 문의 폼입니다. 최종 도메인 연결 후 백엔드·이메일 폼과 연동됩니다. (${org} · ${type} 접수 시뮬레이션 완료)`;
      form.reset();
      syncChips("");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    applySiteConfig();
    initHeroCurtain();
    initConceptShowcase();
    initScrollChoreography();
    initEntranceReveals();
    initRsInteractions();
    initPartnerForm();
  });
})();
