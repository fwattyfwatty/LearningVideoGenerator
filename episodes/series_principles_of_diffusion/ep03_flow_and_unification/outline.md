# 第3回 構成案：Flow Matching と「3つの視点の大統一」— 正規化フローから変分・スコア・フローの完全統合へ

## 1. 動画メタ設計

### タイトル案
1. **徹底解剖！ The Principles of Diffusion Models 第3回：Flow Matching と「3つの視点の大統一」— 正規化フローから変分・スコア・フローの完全統合へ**（推奨・シリーズ看板）
2. **【数理図解】なぜ Diffusion と Flow Matching は同じ方程式なのか？ CNF・CFM・直線軌道から3理論の大統一を完全解説（The Principles of Diffusion Models #3）**（検索・学習層向け）
3. **ODEを解かずに「速度場」を直感学習！ Flow Matching と拡散モデル3つの視点の大統一**（導入フック重視）

### 映像・基本設定（`script.yaml` / 新設計方針）
- **エピソードフォルダ**: `episodes/series_principles_of_diffusion/ep03_flow_and_unification/`
- **シリーズ / バッジ**: `Principles of Diffusion #3`
- **原典対応範囲**: Part B Ch.5（Flow-Based Perspective: From Normalizing Flows to Flow Matching）＋ Ch.6（How the Perspectives Fit Together: Unification）
- **テーマ / アクセント**: `tech-dark` / `#8b5cf6`（バイオレット：フロー・速度場・大統一の主役。補助 `--accent-ok` エメラルドを元データ $\mathbf{x}_0$・安定/解決に、`--accent-warn` アンバーをノイズ $\boldsymbol{\epsilon}$・VP曲線軌道・第4回最適輸送/Guidance伏線に、`--accent-danger` レッドを $O(D^3)$ 行列式・ODE往復の壁・`strikeOut` に使用し、第1回ティール `#14b8a6`・第2回シアン `#0ea5e9` を3視点比較リンク色に用いる）
- **シリーズ統一時間規約（全回整合）**:
  - $t = 0$ を元データ $\mathbf{x}_0 \sim p_{\mathrm{data}}$、$t = 1$ を純粋ノイズ $\boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ として全章を統一する。
  - ガウス確率パスは $\mathbf{x}_t = \alpha_t \mathbf{x}_0 + \sigma_t \boldsymbol{\epsilon}$（境界条件 $\alpha_0=1, \sigma_0=0$ および $\alpha_1=0, \sigma_1=1$）、線形補間（OT-CFM / Rectified Flow）は $\mathbf{x}_t = (1-t)\mathbf{x}_0 + t\boldsymbol{\epsilon}$、順方向条件付き速度は $\boldsymbol{\epsilon} - \mathbf{x}_0$、生成時は $t=1 \to 0$ へ $-\mathbf{v}_\theta\,\Delta t$ で積分する。
- **解説密度・デザイン方針（8:2 ルール ＋ KaTeX 数式モーション）**:
  - **「主役 KaTeX 数式 1 本（`.dg-eq-card.dg-eq-hero`）＋ 色リンクした幾何図解（`.dg-svg-stage`）」** の 1:1 ペアを基本とし、式変形は核心の 1〜2 手（$\det(I+A\,dt)=1+\mathrm{tr}(A)\,dt+O(dt^2)$ の $O(dt^2)$ `strikeOut`、CFM 展開の $\mathbb{E}\|\mathbf{u}_t\|^2$ `strikeOut`、$\mathbf{x}_t = \alpha_t\hat{\mathbf{x}}_0+\sigma_t\hat{\boldsymbol{\epsilon}}$ 連立代入による大統一変換）のみを `dgMotion.swapEq` / `strikeOut` / `syncColorPulse` / `revealBrace` で動かす。
  - Ch5 は実践上の3大違いと第4回伏線を含むため **3 フェーズ構成（Phase A → B → C）**、Ch2〜Ch4 は **2 フェーズ構成（Phase A → B）** として 1 画面の視認性を保つ。
