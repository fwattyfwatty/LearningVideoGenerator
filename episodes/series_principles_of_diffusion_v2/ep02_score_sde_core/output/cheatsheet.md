# 徹底解剖！ The Principles of Diffusion Models 第2回 復習チートシート

> **シリーズ第2回（Part B・スコアベース視点と SDE）**：正規化定数 $Z_\theta$ の壁を対数微分で突破し、デノイジングスコアマッチング（DSM）からフォッカー・プランク方程式、そして同じ周辺分布 $p_t(\mathbf{x})$ を保つ逆 SDE と Probability Flow ODE を 1 本の鎖で導く。
> **このシートの役割**：Ch1〜Ch4 のすべての導出ステップ・`0.8 / 0.6` と `Δτ = 0.01` の具体数値検算・つむぎの 2 つの疑問・共通 `(t, x)` 座標早見表を 1 ページで復習する。

---

## 1. 持ち帰る 2 つの核心

| 核心 | 本編の結論 | 核心の数式 |
| :---: | :--- | :--- |
| **CORE 1** | **対数微分 $\nabla_{\mathbf{x}}\log p_\theta(\mathbf{x})$** で計算不能な正規化定数 $Z_\theta$ を消し、**デノイジングスコアマッチング（DSM）の約分** により未知の周辺スコアをノイズ予測と $\mathbf{s}_\theta(\mathbf{x}_t,t) \approx -\boldsymbol{\epsilon}_\theta(\mathbf{x}_t,t)/\sigma_t$ で直結する。<br>低密度ギャップの壁は **多段階ノイズ（$\sigma=5 \to \dots \to \sigma_L$）** で裾野を広げて橋渡しする。 | $\mathbf{s}_\theta(\mathbf{x}, t) = \nabla_{\mathbf{x}}\log p_t(\mathbf{x}) = -\nabla_{\mathbf{x}} E_\theta(\mathbf{x}) \;\approx\; -\frac{\boldsymbol{\epsilon}_\theta(\mathbf{x}_t,t)}{\sigma_t}$ |
| **CORE 2** | 前向き過程を連続時間 SDE と確率密度の波を追う **フォッカー・プランク方程式（FPE）** へ拡張し、**対数微分の恒等式 $\Delta_{\mathbf{x}} p_t = \nabla_{\mathbf{x}}\cdot(p_t\nabla_{\mathbf{x}}\log p_t)$** で負の拡散 $-\frac{1}{2}$ を再配分すると、<br>**同一の周辺分布 $p_t(\mathbf{x})$** を保つ **逆 SDE（係数 $1$＋ノイズ）** と **PF-ODE（係数 $1/2$・決定論）** が統一的に導かれる。 | $d\mathbf{x} = \bigl[\mathbf{f} - g^2\nabla_{\mathbf{x}}\log p_t\bigr]\,dt + g\,d\bar{\mathbf{w}} \;\Longleftrightarrow\; d\mathbf{x} = \bigl[\mathbf{f} - \tfrac{1}{2}g^2\nabla_{\mathbf{x}}\log p_t\bigr]\,dt$ |

---

## 2. 本編で導出した 4 段階の数式（1 手も省略なし）

### 第1章：対数微分による $Z_\theta$ 消去と「スコア関数」の誕生
1. エネルギーベース表現 $p_\theta(\mathbf{x}) = e^{-E_\theta(\mathbf{x})}/Z_\theta$ では全画素空間の多重積分 $Z_\theta = \int e^{-E_\theta(\mathbf{x})}\,d\mathbf{x}$ が高次元で計算不能になる。
2. 自然対数 $\log p_\theta(\mathbf{x}) = -E_\theta(\mathbf{x}) - \log Z_\theta$ をとって割り算を引き算へ分解し、空間座標 $\mathbf{x}$ で微分すると、$\mathbf{x}$ に無関係な定数 $\log Z_\theta$ の微分がゼロになる：
   $$\mathbf{s}_\theta(\mathbf{x}) = \nabla_{\mathbf{x}}\log p_\theta(\mathbf{x}) = -\nabla_{\mathbf{x}} E_\theta(\mathbf{x}) - \cancel{\nabla_{\mathbf{x}}\log Z_\theta} = -\nabla_{\mathbf{x}} E_\theta(\mathbf{x})$$
