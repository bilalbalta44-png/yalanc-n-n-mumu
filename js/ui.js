(function (YM) {
    'use strict';

    var dom = {};
    var modalConfirmCallback = null;
    var currentGuideStep = 0;

    var GUIDE_STEPS = [
        {
            icon: '🕯️',
            title: 'Amaç ve Gizli Roller',
            sub: 'Adım 1 / 4 • Temel Kural',
            points: [
                '<strong>Masumlar:</strong> Gizli kelimeyi görür. Kelimeyi açık etmeden kısa bir ipucu verip aralarındaki Sahtekarı bulmaya çalışır.',
                '<strong>Sahtekar:</strong> Gerçek kelimeyi bilmez! Sadece seçilen zorlukta 1 ipucu kelimesi (<strong>Saf Mod</strong>\'da hiç ipucu!) alır ve çaktırmadan masaya uyum sağlar.',
                '<strong>Basılı Tutarak Gör 👆:</strong> Telefon elden ele gezerken karta basılı tutunca rolün açılır, parmağını çekince anında gizlenir.'
            ]
        },
        {
            icon: '❓',
            title: 'İki Farklı Oyun Modu',
            sub: 'Adım 2 / 4 • Kelime & Soru Modu',
            points: [
                '<strong>🕯️ Kelime Modu:</strong> Herkes sırayla gizli kelimeyle ilgili 1 ipucu söyler, sonra tartışma sayacı başlar ve şüpheli oylanır.',
                '<strong>❓ Soru Modu:</strong> Kimse sahtekar olduğunu bilmez! Herkes kendi gizli sorusuna göre yüksek sesle cevabını söyler (ör. bir sayı veya masadan bir isim).',
                '<strong>🔓 Büyük An:</strong> Herkes cevabını söyleyince <em>"Gerçek Soruyu Aç"</em> butonuna basılır — farklı (tuzak) soruyu cevaplayan Sahtekar kendini ele vermemeye çalışır!'
            ]
        },
        {
            icon: '⚖️',
            title: 'Savunma, Son Şans & Paranoya',
            sub: 'Adım 3 / 4 • Heyecanı Katlayan Kurallar',
            points: [
                '<strong>Eşitlikte Savunma:</strong> Oylar eşit çıkarsa sadece eşit oy alan şüpheliler 20 saniye savunma yapar, ardından 2. oylamaya geçilir.',
                '<strong>Son Şans 🎯:</strong> Kelime Modu\'nda yakalanan Sahtekar hemen kaybetmez! 20 sn içinde 6 şıktan gizli kelimeyi doğru tahmin ederse oyunu çalar.',
                '<strong>Paranoya Modu 👁️:</strong> Açıkken turların %15\'inde masada ya <em>herkes masum</em> ya da <em>herkes sahtekar</em> çıkar! Şüpheleniyorsan 🕊️ <em>Kimse Sahtekar Değil</em>\'e oy ver.'
            ]
        },
        {
            icon: '🏆',
            title: 'Puanlama, Atölye & Skor Kartı',
            sub: 'Adım 4 / 4 • Maç ve Paylaşım',
            points: [
                '<strong>Puanlar:</strong> Masumlar kazanınca doğru oy <strong>+2</strong>, diğer masumlar <strong>+1</strong>; yakalanmayan Sahtekar <strong>+3</strong>; Son Şans\'ta çalan Sahtekar <strong>+2</strong> puan alır.',
                '<strong>✨ Özel Paketler:</strong> Kendi arkadaş grubunuzun iç esprileriyle kategori oluşturup tek tıkla paylaşabilirsiniz.',
                '<strong>🔥 Unvanlar & Skor Kartı:</strong> Maç sonunda komik unvanlar dağıtılır ve <strong>📸 Skor Kartı</strong> görselini tek tıkla indirip gruba atabilirsin!'
            ]
        }
    ];

    function escapeHtml(text) {
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return String(text).replace(/[&<>"']/g, function (m) { return map[m]; });
    }

    function cacheDom() {
        dom = {
            statusBadge: document.getElementById('game-status-badge'),
            btnHowToPlay: document.getElementById('btn-how-to-play'),
            btnScoreboard: document.getElementById('btn-scoreboard'),
            btnMute: document.getElementById('btn-mute'),
            iconSoundOn: document.getElementById('icon-sound-on'),
            iconSoundOff: document.getElementById('icon-sound-off'),
            btnAbortGame: document.getElementById('btn-abort-game'),

            // Screens
            screens: {
                lobby: document.getElementById('screen-lobby'),
                studio: document.getElementById('screen-studio'),
                pass: document.getElementById('screen-pass'),
                reveal: document.getElementById('screen-reveal'),
                timer: document.getElementById('screen-timer'),
                runoff: document.getElementById('screen-runoff'),
                voting: document.getElementById('screen-voting'),
                lastChance: document.getElementById('screen-last-chance'),
                result: document.getElementById('screen-result'),
                podium: document.getElementById('screen-podium')
            },

            // Lobby
            lobbyCandleSlot: document.getElementById('lobby-candle-slot'),
            installBanner: document.getElementById('install-banner'),
            btnInstallPwa: document.getElementById('btn-install-pwa'),
            formAddPlayer: document.getElementById('form-add-player'),
            inputPlayerName: document.getElementById('input-player-name'),
            playersList: document.getElementById('players-list'),
            playerCount: document.getElementById('player-count'),
            btnResetScores: document.getElementById('btn-reset-scores'),
            btnClearPlayers: document.getElementById('btn-clear-players'),
            tabModeWord: document.getElementById('tab-mode-word'),
            tabModeQuestion: document.getElementById('tab-mode-question'),
            panelWordCategories: document.getElementById('panel-word-categories'),
            panelQuestionPacks: document.getElementById('panel-question-packs'),
            questionPacksContainer: document.getElementById('question-packs-container'),
            questionPackCount: document.getElementById('question-pack-count'),
            settingWordDifficulty: document.getElementById('setting-word-difficulty'),
            settingShowCategoryRow: document.getElementById('setting-show-category-row'),
            categoriesContainer: document.getElementById('categories-container'),
            categoryWordCount: document.getElementById('category-word-count'),
            btnToggleSafeCategories: document.getElementById('btn-toggle-all-categories'),
            btnOpenStudio: document.getElementById('btn-open-studio'),
            sliderDifficulty: document.getElementById('slider-difficulty'),
            difficultyLabel: document.getElementById('difficulty-label'),
            selectTimer: document.getElementById('select-timer'),
            selectMatchMode: document.getElementById('select-match-mode'),
            toggleShowCategory: document.getElementById('toggle-show-category'),
            toggleParanoia: document.getElementById('toggle-paranoia'),
            toggleHoldReveal: document.getElementById('toggle-hold-reveal'),
            btnStartGame: document.getElementById('btn-start-game'),

            // Studio
            btnStudioBack: document.getElementById('btn-studio-back'),
            studioIconPicker: document.getElementById('studio-icon-picker'),
            formCreateCat: document.getElementById('form-create-cat'),
            inputCatName: document.getElementById('input-cat-name'),
            btnToggleImport: document.getElementById('btn-toggle-import'),
            studioImportBox: document.getElementById('studio-import-box'),
            inputImportJson: document.getElementById('input-import-json'),
            btnDoImport: document.getElementById('btn-do-import'),
            studioCatList: document.getElementById('studio-cat-list'),
            studioEditorPanel: document.getElementById('studio-editor-panel'),
            studioActiveCatTitle: document.getElementById('studio-active-cat-title'),
            btnExportCat: document.getElementById('btn-export-cat'),
            btnRenameCat: document.getElementById('btn-rename-cat'),
            btnDeleteCat: document.getElementById('btn-delete-cat'),
            formStudioWord: document.getElementById('form-studio-word'),
            studioWordModeLabel: document.getElementById('studio-word-mode-label'),
            btnCancelWordEdit: document.getElementById('btn-cancel-word-edit'),
            inputWordText: document.getElementById('input-word-text'),
            inputWordEasy: document.getElementById('input-word-easy'),
            inputWordMedium: document.getElementById('input-word-medium'),
            inputWordHard: document.getElementById('input-word-hard'),
            inputWordUltra: document.getElementById('input-word-ultra'),
            btnSaveWord: document.getElementById('btn-save-word'),
            studioWordCount: document.getElementById('studio-word-count'),
            studioWordList: document.getElementById('studio-word-list'),

            // Pass
            passBadge: document.getElementById('pass-badge'),
            passProgress: document.getElementById('pass-progress'),
            passPlayerName: document.getElementById('pass-player-name'),
            passInstruction: document.getElementById('pass-instruction'),
            btnGotoAction: document.getElementById('btn-goto-reveal'),

            // Reveal
            revealPlayerTitle: document.getElementById('reveal-player-title'),
            roleCard: document.getElementById('role-card'),
            roleCoverLabel: document.getElementById('role-cover-label'),
            roleBlurOverlay: document.getElementById('role-blur-overlay'),
            roleContent: document.getElementById('role-content'),
            btnHoldReveal: document.getElementById('btn-hold-reveal'),
            btnToggleReveal: document.getElementById('btn-toggle-reveal'),
            toggleBtnText: document.getElementById('toggle-btn-text'),
            btnSwitchRevealMode: document.getElementById('btn-switch-reveal-mode'),
            revealHint: document.getElementById('reveal-hint'),
            btnNextPlayer: document.getElementById('btn-next-player'),

            // Timer
            timerHeading: document.getElementById('timer-heading'),
            timerBox: document.getElementById('timer-box'),
            timerDisplay: document.getElementById('timer-display'),
            starterCallout: document.getElementById('starter-callout'),
            questionRevealPanel: document.getElementById('question-reveal-panel'),
            questionRevealPrompt: document.getElementById('question-reveal-prompt'),
            questionRevealText: document.getElementById('question-reveal-text'),
            btnRevealRealQuestion: document.getElementById('btn-reveal-real-question'),
            btnAdd30s: document.getElementById('btn-add-30s'),
            btnPauseTimer: document.getElementById('btn-pause-timer'),
            btnSkipTimer: document.getElementById('btn-skip-timer'),

            // Runoff
            runoffSuspects: document.getElementById('runoff-suspects'),
            runoffBox: document.getElementById('runoff-box'),
            runoffTimerDisplay: document.getElementById('runoff-timer-display'),
            runoffBarFill: document.getElementById('runoff-bar-fill'),
            btnStartRunoffVote: document.getElementById('btn-start-runoff-vote'),
            btnAcceptTie: document.getElementById('btn-accept-tie'),

            // Voting
            votingPhaseBadge: document.getElementById('voting-phase-badge'),
            votingProgress: document.getElementById('voting-progress'),
            voterName: document.getElementById('voter-name'),
            votingOptions: document.getElementById('voting-options'),

            // Last Chance
            lastChanceFakerName: document.getElementById('last-chance-faker-name'),
            lastChanceContext: document.getElementById('last-chance-context'),
            lastChanceTimerDisplay: document.getElementById('last-chance-timer-display'),
            lastChanceBarFill: document.getElementById('last-chance-bar-fill'),
            lastChanceChoices: document.getElementById('last-chance-choices'),
            lastChanceForm: document.getElementById('last-chance-form'),
            lastChanceInput: document.getElementById('last-chance-input'),
            btnLastChanceSurrender: document.getElementById('btn-last-chance-surrender'),

            // Result
            resultBanner: document.getElementById('result-header-box'),
            resultCandleSlot: document.getElementById('result-candle-slot'),
            resultTitle: document.getElementById('result-title'),
            resultDesc: document.getElementById('result-desc'),
            resultCategory: document.getElementById('result-category'),
            resultWordLabel: document.getElementById('result-word-label'),
            resultRealWord: document.getElementById('result-real-word'),
            resultHintLabel: document.getElementById('result-hint-label'),
            resultHintWord: document.getElementById('result-hint-word'),
            resultFakerName: document.getElementById('result-faker-name'),
            resultGuessRow: document.getElementById('result-guess-row'),
            resultGuessVal: document.getElementById('result-guess-val'),
            voteBreakdown: document.getElementById('vote-breakdown'),
            resultLeaderboard: document.getElementById('result-leaderboard'),
            resultRoundMeta: document.getElementById('result-round-meta'),
            btnRestart: document.getElementById('btn-restart'),
            btnQuickRestart: document.getElementById('btn-quick-restart'),
            btnResultShareCard: document.getElementById('btn-result-share-card'),
            btnFinishMatch: document.getElementById('btn-finish-match'),

            // Podium
            podiumCandleSlot: document.getElementById('podium-candle-slot'),
            podiumSubtitle: document.getElementById('podium-subtitle'),
            podiumStage: document.getElementById('podium-stage'),
            podiumAwards: document.getElementById('podium-awards'),
            btnToggleArgoAwards: document.getElementById('btn-toggle-argo-awards'),
            podiumLeaderboard: document.getElementById('podium-leaderboard'),
            btnPodiumShareCard: document.getElementById('btn-podium-share-card'),
            btnPodiumLobby: document.getElementById('btn-podium-lobby'),
            btnPodiumNewMatch: document.getElementById('btn-podium-new-match'),

            // Modals
            modalBackdrop: document.getElementById('modal-message'),
            modalText: document.getElementById('modal-text'),
            modalCancel: document.getElementById('modal-cancel'),
            modalClose: document.getElementById('modal-close'),

            guideModalBackdrop: document.getElementById('modal-guide'),
            btnGuideCloseX: document.getElementById('btn-guide-close-x'),
            guideStepIcon: document.getElementById('guide-step-icon'),
            guideStepTitle: document.getElementById('guide-step-title'),
            guideStepSub: document.getElementById('guide-step-sub'),
            guideStepPoints: document.getElementById('guide-step-points'),
            guideDots: document.getElementById('guide-dots'),
            btnGuidePrev: document.getElementById('btn-guide-prev'),
            btnGuideNext: document.getElementById('btn-guide-next'),

            scoreModalBackdrop: document.getElementById('modal-scoreboard'),
            scoreModalMeta: document.getElementById('score-modal-meta'),
            scoreModalList: document.getElementById('score-modal-list'),
            scoreModalClose: document.getElementById('score-modal-close')
        };
        return dom;
    }

    function showScreen(screenKey, badgeText) {
        Object.keys(dom.screens).forEach(function (key) {
            dom.screens[key].classList.toggle('hidden', key !== screenKey);
        });
        if (badgeText) {
            dom.statusBadge.textContent = badgeText;
        }
        var inLobbyOrStudio = screenKey === 'lobby' || screenKey === 'studio';
        dom.btnAbortGame.classList.toggle('hidden', inLobbyOrStudio);
        dom.btnScoreboard.classList.toggle('hidden', YM.state.players.length === 0);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function initLobbyCandle() {
        if (dom.lobbyCandleSlot) {
            dom.lobbyCandleSlot.innerHTML = YM.effects.renderCandleSVG('lit');
            var stage = dom.lobbyCandleSlot.querySelector('.candle-stage');
            if (stage) stage.classList.add('candle-stage--mini');
        }
    }

    function setInstallBannerVisible(visible) {
        if (dom.installBanner) {
            dom.installBanner.classList.toggle('hidden', !visible);
        }
    }

    function renderMuteState() {
        var isMuted = YM.audio.isMuted();
        dom.btnMute.classList.toggle('is-muted', isMuted);
        dom.btnMute.setAttribute('aria-label', isMuted ? 'Sesi Aç' : 'Sesi Kapat');
        dom.btnMute.setAttribute('title', isMuted ? 'Sesi Aç' : 'Sesi Kapat');
        dom.iconSoundOn.classList.toggle('hidden', isMuted);
        dom.iconSoundOff.classList.toggle('hidden', !isMuted);
    }

    function renderPlayers(onRemove) {
        var players = YM.state.players;
        var hasAnyScore = players.some(function (p) { return (p.score || 0) > 0; });

        dom.playerCount.textContent = players.length + ' Oyuncu';
        dom.btnStartGame.disabled = players.length < YM.constants.MIN_PLAYERS;
        dom.btnClearPlayers.classList.toggle('hidden', players.length === 0);
        dom.btnResetScores.classList.toggle('hidden', !hasAnyScore);
        dom.btnScoreboard.classList.toggle('hidden', players.length === 0);

        if (players.length === 0) {
            dom.playersList.innerHTML = '<div class="empty-state">Henüz oyuncu eklenmedi.</div>';
            return;
        }

        dom.playersList.innerHTML = '';
        players.forEach(function (player, idx) {
            var row = document.createElement('div');
            row.className = 'player-row';

            var info = document.createElement('div');
            info.className = 'player-info';
            info.innerHTML =
                '<span class="player-emoji">' + player.emoji + '</span>' +
                '<span class="player-name">' + escapeHtml(player.name) + '</span>' +
                (player.score > 0 ? '<span class="player-score-chip">' + player.score + ' p</span>' : '');

            var removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'btn-remove-player';
            removeBtn.setAttribute('aria-label', player.name + ' oyuncusunu sil');
            removeBtn.innerHTML =
                '<svg xmlns="http://www.w3.org/2000/svg" class="icon-svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">' +
                '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />' +
                '</svg>';
            removeBtn.addEventListener('click', function () { onRemove(idx); });

            row.appendChild(info);
            row.appendChild(removeBtn);
            dom.playersList.appendChild(row);
        });
    }

    function renderCategories(onToggle) {
        dom.categoriesContainer.innerHTML = '';
        var selected = YM.state.selectedCategories;
        var totalWords = 0;

        YM.getAllCategoryIds().forEach(function (catId) {
            var cat = YM.getCategory(catId);
            if (!cat) return;
            var isSelected = selected.indexOf(catId) !== -1;
            if (isSelected) totalWords += cat.words.length;

            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'category-chip' +
                (isSelected ? ' is-selected' : '') +
                (cat.isNsfw ? ' is-nsfw' : '') +
                (cat.isCustom ? ' is-custom' : '');

            var rightTag = isSelected
                ? '✓'
                : (cat.isNsfw ? '+18' : (cat.isCustom ? cat.words.length : ''));

            btn.innerHTML =
                '<span class="category-chip-label">' +
                    '<span>' + cat.icon + '</span>' +
                    '<span class="category-chip-name">' + escapeHtml(cat.name) + '</span>' +
                '</span>' +
                '<span class="category-chip-meta">' + rightTag + '</span>';

            btn.addEventListener('click', function () { onToggle(catId); });
            dom.categoriesContainer.appendChild(btn);
        });

        dom.categoryWordCount.textContent = selected.length + ' kategori • ' + totalWords + ' kelime';
    }

    function renderQuestionPacks(onToggle) {
        if (!dom.questionPacksContainer || !YM.questionPacks) return;
        dom.questionPacksContainer.innerHTML = '';
        var selected = YM.state.selectedQuestionPacks;
        var totalQs = 0;

        YM.questionPackOrder.forEach(function (packId) {
            var pack = YM.questionPacks[packId];
            if (!pack) return;
            var isSelected = selected.indexOf(packId) !== -1;
            if (isSelected) totalQs += pack.questions.length;

            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'category-chip' +
                (isSelected ? ' is-selected' : '') +
                (pack.isNsfw ? ' is-nsfw' : '');

            btn.innerHTML =
                '<span class="category-chip-label">' +
                    '<span>' + pack.icon + '</span>' +
                    '<span class="category-chip-name">' + escapeHtml(pack.name) + '</span>' +
                '</span>' +
                '<span class="category-chip-meta">' + (isSelected ? '✓' : (pack.isNsfw ? '+18' : pack.questions.length)) + '</span>';

            btn.addEventListener('click', function () { onToggle(packId); });
            dom.questionPacksContainer.appendChild(btn);
        });

        dom.questionPackCount.textContent = selected.length + ' paket • ' + totalQs + ' soru çifti';
    }

    function renderSettings() {
        var st = YM.state;
        var isQuestion = st.gameMode === 'question';

        dom.tabModeWord.classList.toggle('is-active', !isQuestion);
        dom.tabModeWord.setAttribute('aria-selected', String(!isQuestion));
        dom.tabModeQuestion.classList.toggle('is-active', isQuestion);
        dom.tabModeQuestion.setAttribute('aria-selected', String(isQuestion));

        dom.panelWordCategories.classList.toggle('hidden', isQuestion);
        dom.panelQuestionPacks.classList.toggle('hidden', !isQuestion);
        dom.settingWordDifficulty.classList.toggle('hidden', isQuestion);
        dom.settingShowCategoryRow.classList.toggle('hidden', isQuestion);

        var cfg = YM.constants.DIFFICULTY_CONFIG[st.difficulty] || YM.constants.DIFFICULTY_CONFIG[1];
        dom.sliderDifficulty.value = String(st.difficulty);
        dom.difficultyLabel.textContent = cfg.label;
        dom.difficultyLabel.className = cfg.pillClass;
        dom.selectTimer.value = String(st.timerMinutes);
        dom.selectMatchMode.value = st.matchMode;
        dom.toggleShowCategory.checked = st.showCategoryHint;
        dom.toggleParanoia.checked = st.paranoiaMode;
        dom.toggleHoldReveal.checked = st.holdToReveal;

        var modeCfg = YM.constants.MATCH_MODES[st.matchMode] || YM.constants.MATCH_MODES.free;
        var modeTag = isQuestion ? 'Soru Modu' : 'Kelime Modu';
        dom.btnStartGame.textContent = modeCfg.type === 'free'
            ? 'Oyunu Başlat (' + modeTag + ')'
            : 'Maçı Başlat (' + modeCfg.label + ')';
    }

    // ---- STUDIO RENDERERS ----
    function renderStudioIconPicker(selectedIcon, onPick) {
        dom.studioIconPicker.innerHTML = '';
        YM.studio.ICONS.forEach(function (icon) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'icon-choice' + (icon === selectedIcon ? ' is-selected' : '');
            btn.textContent = icon;
            btn.addEventListener('click', function () { onPick(icon); });
            dom.studioIconPicker.appendChild(btn);
        });
    }

    function renderStudioCategories(activeCatId, onSelect) {
        var cats = YM.studio.getAll();
        dom.studioCatList.innerHTML = '';

        if (cats.length === 0) {
            dom.studioCatList.innerHTML = '<div class="empty-state">Henüz özel kategori oluşturmadın. Yukarıdan yeni bir paket ekleyebilirsin!</div>';
            dom.studioEditorPanel.classList.add('hidden');
            return;
        }

        cats.forEach(function (cat) {
            var item = document.createElement('div');
            item.className = 'studio-cat-item' + (cat.id === activeCatId ? ' is-active' : '');
            item.innerHTML =
                '<div class="player-info">' +
                    '<span class="player-emoji">' + cat.icon + '</span>' +
                    '<span class="player-name">' + escapeHtml(cat.name) + '</span>' +
                '</div>' +
                '<span class="pill pill--purple">' + cat.words.length + ' kelime</span>';
            item.addEventListener('click', function () { onSelect(cat.id); });
            dom.studioCatList.appendChild(item);
        });
    }

    function renderStudioWords(cat, editingWordIdx, onEditWord, onDeleteWord) {
        if (!cat) {
            dom.studioEditorPanel.classList.add('hidden');
            return;
        }
        dom.studioEditorPanel.classList.remove('hidden');
        dom.studioActiveCatTitle.textContent = cat.icon + ' ' + cat.name;
        dom.studioWordCount.textContent = cat.words.length + ' Kelime';

        if (editingWordIdx !== null && cat.words[editingWordIdx]) {
            var w = cat.words[editingWordIdx];
            dom.studioWordModeLabel.textContent = 'Kelimeyi Düzenle';
            dom.btnCancelWordEdit.classList.remove('hidden');
            dom.btnSaveWord.textContent = 'Değişiklikleri Kaydet';
            dom.inputWordText.value = w.word;
            dom.inputWordEasy.value = w.easy;
            dom.inputWordMedium.value = w.medium;
            dom.inputWordHard.value = w.hard;
            dom.inputWordUltra.value = w.ultra;
        } else {
            dom.studioWordModeLabel.textContent = 'Yeni Kelime Ekle';
            dom.btnCancelWordEdit.classList.add('hidden');
            dom.btnSaveWord.textContent = 'Kelimeyi Ekle +';
        }

        dom.studioWordList.innerHTML = '';
        if (cat.words.length === 0) {
            dom.studioWordList.innerHTML = '<div class="empty-state">Bu kategoride henüz kelime yok. Yukarıdan ekle!</div>';
            return;
        }

        cat.words.forEach(function (entry, idx) {
            var row = document.createElement('div');
            row.className = 'studio-word-row';

            var main = document.createElement('div');
            main.className = 'studio-word-main';
            main.innerHTML =
                '<span class="studio-word-title">' + escapeHtml(entry.word) + '</span>' +
                '<span class="studio-word-hints">' + escapeHtml(entry.easy + ' • ' + entry.medium + ' • ' + entry.hard + ' • ' + entry.ultra) + '</span>';

            var actions = document.createElement('div');
            actions.className = 'studio-word-actions';

            var editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn--ghost btn--sm';
            editBtn.textContent = '✏️';
            editBtn.title = 'Düzenle';
            editBtn.addEventListener('click', function () { onEditWord(idx); });

            var delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn--danger-soft btn--sm';
            delBtn.textContent = '🗑️';
            delBtn.title = 'Sil';
            delBtn.addEventListener('click', function () { onDeleteWord(idx); });

            actions.appendChild(editBtn);
            actions.appendChild(delBtn);
            row.appendChild(main);
            row.appendChild(actions);
            dom.studioWordList.appendChild(row);
        });
    }

    // ---- PASS SCREEN ----
    function renderPassScreen(mode, player, index, total) {
        if (mode === 'last-chance') {
            dom.passBadge.textContent = 'Son Şans • Sahtekar Tahmini';
            dom.passBadge.className = 'pill pill--amber pill--uppercase';
            dom.passProgress.textContent = 'Yakalandın!';
            dom.passPlayerName.textContent = player.emoji + ' ' + player.name;
            dom.passInstruction.textContent = 'Masumlar seni yakaladı! Ama henüz bitmedi — 20 saniye içinde gizli kelimeyi bilirsen oyunu çalarsın!';
            dom.btnGotoAction.textContent = 'Tahmin Ekranını Aç →';
            showScreen('pass', 'Son Şans');
            return;
        }

        var isVoting = mode === 'vote' || mode === 'runoff-vote';
        dom.passBadge.textContent = mode === 'runoff-vote'
            ? 'Cihazı Devret • 2. Tur Oylama'
            : (isVoting ? 'Cihazı Devret • Oylama' : 'Cihazı Devret • Rol Dağıtımı');
        dom.passBadge.className = isVoting ? 'pill pill--rose pill--uppercase' : 'pill pill--pink pill--uppercase';
        dom.passProgress.textContent = (index + 1) + ' / ' + total;
        dom.passPlayerName.textContent = player.emoji + ' ' + player.name;
        dom.passInstruction.textContent = isVoting
            ? 'Cihazı yukarıda adı yazan oyuncuya verin. Kimse bakmıyorken gizlice oyunu kullansın.'
            : 'Cihazı yukarıda adı yazan oyuncuya verin. Hazır olduğunda rolünü görsün.';
        dom.btnGotoAction.textContent = isVoting ? 'Oy Kullanmaya Hazırım →' : 'Rolümü Görmeye Hazırım →';

        showScreen('pass', isVoting ? 'Oylama' : ('Tur ' + YM.state.roundNumber));
    }

    // ---- ROLE REVEAL SCREEN ----
    function renderRevealScreen() {
        var st = YM.state;
        var player = st.players[st.currentPlayerIndex];
        var isFaker = YM.game.isPlayerFaker(st.currentPlayerIndex);

        dom.revealPlayerTitle.textContent = player.emoji + ' ' + player.name + ' için Özel Bilgi';
        dom.roleBlurOverlay.classList.remove('revealed');
        dom.roleCard.classList.remove('is-holding', 'is-revealed');
        dom.btnHoldReveal.classList.remove('is-active');
        dom.btnNextPlayer.disabled = true;
        dom.revealHint.classList.remove('hidden');

        applyRevealModeUI();

        if (st.gameMode === 'question') {
            var qObj = st.selectedQuestionObj;
            var shownQuestion = isFaker ? qObj.fake : qObj.real;
            dom.roleCard.className = 'role-card role-card--question';
            dom.roleContent.innerHTML =
                '<span class="pill pill--purple pill--uppercase">GİZLİ SORUN ❓</span>' +
                '<span class="role-category-tag">' + qObj.packIcon + ' ' + escapeHtml(qObj.packName) + ' • ' + escapeHtml(qObj.hint) + '</span>' +
                '<h3 class="role-question-text">"' + escapeHtml(shownQuestion) + '"</h3>' +
                '<p class="role-desc">Cevabını aklında tut! Tartışma ekranında herkes cevabını yüksek sesle söyleyecek, sonra gerçek soru açılacak.</p>';
            showScreen('reveal', 'Soru Dağıtımı');
            return;
        }

        var isPure = YM.game.isPureMode();
        var wordObj = st.selectedWordObj;
        var hintText = YM.game.getCurrentHint();

        var categoryHtml = st.showCategoryHint
            ? '<span class="role-category-tag">' + wordObj.categoryIcon + ' Kategori: ' + escapeHtml(wordObj.categoryName) + '</span>'
            : '';

        if (isFaker) {
            dom.roleCard.className = 'role-card role-card--faker';
            if (isPure) {
                dom.roleContent.innerHTML =
                    '<span class="pill pill--pure pill--uppercase">SEN SAHTEKARSIN • SAF MOD 💀</span>' +
                    categoryHtml +
                    '<h3 class="role-word"><span class="role-word-highlight--pure">İpucu Yok!</span></h3>' +
                    '<p class="role-desc">Gerçek kelimeyi bilmiyorsun ve hiç ipucun yok! Diğerlerini dikkatlice dinle, açık verme ve uyum sağla.</p>';
            } else {
                dom.roleContent.innerHTML =
                    '<span class="pill pill--rose pill--uppercase">SEN SAHTEKARSIN 🕵️‍♂️</span>' +
                    categoryHtml +
                    '<h3 class="role-word">İpucun: <span class="font-mono role-word-highlight--faker">"' + escapeHtml(hintText) + '"</span></h3>' +
                    '<p class="role-desc">Gerçek kelimeyi bilmiyorsun! Çaktırmadan bu ipucunu kullanarak masaya uyum sağla.</p>';
            }
        } else {
            dom.roleCard.className = 'role-card role-card--innocent';
            dom.roleContent.innerHTML =
                '<span class="pill pill--purple pill--uppercase">MASUM OYUNCU 😇</span>' +
                categoryHtml +
                '<h3 class="role-word">Gizli Kelime: <span class="font-mono role-word-highlight--innocent">"' + escapeHtml(wordObj.word) + '"</span></h3>' +
                '<p class="role-desc">Kelimeyi açık etmeden akıllıca bir ipucu ver ve aranızdaki Sahtekarı yakala!</p>';
        }

        showScreen('reveal', 'Rol Dağıtımı');
    }

    function applyRevealModeUI() {
        var holdMode = YM.state.holdToReveal;
        dom.btnHoldReveal.classList.toggle('hidden', !holdMode);
        dom.btnToggleReveal.classList.toggle('hidden', holdMode);
        dom.roleCoverLabel.textContent = holdMode ? 'Görmek için basılı tut' : 'Rolünü açmak için dokun';
        dom.toggleBtnText.textContent = 'Rolü Göster / Aç';
        dom.btnSwitchRevealMode.textContent = holdMode
            ? 'Tıklayarak aç/kapa moduna geç'
            : 'Basılı tutarak gör moduna geç';
        dom.revealHint.textContent = holdMode
            ? 'Devam etmeden önce kartı veya aşağıdaki butonu basılı tutarak rolünü gör.'
            : 'Devam etmeden önce rolünü görmek için yukarıdaki butona dokun.';
    }

    function setRevealVisible(visible, isHolding) {
        dom.roleBlurOverlay.classList.toggle('revealed', visible);
        dom.roleCard.classList.toggle('is-revealed', visible);
        dom.roleCard.classList.toggle('is-holding', Boolean(isHolding && visible));
        dom.btnHoldReveal.classList.toggle('is-active', Boolean(isHolding && visible));
        dom.toggleBtnText.textContent = visible ? 'Rolü Gizle / Kapat' : 'Rolü Göster / Aç';

        if (visible) {
            dom.btnNextPlayer.disabled = false;
            dom.revealHint.classList.add('hidden');
        }
    }

    // ---- TIMER SCREEN ----
    function renderTimer() {
        var secs = Math.max(0, YM.state.timerSeconds);
        var m = String(Math.floor(secs / 60)).padStart(2, '0');
        var s = String(secs % 60).padStart(2, '0');
        dom.timerDisplay.textContent = m + ':' + s;
        dom.timerBox.classList.toggle('is-urgent', secs <= 10 && secs > 0);
        dom.timerBox.classList.toggle('is-paused', YM.state.timerPaused);
        dom.btnPauseTimer.textContent = YM.state.timerPaused ? '▶ Devam Et' : '⏸ Duraklat';
    }

    function renderTimerStart() {
        var st = YM.state;
        var starter = st.players[st.starterPlayerIndex];
        var isQuestion = st.gameMode === 'question';

        if (isQuestion) {
            dom.timerHeading.textContent = 'Önce Cevaplar, Sonra Gerçek Soru!';
            dom.starterCallout.innerHTML =
                '🗣️ İlk cevabı <strong>' + starter.emoji + ' ' + escapeHtml(starter.name) + '</strong> söylesin!';
            dom.questionRevealPanel.classList.remove('hidden');
            renderQuestionRevealState();
        } else {
            dom.timerHeading.textContent = 'Herkes Sırayla İpucunu Versin!';
            dom.starterCallout.innerHTML =
                '💡 İlk ipucunu <strong>' + starter.emoji + ' ' + escapeHtml(starter.name) + '</strong> verebilir!';
            dom.questionRevealPanel.classList.add('hidden');
        }

        renderTimer();
        showScreen('timer', 'Tartışma');
    }

    function renderQuestionRevealState() {
        var st = YM.state;
        if (!st.selectedQuestionObj) return;
        if (st.questionRevealed) {
            dom.questionRevealPrompt.textContent = 'Gerçek Soru Açıldı! Kimin cevabı garip duruyor?';
            dom.questionRevealText.textContent = '"' + st.selectedQuestionObj.real + '"';
            dom.questionRevealText.classList.remove('hidden');
            dom.btnRevealRealQuestion.classList.add('hidden');
        } else {
            dom.questionRevealPrompt.textContent = 'Önce herkes kendi sorusunun cevabını yüksek sesle söylesin, sonra gerçek soruyu açın!';
            dom.questionRevealText.classList.add('hidden');
            dom.btnRevealRealQuestion.classList.remove('hidden');
        }
    }

    // ---- RUNOFF DEFENSE SCREEN ----
    function renderRunoffDefense(tiedIndices) {
        dom.runoffSuspects.innerHTML = '';
        tiedIndices.forEach(function (id) {
            var span = document.createElement('span');
            span.className = 'suspect-pill';
            if (id === YM.constants.NO_FAKER_VOTE) {
                span.textContent = '🕊️ Kimse Sahtekar Değil';
            } else {
                var p = YM.state.players[id];
                span.textContent = p.emoji + ' ' + p.name;
            }
            dom.runoffSuspects.appendChild(span);
        });
        renderRunoffTimer();
        showScreen('runoff', 'Eşitlik Savunması');
    }

    function renderRunoffTimer() {
        var secs = Math.max(0, YM.state.runoffSeconds);
        var pct = Math.round((secs / YM.constants.RUNOFF_SECONDS) * 100);
        dom.runoffTimerDisplay.textContent = '00:' + String(secs).padStart(2, '0');
        dom.runoffBarFill.style.width = pct + '%';
        dom.runoffBox.classList.toggle('is-urgent', secs <= 5 && secs > 0);
    }

    // ---- VOTING SCREEN ----
    function renderVotingScreen(onVote) {
        var st = YM.state;
        var voter = st.players[st.currentVoterIndex];
        dom.votingPhaseBadge.textContent = st.isRunoffRound ? '2. Tur Eşitlik Oylaması' : 'Oylama Fazı';
        dom.voterName.textContent = voter.emoji + ' ' + voter.name;
        dom.votingProgress.textContent = (st.currentVoterIndex + 1) + ' / ' + st.players.length;
        dom.votingOptions.innerHTML = '';

        var targets = YM.game.getVotableTargets(st.currentVoterIndex);
        targets.forEach(function (targetId) {
            var btn = document.createElement('button');
            btn.type = 'button';

            if (targetId === YM.constants.NO_FAKER_VOTE) {
                btn.className = 'vote-option-btn vote-option-btn--peace';
                btn.innerHTML =
                    '<span class="player-info">' +
                        '<span class="player-emoji">🕊️</span>' +
                        '<span class="player-name">Kimse Sahtekar Değil</span>' +
                    '</span>' +
                    '<span class="vote-cta">Güven →</span>';
            } else {
                var candidate = st.players[targetId];
                btn.className = 'vote-option-btn';
                btn.innerHTML =
                    '<span class="player-info">' +
                        '<span class="player-emoji">' + candidate.emoji + '</span>' +
                        '<span class="player-name">' + escapeHtml(candidate.name) + '</span>' +
                    '</span>' +
                    '<span class="vote-cta">Oy Ver →</span>';
            }

            btn.addEventListener('click', function () { onVote(targetId); });
            dom.votingOptions.appendChild(btn);
        });

        showScreen('voting', st.isRunoffRound ? '2. Oylama' : 'Oylama');
    }

    // ---- LAST CHANCE SCREEN ----
    function renderLastChance(onGuess) {
        var st = YM.state;
        var faker = st.players[st.fakerIndex];
        var wordObj = st.selectedWordObj;
        var hint = YM.game.getCurrentHint();

        dom.lastChanceFakerName.textContent = faker.emoji + ' ' + faker.name;
        dom.lastChanceContext.textContent =
            wordObj.categoryIcon + ' ' + wordObj.categoryName +
            (hint ? ' • İpucun: "' + hint + '"' : ' • Saf Mod (İpucu Yok)');

        renderLastChanceTimer();

        if (st.lastChanceChoices.length > 0) {
            dom.lastChanceChoices.classList.remove('hidden');
            dom.lastChanceForm.classList.add('hidden');
            dom.lastChanceChoices.innerHTML = '';

            st.lastChanceChoices.forEach(function (word) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'choice-btn';
                btn.textContent = word;
                btn.addEventListener('click', function () { onGuess(word); });
                dom.lastChanceChoices.appendChild(btn);
            });
        } else {
            dom.lastChanceChoices.classList.add('hidden');
            dom.lastChanceForm.classList.remove('hidden');
            dom.lastChanceInput.value = '';
            dom.lastChanceInput.focus();
        }

        showScreen('lastChance', 'Son Şans');
    }

    function renderLastChanceTimer() {
        var secs = Math.max(0, YM.state.lastChanceSeconds);
        var pct = Math.round((secs / YM.constants.LAST_CHANCE_SECONDS) * 100);
        dom.lastChanceTimerDisplay.textContent = '00:' + String(secs).padStart(2, '0');
        dom.lastChanceBarFill.style.width = pct + '%';
    }

    // ---- LEADERBOARD LIST HELPER ----
    function renderLeaderboardInto(container, list, showDelta) {
        container.innerHTML = '';
        list.forEach(function (entry, rankIdx) {
            var medal = rankIdx === 0 ? '🥇' : (rankIdx === 1 ? '🥈' : (rankIdx === 2 ? '🥉' : String(rankIdx + 1)));
            var row = document.createElement('div');
            row.className = 'leaderboard-row' + (rankIdx === 0 && entry.score > 0 ? ' is-leader' : '');
            row.innerHTML =
                '<div class="leaderboard-left">' +
                    '<span class="leaderboard-rank">' + medal + '</span>' +
                    '<span class="player-emoji">' + entry.emoji + '</span>' +
                    '<span class="player-name">' + escapeHtml(entry.name) + '</span>' +
                '</div>' +
                '<div class="leaderboard-right">' +
                    (showDelta && entry.delta > 0 ? '<span class="score-delta">+' + entry.delta + '</span>' : '') +
                    '<span class="score-total">' + entry.score + ' p</span>' +
                '</div>';
            container.appendChild(row);
        });
    }

    // ---- RESULT SCREEN ----
    function renderResults(outcome, tally) {
        var st = YM.state;
        var isQuestion = st.gameMode === 'question';
        var faker = st.fakerIndex >= 0 ? st.players[st.fakerIndex] : null;

        if (isQuestion) {
            var qObj = st.selectedQuestionObj;
            dom.resultCategory.textContent = qObj.packIcon + ' ' + qObj.packName;
            dom.resultWordLabel.textContent = 'Gerçek Soru:';
            dom.resultRealWord.textContent = qObj.real;
            dom.resultHintLabel.textContent = 'Sahtekarın Tuzak Sorusu:';
            dom.resultHintWord.textContent = qObj.fake;
        } else {
            var wordObj = st.selectedWordObj;
            var hint = YM.game.getCurrentHint();
            dom.resultCategory.textContent = wordObj.categoryIcon + ' ' + wordObj.categoryName;
            dom.resultWordLabel.textContent = 'Gerçek Kelime:';
            dom.resultRealWord.textContent = wordObj.word;
            dom.resultHintLabel.textContent = 'Sahtekara Verilen İpucu:';
            dom.resultHintWord.textContent = hint === null ? 'Saf Mod (İpucu Yok 💀)' : hint;
        }

        if (st.roundTwist === 'all-innocent') {
            dom.resultFakerName.textContent = 'Yoktu — Herkes Masumdu! 🕊️';
        } else if (st.roundTwist === 'all-faker') {
            dom.resultFakerName.textContent = 'Herkes Sahtekardı! 👁️';
        } else {
            dom.resultFakerName.textContent = faker.emoji + ' ' + faker.name;
        }

        // Last Chance guess info row
        if (!isQuestion && (outcome === 'faker-steal' || (outcome === 'innocents' && st.lastChanceGuess !== null))) {
            dom.resultGuessRow.classList.remove('hidden');
            dom.resultGuessVal.textContent = st.lastChanceGuess
                ? '"' + st.lastChanceGuess + '" ' + (st.lastChanceSuccess ? '(Doğru! 🎯)' : '(Yanlış ✗)')
                : 'Süre Doldu / Pas ⏱️';
        } else {
            dom.resultGuessRow.classList.add('hidden');
        }

        // Banner + Candle SVG mode
        if (outcome === 'innocents') {
            dom.resultBanner.className = 'result-banner result-banner--win';
            dom.resultCandleSlot.innerHTML = YM.effects.renderCandleSVG('extinguished');
            dom.resultTitle.textContent = 'MUM SÖNDÜRÜLDÜ! MASUMLAR KAZANDI';
            dom.resultTitle.className = 'result-title result-title--win';
            dom.resultDesc.textContent = isQuestion
                ? faker.name + ' tuzak soruya yakalandı! Yalancının mumu söndü.'
                : faker.name + ' yakalandı ve son şans tahminini kaçırdı! Yalancının mumu söndü.';
        } else if (outcome === 'faker-steal') {
            dom.resultBanner.className = 'result-banner result-banner--lose';
            dom.resultCandleSlot.innerHTML = YM.effects.renderCandleSVG('flaring');
            dom.resultTitle.textContent = 'SON ANDA ÇALDI! SAHTEKAR KAZANDI';
            dom.resultTitle.className = 'result-title result-title--lose';
            dom.resultDesc.textContent = faker.name + ' yakalanmasına rağmen gizli kelimeyi ("' + st.selectedWordObj.word + '") bilerek turu çaldı!';
        } else if (outcome === 'tie') {
            dom.resultBanner.className = 'result-banner result-banner--tie';
            dom.resultCandleSlot.innerHTML = YM.effects.renderCandleSVG('flaring');
            dom.resultTitle.textContent = 'İKİNCİ OYLAMA DA EŞİT!';
            dom.resultTitle.className = 'result-title result-title--tie';
            dom.resultDesc.textContent = 'Masumlar yine kararsız kaldı! Sahtekar (' + faker.name + ') aradan sıyrıldı!';
        } else if (outcome === 'paranoia-innocent-win') {
            dom.resultBanner.className = 'result-banner result-banner--win';
            dom.resultCandleSlot.innerHTML = YM.effects.renderCandleSVG('extinguished');
            dom.resultTitle.textContent = 'PARANOYAYI YENDİNİZ! 🕊️';
            dom.resultTitle.className = 'result-title result-title--win';
            dom.resultDesc.textContent = 'Bu turda aslında HİÇ sahtekar yoktu! Birbirinize güvendiğiniz için herkes puan kazandı.';
        } else if (outcome === 'paranoia-innocent-fail') {
            dom.resultBanner.className = 'result-banner result-banner--paranoia';
            dom.resultCandleSlot.innerHTML = YM.effects.renderCandleSVG('paranoia');
            dom.resultTitle.textContent = 'PARANOYA KAZANDI! 👁️';
            dom.resultTitle.className = 'result-title result-title--paranoia';
            dom.resultDesc.textContent = 'Sürpriz! Bu turda aslında HİÇ sahtekar yoktu — boşuna masum birini suçladınız!';
        } else if (outcome === 'paranoia-all-faker') {
            dom.resultBanner.className = 'result-banner result-banner--paranoia';
            dom.resultCandleSlot.innerHTML = YM.effects.renderCandleSVG('paranoia');
            dom.resultTitle.textContent = 'TAM KAOS: HERKES SAHTEKARDI! 😂';
            dom.resultTitle.className = 'result-title result-title--paranoia';
            dom.resultDesc.textContent = 'Bu turda masadaki HERKES sahtekardı! En az oy alıp en iyi blöf yapan(lar) +2 puan kaptı.';
        } else {
            var accused = tally.accusedIndices[0] === YM.constants.NO_FAKER_VOTE
                ? 'Kimse Sahtekar Değil'
                : st.players[tally.accusedIndices[0]].name;
            dom.resultBanner.className = 'result-banner result-banner--lose';
            dom.resultCandleSlot.innerHTML = YM.effects.renderCandleSVG('flaring');
            dom.resultTitle.textContent = 'SAHTEKAR KAZANDI! 🔥';
            dom.resultTitle.className = 'result-title result-title--lose';
            dom.resultDesc.textContent = 'Masumlar yanıldı ("' + accused + '" seçildi)! Gerçek Sahtekar ' + faker.name + ' herkesi kandırdı.';
        }

        // Vote tally breakdown
        dom.voteBreakdown.innerHTML = '';
        tally.breakdown.forEach(function (row) {
            var pct = tally.totalVotes > 0 ? Math.round((row.count / tally.totalVotes) * 100) : 0;
            var item = document.createElement('div');
            item.className = 'vote-bar-item';
            item.innerHTML =
                '<div class="vote-bar-top">' +
                    '<span class="vote-bar-player">' +
                        '<span>' + row.player.emoji + '</span>' +
                        '<span>' + escapeHtml(row.player.name) + '</span>' +
                        (row.isFaker && st.roundTwist === 'normal' ? '<span class="vote-bar-tag">SAHTEKAR</span>' : '') +
                    '</span>' +
                    '<span class="vote-bar-count">' + row.count + ' oy</span>' +
                '</div>' +
                '<div class="vote-bar-track">' +
                    '<div class="vote-bar-fill' + (row.isTop ? ' is-top' : '') + '" style="width: ' + pct + '%"></div>' +
                '</div>';
            dom.voteBreakdown.appendChild(item);
        });

        // Scoreboard
        var modeCfg = YM.constants.MATCH_MODES[st.matchMode] || YM.constants.MATCH_MODES.free;
        dom.resultRoundMeta.textContent = modeCfg.type === 'rounds'
            ? 'Tur ' + st.roundNumber + ' / ' + modeCfg.target
            : 'Tur ' + st.roundNumber + (modeCfg.type === 'points' ? ' • Hedef ' + modeCfg.target + 'p' : '');
        renderLeaderboardInto(dom.resultLeaderboard, YM.game.getLeaderboard(), true);

        // Match complete vs next round buttons
        var done = YM.game.isMatchComplete();
        if (done) {
            dom.btnQuickRestart.textContent = '🏆 Podyumu Gör →';
            dom.btnFinishMatch.classList.add('hidden');
        } else {
            dom.btnQuickRestart.textContent = 'Sonraki Tur →';
            dom.btnFinishMatch.classList.toggle('hidden', st.roundNumber < 2);
        }

        showScreen('result', 'Sonuçlar');
    }

    // ---- PODIUM SCREEN ----
    function renderPodiumAwards() {
        var awards = YM.game.getMatchAwards(YM.state.argoAwards);
        dom.btnToggleArgoAwards.textContent = YM.state.argoAwards ? '🔥 +18 Argo: Açık' : '😇 Normal Unvanlar';
        dom.podiumAwards.innerHTML = '';

        awards.forEach(function (aw) {
            var card = document.createElement('div');
            card.className = 'award-card';
            card.innerHTML =
                '<div class="award-title"><span>' + aw.icon + '</span><span>' + escapeHtml(aw.title) + '</span></div>' +
                '<div class="award-player">' + aw.playerEmoji + ' ' + escapeHtml(aw.playerName) + '</div>' +
                '<div class="award-sub">' + escapeHtml(aw.subtitle) + '</div>';
            dom.podiumAwards.appendChild(card);
        });
    }

    function renderPodium() {
        var list = YM.game.getLeaderboard();
        dom.podiumCandleSlot.innerHTML = YM.effects.renderCandleSVG('extinguished');
        dom.podiumSubtitle.textContent = YM.state.roundNumber + ' tur sonunda masanın şampiyonu belli oldu!';

        var first = list[0];
        var second = list[1];
        var third = list[2];

        dom.podiumStage.innerHTML = '';
        var slots = [
            { rank: 2, medal: '🥈', data: second },
            { rank: 1, medal: '👑', data: first },
            { rank: 3, medal: '🥉', data: third }
        ];
        slots.forEach(function (s) {
            if (!s.data) return;
            var div = document.createElement('div');
            div.className = 'podium-slot podium-slot--' + s.rank;
            div.innerHTML =
                '<span class="podium-medal">' + s.medal + '</span>' +
                '<span class="podium-emoji">' + s.data.emoji + '</span>' +
                '<span class="podium-name">' + escapeHtml(s.data.name) + '</span>' +
                '<span class="podium-score">' + s.data.score + ' puan</span>';
            dom.podiumStage.appendChild(div);
        });

        renderPodiumAwards();
        renderLeaderboardInto(dom.podiumLeaderboard, list, false);
        showScreen('podium', 'Maç Sonu 🏆');
    }

    // ---- HOW-TO-PLAY INTERACTIVE GUIDE ----
    function renderGuideStep(stepIdx) {
        currentGuideStep = Math.max(0, Math.min(GUIDE_STEPS.length - 1, stepIdx));
        var step = GUIDE_STEPS[currentGuideStep];

        dom.guideStepIcon.textContent = step.icon;
        dom.guideStepTitle.textContent = step.title;
        dom.guideStepSub.textContent = step.sub;

        dom.guideStepPoints.innerHTML = '';
        step.points.forEach(function (htmlPoint) {
            var li = document.createElement('li');
            li.innerHTML = htmlPoint;
            dom.guideStepPoints.appendChild(li);
        });

        dom.guideDots.innerHTML = '';
        GUIDE_STEPS.forEach(function (_, idx) {
            var dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'guide-dot' + (idx === currentGuideStep ? ' is-active' : '');
            dot.setAttribute('aria-label', 'Adım ' + (idx + 1));
            dot.addEventListener('click', function () {
                YM.audio.play('click');
                renderGuideStep(idx);
            });
            dom.guideDots.appendChild(dot);
        });

        dom.btnGuidePrev.disabled = currentGuideStep === 0;
        dom.btnGuideNext.textContent = currentGuideStep === GUIDE_STEPS.length - 1 ? 'Anladım! ✓' : 'Sonraki →';
    }

    function showGuideModal() {
        renderGuideStep(0);
        dom.guideModalBackdrop.classList.remove('hidden');
    }

    function hideGuideModal() {
        dom.guideModalBackdrop.classList.add('hidden');
    }

    function stepGuide(delta) {
        var next = currentGuideStep + delta;
        if (next >= GUIDE_STEPS.length) {
            hideGuideModal();
            return;
        }
        renderGuideStep(next);
    }

    // ---- MODALS ----
    function showModal(message, options) {
        var opts = options || {};
        dom.modalText.textContent = message;
        modalConfirmCallback = typeof opts.onConfirm === 'function' ? opts.onConfirm : null;

        if (modalConfirmCallback) {
            dom.modalCancel.classList.remove('hidden');
            dom.modalClose.textContent = opts.confirmText || 'Onayla';
        } else {
            dom.modalCancel.classList.add('hidden');
            dom.modalClose.textContent = opts.confirmText || 'Tamam';
        }

        dom.modalBackdrop.classList.remove('hidden');
        dom.modalClose.focus();
    }

    function hideModal() {
        dom.modalBackdrop.classList.add('hidden');
        modalConfirmCallback = null;
    }

    function showScoreboardModal() {
        var st = YM.state;
        var modeCfg = YM.constants.MATCH_MODES[st.matchMode] || YM.constants.MATCH_MODES.free;
        dom.scoreModalMeta.textContent = (st.roundNumber > 0 ? 'Tur ' + st.roundNumber + ' • ' : '') + modeCfg.label;
        renderLeaderboardInto(dom.scoreModalList, YM.game.getLeaderboard(), false);
        dom.scoreModalBackdrop.classList.remove('hidden');
    }

    function hideScoreboardModal() {
        dom.scoreModalBackdrop.classList.add('hidden');
    }

    YM.ui = {
        cacheDom: cacheDom,
        getDom: function () { return dom; },
        showScreen: showScreen,
        initLobbyCandle: initLobbyCandle,
        setInstallBannerVisible: setInstallBannerVisible,
        renderMuteState: renderMuteState,
        renderPlayers: renderPlayers,
        renderCategories: renderCategories,
        renderQuestionPacks: renderQuestionPacks,
        renderSettings: renderSettings,
        renderStudioIconPicker: renderStudioIconPicker,
        renderStudioCategories: renderStudioCategories,
        renderStudioWords: renderStudioWords,
        renderPassScreen: renderPassScreen,
        renderRevealScreen: renderRevealScreen,
        applyRevealModeUI: applyRevealModeUI,
        setRevealVisible: setRevealVisible,
        renderTimer: renderTimer,
        renderTimerStart: renderTimerStart,
        renderQuestionRevealState: renderQuestionRevealState,
        renderRunoffDefense: renderRunoffDefense,
        renderRunoffTimer: renderRunoffTimer,
        renderVotingScreen: renderVotingScreen,
        renderLastChance: renderLastChance,
        renderLastChanceTimer: renderLastChanceTimer,
        renderResults: renderResults,
        renderPodium: renderPodium,
        renderPodiumAwards: renderPodiumAwards,
        showGuideModal: showGuideModal,
        hideGuideModal: hideGuideModal,
        stepGuide: stepGuide,
        showModal: showModal,
        hideModal: hideModal,
        getModalConfirmCallback: function () { return modalConfirmCallback; },
        showScoreboardModal: showScoreboardModal,
        hideScoreboardModal: hideScoreboardModal
    };
})(window.YM = window.YM || {});
