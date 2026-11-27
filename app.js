/**
 * Interactive Romantic Surprise Flow for Suttumaniiii 💋❤️
 */
(() => {
  const LOVE_MESSAGE =
    "My Dear Suttumaniiii 💋❤️\n\n" +
    "You are very special to me. I want to give you all the love, care and priority you deserve.\n\n" +
    "Please don't ever deceive me, and I promise I won't deceive you.\n\n" +
    "I want you to always be happy. Let's always understand, trust and support each other.\n\n" +
    "Let's meet on the 30th! I'll bring you a little surprise gift and buy you chocolates. 🍫❤️\n\n" +
    "Never forget how special you are to me. You will always have a special place in my heart.\n\n" +
    "With lots of love, just for you! 💋❤️";

  const prefersReducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  // DOM References
  const canvas = document.getElementById("fx-canvas");
  const impactFlash = document.getElementById("impact-flash");
  const srAnnouncer = document.getElementById("sr-announcer");

  const btnToggleSound = document.getElementById("toggle-sound");
  const btnToggleMotion = document.getElementById("toggle-motion");

  const stageWelcome = document.getElementById("stage-welcome");
  const stageArrow = document.getElementById("stage-arrow");
  const stageLove = document.getElementById("stage-love");
  const stageFinale = document.getElementById("stage-finale");

  const btnOpenSurprise = document.getElementById("btn-open-surprise");
  const btnShootArrow = document.getElementById("btn-shoot-arrow");
  const btnToFinale = document.getElementById("btn-to-finale");
  const btnOneMore = document.getElementById("btn-one-more");
  const btnReplay = document.getElementById("btn-replay");

  const arrowArena = document.getElementById("arrow-arena");
  const targetHeartWrap = document.getElementById("target-heart-wrap");
  const heartCenterAnchor = document.getElementById("heart-center-anchor");
  const shockwave1 = document.getElementById("impact-shockwave");
  const shockwave2 = document.getElementById("impact-shockwave-2");
  const cupidArrow = document.getElementById("cupid-arrow");

  const loveLine1 = document.getElementById("love-line-1");
  const loveLine2 = document.getElementById("love-line-2");
  const loveFloatingHearts = document.getElementById("love-floating-hearts");

  const messageCard = document.getElementById("message-card");
  const messageScrollBody = document.getElementById("message-scroll-body");
  const typedMessageEl = document.getElementById("typed-message");
  const typingCursorEl = document.getElementById("typing-cursor");
  const messageActionsEl = document.getElementById("message-actions");

  const finaleHeart = document.getElementById("finale-heart");
  const finalLoveNote = document.getElementById("final-love-note");

  const particles = new window.ParticleEngine(canvas);
  const audio = window.RomanticAudio;

  let activeTimers = [];
  let typingCancelled = false;
  let arrowShot = false;
  let motionPaused = false;
  let activeArrowAnim = null;
  let supportsDisplayTransition;

  /**
   * Reliable discrete display transition probe (handles Firefox where
   * transition-behavior: allow-discrete parses but doesn't animate display).
   */
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      supportsDisplayTransition = false;
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  async function hideElement(el) {
    if (el.hidden) return;
    if (canTransitionDisplay()) {
      el.hidden = true;
    } else {
      el.setAttribute("data-closing", "");
    }
    const animations = el.getAnimations();
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 900))
      ]);
    }
    if (el.hasAttribute("data-closing")) {
      el.removeAttribute("data-closing");
      el.hidden = true;
    }
  }

  function showElement(el) {
    el.removeAttribute("data-closing");
    el.hidden = false;
  }

  function addTimer(fn, delay) {
    const id = setTimeout(fn, delay);
    activeTimers.push(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of activeTimers) {
      clearTimeout(id);
    }
    activeTimers = [];
  }

  function announce(text) {
    if (!srAnnouncer) return;
    srAnnouncer.textContent = "";
    requestAnimationFrame(() => {
      srAnnouncer.textContent = text;
    });
  }

  function splitGraphemes(str) {
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
      return Array.from(segmenter.segment(str), (s) => s.segment);
    }
    return Array.from(str);
  }

  async function transitionStage(fromStage, toStage, focusSelector) {
    if (fromStage && !fromStage.hidden) {
      await hideElement(fromStage);
    }
    showElement(toStage);

    // Ensure focus moves cleanly for keyboard & screen-reader users
    if (focusSelector) {
      const target = toStage.querySelector(focusSelector);
      if (target) {
        requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
    }
  }

  /**
   * Computes live geometry between the arrow and the exact center of the 3D heart.
   */
  function computeArrowTrajectory() {
    // Temporarily clear inline transform to measure exact rest box
    const prevTransform = cupidArrow.style.transform;
    cupidArrow.style.transform = "none";

    const arenaRect = arrowArena.getBoundingClientRect();
    const scaleFactor = arrowArena.offsetWidth > 0 ? arenaRect.width / arrowArena.offsetWidth : 1;

    const arrowRect = cupidArrow.getBoundingClientRect();
    const anchorRect = heartCenterAnchor.getBoundingClientRect();

    cupidArrow.style.transform = prevTransform;

    const arrowCenterX = arrowRect.left + arrowRect.width / 2;
    const arrowCenterY = arrowRect.top + arrowRect.height / 2;

    const heartCenterX = anchorRect.left + anchorRect.width / 2;
    const heartCenterY = anchorRect.top + anchorRect.height / 2;

    const dx = (heartCenterX - arrowCenterX) / scaleFactor;
    const dy = (heartCenterY - arrowCenterY) / scaleFactor;
    const angleRad = Math.atan2(dy, dx);
    const angleDeg = (angleRad * 180) / Math.PI;

    // Arrowhead tip sits at x=212 in viewBox 0..220 (~0.4636 of width past center).
    // Stop slightly past heart center so the arrowhead visibly embeds into the heart!
    const arrowLocalWidth = arrowRect.width / scaleFactor;
    const tipFromCenter = arrowLocalWidth * (212 / 220 - 0.5);
    const embedOffset = Math.min(20, arrowLocalWidth * 0.09);
    const stopDistanceFromCenter = tipFromCenter - embedOffset;

    const targetDx = dx - Math.cos(angleRad) * stopDistanceFromCenter;
    const targetDy = dy - Math.sin(angleRad) * stopDistanceFromCenter;

    return {
      angleRad,
      angleDeg,
      targetDx,
      targetDy,
      heartCenterX,
      heartCenterY,
      arrowCenterX,
      arrowCenterY
    };
  }

  function aimArrow() {
    if (arrowShot || stageArrow.hidden) return;
    const { angleDeg } = computeArrowTrajectory();
    cupidArrow.style.transform = `rotate(${angleDeg}deg)`;
    cupidArrow.classList.add("is-ready");
  }

  async function shootArrow() {
    if (arrowShot) return;
    arrowShot = true;
    btnShootArrow.disabled = true;

    cupidArrow.classList.remove("is-ready");
    if (activeArrowAnim) {
      activeArrowAnim.cancel();
      activeArrowAnim = null;
    }

    const {
      angleDeg,
      targetDx,
      targetDy,
      heartCenterX,
      heartCenterY
    } = computeArrowTrajectory();

    audio.playWhoosh();

    const isReduced = prefersReducedMotionQuery.matches || motionPaused;
    const flightDuration = isReduced ? 10 : 680;

    let trailRaf = null;
    if (!isReduced) {
      const emitAlongFlight = () => {
        const rect = cupidArrow.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        particles.emitTrailSpark(cx, cy);
        if (activeArrowAnim && activeArrowAnim.playState === "running") {
          trailRaf = requestAnimationFrame(emitAlongFlight);
        }
      };

      activeArrowAnim = cupidArrow.animate(
        [
          { transform: `translate3d(0px, 0px, 0px) rotate(${angleDeg}deg) scale(1)` },
          { transform: `translate3d(${targetDx * 0.25}px, ${targetDy * 0.25}px, 0px) rotate(${angleDeg}deg) scale(1.04)`, offset: 0.28 },
          { transform: `translate3d(${targetDx}px, ${targetDy}px, 0px) rotate(${angleDeg}deg) scale(0.96)` }
        ],
        {
          duration: flightDuration,
          easing: "cubic-bezier(0.22, 0.88, 0.32, 1)",
          fill: "forwards"
        }
      );

      trailRaf = requestAnimationFrame(emitAlongFlight);
      try {
        await activeArrowAnim.finished;
      } catch (_) {
        // Ignore if cancelled during replay
      }
      if (trailRaf) cancelAnimationFrame(trailRaf);
    } else {
      cupidArrow.style.transform = `translate3d(${targetDx}px, ${targetDy}px, 0px) rotate(${angleDeg}deg)`;
    }

    if (!arrowShot) return;

    // Lock final embedded position
    cupidArrow.style.transform = `translate3d(${targetDx}px, ${targetDy}px, 0px) rotate(${angleDeg}deg)`;
    cupidArrow.classList.add("is-embedded");

    // STAGE 3: EXACT MOMENT OF IMPACT — POPPERS BLAST!
    triggerImpactExplosion(heartCenterX, heartCenterY);
  }

  function triggerImpactExplosion(originX, originY) {
    // 1. Expand & pulse the 3D heart + concentric shockwaves
    targetHeartWrap.classList.remove("is-hit");
    shockwave1.classList.remove("is-active");
    shockwave2.classList.remove("is-active");
    impactFlash.classList.remove("is-flashing");

    // Force style recalc for reliable replay
    void targetHeartWrap.offsetWidth;

    targetHeartWrap.classList.add("is-hit");
    shockwave1.classList.add("is-active");
    shockwave2.classList.add("is-active");

    // 2. Smooth radial flash bloom (WCAG safe: single smooth bloom)
    if (!prefersReducedMotionQuery.matches && !motionPaused) {
      impactFlash.classList.add("is-flashing");
    }

    // 3. Confetti poppers + floating hearts + glowing stars + sound
    particles.triggerPopperBlast(originX, originY);
    audio.playImpactBlast();
    announce("Arrow hit the heart! Confetti celebration for Suttumaniiii.");

    // 4. After explosion peak, reveal Stylish Love Text
    addTimer(() => {
      revealLoveStage();
    }, 1250);
  }

  function populateFloatingHearts() {
    loveFloatingHearts.innerHTML = "";
    const symbols = ["❤️", "💗", "💋", "💖", "✨", "💕"];
    const count = window.innerWidth < 600 ? 12 : 18;
    for (let i = 0; i < count; i++) {
      const span = document.createElement("span");
      span.className = "dom-float-heart";
      span.textContent = symbols[i % symbols.length];
      span.style.left = `${4 + (i * (92 / count)) + (Math.random() * 4 - 2)}%`;
      span.style.setProperty("--size", `${0.95 + Math.random() * 0.9}rem`);
      span.style.setProperty("--dur", `${6.2 + Math.random() * 4.5}s`);
      span.style.setProperty("--delay", `${(i * 0.45) % 5}s`);
      span.style.setProperty("--drift", `${(Math.random() - 0.5) * 70}px`);
      loveFloatingHearts.appendChild(span);
    }
  }

  async function revealLoveStage() {
    populateFloatingHearts();
    await transitionStage(stageArrow, stageLove);

    // Trigger love text animations sequentially
    loveLine1.classList.add("is-revealed");
    loveLine2.classList.add("is-revealed");
    announce("I love you, Suttumaniiii!");

    // Wait until love text animation finishes completely before opening message card
    const waitMs = prefersReducedMotionQuery.matches ? 450 : 1850;
    addTimer(() => {
      openSpecialLoveMessage();
    }, waitMs);
  }

  async function openSpecialLoveMessage() {
    showElement(messageCard);

    // Wait for the glass card's smooth opening animation before typing starts
    const openDelay = prefersReducedMotionQuery.matches ? 150 : 880;
    addTimer(() => {
      startTypingMessage();
    }, openDelay);
  }

  async function startTypingMessage() {
    typingCancelled = false;
    typedMessageEl.textContent = "";
    typingCursorEl.classList.remove("is-done");
    messageActionsEl.hidden = true;

    if (prefersReducedMotionQuery.matches) {
      typedMessageEl.textContent = LOVE_MESSAGE;
      finishTypingMessage();
      return;
    }

    const graphemes = splitGraphemes(LOVE_MESSAGE);
    let buffer = "";

    for (let i = 0; i < graphemes.length; i++) {
      if (typingCancelled) return;
      const ch = graphemes[i];
      buffer += ch;
      typedMessageEl.textContent = buffer;

      // Keep newest line smoothly visible inside glass card on mobile
      if (messageScrollBody.scrollHeight > messageScrollBody.clientHeight) {
        messageScrollBody.scrollTop = messageScrollBody.scrollHeight;
      }

      let delay = 28 + Math.random() * 18;
      if (ch === "," || ch === ";") delay = 145;
      else if (ch === "." || ch === "!" || ch === "?") delay = 270;
      else if (ch === "\n") delay = 220;

      await new Promise((resolve) => addTimer(resolve, delay));
    }

    if (!typingCancelled) {
      finishTypingMessage();
    }
  }

  function finishTypingMessage() {
    typingCursorEl.classList.add("is-done");
    showElement(messageActionsEl);
    announce("Special love letter is complete. You can now continue to the final surprise.");
  }

  async function goToFinale() {
    audio.playFinale();
    await transitionStage(stageLove, stageFinale, "#btn-one-more");

    // Subtle celebration sparkle around the finale heart
    const rect = finaleHeart.getBoundingClientRect();
    particles.triggerFinaleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  function triggerOneMoreSurprise() {
    audio.playFinale();

    finaleHeart.classList.remove("is-celebrating");
    void finaleHeart.offsetWidth;
    finaleHeart.classList.add("is-celebrating");

    const rect = finaleHeart.getBoundingClientRect();
    particles.triggerFinaleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

    if (finalLoveNote.hidden) {
      showElement(finalLoveNote);
    }
    if (btnReplay.hidden) {
      showElement(btnReplay);
    }

    announce("Sending you unlimited love, Suttumaniiii!");
  }

  async function replayFromStart() {
    clearAllTimers();
    typingCancelled = true;
    arrowShot = false;
    if (activeArrowAnim) {
      activeArrowAnim.cancel();
      activeArrowAnim = null;
    }

    // Reset Arrow Stage
    btnShootArrow.disabled = false;
    cupidArrow.style.transform = "";
    cupidArrow.classList.remove("is-embedded", "is-ready");
    targetHeartWrap.classList.remove("is-hit");
    shockwave1.classList.remove("is-active");
    shockwave2.classList.remove("is-active");
    impactFlash.classList.remove("is-flashing");

    // Reset Love & Message Stage
    loveLine1.classList.remove("is-revealed");
    loveLine2.classList.remove("is-revealed");
    loveFloatingHearts.innerHTML = "";
    messageCard.hidden = true;
    messageCard.removeAttribute("data-closing");
    typedMessageEl.textContent = "";
    typingCursorEl.classList.remove("is-done");
    messageActionsEl.hidden = true;

    // Reset Finale Stage
    finaleHeart.classList.remove("is-celebrating");
    finalLoveNote.hidden = true;
    btnReplay.hidden = true;

    await transitionStage(stageFinale, stageWelcome, "#btn-open-surprise");
    announce("Returned to welcome screen.");
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================

  btnOpenSurprise.addEventListener("click", async () => {
    audio.playChime();
    await transitionStage(stageWelcome, stageArrow, "#btn-shoot-arrow");
    requestAnimationFrame(() => aimArrow());
    announce("Arrow and heart ready. Press Shoot the Arrow.");
  });

  btnShootArrow.addEventListener("click", () => {
    shootArrow();
  });

  btnToFinale.addEventListener("click", () => {
    goToFinale();
  });

  btnOneMore.addEventListener("click", () => {
    triggerOneMoreSurprise();
  });

  btnReplay.addEventListener("click", () => {
    replayFromStart();
  });

  btnToggleSound.addEventListener("click", () => {
    const nextMuted = !audio.muted;
    audio.setMuted(nextMuted);
    btnToggleSound.querySelector(".pill-control__icon").textContent = nextMuted ? "🔇" : "🔊";
    btnToggleSound.querySelector(".pill-control__label").textContent = nextMuted ? "Sound Muted" : "Sound On";
    btnToggleSound.setAttribute(
      "aria-label",
      nextMuted ? "Sound Muted, unmute romantic sound effects" : "Sound On, mute romantic sound effects"
    );
  });

  btnToggleMotion.addEventListener("click", () => {
    motionPaused = !motionPaused;
    document.body.classList.toggle("is-motion-paused", motionPaused);
    particles.setPaused(motionPaused);
    btnToggleMotion.querySelector(".pill-control__icon").textContent = motionPaused ? "▶️" : "✨";
    btnToggleMotion.querySelector(".pill-control__label").textContent = motionPaused
      ? "Play Effects"
      : "Pause Effects";
  });

  window.addEventListener(
    "resize",
    () => {
      if (!stageArrow.hidden && !arrowShot) {
        aimArrow();
      }
    },
    { passive: true }
  );

  prefersReducedMotionQuery.addEventListener("change", (event) => {
    particles.setReducedMotion(event.matches);
  });
})();