- **キャラクター設計・VOICEVOX 方針**（`style: normal` 固定・立ち絵 `emotion` で表現）:
  - **四国めたん（左下・教え役）**: 標準丁寧語（「〜です」「〜ます」「〜ですね」「〜なんです」／お嬢様口調禁止）。大学数学の記号が初出するたびに 15〜30 秒の「高校数学 → 大学数学ミニ復習（`.dg-review-card`）」を挟みながら幾何図解と色リンクで解説。
  - **ずんだもん（右下・聞き手／高校数学理解・大学数学未履修〜うろ覚え）**: 本回初出の 4 概念（ヤコビ行列式 $|\det J|$、周辺化と条件付き期待値、内分点とドット記法 $\dot{\alpha}_t$、2×2 連立線形変換と $\mathrm{SNR}(t)$）で立ち止まって質問する。
  - **春日部つむぎ（右上カットイン・核心質問役）**: Ch3 Phase A 終盤（FM 損失 $\mathcal{L}_{\mathrm{FM}}$ を見て「未知の正解速度 $\mathbf{u}_t(\mathbf{x})$ が計算できないのでは？」と突く）および Ch5 Phase A 終盤（大統一公式を見て「理論上の最適解が一致しても、有限のネットとステップで学ぶ実践では大差が出るのでは？」と突く）の 2 箇所で `mode: "cutin"` 登場。定型煽りバッジや「ちょっと待って。」の機械的連発は使用しない。
- **想定尺・ボリューム**: 全 6 チャプター・111 セリフ（約 14〜16 分目安）。全セリフ字幕全角換算 64 文字以内を厳守し、インライン KaTeX を含む全行にカタカナ `voice_text` を併記する。

---

## 2. 全体タイムライン構成表 ＆ Antigravity モデル分担計画

