# LearnVideo ビジュアルスタイルガイド（シーン実装ワーカー共通レシピ）

本ガイドは、親（Antigravity `Neon` または Claude Code `Opus`）から長文のデザイン指示を書かなくても、Antigravity（`Neon` / `Hydrogen`）・Claude Code（`Opus` / `Sonnet`）・Codex（`Sol` / `Terra`）等のシーン実装ワーカーが一貫して**見栄え・情報密度・視認性・動きのある視線誘導**を備えた図解シーンを制作するための標準レシピである。安全領域・Lint禁止事項は [AGENTS.md](../AGENTS.md) / [GEMINI.md](../GEMINI.md) / [CLAUDE.md](../CLAUDE.md) に従う。

---

## 1. 視覚密度・レイアウト品質の基準（スカスカ防止）

- **超ミニマル実装の禁止**: 枠と短いテキスト数行だけで終わる画面は避け、カード内部を「見出し行（タイトル＋タグ）→ 図解SVGまたは比較リスト → 要点/数式ボックス」の**2〜3層構造**で構成する。
- **HTML本体行数の目安**（`</style>`〜`<script>` 間、**230行未満を厳守**）:
  - 導入・まとめなど軽い章: **35〜90行** 目安
  - 仕組み・比較・2フェーズ章: **80〜200行** 目安
  - ※ 複雑な折れ線・棒グラフ・年表・フロー図は後述の `window.dgWidgets` を呼べば HTML 行数消費ゼロで高密度描画できる。
- **ステージ占有率**: 有効ステージ領域の **75〜88%** を意味のある図解・カードで自然に満たす。主要コンテナには `display: flex; flex-direction: column; height: 100%;` と `flex: 1; min-height: 0;` を使い、画面中央に小さな箱がポツンと浮く状態を避ける。
- **冒頭・つむぎ質問中の空白防止**: チャプター開始 1〜2 秒以内にメイン図解の枠または初期カードを必ず表示し、つむぎ質問中や導入セリフ中に画面の下半分が空のまま数秒続く状態を作らない。
- **左右バランス**: 2カラム比較では「旧方式 / 課題（左）」と「新方式 / 本質（右）」でカード高さを揃え、主役側を `.dg-card-glow` と太めのアクセント枠で明確に際立たせる。

---

## 2. タイポグラフィ ＆ コントラスト階層（1920×1080）

| 要素 | フォントサイズ | Weight | 配色目安（`tech-dark`・`finance-navy` / `clean-light`・`editorial-warm`） |
| :--- | :---: | :---: | :--- |
| ヒーロー見出し（Ch1 等） | `38px〜42px` | `900` | `var(--text-primary)` ＋重要語のみ `.dg-text-accent` |
| チャプター内見出し | `28px〜32px` | `800` | `var(--text-primary)` |
| カード見出し | `22px〜25px` | `800` | `var(--text-primary)` |
| 本文・ノード・数式 | `18px〜24px` | `700〜800` | `var(--text-primary)` |
| 補足・タグ・SVG軸ラベル | `15px〜17px` | `700` | `var(--text-secondary)`（**`14px`未満は潰れるため原則禁止**） |

- 暗色テーマ（`tech-dark` / `finance-navy`）で暗いグレー文字（`#64748b` 等）を本文に使わず `var(--text-primary)` / `var(--text-secondary)` を使う。明色テーマ（`clean-light` / `editorial-warm`）では白〜淡グレー背景上で淡色文字を使わず、濃色（`#0f172a` / `#1c1917` 等）で高コントラストを保つ。

---

## 3. カラー配分（主役1色＋補助2色の原則）

- **主役色（`var(--accent-primary)`）**: 新技術・注目軌道・ゴール・強調数式・発光オーブ・主役カードに使用。
- **補助色①（`var(--accent-warn)` / `var(--accent-danger)`）**: 従来方式の限界・ボトルネック・誤差蓄積・インフレ警戒・リスクタグに使用。
- **補助色②（`var(--accent-ok)` / `var(--accent-secondary)`）**: 収束・解決策・並列処理・緩和/成長下支え・補助グラデーションに使用。
- 1画面で無関係な原色を乱立させず、テーマCSS変数と `color-mix()` の濃淡で奥行きを出す。

