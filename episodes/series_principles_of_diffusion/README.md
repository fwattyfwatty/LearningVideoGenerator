# シリーズ設計書：徹底解剖！ The Principles of Diffusion Models

## 1. シリーズ概要と原典
- **シリーズ名**: 徹底解剖！ The Principles of Diffusion Models
- **原典**: Chieh-Hsin Lai, Yang Song, Dongjun Kim, Yuki Mitsufuji, Stefano Ermon 著『*The Principles of Diffusion Models*』（arXiv:2510.21890 v3 / 2026年8月改訂版）
- **ディレクトリ構成**: `episodes/series_principles_of_diffusion/ep01_...` 〜 `ep06_...`
- **独立シリーズ方針**: 既存の俯瞰回（`episodes/003_diffusion_models/`）とは独立した専門シリーズとして設計し、過去のエピソードを視聴していなくても **第1回から完全に理解・完結する** 構成にする。
- **テーマ統一**: 全回 `tech-dark` ベースで統一し、回ごとの識別性のためアクセントカラーのみ段階的に変える。

---

## 2. キャラクター設計・語り口ルール（`AGENTS.md` / `GEMINI.md` 準拠）

| キャラクター | 役割 | 口調・知識レベル・運用制約 |
| :--- | :--- | :--- |
| **四国めたん**（左下） | 教え役 | **標準的な丁寧語（「〜です」「〜ます」「〜ですね」「〜なんです」）に固定**（お嬢様口調禁止）。`style: normal` 固定。連続発話は**原則3セリフ（約25〜30秒）以内**とし、数式の意味の直感（8割）と核心1〜2手（2割）を図解・色で結ぶ。**音声（`voice_text`）は記号丸読みを避け日本語の意味で語り**、高校数学外の記号（行列・$\det$・$\nabla$ 各種等）は具体例つきで丁寧に説明・再登場時も意味を言い直す。 |
| **ずんだもん**（右下） | 聞き手 | **高校数学は理解・大学数学は未履修〜うろ覚え、かつ視聴者の素朴な疑問役（発話比率 22〜30% 目安）**。優等生なまとめ役にせず、「なぜこれをやるの？」「$\det$ や $\nabla$ って何？」と自然な会話の中で立ち止まり言い換える（制作指示のメタ発言は台詞に含めない）。めたんは**具体例つき 25〜45 秒の「高校数学 → 大学数学ミニ復習」（`.dg-review-card`）**で応じる。 |
| **春日部つむぎ**（右上カットイン） | 視点切替・核心質問役 | 1動画あたり1〜2回、`mode: "cutin"` で登場。「鋭い質問！」「ちょっと待って！」等の定型バッジ・煽り文言は出さず、名前・表情・セリフのみで出現する。**チャプター冒頭1行目の場面転換装置には絶対に使わない**。解説がひと段落したチャプター中盤や Phase A→B の転換点に割り込み、直前の数式や前提の盲点・妥当性を突く鋭い疑問を投げる。 |

### 尺と解説密度の方針
- 「10分前後」という目安に無理に圧縮せず、**前提知識の確認と数式導出の丁寧さを最優先**する（各回 **13〜17分目安** になっても構わない）。
- 1セリフが字幕2行目安（全角換算64文字超）を超える場合は、情報や前提文言を削るのではなく **2セリフに自然分割** して読みやすさと解説密度を両立する。
- 声調 `style` は全セリフ `normal` に固定し、感情表現は立ち絵の `emotion` で行う。

---

## 3. 全6回シリーズロードマップ

| 回 | サブディレクトリ | 仮タイトル | 原典対応範囲 | アクセントカラー |
| :---: | :--- | :--- | :--- | :---: |
| **第1回** | `ep01_variational_perspective/` | 生成モデルの本質と「変分的視点」— VAEからDDPMへの一本道 | Part A (Ch.1) ＋ Part B (Ch.2) | `#14b8a6`（ティール） |
| **第2回** | `ep02_score_sde/` | スコアの幾何学と確率微分方程式 — 確率の山を登る Score SDE | Part B (Ch.3〜Ch.4) | `#0ea5e9`（シアン） |
| **第3回・前編** | `ep03a_flow_matching/` | ノイズを絵に変える「流れ」を学べ — 正規化フローの壁から Flow Matching・直線軌道へ | Part B (Ch.5) | `#8b5cf6`（バイオレット） |
| **第3回・後編** | `ep03b_grand_unification/` | 3つの視点の大統一 — 変分・スコア・フローを結ぶ1本の方程式と実践の極意 | Part B (Ch.6) | `#8b5cf6`（バイオレット） |

