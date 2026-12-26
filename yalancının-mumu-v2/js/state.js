(function (YM) {
    'use strict';

    var AVATAR_EMOJIS = [
        '🦊', '🕵️‍♂️', '🎭', '🤡', '🦄', '🐲', '🍕', '🚀',
        '🥷', '🦁', '🦉', '👽', '🤖', '🎃', '🎩', '👑'
    ];

    var DIFFICULTY_CONFIG = {
        1: { key: 'easy',   label: 'Kolay',        pillClass: 'pill pill--emerald', isPure: false },
        2: { key: 'medium', label: 'Orta',         pillClass: 'pill pill--amber',   isPure: false },
        3: { key: 'hard',   label: 'Zor',          pillClass: 'pill pill--rose',    isPure: false },
        4: { key: 'ultra',  label: 'Ultra Zor 🔥', pillClass: 'pill pill--ultra',   isPure: false },
        5: { key: 'pure',   label: 'Saf Mod 💀',   pillClass: 'pill pill--pure',    isPure: true }
    };

    var MATCH_MODES = {
        'free':      { label: 'Serbest Oyun',       type: 'free',   target: 0 },
        'rounds-3':  { label: '3 Turluk Maç',       type: 'rounds', target: 3 },
        'rounds-5':  { label: '5 Turluk Maç',       type: 'rounds', target: 5 },
        'rounds-7':  { label: '7 Turluk Maç',       type: 'rounds', target: 7 },
        'points-10': { label: '10 Puan Hedefi 🏆',  type: 'points', target: 10 }
    };

    var VALID_TIMERS = [1, 2, 3, 5];
    var MIN_PLAYERS = 3;
    var MAX_PLAYERS = 16;
    var MAX_NAME_LENGTH = 24;
    var NO_FAKER_VOTE = -1;
    var RUNOFF_SECONDS = 20;
    var LAST_CHANCE_SECONDS = 20;

    var state = {
        players: [],
        selectedCategories: [],
        difficulty: 1,
        timerMinutes: 2,
        showCategoryHint: true,
        paranoiaMode: false,
        holdToReveal: true,
        matchMode: 'free',

        // Match progress
        roundNumber: 0,
        lastRoundDeltas: {},

        // Round state
        phase: 'lobby', // lobby | studio | pass-role | reveal | timer | pass-vote | voting | runoff-defense | last-chance | result | podium
        roundTwist: 'normal', // normal | all-innocent | all-faker
        currentPlayerIndex: 0,
        hasRevealedCurrent: false,
        fakerIndex: -1,
        lastFakerIndex: -1,
        starterPlayerIndex: 0,
        selectedWordObj: null,

        // Timer state
        timerSeconds: 120,
        timerPaused: false,

        // Voting & Runoff state
        votes: {},
        voterChoices: {}, // voterIdx -> targetIdx (for accurate per-player scoring)
        currentVoterIndex: 0,
        isRunoffRound: false,
        runoffCandidates: [], // array of candidate indices (or NO_FAKER_VOTE)
        runoffSeconds: RUNOFF_SECONDS,

        // Last Chance state
        lastChanceChoices: [],
        lastChanceSeconds: LAST_CHANCE_SECONDS,
        lastChanceGuess: null,
        lastChanceSuccess: false,

        // Used words across rounds (by categoryId::word)
        usedWordKeys: new Set()
    };

    function persist() {
        YM.storage.saveSettings({
            players: state.players.map(function (p) {
                return { name: p.name, emoji: p.emoji, score: p.score || 0 };
            }),
            selectedCategories: state.selectedCategories,
            difficulty: state.difficulty,
            timerMinutes: state.timerMinutes,
            showCategoryHint: state.showCategoryHint,
            paranoiaMode: state.paranoiaMode,
            holdToReveal: state.holdToReveal,
            matchMode: state.matchMode,
            muted: YM.audio.isMuted()
        });
    }

    function ensureValidSelectedCategories() {
        state.selectedCategories = state.selectedCategories.filter(function (id) {
            return Boolean(YM.getCategory(id));
        });
        if (state.selectedCategories.length === 0) {
            var safe = YM.getSafeCategoryIds();
            state.selectedCategories = safe.length ? [safe[0]] : YM.getAllCategoryIds().slice(0, 1);
        }
    }

    function init() {
        var safeIds = YM.getSafeCategoryIds();
        var allIds = YM.getAllCategoryIds();
        var saved = YM.storage.loadSettings();

        state.selectedCategories = safeIds.length ? safeIds : allIds;

        if (saved) {
            if (Array.isArray(saved.players)) {
                state.players = saved.players
                    .filter(function (p) { return p && typeof p.name === 'string' && p.name.trim(); })
                    .slice(0, MAX_PLAYERS)
                    .map(function (p) {
                        return {
                            name: p.name.trim().slice(0, MAX_NAME_LENGTH),
                            emoji: typeof p.emoji === 'string' && p.emoji ? p.emoji : AVATAR_EMOJIS[0],
                            score: typeof p.score === 'number' && p.score >= 0 ? p.score : 0
                        };
                    });
            }

            if (Array.isArray(saved.selectedCategories)) {
                var validSavedCats = saved.selectedCategories.filter(function (id) {
                    return Boolean(YM.getCategory(id));
                });
                if (validSavedCats.length > 0) {
                    state.selectedCategories = validSavedCats;
                }
            }

            if (DIFFICULTY_CONFIG[saved.difficulty]) {
                state.difficulty = Number(saved.difficulty);
            }

            if (VALID_TIMERS.indexOf(Number(saved.timerMinutes)) !== -1) {
                state.timerMinutes = Number(saved.timerMinutes);
            }

            if (typeof saved.showCategoryHint === 'boolean') {
                state.showCategoryHint = saved.showCategoryHint;
            }

            if (typeof saved.paranoiaMode === 'boolean') {
                state.paranoiaMode = saved.paranoiaMode;
            }

            if (typeof saved.holdToReveal === 'boolean') {
                state.holdToReveal = saved.holdToReveal;
            }

            if (saved.matchMode && MATCH_MODES[saved.matchMode]) {
                state.matchMode = saved.matchMode;
            }

            if (typeof saved.muted === 'boolean') {
                YM.audio.setMuted(saved.muted);
            }
        }
        ensureValidSelectedCategories();
    }

    function pickEmoji() {
        var used = state.players.map(function (p) { return p.emoji; });
        var unused = AVATAR_EMOJIS.filter(function (e) { return used.indexOf(e) === -1; });
        var source = unused.length > 0 ? unused : AVATAR_EMOJIS;
        return source[Math.floor(Math.random() * source.length)];
    }

    function addPlayer(rawName) {
        var name = String(rawName || '').trim();
        if (!name) return { ok: false, reason: 'empty' };

        if (state.players.length >= MAX_PLAYERS) {
            return { ok: false, reason: 'limit', message: 'En fazla ' + MAX_PLAYERS + ' oyuncu eklenebilir.' };
        }

        if (name.length > MAX_NAME_LENGTH) {
            name = name.slice(0, MAX_NAME_LENGTH).trim();
        }

        var normalized = name.toLocaleLowerCase('tr-TR');
        var exists = state.players.some(function (p) {
            return p.name.toLocaleLowerCase('tr-TR') === normalized;
        });

        if (exists) {
            return { ok: false, reason: 'duplicate', message: 'Bu isimde bir oyuncu zaten var!' };
        }

        state.players.push({ name: name, emoji: pickEmoji(), score: 0 });
        persist();
        return { ok: true };
    }

    function removePlayer(idx) {
        if (idx < 0 || idx >= state.players.length) return;
        state.players.splice(idx, 1);
        state.lastFakerIndex = -1;
        persist();
    }

    function clearPlayers() {
        state.players = [];
        state.lastFakerIndex = -1;
        state.roundNumber = 0;
        persist();
    }

    function resetMatchScores() {
        state.players.forEach(function (p) { p.score = 0; });
        state.roundNumber = 0;
        state.lastRoundDeltas = {};
        persist();
    }

    function toggleCategory(catId) {
        if (!YM.getCategory(catId)) return { ok: false };
        var idx = state.selectedCategories.indexOf(catId);
        if (idx !== -1) {
            if (state.selectedCategories.length === 1) {
                return { ok: false, message: 'En az 1 kategori seçili olmalıdır!' };
            }
            state.selectedCategories.splice(idx, 1);
        } else {
            state.selectedCategories.push(catId);
        }
        persist();
        return { ok: true };
    }

    function selectCategoryIfPresent(catId) {
        if (!YM.getCategory(catId)) return;
        if (state.selectedCategories.indexOf(catId) === -1) {
            state.selectedCategories.push(catId);
            persist();
        }
    }

    function toggleSafeCategories() {
        var safeIds = YM.getSafeCategoryIds();
        var allSafeSelected = safeIds.every(function (id) {
            return state.selectedCategories.indexOf(id) !== -1;
        });

        if (allSafeSelected) {
            var keepNsfw = state.selectedCategories.indexOf('nsfw') !== -1;
            state.selectedCategories = keepNsfw ? [safeIds[0], 'nsfw'] : [safeIds[0]];
        } else {
            var hasNsfw = state.selectedCategories.indexOf('nsfw') !== -1;
            state.selectedCategories = hasNsfw ? safeIds.concat(['nsfw']) : safeIds.slice();
        }
        persist();
    }

    function setDifficulty(level) {
        var num = Number(level);
        if (!DIFFICULTY_CONFIG[num]) return;
        state.difficulty = num;
        persist();
    }

    function setTimerMinutes(mins) {
        var num = Number(mins);
        if (VALID_TIMERS.indexOf(num) === -1) return;
        state.timerMinutes = num;
        persist();
    }

    function setShowCategoryHint(enabled) {
        state.showCategoryHint = Boolean(enabled);
        persist();
    }

    function setParanoiaMode(enabled) {
        state.paranoiaMode = Boolean(enabled);
        persist();
    }

    function setHoldToReveal(enabled) {
        state.holdToReveal = Boolean(enabled);
        persist();
    }

    function setMatchMode(mode) {
        if (!MATCH_MODES[mode]) return;
        state.matchMode = mode;
        persist();
    }

    function shuffle(arr) {
        var copy = arr.slice();
        for (var i = copy.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function startRound(options) {
        var opts = options || {};
        ensureValidSelectedCategories();

        if (state.players.length < MIN_PLAYERS) {
            return { ok: false, message: 'Oyunu başlatmak için en az ' + MIN_PLAYERS + ' oyuncu gereklidir.' };
        }

        var pool = YM.getWordPool(state.selectedCategories);
        if (pool.length === 0) {
            return { ok: false, message: 'Seçili kategorilerde hiç kelime yok! Lütfen dolu bir kategori seçin veya kelime ekleyin.' };
        }

        if (opts.freshMatch) {
            resetMatchScores();
        }

        state.roundNumber++;
        state.lastRoundDeltas = {};

        // Determine round twist if Paranoia Mode is active
        state.roundTwist = 'normal';
        if (state.paranoiaMode) {
            var roll = typeof opts.forceTwist === 'string' ? -1 : Math.random();
            if (opts.forceTwist) {
                state.roundTwist = opts.forceTwist;
            } else if (roll < 0.08) {
                state.roundTwist = 'all-innocent';
            } else if (roll < 0.15) {
                state.roundTwist = 'all-faker';
            }
        }

        // Faker assignment
        if (state.roundTwist === 'normal') {
            var newFaker = Math.floor(Math.random() * state.players.length);
            if (state.players.length > 2 && newFaker === state.lastFakerIndex && Math.random() > 0.1) {
                newFaker = (newFaker + 1) % state.players.length;
            }
            state.fakerIndex = newFaker;
            state.lastFakerIndex = newFaker;
        } else {
            state.fakerIndex = -1;
        }

        // Random starting speaker
        state.starterPlayerIndex = Math.floor(Math.random() * state.players.length);

        // Pick unused word
        var available = pool.filter(function (item) {
            return !state.usedWordKeys.has(item.key);
        });
        if (available.length === 0) {
            state.usedWordKeys.clear();
            available = pool;
        }

        var picked = available[Math.floor(Math.random() * available.length)];
        state.usedWordKeys.add(picked.key);
        state.selectedWordObj = picked;

        state.currentPlayerIndex = 0;
        state.hasRevealedCurrent = false;
        state.timerSeconds = state.timerMinutes * 60;
        state.timerPaused = false;

        resetVoteBucket(false, []);
        state.lastChanceChoices = [];
        state.lastChanceSeconds = LAST_CHANCE_SECONDS;
        state.lastChanceGuess = null;
        state.lastChanceSuccess = false;
        state.phase = 'pass-role';

        return { ok: true };
    }

    function resetVoteBucket(isRunoff, candidateIds) {
        state.isRunoffRound = Boolean(isRunoff);
        state.runoffCandidates = Array.isArray(candidateIds) ? candidateIds.slice() : [];
        state.votes = {};
        state.voterChoices = {};
        state.players.forEach(function (_, idx) {
            state.votes[idx] = 0;
        });
        if (state.paranoiaMode) {
            state.votes[NO_FAKER_VOTE] = 0;
        }
        state.currentVoterIndex = 0;
    }

    function isPlayerFaker(playerIdx) {
        if (state.roundTwist === 'all-faker') return true;
        if (state.roundTwist === 'all-innocent') return false;
        return playerIdx === state.fakerIndex;
    }

    function isPureMode() {
        var cfg = DIFFICULTY_CONFIG[state.difficulty] || DIFFICULTY_CONFIG[1];
        return Boolean(cfg.isPure);
    }

    function getCurrentHint() {
        if (isPureMode()) return null;
        if (!state.selectedWordObj) return '';
        var cfg = DIFFICULTY_CONFIG[state.difficulty] || DIFFICULTY_CONFIG[1];
        return state.selectedWordObj[cfg.key] || state.selectedWordObj.easy || '';
    }

    function getVotableTargets(voterIdx) {
        var targets = [];
        if (state.isRunoffRound) {
            state.runoffCandidates.forEach(function (candId) {
                if (candId === voterIdx) return;
                targets.push(candId);
            });
            // Safety fallback if somehow a voter had 0 options
            if (targets.length === 0) {
                state.runoffCandidates.forEach(function (candId) { targets.push(candId); });
            }
            return targets;
        }

        state.players.forEach(function (_, idx) {
            if (idx !== voterIdx) targets.push(idx);
        });
        if (state.paranoiaMode) {
            targets.push(NO_FAKER_VOTE);
        }
        return targets;
    }

    function castVote(targetId) {
        var allowed = getVotableTargets(state.currentVoterIndex);
        if (allowed.indexOf(targetId) === -1) return false;
        state.votes[targetId] = (state.votes[targetId] || 0) + 1;
        state.voterChoices[state.currentVoterIndex] = targetId;
        state.currentVoterIndex++;
        return true;
    }

    function buildVoteBreakdown() {
        var keys = state.isRunoffRound
            ? state.runoffCandidates.slice()
            : state.players.map(function (_, idx) { return idx; }).concat(state.paranoiaMode ? [NO_FAKER_VOTE] : []);

        var maxVotes = -1;
        var accusedIndices = [];

        keys.forEach(function (id) {
            var count = state.votes[id] || 0;
            if (count > maxVotes) {
                maxVotes = count;
                accusedIndices = [id];
            } else if (count === maxVotes) {
                accusedIndices.push(id);
            }
        });

        var breakdown = keys.map(function (id) {
            var count = state.votes[id] || 0;
            if (id === NO_FAKER_VOTE) {
                return {
                    index: NO_FAKER_VOTE,
                    isNoFakerOption: true,
                    player: { name: 'Kimse Sahtekar Değil', emoji: '🕊️' },
                    count: count,
                    isFaker: false,
                    isTop: count === maxVotes && maxVotes > 0
                };
            }
            return {
                index: id,
                isNoFakerOption: false,
                player: state.players[id],
                count: count,
                isFaker: isPlayerFaker(id),
                isTop: count === maxVotes && maxVotes > 0
            };
        }).sort(function (a, b) {
            return b.count - a.count;
        });

        return {
            maxVotes: maxVotes,
            totalVotes: state.players.length,
            accusedIndices: accusedIndices,
            breakdown: breakdown
        };
    }

    function evaluateVoteAfterBallots() {
        var tally = buildVoteBreakdown();

        // Special twist: ALL FAKER -> always resolves immediately with chaos reveal!
        if (state.roundTwist === 'all-faker') {
            return {
                nextAction: 'resolve',
                outcome: 'paranoia-all-faker',
                tally: tally
            };
        }

        // Tie check -> trigger Runoff Defense if this was the 1st voting round
        if (tally.accusedIndices.length > 1) {
            if (!state.isRunoffRound) {
                return {
                    nextAction: 'runoff',
                    tiedIndices: tally.accusedIndices.slice(),
                    tally: tally
                };
            }
            // Still tied after 2nd vote
            if (state.roundTwist === 'all-innocent') {
                return {
                    nextAction: 'resolve',
                    outcome: 'paranoia-innocent-fail',
                    tally: tally
                };
            }
            return {
                nextAction: 'resolve',
                outcome: 'tie',
                tally: tally
            };
        }

        var topId = tally.accusedIndices[0];

        // Special twist: ALL INNOCENT
        if (state.roundTwist === 'all-innocent') {
            return {
                nextAction: 'resolve',
                outcome: topId === NO_FAKER_VOTE ? 'paranoia-innocent-win' : 'paranoia-innocent-fail',
                tally: tally
            };
        }

        // Normal round: Innocents caught the faker -> trigger LAST CHANCE!
        if (topId === state.fakerIndex) {
            prepareLastChanceChoices();
            return {
                nextAction: 'last-chance',
                tally: tally
            };
        }

        // Normal round: Wrong person (or "No Faker") chosen -> Faker wins!
        return {
            nextAction: 'resolve',
            outcome: 'faker',
            tally: tally
        };
    }

    function prepareLastChanceChoices() {
        var target = state.selectedWordObj;
        var sameCat = YM.getCategory(target.categoryId);
        var decoys = [];
        var seen = {};
        seen[target.word.toLocaleLowerCase('tr-TR')] = true;

        if (sameCat && Array.isArray(sameCat.words)) {
            shuffle(sameCat.words).forEach(function (w) {
                if (decoys.length >= 5) return;
                var k = w.word.toLocaleLowerCase('tr-TR');
                if (!seen[k]) {
                    seen[k] = true;
                    decoys.push(w.word);
                }
            });
        }

        // If custom category has fewer than 6 words, top up from selected pool
        if (decoys.length < 5) {
            shuffle(YM.getWordPool(state.selectedCategories)).forEach(function (w) {
                if (decoys.length >= 5) return;
                var k = w.word.toLocaleLowerCase('tr-TR');
                if (!seen[k]) {
                    seen[k] = true;
                    decoys.push(w.word);
                }
            });
        }

        state.lastChanceChoices = decoys.length >= 3
            ? shuffle([target.word].concat(decoys))
            : []; // Empty array triggers free-text input fallback
        state.lastChanceSeconds = LAST_CHANCE_SECONDS;
        state.lastChanceGuess = null;
        state.lastChanceSuccess = false;
    }

    function submitLastChanceGuess(guessWord) {
        var cleanGuess = String(guessWord || '').trim();
        state.lastChanceGuess = cleanGuess;
        var realWord = state.selectedWordObj ? state.selectedWordObj.word : '';
        var isCorrect = cleanGuess.length > 0 &&
            cleanGuess.toLocaleLowerCase('tr-TR') === realWord.toLocaleLowerCase('tr-TR');
        state.lastChanceSuccess = isCorrect;
        return {
            isCorrect: isCorrect,
            outcome: isCorrect ? 'faker-steal' : 'innocents'
        };
    }

    function awardScores(outcome, tally) {
        var deltas = {};
        state.players.forEach(function (_, idx) { deltas[idx] = 0; });

        if (outcome === 'innocents') {
            state.players.forEach(function (_, idx) {
                if (idx === state.fakerIndex) return;
                var votedFaker = state.voterChoices[idx] === state.fakerIndex;
                deltas[idx] = votedFaker ? 2 : 1;
            });
        } else if (outcome === 'faker-steal') {
            if (state.fakerIndex >= 0) deltas[state.fakerIndex] = 2;
            state.players.forEach(function (_, idx) {
                if (idx === state.fakerIndex) return;
                if (state.voterChoices[idx] === state.fakerIndex) {
                    deltas[idx] = 1;
                }
            });
        } else if (outcome === 'faker' || outcome === 'tie') {
            if (state.fakerIndex >= 0) deltas[state.fakerIndex] = 3;
        } else if (outcome === 'paranoia-innocent-win') {
            state.players.forEach(function (_, idx) {
                deltas[idx] = state.voterChoices[idx] === NO_FAKER_VOTE ? 2 : 1;
            });
        } else if (outcome === 'paranoia-all-faker') {
            // Least-voted bluffer(s) earn +2!
            var minVotes = Infinity;
            state.players.forEach(function (_, idx) {
                var c = state.votes[idx] || 0;
                if (c < minVotes) minVotes = c;
            });
            state.players.forEach(function (_, idx) {
                if ((state.votes[idx] || 0) === minVotes) {
                    deltas[idx] = 2;
                }
            });
        }

        state.players.forEach(function (player, idx) {
            player.score = (player.score || 0) + (deltas[idx] || 0);
        });
        state.lastRoundDeltas = deltas;
        persist();
        return deltas;
    }

    function isMatchComplete() {
        var cfg = MATCH_MODES[state.matchMode] || MATCH_MODES.free;
        if (cfg.type === 'rounds') {
            return state.roundNumber >= cfg.target;
        }
        if (cfg.type === 'points') {
            return state.players.some(function (p) { return (p.score || 0) >= cfg.target; });
        }
        return false;
    }

    function getLeaderboard() {
        return state.players
            .map(function (player, idx) {
                return {
                    index: idx,
                    name: player.name,
                    emoji: player.emoji,
                    score: player.score || 0,
                    delta: state.lastRoundDeltas[idx] || 0
                };
            })
            .sort(function (a, b) {
                return b.score - a.score;
            });
    }

    YM.constants = {
        DIFFICULTY_CONFIG: DIFFICULTY_CONFIG,
        MATCH_MODES: MATCH_MODES,
        MIN_PLAYERS: MIN_PLAYERS,
        MAX_PLAYERS: MAX_PLAYERS,
        MAX_NAME_LENGTH: MAX_NAME_LENGTH,
        NO_FAKER_VOTE: NO_FAKER_VOTE,
        RUNOFF_SECONDS: RUNOFF_SECONDS,
        LAST_CHANCE_SECONDS: LAST_CHANCE_SECONDS
    };

    YM.state = state;
    YM.game = {
        init: init,
        persist: persist,
        ensureValidSelectedCategories: ensureValidSelectedCategories,
        addPlayer: addPlayer,
        removePlayer: removePlayer,
        clearPlayers: clearPlayers,
        resetMatchScores: resetMatchScores,
        toggleCategory: toggleCategory,
        selectCategoryIfPresent: selectCategoryIfPresent,
        toggleSafeCategories: toggleSafeCategories,
        setDifficulty: setDifficulty,
        setTimerMinutes: setTimerMinutes,
        setShowCategoryHint: setShowCategoryHint,
        setParanoiaMode: setParanoiaMode,
        setHoldToReveal: setHoldToReveal,
        setMatchMode: setMatchMode,
        startRound: startRound,
        resetVoteBucket: resetVoteBucket,
        isPlayerFaker: isPlayerFaker,
        isPureMode: isPureMode,
        getCurrentHint: getCurrentHint,
        getVotableTargets: getVotableTargets,
        castVote: castVote,
        buildVoteBreakdown: buildVoteBreakdown,
        evaluateVoteAfterBallots: evaluateVoteAfterBallots,
        submitLastChanceGuess: submitLastChanceGuess,
        awardScores: awardScores,
        isMatchComplete: isMatchComplete,
        getLeaderboard: getLeaderboard
    };
})(window.YM = window.YM || {});
