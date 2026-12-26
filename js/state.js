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
        'free':      { label: 'Serbest Oyun',      type: 'free',   target: 0 },
        'rounds-3':  { label: '3 Turluk Maç',      type: 'rounds', target: 3 },
        'rounds-5':  { label: '5 Turluk Maç',      type: 'rounds', target: 5 },
        'rounds-7':  { label: '7 Turluk Maç',      type: 'rounds', target: 7 },
        'points-10': { label: '10 Puan Hedefi 🏆', type: 'points', target: 10 }
    };

    var VALID_TIMERS = [1, 2, 3, 5];
    var MIN_PLAYERS = 3;
    var MAX_PLAYERS = 16;
    var MAX_NAME_LENGTH = 24;
    var NO_FAKER_VOTE = -1;
    var RUNOFF_SECONDS = 20;
    var LAST_CHANCE_SECONDS = 20;

    function createEmptyStats() {
        return {
            correctVotes: 0,
            wrongVotes: 0,
            timesFaker: 0,
            fakerWins: 0,
            lastChanceSteals: 0,
            timesAccusedAsInnocent: 0,
            votesReceived: 0
        };
    }

    var state = {
        players: [],
        gameMode: 'word', // 'word' | 'question'
        selectedCategories: [],
        selectedQuestionPacks: [],
        difficulty: 1,
        timerMinutes: 2,
        showCategoryHint: true,
        paranoiaMode: false,
        holdToReveal: true,
        argoAwards: true,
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
        selectedQuestionObj: null,
        questionRevealed: false,

        // Timer state
        timerSeconds: 120,
        timerPaused: false,

        // Voting & Runoff state
        votes: {},
        voterChoices: {},
        currentVoterIndex: 0,
        isRunoffRound: false,
        runoffCandidates: [],
        runoffSeconds: RUNOFF_SECONDS,

        // Last Chance state
        lastChanceChoices: [],
        lastChanceSeconds: LAST_CHANCE_SECONDS,
        lastChanceGuess: null,
        lastChanceSuccess: false,

        // Used pools
        usedWordKeys: new Set(),
        usedQuestionKeys: new Set()
    };

    function persist() {
        YM.storage.saveSettings({
            players: state.players.map(function (p) {
                return { name: p.name, emoji: p.emoji, score: p.score || 0, stats: p.stats || createEmptyStats() };
            }),
            gameMode: state.gameMode,
            selectedCategories: state.selectedCategories,
            selectedQuestionPacks: state.selectedQuestionPacks,
            difficulty: state.difficulty,
            timerMinutes: state.timerMinutes,
            showCategoryHint: state.showCategoryHint,
            paranoiaMode: state.paranoiaMode,
            holdToReveal: state.holdToReveal,
            argoAwards: state.argoAwards,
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

    function ensureValidSelectedQuestionPacks() {
        state.selectedQuestionPacks = state.selectedQuestionPacks.filter(function (id) {
            return Boolean(YM.questionPacks && YM.questionPacks[id]);
        });
        if (state.selectedQuestionPacks.length === 0 && YM.getSafeQuestionPackIds) {
            state.selectedQuestionPacks = YM.getSafeQuestionPackIds();
        }
    }

    function init() {
        var safeIds = YM.getSafeCategoryIds();
        var allIds = YM.getAllCategoryIds();
        var safeQPacks = YM.getSafeQuestionPackIds ? YM.getSafeQuestionPackIds() : [];
        var saved = YM.storage.loadSettings();

        state.selectedCategories = safeIds.length ? safeIds : allIds;
        state.selectedQuestionPacks = safeQPacks.slice();

        if (saved) {
            if (Array.isArray(saved.players)) {
                state.players = saved.players
                    .filter(function (p) { return p && typeof p.name === 'string' && p.name.trim(); })
                    .slice(0, MAX_PLAYERS)
                    .map(function (p) {
                        var st = Object.assign(createEmptyStats(), (p.stats && typeof p.stats === 'object') ? p.stats : {});
                        return {
                            name: p.name.trim().slice(0, MAX_NAME_LENGTH),
                            emoji: typeof p.emoji === 'string' && p.emoji ? p.emoji : AVATAR_EMOJIS[0],
                            score: typeof p.score === 'number' && p.score >= 0 ? p.score : 0,
                            stats: st
                        };
                    });
            }

            if (saved.gameMode === 'word' || saved.gameMode === 'question') {
                state.gameMode = saved.gameMode;
            }

            if (Array.isArray(saved.selectedCategories)) {
                var validSavedCats = saved.selectedCategories.filter(function (id) {
                    return Boolean(YM.getCategory(id));
                });
                if (validSavedCats.length > 0) state.selectedCategories = validSavedCats;
            }

            if (Array.isArray(saved.selectedQuestionPacks) && YM.questionPacks) {
                var validQPacks = saved.selectedQuestionPacks.filter(function (id) {
                    return Boolean(YM.questionPacks[id]);
                });
                if (validQPacks.length > 0) state.selectedQuestionPacks = validQPacks;
            }

            if (DIFFICULTY_CONFIG[saved.difficulty]) state.difficulty = Number(saved.difficulty);
            if (VALID_TIMERS.indexOf(Number(saved.timerMinutes)) !== -1) state.timerMinutes = Number(saved.timerMinutes);
            if (typeof saved.showCategoryHint === 'boolean') state.showCategoryHint = saved.showCategoryHint;
            if (typeof saved.paranoiaMode === 'boolean') state.paranoiaMode = saved.paranoiaMode;
            if (typeof saved.holdToReveal === 'boolean') state.holdToReveal = saved.holdToReveal;
            if (typeof saved.argoAwards === 'boolean') state.argoAwards = saved.argoAwards;
            if (saved.matchMode && MATCH_MODES[saved.matchMode]) state.matchMode = saved.matchMode;
            if (typeof saved.muted === 'boolean') YM.audio.setMuted(saved.muted);
        }

        ensureValidSelectedCategories();
        ensureValidSelectedQuestionPacks();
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
        if (name.length > MAX_NAME_LENGTH) name = name.slice(0, MAX_NAME_LENGTH).trim();

        var normalized = name.toLocaleLowerCase('tr-TR');
        var exists = state.players.some(function (p) {
            return p.name.toLocaleLowerCase('tr-TR') === normalized;
        });
        if (exists) return { ok: false, reason: 'duplicate', message: 'Bu isimde bir oyuncu zaten var!' };

        state.players.push({ name: name, emoji: pickEmoji(), score: 0, stats: createEmptyStats() });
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
        state.players.forEach(function (p) {
            p.score = 0;
            p.stats = createEmptyStats();
        });
        state.roundNumber = 0;
        state.lastRoundDeltas = {};
        persist();
    }

    function setGameMode(mode) {
        if (mode !== 'word' && mode !== 'question') return;
        state.gameMode = mode;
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

    function toggleQuestionPack(packId) {
        if (!YM.questionPacks || !YM.questionPacks[packId]) return { ok: false };
        var idx = state.selectedQuestionPacks.indexOf(packId);
        if (idx !== -1) {
            if (state.selectedQuestionPacks.length === 1) {
                return { ok: false, message: 'En az 1 soru paketi seçili olmalıdır!' };
            }
            state.selectedQuestionPacks.splice(idx, 1);
        } else {
            state.selectedQuestionPacks.push(packId);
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

    function setArgoAwards(enabled) {
        state.argoAwards = Boolean(enabled);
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
        ensureValidSelectedQuestionPacks();

        if (state.players.length < MIN_PLAYERS) {
            return { ok: false, message: 'Oyunu başlatmak için en az ' + MIN_PLAYERS + ' oyuncu gereklidir.' };
        }

        if (opts.freshMatch) {
            resetMatchScores();
        }

        if (state.gameMode === 'question') {
            var qPool = YM.getQuestionPool(state.selectedQuestionPacks);
            if (qPool.length === 0) {
                return { ok: false, message: 'Seçili soru paketlerinde soru bulunamadı.' };
            }
            var availQ = qPool.filter(function (q) { return !state.usedQuestionKeys.has(q.key); });
            if (availQ.length === 0) {
                state.usedQuestionKeys.clear();
                availQ = qPool;
            }
            var pickedQ = availQ[Math.floor(Math.random() * availQ.length)];
            state.usedQuestionKeys.add(pickedQ.key);
            state.selectedQuestionObj = pickedQ;
            state.selectedWordObj = null;
            state.questionRevealed = false;
        } else {
            var pool = YM.getWordPool(state.selectedCategories);
            if (pool.length === 0) {
                return { ok: false, message: 'Seçili kategorilerde hiç kelime yok! Lütfen dolu bir kategori seçin veya kelime ekleyin.' };
            }
            var available = pool.filter(function (item) { return !state.usedWordKeys.has(item.key); });
            if (available.length === 0) {
                state.usedWordKeys.clear();
                available = pool;
            }
            var picked = available[Math.floor(Math.random() * available.length)];
            state.usedWordKeys.add(picked.key);
            state.selectedWordObj = picked;
            state.selectedQuestionObj = null;
            state.questionRevealed = false;
        }

        state.roundNumber++;
        state.lastRoundDeltas = {};

        // Determine twist if Paranoia Mode is active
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

        state.starterPlayerIndex = Math.floor(Math.random() * state.players.length);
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
        state.players.forEach(function (_, idx) { state.votes[idx] = 0; });
        if (state.paranoiaMode) state.votes[NO_FAKER_VOTE] = 0;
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
            if (targets.length === 0) {
                state.runoffCandidates.forEach(function (candId) { targets.push(candId); });
            }
            return targets;
        }

        state.players.forEach(function (_, idx) {
            if (idx !== voterIdx) targets.push(idx);
        });
        if (state.paranoiaMode) targets.push(NO_FAKER_VOTE);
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
        }).sort(function (a, b) { return b.count - a.count; });

        return {
            maxVotes: maxVotes,
            totalVotes: state.players.length,
            accusedIndices: accusedIndices,
            breakdown: breakdown
        };
    }

    function evaluateVoteAfterBallots() {
        var tally = buildVoteBreakdown();

        if (state.roundTwist === 'all-faker') {
            return { nextAction: 'resolve', outcome: 'paranoia-all-faker', tally: tally };
        }

        if (tally.accusedIndices.length > 1) {
            if (!state.isRunoffRound) {
                return { nextAction: 'runoff', tiedIndices: tally.accusedIndices.slice(), tally: tally };
            }
            if (state.roundTwist === 'all-innocent') {
                return { nextAction: 'resolve', outcome: 'paranoia-innocent-fail', tally: tally };
            }
            return { nextAction: 'resolve', outcome: 'tie', tally: tally };
        }

        var topId = tally.accusedIndices[0];

        if (state.roundTwist === 'all-innocent') {
            return {
                nextAction: 'resolve',
                outcome: topId === NO_FAKER_VOTE ? 'paranoia-innocent-win' : 'paranoia-innocent-fail',
                tally: tally
            };
        }

        if (topId === state.fakerIndex) {
            // Word Mode triggers Last Chance; Question Mode resolves directly!
            if (state.gameMode === 'word') {
                prepareLastChanceChoices();
                return { nextAction: 'last-chance', tally: tally };
            }
            return { nextAction: 'resolve', outcome: 'innocents', tally: tally };
        }

        return { nextAction: 'resolve', outcome: 'faker', tally: tally };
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

        state.lastChanceChoices = decoys.length >= 3 ? shuffle([target.word].concat(decoys)) : [];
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
        return { isCorrect: isCorrect, outcome: isCorrect ? 'faker-steal' : 'innocents' };
    }

    function awardScores(outcome, tally) {
        var deltas = {};
        state.players.forEach(function (p, idx) {
            deltas[idx] = 0;
            if (!p.stats) p.stats = createEmptyStats();
            var received = state.votes[idx] || 0;
            p.stats.votesReceived += received;
            if (isPlayerFaker(idx)) {
                p.stats.timesFaker += 1;
            } else {
                p.stats.timesAccusedAsInnocent += received;
            }
        });

        // Vote accuracy stats (normal rounds)
        if (state.roundTwist === 'normal' && state.fakerIndex >= 0) {
            state.players.forEach(function (p, idx) {
                if (idx === state.fakerIndex) return;
                if (state.voterChoices[idx] === state.fakerIndex) {
                    p.stats.correctVotes += 1;
                } else if (typeof state.voterChoices[idx] !== 'undefined') {
                    p.stats.wrongVotes += 1;
                }
            });
        }

        if (outcome === 'innocents') {
            state.players.forEach(function (_, idx) {
                if (idx === state.fakerIndex) return;
                var votedFaker = state.voterChoices[idx] === state.fakerIndex;
                deltas[idx] = votedFaker ? 2 : 1;
            });
        } else if (outcome === 'faker-steal') {
            if (state.fakerIndex >= 0) {
                deltas[state.fakerIndex] = 2;
                state.players[state.fakerIndex].stats.fakerWins += 1;
                state.players[state.fakerIndex].stats.lastChanceSteals += 1;
            }
            state.players.forEach(function (_, idx) {
                if (idx === state.fakerIndex) return;
                if (state.voterChoices[idx] === state.fakerIndex) deltas[idx] = 1;
            });
        } else if (outcome === 'faker' || outcome === 'tie') {
            if (state.fakerIndex >= 0) {
                deltas[state.fakerIndex] = 3;
                state.players[state.fakerIndex].stats.fakerWins += 1;
            }
        } else if (outcome === 'paranoia-innocent-win') {
            state.players.forEach(function (p, idx) {
                var trusted = state.voterChoices[idx] === NO_FAKER_VOTE;
                deltas[idx] = trusted ? 2 : 1;
                if (trusted) p.stats.correctVotes += 1;
            });
        } else if (outcome === 'paranoia-all-faker') {
            var minVotes = Infinity;
            state.players.forEach(function (_, idx) {
                var c = state.votes[idx] || 0;
                if (c < minVotes) minVotes = c;
            });
            state.players.forEach(function (p, idx) {
                if ((state.votes[idx] || 0) === minVotes) {
                    deltas[idx] = 2;
                    p.stats.fakerWins += 1;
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
        if (cfg.type === 'rounds') return state.roundNumber >= cfg.target;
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
                    delta: state.lastRoundDeltas[idx] || 0,
                    stats: player.stats || createEmptyStats()
                };
            })
            .sort(function (a, b) { return b.score - a.score; });
    }

    function getMatchAwards(useArgo) {
        var argo = typeof useArgo === 'boolean' ? useArgo : state.argoAwards;
        var list = getLeaderboard();
        if (list.length === 0) return [];

        var awards = [];
        var usedPlayers = {};

        function pickBest(metricFn, minVal, argoMeta, mildMeta) {
            var best = null;
            var bestVal = minVal - 1;
            // Prefer players without an award yet, then allow reuse if needed
            list.forEach(function (p) {
                var val = metricFn(p);
                if (val >= minVal && !usedPlayers[p.index] && val > bestVal) {
                    bestVal = val;
                    best = p;
                }
            });
            if (!best) {
                list.forEach(function (p) {
                    var val = metricFn(p);
                    if (val >= minVal && val > bestVal) {
                        bestVal = val;
                        best = p;
                    }
                });
            }
            if (!best) return;
            usedPlayers[best.index] = true;
            var meta = argo ? argoMeta : mildMeta;
            awards.push({
                icon: meta.icon,
                title: meta.title,
                subtitle: meta.subtitle.replace('{n}', String(bestVal)),
                playerName: best.name,
                playerEmoji: best.emoji,
                value: bestVal
            });
        }

        // 0. Lowest Score -> EŞŞŞŞEK! (Always awarded when there's a clear last place)
        if (list.length >= 2) {
            var lowest = list[list.length - 1];
            if (lowest.score < list[0].score) {
                usedPlayers[lowest.index] = true;
                var lMeta = argo
                    ? { icon: '🐴', title: 'EŞŞŞŞEK', subtitle: 'Sadece ' + lowest.score + ' puanla masanın dibine demir attı!' }
                    : { icon: '🐢', title: 'Masanın Sonuncusu', subtitle: lowest.score + ' puanla yarışı geriden takip etti!' };
                awards.push({
                    icon: lMeta.icon,
                    title: lMeta.title,
                    subtitle: lMeta.subtitle,
                    playerName: lowest.name,
                    playerEmoji: lowest.emoji,
                    value: lowest.score
                });
            }
        }

        // 1. Last-chance stealer (if any!)
        pickBest(
            function (p) { return p.stats.lastChanceSteals; },
            1,
            { icon: '🎯', title: 'Son Saniye Şerefsizi', subtitle: '{n} kez yakalanıp kelimeyle turu çaldı!' },
            { icon: '🎯', title: 'Keskin Nişancı', subtitle: '{n} kez son şanstan oyunu çevirdi!' }
        );

        // 2. Master Liar / Faker Wins
        pickBest(
            function (p) { return p.stats.fakerWins; },
            1,
            { icon: '🐍', title: 'Kaşarlı Yılan', subtitle: '{n} kez yüzüne baka baka kolpa sıktı!' },
            { icon: '🎭', title: 'Usta Blöfçü', subtitle: '{n} kez sahtekar olarak kazandı!' }
        );

        // 3. Best Detective
        pickBest(
            function (p) { return p.stats.correctVotes; },
            1,
            { icon: '🚨', title: 'Ayaklı GBT', subtitle: '{n} kez kolpayı kokusundan yakaladı!' },
            { icon: '🕵️‍♂️', title: 'Baş Dedektif', subtitle: '{n} kez sahtekara isabetli oy verdi!' }
        );

        // 4. Scapegoat (Most votes eaten while innocent)
        pickBest(
            function (p) { return p.stats.timesAccusedAsInnocent; },
            1,
            { icon: '🤡', title: 'Masanın Şamar Oğlanı', subtitle: 'Masumken {n} oy yedi, tipi full şüpheli!' },
            { icon: '😅', title: 'En Şüpheli Masum', subtitle: 'Masum olmasına rağmen {n} oy aldı!' }
        );

        // 5. Worst Aim (Wrong votes)
        if (awards.length < 4) {
            pickBest(
                function (p) { return p.stats.wrongVotes; },
                1,
                { icon: '🫣', title: 'Kör Cahil', subtitle: '{n} kez alakasız masumu yaktı!' },
                { icon: '🧭', title: 'Yönünü Şaşıran', subtitle: '{n} kez yanlış kişiye oy verdi!' }
            );
        }

        // 6. Champion fallback so there are always fun badges
        if (awards.length < 2 && list[0]) {
            var champ = list[0];
            var cMeta = argo
                ? { icon: '👑', title: 'Masanın Ağası', subtitle: champ.score + ' puanla raconu kesti!' }
                : { icon: '👑', title: 'Gecenin Şampiyonu', subtitle: champ.score + ' puanla zirvede!' };
            awards.unshift({
                icon: cMeta.icon,
                title: cMeta.title,
                subtitle: cMeta.subtitle,
                playerName: champ.name,
                playerEmoji: champ.emoji,
                value: champ.score
            });
        }

        return awards.slice(0, 4);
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
        ensureValidSelectedQuestionPacks: ensureValidSelectedQuestionPacks,
        addPlayer: addPlayer,
        removePlayer: removePlayer,
        clearPlayers: clearPlayers,
        resetMatchScores: resetMatchScores,
        setGameMode: setGameMode,
        toggleCategory: toggleCategory,
        toggleQuestionPack: toggleQuestionPack,
        selectCategoryIfPresent: selectCategoryIfPresent,
        toggleSafeCategories: toggleSafeCategories,
        setDifficulty: setDifficulty,
        setTimerMinutes: setTimerMinutes,
        setShowCategoryHint: setShowCategoryHint,
        setParanoiaMode: setParanoiaMode,
        setHoldToReveal: setHoldToReveal,
        setArgoAwards: setArgoAwards,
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
        getLeaderboard: getLeaderboard,
        getMatchAwards: getMatchAwards
    };
})(window.YM = window.YM || {});