3. **1 次元トイモデル検算**：中心が **猫 $(+6)$**、$\sigma = 2$（$\sigma^2 = 4$）の正規分布ではスコアは $s(x) = -(x-6)/4$。
   - $x = +2 \Rightarrow s(+2) = +1$（右＝猫向き）、$x = +6 \Rightarrow s(+6) = 0$（ピーク頂上）、$x = +10 \Rightarrow s(+10) = -1$（左＝猫向き）。

### 第2章（Phase A→B）：DSM の約分と多段階ノイズによる低密度領域の橋渡し
1. 1 枚の元データ $\mathbf{x}_0$ を固定した前向き分布は、第 1 回の閉形式 $\mathbf{x}_t = \sqrt{\bar{\alpha}_t}\,\mathbf{x}_0 + \sigma_t\,\boldsymbol{\epsilon}$（$\sigma_t = \sqrt{1-\bar{\alpha}_t}$）から $q(\mathbf{x}_t\mid\mathbf{x}_0) = \mathcal{N}(\sqrt{\bar{\alpha}_t}\,\mathbf{x}_0,\; \sigma_t^2\mathbf{I})$。対数微分して $\mathbf{x}_t - \sqrt{\bar{\alpha}_t}\mathbf{x}_0 = \sigma_t\boldsymbol{\epsilon}$ を代入すると上下の $\sigma_t$ が約分される：
   $$\nabla_{\mathbf{x}_t}\log q(\mathbf{x}_t\mid\mathbf{x}_0) = -\frac{\mathbf{x}_t - \sqrt{\bar{\alpha}_t}\mathbf{x}_0}{\sigma_t^2} = -\frac{\cancel{\sigma_t}\,\boldsymbol{\epsilon}}{\cancel{\sigma_t}\cdot\sigma_t} = -\frac{\boldsymbol{\epsilon}}{\sigma_t} \quad\Longrightarrow\quad \mathbf{s}_\theta(\mathbf{x}_t,t) \approx -\frac{\boldsymbol{\epsilon}_\theta(\mathbf{x}_t,t)}{\sigma_t}$$
   - **0.8 / 0.6 数値検算**：$\bar{\alpha}_t = 0.64 \Rightarrow \sqrt{\bar{\alpha}_t}=0.8,\ \sigma_t=0.6$。猫 $+6$ と乱数 $\epsilon = -3$ なら $x_t = 0.8\times(+6) + 0.6\times(-3) = 4.8 - 1.8 = +3$。条件付きスコアは $-(3-4.8)/0.36 = +5 = -(-3)/0.6$ と厳密一致。
