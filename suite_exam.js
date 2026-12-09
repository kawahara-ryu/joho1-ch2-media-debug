/**
 * メディア＆炎上デバッグ放送局 — 共通テスト実戦演習＆全マシマシ (suite_exam.js)
 */
(function () {
    if (typeof LegoSuite === 'undefined') return;
    const sfx = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : { playClick() {}, playSuccess() {}, playHarisen() {} };
    let bonusScore = 0;

    const suite = LegoSuite.create({
        appId: 'ch2-media-debug',
        appTitle: 'メディア＆炎上デバッグ放送局',
        unitTitle: 'メディア3分類・メールBCC＆誤誘導グラフの見抜き',
        shortUnit: 'メディア＆炎上',
        chapter: 2,
        charName: 'ボクバナナ＆謝罪ペンギン',
        mascotSrc: './banana_avatar.jpg',
        mascotQuote: '一斉送信は必ずBCC！グラフは「縦軸の0省略」にダマされるなバナ！',
        passcode: 'BCC忘れて皮まで大炎上バナナ',
        sound: sfx,
        getScore: () => bonusScore,
        addScore: (pts) => { bonusScore += pts; },
        jobLadder: [
            { minScore: 0, title: '時給1,100円 放送見習いバナナ' },
            { minScore: 800, title: 'BCC検閲ディレクター' },
            { minScore: 1800, title: 'グラフ監視チーフ' },
            { minScore: 3000, title: '名誉コタツ危機管理局長' }
        ],
        epithets: ['BCC漏れを0秒で止める守護神', '縦軸省略トリックを見抜く名探偵', 'メディア3分類の完全マスター'],
        cramFormulas: [
            { head: '① メディアの3分類（教科書2章）', body: '表現メディア(文字・絵・音) ／ 伝達メディア(TV・ネット・メール) ／ 記録メディア(SSD・紙・DVD)！' },
            { head: '② メール宛先 To / CC / BCC', body: 'To＝主宛先(公開) ／ CC＝共有控え(全員に公開) ／ BCC＝非公開(互いのアドレスが見えない！一斉送信必須！)' },
            { head: '③ 誤誘導グラフの見抜き方', body: '縦軸の「0を省略（途中から開始）」するとわずかな差が数倍に見える！必ず縦軸の目盛りと0起点を確認！' },
            { head: '④ コミュニケーション手段の選定', body: '即時性・双方向性・記録性・一斉同報性の特徴を踏まえ、目的と相手に最適なメディアを選ぶ！' }
        ],
        diagnoseMistake: (q, txt) => {
            if (txt.includes('CC') || txt.includes('To')) {
                return { id: 'bcc_fail', name: 'CC一斉送信やらかし症候群', tip: 'CCは受信者全員にメールアドレスが丸見え！互いに面識のない人への一斉送信は必ず「BCC」！' };
            }
            if (txt.includes('表現') || txt.includes('伝達') || txt.includes('記録')) {
                return { id: 'med3_mix', name: 'メディア3分類ごっちゃ症候群', tip: '文字・音＝表現、電波・ネット＝伝達、SSD・紙＝記録メディア！' };
            }
            return { id: 'graph_trap', name: '縦軸省略グラフ引っかかり症候群', tip: '棒グラフの縦軸が0から始まっているか・単位や母数が隠されていないかを必ずチェック！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：メディア3分類・コミュニケーション特性＆BCC',
                badge: 'メディア3分類表・メール宛先モック図（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：メディア3分類', body: '①中身そのもの＝<b>表現メディア</b> ②届ける手段＝<b>伝達メディア</b> ③保存する器＝<b>記録メディア</b>！' },
                    { head: 'STEP 2：To / CC / BCC', body: '他人にアドレスを隠して一斉送信する欄は <b>BCC（ブラインドカーボンコピー）</b>！' },
                    { head: 'STEP 3：同期 vs 非同期', body: '電話・チャット＝即時性高、メール・掲示板＝相手の都合を邪魔しない（非同期・記録性高）！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        情報を表現・伝達・保存する媒体を総称してメディアといい、<strong>表1</strong>の3つに分類される。文字・静止画・動画・音声のように情報を表す形式を <span class="ls-blank-chip" id="ls-chip-0">ア</span> メディア、テレビ放送やインターネットのように遠方へ届ける手段を <span class="ls-blank-chip" id="ls-chip-1">イ</span> メディア、SSD・紙・USBメモリのように保存する媒体を <span class="ls-blank-chip" id="ls-chip-2">ウ</span> メディアという。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📺 図1：放送局メディア3分類表（表1） ＆ 炎上防止メール宛先画面（図2）</div>
                        <div class="ls-img-figure">
                            <img src="./hero_broadcast.jpg" alt="メディア＆炎上デバッグ放送局" class="ls-img-thumb">
                            <table class="ls-table">
                                <thead><tr><th>分類</th><th>具体例</th><th>主な役割</th></tr></thead>
                                <tbody>
                                    <tr><td class="hl-blank">［ア］メディア</td><td>文字・図表・音声・動画</td><td>情報を人が理解できる形にする</td></tr>
                                    <tr><td class="hl-blank">［イ］メディア</td><td>テレビ・ネット・電話</td><td>情報を相手へ届ける</td></tr>
                                    <tr><td class="hl-blank">［ウ］メディア</td><td>紙・SSD・DVD・USB</td><td>情報を保存・蓄積する</td></tr>
                                </tbody>
                            </table>
                        </div>
                        <div class="ls-code-mock" style="margin-top:6px;">📧 イベント応募者200名へ一斉連絡メール（個人情報漏えい防止チェック！）
  To  : staff@broadcast.example（自分のアドレス）
  CC  : （※ここへ200人を入れると全員にアドレスが丸見えで大炎上！）
  <strong style="color:#FEF08A;">［エ］: 応募者200名のアドレス（受信者どうしには非表示！）</strong></div>
                    </div>

                    <p class="ls-passage-text">
                        <strong>図2</strong>のように、互いに面識のない200名の応募者へメールを一斉送信する際は、個人情報漏えいを防ぐため宛先を <span class="ls-blank-chip" id="ls-chip-3">エ</span> 欄に入力する。また、テレビや新聞のように1つの発信源から不特定多数へ一方向に伝えるメディアを <span class="ls-blank-chip" id="ls-chip-4">オ</span> という。
                    </p>
                    <p class="ls-passage-text">
                        さらに、文字だけのメッセージでは表情や声のトーンなどの <span class="ls-blank-chip" id="ls-chip-5">カ</span> 情報が欠落しやすいため誤解が生じやすい。相手への緊急連絡には即時性の高い電話、日時や添付資料を正確に残したい連絡には <span class="ls-blank-chip" id="ls-chip-6">キ</span> の高いメールなど、目的に応じた使い分けが重要である。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：文字・画像・音声など情報を表す形式のメディア（表1）', opts: ['表現', '伝達', '記録', '通信'], ans: 0, hint: '文字・音・絵で情報を「表現」するメディア！', exp: '文字・静止画・動画・音声などを<strong>表現メディア</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：テレビ・ネット・電話など情報を届けるメディア（表1）', opts: ['伝達', '表現', '記録', '保管'], ans: 0, hint: '離れた相手へ情報を「伝達」するメディア！', exp: '放送・インターネット・電話などを<strong>伝達メディア</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：紙・SSD・USBメモリなど情報を保存するメディア（表1）', opts: ['記録', '表現', '伝達', '配信'], ans: 0, hint: 'データを保存・蓄積して「記録」するメディア！', exp: '紙・DVD・SSDなどを<strong>記録メディア</strong>といいます。' },
                    { label: 'エ', title: '空欄［エ］：受信者どうしにアドレスを隠して一斉送信する宛先欄（図2）', opts: ['BCC', 'CC', 'To', 'Reply-To'], ans: 0, hint: 'Blind Carbon Copy（見えない控え）の3文字！', exp: '互いのアドレスを非表示にして一斉送信するには <strong>BCC</strong> を使います。' },
                    { label: 'オ', title: '空欄［オ］：テレビ・新聞など不特定多数へ一方向に発信する媒体', opts: ['マスメディア', 'パーソナルメディア', 'ローカルストレージ', 'オープンソース'], ans: 0, hint: '大衆（Mass）に向けて一斉発信するメディア！', exp: '新聞・テレビ・ラジオなどを<strong>マスメディア</strong>といいます。' },
                    { label: 'カ', title: '空欄［カ］：表情・身振り・声のトーンなど言葉以外の情報', opts: ['非言語', '数値化', '暗号化', '機械語'], ans: 0, hint: 'ノンバーバル＝言葉（言語）ではない情報！', exp: '表情や声色などの<strong>非言語（ノンバーバル）</strong>情報が抜けるとテキストでは誤解が起きやすくなります。' },
                    { label: 'キ', title: '空欄［キ］：日時や資料を正確に残したいときにメールが優れている性質', opts: ['記録性', '匿名性', '揮発性', '秘匿性'], ans: 0, hint: '後から見返せる「記録」が残る性質！', exp: 'メールはテキストや添付ファイルを残せる<strong>記録性</strong>に優れています。' }
                ]
            },
            {
                shortName: '類題2（応用）：誤誘導グラフの見抜き方＆メディアリテラシー',
                badge: '誤誘導 vs 正しいグラフ2連SVG・検証表（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：縦軸0省略トリック', body: '棒グラフの縦軸を途中（例：95%）から始めると、2%の差が何倍もの大差に見えてしまう！' },
                    { head: 'STEP 2：割合と母数（n）の確認', body: '「満足度90%！」でも回答人数（母数）が10人だけなら信頼性が低い！<b>母数・調査方法</b>を確認！' },
                    { head: 'STEP 3：メディアのバイアス', body: '発信者の意図や切り取り（フレーミング）を疑い、<b>複数のメディア（クロスチェック）</b>で比較！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        テレビCMやSNSには、データの見せ方を工夫して視聴者に誤った印象を与えるグラフが存在する。<strong>図1</strong>の左と右は、まったく同じ「満足度（A社 96% vs B社 98%）」を表した棒グラフだが、左のグラフではB社がA社の3倍近く優れているように錯覚してしまう。この原因は <span class="ls-blank-chip" id="ls-chip-0">ア</span> ことにある。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📉 図1：同じデータなのに印象が激変！誤誘導グラフ vs 正しい0起点グラフ比較</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">❌ 誤誘導グラフ（縦軸が95%から開始!）</div>
                                <div class="ls-svg-light">
                                    <svg viewBox="0 0 200 112" role="img" aria-label="縦軸95パーセント開始の誤誘導棒グラフ">
                                        <line x1="36" y1="12" x2="36" y2="90" stroke="#0F172A" stroke-width="1.8"/>
                                        <line x1="36" y1="90" x2="188" y2="90" stroke="#0F172A" stroke-width="1.8"/>
                                        <text x="31" y="20" fill="#DC2626" font-size="8.5" font-weight="900" text-anchor="end">99%</text>
                                        <text x="31" y="92" fill="#DC2626" font-size="8.5" font-weight="900" text-anchor="end">95%</text>
                                        <rect x="62" y="70" width="38" height="20" fill="#94A3B8"/>
                                        <text x="81" y="66" fill="#0F172A" font-size="9" font-weight="900" text-anchor="middle">96%</text>
                                        <rect x="122" y="30" width="38" height="60" fill="#EF4444"/>
                                        <text x="141" y="26" fill="#DC2626" font-size="9" font-weight="900" text-anchor="middle">98%</text>
                                        <text x="81" y="104" fill="#0F172A" font-size="9" font-weight="900" text-anchor="middle">A社</text>
                                        <text x="141" y="104" fill="#DC2626" font-size="9" font-weight="900" text-anchor="middle">B社(3倍に見える!)</text>
                                    </svg>
                                </div>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">✅ 正しいグラフ（縦軸が0%から開始!）</div>
                                <div class="ls-svg-light">
                                    <svg viewBox="0 0 200 112" role="img" aria-label="縦軸0パーセント開始の正しい棒グラフ">
                                        <line x1="36" y1="12" x2="36" y2="90" stroke="#0F172A" stroke-width="1.8"/>
                                        <line x1="36" y1="90" x2="188" y2="90" stroke="#0F172A" stroke-width="1.8"/>
                                        <text x="31" y="18" fill="#047857" font-size="8.5" font-weight="900" text-anchor="end">100%</text>
                                        <text x="31" y="92" fill="#047857" font-size="8.5" font-weight="900" text-anchor="end">0%</text>
                                        <rect x="62" y="18" width="38" height="72" fill="#64748B"/>
                                        <text x="81" y="14" fill="#0F172A" font-size="9" font-weight="900" text-anchor="middle">96%</text>
                                        <rect x="122" y="16" width="38" height="74" fill="#10B981"/>
                                        <text x="141" y="12" fill="#047857" font-size="9" font-weight="900" text-anchor="middle">98%</text>
                                        <text x="81" y="104" fill="#0F172A" font-size="9" font-weight="900" text-anchor="middle">A社</text>
                                        <text x="141" y="104" fill="#047857" font-size="9" font-weight="900" text-anchor="middle">B社(実はほぼ同じ)</text>
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🔍 表1：情報の信頼性を確かめるメディアリテラシー点検表</div>
                        <table class="ls-table">
                            <thead><tr><th>怪しい表現の例</th><th>見抜くためのチェック項目</th></tr></thead>
                            <tbody>
                                <tr><td>「利用者満足度 95%！」</td><td class="hl-blank">アンケート回答人数（［イ］）や対象に偏りがないか確認</td></tr>
                                <tr><td>「1社だけの衝撃スクープ」</td><td class="hl-blank">［ウ］や公的データで裏付けをとる（クロスチェック）</td></tr>
                                <tr><td>「広告と分かりにくいPR投稿」</td><td class="hl-blank">広告であることを隠す［エ］（景品表示法で規制）に注意</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <p class="ls-passage-text">
                        <strong>表1</strong>のとおり、割合（%）だけが大きく強調されている場合は、何人に調査したのかという <span class="ls-blank-chip" id="ls-chip-1">イ</span> や調査方法を確認する必要がある。また、1つの発信源を鵜呑みにせず <span class="ls-blank-chip" id="ls-chip-2">ウ</span> を突き合わせることが大切である。なお、企業から報酬をもらっているのに広告であることを隠して個人の感想のように装う行為を <span class="ls-blank-chip" id="ls-chip-3">エ</span> という。このようにメディアの情報を批判的に読み解く力を <span class="ls-blank-chip" id="ls-chip-4">オ</span> といい、自分が情報発信する側になったときは <span class="ls-blank-chip" id="ls-chip-5">カ</span> の姿勢が求められる。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：図1左の棒グラフでわずかな差が3倍に見える原因', opts: ['縦軸を0ではなく95%から始めている', '横軸の会社名をアルファベット順にしている', '棒の幅を両方とも同じ太さに揃えている', 'データの単位をパーセントにしている'], ans: 0, hint: '図1の左と右で「縦軸の一番下の目盛り」を見比べよう！', exp: '棒グラフは棒の長さで比べるため、<strong>縦軸の0を省略（95%開始）</strong>すると差が極端に誇張されます！' },
                    { label: 'イ', title: '空欄［イ］：割合（%）の信頼性を判断するために確認すべき調査人数（表1）', opts: ['母数（サンプル数）', '文字コード（UTF-8）', '解像度（dpi）', 'フレームレート（fps）'], ans: 0, hint: '「満足度100%！」でもたった2人に聞いただけかも？確認すべき回答人数は？', exp: '割合の背後にある回答人数＝<strong>母数（サンプル数）</strong>の確認が不可欠です。' },
                    { label: 'ウ', title: '空欄［ウ］：1つの記事を鵜呑みにせず裏付けをとる対象（表1）', opts: ['複数の信頼できる情報源', '匿名掲示板の感想だけ', '同じ投稿者の別アカウント', '自動翻訳された見出しだけ'], ans: 0, hint: 'クロスチェック＝異なる複数のソースで事実を照合すること！', exp: '<strong>複数の信頼できる情報源</strong>（1次情報や複数報道）でクロスチェックします。' },
                    { label: 'エ', title: '空欄［エ］：広告であることを隠して一般人の感想のように宣伝する行為', opts: ['ステルスマーケティング', 'ファクトチェック活動', 'ユニバーサルデザイン', 'クラウドファンディング'], ans: 0, hint: '略称「ステマ」！レーダーに映らない（Stealth）ように宣伝する行為！', exp: '広告であることを隠して宣伝する行為を<strong>ステルスマーケティング（ステマ）</strong>といい法規制の対象です。' },
                    { label: 'オ', title: '空欄［オ］：メディアの情報を鵜呑みにせず批判的に読み解く力', opts: ['メディアリテラシー', 'デジタルデバイド', 'コンピュータウイルス', 'ハードウェア制御'], ans: 0, hint: 'メディアの特性や意図を理解して主体的に読み解く力！', exp: 'メディア情報を批判的に読み解き活用する力を<strong>メディアリテラシー</strong>といいます。' },
                    { label: 'カ', title: '空欄［カ］：自分が情報発信する側になったときに求められる姿勢', opts: ['出典明記・正確性の検証と相手への配慮', 'アクセス稼ぎのため誇張した見出しを優先', '未確認の噂でも速報性を優先して即投稿', '他人の写真やデータを無断転載して引用'], ans: 0, hint: '受け手に誤解や被害を与えないための責任ある発信者の姿勢！', exp: '<strong>出典明記・正確性の検証と受け手への配慮</strong>が情報発信者の責務です。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'md-rp1', tab: '答案1：CCで一斉送信', student: '🐧 謝罪ペンギン（会見中）の答案',
                intro: 'イベント応募者への一斉送信で大炎上した原因を勘違いしているペン！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '見知らぬイベント応募者100名へ一斉メールを送るときは個人情報保護が大切ペン。', isWrong: false },
                    { text: '100名全員のメールアドレスを「CC」欄に入れて送れば、誰にもアドレスを見られずに安全ペン！', isWrong: true },
                    { text: '今後は送信前に必ず複数人でダブルチェックするペン。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 正しい宛先欄を教えて炎上を止めろ！',
                tsukkomiOpts: ['CCは全員に丸見え！非表示の一斉送信は「BCC」欄だよ！', 'To欄に100人全員を入れれば自動で暗号化されるよ！', '件名に100人全員のメールアドレスを書けば安全だよ！'],
                tsukkomiAns: 0,
                diag: { id: 'bcc_fail', name: 'CC一斉送信やらかし症候群', tip: '面識のない人への一斉送信は絶対に「BCC」！' },
                exp: 'CCは受信者全員にアドレスが表示されます！一斉送信の非公開宛先は必ず <strong>BCC</strong> です！'
            },
            {
                id: 'md-rp2', tab: '答案2：縦軸省略グラフ', student: '🍌 ボクバナナの答案',
                intro: '棒グラフの読み取りで見事に騙されているバナ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'グラフを見るときはデータの大きさや変化を素早く把握できるバナ。', isWrong: false },
                    { text: '棒グラフでA社の棒よりB社の棒が3倍長ければ、縦軸の目盛りを見なくても必ず値が3倍だバナ！', isWrong: true },
                    { text: '割合データを見るときは回答人数（母数）も合わせて確認するバナ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 縦軸トリックの罠を論破せよ！',
                tsukkomiOpts: ['縦軸が0から始まっているか確認しないと差の誇張に騙されるよ！', '棒グラフは常に横幅の太さでデータの大きさを比べるんだよ！', '棒グラフの色が赤い方が必ず数値が大きいルールだよ！'],
                tsukkomiAns: 0,
                diag: { id: 'graph_trap', name: '縦軸省略グラフ引っかかり症候群', tip: '棒グラフは必ず縦軸の「0起点」と目盛り間隔をチェック！' },
                exp: '縦軸の途中を省略した棒グラフではわずかな差が数倍に見えるため、<strong>必ず縦軸の0起点と目盛りを確認</strong>します！'
            },
            {
                id: 'md-rp3', tab: '答案3：メディア3分類', student: '🐧 謝罪ペンギンの答案',
                intro: 'メディア3分類（表現・伝達・記録）を混同しているペン！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'メディアは表現メディア・伝達メディア・記録メディアの3つに分類されるペン。', isWrong: false },
                    { text: 'このうち紙やUSBメモリやSSDは、遠くへ情報を届ける「伝達メディア」に分類されるペン！', isWrong: true },
                    { text: '文字や音声や動画などは情報を形にする「表現メディア」に分類されるペン。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 正しいメディア分類に直そう！',
                tsukkomiOpts: ['紙・USB・SSDは情報を保存する「記録メディア」だよ！', '紙・USB・SSDは情報を形にする「表現メディア」だよ！', 'インターネットやテレビ放送が「記録メディア」だよ！'],
                tsukkomiAns: 0,
                diag: { id: 'med3_mix', name: 'メディア3分類ごっちゃ症候群', tip: '保存する器（紙・SSD・USB・DVD）＝記録メディア！' },
                exp: '紙・USBメモリ・SSD・DVDなどは情報を蓄積・保存する<strong>記録メディア</strong>です！'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: 'メール', text: '受信者どうしにメールアドレスを見せずに一斉送信する宛先欄は？', o: ['BCC', 'CC', 'To', 'Subject'], a: 0 },
                { tag: 'メディア', text: '文字・静止画・動画・音声などは3分類のうちどれ？', o: ['表現メディア', '伝達メディア', '記録メディア', '仮想メディア'], a: 0 },
                { tag: 'メディア', text: '紙・USBメモリ・SSDなどは3分類のうちどれ？', o: ['記録メディア', '表現メディア', '伝達メディア', '放送メディア'], a: 0 },
                { tag: 'メディア', text: 'テレビ・インターネット・電話などは3分類のうちどれ？', o: ['伝達メディア', '記録メディア', '表現メディア', '印刷メディア'], a: 0 },
                { tag: '広告規制', text: '広告と隠して個人の感想のように見せて宣伝する行為は？', o: ['ステルスマーケティング', 'ファクトチェック', 'レスポンシブ設計', 'フレーム間圧縮'], a: 0 },
                { tag: 'グラフ読解', text: '棒グラフでわずかな差を大げさに見せる定番の誤誘導手法は？', o: ['縦軸の0を省略する', '縦軸を0から始める', '単位を明記する', '母数を表示する'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // BCC事故', q: '面識のない100名に一斉メールするとき必ず使う宛先欄は？', choices: ['① To', '② CC', '③ BCC', '④ 件名'], ans: 2, exp: 'BCCを使わないと全員のメールアドレスが漏えいして大炎上します！' },
            { badge: 'LIVE Q2 // 3分類', q: 'SSDやUSBメモリや紙は、メディア3分類のうちどれ？', choices: ['① 表現メディア', '② 伝達メディア', '③ 記録メディア', '④ マスメディア'], ans: 2, exp: '情報を保存・蓄積する媒体＝記録メディア！' },
            { badge: 'LIVE Q3 // 誤誘導グラフ', q: '96%と98%の棒グラフで差が3倍に見える原因として多いのは？', choices: ['① 縦軸を95%から開始', '② 縦軸を0%から開始', '③ 棒を緑色に塗った', '④ 社名を日本語にした'], ans: 0, exp: '縦軸の0を省略するとわずかな差が数倍に見えて誤誘導されます！' },
            { badge: 'LIVE Q4 // 広告規制', q: '企業から報酬を得ているのに広告と隠して投稿する行為は？', choices: ['① ステルスマーケティング', '② ファクトチェック', '③ オープンデータ', '④ クリエイティブコモンズ'], ans: 0, exp: 'ステルスマーケティング（ステマ）は景品表示法で規制対象！' },
            { badge: 'LIVE Q5 // 情報吟味', q: '「満足度95%！」の広告を見たとき最初に疑って確認すべき数値は？', choices: ['① 調査人数（母数）', '② 広告の文字数', '③ 画像のファイル名', '④ 会社の設立年'], ans: 0, exp: '回答人数（母数）が極端に少ない・偏っている可能性を必ずチェック！' }
        ]
    });

    window.appExamSuite = suite;
    window.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    });
})();
