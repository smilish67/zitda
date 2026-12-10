(() => {
  "use strict";

  const config = window.ZITDA_CONFIG || {};
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let userControllingHero = false;
  let setHeroCurtainFromScroll = null;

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
      video.autoplay = true;
      video.muted = true;
      video.loop = true;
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

    const HOVER_MIN = 2;
    const HOVER_MAX = 98;
    const DRAG_MIN = 0;
    const DRAG_MAX = 100;
    const LERP_FACTOR = 0.18;

    let currentPos = 52;
    let targetPos = 52;
    let rafId = null;

    let pointerDown = false;
    let dragLocked = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;

    const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

    function updateRevealedCards(pos) {
      docCards.forEach((card) => {
        const revealAt = Number(card.dataset.revealX || 50);
        card.classList.toggle("is-revealed", pos <= revealAt + 18);
      });
    }

    function renderPos(pos) {
      stage.style.setProperty("--curtain-pos", `${pos.toFixed(2)}%`);
      divider.setAttribute("aria-valuenow", String(Math.round(pos)));
      updateRevealedCards(pos);
    }

    function updateParallax(clientX, clientY) {
      if (reducedMotionQuery.matches) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (clientX - rect.left) / rect.width - 0.5;
      const ny = (clientY - rect.top) / rect.height - 0.5;

      stage.style.setProperty("--brand-px", `${(-nx * 10).toFixed(1)}px`);
      stage.style.setProperty("--brand-py", `${(-ny * 8).toFixed(1)}px`);

      docCards.forEach((card) => {
        const depth = Number(card.dataset.parallaxDepth || 1);
        card.style.setProperty("--dx", `${(-nx * 15 * depth).toFixed(1)}px`);
        card.style.setProperty("--dy", `${(-ny * 10 * depth).toFixed(1)}px`);
      });
    }

    function stepAnimation() {
      if (reducedMotionQuery.matches) {
        currentPos = targetPos;
        renderPos(currentPos);
        rafId = null;
        return;
      }

      const diff = targetPos - currentPos;
      if (Math.abs(diff) < 0.06) {
        currentPos = targetPos;
        renderPos(currentPos);
        rafId = null;
        return;
      }

      currentPos += diff * LERP_FACTOR;
      renderPos(currentPos);
      rafId = window.requestAnimationFrame(stepAnimation);
    }

    function setTarget(nextPos, { immediate = false, min = HOVER_MIN, max = HOVER_MAX } = {}) {
      targetPos = clamp(nextPos, min, max);
      if (immediate || reducedMotionQuery.matches) {
        currentPos = targetPos;
        renderPos(currentPos);
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        return;
      }
      if (!rafId) {
        rafId = window.requestAnimationFrame(stepAnimation);
      }
    }

    setHeroCurtainFromScroll = (progress) => {
      if (userControllingHero || pointerDown || reducedMotionQuery.matches) return;
      // Gently glide curtain from 56% -> 26% during Page 1 scroll dwell to showcase network
      const pos = 56 - progress * 30;
      setTarget(pos, { immediate: false, min: 15, max: 85 });
    };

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

      userControllingHero = true;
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
        setTarget(clientXToPercent(event.clientX), {
          immediate: true,
          min: DRAG_MIN,
          max: DRAG_MAX
        });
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
          setTarget(clientXToPercent(event.clientX), {
            immediate: true,
            min: DRAG_MIN,
            max: DRAG_MAX
          });
          updateParallax(event.clientX, event.clientY);
        }
        return;
      }

      if (event.pointerType === "mouse") {
        if (isInteractiveTarget(event.target)) return;
        userControllingHero = true;
        setTarget(clientXToPercent(event.clientX), {
          immediate: false,
          min: HOVER_MIN,
          max: HOVER_MAX
        });
        updateParallax(event.clientX, event.clientY);
      }
    });

    stage.addEventListener("pointerleave", () => {
      if (!pointerDown) {
        userControllingHero = false;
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
        next = targetPos - step;
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        next = targetPos + step;
      } else if (event.key === "Home") {
        next = DRAG_MIN;
      } else if (event.key === "End") {
        next = DRAG_MAX;
      }

      if (next !== null) {
        event.preventDefault();
        userControllingHero = true;
        setTarget(next, { immediate: true, min: DRAG_MIN, max: DRAG_MAX });
      }
    });

    renderPos(52);
  }

  function animateCountUp(el) {
    if (el.dataset.counted === "true") return;
    el.dataset.counted = "true";

    const target = Number(el.dataset.countup);
    const suffix = el.dataset.suffix || "";
    const decimals = Number(el.dataset.decimals || 0);
    if (Number.isNaN(target)) return;

    if (reducedMotionQuery.matches) {
      el.textContent = `${target.toFixed(decimals)}${suffix}`;
      return;
    }

    const duration = 900;
    const start = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
      if (t < 1) {
        window.requestAnimationFrame(frame);
      } else {
        el.textContent = `${target.toFixed(decimals)}${suffix}`;
      }
    }

    window.requestAnimationFrame(frame);
  }

  function initScrollChoreography() {
    const progressBar = document.querySelector("[data-scroll-progress]");
    const heroRunway = document.querySelector('[data-dwell-runway="hero"]');
    const problemRunway = document.querySelector('[data-dwell-runway="problem"]');
    const storyRunway = document.querySelector('[data-dwell-runway="story"]');

    const heroFill = document.querySelector('[data-dwell-fill="hero"]');
    const problemFill = document.querySelector('[data-dwell-fill="problem"]');
    const storyFill = document.querySelector('[data-dwell-fill="story"]');

    const problemCols = Array.from(document.querySelectorAll("[data-problem-col]"));
    const storyTabs = Array.from(document.querySelectorAll("[data-story-tab]"));
    const storyPanels = Array.from(document.querySelectorAll("[data-story-panel]"));
    const storyPhotos = Array.from(document.querySelectorAll("[data-story-photo]"));
    const storyCounter = document.querySelector("[data-story-counter]");

    const rail = document.querySelector("[data-chapter-rail]");
    const railDots = Array.from(document.querySelectorAll("[data-rail-target]"));
    const navLinks = Array.from(document.querySelectorAll(".header-nav a"));
    const chapters = Array.from(document.querySelectorAll("[data-chapter]"));

    let activeStoryIdx = 0;
    let manualStoryLockUntil = 0;

    function setStoryStep(idx) {
      if (idx === activeStoryIdx && storyPanels[idx] && !storyPanels[idx].hidden) return;
      activeStoryIdx = idx;

      storyTabs.forEach((tab, i) => {
        const active = i === idx;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });

      storyPanels.forEach((panel, i) => {
        const active = i === idx;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
      });

      storyPhotos.forEach((photo, i) => {
        photo.classList.toggle("is-active", i === idx);
      });

      if (storyCounter) {
        storyCounter.textContent = `0${idx + 1} / 0${storyPanels.length}`;
      }
    }

    storyTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const idx = Number(tab.dataset.storyTab || 0);
        manualStoryLockUntil = performance.now() + 900;
        setStoryStep(idx);

        // Also sync scroll position inside story runway on desktop so scrolling continues from clicked step
        if (storyRunway && window.innerWidth >= 960 && !reducedMotionQuery.matches) {
          const rect = storyRunway.getBoundingClientRect();
          const runwayTop = window.scrollY + rect.top;
          const scrollable = Math.max(1, storyRunway.offsetHeight - window.innerHeight);
          const targetY = runwayTop + (idx / Math.max(1, storyPanels.length - 1)) * scrollable * 0.92;
          window.scrollTo({ top: targetY, behavior: "smooth" });
        }
      });
    });

    function runwayProgress(el) {
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable <= 1) return rect.top <= 0 ? 1 : 0;
      return Math.min(1, Math.max(0, -rect.top / scrollable));
    }

    const darkChapters = new Set(["hero", "rs"]);
    let ticking = false;

    function updateFrame() {
      ticking = false;

      // 1. Global top reading progress
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar && docHeight > 0) {
        const p = Math.min(1, Math.max(0, window.scrollY / docHeight));
        progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      // 2. Page 1 (Hero) dwell progress
      const heroP = runwayProgress(heroRunway);
      if (heroFill) heroFill.style.transform = `scaleX(${heroP.toFixed(3)})`;
      if (setHeroCurtainFromScroll && window.innerWidth >= 960) {
        setHeroCurtainFromScroll(heroP);
      }

      // 3. Page 2 (Field Reality) dwell progress -> progressively illuminates 3 columns
      const probP = runwayProgress(problemRunway);
      if (problemFill) problemFill.style.transform = `scaleX(${probP.toFixed(3)})`;
      if (window.innerWidth >= 860 && !reducedMotionQuery.matches) {
        problemCols.forEach((col, i) => {
          const threshold = i === 0 ? -0.1 : i === 1 ? 0.28 : 0.62;
          const lit = probP >= threshold;
          col.classList.toggle("is-lit", lit);
          if (lit) col.querySelectorAll("[data-countup]").forEach(animateCountUp);
        });
      } else {
        problemCols.forEach((col) => {
          col.classList.add("is-lit");
          col.querySelectorAll("[data-countup]").forEach(animateCountUp);
        });
      }

      // 4. Page 3 (Story) single-frame sticky progression (STEP 01 -> 04)
      const storyP = runwayProgress(storyRunway);
      if (storyFill) storyFill.style.transform = `scaleX(${storyP.toFixed(3)})`;
      if (
        storyRunway &&
        window.innerWidth >= 960 &&
        !reducedMotionQuery.matches &&
        performance.now() > manualStoryLockUntil
      ) {
        const rect = storyRunway.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.4 && rect.bottom >= window.innerHeight * 0.4) {
          const stepIdx = Math.min(3, Math.floor(storyP * 3.999));
          setStoryStep(stepIdx);
        }
      }

      // 5. Active chapter indicator (right rail & top nav)
      let currentId = "hero";
      const mid = window.innerHeight * 0.45;
      for (const ch of chapters) {
        const r = ch.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid * 0.4) {
          currentId = ch.dataset.chapter || currentId;
        }
      }

      if (rail) {
        rail.classList.toggle("is-on-light", !darkChapters.has(currentId));
      }
      railDots.forEach((dot) => {
        dot.classList.toggle("is-active", dot.dataset.railTarget === currentId);
      });
      navLinks.forEach((link) => {
        link.classList.toggle("is-current", link.getAttribute("href") === `#${currentId}`);
      });
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateFrame);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateFrame);
      }
    });

    setStoryStep(0);
    updateFrame();
  }

  function initReveals() {
    const revealEls = Array.from(document.querySelectorAll(".reveal"));
    const countupEls = Array.from(document.querySelectorAll("[data-countup]"));

    if (reducedMotionQuery.matches || typeof IntersectionObserver === "undefined") {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      countupEls.forEach(animateCountUp);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          entry.target.querySelectorAll("[data-countup]").forEach(animateCountUp);
          if (entry.target.hasAttribute("data-countup")) {
            animateCountUp(entry.target);
          }
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14 }
    );

    revealEls.forEach((el) => observer.observe(el));
    countupEls.forEach((el) => observer.observe(el));
  }

  function initConceptShowcase() {
    const section = document.querySelector("[data-concept-showcase]");
    const concepts = Array.isArray(config.concepts) ? config.concepts : [];
    if (!section || !concepts.length) return;

    const imgEl = section.querySelector("[data-spotlight-img]");
    const chipEl = section.querySelector("[data-spotlight-chip]");
    const titleEl = section.querySelector("[data-spotlight-title]");
    const descEl = section.querySelector("[data-spotlight-desc]");
    const metaEl = section.querySelector("[data-spotlight-meta]");
    const oemEl = section.querySelector("[data-spotlight-oem]");
    const buttons = Array.from(section.querySelectorAll("[data-concept-btn]"));

    let activeIdx = 0;

    function selectConcept(idx) {
      const item = concepts[idx];
      if (!item) return;
      activeIdx = idx;

      buttons.forEach((btn, i) => {
        const active = i === idx;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (imgEl) {
        if (reducedMotionQuery.matches) {
          imgEl.src = item.image;
          imgEl.alt = item.alt;
        } else {
          imgEl.classList.add("is-switching");
          window.setTimeout(() => {
            imgEl.src = item.image;
            imgEl.alt = item.alt;
            imgEl.classList.remove("is-switching");
          }, 140);
        }
      }

      if (chipEl) {
        chipEl.className = `material-chip ${item.chipClass || "chip-clay"}`;
        chipEl.textContent = `${item.num} · ${item.origin}`;
      }
      if (titleEl) titleEl.textContent = item.title;
      if (descEl) descEl.textContent = item.desc;
      if (metaEl) metaEl.textContent = item.meta;
      if (oemEl) oemEl.textContent = `${item.oem} · 컨셉 시뮬레이션`;
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.conceptBtn || 0);
        if (idx !== activeIdx) selectConcept(idx);
      });
    });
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
    initScrollChoreography();
    initReveals();
    initConceptShowcase();
    initRsInteractions();
    initPartnerForm();
  });
})();
