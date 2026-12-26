(function (YM) {
    'use strict';

    var SETTINGS_KEY = 'yalancinin_mumu_settings_v3';
    var CUSTOM_CATS_KEY = 'yalancinin_mumu_custom_cats_v1';

    function safeRead(key) {
        try {
            var raw = window.localStorage.getItem(key);
            if (!raw) return null;
            return JSON.parse(raw);
        } catch (err) {
            return null;
        }
    }

    function safeWrite(key, payload) {
        try {
            window.localStorage.setItem(key, JSON.stringify(payload));
            return true;
        } catch (err) {
            return false;
        }
    }

    YM.storage = {
        loadSettings: function () {
            var data = safeRead(SETTINGS_KEY);
            // Graceful fallback from v2 if present
            if (!data) {
                data = safeRead('yalancinin_mumu_settings_v2');
            }
            return data && typeof data === 'object' ? data : null;
        },
        saveSettings: function (payload) {
            return safeWrite(SETTINGS_KEY, payload);
        },
        loadCustomCategories: function () {
            var data = safeRead(CUSTOM_CATS_KEY);
            return Array.isArray(data) ? data : [];
        },
        saveCustomCategories: function (list) {
            return safeWrite(CUSTOM_CATS_KEY, Array.isArray(list) ? list : []);
        }
    };
})(window.YM = window.YM || {});