> ※ 旧統合版 `ep03_flow_and_unification/` は詰め込み・掛け合い改善のため前編・後編（`ep03a_` / `ep03b_`）へ分割刷新中。全編で**左＝アンバー砂嵐 $\boldsymbol{\epsilon}\ (t=1)$・右＝緑元画像 $\mathbf{x}_0\ (t=0)$・中央＝紫速度場 $\mathbf{v}_\theta$** に色・左右向きを完全固定する。
| **第4回** | `ep04_ot_and_guidance/` | 軌道を真っ直ぐにし、意のままに操る — 最適輸送と Guidance の原理 | Part C (Ch.7〜Ch.8) | `#f59e0b`（アンバー） |
| **第5回** | `ep05_solvers_distillation_flowmap/` | 1000ステップを1ステップへ — 高次ソルバー・蒸留・Flow-Map 革命 | Part C (Ch.9) ＋ Part D (Ch.10〜Ch.11) | `#10b981`（エメラルド） |
| **第6回** | `ep06_discrete_diffusion/` | 連続空間を超えて — 離散拡散（Discrete Diffusion）と統一生成モデルの未来 | Road Ahead (v3新設) ＋ 全編総括 | `#6366f1`（インディゴ） |

---

## 4. シリーズ共通の数式記号体系

全6回を通じて記号の意味を統一し、回をまたいだ理解の接続を滑らかに保つ。

| 記号 | 定義・意味 |
| :--- | :--- |
| $p_{\text{data}}(\mathbf{x})$ | 未知の真のデータ分布 |
| $p_\theta(\mathbf{x})$ | パラメータ $\theta$ を持つモデルのデータ分布（周辺分布） |
| $\mathbf{x}_0$ | 元データ（時刻 $t = 0$ のクリーンなデータ） |
| $\mathbf{x}_1, \dots, \mathbf{x}_T$ | ステップ $t$ における潜在変数（DDPM では $\mathbf{x}_0$ と同次元） |
| $q(\mathbf{x}_t \mid \mathbf{x}_{t-1})$ | 時刻 $t-1 \to t$ の Forward（ノイズ付加）遷移確率 |
| $\beta_t \in (0, 1)$ | 時刻 $t$ のノイズ分散スケジュール（$\alpha_t = 1 - \beta_t$, $\bar{\alpha}_t = \prod_{i=1}^t \alpha_i$） |
| $p_\theta(\mathbf{x}_{t-1} \mid \mathbf{x}_t)$ | モデルが学習する Reverse（ノイズ除去）遷移確率 |
| $\tilde{\boldsymbol{\mu}}_t(\mathbf{x}_t, \mathbf{x}_0), \ \tilde{\beta}_t$ | $\mathbf{x}_0$ 条件付け時に解析的に求まる厳密な逆事後ガウスの平均・分散 |
| $\boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)$ | ノイズ予測ネットワーク（第2回のスコア $\mathbf{s}_\theta(\mathbf{x}_t, t)$・第3回の速度場 $\mathbf{v}_\theta(\mathbf{x}_t, t)$ へ接続） |

> **数式組版・解説シーン設計の方針（KaTeX＋モーショングラフィックス必須）**:
> - 数式は原則 **KaTeX（`data-tex` 属性 ＋ `window.dgMath` 自動組版）** を使用し、`"KaTeX_Main"` / `"KaTeX_Math"` で論文同等の組版を行う（SVG内数式記号は `.dg-svg-math` / `.dg-svg-math-rm` で書体を揃える）。Unicode 結合文字（`ᾱ`・`ε̃` 等）は引き続き禁止。
> - **1画面1主役数式＋対応図解の原則**: 最初から複数の長い式を全表示せず、「主役 KaTeX 数式（`.dg-eq-card.dg-eq-hero`）＋対応する幾何図解（`.dg-svg-stage`）」の1対1ペアで構成する。式変形は核心の1〜2手のみを `dgMotion.swapEq` / `dgMotion.strikeOut` で動かし、意味を `.dg-eq-term-*` と `.dg-brace-note-*` で図解と色リンクさせる。下段の待機要素には `dgMotion.standby` / `activate` を使い空洞フレームを防ぎ、上端には `.dg-mini-legend` / `.dg-mini-legend-row` を常駐させる（後編 `ep03b` では第1〜3回 3視点記号を全フェーズ上端に常駐）。

