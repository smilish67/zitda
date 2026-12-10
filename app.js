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
      video.poster = window.innerWidth < 768
        ? (config.heroBrandMobile || "./assets/hero-brand-mobile.png")
        : (config.heroBrandDesktop || "./assets/hero-brand-desktop.png");
      video.src = config.heroVideoUrl;
      video.setAttribute("aria-label", "짓다 로컬 브랜드 스튜디오 영상");
      brandMedia.replaceChildren(video);
    } else if (brandMedia) {
      const picture = brandMedia.querySelector("picture");
      if (picture) {
        const source = picture.querySelector("source");
        const img = picture.querySelector("img");
        if (source && config.heroBrandMobile) source.srcset = config.heroBrandMobile;
        if (img && config.heroBrandDesktop) img.src = config.heroBrandDesktop;
      }
    }

    const osImg = document.querySelector('[data-config-src="heroOs"]');
    if (osImg) {
      const osPicture = osImg.closest("picture");
      const osSource = osPicture ? osPicture.querySelector("source") : null;
      if (osSource && config.heroOsMobile) osSource.srcset = config.heroOsMobile;
      if (config.heroOsDesktop) osImg.src = config.heroOsDesktop;
    }

    if (Array.isArray(config.layers)) {
      config.layers.forEach((layer) => {
        const img = document.querySelector(`[data-config-layer="${layer.id}"]`);
        if (img) {
          if (layer.image) img.src = layer.image;
          if (layer.alt) img.alt = layer.alt;
        }
      });
    }

    if (Array.isArray(config.concepts)) {
      config.concepts.forEach((concept) => {
        const img = document.querySelector(`[data-config-concept="${concept.id}"]`);
        if (img) {
          if (concept.image) img.src = concept.image;
          if (concept.alt) img.alt = concept.alt;
        }
      });
    }
  }

  function initHeroCurtain() {
    const stage = document.querySelector("[data-curtain-stage]");
    const divider = document.querySelector("[data-curtain-divider]");
    const cue = document.querySelector("[data-curtain-cue]");
    if (!stage || !divider) return;

    const HOVER_MIN = 2;
    const HOVER_MAX = 98;
    const DRAG_MIN = 0;
    const DRAG_MAX = 100;
    const LERP_FACTOR = 0.18;

    let currentPos = 48;
    let targetPos = 48;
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

    function renderPos(pos) {
      stage.style.setProperty("--curtain-pos", `${pos.toFixed(2)}%`);
      divider.setAttribute("aria-valuenow", String(Math.round(pos)));
    }

    function updateParallax(clientX, clientY) {
      if (reducedMotionQuery.matches || stage.classList.contains("is-motion-paused")) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (clientX - rect.left) / rect.width - 0.5;
      const ny = (clientY - rect.top) / rect.height - 0.5;
      stage.style.setProperty("--os-px", `${(-nx * 14).toFixed(1)}px`);
      stage.style.setProperty("--os-py", `${(-ny * 10).toFixed(1)}px`);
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
      if (Math.abs(targetPos - 48) > 6) {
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
      if (!rect.width) return 48;
      return ((clientX - rect.left) / rect.width) * 100;
    }

    function isInteractiveTarget(target) {
      return Boolean(target && target.closest("a, button, input, textarea, select"));
    }

    // Mouse follow & active drag anywhere across the hero stage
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
          // Ignore capture errors on synthetic events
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
      // Touch / pen drag handling (only lock when swipe is predominantly horizontal)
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
            // Vertical scroll gesture: release drag tracking so page scrolls naturally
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

      // Desktop cursor hover follow without needing to hold a button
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

    // Keyboard slider support on hairline divider (R-32)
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

    // Subtle initial reveal sweep on first load to telegraph live split without a clunky button
    renderPos(48);
    if (!reducedMotionQuery.matches) {
      window.setTimeout(() => {
        if (!cueDismissed && !pointerDown) {
          currentPos = 55;
          renderPos(55);
          targetPos = 46;
          if (!rafId) {
            rafId = window.requestAnimationFrame(stepAnimation);
          }
        }
      }, 280);
    }
  }

  function initLivingOsSimulation() {
    const stage = document.querySelector("[data-curtain-stage]");
    const toggleBtn = document.querySelector("[data-motion-toggle]");
    const toggleText = document.querySelector("[data-motion-toggle-text]");
    const badgeEl = document.querySelector("[data-agent-badge]");
    const titleEl = document.querySelector("[data-agent-title]");
    const descEl = document.querySelector("[data-agent-desc]");
    const svgs = Array.from(document.querySelectorAll(".os-network-svg"));
    const nodeGroups = Array.from(document.querySelectorAll("[data-node-stage]"));
    const flowLinks = Array.from(document.querySelectorAll("[data-stage-link]"));

    if (!stage) return;

    const stages = [
      {
        stageId: 0,
        badge: "AGENT 01",
        title: "니치 발굴 · 합성 고객",
        desc: "검색·커뮤니티 결핍 키워드 수집 및 가상 고객 1,000명 시뮬레이션"
      },
      {
        stageId: 1,
        badge: "STEP 02 · OEM",
        title: "공장 거점 · 원물 매칭",
        desc: "구좌 비규격 당근·성산 월동무와 6차산업 HACCP 유휴 설비 연결"
      },
      {
        stageId: 2,
        badge: "AGENT 02",
        title: "브랜드 · 스튜디오 빌더",
        desc: "7일·50만 원 이하 목표 · 라벨·상세페이지·숏폼 20종 자동 설계"
      },
      {
        stageId: 3,
        badge: "AGENT 03",
        title: "자율 그로스 · 30만 원 테스트",
        desc: "2주 소액 A/B 테스트 (CTR 1.5%·장바구니 3%) · 하위 70% 자동 중단"
      },
      {
        stageId: 4,
        badge: "AGENT 04 · 환류",
        title: "데이터 플라이휠 · 정산 42%",
        desc: "리뷰→다음 배치 스펙 반영 · 선불 0원 매출 쉐어 42% 파트너 환원"
      }
    ];

    let activeIndex = 0;
    let timerId = null;
    let isPaused = reducedMotionQuery.matches;

    function applyStage(idx) {
      const current = stages[idx];
      if (badgeEl) badgeEl.textContent = current.badge;
      if (titleEl) titleEl.textContent = current.title;
      if (descEl) descEl.textContent = current.desc;

      nodeGroups.forEach((node) => {
        const match = Number(node.dataset.nodeStage) === current.stageId;
        node.classList.toggle("is-stage-active", match);
      });

      flowLinks.forEach((line) => {
        const match = Number(line.dataset.stageLink) === current.stageId;
        line.classList.toggle("is-stage-active", match);
      });
    }

    function syncMotionState(paused) {
      isPaused = paused;
      stage.classList.toggle("is-motion-paused", isPaused);

      svgs.forEach((svg) => {
        if (typeof svg.pauseAnimations === "function") {
          if (isPaused) {
            svg.pauseAnimations();
          } else {
            svg.unpauseAnimations();
          }
        }
      });

      if (toggleBtn) {
        toggleBtn.setAttribute("aria-pressed", isPaused ? "true" : "false");
        toggleBtn.setAttribute(
          "aria-label",
          isPaused ? "뒷단 시스템 애니메이션 재생" : "뒷단 시스템 애니메이션 일시정지"
        );
        const icon = toggleBtn.querySelector(".motion-toggle-icon");
        if (icon) icon.textContent = isPaused ? "▶" : "❚❚";
      }

      if (toggleText) {
        toggleText.textContent = isPaused ? "모션 재생" : "모션 일시정지";
      }

      if (timerId) {
        window.clearInterval(timerId);
        timerId = null;
      }

      if (!isPaused) {
        timerId = window.setInterval(() => {
          activeIndex = (activeIndex + 1) % stages.length;
          applyStage(activeIndex);
        }, 2800);
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        syncMotionState(!isPaused);
      });
    }

    reducedMotionQuery.addEventListener("change", () => {
      syncMotionState(reducedMotionQuery.matches);
    });

    applyStage(0);
    syncMotionState(isPaused);
  }

  function initLowerSectionInteractions() {
    // 1. Calm scroll reveal
    const revealEls = Array.from(document.querySelectorAll(".reveal"));
    if (reducedMotionQuery.matches || typeof IntersectionObserver === "undefined") {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
      );
      revealEls.forEach((el) => observer.observe(el));
    }

    // 2. Interactive 4-Agent rail
    const stepItems = Array.from(document.querySelectorAll("[data-step-item]"));
    stepItems.forEach((item) => {
      const btn = item.querySelector(".step-trigger");
      if (!btn) return;
      btn.addEventListener("click", () => {
        stepItems.forEach((other) => {
          const isTarget = other === item;
          other.classList.toggle("is-active", isTarget);
          const otherBtn = other.querySelector(".step-trigger");
          if (otherBtn) otherBtn.setAttribute("aria-expanded", isTarget ? "true" : "false");
        });
      });
    });

    // 3. Interactive RS Bar & Legend sync
    const rsCard = document.querySelector("[data-rs-card]");
    if (rsCard) {
      const bar = rsCard.querySelector(".rs-bar");
      const segs = Array.from(rsCard.querySelectorAll("[data-rs-seg]"));
      const legends = Array.from(rsCard.querySelectorAll("[data-rs-legend]"));

      function highlightKey(key) {
        if (!bar) return;
        bar.classList.toggle("has-highlight", Boolean(key));
        segs.forEach((seg) => seg.classList.toggle("is-highlighted", seg.dataset.rsSeg === key));
        legends.forEach((li) => li.classList.toggle("is-highlighted", li.dataset.rsLegend === key));
      }

      legends.forEach((li) => {
        const key = li.dataset.rsLegend;
        li.addEventListener("mouseenter", () => highlightKey(key));
        li.addEventListener("mouseleave", () => highlightKey(null));
      });
    }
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
    initLivingOsSimulation();
    initLowerSectionInteractions();
    initPartnerForm();
  });
})();
