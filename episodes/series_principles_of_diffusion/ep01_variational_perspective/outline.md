# 第1回 構成案：生成モデルの本質と「変分的視点」— VAEからDDPMへの一本道（リメイク版）

## 1. 動画メタ設計

### タイトル案
1. **徹底解剖！ The Principles of Diffusion Models 第1回：生成モデルの本質と「変分的視点」— VAEからDDPMへの一本道**（推奨・シリーズ看板）
2. **【数理図解】なぜ「ノイズ予測」で絵が描けるのか？ ELBO・階層型VAEからDDPMを完全導出（The Principles of Diffusion Models #1）**（検索・学習層向け）
3. **VAEを深くしたら拡散モデルになった！？ 変分下界（ELBO）から読み解くDiffusionの本質**（導入フック重視）

### 映像・基本設定（`script.yaml` / 新設計方針）
- **エピソードフォルダ**: `episodes/series_principles_of_diffusion/ep01_variational_perspective/`
- **シリーズ / バッジ**: `Principles of Diffusion #1`
- **テーマ / アクセント**: `tech-dark` / `#14b8a6`（ティール：主役。補助 `--accent-warn` アンバーを壁/ノイズ/課題に、`--accent-ok` エメラルドを収束/元画像に、`--accent-danger` レッドを定数消去・発散危機に、バイオレットを第2回スコア伏線に使用）
- **解説密度・デザイン方針（8:2 ルール ＋ KaTeX 数式モーション）**:
  - 3〜5本の数式を並べて枠だけ光らせる静的表現を廃止し、**「主役 KaTeX 数式 1 本（`.dg-eq-card.dg-eq-hero`）＋ 色リンクした幾何図解（`.dg-svg-stage`）」** の 1:1 ペアを基本とする。
  - 式変形は核心の 1〜2 手のみを `dgMotion.swapEq`・`dgMotion.strikeOut`・`dgMotion.syncColorPulse`・`dgMotion.revealBrace` で動かし、**意味の直感 8 割 ＋ 核となる式変形 2 割** を徹底する。
  - 情報密度が高い Ch2 と Ch4 は **3 フェーズ構成（Phase A → B → C）** にゆとり分割し、1 画面に 1 つの概念だけを大きく美しく見せる。
- **キャラクター設計・VOICEVOX 方針**（`style: normal` 固定・立ち絵 `emotion` で表現）:
  - **四国めたん（左下・教え役）**: 標準丁寧語（「〜です」「〜ます」「〜ですね」「〜なんです」／お嬢様口調禁止）。大学数学の記号が初出するたびに 15〜30 秒の「高校数学 → 大学数学ミニ復習（`.dg-review-card`）」を挟みながら、幾何図解と色リンクで核心を導く。
  - **ずんだもん（右下・聞き手／高校数学は得意・大学数学は未履修〜うろ覚え）**: 1変数微積・対数・`Σ`・ベクトル内分点・高校確率は分かるが、大学数学の記号（$\mathbb{E}_{x\sim p}$・KL・周辺化積分 $\int d\mathbf{z}$・多次元等方ガウス $\beta_t\mathbf{I}$・勾配ベクトル $\nabla$）は初出で立ち止まり質問する（視聴者の大学数学リフレッシャーも兼ねる）。
  - **春日部つむぎ（右上カットイン・核心質問役）**: Ch4 中盤および Ch5 中盤に `mode: "cutin"` で登場。定型煽りバッジは出さず、名前・表情・セリフのみで直前の前提・盲点を突く。
- **想定尺・ボリューム**: 全 6 チャプター・112 セリフ（約 14〜16 分）。1 セリフ全角換算 64 文字以内を厳守し、情報や前提復習を削らず自然分割する。

---

## 2. 全体タイムライン構成表 ＆ Antigravity モデル分担計画

