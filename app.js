(() => {
  "use strict";

  const config = window.ZITDA_CONFIG || {};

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
    const handle = document.querySelector("[data-curtain-handle]");
    if (!stage || !handle) return;

    const MIN_POS = 12;
    const MAX_POS = 88;
    const LERP_FACTOR = 0.14;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let currentPos = 50;
    let targetPos = 50;
    let rafId = null;
    let isDragging = false;

    const clamp = (val) => Math.min(MAX_POS, Math.max(MIN_POS, val));
    const isDesktop = () => window.innerWidth >= 768;

    const pins = Array.from(stage.querySelectorAll(".os-pin"));

    function updatePins(pos) {
      const desktop = isDesktop();
      pins.forEach((pin) => {
        const pinX = Number(pin.dataset.pinX || 100);
        const pinY = Number(pin.dataset.pinY || 100);
        const shouldHide = desktop ? pos > pinX - 4 : pos > pinY - 5;
        pin.classList.toggle("is-hidden", shouldHide);
      });
    }

    function renderPos(pos) {
      stage.style.setProperty("--curtain-pos", `${pos.toFixed(2)}%`);
      handle.setAttribute("aria-valuenow", String(Math.round(pos)));
      updatePins(pos);
    }

    function stepAnimation() {
      if (reducedMotionQuery.matches) {
        currentPos = targetPos;
        renderPos(currentPos);
        rafId = null;
        return;
      }

      const diff = targetPos - currentPos;
      if (Math.abs(diff) < 0.08) {
        currentPos = targetPos;
        renderPos(currentPos);
        rafId = null;
        return;
      }

      currentPos += diff * LERP_FACTOR;
      renderPos(currentPos);
      rafId = window.requestAnimationFrame(stepAnimation);
    }

    function setTarget(nextPos, immediate = false) {
      targetPos = clamp(nextPos);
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

    function pointerToPercent(clientX, clientY) {
      const rect = stage.getBoundingClientRect();
      if (isDesktop()) {
        return ((clientX - rect.left) / rect.width) * 100;
      }
      return ((clientY - rect.top) / rect.height) * 100;
    }

    // Desktop hover tracking (disabled when reduced-motion is preferred)
    stage.addEventListener("mousemove", (event) => {
      if (!isDesktop() || reducedMotionQuery.matches) return;
      // Ignore hover tracking when pointer is over bottom CTA links so clicking feels steady
      if (event.target.closest(".hero-copy")) return;
      setTarget(pointerToPercent(event.clientX, event.clientY));
    });

    stage.addEventListener("mouseleave", () => {
      if (!isDesktop() || isDragging || reducedMotionQuery.matches) return;
      setTarget(50);
    });

    // Handle pointer drag (both desktop & mobile)
    handle.addEventListener("pointerdown", (event) => {
      isDragging = true;
      handle.setPointerCapture(event.pointerId);
      setTarget(pointerToPercent(event.clientX, event.clientY), true);
    });

    handle.addEventListener("pointermove", (event) => {
      if (!isDragging) return;
      setTarget(pointerToPercent(event.clientX, event.clientY), true);
    });

    const endDrag = (event) => {
      if (!isDragging) return;
      isDragging = false;
      if (handle.hasPointerCapture(event.pointerId)) {
        handle.releasePointerCapture(event.pointerId);
      }
    };

    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);

    // Keyboard slider controls
    handle.addEventListener("keydown", (event) => {
      const step = 4;
      let next = null;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        next = targetPos - step;
      } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        next = targetPos + step;
      } else if (event.key === "Home") {
        next = MIN_POS;
      } else if (event.key === "End") {
        next = MAX_POS;
      }

      if (next !== null) {
        event.preventDefault();
        setTarget(next, true);
      }
    });

    reducedMotionQuery.addEventListener("change", () => {
      if (reducedMotionQuery.matches) {
        setTarget(50, true);
      }
    });

    window.addEventListener("resize", () => {
      updatePins(currentPos);
    });

    renderPos(50);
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
    initPartnerForm();
  });
})();