---

## 5. 制作・オーケストレーション運用（Antigravity 単独体制）

`config/orchestration.yaml` に基づき、現在利用可能な **Antigravity（親 `Neon` / 子 `Hydrogen medium`・`Hydrogen high`・`Neon medium`）のみ** で以下の分担を徹底する（`claude` / `codex` は `enabled: false` のため委譲せず、Google AI Pro の Quota 節約のため `Neon high` は原則使わない）。

- **Stage 1（構成・台本・図解スペック・辞書）**: 親 `Neon` が `outline.md` → `script.yaml` → `scene-specs.json` → 辞書を作成し、`npm run episode:verify -- <ep> --stage script` で検証する。
- **Stage 1.5（台本品質・初学者視点監査）**: 音声生成前に `Hydrogen medium` へ `outline.md`・`script.yaml` の読取専用監査（7観点：目的/Why・具体例・記号リマインド・テンポ・音声の意味読み・色/記号/向き統一・メタ発言排除）を委譲し、修正後に Stage 2 へ進む。
- **Stage 2（音声・タイムライン確定）**: 親 `Neon` が `npm run episode:audio -- <ep>` を実行して VOICEVOX 音声と `timeline.json` を確定させ、`--stage timeline` で実秒数テンポを検証する（大幅修正時のみ `Hydrogen medium` で再監査）。
- **Stage 3（図解実装・2章×3並列）**:
  - **Worker A（`Hydrogen` / `thought_level: medium`）**: 軽2章（`ch01_intro` + `ch06_summary`）を担当。
  - **Worker B（`Hydrogen` / `thought_level: high` 基本・難解時のみ `Neon` / `thought_level: medium`）**: 重2章（`ch02_*` + `ch03_*`）を担当。
  - **Worker C（`Hydrogen` / `thought_level: high` 基本・難解時のみ `Neon` / `thought_level: medium`）**: 重2章（`ch04_*` + `ch05_*`）を担当。
  - ※ ワーカーは担当HTML編集のみ行い、個別ビルド／Lint／検証を実行しない。
- **Stage 4（集約ビルド・検証・直接目視）**: 親 `Neon` が `episode:build` → `episode:lint --json` → `episode:verify --stage pre` → `episode:snapshot --auto` を集約実行し、生成された `contact-sheet*.jpg` を直接目視検品する。
- **Stage 5（MP4書出・事後検証）**: 親 `Neon` が `episode:render` → `episode:verify --stage post --grid` を実行し、最終 2×2 グリッドを目視して完了とする。

---

## 6. 進捗 ＆ 次チャット引き継ぎメモ（Handover）

Antigravity の会話長期化による Quota 消費を抑えるため、新チャットへ切り替えた際は**本節・`docs/visual-style-guide.md`・対象エピソードのファイル（＋下記サンプルHTML）だけ**を参照して作業を再開する。

