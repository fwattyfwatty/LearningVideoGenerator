# 徹底解剖！ The Principles of Diffusion Models 第1回 復習チートシート

> **シリーズ第1回（Part B・変分的視点 / DDPM）**：なぜノイズ予測 $\boldsymbol{\epsilon}_\theta$ と微小ステップで画像を生成でき、なぜ単純化損失 $L_{\mathrm{simple}}$ のほうが綺麗に描けるのか。
> **このシートの役割**：Ch1〜Ch4 のすべての導出ステップ・`0.8 / 0.6` 具体数値検算・つむぎの疑問・記号定義を 1 ページで復習する。

---

## 1. 持ち帰る 2 つの核心

| 核心 | 本編の結論 | 核心の数式 |
| :---: | :--- | :--- |
| **CORE 1** | 前向き過程の **2歩代入・分散打ち消し** で任意時刻の閉形式が得られ、ベイズ事後平均 $\tilde{\boldsymbol{\mu}}_t$ へ逆解き $\mathbf{x}_0$ を代入すると **未知数が $\boldsymbol{\epsilon}$ のみ** になる。<br>生成時は **微小ステップ＋微小ノイズ $+\sigma_t\mathbf{z}$** で対称性を破り、平均 $0$ を避けて猫（$+6$）と犬（$-6$）へ分岐する。 | $\tilde{\boldsymbol{\mu}}_t = \frac{1}{\sqrt{\alpha_t}}\!\left(\mathbf{x}_t - \frac{\beta_t}{\sqrt{1-\bar{\alpha}_t}}\,\boldsymbol{\epsilon}\right),\quad \mathbf{x}_{t-1} = \tilde{\boldsymbol{\mu}}_t + \sigma_t\mathbf{z}$ |
| **CORE 2** | 変分下界（ELBO）の KL 項から重み $w_t$ を導くと **分母 $(1-\bar{\alpha}_t)$ と $\sigma_t^2$** が $t \to 0$ で極小化して細部の微調整ばかり偏重するため、<br>重みを外して **全時刻を均等重み $1$** にした $L_{\mathrm{simple}}$ のほうが大局の輪郭から細部まで安定して学べる。 | $L_{\mathrm{simple}} = \mathbb{E}_{t,\mathbf{x}_0,\boldsymbol{\epsilon}}\!\left[\|\boldsymbol{\epsilon} - \boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)\|^2\right]$ |

---

## 2. 本編で導出した 4 段階の数式（1 手も省略なし）

### 第1章：なぜ 1 回直接予測では平均ボケするのか（1次元トイモデル実証）
- $t=1$ の標準ガウスノイズ $\mathcal{N}(\mathbf{0}, \mathbf{I})$ から、確率 $1/2$ ずつで **猫 $(+6)$** と **犬 $(-6)$** の画素値を描く問題を考える。
- 1 回で予測値 $\hat{x}$ を当てる二乗誤差の平均は、展開すると次のように平方完成される：
  $$\frac{1}{2}(\hat{x} - 6)^2 + \frac{1}{2}(\hat{x} + 6)^2 = \hat{x}^2 + 36 \;\Longrightarrow\; \text{最小値 }\hat{x} = 0\text{（猫と犬の平均に潰れる）}$$

### 第2章（Phase A→B）：前向き過程の閉形式導出と `0.8 / 0.6` 具体検算
1. 1歩目 $\mathbf{x}_1 = \sqrt{\alpha_1}\mathbf{x}_0 + \sqrt{1-\alpha_1}\boldsymbol{\epsilon}_1$（係数の 2 乗和 $(\sqrt{\alpha_1})^2 + (\sqrt{1-\alpha_1})^2 = 1$ で分散を保存）。
2. 2歩目 $\mathbf{x}_2 = \sqrt{\alpha_2}\mathbf{x}_1 + \sqrt{1-\alpha_2}\boldsymbol{\epsilon}_2$ へ $\mathbf{x}_1$ を代入すると、独立ガウス分散の和 $V(aX+bY)=a^2V(X)+b^2V(Y)$ が開く：
   $$\alpha_2(1-\alpha_1)+(1-\alpha_2) = \cancel{+\alpha_2} - \alpha_2\alpha_1 + 1 \cancel{-\alpha_2} = 1 - \alpha_2\alpha_1$$
3. 累積積 $\bar{\alpha}_t = \alpha_1\alpha_2\cdots\alpha_t$ で帰納的にまとめると、1000回反復不要の **閉形式** を得る：
   $$\mathbf{x}_t = \sqrt{\bar{\alpha}_t}\,\mathbf{x}_0 + \sqrt{1-\bar{\alpha}_t}\,\boldsymbol{\epsilon}$$
   - **数値検算（3-4-5 比率）**：$\bar{\alpha}_t = 0.64 \Rightarrow \sqrt{\bar{\alpha}_t}=0.8,\ \sqrt{1-\bar{\alpha}_t}=0.6$（$0.8^2+0.6^2 = 0.64+0.36 = 1$）。猫 $+6$ にノイズ値 $-3$ を混ぜると $0.8\times 6 + 0.6\times(-3) = 4.8 - 1.8 = +3$。

### 第3章（Phase A→B）：ベイズ事後平均の逆解き代入と約分 → ノイズ $\boldsymbol{\epsilon}$ の予測
1. 元データ $\mathbf{x}_0$ 条件付けの真の逆事後平均（ベイズの定理＋平方完成）は $\mathbf{x}_0$ と $\mathbf{x}_t$ の重み付き平均：
   $$\tilde{\boldsymbol{\mu}}_t(\mathbf{x}_t,\mathbf{x}_0) = \frac{\sqrt{\bar{\alpha}_{t-1}}\beta_t}{1-\bar{\alpha}_t}\mathbf{x}_0 + \frac{\sqrt{\alpha_t}(1-\bar{\alpha}_{t-1})}{1-\bar{\alpha}_t}\mathbf{x}_t$$
