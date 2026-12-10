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

  function initScrollProgressAndHeroParallax() {
    const bar = document.querySelector("[data-scroll-progress]");
    const stage = document.querySelector("[data-curtain-stage]");
    let ticking = false;

    function updateOnScroll() {
      ticking = false;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (bar && docHeight > 0) {
        const progress = Math.min(1, Math.max(0, window.scrollY / docHeight));
        bar.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      if (stage && !reducedMotionQuery.matches) {
        const y = window.scrollY;
        const h = stage.offsetHeight || window.innerHeight;
        if (y <= h * 1.2) {
          stage.style.setProperty("--hero-scroll-y", `${(y * 0.14).toFixed(1)}px`);
        }
      }
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateOnScroll);
        }
      },
      { passive: true }
    );
    updateOnScroll();
  }

  function initHeroCurtain() {
    const stage = document.querySelector("[data-curtain-stage]");
    const divider = document.querySelector("[data-curtain-divider]");
    const cue = document.querySelector("[data-curtain-cue]");
    const docCards = Array.from(document.querySelectorAll(".doc-card"));
    if (!stage || !divider) return;

    const HOVER_MIN = 2;
    const HOVER_MAX = 98;
    const DRAG_MIN = 0;
    const DRAG_MAX = 100;
    const LERP_FACTOR = 0.18;

    let currentPos = 50;
    let targetPos = 50;
    let rafId = null;

    let pointerDown = false;
    let dragLocked = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let cueDismissed = false;

    const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

    function dismissCue() {
      if (cueDismissed || !cue) return;
      cueDismissed = true;
      cue.classList.add("is-dismissed");
    }

    function updateRevealedCards(pos) {
      docCards.forEach((card) => {
        const revealAt = Number(card.dataset.revealX || 50);
        card.classList.toggle("is-revealed", pos <= revealAt + 16);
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
        card.style.setProperty("--dx", `${(-nx * 16 * depth).toFixed(1)}px`);
        card.style.setProperty("--dy", `${(-ny * 12 * depth).toFixed(1)}px`);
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
      if (Math.abs(targetPos - 50) > 6) {
        dismissCue();
      }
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

    function clientXToPercent(clientX) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width) return 50;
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
        setTarget(clientXToPercent(event.clientX), {
          immediate: false,
          min: HOVER_MIN,
          max: HOVER_MAX
        });
        updateParallax(event.clientX, event.clientY);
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
        setTarget(next, { immediate: true, min: DRAG_MIN, max: DRAG_MAX });
      }
    });

    renderPos(50);
    if (!reducedMotionQuery.matches) {
      window.setTimeout(() => {
        if (!cueDismissed && !pointerDown) {
          currentPos = 56;
          renderPos(56);
          targetPos = 49;
          if (!rafId) {
            rafId = window.requestAnimationFrame(stepAnimation);
          }
        }
      }, 280);
    }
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

    const duration = 950;
    const start = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = target * eased;
      el.textContent = `${val.toFixed(decimals)}${suffix}`;
      if (t < 1) {
        window.requestAnimationFrame(frame);
      } else {
        el.textContent = `${target.toFixed(decimals)}${suffix}`;
      }
    }

    window.requestAnimationFrame(frame);
  }

  function initRevealsAndCountups() {
    const revealEls = Array.from(document.querySelectorAll(".reveal"));
    const editorialCols = document.querySelector(".editorial-columns");
    const countupEls = Array.from(document.querySelectorAll("[data-countup]"));

    if (reducedMotionQuery.matches || typeof IntersectionObserver === "undefined") {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      if (editorialCols) editorialCols.classList.add("is-drawn");
      countupEls.forEach(animateCountUp);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          if (entry.target === editorialCols) {
            entry.target.classList.add("is-drawn");
          }
          entry.target.querySelectorAll("[data-countup]").forEach(animateCountUp);
          if (entry.target.hasAttribute("data-countup")) {
            animateCountUp(entry.target);
          }
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
    if (editorialCols) observer.observe(editorialCols);
    countupEls.forEach((el) => observer.observe(el));
  }

  function initStickyStory() {
    const section = document.querySelector("[data-sticky-story]");
    if (!section) return;

    const steps = Array.from(section.querySelectorAll("[data-story-step]"));
    const photos = Array.from(section.querySelectorAll("[data-story-photo]"));
    const dots = Array.from(section.querySelectorAll("[data-story-dot]"));
    const tagEl = section.querySelector("[data-story-tag]");
    const textEl = section.querySelector("[data-story-text]");

    const scenes = [
      {
        tag: "STEP 01 · 기존 브랜드 재도약",
        text: "지원 종료 후 성장이 멈춘 농촌 브랜드에 AI 운영 엔진을 얹어 다시 판매를 일으킵니다."
      },
      {
        tag: "STEP 02 · 공장 거점 농가 연결",
        text: "공장 신설 0원으로 6차산업 HACCP 유휴 설비와 주변 농가 비규격 원물을 위탁·OEM 연결합니다."
      },
      {
        tag: "STEP 03 · 4대 AI 에이전트 & 30만 원 검증",
        text: "7일·50만 원 이하로 설계하고 2주·30만 원 소량 테스트로 검증된 브랜드만 키웁니다."
      },
      {
        tag: "STEP 04 · 축제 팬덤 & 데이터 플라이휠",
        text: "3일 축제를 365일 구독으로 잇고, 축적된 판매·리뷰 데이터가 다음 브랜드의 초기값이 됩니다."
      }
    ];

    let currentIdx = 0;

    function setActiveStep(idx) {
      if (idx === currentIdx && steps[idx]?.classList.contains("is-active")) return;
      currentIdx = idx;

      steps.forEach((step, i) => {
        const active = i === idx;
        step.classList.toggle("is-active", active);
        const btn = step.querySelector(".story-step-btn");
        if (btn) btn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      photos.forEach((photo, i) => {
        photo.classList.toggle("is-active", i === idx);
      });

      dots.forEach((dot, i) => {
        dot.classList.toggle("is-active", i === idx);
      });

      const meta = scenes[idx];
      if (meta && tagEl && textEl) {
        tagEl.textContent = meta.tag;
        textEl.textContent = meta.text;
      }
    }

    steps.forEach((step, idx) => {
      const btn = step.querySelector(".story-step-btn");
      if (btn) {
        btn.addEventListener("click", () => setActiveStep(idx));
      }
    });

    if (typeof IntersectionObserver !== "undefined") {
      const stepObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const idx = Number(entry.target.dataset.storyStep || 0);
              setActiveStep(idx);
            }
          });
        },
        { rootMargin: "-34% 0px -42% 0px", threshold: 0.1 }
      );
      steps.forEach((step) => stepObserver.observe(step));
    }

    setActiveStep(0);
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
    initScrollProgressAndHeroParallax();
    initHeroCurtain();
    initRevealsAndCountups();
    initStickyStory();
    initConceptShowcase();
    initRsInteractions();
    initPartnerForm();
  });
})();
