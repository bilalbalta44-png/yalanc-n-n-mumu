(function (YM) {
    'use strict';

    YM.categories = {};
    YM.categoryOrder = [];

    YM.registerCategory = function (id, data) {
        if (!id || !data || !Array.isArray(data.words)) return;
        YM.categories[id] = {
            id: id,
            name: data.name,
            icon: data.icon || '✨',
            isNsfw: Boolean(data.isNsfw),
            isCustom: Boolean(data.isCustom),
            words: data.words
        };
        if (YM.categoryOrder.indexOf(id) === -1) {
            YM.categoryOrder.push(id);
        }
    };

    YM.unregisterCategory = function (id) {
        if (!YM.categories[id]) return;
        delete YM.categories[id];
        YM.categoryOrder = YM.categoryOrder.filter(function (c) { return c !== id; });
    };

    YM.getAllCategoryIds = function () {
        return YM.categoryOrder.slice();
    };

    YM.getSafeCategoryIds = function () {
        return YM.categoryOrder.filter(function (id) {
            return YM.categories[id] && !YM.categories[id].isNsfw;
        });
    };

    YM.getCustomCategoryIds = function () {
        return YM.categoryOrder.filter(function (id) {
            return YM.categories[id] && YM.categories[id].isCustom;
        });
    };

    YM.getCategory = function (id) {
        return YM.categories[id] || null;
    };

    YM.getWordPool = function (categoryIds) {
        var pool = [];
        categoryIds.forEach(function (catId) {
            var cat = YM.categories[catId];
            if (!cat || !Array.isArray(cat.words)) return;
            cat.words.forEach(function (entry) {
                pool.push({
                    key: catId + '::' + entry.word.toLocaleLowerCase('tr-TR'),
                    categoryId: catId,
                    categoryName: cat.name,
                    categoryIcon: cat.icon,
                    word: entry.word,
                    easy: entry.easy,
                    medium: entry.medium,
                    hard: entry.hard,
                    ultra: entry.ultra
                });
            });
        });
        return pool;
    };
})(window.YM = window.YM || {});
