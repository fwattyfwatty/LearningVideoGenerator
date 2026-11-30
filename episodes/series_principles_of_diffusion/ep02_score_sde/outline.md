# 第2回 構成案：スコアの幾何学と確率微分方程式 — Score SDE と確率フローODE

## 1. 動画メタ設計

### タイトル案
1. **徹底解剖！ The Principles of Diffusion Models 第2回：スコアの幾何学と確率微分方程式 — Score SDE と確率フローODE**（推奨・シリーズ看板）
2. **【数理図解】なぜ確率微分方程式と決定的ODEが一致するのか？ EBM・スコアマッチング・Score SDE を完全解説（The Principles of Diffusion Models #2）**（検索・学習層向け）
3. **正規化定数 $Z_\theta$ を微分で吹き飛ばせ！ スコア関数から Score SDE・確率フローODE への一本道**（導入フック重視）

### 映像・基本設定（`script.yaml` / 新設計方針）
- **エピソードフォルダ**: `episodes/series_principles_of_diffusion/ep02_score_sde/`
- **シリーズ / バッジ**: `Principles of Diffusion #2`
- **原典対応範囲**: Part B Ch.3（Score-Based Perspective: From EBMs to NCSN）＋ Ch.4（Diffusion Models Today: Score SDE Framework）
- **テーマ / アクセント**: `tech-dark` / `#0ea5e9`（シアン：主役。補助 `--accent-warn` アンバーをノイズ・拡散項・課題に、`--accent-ok` エメラルドを元データ・収束・解決策に、`--accent-danger` レッドを $Z_\theta$ 消去・トレース爆発・多様体断絶に、バイオレット `#8b5cf6` を第3回 Flow Matching 伏線に使用）
- **解説密度・デザイン方針（8:2 ルール ＋ KaTeX 数式モーション）**:
  - **「主役 KaTeX 数式 1 本（`.dg-eq-card.dg-eq-hero`）＋ 色リンクした幾何図解（`.dg-svg-stage`）」** の 1:1 ペアを基本とし、式変形は核心の 1〜2 手（$\nabla_{\mathbf{x}}\log Z_\theta = \mathbf{0}$ 消去、$\sqrt{1-\beta\Delta t}\approx 1-\frac{1}{2}\beta\Delta t$ 一次近似、$(\log p)'=p'/p$ によるフォッカー・プランク統合）のみを `dgMotion.swapEq` / `strikeOut` / `syncColorPulse` / `revealBrace` で動かす。
  - 情報密度が高い Ch2 と Ch5 は **3 フェーズ構成（Phase A → B → C）** に分割し、1 画面 1 概念の視認性を保つ。
- **キャラクター設計・VOICEVOX 方針**（`style: normal` 固定・立ち絵 `emotion` で表現）:
  - **四国めたん（左下・教え役）**: 標準丁寧語（「〜です」「〜ます」「〜ですね」「〜なんです」／お嬢様口調禁止）。大学数学の記号が初出するたびに 15〜30 秒の「高校数学 → 大学数学ミニ復習（`.dg-review-card`）」を挟みながら幾何図解と色リンクで解説。
  - **ずんだもん（右下・聞き手／高校数学理解・大学数学未履修〜うろ覚え）**: 第1回で勾配 $\nabla$ を学んだ前提から、本回初出の 4 概念（正規化定数 $Z_\theta$、ヤコビ行列のトレース $\mathrm{tr}(\nabla_{\mathbf{x}}\mathbf{s}_\theta)$、ブラウン運動 $d\mathbf{w}$ と $\sqrt{dt}$、発散 $\nabla\cdot$ とラプラシアン $\Delta$）で立ち止まって質問する。
  - **春日部つむぎ（右上カットイン・核心質問役）**: Ch3 Phase A 終盤（単一スケール DSM が完全解決に見えた直後に「多様体仮説・低密度領域の盲点」を突く）および Ch5 Phase A 終盤（逆時間 SDE の直後に「ノイズをゼロにした決定的レールでは再現できないのか？」と前提を揺さぶる）の 2 箇所で `mode: "cutin"` 登場。定型煽りバッジや「ちょっと待って。」の機械的連発は使用しない。
- **想定尺・ボリューム**: 全 6 チャプター・113 セリフ（約 14〜15 分目安）。全セリフ字幕全角換算 64 文字以内を厳守し、インライン KaTeX を含む全行にカタカナ `voice_text` を併記する。

---

## 2. 全体タイムライン構成表 ＆ Antigravity モデル分担計画

