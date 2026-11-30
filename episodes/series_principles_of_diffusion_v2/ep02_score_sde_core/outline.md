# 第2回 構成案：徹底解剖！ The Principles of Diffusion Models — スコアベース視点と SDE

## 1. メタ設計
- **タイトル**: **徹底解剖！ The Principles of Diffusion Models 第2回：スコアベース視点とSDE — 確率密度の勾配と2つの逆軌道**
- **シリーズ / バッジ**: `徹底解剖！ The Principles of Diffusion Models` / `Principles of Diffusion #2`
- **ディレクトリ**: `episodes/series_principles_of_diffusion_v2/ep02_score_sde_core/`
- **テーマ / アクセント**: `tech-dark` / `#0ea5e9`（シアン）
- **原典対応**: *The Principles of Diffusion Models*（Lai et al., arXiv:2510.21890 v3）— Part B 第2の柱「スコアベース視点（Score SDE）」
- **共通座標・配色（第1回と統一）**:
  - 横軸 $t \in [0, 1]$：左端 $t=1$ ＝標準ガウスノイズ $\boldsymbol{\epsilon}$（Amber `#f59e0b`）→ 右端 $t=0$ ＝元データ $\mathbf{x}_0$（猫 $+6$ Emerald `#10b981` / 犬 $-6$ Indigo `#818cf8`）。
  - 前向き過程（$t=0 \to 1$）は右→左、逆向き生成（$t=1 \to 0$）は左→右。スコアベクトル場・主役数式・PF-ODE 軌道はシアン `#0ea5e9`。
- **キャラクター知識前提**:
  - **ずんだもん（高校数学は理解・大学数学は未履修〜うろ覚え）**: 二次関数の最小値、指数・自然対数の性質（$\log(A/B)=\log A-\log B$、$(\log f)'=f'/f$）、定数微分 $0$、2階微分の凹凸（$p''<0$ で上に凸・$p''>0$ で下に凸）、ベイズの定理、ベクトル、独立確率変数の分散の和 $V(aX+bY)=a^2V(X)+b^2V(Y)$、文字式の展開・約分は理解している。一方、正規化定数 $Z_\theta$ の多重積分、勾配ベクトル $\nabla_{\mathbf{x}}$、ランジュバン動力学、ブラウン運動 $d\mathbf{w}$ と $\sqrt{dt}$、発散 $\nabla\cdot$・ラプラシアン $\Delta$・フォッカー・プランク方程式は初出で高校数学から橋渡ししつつ丁寧に補足する。先読み解答・根拠なき納得はさせない。
  - **めたん**: 標準丁寧語（`style: normal` 固定・連続発話 3 セリフ以内）。前章の疑問への必然として次章の導出へ繋ぎ、過剰な比喩やメタ発言を排除する。
  - **つむぎ**: **Ch2 Phase B 中盤**（`c2_tsumugi_q1`, `c2_tsumugi_q2`）と **Ch4 Phase B 中盤**（`c4_tsumugi_q1`, `c4_tsumugi_q2`）の計 2 箇所に `mode: cutin` で割り込み、直前の説明の盲点・前提を突く質問を投げる（定型煽りバッジ・冒頭 1 行目配置は禁止）。

---

## 2. 疑問と数式導出の自然な連鎖（Why の繋がり）

1. **Ch1（導入：正規化定数の壁と「スコア関数」の誕生）**:
   - 第1回「変分的視点（DDPM）」の振り返りから、原典第2の柱「スコアベース視点」へ進む。「確率密度 $p_{\mathrm{data}}(\mathbf{x})$ そのものを数式で表し、確率が高い方向へ動かせないか？」という問いを立てる。
   - 正の関数 $e^{-E_\theta(\mathbf{x})}$ を全空間の積分 $Z_\theta = \int e^{-E_\theta(\mathbf{x})}\,d\mathbf{x}$ で割って総和 1 の確率分布 $p_\theta(\mathbf{x}) = e^{-E_\theta(\mathbf{x})}/Z_\theta$ を作ろうとすると、高次元画像の多重積分 $Z_\theta$ が計算不能になる。
   - 高校の自然対数で積・商を差 $\log p_\theta(\mathbf{x}) = -E_\theta(\mathbf{x}) - \log Z_\theta$ に分け、位置 $\mathbf{x}$ で偏微分を並べた勾配 $\nabla_{\mathbf{x}}$ を作用させると、$\mathbf{x}$ に無関係な定数 $\log Z_\theta$ の微分が $0$ で消え、$Z_\theta$ 不要の **スコア関数** $\mathbf{s}(\mathbf{x}) = \nabla_{\mathbf{x}}\log p(\mathbf{x})$ が得られる。
   - **具体数値検算（1D 猫 $+6$ 正規分布 $\mathcal{N}(6, \sigma^2)$）**: $\frac{d}{dx}\log p(x) = -(x-6)/\sigma^2$ に $\sigma=2$（$\sigma^2=4$）を代入し、$x=+2 \Rightarrow +1$、$x=+6 \Rightarrow 0$、$x=+10 \Rightarrow -1$ と常にピーク $+6$ へ向くことを確認する。
   - 「でも真の分布 $p_{\mathrm{data}}(\mathbf{x})$ の数式を知らないのに、どうやってスコアを学習するのか？」という疑問で Ch2 へ繋ぐ。