---

## 4. SVG ＆ 視線誘導モーショングラフィックス規約（`window.dgMotion`）

**「登場フェードだけで数秒間静止」を避け、視聴者の視線が今話している要素に自然と吸い寄せられる動きを作る。**
`templates/stage-runtime.js` が全チャプターに提供する `window.dgMotion` を積極的に活用すること（すべて HyperFrames シーク完全決定的・Lint 安全）：

1. **視線誘導ヘルパー `window.dgMotion` 一覧**:
   - **`dgMotion.reveal(tl, target, atTime, opts)`**: 要素を下からふわっと表示（`{ y: 14, duration: 0.42, stagger: 0.12 }`）。
   - **`dgMotion.focus(tl, activeTarget, groupTarget, atTime, opts)` / `dgMotion.unfocus(tl, groupTarget, atTime)`**:
     - `groupTarget` 内の他要素を `dimOpacity`（既定 `0.48`）へ落とし、話している `activeTarget` のみ `opacity: 1`＋光輪/強調にするスポットライト演出（`{ until: cues.next_cue }` で自動復元も可。SVG要素には座標ズレを防ぐため `scale` を使わず `filter: drop-shadow` を自動適用）。
   - **`dgMotion.pulse(tl, target, startTime, endTime, opts)`**: 注目ノード・要点バッジ・グラフ強調点を `[startTime, endTime]` のあいだ穏やかに鼓動させ、終了時に元の状態へ戻す。
   - **`dgMotion.drawPath(tl, pathTarget, atTime, opts)`**: 折れ線・軌道・年表軸を `strokeDashoffset` で描画。
   - **`dgMotion.flowDash(tl, pathTarget, startTime, endTime, opts)`**: 矢印やパイプラインの破線を連続スクロールさせ、「今どこに何が流れているか」を数秒間見せ続ける。
   - **`dgMotion.countUp(tl, textTarget, fromVal, toVal, atTime, opts)`**: 数値・KPI・パーセントを滑らかにカウントアップ（`{ decimals: 2, suffix: '%' }`）。
   - **`dgMotion.barGrow(tl, barTarget, atTime, opts)`**: 比較バー（`.dg-bar-fill`）を左端基準で伸縮。
   - **`dgMotion.switchPhase(tl, outTarget, inTarget, atTime, opts)`**: Phase A→B を同時に切り替え、空白画面区間ゼロを保証。
   - **`dgMotion.swapEq(tl, outTarget, inTarget, atTime, opts)`**: `.dg-eq-stage` 内で数式ステップを上下スライド切替（3段以上連結可・空白フレームゼロ）。
   - **`dgMotion.strikeOut(tl, termTarget, atTime, opts)`**: KaTeX 数式中の特定項（`\htmlId`）へ赤斜線を `pathLength="100"` で描画し、`opts.badge`（例：`"θに無関係・定数"`）を表示しつつ元式を `fadeTo`（既定 `0.3`）へ減光。
   - **`dgMotion.highlightTerm(tl, termTarget, startTime, endTime, opts)`**: 数式内の一部分だけを拡大・発光し、指定 `opts.siblings` を減光（`endTime` で自動復元）。
   - **`dgMotion.revealBrace(tl, braceTarget, atTime, opts)`**: `.dg-brace-note` 等の日本語役割ラベルを順に出現。
   - **`dgMotion.syncColorPulse(tl, eqTermTarget, diagramTarget, startTime, endTime, opts)`**: 数式内の項と図解内の対応要素を同色で同期鼓動させる。
   - **`dgMotion.standby(target, opts)` / `dgMotion.activate(tl, target, atTime, opts)`**: 15秒以上待つ下段カードは `opacity: 0` で空洞にせず、`standby`（既定 `0.45`）で薄く待機させてから出番で `activate`（`1.0`＋発光）へ切り替え、空白フレームを防ぐ。