### 整備済みの共通基盤（KaTeX ＋ 数式モーショングラフィックス）
- `templates/katex-theme.css`: テーマ色連動の `.katex` スタイルと SVG 用 `.dg-svg-math` / `.dg-svg-math-rm`
- `templates/diagram-math.js`: `window.dgMath`（`DEFAULT_MACROS`, `render`, `hydrate`, `parseInlineMath`, `estimateVisualWidth`, `renderMixedText`、`output: 'html'` 固定）
- `templates/stage-runtime.js`: `dgMotion.swapEq`, `strikeOut`, `highlightTerm`, `revealBrace`, `syncColorPulse`, `standby`, `activate`（空洞防止待機・強調）、**3フェーズ連結対応 `dgMotion.switchPhase`** ＋ **字幕内 `$ ... $` インライン KaTeX** ＋ 自動 `dgMath.hydrate(rootEl)`
- `templates/diagram-kit.css`: `.dg-eq-card`, `.dg-eq-stage`, `.dg-eq-step`, `.dg-eq-term-*`, `.dg-brace-row` / `.dg-brace-note-*`, `.dg-review-card`, `.dg-strike-*`（`width: max-content` 自動幅化）, `.dg-mini-legend` / `.dg-mini-legend-row`（常駐チートシート）
- `tools/build-episode.mjs` / `templates/chapter-shell.html` / `tools/lib/browser-smoke.mjs`: `vendor/katex/`（`katex.min.css`, `katex.min.js`, `fonts/*`）ローカル同梱＆ブラウザスモーク対応

### 完了済みエピソード ＆ リファレンス実装
- **【完了】第1回 リメイク版（`ep01_variational_perspective/`）**:
  - **成果物**: `episodes/series_principles_of_diffusion/ep01_variational_perspective/output/ep01_variational_perspective.mp4`（`1920x1080`, `30fps`, `833.93s` / 約13分54秒, `111.5 MB`, `mean=-25.5 dB, max=-3 dB`）
  - **内容・検証結果**: 6チャプター / 112セリフ、**字幕（`caption`）内の `$ ... $` インライン KaTeX 組版対応済み**、大学数学ミニ復習（`.dg-review-card`）4箇所（$\mathbb{E}_{x\sim p}$・KL / $\int d\mathbf{z}$ 周辺化 / $\beta_t\mathbf{I}$ 等方ガウス / 勾配ベクトル $\nabla$）、KaTeX ＋ `swapEq` / `strikeOut` / `syncColorPulse` / `revealBrace` 全面適用（Ch2・Ch4 は3フェーズ分割）、HyperFrames Lint `0 errors / 0 warnings`、`--stage pre` PASS（28検査点 / JSエラー0）、`--stage post` PASS（`alphaDipFlickers=0, motionSpikes=0`）。
- **【完了】第2回（`ep02_score_sde/`）**:
  - **成果物**: `episodes/series_principles_of_diffusion/ep02_score_sde/output/ep02_score_sde.mp4`（`1920x1080`, `30fps`, `907.53s` / 約15分8秒, `118.5 MB`, `mean=-25.5 dB, max=-2.8 dB`）
  - **内容・検証結果**: 6チャプター / 113セリフ（`tech-dark` / `#0ea5e9` シアン）、大学数学ミニ復習（`.dg-review-card`）4箇所（正規化定数 $Z_\theta$ / ヤコビ行列の対角和 $\mathrm{tr}(\nabla_{\mathbf{x}}\mathbf{s}_\theta)$ / ブラウン運動 $d\mathbf{w}$ と $\sqrt{dt}$ / 発散 $\nabla\cdot$ とラプラシアン $\Delta$）、KaTeX ＋ `swapEq` / `strikeOut` / `syncColorPulse` / `revealBrace` 全面適用（Ch2・Ch5 は3フェーズ、Ch3・Ch4 は2フェーズ、Ch3・Ch5 につむぎカットイン配置）、HyperFrames Lint `0 errors / 0 warnings`、`--stage pre` PASS（28検査点 / JSエラー0）、`--stage post` PASS（`alphaDipFlickers=0, motionSpikes=0`）。
- **【旧版】第3回（統合版 `ep03_flow_and_unification/`）**:
  - **成果物**: `episodes/series_principles_of_diffusion/ep03_flow_and_unification/output/ep03_flow_and_unification.mp4`（`1920x1080`, `30fps`, `881.77s`, `122.4 MB`）— 詰め込み・独演改善のため下記 `ep03a_` / `ep03b_` へ分割刷新（`--stage timeline` 発火ベンチマークとして保持）。