| Ch | ID / 見出し | フェーズ構成 | `.dg-review-card`（大学数学ミニ復習） | `layout` / つむぎ | Stage 3 担当（2章×3並列） | 核となるメッセージ |
| :---: | :--- | :---: | :--- | :---: | :--- | :--- |
| **1** | `ch01_intro`<br>導入：スコアの幾何学と第2の視点 | 単一 | 第1回の伏線 $\boldsymbol{\epsilon}_\theta \propto -\nabla\log q$ を回収＋本回4ミニ復習を宣言 | `title` / なし | **Worker A**<br>(`Hydrogen` / `medium`) | 第1回の変分法とは別系統の「スコアベース視点」と連続時間 Score SDE へ。スコアの矢印の海 SVG＋全6回地図（#2シアン点灯）＋3本柱を提示。 |
| **2** | `ch02_ebm_and_score`<br>EBMの壁を壊すスコア関数とランジュバン動力学 | **3フェーズ**<br>(A→B→C) | **Phase A**: 正規化定数 $Z_\theta = \int e^{-E}\,d\mathbf{x}$（高校「合計1にする割り算」の連続版） | `default` / なし | **Worker B**<br>(`Hydrogen` / `high`) | **A**: EBM の積分壁 $Z_\theta$ を $\nabla_{\mathbf{x}}\log$ で `strikeOut`。<br>**B**: 山の高さでなく「傾斜の矢印場」を学ぶスコアの幾何。<br>**C**: ランジュバン動力学（勾配登坂＋$\sqrt{\eta}\mathbf{z}_k$ 熱ゆらぎによる多様性再現・厳密収束）。 |
| **3** | `ch03_score_matching_ncsn`<br>ノイズ除去スコアマッチング（DSM）と多段階ノイズ NCSN | **2フェーズ**<br>(A→B) | **Phase A**: 部分積分とヤコビ行列のトレース $\mathrm{tr}(\nabla_{\mathbf{x}}\mathbf{s}_\theta)$ | `wide` / **あり** (Phase A終盤) | **Worker B**<br>(`Hydrogen` / `high`) | **A**: ESM の壁 → ISM トレース爆発 → DSM の既知条件付きスコア $-\boldsymbol{\epsilon}/\sigma$ と Tweedie 公式＋中盤つむぎカットイン（多様体・空き地の盲点）。<br>**B**: 多様体仮説＋孤立2峰の谷間 → 幾何数列 $\sigma_1>\dots>\sigma_L$ の NCSN・焼鈍ランジュバン＋DDPMとの構造一致。 |
| **4** | `ch04_score_sde`<br>離散から連続へ：Score SDE による DDPM と NCSN の統一 | **2フェーズ**<br>(A→B) | **Phase A**: ODE と SDE・ブラウン運動 $d\mathbf{w}$（微小時間 $dt$ と振幅 $\sqrt{dt}$） | `default` / なし | **Worker C**<br>(`Hydrogen` / `high`) | **A**: 連続極限 Forward SDE $d\mathbf{x}=\mathbf{f}\,dt+g\,d\mathbf{w}$（川の流れ＝ドリフト＋波の揺らぎ＝拡散）。<br>**B**: VE-SDE（NCSN 極限）vs VP-SDE（DDPM 極限：高校一次近似 $\sqrt{1-\beta\Delta t}\approx 1-\frac{1}{2}\beta\Delta t$ で導出）と分散推移比較チャート。 |
| **5** | `ch05_reverse_sde_pfode`<br>逆時間SDEと確率フローODE：決定的な道はなぜ一致するか | **3フェーズ**<br>(A→B→C) | **Phase B**: 発散 $\nabla\cdot$（湧き出し）とラプラシアン $\Delta$（高校2階微分 $f''$ の多次元版） | `wide` / **あり** (Phase A終盤) | **Worker C**<br>(`Hydrogen` / `high`) | **A**: Anderson 逆時間 SDE 定理（時間反転に要るのはスコアだけ）＋連続 DSM・PC サンプラー＋中盤つむぎカットイン（ノイズゼロの決定的軌道は作れない？）。<br>**B**: フォッカー・プランク方程式へ $(\log p)'=p'/p$ を1手代入し、係数 $\frac{1}{2}$ の確率フローODE（PF-ODE）を導出。<br>**C**: 逆SDE vs PF-ODE 使い分け＋第3回 Flow Matching（速度場 $\mathbf{v}_\theta$）への架け橋。 |
| **6** | `ch06_summary`<br>まとめ：スコアの幾何学が開いた連続世界 | 単一 | 本回で押さえた4つの大学数学ブリッジを総括 | `default` / なし | **Worker A**<br>(`Hydrogen` / `medium`) | KaTeX 3核心（$Z_\theta$ 消去とランジュバン／DSM・多段階NCSN／Score SDE と係数 $\frac{1}{2}$ の PF-ODE）と第3回 Flow Matching（バイオレット）へのバトンタッチ。 |

### Antigravity 単独オーケストレーション分担（`config/orchestration.yaml` 準拠）
- **Quota 節約規定**: Google AI Pro Quota 保護のため、子ワーカーは **`Hydrogen medium`（Ch1+Ch6）** と **`Hydrogen high`（Ch2+Ch3, Ch4+Ch5）** を基本とし、難解な再設計のみ `Neon medium` を使用（`Neon high` は原則不使用）。
- **Stage 1〜2**: 親 `Neon` が `dictionary.yaml` → `outline.md` → `script.yaml` → `scene-specs.json` → `--stage script` → `episode:audio` を完了。
- **Stage 3**: 3並列ワーカーが担当 `scenes/*.html` のみ編集（`_sample_math_motion/scenes/ch_sample_math.html` および必要に応じ `ep01_variational_perspective/scenes/ch04_elbo_breakdown.html` をスタイル手本として参照・個別ビルド禁止）。
- **Stage 4〜5**: 親 `Neon` が集約 `build` / `lint` / `--stage pre` / `snapshot --auto` / `contact-sheet*.jpg` 直接目視 → `render` → `--stage post --grid` 検証を実行。
