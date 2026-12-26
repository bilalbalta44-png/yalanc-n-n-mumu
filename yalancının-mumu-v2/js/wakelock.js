(function (YM) {
    'use strict';

    var wakeLockSentinel = null;
    var shouldHoldLock = false;
    var deferredInstallPrompt = null;

    async function requestWakeLock() {
        shouldHoldLock = true;
        if (!('wakeLock' in navigator) || !navigator.wakeLock) return false;
        try {
            if (wakeLockSentinel && !wakeLockSentinel.released) return true;
            wakeLockSentinel = await navigator.wakeLock.request('screen');
            wakeLockSentinel.addEventListener('release', function () {
                wakeLockSentinel = null;
            });
            return true;
        } catch (err) {
            return false;
        }
    }

    async function releaseWakeLock() {
        shouldHoldLock = false;
        if (!wakeLockSentinel) return;
        try {
            await wakeLockSentinel.release();
        } catch (err) {
            // Ignore release errors
        } finally {
            wakeLockSentinel = null;
        }
    }

    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && shouldHoldLock) {
            requestWakeLock();
        }
    });

    function registerServiceWorker() {
        // Only register over http/https (never on file:// to avoid console errors)
        if (!('serviceWorker' in navigator)) return;
        if (window.location.protocol !== 'https:' && window.location.protocol !== 'http:') return;

        window.addEventListener('load', function () {
            navigator.serviceWorker.register('./sw.js').catch(function () {
                // Non-critical offline cache failure
            });
        });
    }

    function initInstallPrompt(onInstallAvailable) {
        window.addEventListener('beforeinstallprompt', function (e) {
            e.preventDefault();
            deferredInstallPrompt = e;
            if (typeof onInstallAvailable === 'function') {
                onInstallAvailable(true);
            }
        });

        window.addEventListener('appinstalled', function () {
            deferredInstallPrompt = null;
            if (typeof onInstallAvailable === 'function') {
                onInstallAvailable(false);
            }
        });
    }

    async function triggerInstall() {
        if (!deferredInstallPrompt) return false;
        deferredInstallPrompt.prompt();
        var result = await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        return result && result.outcome === 'accepted';
    }

    YM.pwa = {
        requestWakeLock: requestWakeLock,
        releaseWakeLock: releaseWakeLock,
        registerServiceWorker: registerServiceWorker,
        initInstallPrompt: initInstallPrompt,
        triggerInstall: triggerInstall,
        canInstall: function () { return Boolean(deferredInstallPrompt); }
    };
})(window.YM = window.YM || {});