| Ch | ID / 見出し | フェーズ構成 | `.dg-review-card`（大学数学ミニ復習） | `layout` / つむぎ | Stage 3 担当（2章×3並列） | 核となるメッセージ |
| :---: | :--- | :---: | :--- | :---: | :--- | :--- |
| **1** | `ch01_intro`<br>導入：拡散モデルを「原理」から解剖する | 単一 | 冒頭で「高校数学ベース＋ミニ復習つき」を宣言 | `title` / なし | **Worker A**<br>(`Hydrogen` / `medium`) | 独立シリーズ開幕。生成モデル＝未知分布 $p_{\text{data}}(\mathbf{x})$ からのサンプリング、全6回地図、大学数学復習つきで3本柱を提示。 |
| **2** | `ch02_dgm_and_vae`<br>生成モデルの壁とVAE：なぜELBOが必要か | **3フェーズ**<br>(A→B→C) | **Phase A**: $\mathbb{E}_{x\sim p}$ & KL（高校 $\sum x_i P(x_i)$ の連続版）<br>**Phase B**: $\int d\mathbf{z}$ 周辺化（全パターン和 $\sum$ の連続版） | `default` / なし | **Worker B**<br>(`Hydrogen` / `high`) | **A**: KL分解と定数項 `strikeOut` → 最尤推定。<br>**B**: 次元の呪い棒グラフ＋ELBO「床の押し上げ」幾何。<br>**C**: 乱数 $\boldsymbol{\epsilon}$ 外出し連鎖律と1段VAE大ジャンプの限界。 |
| **3** | `ch03_hvae_to_ddpm`<br>階層型VAEからDDPMへ：閉形式ワープの魔法 | **2フェーズ**<br>(A→B) | **Phase A**: 多次元等方ガウス $\beta_t\mathbf{I}$（高校1次元鐘型の多次元版） | `wide` / なし | **Worker B**<br>(`Hydrogen` / `high`) | **A**: Markovian HVAE 3制約・単位行列 $\mathbf{I}$ と分散保存則 $(\sqrt{1-\beta_t})^2+(\sqrt{\beta_t})^2=1$。<br>**B**: 中間項 `strikeOut` 打消し → 一発ワープ幾何弧＆ $\bar{\alpha}_t$ 減衰曲線。 |
| **4** | `ch04_elbo_breakdown`<br>ELBOの分解と単純化：なぜ「ノイズ予測」だけで勝てるのか | **3フェーズ**<br>(A→B→C) | （高校ベイズの定理・ベクトル内分点から直接展開） | `default` / **あり** (Phase B後半) | **Worker C**<br>(`Hydrogen` / `high`) | **A**: $L_T$ 消去 → $\mathbf{x}_0$ 条件付けベイズ三角形。<br>**B**: $\tilde{\boldsymbol{\mu}}_t$ 内分点オーブ＆ノイズ引き算図解＋中盤つむぎカットイン。<br>**C**: 3表現等価三角＋ $w_t$ 係数 `strikeOut` → $L_{\text{simple}}$（大局構造重視・FID向上）。 |
| **5** | `ch05_training_sampling`<br>学習と生成のアルゴリズム、そして第2回への伏線 | **2フェーズ**<br>(A→B) | **Phase B**: 勾配 $\nabla$（高校の傾き $f'(x)$ を多次元の山のコンパスへ拡張） | `wide` / **あり** (Phase A終盤) | **Worker C**<br>(`Hydrogen` / `high`) | **A**: 4ステップ $O(1)$ 並列学習＋ $+\sigma_t\mathbf{z}$ 多峰性分岐軌道＋中盤つむぎカットイン。<br>**B**: $\nabla \log q(\mathbf{x}_t)$ 復習とノイズ予測＝スコア関数ブリッジ＋第2回への2つの問い。 |
| **6** | `ch06_summary`<br>まとめ：変分的視点が見せてくれた一本道 | 単一 | 本回で押さえた4つの大学数学ブリッジを総括 | `default` / なし | **Worker A**<br>(`Hydrogen` / `medium`) | KaTeX 3核心（ELBOの床押し上げ／閉形式ワープ／内分点と $L_{\text{simple}}$）と第2回 Score SDE へのバトンタッチ。 |

### Antigravity 単独オーケストレーション分担（`config/orchestration.yaml` 準拠）
- **Quota 節約規定**: Google AI Pro Quota 保護のため、子ワーカーは **`Hydrogen medium`（Ch1+Ch6）** と **`Hydrogen high`（Ch2+Ch3, Ch4+Ch5）** のみを使用し、`Neon high` は使用しない。
- **Stage 1〜2**: 親 `Neon` が `dictionary.yaml` → `outline.md` → `script.yaml` → `scene-specs.json` → `--stage script` → `episode:audio` を完了。
- **Stage 3**: 3並列ワーカーが `scenes/*.html` のみ編集（`_sample_math_motion/scenes/ch_sample_math.html` をスタイル手本 1 ファイルとして参照・個別ビルド禁止）。
- **Stage 4〜5**: 親 `Neon` が集約 `build` / `lint` / `--stage pre` / `snapshot --auto` / `contact-sheet*.jpg` 直接目視 → `render` → `--stage post --grid` 検証を実行。