2. **Ch2（スコアの学習と多段階ノイズ：条件付きスコアと低密度領域の壁）**:
   - **Phase A（DSM 導出・$0.8/0.6$ 検算・ベイズ約分証明）**: 第1回の閉形式 $\mathbf{x}_t = \sqrt{\bar{\alpha}_t}\,\mathbf{x}_0 + \sigma_t\,\boldsymbol{\epsilon}$（$\sigma_t=\sqrt{1-\bar{\alpha}_t}$）を使えば、元画像 $\mathbf{x}_0$ を与えた条件付き分布 $q(\mathbf{x}_t\mid\mathbf{x}_0)=\mathcal{N}(\sqrt{\bar{\alpha}_t}\mathbf{x}_0,\sigma_t^2\mathbf{I})$ の対数微分が求まる。$\mathbf{x}_t - \sqrt{\bar{\alpha}_t}\mathbf{x}_0 = \sigma_t\boldsymbol{\epsilon}$ を代入して分母分子の $\sigma_t$ を **約分** すると $-\boldsymbol{\epsilon}/\sigma_t$ になり、第1回のノイズ予測 $\boldsymbol{\epsilon}_\theta$ と $\mathbf{s}_\theta \approx -\boldsymbol{\epsilon}_\theta/\sigma_t$ で直接繋がる。
   - 第1回と同じ $\sqrt{\bar{\alpha}_t}=0.8,\ \sigma_t=0.6,\ x_0=+6,\ \epsilon=-3,\ x_t=+3$ で検算し、$-(3-4.8)/0.36=+5$ と $-(-3)/0.6=+5$ の一致を確認する。
   - 「1枚ごとの条件付きスコアを二乗誤差で学習して本当に全体の周辺スコアに一致するのか？」に対し、猫 $+6$・犬 $-6$ の 2 項和でベイズの定理 $q(\pm 6\mid x) = \frac{1}{2}q(x\mid\pm 6)/p_t(x)$ と $(\log q)'=q'/q$ の分子分母 $q(x\mid\pm 6)$ を丸ごと **約分** して $\frac{d}{dx}\log p_t(x)$ へ一致することを省略なく証明する（Denoising Score Matching: DSM）。
   - **Phase B（ランジュバン動力学・つむぎ切込①・低密度領域実証・多段階ノイズ）**: 学んだスコアで生成するランジュバン動力学 $\mathbf{x}_{k+1} = \mathbf{x}_k + \eta\,\mathbf{s}_\theta(\mathbf{x}_k) + \sqrt{2\eta}\,\mathbf{z}_k$ を確認した中盤、**つむぎが割り込み**「学習データは猫 $+6$ と犬 $-6$ 付近にしか無いのに、間の領域でもスコアは正しく学べるのか？」と問う。
   - $\sigma=0.5$ のとき各正規分布（単峰）のピークに対する中間 $x=0$ の密度比が $e^{-72} \approx 5\times 10^{-32}$ で学習点がほぼ落ちない一方、$\sigma=5$ なら $e^{-0.72} \approx 0.49$ と両者の裾野が重なる数値実証を示し、大ノイズから小ノイズへ段階的に減らす **多段階ノイズ（NCSN）** の必然性を導く。最後に「段階数やノイズ量をどう厳密に統一するか」で Ch3 へ繋ぐ。

