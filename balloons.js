(() => {
    const layer = document.querySelector(".birthday-balloons");
    if (!layer) return;

    const MAX_BALLOONS = 16;
    const INITIAL_BURST = 12;
    const SPAWN_INTERVAL_MS = 1600;

    const THEMES = [
        { cls: "balloon-blue", confetti: "#79bce8", dark: "#4b8ab5" },
        { cls: "balloon-pink", confetti: "#e38fbe", dark: "#ad5686" },
        { cls: "balloon-purple", confetti: "#b68ee8", dark: "#7e55b0" }
    ];

    const CONFETTI_PALETTE = [
        { light: "#8bc6ec", dark: "#5792b8" },
        { light: "#63a4d1", dark: "#3b759e" },
        { light: "#eb9ec7", dark: "#b36490" },
        { light: "#cf6ea3", dark: "#94406e" },
        { light: "#c9a6f0", dark: "#8e69b8" },
        { light: "#9c70cf", dark: "#694199" },
        { light: "#ecd1ff", dark: "#b596cc" }
    ];

    const rand = (min, max) => min + Math.random() * (max - min);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    // ---- tsparticles-inspired canvas confetti engine ----
    // Uses velocity decay (air drag), gravity, wobble sway, 2D affine tilt,
    // and 3D roll flipping with 25% darkened back faces.
    const canvas = document.createElement("canvas");
    canvas.className = "confetti-canvas";
    layer.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    let canvasW = window.innerWidth;
    let canvasH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeCanvas() {
        canvasW = window.innerWidth;
        canvasH = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(canvasW * dpr);
        canvas.height = Math.round(canvasH * dpr);
        if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
    }
    resizeCanvas();

    const confettiParticles = [];

    function spawnConfettiBurst(x, y, theme) {
        const count = 44;
        for (let i = 0; i < count; i++) {
            const angle = rand(0, Math.PI * 2);
            const speed = rand(4.5, 13.5);
            const pair = i % 3 === 0
                ? { light: theme.confetti, dark: theme.dark }
                : pick(CONFETTI_PALETTE);
            const shape = i % 6 === 0 ? "circle" : i % 3 === 0 ? "square" : "ribbon";
            const scalar = rand(0.75, 1.25);

            confettiParticles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - rand(1.5, 5.2),
                decay: rand(0.905, 0.935),
                gravity: rand(0.26, 0.38),
                drift: rand(-0.08, 0.08),
                wobble: rand(0, Math.PI * 2),
                wobbleSpeed: rand(-0.14, 0.14),
                wobbleRadius: rand(6, 13),
                tilt: rand(0, Math.PI * 2),
                tiltSpeed: rand(0.08, 0.18) * (Math.random() < 0.5 ? -1 : 1),
                roll: rand(0, Math.PI * 2),
                rollSpeed: rand(0.14, 0.28) * (Math.random() < 0.5 ? -1 : 1),
                rot: rand(0, Math.PI * 2),
                rotSpeed: rand(-0.1, 0.1),
                w: (shape === "ribbon" ? 10 : 6.5) * scalar,
                h: (shape === "ribbon" ? 4.8 : 6.5) * scalar,
                shape,
                colorFront: pair.light,
                colorBack: pair.dark,
                tick: 0,
                maxTicks: rand(120, 175)
            });
        }
        ensureLoopRunning();
    }

    function updateAndDrawConfetti(dt60) {
        if (!ctx) return;
        ctx.clearRect(0, 0, canvasW, canvasH);

        for (let i = confettiParticles.length - 1; i >= 0; i--) {
            const p = confettiParticles[i];
            p.tick += dt60;
            if (p.tick >= p.maxTicks || p.y > canvasH + 40) {
                confettiParticles.splice(i, 1);
                continue;
            }

            const drag = Math.pow(p.decay, dt60);
            p.vx = p.vx * drag + p.drift * dt60;
            p.vy = p.vy * drag + p.gravity * dt60;
            p.x += p.vx * dt60;
            p.y += p.vy * dt60;

            p.wobble += p.wobbleSpeed * dt60;
            p.tilt += p.tiltSpeed * dt60;
            p.roll += p.rollSpeed * dt60;
            p.rot += p.rotSpeed * dt60;

            const progress = p.tick / p.maxTicks;
            const alpha = progress < 0.65 ? 1 : Math.max(0, 1 - (progress - 0.65) / 0.35);

            const drawX = p.x + Math.cos(p.wobble) * p.wobbleRadius;
            const drawY = p.y + Math.sin(p.wobble) * (p.wobbleRadius * 0.45);
            const rollCos = Math.cos(p.roll);
            const tiltCos = Math.cos(p.tilt);
            const tiltSin = Math.sin(p.tilt);

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = rollCos >= 0 ? p.colorFront : p.colorBack;
            ctx.translate(drawX, drawY);
            ctx.rotate(p.rot);

            if (p.shape === "circle") {
                const rx = Math.max(1.2, p.w * 0.42 * Math.abs(rollCos));
                const ry = p.w * 0.42;
                ctx.beginPath();
                ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // 2D affine skew + roll compression matching tsparticles tilt+roll
                const scaleY = Math.max(0.18, Math.abs(rollCos));
                ctx.transform(1, tiltSin * 0.35, tiltCos * 0.35, scaleY, 0, 0);
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            }
            ctx.restore();
        }
    }

    // ---- Gutter layout helpers ----
    function getSideGutters() {
        const vw = window.innerWidth;
        const contents = document.querySelector(".contents");
        const rect = contents ? contents.getBoundingClientRect() : null;
        const hasWidth = rect && rect.width > 0;
        const contentLeft = hasWidth ? rect.left : Math.max(0, (vw - 560) / 2);
        const contentRight = hasWidth ? rect.right : Math.min(vw, (vw + 560) / 2);
        return { vw, contentLeft, contentRight };
    }

    function getGutterMetrics(scale = 1.12) {
        const { vw, contentLeft, contentRight } = getSideGutters();
        const halfBalloon = 32 * scale;
        const maxSway = 24;
        const swayPad = maxSway + 12;
        const leftMax = contentLeft - halfBalloon - swayPad;
        const rightMin = contentRight + halfBalloon + swayPad;
        const leftSpan = leftMax - (halfBalloon + 10);
        const rightSpan = (vw - halfBalloon - 10) - rightMin;
        const hasGutters = leftSpan > 18 && rightSpan > 18;
        return { vw, contentLeft, contentRight, halfBalloon, maxSway, leftMax, rightMin, hasGutters };
    }

    // ---- Balloon DOM builder (adapted from single.html design) ----
    function buildBalloonElement(theme) {
        const wrapper = document.createElement("div");
        wrapper.className = `balloon ${theme.cls}`;

        const body = document.createElement("div");
        body.className = "balloon-body";

        const stringWrap = document.createElement("div");
        stringWrap.className = "balloon-string";
        const delays = [-0.4, -0.9, -1.4, -1.9, -2.4];
        let parentSeg = stringWrap;
        for (const d of delays) {
            const seg = document.createElement("div");
            seg.className = "seg";
            seg.style.setProperty("--d", `${d}s`);
            parentSeg.appendChild(seg);
            parentSeg = seg;
        }

        const neck = document.createElement("div");
        neck.className = "neck";

        const knot = document.createElement("div");
        knot.className = "knot";

        const skin = document.createElement("div");
        skin.className = "skin";
        const glint = document.createElement("div");
        glint.className = "glint";
        skin.appendChild(glint);

        body.appendChild(stringWrap);
        body.appendChild(neck);
        body.appendChild(knot);
        body.appendChild(skin);
        wrapper.appendChild(body);

        return { wrapper, body };
    }

    // ---- Physics-driven throwable balloons ----
    const balloons = [];

    function removeBalloon(b) {
        const idx = balloons.indexOf(b);
        if (idx !== -1) balloons.splice(idx, 1);
        b.el.remove();
    }

    function syncBackdropState() {
        resizeCanvas();
        const { contentLeft, contentRight, hasGutters } = getGutterMetrics();
        if (!hasGutters) {
            layer.classList.add("balloons-backdrop");
            return;
        }

        const safeLeft = contentLeft - 16;
        const safeRight = contentRight + 16;
        for (let i = balloons.length - 1; i >= 0; i--) {
            const b = balloons[i];
            if (b.dragging || b.thrownUntil > performance.now()) continue;
            const halfW = 32 * b.scale;
            if (b.isBackdrop || (b.x + halfW > safeLeft && b.x - halfW < safeRight)) {
                removeBalloon(b);
            }
        }
        layer.classList.remove("balloons-backdrop");
    }

    function popBalloon(b) {
        if (b.popped) return;
        b.popped = true;
        const rect = b.body.getBoundingClientRect();
        spawnConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, b.theme);
        b.el.classList.add("balloon-popping");
        const idx = balloons.indexOf(b);
        if (idx !== -1) balloons.splice(idx, 1);
        setTimeout(() => b.el.remove(), 160);
    }

    function attachPointerControls(b) {
        let pointerId = null;
        let downX = 0;
        let downY = 0;
        let downTime = 0;
        let grabOffsetX = 0;
        let grabOffsetY = 0;
        let moved = false;
        let samples = [];

        b.body.addEventListener("pointerdown", (event) => {
            if (b.popped || layer.classList.contains("balloons-backdrop")) return;
            if (event.button !== 0 && event.pointerType === "mouse") return;
            event.preventDefault();
            event.stopPropagation();

            pointerId = event.pointerId;
            b.body.setPointerCapture(pointerId);
            downX = event.clientX;
            downY = event.clientY;
            downTime = performance.now();
            grabOffsetX = b.x - event.clientX;
            grabOffsetY = b.y - event.clientY;
            moved = false;
            samples = [{ x: event.clientX, y: event.clientY, t: downTime }];

            b.dragging = true;
            b.vx = 0;
            b.vy = 0;
            b.el.classList.add("balloon-dragging");
        });

        b.body.addEventListener("pointermove", (event) => {
            if (!b.dragging || event.pointerId !== pointerId) return;
            const now = performance.now();
            const dx = event.clientX - downX;
            const dy = event.clientY - downY;
            if (!moved && Math.hypot(dx, dy) > 6) {
                moved = true;
            }

            const prevX = b.x;
            b.x = event.clientX + grabOffsetX;
            b.y = event.clientY + grabOffsetY;
            b.tilt = clamp((b.x - prevX) * 1.4, -26, 26);

            samples.push({ x: event.clientX, y: event.clientY, t: now });
            while (samples.length > 1 && now - samples[0].t > 90) {
                samples.shift();
            }
        });

        function release(event, cancelled) {
            if (!b.dragging || event.pointerId !== pointerId) return;
            b.dragging = false;
            b.el.classList.remove("balloon-dragging");
            if (b.body.hasPointerCapture(pointerId)) {
                b.body.releasePointerCapture(pointerId);
            }
            pointerId = null;

            const now = performance.now();
            if (!cancelled && !moved && now - downTime < 320) {
                popBalloon(b);
                return;
            }

            // Compute throw velocity from recent pointer samples
            const first = samples[0];
            const last = samples[samples.length - 1];
            const dt = Math.max(0.012, (last.t - first.t) / 1000);
            const rawVx = (last.x - first.x) / dt;
            const rawVy = (last.y - first.y) / dt;
            b.vx = clamp(rawVx * 0.9, -1500, 1500);
            b.vy = clamp(rawVy * 0.9, -1500, 1500);
            b.baseX = b.x;
            b.thrownUntil = now + 2600;
        }

        b.body.addEventListener("pointerup", (e) => release(e, false));
        b.body.addEventListener("pointercancel", (e) => release(e, true));
    }

    function spawnBalloon({ initialYOffset = 0 } = {}) {
        if (balloons.length >= MAX_BALLOONS) return;

        const theme = pick(THEMES);
        const isForeground = Math.random() > 0.35;
        const scale = isForeground ? rand(0.9, 1.12) : rand(0.66, 0.82);
        const { vw, halfBalloon, maxSway, leftMax, rightMin, hasGutters } = getGutterMetrics(scale);

        let x;
        let isBackdrop = false;
        let swayAmp;

        if (hasGutters) {
            layer.classList.remove("balloons-backdrop");
            const useLeft = Math.random() < 0.5;
            const minX = useLeft ? halfBalloon + 10 : rightMin;
            const maxX = useLeft ? leftMax : vw - halfBalloon - 10;
            x = rand(minX, maxX);
            swayAmp = rand(8, Math.min(maxSway * 0.85, Math.max(10, (maxX - minX) * 0.35)));
        } else {
            layer.classList.add("balloons-backdrop");
            isBackdrop = true;
            x = rand(vw * 0.08, vw * 0.92);
            swayAmp = rand(8, 16);
        }

        const { wrapper, body } = buildBalloonElement(theme);
        wrapper.style.setProperty(
            "--balloon-opacity",
            (isForeground ? rand(0.86, 0.95) : rand(0.54, 0.7)).toFixed(2)
        );

        const y = window.innerHeight + 90 + initialYOffset;
        const b = {
            el: wrapper,
            body,
            theme,
            scale,
            isBackdrop,
            x,
            baseX: x,
            y,
            vx: 0,
            vy: -(isForeground ? rand(58, 86) : rand(42, 62)),
            buoyancy: isForeground ? rand(58, 86) : rand(42, 62),
            swayAmp,
            swayFreq: rand(0.9, 1.5),
            phase: rand(0, Math.PI * 2),
            tilt: 0,
            dragging: false,
            thrownUntil: 0,
            popped: false
        };

        attachPointerControls(b);
        layer.appendChild(wrapper);
        balloons.push(b);
        renderBalloon(b);
        ensureLoopRunning();
    }

    function renderBalloon(b) {
        const w = 58.5;
        const h = 67.5;
        b.el.style.transform =
            `translate3d(${(b.x - w / 2).toFixed(1)}px, ${(b.y - h / 2).toFixed(1)}px, 0) ` +
            `rotate(${b.tilt.toFixed(1)}deg) scale(${b.scale.toFixed(3)})`;
    }

    let rafId = null;
    let lastTime = 0;

    function tick(now) {
        const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
        lastTime = now;
        const dt60 = dt * 60;

        const vw = window.innerWidth;
        const vh = window.innerHeight;

        for (let i = balloons.length - 1; i >= 0; i--) {
            const b = balloons[i];
            if (b.popped) continue;

            if (!b.dragging) {
                const isThrown = now < b.thrownUntil;
                if (isThrown) {
                    const drag = Math.pow(0.955, dt60);
                    b.vx *= drag;
                    b.vy = b.vy * drag - b.buoyancy * 0.045 * dt60;
                    b.x += b.vx * dt;
                    b.y += b.vy * dt;

                    const padX = 32 * b.scale;
                    const padTop = 36 * b.scale;
                    const padBottom = vh - 36 * b.scale;

                    if (b.x < padX) {
                        b.x = padX;
                        b.vx = Math.abs(b.vx) * 0.58;
                    } else if (b.x > vw - padX) {
                        b.x = vw - padX;
                        b.vx = -Math.abs(b.vx) * 0.58;
                    }
                    if (b.y < padTop) {
                        b.y = padTop;
                        b.vy = Math.abs(b.vy) * 0.45;
                    } else if (b.y > padBottom) {
                        b.y = padBottom;
                        b.vy = -Math.abs(b.vy) * 0.55;
                    }

                    b.baseX = b.x;
                    const targetTilt = clamp(b.vx * 0.032, -28, 28);
                    b.tilt += (targetTilt - b.tilt) * Math.min(1, dt * 10);
                } else {
                    b.phase += b.swayFreq * dt;
                    // Smoothly recover vertical velocity to helium buoyancy
                    b.vy += (-b.buoyancy - b.vy) * Math.min(1, dt * 2.4);
                    b.vx *= Math.pow(0.92, dt60);
                    b.baseX += b.vx * dt;

                    const swayOffset = Math.sin(b.phase) * b.swayAmp;
                    const swayVel = Math.cos(b.phase) * b.swayAmp * b.swayFreq;
                    b.x = b.baseX + swayOffset;
                    b.y += b.vy * dt;

                    const targetTilt = clamp((b.vx + swayVel) * 0.16, -12, 12);
                    b.tilt += (targetTilt - b.tilt) * Math.min(1, dt * 6);

                    if (b.y < -150) {
                        removeBalloon(b);
                        continue;
                    }
                }
            }

            renderBalloon(b);
        }

        if (confettiParticles.length > 0) {
            updateAndDrawConfetti(dt60);
        } else if (ctx) {
            ctx.clearRect(0, 0, canvasW, canvasH);
        }

        if (balloons.length > 0 || confettiParticles.length > 0) {
            rafId = requestAnimationFrame(tick);
        } else {
            rafId = null;
            lastTime = 0;
        }
    }

    function ensureLoopRunning() {
        if (rafId === null) {
            lastTime = 0;
            rafId = requestAnimationFrame(tick);
        }
    }

    // ---- Reduced motion: 4 static corner balloons (still poppable) ----
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
        const corners = [
            { left: 6, bottom: 28, scale: 0.95, tilt: -6, theme: THEMES[2] },
            { left: 11, bottom: 92, scale: 0.78, tilt: 5, theme: THEMES[0] },
            { left: 89, bottom: 36, scale: 0.92, tilt: 6, theme: THEMES[1] },
            { left: 94, bottom: 100, scale: 0.76, tilt: -5, theme: THEMES[2] }
        ];
        for (const c of corners) {
            const { wrapper, body } = buildBalloonElement(c.theme);
            wrapper.classList.add("balloon-static");
            wrapper.style.left = `${c.left}vw`;
            wrapper.style.bottom = `${c.bottom}px`;
            wrapper.style.setProperty("--balloon-scale", c.scale.toFixed(2));
            wrapper.style.setProperty("--balloon-opacity", "0.88");
            wrapper.style.setProperty("--static-tilt", `${c.tilt}deg`);

            let popped = false;
            body.addEventListener("click", (event) => {
                if (popped) return;
                popped = true;
                event.stopPropagation();
                const rect = body.getBoundingClientRect();
                spawnConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, c.theme);
                wrapper.classList.add("balloon-popping");
                setTimeout(() => wrapper.remove(), 160);
            });
            layer.appendChild(wrapper);
        }
        window.addEventListener("resize", resizeCanvas);
        return;
    }

    window.addEventListener("resize", syncBackdropState);

    for (let i = 0; i < INITIAL_BURST; i++) {
        spawnBalloon({ initialYOffset: i * 42 + rand(0, 28) });
    }

    setInterval(() => {
        if (!document.hidden) {
            spawnBalloon();
        }
    }, SPAWN_INTERVAL_MS);
})();
