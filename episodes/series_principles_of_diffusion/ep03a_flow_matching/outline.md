# 第3回（前編）構成案：ノイズを絵に変える「流れ」を学べ — 正規化フローの壁から Flow Matching・直線軌道へ

## 1. 動画メタ設計

### タイトル案
1. **徹底解剖！ The Principles of Diffusion Models 第3回（前編）：ノイズを絵に変える「流れ」を学べ — 正規化フローの壁から Flow Matching・直線軌道へ**（推奨・シリーズ看板）
2. **【高校数学から図解】なぜ Flow Matching は画像生成を1行にしたのか？ ヤコビ行列式・ナブラ・Rectified Flow を具体例で完全理解（#3 前編）**（学習者向け）
3. **砂嵐から猫の絵へ一直線！ 正規化フローの挫折と Flow Matching 革命（The Principles of Diffusion Models 第3回・前編）**（直感フック重視）

### 前編・後編の役割分担（案B）
| 区分 | ディレクトリ / 範囲 | 扱う内容と到達ゴール |
| :--- | :--- | :--- |
| **第3回・前編（今回）** | `ep03a_flow_matching/`<br>原典 Part B Ch.5 | **「砂嵐を猫の絵へ滑らかに動かす矢印（速度場）をどう学び、どう画像を生成するか」**を、具体例（正方形の面積倍率・$\nabla$ 3兄弟・猫と犬のぼやけた画像・半透明ブレンド）と高校数学だけで腹落ちさせる。 |
| **第3回・後編（次回）** | `ep03b_grand_unification/`<br>原典 Part B Ch.6 | 第1〜3回の重要記号をゼロから復習した上で、**変分 $\boldsymbol{\epsilon}_\theta$・スコア $\mathbf{s}_\theta$・速度場 $\mathbf{v}_\theta$ の大統一公式**、理論は同じでも実践で大差が出る3つの理由、第4回（最適輸送・Guidance）への接続をじっくり解説する。 |

### 全編統一ビジュアル・記号・音声規約
- **ディレクトリー / テーマ**: `episodes/series_principles_of_diffusion/ep03a_flow_matching/` / `tech-dark` / アクセント `#8b5cf6`（バイオレット）
- **色・記号・左右向きの完全固定**:
  - **左＝アンバー `#f59e0b`**：砂嵐ノイズ $\boldsymbol{\epsilon}$、時刻 $t = 1$
  - **右＝エメラルド `#10b981`**：元画像（猫の写真）$\mathbf{x}_0$、時刻 $t = 0$
  - **中央＝バイオレット `#8b5cf6`**：AI が学ぶ移動の矢印（速度場）$\mathbf{v}_\theta(\mathbf{x}_t, t)$
  - **シアン `#0ea5e9` / 緑**：真のお手本速度 $\mathbf{u}_t(\mathbf{x})$・1枚の絵へのお手本矢印 $\mathbf{u}_t(\mathbf{x}\mid\mathbf{x}_0)$
  - 全章の図解で常に「左：砂嵐 $\boldsymbol{\epsilon}\ (t=1)$ → 右：猫 $\mathbf{x}_0\ (t=0)$」の向きを統一し、画面端にミニ凡例を表示する。
- **キャラクター設計・掛け合いテンポ（自動検査＋Hydrogen medium監査対象）**:
  - **四国めたん（左下・教え役）**：標準丁寧語固定。**連続発話は最大3セリフ（約30秒）以内**に抑え、音声（`voice_text`）は記号丸読みではなく日本語の意味で語る。
  - **ずんだもん（右下・ブレーキ役）**：発話比率 **25〜30%** 目安。「なぜ確率の話になるの？」「$\det$ って高校で習ってない！」「$\nabla$ のドット有り無しは何が違うの？」と視聴者の疑問を代弁し、理解した内容を自分の言葉で言い換える。
  - **春日部つむぎ（右上カットイン）**：Ch3 Phase A 終盤（未知の全体矢印をどう学ぶ？）と Ch5 Phase A 終盤（ランダムペアの軌道交差）の2箇所で中盤割り込み（煽りバッジなし・冒頭1行目使用禁止）。