3. **Ch3（連続時間 SDE とフォッカー・プランク方程式：粒子から密度の時間変化へ）**:
   - **Phase A（連続 SDE・$\sqrt{dt}$ 検算・VP/VE 統合）**: 離散ステップを連続時間 $t\in[0,1]$ へ極限化した確率微分方程式 $d\mathbf{x}=\mathbf{f}(\mathbf{x},t)\,dt + g(t)\,d\mathbf{w}$ を導入する。
   - なぜブラウン運動の振幅が $dt$ ではなく $\sqrt{dt}$ なのかを、時間 $1$ の $N=100$ 分割（$\Delta t=0.01$）と独立分散和で検証（$100\times 0.01^2=0.01$ に対し $100\times 0.1^2=1$）。
   - 第1回の 1 歩式 $\mathbf{x}_t=\sqrt{1-\beta_t}\mathbf{x}_{t-1}+\sqrt{\beta_t}\boldsymbol{\epsilon}$ に $\beta_t=\beta(t)\Delta t$ と微小近似 $\sqrt{1-u}\approx 1-\frac{1}{2}u$（検算 $\sqrt{0.98}\approx 0.99$）を適用して **VP-SDE** を導き、多段階ノイズの **VE-SDE**（$\mathbf{f}=\mathbf{0}$）と 1 本の枠組みに統合する。
   - **Phase B（フォッカー・プランク方程式の導入と 2 項の意味）**: ランダム項 $d\mathbf{w}$ を含む 1 粒子の式はそのまま時間逆回しにできないため、粒子全体が作る確率密度 $p_t(\mathbf{x})$ の時間変化を追う **フォッカー・プランク方程式（FPE）** $\frac{\partial p_t}{\partial t} = -\nabla_{\mathbf{x}}\cdot(\mathbf{f}\,p_t) + \frac{1}{2}g(t)^2\Delta_{\mathbf{x}} p_t$ へ移る。
   - 発散 $\nabla\cdot$（1D で $\partial/\partial x$）とラプラシアン $\Delta$（1D で 2 階微分 $\partial^2/\partial x^2$）を高校数学の凹凸に結び付け、移流項と拡散項（ピーク $p''<0$ で下がり谷 $p''>0$ で埋まる、分散が $dt$ に比例する 2次曲線近似の係数 $1/2$）を幾何図解する。

4. **Ch4（2つの逆軌道の導出：逆 SDE と係数 $1/2$ の Probability Flow ODE）**:
   - **Phase A（時間反転・対数微分恒等式・逆 SDE の代数導出）**: 逆時間 $\tau = 1 - t$（$\frac{\partial}{\partial\tau} = -\frac{\partial}{\partial t}$）を FPE に代入すると拡散項がマイナス（$-\frac{1}{2}g^2\Delta p_t$）になる壁に直面する。
   - Ch1 のスコア定義を書き換えた **対数微分の恒等式** $\nabla_{\mathbf{x}} p_t = p_t\nabla_{\mathbf{x}}\log p_t$（ゆえに $\Delta_{\mathbf{x}} p_t = \nabla_{\mathbf{x}}\cdot(p_t\nabla_{\mathbf{x}}\log p_t)$）を用意する。
   - $-\frac{1}{2} = -1 + \frac{1}{2}$ と分解し、$-g^2\Delta p_t$ だけドリフトへ吸収して $+\frac{1}{2}g^2\Delta p_t$ を本物の拡散として残すことで、時刻 $t$ 表現の **逆 SDE** $d\mathbf{x} = [\mathbf{f}(\mathbf{x}, t) - g(t)^2\nabla_{\mathbf{x}}\log p_t(\mathbf{x})]\,dt + g(t)\,d\bar{\mathbf{w}}$ を導出（$dt<0$ による符号の向きも確認）。
   - **Phase B（つむぎ切込②・PF-ODE 導出・$\Delta\tau=0.01$ 分散検算・2軌道対比）**: `(t, x)` 図上で逆 SDE のギザギザ軌道を確認した中盤、**つむぎが割り込み**「なぜわざわざ $-1/2$ を $-1+1/2$ に分けてノイズを残すのか？丸ごとドリフトへ吸収したらどうなるのか？」と問う。
   - $-\frac{1}{2}g^2\Delta p_t$ を丸ごと吸収すると拡散項 $0$ の決定論的方程式 **Probability Flow ODE（PF-ODE）** $d\mathbf{x} = [\mathbf{f}(\mathbf{x}, t) - \frac{1}{2}g(t)^2\nabla_{\mathbf{x}}\log p_t(\mathbf{x})]\,dt$ が得られ、同じ FPE を満たすため全時刻で逆 SDE と同一の周辺分布 $p_t$ を辿る。
   - $f=0, g=1$, $\mathcal{N}(6,1)$, $\Delta\tau=0.01$（目標分散 $0.99$）で数値検算：PF-ODE（係数 $1/2$）は $0.995^2 = 0.990025 \approx 0.99$、逆 SDE（係数 $1$ ＋ノイズ $0.1z$）は $0.99^2 + 0.1^2 = 0.9901 \approx 0.99$（どちらも目標分散にほぼ一致）となり、逆 SDE は足すノイズの分散膨張 $+0.01$ を相殺するためスコア引き戻しが 2 倍必要だと実証する。
   - 最後に「ノイズで誤差補正しやすい高品質・多様な逆 SDE」と「滑らかで高速・ノイズと画像が 1対1 に対応する PF-ODE」を比較し、Core 2 カードで締める。