- **【完了】第3回・前編（`ep03a_flow_matching/`）**:
  - **成果物**: `episodes/series_principles_of_diffusion/ep03a_flow_matching/output/ep03a_flow_matching.mp4`（`1920x1080`, `30fps`, `951.70s` / 約15分52秒, `118.3 MB`, `mean=-26.1 dB, max=-3 dB`）
  - **内容・検証結果**: 6チャプター / 110セリフ（`tech-dark` / `#8b5cf6`、色/向き完全固定：左アンバー砂嵐 $t=1$ → 右緑猫 $\mathbf{x}_0$ $t=0$）、Stage 2.5（`--stage timeline` ＋ `Hydrogen medium` 監査通過、ずんだもん比率 `29.1%` / めたん連続最大3セリフ・`27.6s`）、Ch2を3フェーズ構成＋1×1→2×3面積6倍具体例＋$\nabla$ 3兄弟整理へ拡張、KaTeX ＋ 猫/砂嵐SVG ＋ 段階的表示適用、HyperFrames Lint `0 errors / 0 warnings`、`--stage pre` PASS（26検査点 / JSエラー0 / 警告0）、`--stage post` PASS（`alphaDipFlickers=0, motionSpikes=0`）。
- **【完了】第3回・後編（`ep03b_grand_unification/` — Part B 完全完結）**:
  - **成果物**: `episodes/series_principles_of_diffusion/ep03b_grand_unification/output/ep03b_grand_unification.mp4`（`1920x1080`, `30fps`, `940.47s` / 約15分40秒, `117.3 MB`, `mean=-26 dB, max=-3.7 dB`）
  - **内容・検証結果**: 6チャプター / 108セリフ（`tech-dark` / `#8b5cf6`）、Stage 1.5（`Hydrogen medium` 7観点監査）＆ Stage 2（`--stage timeline` PASS、ずんだもん比率 `28.7%` / めたん連続最大3セリフ・`29.4s`）通過、ゼロ前提 1D数値例逆算・高校2×2連立2手導出・VP PF-ODE `1/2` 一致・実践3大差（Ch4 3フェーズ＋SD3 Logit-Normal `t≈0.5` 重点領域）を実装。`.dg-mini-legend-row` 3視点常駐凡例＋`dgMotion.standby`/`activate` を初適用し、HyperFrames Lint `0/0`、`--stage pre` PASS（26検査点 / JSエラー0 / 警告0）、`--stage post` PASS（全28,214フレーム `alphaDipFlickers=0, motionSpikes=0`）。
- **新方針リファレンス（スタイル手本）**:
  - 短尺単発サンプル: `episodes/series_principles_of_diffusion/_sample_math_motion/scenes/ch_sample_math.html`
  - 本番長尺手本（3フェーズ構成・3制約SVG・つむぎ回避）: `episodes/series_principles_of_diffusion/ep01_variational_perspective/scenes/ch02_dgm_and_vae.html` および `ch04_elbo_breakdown.html`

### 新チャット開始時の引き継ぎ手順（第4回 `ep04_ot_and_guidance` 着手用）
新しいチャットを開いたら、Quota 節約のため**以下4点だけ**を最初に参照して Part C 開幕の第4回 `ep04_ot_and_guidance/`（`#f59e0b` アンバー）の Stage 1 から着手する：
1. 本設計書 `episodes/series_principles_of_diffusion/README.md`
2. ビジュアル規範 `docs/visual-style-guide.md`（特に Section 7.5 KaTeX ＆ Section 8 トラップ集）
3. 役割定義 `config/orchestration.yaml`（Antigravity 単独体制：親 `Neon`、Stage 1.5 は `Hydrogen medium`、Stage 3 は `Hydrogen medium/high` / `Neon medium`）
4. スタイル手本 1ファイル `episodes/series_principles_of_diffusion/_sample_math_motion/scenes/ch_sample_math.html`（必要に応じて後編 `ep03b_grand_unification/scenes/ch03_grand_unification_eq.html` や `ch04_practice_three_diffs.html` を参照）

- **今後の残スケジュール**:
  1. **【次手】第4回 `ep04_ot_and_guidance/`**: Part C 開幕（Ch.7〜Ch.8、アクセント `#f59e0b` アンバー）— 最適輸送（OT / Couplings）・Reflow・Guidance（CFG）の数理。
  2. 以降、`ep05_solvers_distillation_flowmap/`（`#10b981`）→ `ep06_discrete_diffusion/`（`#6366f1`）を順次制作する。