| Ch | ID / 見出し | フェーズ構成 | `.dg-review-card`（大学数学ミニ復習） | `layout` / つむぎ | `snapshot_cues`（重要場面） | Stage 3 担当（2章×3並列） | 核となるメッセージ |
| :---: | :--- | :---: | :--- | :---: | :--- | :--- | :--- |
| **1** | `ch01_intro`<br>導入：第3の視点「フロー」と大統一の地図 | 単一 | 第1・2回の伏線（$\boldsymbol{\epsilon}_\theta, \mathbf{s}_\theta \to \mathbf{v}_\theta$）回収＋本回4ミニ復習宣言 | `title` / なし | — | **Worker A**<br>(`Hydrogen` / `medium`) | 変分・スコアに続く第3の視点「フロー」と3理論の大統一を宣言。シリーズ時間規約（$t=0$ データ $\to t=1$ ノイズ）＋3視点合流 SVG＋ロードマップ（#3バイオレット点灯）。 |
| **2** | `ch02_nf_to_cnf`<br>正規化フローから連続正規化フロー・Neural ODE へ | **2フェーズ**<br>(A→B) | **Phase A**: 置換積分 $dx = f'(u)\,du$ ⇒ 体積倍率「ヤコビ行列式 $|\det J|$」 | `default` / なし | `c2_strike_dt2`<br>`c2_icov_eq` | **Worker B**<br>(`Hydrogen` / `high`) | **A**: 変数変換公式と離散 NF の2大制約（可逆性限定＋$O(D^3)$ 行列式計算爆発）。<br>**B**: Neural ODE $d\mathbf{x}_t/dt=\mathbf{v}_\theta$ → $\det(I+A\,dt)=1+\mathrm{tr}(A)\,dt+O(dt^2)$ の高次項 `strikeOut` → 瞬間変数変換公式 $-\nabla\cdot\mathbf{v}_\theta$（$O(D)$ へ軽量化）。 |
| **3** | `ch03_flow_matching_cfm`<br>シミュレーション不要の革命：Flow Matching と CFM 定理 | **2フェーズ**<br>(A→B) | **Phase B**: 高校の条件付き確率・重み付き平均 ⇒ 条件付き期待値 | `wide` / **あり** (Phase A終盤) | `c3_fm_loss`<br>`c3_strike_const`<br>`c3_cfm_theorem` | **Worker B**<br>(`Hydrogen` / `high`) | **A**: CNF の ODE 往復逆伝播の壁 → 連続の式＋FM 損失 $\mathcal{L}_{\mathrm{FM}}$ → つむぎ「未知の $\mathbf{u}_t$ は計算できないのでは？」。<br>**B**: 交差点平均の図解＋二乗誤差展開の $\mathbb{E}\|\mathbf{u}_t\|^2$ `strikeOut` → CFM 定理（DSM と同じ条件付けトリック）。 |
| **4** | `ch04_paths_and_rectified`<br>ガウス確率パスと直線軌道：確率的補間・OT-CFM・Rectified Flow | **2フェーズ**<br>(A→B) | **Phase A**: 時間微分ドット記法 $\dot{\alpha}_t = d\alpha_t/dt$ と高校の内分公式 | `default` / なし | `c4_vel_diff`<br>`c4_rf_loss` | **Worker C**<br>(`Hydrogen` / `high`) | **A**: 一般ガウスパス $\mathbf{x}_t=\alpha_t\mathbf{x}_0+\sigma_t\boldsymbol{\epsilon}$ の時間微分 $\dot{\alpha}_t\mathbf{x}_0+\dot{\sigma}_t\boldsymbol{\epsilon}$（確率的補間）と VP 円弧曲線の曲率問題。<br>**B**: 線形補間 $\mathbf{x}_t=(1-t)\mathbf{x}_0+t\boldsymbol{\epsilon}$ の一定速度 $\boldsymbol{\epsilon}-\mathbf{x}_0$（OT-CFM / Rectified Flow）と SD3・FLUX の少ステップ生成。 |
| **5** | `ch05_grand_unification`<br>3つの視点の大統一：変分・スコア・フローを結ぶ1本の変換公式 | **3フェーズ**<br>(A→B→C) | **Phase A**: 高校の連立1次方程式（2×2変換）と信号対雑音比 $\mathrm{SNR}(t)=\alpha_t^2/\sigma_t^2$ | `wide` / **あり** (Phase A終盤) | `c5_subst_v`<br>`c5_unify_eq` | **Worker C**<br>(`Hydrogen` / `high`) | **A**: 4ターゲット（$\boldsymbol{\epsilon}_\theta, \mathbf{s}_\theta, \mathbf{v}_\theta, \hat{\mathbf{x}}_0$）の連立消去＋$\hat{\boldsymbol{\epsilon}}=-\sigma_t\mathbf{s}_t$ → 速度↔スコア大統一公式＝PF-ODE 一致＋つむぎ「実践でも同じなの？」。<br>**B**: 実践3大差（損失重み $w(t)$ と SNR・先験分布・ODE/SDE 切替）。<br>**C**: 3視点共通骨格＋直線交差の平均化曲がり→第4回 OT/CFG 予告。 |
| **6** | `ch06_summary`<br>まとめ：3理論の大統一と Part B の完結 | 単一 | 本回で押さえた4つの大学数学ブリッジを総括 | `default` / なし | — | **Worker A**<br>(`Hydrogen` / `medium`) | KaTeX 3核心（瞬間変数変換公式／CFM 定理＆線形補間／3理論大統一と実践差）＋Part B 完結宣言＋第4回「最適輸送と Guidance」（#f59e0b）へバトンタッチ。 |

### Antigravity 単独オーケストレーション分担（`config/orchestration.yaml` 準拠）
- **Quota 節約規定**: Google AI Pro Quota 保護のため、子ワーカーは **`Hydrogen medium`（Ch1+Ch6）** と **`Hydrogen high`（Ch2+Ch3, Ch4+Ch5）** を基本とし、難解な再設計のみ `Neon medium` を使用（`Neon high` は原則不使用）。
- **Stage 1〜2**: 親 `Neon` が `dictionary.yaml` → `outline.md` → `script.yaml` → `scene-specs.json` → `--stage script` → `episode:audio` を完了。
- **Stage 3**: 3並列ワーカーが担当 `scenes/*.html` のみ編集（`_sample_math_motion/scenes/ch_sample_math.html` および必要に応じ `ep01_variational_perspective/scenes/ch04_elbo_breakdown.html` をスタイル手本として参照・個別ビルド禁止）。
- **Stage 4〜5**: 親 `Neon` が集約 `build` / `lint` / `--stage pre` / `snapshot --auto` / `contact-sheet*.jpg` 直接目視 → `render` → `--stage post --grid` 検証を実行。
