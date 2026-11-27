/**
 * High-performance Canvas particle engine for confetti poppers,
 * floating glowing hearts, sparkling stardust, and celebration bursts.
 */
(() => {
  const CONFETTI_PALETTE = [
    "#ff3b82",
    "#ff75b5",
    "#ffd166",
    "#fff0f6",
    "#c77dff",
    "#ff4d6d",
    "#ff9ebb",
    "#7bf1a8",
    "#72efdd"
  ];

  const SPARK_PALETTE = ["#fff4f8", "#ffd494", "#ff7eb6", "#e0aaff", "#ff3b82"];

  class ParticleEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.particles = [];
      this.ambient = [];
      this.rafId = null;
      this.lastTime = 0;
      this.paused = false;
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      this.handleResize = this.resize.bind(this);
      window.addEventListener("resize", this.handleResize, { passive: true });
      this.resize();
      this.seedAmbient();
      if (!this.reducedMotion) {
        this.startLoop();
      }
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setPaused(paused) {
      this.paused = Boolean(paused);
      if (this.paused) {
        this.stopLoop();
        this.ctx.clearRect(0, 0, this.width, this.height);
      } else if (!this.reducedMotion) {
        this.startLoop();
      }
    }

    setReducedMotion(reduced) {
      this.reducedMotion = Boolean(reduced);
      if (this.reducedMotion) {
        this.particles = [];
        this.stopLoop();
        this.ctx.clearRect(0, 0, this.width, this.height);
      } else if (!this.paused) {
        this.startLoop();
      }
    }

    seedAmbient() {
      const count = Math.min(34, Math.max(18, Math.floor(this.width / 42)));
      this.ambient = [];
      for (let i = 0; i < count; i++) {
        this.ambient.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1.1 + Math.random() * 2.4,
          vy: -(8 + Math.random() * 18),
          vx: (Math.random() - 0.5) * 10,
          alpha: 0.2 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          color: SPARK_PALETTE[i % SPARK_PALETTE.length],
          isHeart: i % 5 === 0
        });
      }
    }

    startLoop() {
      if (this.rafId !== null || this.paused) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.update(dt, now);
        this.render(now);
        if (!this.paused && (!this.reducedMotion || this.particles.length > 0)) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    emitTrailSpark(x, y) {
      if (this.paused || this.reducedMotion) return;
      for (let i = 0; i < 3; i++) {
        this.particles.push({
          kind: "spark",
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 45,
          vy: (Math.random() - 0.5) * 45,
          size: 2.2 + Math.random() * 2.8,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
          gravity: 20,
          drag: 0.96,
          color: SPARK_PALETTE[Math.floor(Math.random() * SPARK_PALETTE.length)]
        });
      }
      this.startLoop();
    }

    /**
     * Massive popper blast at arrow impact + side party popper cannons!
     */
    triggerPopperBlast(centerX, centerY) {
      if (this.paused) return;

      const isMobile = this.width < 640;
      const radialCount = this.reducedMotion ? 26 : isMobile ? 95 : 135;
      const cannonCount = this.reducedMotion ? 16 : isMobile ? 55 : 80;

      // 1. Center Radial Explosion (hearts, stars, confetti, sparkles)
      for (let i = 0; i < radialCount; i++) {
        const angle = (Math.PI * 2 * i) / radialCount + (Math.random() - 0.5) * 0.25;
        const speed = 150 + Math.random() * (isMobile ? 360 : 520);
        const roll = Math.random();
        let kind = "confetti";
        if (roll < 0.24) kind = "heart";
        else if (roll < 0.44) kind = "star";
        else if (roll < 0.62) kind = "spark";

        this.particles.push({
          kind,
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: kind === "heart" ? 8 + Math.random() * 10 : kind === "star" ? 6 + Math.random() * 7 : 6 + Math.random() * 8,
          aspect: 0.45 + Math.random() * 0.45,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 11,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 5 + Math.random() * 7,
          life: 0,
          maxLife: 1.9 + Math.random() * 1.4,
          gravity: kind === "heart" ? 130 : 280,
          drag: 0.982,
          color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)]
        });
      }

      // 2. Left & Right Confetti Popper Cannons
      this.fireCannon(0, this.height * 0.88, -Math.PI / 3.4, cannonCount);
      this.fireCannon(this.width, this.height * 0.88, -Math.PI + Math.PI / 3.4, cannonCount);

      this.startLoop();
    }

    triggerFinaleBurst(centerX, centerY) {
      if (this.paused) return;
      const isMobile = this.width < 640;
      const count = this.reducedMotion ? 24 : isMobile ? 90 : 125;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 120 + Math.random() * (isMobile ? 320 : 440);
        const roll = Math.random();
        const kind = roll < 0.35 ? "heart" : roll < 0.58 ? "star" : "confetti";

        this.particles.push({
          kind,
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 90,
          size: kind === "heart" ? 9 + Math.random() * 11 : 6 + Math.random() * 8,
          aspect: 0.5 + Math.random() * 0.4,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 4 + Math.random() * 6,
          life: 0,
          maxLife: 2.1 + Math.random() * 1.3,
          gravity: kind === "heart" ? 110 : 250,
          drag: 0.984,
          color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)]
        });
      }

      this.fireCannon(this.width * 0.12, this.height, -Math.PI / 2.6, Math.floor(count * 0.45));
      this.fireCannon(this.width * 0.88, this.height, -Math.PI + Math.PI / 2.6, Math.floor(count * 0.45));
      this.startLoop();
    }

    fireCannon(originX, originY, baseAngle, count) {
      const spread = 0.55;
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * spread;
        const speed = 420 + Math.random() * Math.min(540, this.height * 0.8);
        const roll = Math.random();
        const kind = roll < 0.16 ? "heart" : roll < 0.32 ? "star" : "confetti";

        this.particles.push({
          kind,
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: kind === "heart" ? 8 + Math.random() * 8 : 6 + Math.random() * 8,
          aspect: 0.42 + Math.random() * 0.48,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltSpeed: 6 + Math.random() * 8,
          life: 0,
          maxLife: 2.2 + Math.random() * 1.4,
          gravity: 320,
          drag: 0.986,
          color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)]
        });
      }
    }

    update(dt, now) {
      if (!this.reducedMotion) {
        for (const p of this.ambient) {
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(now * 0.001 + p.phase) * 8) * dt;
          if (p.y < -20) {
            p.y = this.height + 20;
            p.x = Math.random() * this.width;
          }
          if (p.x < -20) p.x = this.width + 20;
          if (p.x > this.width + 20) p.x = -20;
        }
      }

      const nextParticles = [];
      for (const p of this.particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;

        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.rotation !== undefined) {
          p.rotation += p.vRot * dt;
          p.tiltPhase += p.tiltSpeed * dt;
        }
        nextParticles.push(p);
      }
      this.particles = nextParticles;
    }

    drawHeart(ctx, size) {
      const s = size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s * 1.15, -s * 0.35, -s * 0.65, -s * 1.25, 0, -s * 0.52);
      ctx.bezierCurveTo(s * 0.65, -s * 1.25, s * 1.15, -s * 0.35, 0, s * 0.45);
      ctx.closePath();
      ctx.fill();
    }

    drawStar(ctx, size) {
      const spikes = 4;
      const outer = size;
      const inner = size * 0.36;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    render(now) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Ambient sparkles & soft bokeh hearts
      if (!this.reducedMotion) {
        for (const p of this.ambient) {
          const pulse = 0.55 + 0.45 * Math.sin(now * 0.002 + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * pulse;
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          if (p.isHeart) {
            this.drawHeart(ctx, p.r * 3.4);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Active burst particles
      for (const p of this.particles) {
        const progress = p.life / p.maxLife;
        const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);

        if (p.kind === "confetti") {
          ctx.rotate(p.rotation);
          const tiltScale = Math.cos(p.tiltPhase);
          ctx.scale(1, Math.abs(tiltScale) * 0.8 + 0.2);
          ctx.fillRect(-p.size / 2, (-p.size * p.aspect) / 2, p.size, p.size * p.aspect);
        } else if (p.kind === "heart") {
          ctx.rotate(Math.sin(p.tiltPhase) * 0.35);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          this.drawHeart(ctx, p.size);
        } else if (p.kind === "star") {
          ctx.rotate(p.rotation);
          ctx.shadowColor = "#fff4f8";
          ctx.shadowBlur = 12;
          this.drawStar(ctx, p.size * 0.85);
        } else {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  window.ParticleEngine = ParticleEngine;
})();