2. **DSM 定理（2 峰混合ベイズ事後期待値の約分）**：猫 $+6$・犬 $-6$ の等確率混合 $p_t(x) = \frac{1}{2}q(x\mid +6) + \frac{1}{2}q(x\mid -6)$ において、二乗誤差最小解である事後期待値を展開すると分母分子の $q(x\mid x_0)$ が丸ごと約分される（一般分布 $\int p(\mathbf{x}_0)\,d\mathbf{x}_0$ へそのまま拡張）：
   $$\mathbb{E}\!\left[\frac{q'(x\mid x_0)}{q(x\mid x_0)}\,\Big|\,x\right] = \sum_{x_0\in\{\pm 6\}} \frac{\frac{1}{2}\cancel{q(x\mid x_0)}}{p_t(x)}\cdot\frac{q'(x\mid x_0)}{\cancel{q(x\mid x_0)}} = \frac{p_t'(x)}{p_t(x)} = \frac{d}{dx}\log p_t(x)$$
3. **ランジュバン動力学と低密度ギャップ検算**：$\mathbf{x}_{k+1} = \mathbf{x}_k + \eta\,\mathbf{s}_\theta(\mathbf{x}_k, t) + \sqrt{2\eta}\,\mathbf{z}_k$。猫 $+6$ と犬 $-6$ の中間 $x=0$（中心から距離 $6$）における各正規分布ピークに対する密度比：
   - **小ノイズ $\sigma = 0.5$**：ピーク比 $e^{-6^2/(2\times 0.5^2)} = e^{-72} \approx 5\times 10^{-32}$（データ不在でスコア破綻）。
   - **大ノイズ $\sigma = 5$**：ピーク比 $e^{-6^2/(2\times 5^2)} = e^{-0.72} \approx 0.49$（裾野が重なり空間を橋渡し → 多段階ノイズ $\sigma_1 > \dots > \sigma_L$ で順に減らす NCSN へ）。

### 第3章（Phase A→B）：連続時間 SDE（$\sqrt{dt}$ と VP/VE 統合）＆ フォッカー・プランク方程式
1. 連続時間前向き SDE：$d\mathbf{x} = \mathbf{f}(\mathbf{x}, t)\,dt + g(t)\,d\mathbf{w}$（$d\mathbf{w} \sim \mathcal{N}(\mathbf{0},\, dt\,\mathbf{I})$）。
   - **$N=100, \Delta t=0.01$ 検算**：独立ステップ分散は $N\times(\text{振幅})^2$ で足されるため、振幅 $\Delta t = 0.01$ だと $100\times 0.01^2 = 0.01$（$N\to\infty$ で消滅）、振幅 $\sqrt{\Delta t} = 0.1$ なら $100\times 0.1^2 = 1.00$（分散保存）。ゆえに微小時間の標準偏差は必ず $\sqrt{dt}$。
2. **VP-SDE と VE-SDE の統合**：微小近似 $\sqrt{1-u} \approx 1 - u/2$（例 $\sqrt{0.98}\approx 0.99$）と $\beta_t = \beta(t)\Delta t$ により、第 1 回の DDPM は **VP-SDE** $d\mathbf{x} = -\frac{1}{2}\beta(t)\mathbf{x}\,dt + \sqrt{\beta(t)}\,d\mathbf{w}$ に収束し、第 2 章の NCSN は **VE-SDE**（$\mathbf{f}=\mathbf{0},\; g(t)=\sqrt{d[\sigma^2(t)]/dt}$）として同じ SDE の枠組みに統合される。
3. **フォッカー・プランク方程式（FPE）**：粒子集団の確率密度 $p_t(\mathbf{x})$ の時間変化を決定論的に記述（発散 $\nabla\cdot \to \partial/\partial x$、ラプラシアン $\Delta \to \partial^2/\partial x^2$、係数 $1/2$ は 2 次曲線近似 $\frac{1}{2}f''(x)\Delta x^2$ 由来）：
   $$\frac{\partial p_t(\mathbf{x})}{\partial t} = -\nabla_{\mathbf{x}}\cdot\bigl(\mathbf{f}(\mathbf{x},t)\,p_t(\mathbf{x})\bigr) + \frac{1}{2}g(t)^2\Delta_{\mathbf{x}} p_t(\mathbf{x})$$

### 第4章（Phase A→B）：時間反転 FPE → 逆 SDE（係数 $1$）と PF-ODE（係数 $1/2$）
1. **負の拡散の壁と対数微分の恒等式**：時間を逆回し $\tau = 1 - t$（$\partial/\partial\tau = -\partial/\partial t$）にすると、拡散項が $-\frac{1}{2}g(t)^2\Delta_{\mathbf{x}} p_t$（負の拡散）になる。ここで $\nabla_{\mathbf{x}} p_t = p_t\nabla_{\mathbf{x}}\log p_t$、すなわち **$\Delta_{\mathbf{x}} p_t = \nabla_{\mathbf{x}}\cdot(p_t\nabla_{\mathbf{x}}\log p_t)$** を使う。
2. **選択肢 ① 逆 SDE（$-1/2 = -1 + 1/2$ へ分解）**：$-g^2\Delta_{\mathbf{x}} p_t$ を移流（逆ドリフト）へ移し、実在する正の拡散 $+\frac{1}{2}g^2\Delta_{\mathbf{x}} p_t$ を残すことで **Anderson の逆 SDE** を得る（逆時間 $dt < 0$ のため負×負＝正のスコア向きに進む）：
   $$d\mathbf{x} = \bigl[\mathbf{f}(\mathbf{x}, t) - g(t)^2\nabla_{\mathbf{x}}\log p_t(\mathbf{x})\bigr]\,dt + g(t)\,d\bar{\mathbf{w}}$$
3. **選択肢 ② Probability Flow ODE（$-1/2$ を丸ごと移流へ吸収）**：拡散項 $0$ にすると、同一の FPE 右辺・同一の周辺分布 $p_t(\mathbf{x})$ を保つ決定論的常微分方程式 **PF-ODE** を得る：
   $$d\mathbf{x} = \Bigl[\mathbf{f}(\mathbf{x}, t) - \frac{1}{2}g(t)^2\nabla_{\mathbf{x}}\log p_t(\mathbf{x})\Bigr]\,dt$$
4. **$\Delta\tau = 0.01$・1 ステップ分散一致検算**：VE-SDE（$f=0,\ g=1$）、時刻 $\tau$ の分布 $\mathcal{N}(6, 1)$（スコア $\nabla_x\log p(x) = -(x-6)$）、微小刻み $\Delta\tau = 0.01$（目標分散 $1 - 0.01 = 0.99$）で比較すると：

| 手法 | スコア係数 | 更新式（$x_{\text{next}} - 6$） | 1 ステップ後の分散 $\mathrm{Var}$ | 実用上の特徴 |
| :--- | :---: | :--- | :--- | :--- |
| **PF-ODE** | **$\frac{1}{2}$**（ノイズ $0$） | $(1 - 0.005)(x-6) = 0.995(x-6)$ | $0.995^2 = \mathbf{0.990025} \approx 0.99$ | 高速計算・ノイズと画像の 1 対 1 対応に優れる |
| **逆 SDE** | **$1$**（ノイズ $+0.1z$） | $(1 - 0.01)(x-6) + 0.1z = 0.99(x-6) + 0.1z$ | $0.99^2 + 0.1^2 = \mathbf{0.9901} \approx 0.99$ | 注入ノイズの分散 $0.01$ を相殺しつつ誤差緩和・多様生成 |

---

## 3. つむぎの 2 つの核心質問と答え

1. **Ch2 Phase B の質問**：学習データは「猫 $(+6)$」と「犬 $(-6)$」付近にしか存在しないのに、中間ギャップ（$x\approx 0$）でも正しいスコア矢印を学べるのか？
   - **答え**：$\sigma=0.5$ の小ノイズだけではピーク比が $e^{-72}\approx 5\times 10^{-32}$ に落ちてスコアがランダム崩壊する。そこで **$\sigma=5$** の大きいノイズを加えてピーク比を **$e^{-0.72}\approx 0.49$** まで引き上げ、裾野を重ならせて空間全体を橋渡ししたうえで段階的にノイズを下げる（NCSN）。
2. **Ch4 Phase B の質問**：負の拡散 $-\frac{1}{2}$ をわざわざ $-1 + \frac{1}{2}$ に分けず、丸ごと移流へ吸収してノイズ $0$ にしたらどうなるのか？
   - **答え**：係数が **$1/2$** の **決定論的 Probability Flow ODE** になる。FPE の時間変化（右辺全体）が逆 SDE と完全一致するため、確率的揺らぎがなくても **各時刻 $t$ で全く同じ周辺分布 $p_t(\mathbf{x})$** を保ったまま、1 本の滑らかな軌道で高速生成・ノイズと画像の 1 対 1 対応を実現できる。

---

## 4. 記号・共通 `(t, x)` 座標早見表（シリーズ全 4 回共通）

| 記号 | 意味・座標役割 |
| :--- | :--- |
| $t \in [0, 1]$ / $\tau = 1 - t$ | 時間（左端 $t=1$ ＝標準ガウスノイズ `#f59e0b` ／ 右端 $t=0$ ＝元データ猫 $+6$・犬 $-6$ `#10b981`/`#818cf8`）／ 逆時間 $\tau$ |
| $\mathbf{s}_\theta(\mathbf{x}, t) = \nabla_{\mathbf{x}}\log p_t(\mathbf{x})$ | スコア関数（確率密度の対数勾配・`#0ea5e9`）。DSM により $-\boldsymbol{\epsilon}_\theta(\mathbf{x}_t,t)/\sigma_t$ と対応 |
| $\mathbf{f}(\mathbf{x}, t),\; g(t),\; d\mathbf{w}$ | 前向き SDE のドリフト係数、拡散係数、標準ブラウン運動の微小増分 $d\mathbf{w}\sim\mathcal{N}(\mathbf{0}, dt\,\mathbf{I})$ |
| $\Delta_{\mathbf{x}} p_t = \nabla_{\mathbf{x}}\cdot(p_t\nabla_{\mathbf{x}}\log p_t)$ | ラプラシアンを「密度 × スコアの発散」へ書き換える対数微分の恒等式（逆 SDE / PF-ODE 導出の鍵） |
| **次回 第3回（`#8b5cf6`）** | 今回の PF-ODE のような決定論的軌道を、スコア経由せず最初から直線的な速度場として直接学ぶ **フロー視点（Flow Matching）** を解剖する |