2. **SVGの器と質感**:
   - SVG図解は `.dg-svg-stage` の内側に配置し、`viewBox` を明示して `width: 100%; height: 100%;` で収める。
   - **水平・垂直の直線パス（高さまたは幅が0）に `linearGradient` を `stroke` 指定しない**（デフォルト `objectBoundingBox` ではバウンディングボックスが潰れて線が消えるため、`gradientUnits="userSpaceOnUse"` または単色 `stroke` を使う）。
   - 数式中の Unicode 結合文字（`ᾱ`・`ε̃` 等）は `Noto Sans JP` で上記号が右ずれしやすいため使わない。
   - **禁止事項再確認**: アニメ対象要素の CSS に `transform` を書かない／`gsap.from()`・`autoAlpha`・`display`・`visibility`・`querySelector` 内バッククォート禁止。

---

## 5. `templates/diagram-kit.css` リッチ部品＆安全領域クラス

各章HTMLは [templates/diagram-kit.css](../templates/diagram-kit.css) が自動注入済みのため、独自CSSを肥大化させず以下を優先活用する：

| クラス | 用途 |
| :--- | :--- |
| `.dg-hero-badge` + `.dg-hero-dot` / `.dg-hero-title` + `.dg-text-accent` | 導入・タイトル画面の主見出し構成 |
| `.dg-col` / `.dg-stack` | 最外周の `height: 100%` 縦コンテナ（`.dg-col`）／Flex 子要素用の `height: auto` 縦並びコンテナ（`.dg-stack`） |
| `.dg-card` / `.dg-card-glow` / `.dg-card-flex` | 通常カード / 主役用強調カード / 縦スペース自動伸縮フレックス（Ch1・Ch6 等） |
| `.dg-overline` / `.dg-tilde` / `.dg-hat` / `.dg-math-inline` | 上線・チルダ・ハット（Unicode 結合文字の代替）／`<sub>`/`<sup>` 縦割れ防止インラインラッパー |
| `.dg-card-head` + `.dg-card-title` | 下線付きカード見出し行（右側にピルを配置） |
| `.dg-card-head-left` / `.dg-card-title-group` | ピルなし時にアイコン＋見出しが左右分離しない左寄せ／グループ用クラス |
| `.dg-pill-muted` / `.dg-pill-accent` / `.dg-pill-ok` / `.dg-pill-warn` / `.dg-pill-danger` | ステータス・比較・フェーズ用の角丸タグ |
| `.dg-svg-stage` | SVG図解を収めるほのかな放射背景付きステージ枠 |
| `.dg-math-box` + `.dg-math-formula` + `.dg-math-note` | 数式・漸化式・目的関数を際立たせるインセット枠（`katex-theme.css` で `"KaTeX_Main"` 適用） |
| `.dg-eq-card` + `.dg-eq-stage` + `.dg-eq-step` | 主役 KaTeX 数式 1 本を大きく中央配置し、`dgMotion.swapEq` で式変形を見せる舞台 |
| `.dg-eq-term`（`-ok` / `-warn` / `-accent` / `-danger` / `-secondary`） | KaTeX 内の `\htmlClass` と図解を結ぶ色リンク用ハイライト枠 |
| `.dg-brace-row` + `.dg-brace-note`（`-ok` / `-warn` / `-accent` / `-danger`） | 数式各部の意味を日本語に翻訳する上端ライン付き役割チップ |
| `.dg-review-card` | 高校数学 → 大学数学の知識ギャップを埋めるミニ復習ブリッジ枠 |
| `.dg-svg-math` / `.dg-svg-math-rm` | SVG `<text>` / `<tspan>` の数式記号を HTML の KaTeX 書体（イタリック/立体）と揃える |
| `.dg-chip-row` + `.dg-chip` / `.dg-chip-accent` | モデル名・ゴール一覧・次回テーマ候補チップ群 |
| `.dg-bar-track` + `.dg-bar-fill`（`-warn` / `-ok`） | GSAP `scaleX` / `dgMotion.barGrow` 対応の比較バー |
| `.dg-node` / `.dg-node-accent` / `.dg-term-hl` | フローチャート用の角丸ノードボックス / 本文中キーワード強調 |
| `.dg-callout`（`-ok` / `-warn` / `-danger`） | 左ライン強調の要点コールアウト |
| `.dg-cutin-head` / `.dg-cutin-body` / `.dg-cutin-banner` | つむぎカットイン（右上）自動回避用の見出し右余白・上余白・73%幅バナー |
| `.dg-wide-safe` / `.dg-title-bottom-safe` | `layout: wide` 下端 48px 安全余白 / `layout: title` 下部左右 212px 安全余白 |
| `.dg-mini-legend` / `.dg-mini-legend-row` / `.dg-lg-dot` | 統一記号・色・向きの常駐ミニ凡例ピルおよび全幅1行チートシートバー |

