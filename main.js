/**
 * （2章体験型）メディア＆炎上デバッグ放送局 — 全マシマシ本体ロジック (main.js)
 */
(function () {
    'use strict';

    const DATA = window.BROADCAST_DATA;
    const STORAGE_KEY = 'ch2_broadcast_mashimashi_v1';

    const sound = new window.LegoSoundEngine({
        bgmTitleSrc: './bgm_title.mp3',
        bgmMainSrc: './bgm_main.mp3',
        titleVol: 0.28,
        mainVol: 0.25
    });

    // 永続データ（全冠★・最速タイム・30秒早押し自己ベスト・全やらかし図鑑）
    function loadSave() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    stars: parsed.stars || {},          // { 1: true, ... }
                    bestExamSec: parsed.bestExamSec || null,
                    blitzBest: parsed.blitzBest || 0,
                    ngFound: Array.isArray(parsed.ngFound) ? parsed.ngFound : []
                };
            }
        } catch (e) {}
        return { stars: {}, bestExamSec: null, blitzBest: 0, ngFound: [] };
    }
    const save = loadSave();
    function persistSave() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (e) {}
        refreshTitleStats();
    }

    // セッション状態（社員証二つ名判定にも活用）
    let activeScene = 'title';
    const completedStages = new Set();
    let liveRating = 48.0;
    let liveCombo = 0;
    let sessionStats = {
        mistakesByStage: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        sawCcLeak: false,
        sawGarbled: false,
        usedCrossCheck: 0,
        lastExamSec: 0
    };

    function shuffled(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    // ==================== ライブ配信風ティッカー＆ハート演出 ====================
    function spawnHeart(emoji = '💖') {
        const layer = document.getElementById('live-heart-layer');
        if (!layer) return;
        const span = document.createElement('span');
        span.className = 'float-heart';
        span.textContent = emoji;
        span.style.right = `${Math.floor(Math.random() * 28)}px`;
        layer.appendChild(span);
        setTimeout(() => span.remove(), 1150);
    }

    function pushLiveEvent(kind, customText) {
        const pool = DATA.liveComments[kind] || DATA.liveComments.idle;
        const msg = customText || pool[Math.floor(Math.random() * pool.length)];

        if (kind === 'good' || kind === 'combo' || kind === 'cross' || kind === 'clear') {
            liveCombo++;
            liveRating = Math.min(99.9, +(liveRating + (liveCombo >= 4 ? 3.8 : 2.1)).toFixed(1));
            spawnHeart(liveCombo >= 5 ? '🔥' : '💖');
        } else if (kind === 'wrong') {
            liveCombo = 0;
            liveRating = Math.max(12.0, +(liveRating - 2.4).toFixed(1));
        } else if (kind === 'disaster') {
            liveCombo = 0;
            liveRating = Math.min(99.9, +(liveRating + 8.5).toFixed(1)); // 炎上で視聴率だけ跳ねるギャグ
            spawnHeart('📸');
        }

        const rEl = document.getElementById('live-rating');
        const cEl = document.getElementById('live-combo');
        const mEl = document.getElementById('live-chat-msg');
        if (rEl) rEl.textContent = `${liveRating.toFixed(1)}%`;
        if (cEl) cEl.textContent = String(liveCombo);
        if (mEl) mEl.textContent = msg;
    }

    function refreshTitleStats() {
        const starCount = Object.keys(save.stars).filter((k) => save.stars[k]).length;
        const stEl = document.getElementById('stat-stars');
        const btEl = document.getElementById('stat-best-time');
        const blEl = document.getElementById('stat-blitz-best');
        const ngEl = document.getElementById('stat-ng-count');
        const hdrNg = document.getElementById('hdr-ng-cnt');

        if (stEl) stEl.textContent = `${starCount} / 5`;
        if (btEl) btEl.textContent = save.bestExamSec ? `${save.bestExamSec.toFixed(1)}秒` : '--';
        if (blEl) blEl.textContent = `${save.blitzBest} pts`;
        if (ngEl) ngEl.textContent = `${save.ngFound.length} / 3`;
        if (hdrNg) hdrNg.textContent = `${save.ngFound.length}/3`;

        for (let i = 1; i <= 5; i++) {
            const rm = document.getElementById(`rm-star-${i}`);
            if (rm) rm.textContent = save.stars[i] ? '★' : '';
        }
    }

    // ==================== 画面遷移 ====================
    const screens = {
        title: document.getElementById('screen-title'),
        1: document.getElementById('screen-stage1'),
        2: document.getElementById('screen-stage2'),
        3: document.getElementById('screen-stage3'),
        4: document.getElementById('screen-stage4'),
        5: document.getElementById('screen-stage5'),
        blitz: document.getElementById('screen-blitz'),
        result: document.getElementById('screen-result')
    };
    const stageNav = document.getElementById('stage-nav');

    function showScreen(key) {
        stopBlitzTimer();
        stopExamTimer();
        Object.values(screens).forEach((s) => { if (s) s.classList.remove('active'); });
        if (screens[key]) screens[key].classList.add('active');

        if (key === 'title') {
            activeScene = 'title';
            if (stageNav) stageNav.classList.add('hidden');
            sound.playBgm('title');
            refreshTitleStats();
        } else {
            activeScene = 'main';
            if (stageNav) stageNav.classList.remove('hidden');
            sound.playBgm('main');
        }

        document.querySelectorAll('.stage-pill').forEach((btn) => {
            const st = btn.dataset.stage;
            btn.classList.toggle('active', String(key) === st);
            btn.classList.toggle('done', completedStages.has(Number(st)));
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goToStage(key) {
        showScreen(key);
        if (key === 1) initStage1(0);
        else if (key === 2) initStage2Matrix();
        else if (key === 3) initStage3();
        else if (key === 4) initStage4();
        else if (key === 5) initStage5(null);
        else if (key === 'blitz') initBlitz();
    }

    // ヘッダー＆タイトルボタン接続
    const btnAudio = document.getElementById('btn-audio');
    if (btnAudio) btnAudio.addEventListener('click', () => sound.toggleMute(btnAudio, activeScene));

    const btnHome = document.getElementById('btn-home');
    if (btnHome) btnHome.addEventListener('click', () => { sound.playClick(); showScreen('title'); });

    document.querySelectorAll('.stage-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
            sound.playClick();
            const v = btn.dataset.stage === 'blitz' ? 'blitz' : Number(btn.dataset.stage);
            goToStage(v);
        });
    });
    document.querySelectorAll('.rm-chip[data-jump]').forEach((btn) => {
        btn.addEventListener('click', () => {
            sound.playClick();
            goToStage(Number(btn.dataset.jump));
        });
    });

    const btnStartAll = document.getElementById('btn-start-all');
    if (btnStartAll) btnStartAll.addEventListener('click', () => { sound.playClick(); goToStage(1); });

    const btnJumpExam = document.getElementById('btn-jump-exam');
    if (btnJumpExam) btnJumpExam.addEventListener('click', () => { sound.playClick(); goToStage(5); });

    const btnStartBlitz = document.getElementById('btn-start-blitz');
    if (btnStartBlitz) btnStartBlitz.addEventListener('click', () => { sound.playClick(); goToStage('blitz'); });

    // ==================== オシロスコープ演出（STAGE 1） ====================
    let oscRatio = 0;
    let oscPhase = 0;
    const oscCanvas = document.getElementById('osc-canvas');
    function drawOsc() {
        if (oscCanvas) {
            const ctx = oscCanvas.getContext('2d');
            if (ctx) {
                const W = oscCanvas.width;
                const H = oscCanvas.height;
                ctx.clearRect(0, 0, W, H);
                ctx.fillStyle = '#050914';
                ctx.fillRect(0, 0, W, H);
                ctx.strokeStyle = 'rgba(0, 229, 255, 0.16)';
                ctx.beginPath();
                ctx.moveTo(0, H / 2);
                ctx.lineTo(W, H / 2);
                ctx.stroke();

                ctx.strokeStyle = oscRatio >= 1 ? '#A3E635' : (oscRatio >= 0.5 ? '#FACC15' : '#FF3B6B');
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                const noiseAmp = (1 - oscRatio) * 16;
                for (let x = 0; x < W; x += 3) {
                    const clean = Math.sin((x / W) * Math.PI * 4 + oscPhase) * 14;
                    const jitter = (Math.sin(x * 1.7 + oscPhase * 5) * 0.6 + Math.cos(x * 3.1 - oscPhase * 3) * 0.4) * noiseAmp;
                    const y = H / 2 + clean * (0.35 + 0.65 * oscRatio) + jitter;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
        }
        oscPhase += 0.12;
        requestAnimationFrame(drawOsc);
    }
    requestAnimationFrame(drawOsc);

    // ==================== STAGE 1: メディア3側面＆記録/通信仕分け ====================
    let s1RoundIdx = 0;
    let s1SelectedCardId = null;
    let s1PlacedIds = new Set();

    function updateS1MissionHighlight() {
        const st1 = document.getElementById('s1-step1');
        const st2 = document.getElementById('s1-step2');
        if (st1) st1.classList.toggle('active', !s1SelectedCardId);
        if (st2) st2.classList.toggle('active', Boolean(s1SelectedCardId));
        document.querySelectorAll('#s1-racks .rack-box').forEach((r) => {
            r.classList.toggle('ready-drop', Boolean(s1SelectedCardId));
        });
    }

    function initStage1(roundIdx) {
        if (roundIdx === 0) sessionStats.mistakesByStage[1] = 0;
        s1RoundIdx = roundIdx;
        s1SelectedCardId = null;
        s1PlacedIds = new Set();
        const round = DATA.stage1Rounds[roundIdx];

        const titleEl = document.getElementById('s1-round-title');
        if (titleEl) titleEl.textContent = round.roundTitle;
        const fb = document.getElementById('s1-feedback-text');
        if (fb) fb.textContent = roundIdx === 0
            ? 'ノイズまみれの電波を直すバナ！下のカードを1枚選んで、上の正しい放送ラックをタップするバナ！'
            : '第2ラウンド突入ペン！記録・通信・マスメディアを仕分けてノイズを0%にするペン！';

        const nextBtn = document.getElementById('btn-s1-next');
        if (nextBtn) nextBtn.classList.add('hidden');

        const racksEl = document.getElementById('s1-racks');
        if (racksEl) {
            racksEl.innerHTML = '';
            round.racks.forEach((rack) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'rack-box';
                btn.dataset.rack = rack.id;
                btn.innerHTML = `
                    <div class="rack-head"><span>${rack.icon}</span><span>${rack.name}</span></div>
                    <div class="rack-sub">${rack.sub}</div>
                    <div class="rack-placed" id="rack-placed-${rack.id}"></div>
                `;
                btn.addEventListener('click', () => handleStage1RackClick(rack.id, btn));
                racksEl.appendChild(btn);
            });
        }

        const trayEl = document.getElementById('s1-tray');
        if (trayEl) {
            trayEl.innerHTML = '';
            shuffled(round.cards).forEach((card) => {
                const cBtn = document.createElement('button');
                cBtn.type = 'button';
                cBtn.className = 'drag-card';
                cBtn.dataset.cardId = card.id;
                cBtn.innerHTML = `<span>${card.icon}</span><span>${card.label}</span>`;
                cBtn.addEventListener('click', () => {
                    if (s1PlacedIds.has(card.id)) return;
                    sound.playClick();
                    s1SelectedCardId = (s1SelectedCardId === card.id) ? null : card.id;
                    document.querySelectorAll('#s1-tray .drag-card').forEach((el) => {
                        el.classList.toggle('selected', el.dataset.cardId === s1SelectedCardId);
                    });
                    updateS1MissionHighlight();
                });
                trayEl.appendChild(cBtn);
            });
        }
        updateStage1Osc();
        updateS1MissionHighlight();
    }

    function updateStage1Osc() {
        const totalAll = DATA.stage1Rounds[0].cards.length + DATA.stage1Rounds[1].cards.length;
        const doneAll = (s1RoundIdx === 1 ? DATA.stage1Rounds[0].cards.length : 0) + s1PlacedIds.size;
        oscRatio = doneAll / totalAll;
        const stEl = document.getElementById('osc-status');
        if (stEl) {
            if (oscRatio >= 1) {
                stEl.textContent = 'CLEAR 100%';
                stEl.className = 'osc-status clear';
            } else {
                stEl.textContent = `NOISE ${Math.round((1 - oscRatio) * 100)}%`;
                stEl.className = 'osc-status noisy';
            }
        }
    }

    function handleStage1RackClick(rackId, rackEl) {
        const round = DATA.stage1Rounds[s1RoundIdx];
        const fb = document.getElementById('s1-feedback-text');
        if (!s1SelectedCardId) {
            if (fb) fb.textContent = '先に下のトレイから仕分けカードを1枚タップして選ぶバナ！';
            return;
        }
        const card = round.cards.find((c) => c.id === s1SelectedCardId);
        if (!card) return;

        if (card.target === rackId) {
            sound.playLightOn();
            s1PlacedIds.add(card.id);
            const cardBtn = document.querySelector(`#s1-tray .drag-card[data-card-id="${card.id}"]`);
            if (cardBtn) { cardBtn.classList.remove('selected'); cardBtn.disabled = true; }
            const placedWrap = document.getElementById(`rack-placed-${rackId}`);
            if (placedWrap) {
                const chip = document.createElement('div');
                chip.className = 'placed-chip';
                chip.textContent = `✓ ${card.icon} ${card.label}`;
                placedWrap.appendChild(chip);
            }
            s1SelectedCardId = null;
            updateStage1Osc();
            updateS1MissionHighlight();
            pushLiveEvent(liveCombo >= 3 ? 'combo' : 'good');

            if (s1PlacedIds.size === round.cards.length) {
                sound.playSuccess();
                const nextBtn = document.getElementById('btn-s1-next');
                if (s1RoundIdx === 0) {
                    if (fb) fb.textContent = 'ROUND 1 クリアバナ！次は「記録・通信・マスメディア」の仕分けに進むバナ！';
                    if (nextBtn) {
                        nextBtn.textContent = 'ROUND 2 へ進む ▶';
                        nextBtn.classList.remove('hidden');
                        nextBtn.onclick = () => { sound.playClick(); initStage1(1); };
                    }
                } else {
                    completedStages.add(1);
                    if (sessionStats.mistakesByStage[1] === 0) { save.stars[1] = true; persistSave(); }
                    if (fb) fb.textContent = '電波クリア100%達成バナ！次は STAGE 2「同期・非同期マトリクス」へ進むバナ！';
                    if (nextBtn) {
                        nextBtn.textContent = 'STAGE 2：同期マトリクスへ ▶';
                        nextBtn.classList.remove('hidden');
                        nextBtn.onclick = () => { sound.playClick(); goToStage(2); };
                    }
                }
            } else {
                if (fb) fb.textContent = `ナイス装着！「${card.label}」がノイズを1段減らしたバナ！（残り ${round.cards.length - s1PlacedIds.size} 枚）`;
            }
        } else {
            sound.playHarisen();
            sessionStats.mistakesByStage[1]++;
            pushLiveEvent('wrong');
            rackEl.classList.remove('shake');
            void rackEl.offsetWidth;
            rackEl.classList.add('shake');
            if (fb) fb.textContent = card.wrongTip;
        }
    }

    // ==================== STAGE 2: 同期マトリクス＆人数4分類 ====================
    let s2Mode = 'matrix';
    let s2SelectedId = null;
    let s2PlacedIds = new Set();

    function updateS2Steps() {
        const st1 = document.getElementById('s2-step1');
        const st2 = document.getElementById('s2-step2');
        if (st1) st1.classList.toggle('active', !s2SelectedId);
        if (st2) st2.classList.toggle('active', Boolean(s2SelectedId));
        document.querySelectorAll('#screen-stage2 .mx-cell').forEach((c) => {
            c.classList.toggle('ready-drop', Boolean(s2SelectedId) && !c.classList.contains('filled'));
        });
    }

    function initStage2Matrix() {
        sessionStats.mistakesByStage[2] = 0;
        s2Mode = 'matrix';
        s2SelectedId = null;
        s2PlacedIds = new Set();

        const titleEl = document.getElementById('s2-title');
        if (titleEl) titleEl.textContent = 'ROUND 1 / 2：位置関係 × 同期性 2×2マトリクス配車（p.41）';
        const progEl = document.getElementById('s2-progress');
        if (progEl) progEl.textContent = '0 / 4 配置済み';
        const mWrap = document.getElementById('s2-matrix-wrap');
        const cWrap = document.getElementById('s2-counts-wrap');
        if (mWrap) mWrap.classList.remove('hidden');
        if (cWrap) cWrap.classList.add('hidden');
        const nextBtn = document.getElementById('btn-s2-next');
        if (nextBtn) nextBtn.classList.add('hidden');

        document.querySelectorAll('#s2-matrix-wrap .mx-cell').forEach((cell) => {
            cell.classList.remove('filled', 'shake', 'ready-drop');
            const id = cell.dataset.cell;
            const slot = document.getElementById(`slot-${id}`);
            if (slot) slot.textContent = id === 'direct_async' ? 'ここに配置（注意！）' : 'ここに配置';
            cell.onclick = () => handleStage2SlotClick(id, cell, DATA.stage2Matrix.cards);
        });

        renderStage2Tray(DATA.stage2Matrix.cards);
        const fb = document.getElementById('s2-feedback-text');
        if (fb) fb.textContent = '教科書p.41の超頻出マトリクスバナ！「直接×非同期」の矛盾マスは封印スタンプを押すバナ！';
        updateS2Steps();
    }

    function initStage2Counts() {
        s2Mode = 'counts';
        s2SelectedId = null;
        s2PlacedIds = new Set();

        const titleEl = document.getElementById('s2-title');
        if (titleEl) titleEl.textContent = 'ROUND 2 / 2：発信者・受信者の人数4分類ボード（p.40）';
        const progEl = document.getElementById('s2-progress');
        if (progEl) progEl.textContent = '0 / 4 配置済み';
        const mWrap = document.getElementById('s2-matrix-wrap');
        const cWrap = document.getElementById('s2-counts-wrap');
        if (mWrap) mWrap.classList.add('hidden');
        if (cWrap) cWrap.classList.remove('hidden');
        const nextBtn = document.getElementById('btn-s2-next');
        if (nextBtn) nextBtn.classList.add('hidden');

        const grid = document.getElementById('s2-counts-grid');
        if (grid) {
            grid.innerHTML = '';
            DATA.stage2Counts.slots.forEach((sl) => {
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'mx-cell';
                cell.dataset.cell = sl.id;
                cell.innerHTML = `
                    <span class="mx-tag">${sl.title}</span>
                    <div class="rack-sub">${sl.sub}</div>
                    <div class="mx-slot" id="cslot-${sl.id}">ここに配置</div>
                `;
                cell.addEventListener('click', () => handleStage2SlotClick(sl.id, cell, DATA.stage2Counts.cards));
                grid.appendChild(cell);
            });
        }

        renderStage2Tray(DATA.stage2Counts.cards);
        const fb = document.getElementById('s2-feedback-text');
        if (fb) fb.textContent = 'おにぎり監査官の出番ムス！特に「多対1（逆マスコミ型）」の代表例を見抜くムス！';
        updateS2Steps();
    }

    function renderStage2Tray(cards) {
        const tray = document.getElementById('s2-tray');
        if (!tray) return;
        tray.innerHTML = '';
        shuffled(cards).forEach((card) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'drag-card';
            btn.dataset.cardId = card.id;
            btn.innerHTML = `<span>${card.icon}</span><span>${card.label}</span>`;
            btn.addEventListener('click', () => {
                if (s2PlacedIds.has(card.id)) return;
                sound.playClick();
                s2SelectedId = (s2SelectedId === card.id) ? null : card.id;
                document.querySelectorAll('#s2-tray .drag-card').forEach((el) => {
                    el.classList.toggle('selected', el.dataset.cardId === s2SelectedId);
                });
                updateS2Steps();
            });
            tray.appendChild(btn);
        });
    }

    function handleStage2SlotClick(slotId, cellEl, cards) {
        const fb = document.getElementById('s2-feedback-text');
        if (cellEl.classList.contains('filled')) return;
        if (!s2SelectedId) {
            if (fb) fb.textContent = '先に下の配車待ちカードをタップして選ぶバナ！';
            return;
        }
        const card = cards.find((c) => c.id === s2SelectedId);
        if (!card) return;

        if (card.target === slotId) {
            sound.playLightOn();
            s2PlacedIds.add(card.id);
            cellEl.classList.add('filled');
            const slotTextEl = cellEl.querySelector('.mx-slot');
            if (slotTextEl) slotTextEl.textContent = `✓ ${card.icon} ${card.label}`;
            const cardBtn = document.querySelector(`#s2-tray .drag-card[data-card-id="${card.id}"]`);
            if (cardBtn) { cardBtn.classList.remove('selected'); cardBtn.disabled = true; }
            s2SelectedId = null;

            const progEl = document.getElementById('s2-progress');
            if (progEl) progEl.textContent = `${s2PlacedIds.size} / ${cards.length} 配置済み`;
            updateS2Steps();
            pushLiveEvent(liveCombo >= 3 ? 'combo' : 'good');

            if (s2PlacedIds.size === cards.length) {
                sound.playSuccess();
                const nextBtn = document.getElementById('btn-s2-next');
                if (s2Mode === 'matrix') {
                    if (fb) fb.textContent = 'マトリクス完璧バナ！「直接×非同期＝該当なし」を封印できたバナ！次は人数4分類へ進むバナ！';
                    if (nextBtn) {
                        nextBtn.textContent = 'ROUND 2：人数4分類へ ▶';
                        nextBtn.classList.remove('hidden');
                        nextBtn.onclick = () => { sound.playClick(); initStage2Counts(); };
                    }
                } else {
                    completedStages.add(2);
                    if (sessionStats.mistakesByStage[2] === 0) { save.stars[2] = true; persistSave(); }
                    if (fb) fb.textContent = '人数4分類も完全制覇ムス！次は STAGE 3「地雷メール To/CC/BCC 炎上阻止」へ急ぐムス！';
                    if (nextBtn) {
                        nextBtn.textContent = 'STAGE 3：地雷メール添削へ ▶';
                        nextBtn.classList.remove('hidden');
                        nextBtn.onclick = () => { sound.playClick(); goToStage(3); };
                    }
                }
            } else {
                if (fb) fb.textContent = `ピッタリ配車できたバナ！「${card.label}」OK！（残り ${cards.length - s2PlacedIds.size} 枚）`;
            }
        } else {
            sound.playHarisen();
            sessionStats.mistakesByStage[2]++;
            pushLiveEvent('wrong');
            cellEl.classList.remove('shake');
            void cellEl.offsetWidth;
            cellEl.classList.add('shake');
            if (fb) fb.textContent = card.wrongTip;
        }
    }

    // ==================== STAGE 3: 地雷メール To/CC/BCC ＋ リアル事故プレビュー ====================
    let s3FixedSet = new Set();
    let s3ActiveBugId = null;

    function initStage3() {
        sessionStats.mistakesByStage[3] = 0;
        s3FixedSet = new Set();
        s3ActiveBugId = null;

        DATA.stage3Fixes.forEach((item) => {
            const row = document.getElementById(`mail-bug-${item.id}`);
            const val = document.getElementById(`mail-val-${item.id}`);
            const pill = document.getElementById(`mail-pill-${item.id}`);
            if (row) {
                row.classList.remove('fixed', 'active-edit');
                row.onclick = () => openStage3Fix(item.id);
            }
            if (val) val.textContent = item.badLabel;
            if (pill) pill.textContent = '⚠️ 要修正';
        });

        const panel = document.getElementById('s3-editor-panel');
        if (panel) panel.classList.add('hidden');
        updateStage3Meter();

        const fb = document.getElementById('s3-feedback-text');
        if (fb) fb.textContent = '赤い「⚠️ 要修正」3か所を直すペン！気になる人は「💥 あえてこのまま送信テスト」で炎上事故も体験できるペン…';

        const sendBtn = document.getElementById('btn-s3-send');
        if (sendBtn) {
            sendBtn.onclick = () => {
                if (s3FixedSet.size < DATA.stage3Fixes.length) return;
                sound.playSuccess();
                completedStages.add(3);
                if (sessionStats.mistakesByStage[3] === 0) { save.stars[3] = true; persistSave(); }
                goToStage(4);
            };
        }

        const simBtn = document.getElementById('btn-s3-sim');
        if (simBtn) {
            simBtn.onclick = () => triggerMailDisasterPreview();
        }
    }

    function triggerMailDisasterPreview() {
        // 未修正の項目のうち「まだやらかし図鑑に未回収のもの」を優先して見せる！
        const unfixed = DATA.stage3Fixes.filter((f) => !s3FixedSet.has(f.id));
        if (unfixed.length === 0) {
            const fb = document.getElementById('s3-feedback-text');
            if (fb) fb.textContent = 'もう3か所とも完璧に直ったから事故は起きないバナ！そのまま「安全に一斉送信」を押すバナ！';
            return;
        }
        const priority = unfixed.find((f) => !save.ngFound.includes(f.ngId)) || unfixed[0];
        const ng = DATA.ngGallery[priority.ngId];
        if (!ng) return;

        sound.playAlert();
        if (ng.id === 'cc_leak') sessionStats.sawCcLeak = true;
        if (ng.id === 'garbled_text') sessionStats.sawGarbled = true;

        if (!save.ngFound.includes(ng.id)) {
            save.ngFound.push(ng.id);
            persistSave();
        }
        pushLiveEvent('disaster');

        const modal = document.getElementById('modal-disaster');
        const badge = document.getElementById('dis-badge');
        const title = document.getElementById('dis-title');
        const img = document.getElementById('dis-img');
        const pTitle = document.getElementById('dis-preview-title');
        const pBody = document.getElementById('dis-preview-body');
        const lesson = document.getElementById('dis-lesson');
        const unlock = document.getElementById('dis-ng-unlock');

        if (badge) badge.textContent = ng.badge;
        if (title) title.textContent = ng.title;
        if (img) {
            if (ng.img) { img.src = ng.img; img.classList.remove('hidden'); }
            else img.classList.add('hidden');
        }
        if (pTitle) pTitle.textContent = ng.previewTitle;
        if (pBody) pBody.innerHTML = ng.previewHtml;
        if (lesson) lesson.textContent = ng.lesson;
        if (unlock) unlock.textContent = `🕵️ やらかし図鑑に記録！（現在 ${save.ngFound.length} / 3 制覇）`;
        if (modal) modal.classList.remove('hidden');
    }

    function updateStage3Meter() {
        const total = DATA.stage3Fixes.length;
        const left = total - s3FixedSet.size;
        const pct = Math.round((left / total) * 100);
        const pctEl = document.getElementById('s3-flame-pct');
        const fillEl = document.getElementById('s3-flame-fill');
        const sendBtn = document.getElementById('btn-s3-send');
        const simBtn = document.getElementById('btn-s3-sim');
        const st1 = document.getElementById('s3-step1');
        const st2 = document.getElementById('s3-step2');

        if (pctEl) pctEl.textContent = left === 0 ? '0% SAFE!' : `${pct}%`;
        if (fillEl) {
            fillEl.style.width = left === 0 ? '100%' : `${pct}%`;
            fillEl.classList.toggle('safe', left === 0);
        }
        if (st1) st1.classList.toggle('active', left > 0);
        if (st2) st2.classList.toggle('active', left === 0);
        if (simBtn) simBtn.classList.toggle('hidden', left === 0);

        if (sendBtn) {
            if (left === 0) {
                sendBtn.disabled = false;
                sendBtn.textContent = '📨 安全に一斉送信して STAGE 4 へ ▶';
            } else {
                sendBtn.disabled = true;
                sendBtn.textContent = `📨 安全に一斉送信する（あと${left}か所修正）`;
            }
        }
    }

    function openStage3Fix(bugId) {
        if (s3FixedSet.has(bugId)) return;
        sound.playClick();
        s3ActiveBugId = bugId;
        const item = DATA.stage3Fixes.find((x) => x.id === bugId);
        if (!item) return;

        DATA.stage3Fixes.forEach((x) => {
            const row = document.getElementById(`mail-bug-${x.id}`);
            if (row) row.classList.toggle('active-edit', x.id === bugId);
        });

        const panel = document.getElementById('s3-editor-panel');
        const promptEl = document.getElementById('s3-editor-prompt');
        const optsEl = document.getElementById('s3-editor-options');
        if (panel) panel.classList.remove('hidden');
        if (promptEl) promptEl.textContent = `🔧 【${item.fieldName}】${item.prompt}`;
        if (optsEl) {
            optsEl.innerHTML = '';
            shuffled(item.options).forEach((opt) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'fix-opt-btn';
                btn.textContent = opt.text;
                btn.addEventListener('click', () => {
                    const fb = document.getElementById('s3-feedback-text');
                    if (opt.ok) {
                        sound.playLightOn();
                        btn.classList.add('correct');
                        s3FixedSet.add(bugId);
                        s3ActiveBugId = null;
                        const row = document.getElementById(`mail-bug-${bugId}`);
                        const val = document.getElementById(`mail-val-${bugId}`);
                        const pill = document.getElementById(`mail-pill-${bugId}`);
                        if (row) { row.classList.remove('active-edit'); row.classList.add('fixed'); }
                        if (val) val.textContent = item.goodLabel;
                        if (pill) pill.textContent = '✓ 安全';
                        if (panel) panel.classList.add('hidden');
                        if (fb) fb.textContent = opt.feedback;
                        pushLiveEvent('good');
                        updateStage3Meter();
                        if (s3FixedSet.size === DATA.stage3Fixes.length) sound.playSuccess();
                    } else {
                        sound.playHarisen();
                        sessionStats.mistakesByStage[3]++;
                        pushLiveEvent('wrong');
                        btn.classList.add('wrong');
                        if (fb) fb.textContent = opt.feedback;
                    }
                });
                optsEl.appendChild(btn);
            });
        }
        updateStage3Meter();
    }

    // ==================== STAGE 4: 2画面タブ切替クロスチェック査察 ====================
    let s4Idx = 0;
    let s4DangerFound = false;
    let s4CheckedOfficial = false;

    function switchStage4Tab(tab) {
        const postPane = document.getElementById('s4-pane-post');
        const offPane = document.getElementById('s4-pane-official');
        const btnPost = document.getElementById('btn-s4tab-post');
        const btnOff = document.getElementById('btn-s4tab-official');
        if (postPane) postPane.classList.toggle('hidden', tab !== 'post');
        if (offPane) offPane.classList.toggle('hidden', tab !== 'official');
        if (btnPost) btnPost.classList.toggle('active', tab === 'post');
        if (btnOff) btnOff.classList.toggle('active', tab === 'official');

        if (tab === 'official' && !s4CheckedOfficial) {
            s4CheckedOfficial = true;
            sessionStats.usedCrossCheck++;
            const badge = document.getElementById('s4-cross-badge');
            if (badge) { badge.textContent = '✓ 照合済'; badge.classList.add('checked'); }
            const st0 = document.getElementById('s4-step0');
            const st1 = document.getElementById('s4-step1');
            if (st0) st0.classList.remove('active');
            if (st1 && !s4DangerFound) st1.classList.add('active');
            pushLiveEvent('cross');
        }
    }

    const btnS4Post = document.getElementById('btn-s4tab-post');
    const btnS4Off = document.getElementById('btn-s4tab-official');
    const btnS4BackPost = document.getElementById('btn-s4-back-post');
    if (btnS4Post) btnS4Post.addEventListener('click', () => { sound.playClick(); switchStage4Tab('post'); });
    if (btnS4Off) btnS4Off.addEventListener('click', () => { sound.playClick(); switchStage4Tab('official'); });
    if (btnS4BackPost) btnS4BackPost.addEventListener('click', () => { sound.playClick(); switchStage4Tab('post'); });

    function initStage4() {
        sessionStats.mistakesByStage[4] = 0;
        s4Idx = 0;
        renderStage4Case();
    }

    function renderStage4Case() {
        s4DangerFound = false;
        s4CheckedOfficial = false;
        const c = DATA.stage4Cases[s4Idx];

        const progEl = document.getElementById('s4-progress');
        if (progEl) progEl.textContent = `CASE ${s4Idx + 1} / ${DATA.stage4Cases.length}`;
        const hEl = document.getElementById('s4-handle');
        const aEl = document.getElementById('s4-account');
        const bEl = document.getElementById('s4-badge');
        const oTitle = document.getElementById('s4-official-title');
        const oList = document.getElementById('s4-official-list');
        const cBadge = document.getElementById('s4-cross-badge');

        if (hEl) hEl.textContent = c.handle;
        if (aEl) aEl.textContent = c.account;
        if (bEl) bEl.textContent = c.badge;
        if (oTitle) oTitle.textContent = c.officialTitle;
        if (oList) {
            oList.innerHTML = '';
            c.officialBody.forEach((line) => {
                const li = document.createElement('li');
                li.textContent = line;
                oList.appendChild(li);
            });
        }
        if (cBadge) { cBadge.textContent = '未確認'; cBadge.classList.remove('checked'); }

        const st0 = document.getElementById('s4-step0');
        const st1 = document.getElementById('s4-step1');
        const st2 = document.getElementById('s4-step2');
        if (st0) st0.classList.add('active');
        if (st1) st1.classList.remove('active');
        if (st2) st2.classList.remove('active');

        switchStage4Tab('post');
        const panel = document.getElementById('s4-action-panel');
        const nextBtn = document.getElementById('btn-s4-next');
        if (panel) panel.classList.add('hidden');
        if (nextBtn) nextBtn.classList.add('hidden');

        const fb = document.getElementById('s4-feedback-text');
        if (fb) fb.textContent = '「🏛️ 公式1次情報で照合」タブと見比べてから、SNS投稿内の危ない1行をタップするムス！';

        const segsEl = document.getElementById('s4-segments');
        if (segsEl) {
            segsEl.innerHTML = '';
            c.segments.forEach((seg) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'sns-seg-btn';
                btn.dataset.segId = seg.id;
                btn.textContent = seg.text;
                btn.addEventListener('click', () => {
                    if (s4DangerFound) return;
                    if (seg.isDanger) {
                        sound.playLightOn();
                        s4DangerFound = true;
                        btn.classList.add('caught');
                        if (st0) st0.classList.remove('active');
                        if (st1) st1.classList.remove('active');
                        if (st2) st2.classList.add('active');
                        if (fb) fb.textContent = '🎯 危険フレーズ確保！下のデバッグ処置から正しい対応を選ぶムス！';
                        pushLiveEvent('good');
                        showStage4Actions(c, btn);
                    } else {
                        sound.playHarisen();
                        sessionStats.mistakesByStage[4]++;
                        pushLiveEvent('wrong');
                        btn.classList.add('safe-miss');
                        if (fb) fb.textContent = 'そこは公式情報と一致していて問題ないムス！公式タブを見比べて別の1行を探すムス！';
                    }
                });
                segsEl.appendChild(btn);
            });
        }
    }

    function showStage4Actions(c, dangerBtn) {
        const panel = document.getElementById('s4-action-panel');
        const promptEl = document.getElementById('s4-action-prompt');
        const optsEl = document.getElementById('s4-action-options');
        const nextBtn = document.getElementById('btn-s4-next');
        const fb = document.getElementById('s4-feedback-text');

        if (panel) panel.classList.remove('hidden');
        if (promptEl) promptEl.textContent = `🛡️ ${c.actionPrompt}`;
        if (optsEl) {
            optsEl.innerHTML = '';
            shuffled(c.actions).forEach((act) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'fix-opt-btn';
                btn.textContent = act.text;
                btn.addEventListener('click', () => {
                    if (act.ok) {
                        sound.playSuccess();
                        btn.classList.add('correct');
                        if (dangerBtn) { dangerBtn.classList.remove('caught'); dangerBtn.classList.add('resolved'); }
                        optsEl.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                        if (fb) fb.textContent = act.feedback;
                        pushLiveEvent('good');
                        if (nextBtn) {
                            const isLast = s4Idx === DATA.stage4Cases.length - 1;
                            nextBtn.textContent = isLast ? 'STAGE 5：共通テスト実践8問へ ▶' : '次のケースへ ▶';
                            nextBtn.classList.remove('hidden');
                            nextBtn.onclick = () => {
                                sound.playClick();
                                if (isLast) {
                                    completedStages.add(4);
                                    if (sessionStats.mistakesByStage[4] === 0) { save.stars[4] = true; persistSave(); }
                                    goToStage(5);
                                } else {
                                    s4Idx++;
                                    renderStage4Case();
                                }
                            };
                        }
                    } else {
                        sound.playHarisen();
                        sessionStats.mistakesByStage[4]++;
                        pushLiveEvent('wrong');
                        btn.classList.add('wrong');
                        if (fb) fb.textContent = act.feedback;
                    }
                });
                optsEl.appendChild(btn);
            });
        }
    }

    // ==================== STAGE 5: 共通テスト実践 8問試験（赤ペン消去法＋タイマー） ====================
    let examPool = [];
    let examIdx = 0;
    let examCorrect = 0;
    let examWrongList = [];
    let examIsRetry = false;
    let examStartMs = 0;
    let examTimerId = null;

    function stopExamTimer() {
        if (examTimerId) { clearInterval(examTimerId); examTimerId = null; }
    }
    function formatSec(sec) {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function initStage5(retrySubset) {
        stopExamTimer();
        examIsRetry = Boolean(retrySubset && retrySubset.length);
        examPool = examIsRetry ? retrySubset.slice() : DATA.examQuestions.slice();
        examIdx = 0;
        examCorrect = 0;
        examWrongList = [];
        examStartMs = Date.now();

        const timerEl = document.getElementById('exam-timer');
        if (timerEl) timerEl.textContent = '⏱️ 00:00';
        examTimerId = setInterval(() => {
            const sec = (Date.now() - examStartMs) / 1000;
            if (timerEl) timerEl.textContent = `⏱️ ${formatSec(sec)}`;
        }, 250);

        const modeLbl = document.getElementById('exam-mode-label');
        if (modeLbl) {
            modeLbl.textContent = examIsRetry
                ? `RETRY MODE // 間違えた問題だけ再特訓（全${examPool.length}問）`
                : `FINAL EXAM // 共通テスト実践（全${examPool.length}問）`;
        }
        renderExamQuestion();
    }

    function buildExamVisual(q) {
        const tp = (q && q.topic) || '';
        if (tp.includes('3側面')) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="メディアの3側面ボックス図">
                <rect x="12" y="14" width="166" height="66" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/><text x="95" y="38" font-size="11.5" font-weight="900" fill="#7DD3FC" text-anchor="middle">情報メディア</text><text x="95" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">テレビ・新聞・Web等</text>
                <rect x="187" y="14" width="166" height="66" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.8"/><text x="270" y="38" font-size="11.5" font-weight="900" fill="#FEF08A" text-anchor="middle">表現メディア</text><text x="270" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">情報の中身の形（？）</text>
                <rect x="362" y="14" width="166" height="66" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/><text x="445" y="38" font-size="11.5" font-weight="900" fill="#86EFAC" text-anchor="middle">伝達メディア</text><text x="445" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">記録・通信の手段</text>
            </svg>`;
        }
        if (tp.includes('表現メディアの特性')) {
            return `<table>
                <thead><tr><th>種類</th><th>情報量</th><th>一覧性</th><th>主な特徴</th></tr></thead>
                <tbody>
                    <tr><td><strong>文字</strong></td><td>小</td><td>高</td><td>正確な定義・記録に向く</td></tr>
                    <tr><td><strong>静止画・図</strong></td><td>中</td><td>高</td><td>関係や傾向を直感把握</td></tr>
                    <tr><td><strong>音声・動画</strong></td><td>大</td><td>低</td><td>時間に沿って臨場感伝達</td></tr>
                </tbody>
            </table>`;
        }
        if (tp.includes('マスメディア')) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="マスメディア1対多とネット多対多比較図">
                <rect x="14" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="137" y="34" font-size="11.5" font-weight="900" fill="#7DD3FC" text-anchor="middle">マスメディア（1 対 多）</text>
                <text x="137" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">放送局 → 一方向で同時配信</text>
                <rect x="280" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/>
                <text x="403" y="34" font-size="11.5" font-weight="900" fill="#F9A8D4" text-anchor="middle">インターネット（多 対 多）</text>
                <text x="403" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">誰でも発信＆双方向コメント</text>
            </svg>`;
        }
        if (tp.includes('記録メディア')) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="記録メディアと通信メディアの分類図">
                <rect x="14" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/>
                <text x="137" y="36" font-size="11.5" font-weight="900" fill="#FEF08A" text-anchor="middle">記録メディア（時間を超える）</text>
                <text x="137" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">USB・SSD・紙・CD-R等</text>
                <rect x="280" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/>
                <text x="403" y="36" font-size="11.5" font-weight="900" fill="#86EFAC" text-anchor="middle">通信メディア（距離を超える）</text>
                <text x="403" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">電波・光ファイバ・電話等</text>
            </svg>`;
        }
        if (tp.includes('リテラシー')) {
            return `<svg viewBox="0 0 540 88" role="img" aria-label="メディアリテラシー3つの関門図">
                <rect x="12" y="18" width="164" height="52" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/><text x="94" y="40" font-size="11" font-weight="900" fill="#7DD3FC" text-anchor="middle">① 発信元・意図</text><text x="94" y="57" font-size="9.5" fill="#CBD5E1" text-anchor="middle">誰が何のために発信？</text>
                <rect x="188" y="18" width="164" height="52" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/><text x="270" y="40" font-size="11" font-weight="900" fill="#FEF08A" text-anchor="middle">② 複数ソース比較</text><text x="270" y="57" font-size="9.5" fill="#CBD5E1" text-anchor="middle">別媒体で裏付け確認</text>
                <rect x="364" y="18" width="164" height="52" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/><text x="446" y="40" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">③ 一次情報の確認</text><text x="446" y="57" font-size="9.5" fill="#CBD5E1" text-anchor="middle">日付・原本をチェック</text>
            </svg>`;
        }
        if (tp.includes('コミュニケーション')) {
            return `<table>
                <thead><tr><th>同期性 ＼ 人数</th><th>1 対 1</th><th>1 対 多 / 多 対 多</th></tr></thead>
                <tbody>
                    <tr><td><strong>同期（同時）</strong></td><td>対面会話・電話</td><td>Web会議・生配信</td></tr>
                    <tr><td><strong>非同期（時差）</strong></td><td>電子メール・手紙</td><td>SNS・電子掲示板</td></tr>
                </tbody>
            </table>`;
        }
        if (tp.includes('電子メール')) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="メールのTo CC BCCの公開範囲図">
                <rect x="12" y="14" width="166" height="66" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/><text x="95" y="37" font-size="12" font-weight="900" fill="#7DD3FC" text-anchor="middle">To（主宛先）</text><text x="95" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">全員からアドレス可視</text>
                <rect x="187" y="14" width="166" height="66" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/><text x="270" y="37" font-size="12" font-weight="900" fill="#FEF08A" text-anchor="middle">CC（写し共有）</text><text x="270" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">全員からアドレス可視</text>
                <rect x="362" y="14" width="166" height="66" rx="8" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/><text x="445" y="37" font-size="12" font-weight="900" fill="#F9A8D4" text-anchor="middle">BCC（ブラインド）</text><text x="445" y="58" font-size="10" fill="#E2E8F0" text-anchor="middle">他宛先から見えない！</text>
            </svg>`;
        }
        return `<svg viewBox="0 0 540 90" role="img" aria-label="ダウンロード再生とストリーミング再生タイムライン図">
            <text x="16" y="26" font-size="10.5" font-weight="900" fill="#94A3B8">通常DL再生</text>
            <rect x="104" y="14" width="230" height="18" rx="4" fill="#334155"/><text x="219" y="27" font-size="9.5" fill="#E2E8F0" text-anchor="middle">全部ダウンロード完了まで待機</text>
            <rect x="338" y="14" width="180" height="18" rx="4" fill="#22C55E"/><text x="428" y="27" font-size="9.5" font-weight="900" fill="#03060C" text-anchor="middle">再生開始</text>
            <text x="16" y="64" font-size="10.5" font-weight="900" fill="#7DD3FC">ストリーミング</text>
            <rect x="104" y="52" width="414" height="18" rx="4" fill="#0284C7"/><text x="311" y="65" font-size="10" font-weight="900" fill="#FFF" text-anchor="middle">データを受信しながら同時に順次再生！</text>
        </svg>`;
    }

    function renderExamQuestion() {
        const q = examPool[examIdx];
        const qCounter = document.getElementById('exam-q-counter');
        const scoreBadge = document.getElementById('exam-score-badge');
        const topicEl = document.getElementById('exam-topic');
        const refEl = document.getElementById('exam-ref');
        const qText = document.getElementById('exam-question');
        const choicesEl = document.getElementById('exam-choices');
        const expBox = document.getElementById('exam-exp-box');

        if (qCounter) qCounter.textContent = `第 ${examIdx + 1} 問 / ${examPool.length}`;
        if (scoreBadge) scoreBadge.textContent = `正解: ${examCorrect}`;
        if (topicEl) topicEl.textContent = q.topic;
        if (refEl) refEl.textContent = q.ref;
        if (qText) qText.textContent = q.question;
        if (qText && qText.parentNode) {
            let visEl = document.getElementById('exam-q-visual');
            if (!visEl) {
                visEl = document.createElement('div');
                visEl.id = 'exam-q-visual';
                visEl.className = 'exam-q-visual';
                qText.insertAdjacentElement('afterend', visEl);
            }
            visEl.innerHTML = buildExamVisual(q);
        }
        if (expBox) expBox.classList.add('hidden');

        const indexedChoices = shuffled(q.choices.map((text, origIdx) => ({
            text,
            reason: (q.wrongReasons && q.wrongReasons[origIdx]) || '',
            isCorrect: origIdx === q.answerIndex
        })));

        if (choicesEl) {
            choicesEl.innerHTML = '';
            const labels = ['①', '②', '③', '④'];
            indexedChoices.forEach((ch, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'exam-choice-btn';
                btn.dataset.correct = ch.isCorrect ? '1' : '0';
                btn.textContent = `${labels[idx]} ${ch.text}`;
                btn.addEventListener('click', () => handleExamAnswer(q, ch.isCorrect, btn, choicesEl, indexedChoices, labels));
                choicesEl.appendChild(btn);
            });
        }
    }

    function handleExamAnswer(q, isCorrect, clickedBtn, choicesEl, indexedChoices, labels) {
        choicesEl.querySelectorAll('button').forEach((b) => {
            b.disabled = true;
            if (b.dataset.correct === '1') b.classList.add('is-correct');
        });

        const expBox = document.getElementById('exam-exp-box');
        const expHead = document.getElementById('exam-exp-head');
        const expBody = document.getElementById('exam-exp-body');
        const elimList = document.getElementById('exam-elim-list');
        const nextBtn = document.getElementById('btn-exam-next');

        if (isCorrect) {
            sound.playSuccess();
            examCorrect++;
            pushLiveEvent(liveCombo >= 3 ? 'combo' : 'good');
            if (expHead) {
                expHead.textContent = '⭕ 正解！さすが放送局のデバッグ職人バナ！';
                expHead.style.color = '#A3E635';
            }
        } else {
            sound.playAlert();
            clickedBtn.classList.add('is-wrong');
            examWrongList.push(q);
            pushLiveEvent('wrong');
            if (expHead) {
                expHead.textContent = '❌ 惜しい！下の赤ペン消去法チェックで引っかけを確認バナ！';
                expHead.style.color = '#FF8BA7';
            }
        }

        const scoreBadge = document.getElementById('exam-score-badge');
        if (scoreBadge) scoreBadge.textContent = `正解: ${examCorrect}`;
        if (expBody) expBody.textContent = q.explanation;

        // 全4択の赤ペン消去法タグを表示（出題時の①〜④順と完全一致！）
        if (elimList) {
            elimList.innerHTML = '';
            indexedChoices.forEach((ch, idx) => {
                const row = document.createElement('div');
                row.className = `elim-row ${ch.isCorrect ? 'ok' : 'ng'}`;
                row.textContent = `${labels[idx]} ${ch.reason}`;
                elimList.appendChild(row);
            });
        }

        if (expBox) expBox.classList.remove('hidden');

        if (nextBtn) {
            const isLast = examIdx === examPool.length - 1;
            nextBtn.textContent = isLast ? '🏆 社員証＆あいことば発行へ ▶' : '次の問題へ ▶';
            nextBtn.onclick = () => {
                sound.playClick();
                if (isLast) {
                    stopExamTimer();
                    const elapsedSec = Math.max(1, (Date.now() - examStartMs) / 1000);
                    sessionStats.lastExamSec = elapsedSec;
                    completedStages.add(5);
                    if (!examIsRetry && examCorrect === examPool.length) {
                        save.stars[5] = true;
                        if (!save.bestExamSec || elapsedSec < save.bestExamSec) {
                            save.bestExamSec = +elapsedSec.toFixed(1);
                        }
                        persistSave();
                    }
                    showResultScreen();
                } else {
                    examIdx++;
                    renderExamQuestion();
                }
            };
        }
    }

    // ==================== 新モード：30秒・共通テスト用語フラッシュ連打 ====================
    let blitzTimerId = null;
    let blitzLeftMs = 30000;
    let blitzScore = 0;
    let blitzCombo = 0;
    let blitzMaxCombo = 0;
    let blitzHits = 0;
    let blitzQueue = [];
    let blitzActive = false;

    function stopBlitzTimer() {
        if (blitzTimerId) { clearInterval(blitzTimerId); blitzTimerId = null; }
        blitzActive = false;
    }

    function initBlitz() {
        stopBlitzTimer();
        blitzLeftMs = 30000;
        blitzScore = 0;
        blitzCombo = 0;
        blitzMaxCombo = 0;
        blitzHits = 0;
        blitzQueue = shuffled(DATA.blitzPool);
        blitzActive = true;

        const playArea = document.getElementById('blitz-play-area');
        const resArea = document.getElementById('blitz-result-area');
        if (playArea) playArea.classList.remove('hidden');
        if (resArea) resArea.classList.add('hidden');
        updateBlitzHud();
        renderBlitzQuestion();

        const startAt = Date.now();
        blitzTimerId = setInterval(() => {
            blitzLeftMs = Math.max(0, 30000 - (Date.now() - startAt));
            updateBlitzHud();
            if (blitzLeftMs <= 0) finishBlitz();
        }, 80);
    }

    function updateBlitzHud() {
        const scEl = document.getElementById('blitz-score');
        const cbEl = document.getElementById('blitz-combo');
        const tmEl = document.getElementById('blitz-time-text');
        const flEl = document.getElementById('blitz-time-fill');
        if (scEl) scEl.textContent = `${blitzScore} pts`;
        if (cbEl) cbEl.textContent = `${blitzCombo} COMBO`;
        if (tmEl) tmEl.textContent = `${(blitzLeftMs / 1000).toFixed(1)}s`;
        if (flEl) flEl.style.width = `${(blitzLeftMs / 30000) * 100}%`;
    }

    function renderBlitzQuestion() {
        if (!blitzActive) return;
        if (blitzQueue.length === 0) blitzQueue = shuffled(DATA.blitzPool);
        const item = blitzQueue.pop();
        const qEl = document.getElementById('blitz-q');
        const optsEl = document.getElementById('blitz-opts');
        const fbEl = document.getElementById('blitz-mini-fb');
        if (qEl) qEl.textContent = item.q;
        if (fbEl) fbEl.textContent = '';
        if (optsEl) {
            optsEl.innerHTML = '';
            item.opts.forEach((optText, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'blitz-opt-btn';
                btn.dataset.ok = idx === item.ans ? '1' : '0';
                btn.textContent = optText;
                btn.addEventListener('click', () => {
                    if (!blitzActive) return;
                    if (idx === item.ans) {
                        sound.playLightOn();
                        blitzCombo++;
                        blitzHits++;
                        if (blitzCombo > blitzMaxCombo) blitzMaxCombo = blitzCombo;
                        const gain = 100 + Math.min(200, (blitzCombo - 1) * 25);
                        blitzScore += gain;
                        btn.classList.add('hit');
                        if (fbEl) fbEl.textContent = `⭕ +${gain} pts！(${blitzCombo}連続)`;
                        pushLiveEvent(blitzCombo >= 5 ? 'combo' : 'good');
                    } else {
                        sound.playHarisen();
                        blitzCombo = 0;
                        btn.classList.add('miss');
                        if (fbEl) fbEl.textContent = `❌ 正解は「${item.opts[item.ans]}」バナ！`;
                        pushLiveEvent('wrong');
                    }
                    updateBlitzHud();
                    setTimeout(() => { if (blitzActive) renderBlitzQuestion(); }, 180);
                });
                optsEl.appendChild(btn);
            });
        }
    }

    function finishBlitz() {
        stopBlitzTimer();
        sound.playFanfare();
        let isNewBest = false;
        if (blitzScore > save.blitzBest) {
            save.blitzBest = blitzScore;
            isNewBest = true;
            persistSave();
        }
        const playArea = document.getElementById('blitz-play-area');
        const resArea = document.getElementById('blitz-result-area');
        const titleEl = document.getElementById('blitz-res-title');
        const statsEl = document.getElementById('blitz-res-stats');
        if (playArea) playArea.classList.add('hidden');
        if (resArea) resArea.classList.remove('hidden');
        if (titleEl) titleEl.textContent = isNewBest ? '🎉 NEW RECORD！30秒早押し自己ベスト更新！' : '⏱️ 30秒タイムアップ！';
        if (statsEl) statsEl.textContent = `スコア：${blitzScore} pts ／ 正答数：${blitzHits}問 ／ 最大コンボ：${blitzMaxCombo}連続（自己ベスト：${save.blitzBest} pts）`;
    }

    const btnBlitzAgain = document.getElementById('btn-blitz-again');
    const btnBlitzToExam = document.getElementById('btn-blitz-to-exam');
    const btnBlitzHome = document.getElementById('btn-blitz-home');
    if (btnBlitzAgain) btnBlitzAgain.addEventListener('click', () => { sound.playClick(); initBlitz(); });
    if (btnBlitzToExam) btnBlitzToExam.addEventListener('click', () => { sound.playClick(); goToStage(5); });
    if (btnBlitzHome) btnBlitzHome.addEventListener('click', () => { sound.playClick(); showScreen('title'); });

    // ==================== リザルト＆脱力社員証二つ名生成 ====================
    function pickEpithet(rate) {
        if (save.ngFound.length >= 3) {
            return {
                title: '【全NG制覇】反面教師マスター局長',
                quote: '「謝罪会見も文字化けも全部見て生還したバナ…もう怖いものなしだからコタツで14時間寝るバナ…」'
            };
        }
        if (sessionStats.sawCcLeak) {
            return {
                title: '【謝罪会見サバイバー】二度とBCCを忘れない目',
                quote: '「CC漏洩のフラッシュを浴びて覚醒したペン！今後一生、外部一斉送信はBCCしか押さないペン…」'
            };
        }
        if (rate === 1 && sessionStats.lastExamSec <= 60) {
            return {
                title: '【炎上耐性999%】伝説の定時退勤プロデューサー',
                quote: '「満点かつ爆速で放送終了バナ！金のマイクより今すぐあったかいコタツで14時間爆睡したいバナ…」'
            };
        }
        if (sessionStats.usedCrossCheck >= 2) {
            return {
                title: '【1次情報ガチ勢】クロスチェック鬼監査官',
                quote: '「公式タブを全部チェックしてデマを完封したムス！時給1,500円に昇給してほしいムス…」'
            };
        }
        if (rate === 1) {
            return {
                title: '【ノイズ0%職人】放送局エースデバッガー',
                quote: '「全問正解で電波クリア達成バナ！このまま定時退勤してバナナシェイク飲むバナ…」'
            };
        }
        return {
            title: '【伸びしろ無限大】見習いノイズ回収AD',
            quote: '「あと一歩で炎上ゼロだったバナ…下の復習カードと再特訓で全問正解を狙うバナ！」'
        };
    }

    function showResultScreen() {
        showScreen('result');
        sound.playFanfare();
        pushLiveEvent('clear');

        const total = examPool.length;
        const rate = examCorrect / total;
        const epithet = pickEpithet(rate);

        const rankEl = document.getElementById('result-rank-badge');
        const epEl = document.getElementById('id-epithet');
        const scLine = document.getElementById('id-score-line');
        const timeEl = document.getElementById('id-time-badge');
        const commentEl = document.getElementById('result-comment');
        const passEl = document.getElementById('passcode-text');
        const copyToast = document.getElementById('copy-toast');

        if (rankEl) rankEl.textContent = rate === 1 ? 'RANK S // 伝説の炎上ゼロ局長' : (rate >= 0.75 ? 'RANK A // 優秀デバッグディレクター' : 'RANK B // 見習いノイズAD');
        if (epEl) epEl.textContent = epithet.title;
        if (scLine) scLine.textContent = `共通テスト実践：${examCorrect} / ${total} 問正解（視聴率 ${liveRating.toFixed(1)}%）`;
        if (timeEl) timeEl.textContent = `⏱️ ${sessionStats.lastExamSec.toFixed(1)}秒`;
        if (commentEl) commentEl.textContent = epithet.quote;
        if (passEl) passEl.textContent = DATA.passcode;
        if (copyToast) copyToast.textContent = '';

        const bccBar = document.getElementById('bar-bcc');
        const crossBar = document.getElementById('bar-cross');
        const teijiBar = document.getElementById('bar-teiji');
        if (bccBar) bccBar.style.width = `${Math.min(100, Math.round(rate * 85 + (completedStages.has(3) ? 15 : 0)))}%`;
        if (crossBar) crossBar.style.width = `${Math.min(100, Math.round(rate * 75 + Math.min(25, sessionStats.usedCrossCheck * 10)))}%`;
        if (teijiBar) teijiBar.style.width = `${Math.min(100, Math.round(rate * 100))}%`;

        const revSec = document.getElementById('review-section');
        const revList = document.getElementById('review-list');
        const retryWrongBtn = document.getElementById('btn-retry-wrong');

        if (examWrongList.length > 0) {
            if (revSec) revSec.classList.remove('hidden');
            if (retryWrongBtn) retryWrongBtn.classList.remove('hidden');
            if (revList) {
                revList.innerHTML = '';
                examWrongList.forEach((wq) => {
                    const div = document.createElement('div');
                    div.className = 'review-item';
                    div.innerHTML = `
                        <strong>【${wq.topic}（${wq.ref}）】${wq.question}</strong>
                        <div>✅ 正解：${wq.choices[wq.answerIndex]}</div>
                        <div style="color:#CBD5E1;margin-top:4px;">💡 ${wq.explanation}</div>
                    `;
                    revList.appendChild(div);
                });
            }
        } else {
            if (revSec) revSec.classList.add('hidden');
            if (retryWrongBtn) retryWrongBtn.classList.add('hidden');
        }
    }

    // モーダル制御（事故プレビュー＆全やらかし図鑑）
    function closeDisasterModal() {
        const m = document.getElementById('modal-disaster');
        if (m) m.classList.add('hidden');
    }
    const btnCloseDis = document.getElementById('btn-close-disaster');
    const btnCloseDisOk = document.getElementById('btn-close-disaster-ok');
    if (btnCloseDis) btnCloseDis.addEventListener('click', () => { sound.playClick(); closeDisasterModal(); });
    if (btnCloseDisOk) btnCloseDisOk.addEventListener('click', () => { sound.playClick(); closeDisasterModal(); });

    function openNgGallery() {
        sound.playClick();
        const modal = document.getElementById('modal-ng-gallery');
        const list = document.getElementById('ng-gallery-list');
        const banner = document.getElementById('ng-gallery-banner');
        if (banner) banner.classList.toggle('hidden', save.ngFound.length < 3);
        if (list) {
            list.innerHTML = '';
            Object.values(DATA.ngGallery).forEach((ng) => {
                const unlocked = save.ngFound.includes(ng.id);
                const div = document.createElement('div');
                div.className = `ng-item ${unlocked ? 'unlocked' : ''}`;
                if (unlocked) {
                    div.innerHTML = `
                        <h4>✅ ${ng.badge}：${ng.title}</h4>
                        ${ng.img ? `<img src="${ng.img}" alt="${ng.title}" class="dis-img" style="max-height:150px;margin:6px 0;">` : ''}
                        <p>${ng.lesson}</p>
                    `;
                } else {
                    div.innerHTML = `
                        <h4>🔒 ${ng.badge}：？？？</h4>
                        <p>未回収 — LAB 3 で該当箇所を未修正のまま「💥 あえてこのまま送信テスト」を押すと解放！</p>
                    `;
                }
                list.appendChild(div);
            });
        }
        if (modal) modal.classList.remove('hidden');
    }

    const btnOpenNg = document.getElementById('btn-open-ng');
    const btnCloseNg = document.getElementById('btn-close-ng');
    if (btnOpenNg) btnOpenNg.addEventListener('click', openNgGallery);
    if (btnCloseNg) btnCloseNg.addEventListener('click', () => {
        sound.playClick();
        const m = document.getElementById('modal-ng-gallery');
        if (m) m.classList.add('hidden');
    });

    // あいことばコピー＆リザルトボタン
    const btnCopy = document.getElementById('btn-copy-passcode');
    if (btnCopy) {
        btnCopy.addEventListener('click', () => {
            sound.playClick();
            const txt = DATA.passcode;
            const toast = document.getElementById('copy-toast');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(() => {
                    if (toast) toast.textContent = '✅ あいことばをコピーしました！そのまま Google Classroom に貼り付けてね。';
                }).catch(() => {
                    if (toast) toast.textContent = `手動でコピーしてください：${txt}`;
                });
            } else {
                if (toast) toast.textContent = `手動でコピーしてください：${txt}`;
            }
        });
    }

    const btnRetryWrong = document.getElementById('btn-retry-wrong');
    if (btnRetryWrong) {
        btnRetryWrong.addEventListener('click', () => {
            sound.playClick();
            const subset = examWrongList.slice();
            showScreen(5);
            initStage5(subset);
        });
    }
    const btnResultBlitz = document.getElementById('btn-result-blitz');
    if (btnResultBlitz) btnResultBlitz.addEventListener('click', () => { sound.playClick(); goToStage('blitz'); });
    const btnRetryExam = document.getElementById('btn-retry-exam');
    if (btnRetryExam) btnRetryExam.addEventListener('click', () => { sound.playClick(); goToStage(5); });
    const btnBackTitle = document.getElementById('btn-back-title');
    if (btnBackTitle) btnBackTitle.addEventListener('click', () => { sound.playClick(); showScreen('title'); });

    // 初期表示
    refreshTitleStats();
})();
