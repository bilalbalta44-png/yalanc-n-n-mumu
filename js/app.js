(function (YM) {
    'use strict';

    var activeIntervalId = null;
    var activeTimeoutId = null;
    var voteLocked = false;
    var lastTallyCache = null;

    // Studio local UI state
    var studioSelectedIcon = '✨';
    var studioActiveCatId = null;
    var studioEditingWordIdx = null;

    function clearTimers() {
        if (activeIntervalId !== null) {
            clearInterval(activeIntervalId);
            activeIntervalId = null;
        }
        if (activeTimeoutId !== null) {
            clearTimeout(activeTimeoutId);
            activeTimeoutId = null;
        }
    }

    function refreshLobby() {
        YM.game.ensureValidSelectedCategories();
        YM.game.ensureValidSelectedQuestionPacks();
        YM.ui.renderPlayers(handleRemovePlayer);
        YM.ui.renderCategories(handleToggleCategory);
        YM.ui.renderQuestionPacks(handleToggleQuestionPack);
        YM.ui.renderSettings();
        YM.ui.renderMuteState();
    }

    function handleToggleQuestionPack(packId) {
        YM.audio.play('click');
        var res = YM.game.toggleQuestionPack(packId);
        if (!res.ok && res.message) {
            YM.ui.showModal(res.message);
            return;
        }
        YM.ui.renderQuestionPacks(handleToggleQuestionPack);
    }

    function handleRemovePlayer(idx) {
        YM.audio.play('click');
        YM.game.removePlayer(idx);
        YM.ui.renderPlayers(handleRemovePlayer);
    }

    function handleToggleCategory(catId) {
        YM.audio.play('click');
        var res = YM.game.toggleCategory(catId);
        if (!res.ok && res.message) {
            YM.ui.showModal(res.message);
            return;
        }
        YM.ui.renderCategories(handleToggleCategory);
    }

    // ---- STUDIO FLOW ----
    function openStudio() {
        YM.audio.play('click');
        YM.state.phase = 'studio';
        studioEditingWordIdx = null;
        var all = YM.studio.getAll();
        if (!studioActiveCatId || !YM.studio.getById(studioActiveCatId)) {
            studioActiveCatId = all.length > 0 ? all[0].id : null;
        }
        renderStudioAll();
        YM.ui.showScreen('studio', 'Kelime Atölyesi');
    }

    function renderStudioAll() {
        YM.ui.renderStudioIconPicker(studioSelectedIcon, function (icon) {
            YM.audio.play('click');
            studioSelectedIcon = icon;
            renderStudioAll();
        });
        YM.ui.renderStudioCategories(studioActiveCatId, function (catId) {
            YM.audio.play('click');
            studioActiveCatId = catId;
            studioEditingWordIdx = null;
            clearWordFormInputs();
            renderStudioAll();
        });
        var activeCat = studioActiveCatId ? YM.studio.getById(studioActiveCatId) : null;
        YM.ui.renderStudioWords(activeCat, studioEditingWordIdx, function (wordIdx) {
            YM.audio.play('click');
            studioEditingWordIdx = wordIdx;
            renderStudioAll();
            YM.ui.getDom().inputWordText.focus();
        }, function (wordIdx) {
            YM.audio.play('click');
            YM.studio.deleteWord(studioActiveCatId, wordIdx);
            if (studioEditingWordIdx === wordIdx) {
                studioEditingWordIdx = null;
                clearWordFormInputs();
            }
            renderStudioAll();
            YM.effects.showToast('Kelime silindi', 'warn');
        });
    }

    function clearWordFormInputs() {
        var dom = YM.ui.getDom();
        dom.inputWordText.value = '';
        dom.inputWordEasy.value = '';
        dom.inputWordMedium.value = '';
        dom.inputWordHard.value = '';
        dom.inputWordUltra.value = '';
    }

    // ---- ROUND LIFECYCLE ----
    function startNewRound(freshMatch) {
        clearTimers();
        var res = YM.game.startRound({ freshMatch: Boolean(freshMatch) });
        if (!res.ok) {
            YM.ui.showModal(res.message || 'Oyun başlatılamadı.');
            return;
        }
        YM.audio.play('click');
        YM.audio.vibrate([80]);
        YM.pwa.requestWakeLock();
        showCurrentPassForRole();
    }

    function showCurrentPassForRole() {
        var st = YM.state;
        st.phase = 'pass-role';
        YM.ui.renderPassScreen('role', st.players[st.currentPlayerIndex], st.currentPlayerIndex, st.players.length);
    }

    function showCurrentPassForVote() {
        var st = YM.state;
        st.phase = 'pass-vote';
        var mode = st.isRunoffRound ? 'runoff-vote' : 'vote';
        YM.ui.renderPassScreen(mode, st.players[st.currentVoterIndex], st.currentVoterIndex, st.players.length);
    }

    function startTimerPhase() {
        clearTimers();
        var st = YM.state;
        st.phase = 'timer';
        st.timerSeconds = st.timerMinutes * 60;
        st.timerPaused = false;
        YM.ui.renderTimerStart();

        activeIntervalId = setInterval(function () {
            if (st.timerPaused) return;
            st.timerSeconds--;
            YM.ui.renderTimer();

            if (st.timerSeconds > 0 && st.timerSeconds <= 5) {
                YM.audio.play('tick');
            }

            if (st.timerSeconds <= 0) {
                clearTimers();
                YM.audio.play('buzzer');
                YM.audio.vibrate([200, 100, 200]);
                activeTimeoutId = setTimeout(function () {
                    activeTimeoutId = null;
                    beginVotingPhase(false, []);
                }, 1000);
            }
        }, 1000);
    }

    function beginVotingPhase(isRunoff, candidates) {
        clearTimers();
        YM.game.resetVoteBucket(Boolean(isRunoff), candidates || []);
        showCurrentPassForVote();
    }

    function startRunoffDefensePhase(tiedIndices) {
        clearTimers();
        var st = YM.state;
        st.phase = 'runoff-defense';
        st.runoffCandidates = tiedIndices.slice();
        st.runoffSeconds = YM.constants.RUNOFF_SECONDS;
        YM.audio.play('paranoia');
        YM.audio.vibrate([80, 60, 80]);
        YM.ui.renderRunoffDefense(tiedIndices);

        activeIntervalId = setInterval(function () {
            st.runoffSeconds--;
            YM.ui.renderRunoffTimer();

            if (st.runoffSeconds > 0 && st.runoffSeconds <= 5) {
                YM.audio.play('urgentTick');
            }

            if (st.runoffSeconds <= 0) {
                clearTimers();
                YM.audio.play('buzzer');
                YM.audio.vibrate([150]);
                activeTimeoutId = setTimeout(function () {
                    activeTimeoutId = null;
                    beginVotingPhase(true, st.runoffCandidates);
                }, 700);
            }
        }, 1000);
    }

    function handleVote(targetId) {
        if (voteLocked) return;
        voteLocked = true;

        YM.audio.play('click');
        YM.audio.vibrate([40]);
        YM.game.castVote(targetId);

        if (YM.state.currentVoterIndex < YM.state.players.length) {
            showCurrentPassForVote();
        } else {
            var evalRes = YM.game.evaluateVoteAfterBallots();
            lastTallyCache = evalRes.tally;

            if (evalRes.nextAction === 'runoff') {
                startRunoffDefensePhase(evalRes.tiedIndices);
            } else if (evalRes.nextAction === 'last-chance') {
                // Pass device to caught faker for Last Chance guess!
                YM.state.phase = 'pass-last-chance';
                YM.audio.play('reveal');
                YM.audio.vibrate([70, 50, 70]);
                YM.ui.renderPassScreen('last-chance', YM.state.players[YM.state.fakerIndex], 0, 1);
            } else {
                finishRound(evalRes.outcome, evalRes.tally);
            }
        }

        setTimeout(function () { voteLocked = false; }, 180);
    }

    function startLastChancePhase() {
        clearTimers();
        var st = YM.state;
        st.phase = 'last-chance';
        st.lastChanceSeconds = YM.constants.LAST_CHANCE_SECONDS;
        YM.ui.renderLastChance(handleLastChanceGuess);

        activeIntervalId = setInterval(function () {
            st.lastChanceSeconds--;
            YM.ui.renderLastChanceTimer();

            if (st.lastChanceSeconds > 0 && st.lastChanceSeconds <= 5) {
                YM.audio.play('urgentTick');
            }

            if (st.lastChanceSeconds <= 0) {
                clearTimers();
                handleLastChanceGuess('');
            }
        }, 1000);
    }

    function handleLastChanceGuess(guessWord) {
        if (YM.state.phase !== 'last-chance') return;
        clearTimers();
        var guessRes = YM.game.submitLastChanceGuess(guessWord);
        finishRound(guessRes.outcome, lastTallyCache || YM.game.buildVoteBreakdown());
    }

    function finishRound(outcome, tally) {
        clearTimers();
        YM.state.phase = 'result';
        YM.game.awardScores(outcome, tally);
        YM.ui.renderResults(outcome, tally);

        if (outcome === 'innocents' || outcome === 'paranoia-innocent-win') {
            YM.audio.play('blowout');
            YM.audio.vibrate([50, 60, 120]);
            YM.effects.launchConfetti('normal');
        } else if (outcome === 'paranoia-all-faker' || outcome === 'paranoia-innocent-fail') {
            YM.audio.play('paranoia');
            YM.audio.vibrate([90, 50, 90]);
        } else {
            YM.audio.play('flare');
            YM.audio.vibrate([180]);
        }
    }

    function showPodiumScreen() {
        clearTimers();
        YM.state.phase = 'podium';
        YM.ui.renderPodium();
        YM.audio.play('podium');
        YM.audio.vibrate([60, 60, 140]);
        YM.effects.launchConfetti('big');
    }

    function returnToLobby() {
        clearTimers();
        YM.pwa.releaseWakeLock();
        YM.state.phase = 'lobby';
        refreshLobby();
        YM.ui.showScreen('lobby', 'Lobi');
    }

    // ---- EVENT BINDINGS ----
    function bindEvents() {
        var dom = YM.ui.getDom();

        // Header controls
        dom.btnHowToPlay.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.showGuideModal();
        });

        dom.btnGuideCloseX.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.hideGuideModal();
        });

        dom.btnGuidePrev.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.stepGuide(-1);
        });

        dom.btnGuideNext.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.stepGuide(1);
        });

        dom.guideModalBackdrop.addEventListener('click', function (e) {
            if (e.target === dom.guideModalBackdrop) YM.ui.hideGuideModal();
        });

        dom.btnMute.addEventListener('click', function () {
            YM.audio.toggleMute();
            YM.ui.renderMuteState();
            YM.game.persist();
        });

        dom.btnScoreboard.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.showScoreboardModal();
        });

        dom.scoreModalClose.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.hideScoreboardModal();
        });

        dom.scoreModalBackdrop.addEventListener('click', function (e) {
            if (e.target === dom.scoreModalBackdrop) YM.ui.hideScoreboardModal();
        });

        dom.btnAbortGame.addEventListener('click', function () {
            YM.audio.play('click');
            if (YM.state.phase === 'result' || YM.state.phase === 'podium') {
                returnToLobby();
                return;
            }
            YM.ui.showModal('Mevcut turu iptal edip lobiye dönmek istiyor musun?', {
                confirmText: 'Lobiye Dön',
                onConfirm: returnToLobby
            });
        });

        // PWA install button
        dom.btnInstallPwa.addEventListener('click', function () {
            YM.audio.play('click');
            YM.pwa.triggerInstall().then(function (accepted) {
                if (accepted) {
                    YM.ui.setInstallBannerVisible(false);
                    YM.effects.showToast('Uygulama ana ekrana eklendi! 🎉', 'success');
                }
            });
        });

        // Lobby player form
        dom.formAddPlayer.addEventListener('submit', function (e) {
            e.preventDefault();
            var res = YM.game.addPlayer(dom.inputPlayerName.value);
            if (!res.ok) {
                if (res.message) {
                    YM.audio.play('click');
                    YM.ui.showModal(res.message);
                }
                return;
            }
            YM.audio.play('click');
            dom.inputPlayerName.value = '';
            dom.inputPlayerName.focus();
            YM.ui.renderPlayers(handleRemovePlayer);
        });

        dom.btnResetScores.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.showModal('Tüm oyuncu puanlarını ve tur sayacını sıfırlamak istiyor musun?', {
                confirmText: 'Sıfırla',
                onConfirm: function () {
                    YM.game.resetMatchScores();
                    YM.ui.renderPlayers(handleRemovePlayer);
                    YM.effects.showToast('Skorlar sıfırlandı', 'info');
                }
            });
        });

        dom.btnClearPlayers.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.showModal('Tüm oyuncu listesini temizlemek istiyor musun?', {
                confirmText: 'Temizle',
                onConfirm: function () {
                    YM.game.clearPlayers();
                    YM.ui.renderPlayers(handleRemovePlayer);
                }
            });
        });

        // Lobby game mode switcher (Kelime Modu vs Soru Modu)
        dom.tabModeWord.addEventListener('click', function () {
            if (YM.state.gameMode === 'word') return;
            YM.audio.play('click');
            YM.game.setGameMode('word');
            YM.ui.renderSettings();
        });

        dom.tabModeQuestion.addEventListener('click', function () {
            if (YM.state.gameMode === 'question') return;
            YM.audio.play('click');
            YM.game.setGameMode('question');
            YM.ui.renderSettings();
            YM.ui.renderQuestionPacks(handleToggleQuestionPack);
        });

        // Lobby categories & studio
        dom.btnToggleSafeCategories.addEventListener('click', function () {
            YM.audio.play('click');
            YM.game.toggleSafeCategories();
            YM.ui.renderCategories(handleToggleCategory);
        });

        dom.btnOpenStudio.addEventListener('click', openStudio);
        dom.btnStudioBack.addEventListener('click', function () {
            YM.audio.play('click');
            returnToLobby();
        });

        // Studio: create category
        dom.formCreateCat.addEventListener('submit', function (e) {
            e.preventDefault();
            YM.audio.play('click');
            var res = YM.studio.createCategory(dom.inputCatName.value, studioSelectedIcon);
            if (!res.ok) {
                YM.ui.showModal(res.message);
                return;
            }
            dom.inputCatName.value = '';
            studioActiveCatId = res.category.id;
            studioEditingWordIdx = null;
            YM.game.selectCategoryIfPresent(res.category.id);
            renderStudioAll();
            YM.effects.showToast('"' + res.category.name + '" oluşturuldu! ✨', 'success');
        });

        // Studio: import JSON toggle & submit
        dom.btnToggleImport.addEventListener('click', function () {
            YM.audio.play('click');
            dom.studioImportBox.classList.toggle('hidden');
        });

        dom.btnDoImport.addEventListener('click', function () {
            YM.audio.play('click');
            var res = YM.studio.importPack(dom.inputImportJson.value);
            if (!res.ok) {
                YM.ui.showModal(res.message);
                return;
            }
            dom.inputImportJson.value = '';
            dom.studioImportBox.classList.add('hidden');
            studioActiveCatId = res.category.id;
            YM.game.selectCategoryIfPresent(res.category.id);
            renderStudioAll();
            YM.effects.showToast(res.count + ' kelimelik paket içe aktarıldı! 📦', 'success');
        });

        // Studio: export, rename, delete category
        dom.btnExportCat.addEventListener('click', function () {
            if (!studioActiveCatId) return;
            YM.audio.play('click');
            var json = YM.studio.exportPack(studioActiveCatId);
            if (!json) return;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(json).then(function () {
                    YM.effects.showToast('Paket JSON panoya kopyalandı! 📋', 'success');
                }).catch(function () {
                    YM.ui.showModal('Panoya erişilemedi. JSON metni konsola yazdırıldı.');
                });
            } else {
                YM.ui.showModal(json);
            }
        });

        dom.btnRenameCat.addEventListener('click', function () {
            if (!studioActiveCatId) return;
            var cat = YM.studio.getById(studioActiveCatId);
            if (!cat) return;
            YM.audio.play('click');
            var nextName = window.prompt('Yeni kategori adını yaz:', cat.name);
            if (nextName === null) return;
            var res = YM.studio.updateCategory(studioActiveCatId, nextName, studioSelectedIcon);
            if (!res.ok) {
                YM.ui.showModal(res.message);
                return;
            }
            renderStudioAll();
            YM.effects.showToast('Kategori güncellendi', 'success');
        });

        dom.btnDeleteCat.addEventListener('click', function () {
            if (!studioActiveCatId) return;
            var cat = YM.studio.getById(studioActiveCatId);
            if (!cat) return;
            YM.audio.play('click');
            YM.ui.showModal('"' + cat.name + '" kategorisini ve içindeki ' + cat.words.length + ' kelimeyi silmek istiyor musun?', {
                confirmText: 'Sil',
                onConfirm: function () {
                    YM.studio.deleteCategory(studioActiveCatId);
                    YM.game.ensureValidSelectedCategories();
                    YM.game.persist();
                    var remaining = YM.studio.getAll();
                    studioActiveCatId = remaining.length > 0 ? remaining[0].id : null;
                    studioEditingWordIdx = null;
                    clearWordFormInputs();
                    renderStudioAll();
                    YM.effects.showToast('Kategori silindi', 'warn');
                }
            });
        });

        // Studio: add or save edited word
        dom.formStudioWord.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!studioActiveCatId) return;
            YM.audio.play('click');

            var payload = {
                word: dom.inputWordText.value,
                easy: dom.inputWordEasy.value,
                medium: dom.inputWordMedium.value,
                hard: dom.inputWordHard.value,
                ultra: dom.inputWordUltra.value
            };

            var res = studioEditingWordIdx !== null
                ? YM.studio.updateWord(studioActiveCatId, studioEditingWordIdx, payload)
                : YM.studio.addWord(studioActiveCatId, payload);

            if (!res.ok) {
                YM.ui.showModal(res.message);
                return;
            }

            var wasEdit = studioEditingWordIdx !== null;
            studioEditingWordIdx = null;
            clearWordFormInputs();
            renderStudioAll();
            dom.inputWordText.focus();
            YM.effects.showToast(wasEdit ? 'Kelime güncellendi ✓' : 'Kelime eklendi ✓', 'success');
        });

        dom.btnCancelWordEdit.addEventListener('click', function () {
            YM.audio.play('click');
            studioEditingWordIdx = null;
            clearWordFormInputs();
            renderStudioAll();
        });

        // Lobby settings
        dom.sliderDifficulty.addEventListener('input', function (e) {
            YM.audio.play('click');
            YM.game.setDifficulty(e.target.value);
            YM.ui.renderSettings();
        });

        dom.selectTimer.addEventListener('change', function (e) {
            YM.audio.play('click');
            YM.game.setTimerMinutes(e.target.value);
        });

        dom.selectMatchMode.addEventListener('change', function (e) {
            YM.audio.play('click');
            YM.game.setMatchMode(e.target.value);
            YM.ui.renderSettings();
        });

        dom.toggleShowCategory.addEventListener('change', function (e) {
            YM.audio.play('click');
            YM.game.setShowCategoryHint(e.target.checked);
        });

        dom.toggleParanoia.addEventListener('change', function (e) {
            YM.audio.play('click');
            YM.game.setParanoiaMode(e.target.checked);
        });

        dom.toggleHoldReveal.addEventListener('change', function (e) {
            YM.audio.play('click');
            YM.game.setHoldToReveal(e.target.checked);
        });

        // Start game / match
        dom.btnStartGame.addEventListener('click', function () {
            var isTargetMode = YM.state.matchMode !== 'free';
            startNewRound(isTargetMode && YM.game.isMatchComplete());
        });

        // Pass screen action
        dom.btnGotoAction.addEventListener('click', function () {
            var phase = YM.state.phase;
            if (phase === 'pass-role') {
                YM.audio.play('reveal');
                YM.audio.vibrate([40]);
                YM.state.phase = 'reveal';
                YM.state.hasRevealedCurrent = false;
                YM.ui.renderRevealScreen();
            } else if (phase === 'pass-vote') {
                YM.audio.play('click');
                YM.audio.vibrate([30]);
                YM.state.phase = 'voting';
                YM.ui.renderVotingScreen(handleVote);
            } else if (phase === 'pass-last-chance') {
                YM.audio.play('reveal');
                YM.audio.vibrate([50]);
                startLastChancePhase();
            }
        });

        // Hold-to-Reveal pointer bindings (works on both touch & mouse, on card AND button!)
        function startHold(e) {
            if (!YM.state.holdToReveal || YM.state.phase !== 'reveal') return;
            if (e.cancelable) e.preventDefault();
            YM.audio.play('hold');
            YM.audio.vibrate([25]);
            YM.state.hasRevealedCurrent = true;
            YM.ui.setRevealVisible(true, true);
        }

        function endHold() {
            if (!YM.state.holdToReveal || YM.state.phase !== 'reveal') return;
            if (dom.roleBlurOverlay.classList.contains('revealed')) {
                YM.audio.play('hide');
            }
            YM.ui.setRevealVisible(false, false);
        }

        [dom.btnHoldReveal, dom.roleCard].forEach(function (el) {
            el.addEventListener('pointerdown', startHold);
            el.addEventListener('contextmenu', function (e) {
                if (YM.state.holdToReveal) e.preventDefault();
            });
        });
        window.addEventListener('pointerup', endHold);
        window.addEventListener('pointercancel', endHold);

        // Classic click-toggle fallback
        dom.btnToggleReveal.addEventListener('click', function () {
            YM.audio.play('click');
            YM.audio.vibrate([30]);
            var nextVisible = !dom.roleBlurOverlay.classList.contains('revealed');
            if (nextVisible) YM.state.hasRevealedCurrent = true;
            YM.ui.setRevealVisible(nextVisible, false);
        });

        // Inline mode switch on reveal screen
        dom.btnSwitchRevealMode.addEventListener('click', function () {
            YM.audio.play('click');
            YM.game.setHoldToReveal(!YM.state.holdToReveal);
            YM.ui.setRevealVisible(false, false);
            YM.ui.applyRevealModeUI();
            YM.ui.renderSettings();
        });

        // Next player
        dom.btnNextPlayer.addEventListener('click', function () {
            if (!YM.state.hasRevealedCurrent) return;
            YM.audio.play('click');
            YM.ui.setRevealVisible(false, false);

            YM.state.currentPlayerIndex++;
            if (YM.state.currentPlayerIndex < YM.state.players.length) {
                showCurrentPassForRole();
            } else {
                startTimerPhase();
            }
        });

        // Question Mode: Reveal real question to the table
        dom.btnRevealRealQuestion.addEventListener('click', function () {
            YM.audio.play('reveal');
            YM.audio.vibrate([60]);
            YM.state.questionRevealed = true;
            YM.ui.renderQuestionRevealState();
        });

        // Discussion timer controls
        dom.btnAdd30s.addEventListener('click', function () {
            YM.audio.play('click');
            YM.state.timerSeconds += 30;
            YM.ui.renderTimer();
            YM.effects.showToast('+30 saniye eklendi ⏱️', 'info');
        });

        dom.btnPauseTimer.addEventListener('click', function () {
            YM.audio.play('click');
            YM.state.timerPaused = !YM.state.timerPaused;
            YM.ui.renderTimer();
        });

        dom.btnSkipTimer.addEventListener('click', function () {
            YM.audio.play('click');
            beginVotingPhase(false, []);
        });

        // Runoff buttons
        dom.btnStartRunoffVote.addEventListener('click', function () {
            YM.audio.play('click');
            beginVotingPhase(true, YM.state.runoffCandidates);
        });

        dom.btnAcceptTie.addEventListener('click', function () {
            YM.audio.play('click');
            var tieOutcome = YM.state.roundTwist === 'all-innocent' ? 'paranoia-innocent-fail' : 'tie';
            finishRound(tieOutcome, lastTallyCache || YM.game.buildVoteBreakdown());
        });

        // Last Chance text form fallback & surrender
        dom.lastChanceForm.addEventListener('submit', function (e) {
            e.preventDefault();
            YM.audio.play('click');
            handleLastChanceGuess(dom.lastChanceInput.value);
        });

        dom.btnLastChanceSurrender.addEventListener('click', function () {
            YM.audio.play('click');
            handleLastChanceGuess('');
        });

        // Result screen buttons
        dom.btnQuickRestart.addEventListener('click', function () {
            if (YM.game.isMatchComplete()) {
                showPodiumScreen();
            } else {
                startNewRound(false);
            }
        });

        dom.btnFinishMatch.addEventListener('click', function () {
            YM.audio.play('click');
            showPodiumScreen();
        });

        dom.btnRestart.addEventListener('click', function () {
            YM.audio.play('click');
            returnToLobby();
        });

        // Share Card PNG download/share
        function handleExportScoreCard() {
            YM.audio.play('click');
            YM.shareCard.downloadOrShare({
                tryShare: true,
                argoAwards: YM.state.argoAwards
            }).then(function (res) {
                if (res && res.ok) {
                    YM.effects.showToast(
                        res.method === 'share' ? 'Skor kartı paylaşıldı! 📤' : 'Skor kartı indirildi! 📸',
                        'success'
                    );
                }
            });
        }

        dom.btnResultShareCard.addEventListener('click', handleExportScoreCard);
        dom.btnPodiumShareCard.addEventListener('click', handleExportScoreCard);

        dom.btnToggleArgoAwards.addEventListener('click', function () {
            YM.audio.play('click');
            YM.game.setArgoAwards(!YM.state.argoAwards);
            YM.ui.renderPodiumAwards();
        });

        // Podium buttons
        dom.btnPodiumNewMatch.addEventListener('click', function () {
            startNewRound(true);
        });

        dom.btnPodiumLobby.addEventListener('click', function () {
            YM.audio.play('click');
            YM.game.resetMatchScores();
            returnToLobby();
        });

        // Generic modal
        dom.modalClose.addEventListener('click', function () {
            YM.audio.play('click');
            var cb = YM.ui.getModalConfirmCallback();
            YM.ui.hideModal();
            if (cb) cb();
        });

        dom.modalCancel.addEventListener('click', function () {
            YM.audio.play('click');
            YM.ui.hideModal();
        });

        dom.modalBackdrop.addEventListener('click', function (e) {
            if (e.target === dom.modalBackdrop) YM.ui.hideModal();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            if (!dom.modalBackdrop.classList.contains('hidden')) YM.ui.hideModal();
            if (!dom.scoreModalBackdrop.classList.contains('hidden')) YM.ui.hideScoreboardModal();
            if (!dom.guideModalBackdrop.classList.contains('hidden')) YM.ui.hideGuideModal();
        });
    }

    function bootstrap() {
        YM.ui.cacheDom();
        YM.studio.init();
        YM.game.init();
        YM.effects.initAmbientEmbers();
        YM.ui.initLobbyCandle();
        refreshLobby();
        bindEvents();
        YM.ui.showScreen('lobby', 'Lobi');

        YM.pwa.registerServiceWorker();
        YM.pwa.initInstallPrompt(function (available) {
            YM.ui.setInstallBannerVisible(available);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }
})(window.YM = window.YM || {});