- `.dg-card p` / `.dg-card-glow p` / `.dg-callout` / `.dg-node` / `.dg-note` には 1〜2文字孤立改行を抑える `word-break: keep-all; overflow-wrap: anywhere; text-wrap: pretty;` を既定適用している。見出し等の数字は半角（例：`3つの原則`）に統一すること。

---

## 6. 共有 SVG アイコン部品 ＆ 標準矢じりマーカー（26種・崩れ防止）

ループ矢印や定型アイコンを手計算の円弧・パスで描くと曲率や矢じり比率が崩れやすいため、ビルド時に自動注入される [templates/svg-icons.svg](../templates/svg-icons.svg) の共有 `<symbol>` を `<use>` 1行で呼び出すこと。

### 利用可能な共有アイコン（すべて `24×24` / `stroke="currentColor"`）
| カテゴリ | ID 一覧 |
| :--- | :--- |
| **動作・変化** | `#dg-ico-loop`（2弧循環）, `#dg-ico-rotate`（1回転）, `#dg-ico-arrow-lr`（双方向・対比）, `#dg-ico-trending-up`（上昇）, `#dg-ico-trending-down`（下降）, `#dg-ico-zap`（衝撃・高速） |
| **テック・科学** | `#dg-ico-cpu`（チップ・計算）, `#dg-ico-layers`（多層・積層）, `#dg-ico-grid`（格子・パッチ）, `#dg-ico-bot`（AI・ロボット）, `#dg-ico-sparkles`（生成・創発）, `#dg-ico-image`（画像）, `#dg-ico-flask`（実験・科学） |
| **経済・社会・政治** | `#dg-ico-landmark`（中央銀行・政府）, `#dg-ico-building`（企業・都市）, `#dg-ico-coins`（通貨・資金）, `#dg-ico-scale`（均衡・法制度）, `#dg-ico-globe`（世界・国際）, `#dg-ico-users`（雇用・市民・市場） |
| **思考・制約・時間** | `#dg-ico-shield`（安全網・防衛・信頼）, `#dg-ico-alert`（警告・リスク）, `#dg-ico-clock`（時間・タイムラグ）, `#dg-ico-sliders`（条件・政策調整）, `#dg-ico-target`（目標・焦点）, `#dg-ico-compass`（指針・ルール）, `#dg-ico-book`（知識・制度・歴史） |

- **呼び出し例（1行・色自動追従）**:
  `<use href="#dg-ico-landmark" x="48" y="24" width="36" height="36" color="var(--accent-primary)"/>`
- **回転アニメーションさせる場合**: `<g id="c4-loop-spin"><use href="#dg-ico-loop" x="286" y="56" width="88" height="88" color="#1d4ed8"/></g>` とし、GSAP 側で `svgOrigin: "330 100"`（アイコン中心座標）を指定して `rotation: 360` で回す（CSS `transform` は書かない）。

### 標準矢じり `<marker>` スニペット（巨大化防止）
- 矢じりには必ず **`markerUnits="userSpaceOnUse"`** を付け、`stroke-width` に引きずられて三角が巨大化・潰れるのを防ぐ：
  ```xml
  <marker id="c2-arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
    <path d="M2 2.5 L10 6 L2 9.5" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </marker>
  ```

---

## 7. 汎用データ可視化ウィジェット（`window.dgWidgets`）

[templates/diagram-widgets.js](../templates/diagram-widgets.js) が全チャプターに自動読み込みされる。経済・統計・歴史年表・プロセスフローを HTML 行数を増やさず高密度に描画したい場合は、`__diagramBuilders` の先頭でコンテナ要素（例：`<div id="c3-chart" class="dg-svg-stage"></div>`）へ直接生成する：

