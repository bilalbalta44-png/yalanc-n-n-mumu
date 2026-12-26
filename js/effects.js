(function (YM) {
    'use strict';

    var confettiCanvas = null;
    var confettiCtx = null;
    var particles = [];
    var rafId = null;
    var toastTimer = null;

    var CONFETTI_COLORS = [
        '#c084fc', '#ec4899', '#fb7185', '#34d399',
        '#fbbf24', '#38bdf8', '#ffffff'
    ];

    function ensureCanvas() {
        if (confettiCanvas) return;
        confettiCanvas = document.createElement('canvas');
        confettiCanvas.id = 'ym-confetti-canvas';
        confettiCanvas.className = 'confetti-canvas';
        confettiCanvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(confettiCanvas);
        confettiCtx = confettiCanvas.getContext('2d');
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }

    function resizeCanvas() {
        if (!confettiCanvas) return;
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    }

    function launchConfetti(intensity) {
        try {
            ensureCanvas();
            var count = intensity === 'big' ? 120 : 72;
            var w = confettiCanvas.width;
            var h = confettiCanvas.height;

            for (var i = 0; i < count; i++) {
                var fromLeft = i % 2 === 0;
                var angle = fromLeft
                    ? (-Math.PI / 3) + (Math.random() * 0.55 - 0.25)
                    : (-2 * Math.PI / 3) + (Math.random() * 0.55 - 0.25);
                var speed = 6 + Math.random() * 9;
                particles.push({
                    x: fromLeft ? w * 0.18 + Math.random() * w * 0.15 : w * 0.67 + Math.random() * w * 0.15,
                    y: h * 0.62 + Math.random() * h * 0.12,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 2.5,
                    size: 5 + Math.random() * 6,
                    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 0.22,
                    shape: Math.random() > 0.4 ? 'rect' : 'circle',
                    alpha: 1,
                    decay: 0.008 + Math.random() * 0.008
                });
            }

            if (!rafId) {
                rafId = requestAnimationFrame(tickConfetti);
            }
        } catch (err) {
            // Ignore canvas errors in headless environments
        }
    }

    function tickConfetti() {
        if (!confettiCtx || !confettiCanvas) {
            rafId = null;
            return;
        }

        confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.24; // gravity
            p.vx *= 0.99;
            p.rotation += p.rotSpeed;
            p.alpha -= p.decay;

            if (p.alpha <= 0 || p.y > confettiCanvas.height + 30) {
                particles.splice(i, 1);
                continue;
            }

            confettiCtx.save();
            confettiCtx.globalAlpha = Math.max(0, p.alpha);
            confettiCtx.translate(p.x, p.y);
            confettiCtx.rotate(p.rotation);
            confettiCtx.fillStyle = p.color;
            if (p.shape === 'rect') {
                confettiCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
            } else {
                confettiCtx.beginPath();
                confettiCtx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
                confettiCtx.fill();
            }
            confettiCtx.restore();
        }

        if (particles.length > 0) {
            rafId = requestAnimationFrame(tickConfetti);
        } else {
            confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
            rafId = null;
        }
    }

    function renderCandleSVG(mode) {
        // mode: 'lit' | 'extinguished' | 'flaring' | 'paranoia'
        var safeMode = mode || 'lit';
        return (
            '<div class="candle-stage candle-stage--' + safeMode + '" aria-hidden="true">' +
                '<div class="candle-aura"></div>' +
                '<svg class="candle-svg" viewBox="0 0 120 145" xmlns="http://www.w3.org/2000/svg">' +
                    '<defs>' +
                        '<linearGradient id="ymFlameGrad-' + safeMode + '" x1="50%" y1="0%" x2="50%" y2="100%">' +
                            (safeMode === 'flaring'
                                ? '<stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#f97316"/><stop offset="100%" stop-color="#e11d48"/>'
                                : safeMode === 'paranoia'
                                    ? '<stop offset="0%" stop-color="#e9d5ff"/><stop offset="50%" stop-color="#a855f7"/><stop offset="100%" stop-color="#10b981"/>'
                                    : '<stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#fb923c"/><stop offset="100%" stop-color="#ec4899"/>') +
                        '</linearGradient>' +
                        '<linearGradient id="ymWaxGrad-' + safeMode + '" x1="0%" y1="0%" x2="100%" y2="0%">' +
                            '<stop offset="0%" stop-color="#cbd5e1"/><stop offset="50%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#94a3b8"/>' +
                        '</linearGradient>' +
                    '</defs>' +
                    // Smoke wisps (visible when extinguished)
                    '<g class="candle-smoke-group">' +
                        '<path class="candle-smoke candle-smoke--1" d="M60 66 Q52 50 62 36 Q70 24 58 10" fill="none" stroke="rgba(203,213,225,0.65)" stroke-width="3.2" stroke-linecap="round"/>' +
                        '<path class="candle-smoke candle-smoke--2" d="M60 66 Q69 52 58 38 Q50 26 64 14" fill="none" stroke="rgba(148,163,184,0.45)" stroke-width="2.4" stroke-linecap="round"/>' +
                        '<circle class="candle-smoke-puff candle-smoke-puff--1" cx="58" cy="48" r="5" fill="rgba(226,232,240,0.45)"/>' +
                        '<circle class="candle-smoke-puff candle-smoke-puff--2" cx="63" cy="34" r="7" fill="rgba(203,213,225,0.32)"/>' +
                    '</g>' +
                    // Flame group
                    '<g class="candle-flame-group">' +
                        '<path class="candle-flame-outer" d="M60 18 C72 36 78 50 75 63 C73 72 67 76 60 76 C53 76 47 72 45 63 C42 50 48 36 60 18 Z" fill="url(#ymFlameGrad-' + safeMode + ')"/>' +
                        '<path class="candle-flame-inner" d="M60 39 C66 50 69 57 68 64 C67 69 64 72 60 72 C56 72 53 69 52 64 C51 57 54 50 60 39 Z" fill="#fffbeb"/>' +
                    '</g>' +
                    // Sparks (visible when flaring)
                    '<g class="candle-sparks">' +
                        '<circle class="candle-spark candle-spark--1" cx="46" cy="44" r="2.2" fill="#fde047"/>' +
                        '<circle class="candle-spark candle-spark--2" cx="75" cy="36" r="2" fill="#fb7185"/>' +
                        '<circle class="candle-spark candle-spark--3" cx="56" cy="24" r="1.8" fill="#fb923c"/>' +
                    '</g>' +
                    // Wick + glowing ember tip
                    '<rect x="58.2" y="72" width="3.6" height="10" rx="1.8" fill="#1e293b"/>' +
                    '<circle class="candle-ember" cx="60" cy="73" r="2.6" fill="#f97316"/>' +
                    // Candle Wax Body
                    '<rect x="42" y="81" width="36" height="47" rx="7" fill="url(#ymWaxGrad-' + safeMode + ')"/>' +
                    '<path d="M42 87 Q48 97 53 89 Q58 100 64 90 Q70 98 78 87 L78 84 Q78 81 73 81 L47 81 Q42 81 42 84 Z" fill="#ffffff"/>' +
                    // Holder Base
                    '<rect x="30" y="126" width="60" height="8" rx="4" fill="#8b5cf6"/>' +
                    '<rect x="38" y="124" width="44" height="3.5" rx="1.75" fill="#ec4899"/>' +
                '</svg>' +
            '</div>'
        );
    }

    function initAmbientEmbers() {
        var container = document.getElementById('ambient-embers');
        if (!container || container.childElementCount > 0) return;
        for (var i = 0; i < 14; i++) {
            var dot = document.createElement('span');
            dot.className = 'ambient-ember';
            dot.style.left = (Math.random() * 100).toFixed(1) + '%';
            dot.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's';
            dot.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
            dot.style.setProperty('--ember-size', (2 + Math.random() * 3).toFixed(1) + 'px');
            container.appendChild(dot);
        }
    }

    function showToast(message, variant) {
        var el = document.getElementById('ym-toast');
        if (!el) return;
        el.textContent = message;
        el.className = 'toast toast--' + (variant || 'info') + ' is-visible';
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            el.classList.remove('is-visible');
        }, 2600);
    }

    YM.effects = {
        launchConfetti: launchConfetti,
        renderCandleSVG: renderCandleSVG,
        initAmbientEmbers: initAmbientEmbers,
        showToast: showToast
    };
})(window.YM = window.YM || {});
