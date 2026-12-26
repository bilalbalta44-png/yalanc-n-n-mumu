(function (YM) {
    'use strict';

    var audioCtx = null;
    var muted = false;

    function getContext() {
        if (!audioCtx) {
            var AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return null;
            audioCtx = new AudioContextClass();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(function () {});
        }
        return audioCtx;
    }

    function playTone(ctx, type, freqStart, freqEnd, startOffset, duration, peakGain) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = type;
        osc.connect(gain);
        gain.connect(ctx.destination);

        var t0 = ctx.currentTime + startOffset;
        osc.frequency.setValueAtTime(freqStart, t0);
        if (freqEnd !== freqStart) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(peakGain, t0 + Math.min(0.02, duration * 0.2));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
    }

    function playWhoosh(ctx) {
        // Synthesized candle blow-out air whoosh using filtered noise
        var sampleRate = ctx.sampleRate;
        var length = Math.floor(sampleRate * 0.45);
        var buffer = ctx.createBuffer(1, length, sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / length);
        }

        var noise = ctx.createBufferSource();
        noise.buffer = buffer;

        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.42);
        filter.Q.value = 1.4;

        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.44);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
    }

    function play(type) {
        if (muted) return;
        try {
            var ctx = getContext();
            if (!ctx) return;

            if (type === 'click') {
                playTone(ctx, 'sine', 620, 230, 0, 0.055, 0.13);
            } else if (type === 'hold') {
                playTone(ctx, 'triangle', 320, 560, 0, 0.14, 0.12);
            } else if (type === 'hide') {
                playTone(ctx, 'sine', 420, 200, 0, 0.07, 0.09);
            } else if (type === 'tick') {
                playTone(ctx, 'sine', 880, 880, 0, 0.045, 0.08);
            } else if (type === 'urgentTick') {
                playTone(ctx, 'triangle', 1046, 880, 0, 0.07, 0.11);
            } else if (type === 'reveal') {
                playTone(ctx, 'triangle', 300, 780, 0, 0.28, 0.16);
            } else if (type === 'buzzer') {
                playTone(ctx, 'sawtooth', 340, 140, 0, 0.55, 0.2);
            } else if (type === 'blowout') {
                playWhoosh(ctx);
                playTone(ctx, 'sine', 523.25, 523.25, 0.16, 0.16, 0.15);
                playTone(ctx, 'sine', 659.25, 659.25, 0.30, 0.16, 0.16);
                playTone(ctx, 'sine', 783.99, 783.99, 0.44, 0.28, 0.18);
                playTone(ctx, 'triangle', 1046.5, 1046.5, 0.56, 0.38, 0.15);
            } else if (type === 'flare') {
                playTone(ctx, 'sawtooth', 220, 110, 0, 0.5, 0.16);
                playTone(ctx, 'triangle', 277.18, 138.59, 0.08, 0.52, 0.14);
                playTone(ctx, 'sine', 164.81, 82.41, 0.16, 0.55, 0.18);
            } else if (type === 'paranoia') {
                playTone(ctx, 'sine', 440, 440, 0, 0.22, 0.13);
                playTone(ctx, 'sine', 622.25, 622.25, 0.15, 0.25, 0.13);
                playTone(ctx, 'triangle', 311.13, 293.66, 0.32, 0.4, 0.15);
            } else if (type === 'win') {
                playTone(ctx, 'sine', 523.25, 523.25, 0, 0.16, 0.16);
                playTone(ctx, 'sine', 659.25, 659.25, 0.13, 0.16, 0.16);
                playTone(ctx, 'sine', 783.99, 783.99, 0.26, 0.28, 0.18);
            } else if (type === 'podium') {
                var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
                notes.forEach(function (n, idx) {
                    playTone(ctx, 'triangle', n, n, idx * 0.11, 0.36, 0.15);
                });
            }
        } catch (err) {
            // Silently ignore Web Audio restrictions
        }
    }

    function vibrate(pattern) {
        if (muted) return;
        try {
            if (navigator && typeof navigator.vibrate === 'function') {
                navigator.vibrate(pattern || [40]);
            }
        } catch (err) {
            // Ignore unsupported vibration
        }
    }

    YM.audio = {
        play: play,
        vibrate: vibrate,
        isMuted: function () { return muted; },
        setMuted: function (value) { muted = Boolean(value); },
        toggleMute: function () {
            muted = !muted;
            if (!muted) play('click');
            return muted;
        }
    };
})(window.YM = window.YM || {});