- **`dgWidgets.lineChart(container, tl, { mode: 'line'|'step', points: [{ label, value, sub, badge, highlight, at }], yMin, yMax, yTicks, yUnit, at, duration, highlightAt, pulseEnd })`**: 折れ線／階段チャート（自動 `drawPath` ＋強調点 `pulse`）。
- **`dgWidgets.barChart(container, tl, { items: [{ label, value, max, text, sub, tone, at }], max, unit, countUp, at, stagger })`**: 水平比較バー＋オプション数値カウントアップ。
- **`dgWidgets.gauge(container, tl, { zones: [{ label, sub, color }], initialAngle, moves: [{ angle, at, duration }], centerLabel })`**: 半円ダイヤルゲージ（`svgOrigin` 回転針）。
- **`dgWidgets.timeline(container, tl, { items: [{ tag, title, desc, tone, at }], focusEach, unfocusAt, at, stagger })`**: 横型年表（軸描画＋順次登場＋注目フォーカス。長めの `desc` は最大2行へ自動折り返し＋文字サイズ自動調整）。
- **`dgWidgets.flowNodes(container, tl, { nodes: [{ title, sub, icon, tone, at }], flowStart, flowEnd, focusEach, unfocusAt })`**: 横並びフロー図（アイコン付きノード＋`flowDash` 連続流れ矢印。長めの `sub` は最大2行へ自動折り返し＋文字サイズ自動調整）。

---

## 7.5 KaTeX 数式組版（`window.dgMath`）と数式解説シーン設計原則

1. **情報配分「意味の図解 8 割 ＋ 核心 1〜2 手の式変形 2 割」**
   - 最初から 3〜5 本の長い式を並べて枠ごと点滅させるだけの画面は禁止。数式解説フェーズは**「主役の数式 1 本（`.dg-eq-card.dg-eq-hero`）＋ 対応する幾何図解（`.dg-svg-stage`）」**の 1 対 1 構成を基本とし、情報が多い章は Phase A/B/C に分割して 1 画面の密度を保つ。
2. **KaTeX 自動ハイドレーション（`data-tex`）**
   - HTML 要素に `data-tex="\\mutilde_t = ..."` を書くだけで、`stage-runtime.js` がチャプター初期化時に `window.dgMath.hydrate(rootEl)` を自動実行する（HTML 本体の行数消費を抑え、`output: 'html'` 固定で冗長 DOM も防ぐ）。文中のインライン数式には `data-tex-display="inline"`（または `.dg-tex-inline`）を付ける（`.dg-math-box` は `1.32em`、`.dg-chip` は `1.14em` が既定適用され、チップ内は `\frac` を避け `/` 記法を使う）。
   - **同梱デフォルトマクロ**（[templates/diagram-math.js](../templates/diagram-math.js)）: `\R`, `\E`, `\N`, `\KL`, `\x`, `\z`, `\eps`, `\mutilde`, `\abar`, `\xhat`。
3. **項ごとの色リンク・消去・日本語翻訳**
   - KaTeX の `\htmlId{...}{\htmlClass{dg-eq-term dg-eq-term-ok}{...}}` で式中の特定パーツに ID と背景色を与え、`dgMotion.strikeOut`（赤斜線＋バッジ消去）、`dgMotion.swapEq`（次ステップへ変形）、`dgMotion.syncColorPulse`（式と図の同色項を同期鼓動）、`dgMotion.revealBrace`（日本語翻訳チップ表示）を組み合わせる。
   - SVG 内テキストの数式記号には `class="dg-svg-math"`（変数）または `class="dg-svg-math-rm"`（添字・数字・演算）を指定して HTML 側 KaTeX と書体を揃える。
4. **字幕（`script.yaml` `caption`）のインライン KaTeX 対応（`$ ... $`）**
   - `script.yaml` の `caption` 内に `$ ... $` を記述すると、`stage-runtime.js` ＋ `window.dgMath` が自動でインライン KaTeX 組版（`.dg-caption-math`）を行う（`$100` 等の通貨表記は誤爆しないため、純数字のみの `$1$` も生表示になりやすく `$t=1$` と書く）。
   - インライン数式を含む行には **VOICEVOX 用のカタカナ `voice_text` を必ず併記** し、字幕枠高（`174px`・2行目安）からはみ出す背の高い `\frac` は字幕では避けて `A/B` 等のインライン記法を用いること。また YAML の二重引用符 `"..."` 内では `\theta` 等を `\\theta` とバックスラッシュ2重で書くこと。

