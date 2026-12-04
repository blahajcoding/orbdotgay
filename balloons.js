(() => {
    const layer = document.querySelector(".birthday-balloons");
    if (!layer) return;

    const SVG_NS = "http://www.w3.org/2000/svg";
    const MAX_BALLOONS = 18;
    const INITIAL_BURST = 14;
    const SPAWN_INTERVAL_MS = 1400;

    const PALETTE = [
        { light: "#f7e6ff", mid: "#d69bff", dark: "#8c4bc9", spark: "#ecd1ff" },
        { light: "#ffe0f1", mid: "#ff88c8", dark: "#c73d88", spark: "#ff9ed4" },
        { light: "#dff1ff", mid: "#7ec4ff", dark: "#3b82d6", spark: "#9ed4ff" },
        { light: "#fff2cc", mid: "#ffc86b", dark: "#d4842a", spark: "#ffd98c" },
        { light: "#dcfff4", mid: "#7be8c6", dark: "#2fa383", spark: "#9ff5da" },
        { light: "#ffe1df", mid: "#ff8a8a", dark: "#c74453", spark: "#ffa6a6" }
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
        grad.setAttribute("cx", "34%");
        grad.setAttribute("cy", "28%");
        grad.setAttribute("r", "68%");

        const stops = [
            ["0%", color.light],
            ["48%", color.mid],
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
        stringPath.setAttribute("stroke", "rgba(236, 209, 255, 0.34)");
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
        highlight.setAttribute("d", "M16 25 C17 16, 23 11, 29 10");
        highlight.setAttribute("fill", "none");
        highlight.setAttribute("stroke", "rgba(255, 255, 255, 0.55)");
        highlight.setAttribute("stroke-width", "3.2");
        highlight.setAttribute("stroke-linecap", "round");
        bodyGroup.appendChild(highlight);

        const highlightDot = document.createElementNS(SVG_NS, "circle");
        highlightDot.setAttribute("cx", "15.5");
        highlightDot.setAttribute("cy", "33");
        highlightDot.setAttribute("r", "1.8");
        highlightDot.setAttribute("fill", "rgba(255, 255, 255, 0.48)");
        bodyGroup.appendChild(highlightDot);

        svg.appendChild(bodyGroup);
        return { svg, bodyGroup };
    }

    function spawnPopSparks(x, y, sparkColor) {
        const burst = document.createElement("div");
        burst.className = "balloon-burst";
        burst.style.left = `${x}px`;
        burst.style.top = `${y}px`;

        const count = 8;
        for (let i = 0; i < count; i++) {
            const spark = document.createElement("span");
            spark.className = "balloon-spark";
            const angle = (Math.PI * 2 * i) / count + rand(-0.25, 0.25);
            const dist = rand(22, 44);
            spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
            spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
            spark.style.backgroundColor = i % 2 === 0 ? sparkColor : "#ECD1FF";
            burst.appendChild(spark);
        }

        layer.appendChild(burst);
        setTimeout(() => burst.remove(), 520);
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
            spawnPopSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, color.spark);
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
