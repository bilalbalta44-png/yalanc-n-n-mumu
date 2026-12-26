(function (YM) {
    'use strict';

    function roundRect(ctx, x, y, w, h, r) {
        var radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function drawCandleLogo(ctx, cx, cy, scale) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);

        // Glow halo
        var halo = ctx.createRadialGradient(0, -34, 4, 0, -34, 74);
        halo.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
        halo.addColorStop(0.5, 'rgba(236, 72, 153, 0.25)');
        halo.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -34, 74, 0, Math.PI * 2);
        ctx.fill();

        // Outer Flame
        var flameGrad = ctx.createLinearGradient(0, -78, 0, -10);
        flameGrad.addColorStop(0, '#fef08a');
        flameGrad.addColorStop(0.45, '#fb923c');
        flameGrad.addColorStop(1, '#ec4899');
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(0, -78);
        ctx.bezierCurveTo(18, -50, 26, -30, 22, -14);
        ctx.bezierCurveTo(18, -2, 10, 4, 0, 4);
        ctx.bezierCurveTo(-10, 4, -18, -2, -22, -14);
        ctx.bezierCurveTo(-26, -30, -18, -50, 0, -78);
        ctx.fill();

        // Inner Flame
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.bezierCurveTo(9, -32, 12, -20, 10, -11);
        ctx.bezierCurveTo(8, -4, 4, -1, 0, -1);
        ctx.bezierCurveTo(-4, -1, -8, -4, -10, -11);
        ctx.bezierCurveTo(-12, -20, -9, -32, 0, -48);
        ctx.fill();

        // Wick
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, -3, 0, 6, 14, 3);
        ctx.fill();

        // Wax body
        var waxGrad = ctx.createLinearGradient(-24, 0, 24, 0);
        waxGrad.addColorStop(0, '#cbd5e1');
        waxGrad.addColorStop(0.5, '#f8fafc');
        waxGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = waxGrad;
        roundRect(ctx, -24, 12, 48, 56, 10);
        ctx.fill();

        // Wax drip highlight
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, -24, 12, 48, 12, 6);
        ctx.fill();

        // Holder base
        var baseGrad = ctx.createLinearGradient(-38, 0, 38, 0);
        baseGrad.addColorStop(0, '#8b5cf6');
        baseGrad.addColorStop(1, '#ec4899');
        ctx.fillStyle = baseGrad;
        roundRect(ctx, -38, 66, 76, 10, 5);
        ctx.fill();

        ctx.restore();
    }

    function fitText(ctx, text, maxWidth) {
        var str = String(text || '');
        if (ctx.measureText(str).width <= maxWidth) return str;
        while (str.length > 2 && ctx.measureText(str + '…').width > maxWidth) {
            str = str.slice(0, -1);
        }
        return str + '…';
    }

    function buildScoreCardCanvas(options) {
        var opts = options || {};
        var leaderboard = opts.leaderboard || YM.game.getLeaderboard();
        var awards = opts.awards || YM.game.getMatchAwards(opts.argoAwards !== false);
        var roundCount = opts.roundCount || YM.state.roundNumber || 1;
        var modeLabel = YM.state.gameMode === 'question' ? '❓ Soru Modu' : '🕯️ Kelime Modu';

        var W = 1080;
        var hasExtraPlayers = leaderboard.length > 3;
        var extraRows = hasExtraPlayers ? Math.min(leaderboard.length - 3, 5) : 0;
        var awardRows = Math.ceil(Math.min(awards.length, 4) / 2);
        var H = 1220 + (extraRows > 0 ? 70 + extraRows * 64 : 0) + (awardRows > 0 ? 90 + awardRows * 165 : 0);

        var canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        var ctx = canvas.getContext('2d');

        // 1. Deep Neon Background
        var bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#070a13');
        bgGrad.addColorStop(0.5, '#0d1122');
        bgGrad.addColorStop(1, '#120a1f');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Ambient corner radial glows
        var g1 = ctx.createRadialGradient(140, 140, 20, 140, 140, 440);
        g1.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
        g1.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);

        var g2 = ctx.createRadialGradient(W - 120, H - 180, 20, W - 120, H - 180, 480);
        g2.addColorStop(0, 'rgba(236, 72, 153, 0.26)');
        g2.addColorStop(1, 'rgba(236, 72, 153, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);

        // Subtle decorative sparks
        for (var s = 0; s < 32; s++) {
            var sx = (s * 173 + 67) % W;
            var sy = (s * 257 + 113) % H;
            var sr = 1.5 + (s % 4);
            ctx.fillStyle = s % 2 === 0 ? 'rgba(253, 224, 71, 0.22)' : 'rgba(244, 114, 182, 0.22)';
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
        }

        // Outer neon frame
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.28)';
        ctx.lineWidth = 3;
        roundRect(ctx, 36, 36, W - 72, H - 72, 44);
        ctx.stroke();

        // 2. Top Logo & Brand Title
        drawCandleLogo(ctx, W / 2, 168, 1.15);

        var titleGrad = ctx.createLinearGradient(240, 0, W - 240, 0);
        titleGrad.addColorStop(0, '#c084fc');
        titleGrad.addColorStop(0.5, '#ec4899');
        titleGrad.addColorStop(1, '#fb7185');
        ctx.fillStyle = titleGrad;
        ctx.font = '900 62px "Plus Jakarta Sans", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('YALANCININ MUMU', W / 2, 318);

        // Subtitle pill
        var metaText = '🏆 MAÇ SONUCU  •  ' + roundCount + ' TUR  •  ' + modeLabel;
        ctx.font = '700 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
        var pillW = Math.min(W - 160, ctx.measureText(metaText).width + 76);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.45)';
        ctx.lineWidth = 2;
        roundRect(ctx, (W - pillW) / 2, 344, pillW, 52, 26);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e9d5ff';
        ctx.fillText(metaText, W / 2, 379);

        // 3. Podium (Top 3)
        var podiumTopY = 445;
        var slots = [
            { rank: 2, data: leaderboard[1], x: 84,  y: podiumTopY + 56, w: 280, h: 285, medal: '🥈', border: 'rgba(203,213,225,0.48)', fill: 'rgba(148,163,184,0.16)' },
            { rank: 1, data: leaderboard[0], x: 382, y: podiumTopY,      w: 316, h: 341, medal: '👑', border: 'rgba(251,191,36,0.75)',  fill: 'rgba(245,158,11,0.22)' },
            { rank: 3, data: leaderboard[2], x: 716, y: podiumTopY + 84, w: 280, h: 257, medal: '🥉', border: 'rgba(217,119,6,0.52)',   fill: 'rgba(180,83,9,0.16)' }
        ];

        slots.forEach(function (sl) {
            if (!sl.data) return;
            ctx.save();
            ctx.fillStyle = sl.fill;
            ctx.strokeStyle = sl.border;
            ctx.lineWidth = sl.rank === 1 ? 3.5 : 2;
            roundRect(ctx, sl.x, sl.y, sl.w, sl.h, 30);
            ctx.fill();
            ctx.stroke();

            var cx = sl.x + sl.w / 2;
            ctx.textAlign = 'center';
            ctx.font = sl.rank === 1 ? '64px "Segoe UI Emoji", sans-serif' : '50px "Segoe UI Emoji", sans-serif';
            ctx.fillText(sl.medal, cx, sl.y + (sl.rank === 1 ? 82 : 68));

            ctx.font = sl.rank === 1 ? '60px "Segoe UI Emoji", sans-serif' : '48px "Segoe UI Emoji", sans-serif';
            ctx.fillText(sl.data.emoji, cx, sl.y + (sl.rank === 1 ? 158 : 132));

            ctx.fillStyle = '#ffffff';
            ctx.font = sl.rank === 1 ? '800 36px "Plus Jakarta Sans", "Segoe UI", sans-serif' : '800 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
            ctx.fillText(fitText(ctx, sl.data.name, sl.w - 34), cx, sl.y + (sl.rank === 1 ? 222 : 184));

            // Score badge
            var scoreLabel = sl.data.score + ' PUAN';
            ctx.font = '800 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
            var sbW = ctx.measureText(scoreLabel).width + 40;
            ctx.fillStyle = sl.rank === 1 ? 'rgba(245, 158, 11, 0.28)' : 'rgba(15, 23, 42, 0.65)';
            roundRect(ctx, cx - sbW / 2, sl.y + sl.h - 72, sbW, 44, 22);
            ctx.fill();
            ctx.fillStyle = sl.rank === 1 ? '#fde047' : '#e2e8f0';
            ctx.fillText(scoreLabel, cx, sl.y + sl.h - 42);
            ctx.restore();
        });

        var cursorY = podiumTopY + 380;

        // 4. Remaining Players List (if > 3)
        if (extraRows > 0) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('DİĞER OYUNCULAR', 88, cursorY);
            cursorY += 24;

            for (var i = 3; i < 3 + extraRows; i++) {
                var p = leaderboard[i];
                ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
                ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
                ctx.lineWidth = 1.5;
                roundRect(ctx, 84, cursorY, W - 168, 52, 16);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText((i + 1) + '.', 110, cursorY + 35);

                ctx.fillStyle = '#f1f5f9';
                ctx.fillText(fitText(ctx, p.emoji + '  ' + p.name, 620), 156, cursorY + 35);

                ctx.fillStyle = '#fbbf24';
                ctx.textAlign = 'right';
                ctx.fillText(p.score + ' p', W - 112, cursorY + 35);
                cursorY += 62;
            }
            cursorY += 24;
        }

        // 5. Funny Match Awards / Unvanlar
        var shownAwards = awards.slice(0, 4);
        if (shownAwards.length > 0) {
            ctx.fillStyle = '#f472b6';
            ctx.font = '800 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🔥 GECENİN UNVANLARI 🔥', W / 2, cursorY + 12);
            cursorY += 38;

            var cardW = (W - 196) / 2;
            var cardH = 145;
            shownAwards.forEach(function (aw, idx) {
                var col = idx % 2;
                var row = Math.floor(idx / 2);
                var ax = 84 + col * (cardW + 28);
                var ay = cursorY + row * (cardH + 22);

                ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
                ctx.strokeStyle = 'rgba(236, 72, 153, 0.36)';
                ctx.lineWidth = 2;
                roundRect(ctx, ax, ay, cardW, cardH, 24);
                ctx.fill();
                ctx.stroke();

                ctx.textAlign = 'left';
                ctx.fillStyle = '#fbbf24';
                ctx.font = '800 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
                ctx.fillText(fitText(ctx, aw.icon + ' ' + aw.title, cardW - 40), ax + 22, ay + 46);

                ctx.fillStyle = '#ffffff';
                ctx.font = '800 26px "Plus Jakarta Sans", "Segoe UI", sans-serif';
                ctx.fillText(fitText(ctx, aw.playerEmoji + ' ' + aw.playerName, cardW - 40), ax + 22, ay + 86);

                ctx.fillStyle = '#94a3b8';
                ctx.font = '500 19px "Plus Jakarta Sans", "Segoe UI", sans-serif';
                ctx.fillText(fitText(ctx, aw.subtitle, cardW - 40), ax + 22, ay + 120);
            });
            cursorY += awardRows * (cardH + 22) + 20;
        }

        // 6. Signature Footer ("zayre")
        var footY = H - 150;
        var divGrad = ctx.createLinearGradient(140, 0, W - 140, 0);
        divGrad.addColorStop(0, 'rgba(139, 92, 246, 0)');
        divGrad.addColorStop(0.5, 'rgba(236, 72, 153, 0.65)');
        divGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = divGrad;
        ctx.fillRect(140, footY, W - 280, 2);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
        ctx.fillText('Yalancının Mumu  •  Parti Oyunu', W / 2, footY + 46);

        ctx.fillStyle = '#f472b6';
        ctx.font = '700 52px "Dancing Script", "Brush Script MT", cursive';
        ctx.fillText('zayre', W / 2, footY + 102);

        return canvas;
    }

    async function downloadOrShareScoreCard(options) {
        var canvas = buildScoreCardCanvas(options);
        var fileName = 'yalancinin-mumu-skor.png';

        // Try native Web Share API with file on mobile if requested
        if (options && options.tryShare && navigator.share && canvas.toBlob) {
            try {
                var blob = await new Promise(function (resolve) {
                    canvas.toBlob(resolve, 'image/png');
                });
                if (blob) {
                    var file = new File([blob], fileName, { type: 'image/png' });
                    if (navigator.canShare && navigator.canShare({ files: [file] })) {
                        await navigator.share({
                            title: 'Yalancının Mumu - Skor Kartı',
                            text: 'Yalancının Mumu maç sonucumuz! 🕯️🏆',
                            files: [file]
                        });
                        return { ok: true, method: 'share' };
                    }
                }
            } catch (err) {
                if (err && err.name === 'AbortError') return { ok: false, aborted: true };
            }
        }

        // Standard instant PNG download
        var link = document.createElement('a');
        link.download = fileName;
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return { ok: true, method: 'download' };
    }

    YM.shareCard = {
        buildCanvas: buildScoreCardCanvas,
        downloadOrShare: downloadOrShareScoreCard
    };
})(window.YM = window.YM || {});