5. **Ch5（まとめと第3回「フロー視点」への橋渡し）**:
   - Ch1〜Ch4 の導出チェーン（$Z_\theta$ 消去 → DSM $-\boldsymbol{\epsilon}/\sigma_t$・多段階ノイズ → 連続 SDE・FPE → 逆 SDE($1$) & PF-ODE($1/2$)）と Core 1・Core 2 パネルを整理。
   - 復習チートシート（`output/cheatsheet.md`/`.html`）を案内し、第3回「フロー視点と Flow Matching（バイオレット `#8b5cf6`）— PF-ODE の決定論的軌道をスコア経由ではなく最初から直線速度場で学ぶ発想」へ接続する。

---

## 3. 全 5 チャプター構成表

| Ch | ID / 見出し | `layout` / フェーズ | 主な数式・可視化 | ゲスト・特記事項 |
| :---: | :--- | :---: | :--- | :---: |
| **1** | `ch01_intro`<br>1. 導入：正規化定数の壁と「スコア関数」の誕生 | `default`<br>単一 | 3視点バッジ（#2 シアン強調）+ $p_\theta = e^{-E_\theta}/Z_\theta \xrightarrow{\nabla\log} -\nabla E_\theta$（`strikeOut` $\nabla\log Z_\theta = 0$）+ 1D 猫 $+6$（$\sigma=2$）矢印図＆数値検算（$+1, 0, -1$） | なし |
| **2** | `ch02_dsm_and_multiscale`<br>2. スコアの学習と多段階ノイズ：条件付きスコアと低密度領域の壁 | `default`<br>**2フェーズ** (A→B) | **A（全幅）**: 条件付きスコア $-\boldsymbol{\epsilon}/\sigma_t$（$\sigma_t$ 約分 `strikeOut`）+ `0.8/0.6` 検算（$+5$）+ ベイズ 2 項和 DSM 証明（$q(x\mid\pm 6)$ 約分）<br>**B**: ランジュバン動力学式＋つむぎ質問に対する $\sigma=0.5$（$e^{-72}$）vs $\sigma=5$（$e^{-0.72}\approx 0.49$）裾野比較＋多段階ノイズ `(t,x)` 図 | **つむぎ切込①**<br>Phase B 中盤 2 セリフ<br>(`c2_tsumugi_q1..2`) |
| **3** | `ch03_forward_sde_and_fpe`<br>3. 連続時間SDEとフォッカー・プランク方程式：粒子から密度の時間変化へ | `default`<br>**2フェーズ** (A→B) | **A**: 連続 SDE $d\mathbf{x}=\mathbf{f}dt+g d\mathbf{w}$、$\sqrt{\Delta t}$ 分散保存検算（$N=100$）、VP-SDE 近似（$\sqrt{0.98}\approx 0.99$）＆ VE-SDE 統合<br>**B**: 粒子軌道群 $\to$ 確率密度 $p_t(x)$ 曲面、FPE 2 項（移流 $-\nabla\cdot$ vs 拡散 $+\frac{1}{2}g^2\Delta$）と 2 階微分凹凸図 | なし |
| **4** | `ch04_reverse_sde_and_pfode`<br>4. 2つの逆軌道の導出：逆SDEと係数1/2のProbability Flow ODE | `wide`<br>**2フェーズ** (A→B) | **A（全幅）**: 時間反転 $\tau=1-t$、負の拡散の壁 $-\frac{1}{2}g^2\Delta p_t$、対数微分恒等式、$-1/2=-1+1/2$ 分解と逆 SDE 導出<br>**B**: `(t,x)` 逆 SDE 軌道、つむぎ質問 $\to$ PF-ODE（係数 $1/2$）導出、$\Delta\tau=0.01$ 分散検算（$0.995^2$ vs $0.99^2+0.1^2$）、2 軌道対比＆Core 2 | **つむぎ切込②**<br>Phase B 中盤 2 セリフ<br>(`c4_tsumugi_q1..2`) |
| **5** | `ch05_summary`<br>5. まとめ：スコアベース視点の全体像と次回「フロー視点」へ | `default`<br>単一 | Ch1〜Ch4 の 4 段階導出チェーン + Core 1（スコア & DSM・多段階ノイズ）＆ Core 2（FPE & 逆 SDE / PF-ODE）並列カード + チートシート＆第3回（フロー視点 `#8b5cf6`）予告 | なし |
