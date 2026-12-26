(function (YM) {
    'use strict';

    var CUSTOM_ICONS = ['✨', '🎓', '🏠', '💼', '🎮', '🎵', '🍻', '❤️', '🔥', '😂', '🌟', '🧩'];
    var customCategories = [];

    function normalizeWordEntry(raw, fallbackHint) {
        var word = String((raw && raw.word) || '').trim().slice(0, 48);
        if (!word) return null;
        var easy = String((raw && raw.easy) || '').trim().slice(0, 48) || fallbackHint || 'Genel';
        var medium = String((raw && raw.medium) || '').trim().slice(0, 48) || easy;
        var hard = String((raw && raw.hard) || '').trim().slice(0, 48) || medium;
        var ultra = String((raw && raw.ultra) || '').trim().slice(0, 48) || hard;
        return { word: word, easy: easy, medium: medium, hard: hard, ultra: ultra };
    }

    function syncToRegistry() {
        // Remove stale custom categories first
        YM.getCustomCategoryIds().forEach(function (id) {
            YM.unregisterCategory(id);
        });
        // Register current list
        customCategories.forEach(function (cat) {
            YM.registerCategory(cat.id, {
                name: cat.name,
                icon: cat.icon || '✨',
                isNsfw: false,
                isCustom: true,
                words: cat.words
            });
        });
    }

    function persist() {
        YM.storage.saveCustomCategories(customCategories);
        syncToRegistry();
    }

    function init() {
        var saved = YM.storage.loadCustomCategories();
        customCategories = saved
            .filter(function (c) { return c && c.id && c.name && Array.isArray(c.words); })
            .map(function (c) {
                var cleanWords = [];
                c.words.forEach(function (w) {
                    var norm = normalizeWordEntry(w, c.name);
                    if (norm) cleanWords.push(norm);
                });
                return {
                    id: String(c.id),
                    name: String(c.name).trim().slice(0, 32),
                    icon: String(c.icon || '✨'),
                    words: cleanWords
                };
            });
        syncToRegistry();
    }

    function findCategory(catId) {
        for (var i = 0; i < customCategories.length; i++) {
            if (customCategories[i].id === catId) return customCategories[i];
        }
        return null;
    }

    function createCategory(rawName, icon) {
        var name = String(rawName || '').trim().slice(0, 32);
        if (!name) return { ok: false, message: 'Lütfen bir kategori adı yazın.' };

        var lower = name.toLocaleLowerCase('tr-TR');
        var exists = customCategories.some(function (c) {
            return c.name.toLocaleLowerCase('tr-TR') === lower;
        });
        if (exists) return { ok: false, message: 'Bu isimde bir özel kategori zaten var!' };

        var cat = {
            id: 'custom_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            name: name,
            icon: icon || '✨',
            words: []
        };
        customCategories.push(cat);
        persist();
        return { ok: true, category: cat };
    }

    function updateCategory(catId, rawName, icon) {
        var cat = findCategory(catId);
        if (!cat) return { ok: false, message: 'Kategori bulunamadı.' };
        var name = String(rawName || '').trim().slice(0, 32);
        if (!name) return { ok: false, message: 'Kategori adı boş olamaz.' };

        var lower = name.toLocaleLowerCase('tr-TR');
        var exists = customCategories.some(function (c) {
            return c.id !== catId && c.name.toLocaleLowerCase('tr-TR') === lower;
        });
        if (exists) return { ok: false, message: 'Bu isimde başka bir özel kategori var!' };

        cat.name = name;
        if (icon) cat.icon = icon;
        persist();
        return { ok: true, category: cat };
    }

    function deleteCategory(catId) {
        var idx = customCategories.findIndex(function (c) { return c.id === catId; });
        if (idx === -1) return false;
        customCategories.splice(idx, 1);
        persist();
        return true;
    }

    function addWord(catId, rawEntry) {
        var cat = findCategory(catId);
        if (!cat) return { ok: false, message: 'Kategori bulunamadı.' };
        var norm = normalizeWordEntry(rawEntry, cat.name);
        if (!norm) return { ok: false, message: 'Lütfen bir kelime yazın.' };

        var lower = norm.word.toLocaleLowerCase('tr-TR');
        var dup = cat.words.some(function (w) {
            return w.word.toLocaleLowerCase('tr-TR') === lower;
        });
        if (dup) return { ok: false, message: 'Bu kelime bu kategoride zaten var!' };

        cat.words.push(norm);
        persist();
        return { ok: true, entry: norm };
    }

    function updateWord(catId, wordIdx, rawEntry) {
        var cat = findCategory(catId);
        if (!cat || wordIdx < 0 || wordIdx >= cat.words.length) {
            return { ok: false, message: 'Kelime bulunamadı.' };
        }
        var norm = normalizeWordEntry(rawEntry, cat.name);
        if (!norm) return { ok: false, message: 'Kelime adı boş olamaz.' };

        var lower = norm.word.toLocaleLowerCase('tr-TR');
        var dup = cat.words.some(function (w, i) {
            return i !== wordIdx && w.word.toLocaleLowerCase('tr-TR') === lower;
        });
        if (dup) return { ok: false, message: 'Bu kelime kategoride zaten mevcut!' };

        cat.words[wordIdx] = norm;
        persist();
        return { ok: true, entry: norm };
    }

    function deleteWord(catId, wordIdx) {
        var cat = findCategory(catId);
        if (!cat || wordIdx < 0 || wordIdx >= cat.words.length) return false;
        cat.words.splice(wordIdx, 1);
        persist();
        return true;
    }

    function exportPack(catId) {
        var cat = findCategory(catId);
        if (!cat) return null;
        var payload = {
            v: 1,
            name: cat.name,
            icon: cat.icon,
            words: cat.words
        };
        return JSON.stringify(payload, null, 2);
    }

    function importPack(rawText) {
        var text = String(rawText || '').trim();
        if (!text) return { ok: false, message: 'Lütfen geçerli bir paket kodu/JSON yapıştırın.' };
        try {
            var parsed = JSON.parse(text);
            if (!parsed || typeof parsed.name !== 'string' || !Array.isArray(parsed.words)) {
                return { ok: false, message: 'Paket formatı geçersiz.' };
            }
            var baseName = parsed.name.trim().slice(0, 28) || 'İçe Aktarılan Paket';
            var finalName = baseName;
            var counter = 2;
            while (customCategories.some(function (c) {
                return c.name.toLocaleLowerCase('tr-TR') === finalName.toLocaleLowerCase('tr-TR');
            })) {
                finalName = baseName + ' (' + counter + ')';
                counter++;
            }

            var cleanWords = [];
            var seen = {};
            parsed.words.forEach(function (w) {
                var norm = normalizeWordEntry(w, finalName);
                if (!norm) return;
                var key = norm.word.toLocaleLowerCase('tr-TR');
                if (seen[key]) return;
                seen[key] = true;
                cleanWords.push(norm);
            });

            if (cleanWords.length === 0) {
                return { ok: false, message: 'Pakette geçerli kelime bulunamadı.' };
            }

            var cat = {
                id: 'custom_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
                name: finalName,
                icon: typeof parsed.icon === 'string' && parsed.icon ? parsed.icon : '✨',
                words: cleanWords
            };
            customCategories.push(cat);
            persist();
            return { ok: true, category: cat, count: cleanWords.length };
        } catch (err) {
            return { ok: false, message: 'JSON okunamadı. Kodu eksiksiz yapıştırdığınızdan emin olun.' };
        }
    }

    YM.studio = {
        ICONS: CUSTOM_ICONS,
        init: init,
        getAll: function () { return customCategories.slice(); },
        getById: findCategory,
        createCategory: createCategory,
        updateCategory: updateCategory,
        deleteCategory: deleteCategory,
        addWord: addWord,
        updateWord: updateWord,
        deleteWord: deleteWord,
        exportPack: exportPack,
        importPack: importPack
    };
})(window.YM = window.YM || {});