---

## 8. 環境固有トラップ集（必読・二度手間防止チェックリスト）

本ワークスペースの HyperFrames ビルド・CSS・ブラウザ検証（`browser-smoke.mjs`）で実際に手戻り原因となりやすい固有制約です。実装完了前に必ず以下 6 項目を自己確認してください。

1. **`.dg-col`（`height: 100%`）を Flex 子要素やインセット絶対配置と混用しない**
   - `.dg-col` は `height: 100%` を持つため、**最外周ステージ・Phase ラッパー専用**です。Flex 子要素（バナー・カード等）に `.dg-col` を付けると親の 100% を占有して後続を押し出し、また絶対配置 Phase ラッパーへ `inset: 16px 30px 76px` のように上下インセットと併用すると `bottom` が無視されて下へ突き抜けます（`y > 814` 警告の原因）。
   - **正解**: Flex 子要素の縦積みには **`.dg-stack`**（`height: auto`）を、絶対配置の Phase ラッパーには **`inset: 0; padding: 8px 24px 64px;`** を使う。
2. **`flex-direction: column` 直下に `<sub>` / `<sup>` を生置きしない**
   - `display: flex` / `inline-flex` かつ `flex-direction: column` の直下に数式テキストと `<sub>` / `<sup>` を直接並べると、テキストと添字が別々の Flex Item に分割され **1文字〜数文字単位で縦割れ崩壊** します（`browser-smoke.mjs` でエラー自動検出）。
   - **正解**: 数式部分は必ず **`<span class="dg-math-inline">...</span>`**（`display: inline-block; white-space: nowrap;`）で 1 つのインライン塊に包んでから配置する。
3. **Unicode 結合文字（`ᾱ`, `μ̃`, `ε̃`, `x̂`）の禁止と共通数式クラス活用**
   - `Noto Sans JP` 上で結合文字は右ズレするため、HTML では **`.dg-overline` / `.dg-tilde` / `.dg-hat`** を使い、SVG `<text>` の生アンダースコア（`Δp_t` 等）も禁止し `<tspan>` で組版、枠 `<rect>` に十分な幅余白を確保する。
4. **SVG 直線グラデーション消失 ＆ `<marker>` 巨大化防止**
   - 水平・垂直の直線 `<path>` に `objectBoundingBox`（既定）の `linearGradient` を `stroke` 指定すると線が消えるため、`gradientUnits="userSpaceOnUse"` または単色 `stroke` を使う。すべての `<marker>` には `markerUnits="userSpaceOnUse"` を必須付与する。
5. **4 大安全領域 ＋ 冒頭/切替の空白ゼロ**
   - 開始 1.2 秒以内に見出し・主要枠を必ず表示し、Phase A→B 切替は `dgMotion.switchPhase` で空白区間ゼロを保つ。
   - `default` 全幅下段バー/`wide` は `.dg-wide-safe`（`y < 805`）、`title` 下部は `.dg-title-bottom-safe`。つむぎ回避は登場フェーズのみ必須（退場後は `.dg-cutin-head` 外しフル幅可；見出し内に `.dg-mini-legend-row` を含む場合は `padding-top: ~64px` で過圧縮を防止）。
6. **HTML 本体の行数上限とワーカー単体ビルド禁止**
   - `</style>` 〜 `<script>` 間は **230 行未満**（推奨 180 行未満）に抑え、グラフや年表・フローは `window.dgWidgets` を優先する。ワーカー単体で `episode:build` / `episode:lint` / `episode:verify` / `episode:render` を実行しない。

---

## 9. スタイル手本（Few-Shot）参照のルール

- 親エージェントから**スタイル手本HTML 1ファイル**（例：そのエピソードで先に作成した `ch01_intro.html`、または過去作の代表1ファイル）が明示指定された場合のみ、その1ファイルを「装飾密度・SVGの描き込み量・余白バランス」の基準として参照してよい。
- 指定のない他章や過去エピソードの一括読み込みは引き続き禁止する。