---

## 2. 全6チャプター構成表

| Ch | ID / 見出し | 画像生成の Why（動機） | 具体例 ＆ 高校数学ブリッジ | 構成・つむぎ | `snapshot_cues` | Stage 3 担当 |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
| **1** | `ch01_intro`<br>導入：砂嵐を絵に流す第3の視点 | **ゴール先出し**：砂嵐を粘土のように動かして猫の絵に変える「矢印」を AI に覚えさせる | 全編の3幕地図（①確率採点の壁→②矢印の直接学習→③直線軌道）、左砂嵐・右猫の色/時刻規約を共有 | `title`<br>単一 / なし | — | **Worker A**<br>(`Hydrogen medium`) |
| **2** | `ch02_nf_and_jacobian`<br>なぜ確率計算でつまずいたか：正規化フローと $\det$・$\nabla$ | **Why**: 昔は「本物の絵ができる確率（点数）」を測って AI を訓練しようとしたため | **1×1正方形→横2×縦3=面積6倍（密度1/6）** で $J$ と $\det$ を解説＋**$\nabla$ 3兄弟**（$\nabla f$・$\nabla\cdot\mathbf{v}$・$\nabla_\theta$）を専用カードで整理 | `default`<br>2フェーズ(A→B)<br>なし | `c2_jac_example`<br>`c2_nabla_trio`<br>`c2_icov_eq` | **Worker B**<br>(`Hydrogen high`) |
| **3** | `ch03_flow_matching_cfm`<br>確率採点を捨てた革命：Flow Matching と CFM 定理 | **Why**: 確率採点（ODE往復）が遅すぎるので採点を諦め、「お手本矢印のマネ」だけに切り替える | **猫と犬のぼやけた画像交差点**で条件付き期待値（重み付き平均）を解説＋定数項 `strikeOut` で $\nabla_\theta$ 一致（CFM 定理） | `wide`<br>2フェーズ(A→B)<br>**あり**(A終盤) | `c3_fm_loss`<br>`c3_strike_const`<br>`c3_cfm_theorem` | **Worker B**<br>(`Hydrogen high`) |
| **4** | `ch04_linear_rectified_flow`<br>半透明ブレンドから一直線へ：OT-CFM・Rectified Flow | **画像に直結**：猫と砂嵐の半透明重ね合わせから「学習3ステップ」と「画像生成3ステップ」を具体化 | ドット記法 $\dot{\alpha}_t$（変化スピード）＋**高校の内分点** $(1-t)\mathbf{x}_0 + t\boldsymbol{\epsilon}$（$t=0.5$ で50%混ぜ）→ 学習損失1行＆SD3/FLUXの生成法 | `default`<br>2フェーズ(A→B)<br>なし | `c4_vel_diff`<br>`c4_rf_loss` | **Worker C**<br>(`Hydrogen high`) |
| **5** | `ch05_crossing_and_bridge`<br>進化の地図と「軌道交差」の謎 — 後編「大統一」へ | ランダムにペアを結ぶと猫道と犬道が交差して少し曲がる（完璧ではない限界）→ 次回・第4回へ | 前編の3世代進化比較＋猫/犬の交差曲がり SVG＋第1・2回と繋がる後編予告 | `wide`<br>2フェーズ(A→B)<br>**あり**(A終盤) | `c5_evo_map`<br>`c5_cross_curve` | **Worker C**<br>(`Hydrogen high`) |
| **6** | `ch06_summary`<br>前編まとめ：記号おさらい図鑑と後編への橋渡し | 本日学んだ概念が画像生成のどの部品だったか＋大学数学記号を総復習 | 3要点＋記号ミニ図鑑（$J, \det, \nabla f, \nabla\cdot\mathbf{v}, \nabla_\theta, \dot{\alpha}_t$）＋後編（3理論大統一）予告 | `default`<br>単一 / なし | — | **Worker A**<br>(`Hydrogen medium`) |
