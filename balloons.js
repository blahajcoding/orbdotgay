(() => {
    const layer = document.querySelector(".birthday-balloons");
    if (!layer) return;

    const SVG_NS = "http://www.w3.org/2000/svg";
    const MAX_BALLOONS = 18;
    const INITIAL_BURST = 14;
    const SPAWN_INTERVAL_MS = 1400;

    const PALETTE = [
        { light: "#7bb5d9", mid: "#528eb8", dark: "#2c5678" }, // baby blue
        { light: "#d987b3", mid: "#b55d8f", dark: "#733059" }, // pink
        { light: "#b28cd9", mid: "#865cb5", dark: "#4e2e75" }  // purple
    ];

    const CONFETTI_COLORS = [
        "#8bc6ec",
        "#63a4d1",
        "#eb9ec7",
        "#cf6ea3",
        "#c9a6f0",
        "#9c70cf",
        "#ecd1ff"
    ];

    let idCounter = 0;

    const rand = (min, max) => min + Math.random() * (max - min);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    function getSideGutters() {
        const vw = window.innerWidth;
        const contents = document.querySelector(".contents");
        const rect = contents ? contents.getBoundingClientRect() : null;
        const hasWidth = rect && rect.width > 0;
        const contentLeft = hasWidth ? rect.left : Math.max(0, (vw - 560) / 2);
        const contentRight = hasWidth ? rect.right : Math.min(vw, (vw + 560) / 2);
        return { vw, contentLeft, contentRight };
    }

    function getGutterMetrics(scale = 1.15) {
        const { vw, contentLeft, contentRight } = getSideGutters();
        const halfBalloon = 34 * scale;
        const maxSway = 26;
        const swayPad = maxSway / 2 + 12;
        const leftMax = contentLeft - halfBalloon - swayPad;
        const rightMin = contentRight + halfBalloon + swayPad;
        const leftSpan = leftMax - (halfBalloon + 8);
        const rightSpan = (vw - halfBalloon - 8) - rightMin;
        const hasGutters = leftSpan > 20 && rightSpan > 20;
        return { vw, contentLeft, contentRight, halfBalloon, maxSway, leftMax, rightMin, hasGutters };
    }

    function syncBackdropState() {
        const { contentLeft, contentRight, hasGutters } = getGutterMetrics();
        if (!hasGutters) {
            layer.classList.add("balloons-backdrop");
            return;
        }

        const safeLeft = contentLeft - 16;
        const safeRight = contentRight + 16;
        for (const balloon of layer.querySelectorAll(".balloon:not(.balloon-static)")) {
            const rect = balloon.getBoundingClientRect();
            if (balloon.dataset.backdrop === "1" || (rect.right > safeLeft && rect.left < safeRight)) {
                balloon.remove();
            }
        }
        layer.classList.remove("balloons-backdrop");
    }

    function pickHorizontalPlacement(scale) {
        const { vw, halfBalloon, maxSway, leftMax, rightMin, hasGutters } = getGutterMetrics(scale);

        if (hasGutters) {
            syncBackdropState();
            const useLeft = Math.random() < 0.5;
            const minX = useLeft ? halfBalloon + 8 : rightMin;
            const maxX = useLeft ? leftMax : vw - halfBalloon - 8;
            const x = rand(minX, maxX);
            const swayDistance = rand(12, maxSway) * (Math.random() < 0.5 ? -1 : 1);
            return { leftPct: (x / vw) * 100, swayDistance, isBackdrop: false };
        }

        layer.classList.add("balloons-backdrop");
        const swayDistance = rand(12, 24) * (Math.random() < 0.5 ? -1 : 1);
        return { leftPct: rand(6, 94), swayDistance, isBackdrop: true };
    }

    function buildBalloonSvg(color, gradId) {
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 64 132");
        svg.setAttribute("class", "balloon-svg");
        svg.setAttribute("overflow", "visible");

        const defs = document.createElementNS(SVG_NS, "defs");
        const grad = document.createElementNS(SVG_NS, "radialGradient");
        grad.setAttribute("id", gradId);
        grad.setAttribute("cx", "38%");
        grad.setAttribute("cy", "32%");
        grad.setAttribute("r", "82%");

        const stops = [
            ["0%", color.light],
            ["55%", color.mid],
            ["100%", color.dark]
        ];
        for (const [offset, stopColor] of stops) {
            const stop = document.createElementNS(SVG_NS, "stop");
            stop.setAttribute("offset", offset);
            stop.setAttribute("stop-color", stopColor);
            grad.appendChild(stop);
        }
        defs.appendChild(grad);
        svg.appendChild(defs);

        const stringPath = document.createElementNS(SVG_NS, "path");
        stringPath.setAttribute("class", "balloon-string");
        stringPath.setAttribute("d", "M32 76 C26 90, 38 104, 31 118 C28 124, 33 128, 32 132");
        stringPath.setAttribute("fill", "none");
        stringPath.setAttribute("stroke", "rgba(236, 209, 255, 0.28)");
        stringPath.setAttribute("stroke-width", "1.4");
        stringPath.setAttribute("stroke-linecap", "round");
        svg.appendChild(stringPath);

        const bodyGroup = document.createElementNS(SVG_NS, "g");
        bodyGroup.setAttribute("class", "balloon-body");

        const knot = document.createElementNS(SVG_NS, "path");
        knot.setAttribute("d", "M29 73 L35 73 L33.5 77.5 L30.5 77.5 Z");
        knot.setAttribute("fill", color.dark);
        bodyGroup.appendChild(knot);

        const bulb = document.createElementNS(SVG_NS, "path");
        bulb.setAttribute(
            "d",
            "M32 4 C48.5 4, 60 17, 60 35.5 C60 53.5, 47 68.5, 32 74 C17 68.5, 4 53.5, 4 35.5 C4 17, 15.5 4, 32 4 Z"
        );
        bulb.setAttribute("fill", `url(#${gradId})`);
        bodyGroup.appendChild(bulb);

        const highlight = document.createElementNS(SVG_NS, "path");
        highlight.setAttribute("d", "M16.5 25 C17.5 16.5, 23 11.5, 28.5 10.5");
        highlight.setAttribute("fill", "none");
        highlight.setAttribute("stroke", "rgba(255, 255, 255, 0.22)");
        highlight.setAttribute("stroke-width", "2.4");
        highlight.setAttribute("stroke-linecap", "round");
        bodyGroup.appendChild(highlight);

        const highlightDot = document.createElementNS(SVG_NS, "circle");
        highlightDot.setAttribute("cx", "16");
        highlightDot.setAttribute("cy", "32.5");
        highlightDot.setAttribute("r", "1.5");
        highlightDot.setAttribute("fill", "rgba(255, 255, 255, 0.18)");
        bodyGroup.appendChild(highlightDot);

        svg.appendChild(bodyGroup);
        return { svg, bodyGroup };
    }

    function spawnConfettiBurst(x, y, primaryColor) {
        const burst = document.createElement("div");
        burst.className = "balloon-burst";
        burst.style.left = `${x}px`;
        burst.style.top = `${y}px`;

        const count = 24;
        for (let i = 0; i < count; i++) {
            const piece = document.createElement("span");
            const shape = i % 5 === 0 ? "confetti-dot" : i % 3 === 0 ? "confetti-square" : "confetti-ribbon";
            piece.className = `balloon-confetti ${shape}`;

            const angle = (Math.PI * 2 * i) / count + rand(-0.35, 0.35);
            const speed = rand(36, 92);
            const dx = Math.cos(angle) * speed;
            const dy = Math.sin(angle) * speed - rand(12, 34);
            const driftX = dx + rand(-22, 22);
            const fallY = dy + rand(55, 115);
            const spin = rand(220, 620) * (Math.random() < 0.5 ? -1 : 1);
            const duration = rand(0.8, 1.15);

            piece.style.setProperty("--dx", `${dx.toFixed(1)}px`);
            piece.style.setProperty("--dy", `${dy.toFixed(1)}px`);
            piece.style.setProperty("--fx", `${driftX.toFixed(1)}px`);
            piece.style.setProperty("--fy", `${fallY.toFixed(1)}px`);
            piece.style.setProperty("--rot", `${spin.toFixed(0)}deg`);
            piece.style.setProperty("--confetti-dur", `${duration.toFixed(2)}s`);
            piece.style.backgroundColor = i % 3 === 0 ? primaryColor : pick(CONFETTI_COLORS);
            burst.appendChild(piece);
        }

        layer.appendChild(burst);
        setTimeout(() => burst.remove(), 1250);
    }

    function spawnBalloon({ delay = 0, staticCorner = null } = {}) {
        if (!staticCorner && layer.querySelectorAll(".balloon").length >= MAX_BALLOONS) {
            return;
        }

        const color = pick(PALETTE);
        const gradId = `balloon-grad-${++idCounter}`;
        const isForeground = staticCorner ? true : Math.random() > 0.35;
        const scale = staticCorner
            ? staticCorner.scale
            : isForeground
                ? rand(0.88, 1.15)
                : rand(0.62, 0.8);

        const wrapper = document.createElement("div");
        wrapper.className = staticCorner ? "balloon balloon-static" : "balloon";
        wrapper.style.setProperty("--balloon-scale", scale.toFixed(2));
        wrapper.style.setProperty(
            "--balloon-opacity",
            (staticCorner ? 0.85 : isForeground ? rand(0.84, 0.94) : rand(0.48, 0.65)).toFixed(2)
        );

        if (staticCorner) {
            wrapper.style.left = `${staticCorner.left}vw`;
            wrapper.style.bottom = `${staticCorner.bottom}px`;
            wrapper.style.setProperty("--static-tilt", `${staticCorner.tilt}deg`);
        } else {
            const { leftPct, swayDistance, isBackdrop } = pickHorizontalPlacement(scale);
            const duration = isForeground ? rand(9.5, 14) : rand(13.5, 19);
            const swayDuration = rand(3.2, 5.4);
            const tilt = rand(3, 7) * (Math.random() < 0.5 ? -1 : 1);

            if (isBackdrop) {
                wrapper.dataset.backdrop = "1";
            }
            wrapper.style.left = `${leftPct.toFixed(2)}vw`;
            wrapper.style.setProperty("--float-duration", `${duration.toFixed(2)}s`);
            wrapper.style.setProperty("--float-delay", `${delay.toFixed(2)}s`);
            wrapper.style.setProperty("--sway-duration", `${swayDuration.toFixed(2)}s`);
            wrapper.style.setProperty("--sway-distance", `${swayDistance.toFixed(1)}px`);
            wrapper.style.setProperty("--sway-tilt", `${tilt.toFixed(1)}deg`);
        }

        const sway = document.createElement("div");
        sway.className = "balloon-sway";

        const { svg, bodyGroup } = buildBalloonSvg(color, gradId);
        sway.appendChild(svg);
        wrapper.appendChild(sway);

        let popped = false;
        bodyGroup.addEventListener("click", (event) => {
            if (popped) return;
            popped = true;
            event.stopPropagation();

            const rect = bodyGroup.getBoundingClientRect();
            spawnConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, color.light);
            wrapper.classList.add("balloon-popping");
            setTimeout(() => wrapper.remove(), 160);
        });

        if (!staticCorner) {
            wrapper.addEventListener("animationend", (event) => {
                if (event.animationName === "balloon-float") {
                    wrapper.remove();
                }
            });
        }

        layer.appendChild(wrapper);
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
        const corners = [
            { left: 6, bottom: 28, scale: 0.95, tilt: -6 },
            { left: 11, bottom: 82, scale: 0.78, tilt: 5 },
            { left: 88, bottom: 36, scale: 0.92, tilt: 6 },
            { left: 93, bottom: 92, scale: 0.76, tilt: -5 }
        ];
        for (const corner of corners) {
            spawnBalloon({ staticCorner: corner });
        }
        return;
    }

    window.addEventListener("resize", syncBackdropState);

    for (let i = 0; i < INITIAL_BURST; i++) {
        spawnBalloon({ delay: rand(0, 2.2) });
    }

    setInterval(() => {
        if (!document.hidden) {
            spawnBalloon();
        }
    }, SPAWN_INTERVAL_MS);
})();