2. 生成時は $\mathbf{x}_0$ が未知のため、閉形式を逆解きした $\mathbf{x}_0 = (\mathbf{x}_t - \sqrt{1-\bar{\alpha}_t}\,\boldsymbol{\epsilon})/\sqrt{\bar{\alpha}_t}$ を代入すると、$\mathbf{x}_t$ の係数の分子で $\beta_t = 1-\alpha_t$ と $\alpha_t\bar{\alpha}_{t-1}=\bar{\alpha}_t$ が開く：
   $$\frac{1}{\sqrt{\alpha_t}}\cdot\frac{(1\cancel{-\alpha_t})\cancel{+\alpha_t}-\bar{\alpha}_t}{1-\bar{\alpha}_t} = \frac{1}{\sqrt{\alpha_t}}\cdot\frac{1-\bar{\alpha}_t}{1-\bar{\alpha}_t} = \frac{1}{\sqrt{\alpha_t}}$$
3. 分母の $(1-\bar{\alpha}_t)$ と丸ごと約分された結果、$\tilde{\boldsymbol{\mu}}_t = \frac{1}{\sqrt{\alpha_t}}\!\left(\mathbf{x}_t - \frac{\beta_t}{\sqrt{1-\bar{\alpha}_t}}\,\boldsymbol{\epsilon}\right)$ となり、未知数は **混ぜたノイズ $\boldsymbol{\epsilon}$ だけ** になる。

### 第4章（Phase A→B）：ELBO の KL 簡単化 → 重み $w_t$ の $t \to 0$ 発散と $L_{\mathrm{simple}}$ 均等化
1. 対数尤度 $\log p_\theta(\mathbf{x}_0)$ を直接最大化できないため、その下限である **変分下界（ELBO）** を引き上げる＝時刻ごとの KL 距離和を $0$ に近づける。
2. 予測分散を $\sigma_t^2\mathbf{I}$ で揃えた正規分布どうしの KL は、平均差ベクトルの大きさの 2 乗（二乗ノルム）になる：
   $$L_{t-1} = \frac{1}{2\sigma_t^2}\|\tilde{\boldsymbol{\mu}}_t - \boldsymbol{\mu}_\theta\|^2$$
3. 第3章の式を両方に代入すると $\mathbf{x}_t - \mathbf{x}_t = \mathbf{0}$ が打ち消し合い、スカラー倍 $\|k\mathbf{a}\|^2 = k^2\|\mathbf{a}\|^2$ により重み $w_t$ が外へ出る：
   $$L_{t-1} = \underbrace{\frac{\beta_t^2}{2\,\sigma_t^2\,\alpha_t\,(1-\bar{\alpha}_t)}}_{w_t}\,\big\|\boldsymbol{\epsilon} - \boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)\big\|^2$$
4. 右端（$t \to 0$）では分母 $(1-\bar{\alpha}_t)$ と $\sigma_t^2$ が極小化して $w_t$ が急騰し、中盤（$t \approx 0.5$）の構造学習が手薄になる。Ho et al. (2020) は $w_t = 1$ に均等化した $L_{\mathrm{simple}}$ で大局の輪郭と細部を両立した。

---

## 3. つむぎの核心質問と答え（Ch3 Phase B）

- **質問**：閉形式を逆解きした式 $\hat{\mathbf{x}}_0 = (\mathbf{x}_t - \sqrt{1-\bar{\alpha}_t}\,\boldsymbol{\epsilon}_\theta)/\sqrt{\bar{\alpha}_t}$ に、AI が当てたノイズを入れれば 1 発で $t=0$ へ戻せるのでは？
- **答え**：ノイズ側（$t=1$）の初期地点からは、どの候補データにも等距離で猫と犬を区別できないため、条件付き期待値 $\hat{\mathbf{x}}_0$ を計算しても **平均値 $0$ に潰れてしまう**。だからこそ第3章で導いた逆平均 $\tilde{\boldsymbol{\mu}}_t$ で少し進みつつ、微小ノイズ $+\sigma_t\mathbf{z}$ で対称性を破って猫（$+6$）または犬（$-6$）のレーンへ分岐させる。

---

## 4. 記号・共通 `(t, x)` 座標早見表（シリーズ全 4 回共通）

| 記号 | 意味・座標役割 |
| :--- | :--- |
| $t \in [0, 1]$ | 時間（左端 $t=1$ ＝標準ガウスノイズ `#f59e0b` ／ 右端 $t=0$ ＝元データ `#10b981`） |
| $\mathbf{x}_0,\ \mathbf{x}_t,\ \boldsymbol{\epsilon}$ | 元データ（猫 $+6$ ／ 犬 $-6$）、途中状態（検算例 $+3$）、標準ガウスノイズ $\mathcal{N}(\mathbf{0}, \mathbf{I})$（例 $-3$） |
| $\alpha_t,\ \beta_t,\ \bar{\alpha}_t$ | 1歩あたりの信号残存率・ノイズ割合（$\beta_t = 1-\alpha_t$）・累積積（$\bar{\alpha}_t = \alpha_1\cdots\alpha_t$） |
| $\tilde{\boldsymbol{\mu}}_t,\ \boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)$ | 条件付き逆事後分布の厳密平均ベクトル、AI が予測するノイズベクトル |
| **次回 第2回（`#0ea5e9`）** | 同じ 1D 具体例上で「確率密度が高まる勾配 $\nabla_{\mathbf{x}}\log p_t(\mathbf{x})$（スコア）」と逆 SDE / PF-ODE を解剖する |
