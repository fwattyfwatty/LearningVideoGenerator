# LearnVideo システム構成・シーケンス設計

本ドキュメントは、VOICEVOX 3 キャラクターの掛け合い音声と **HyperFrames** (`v0.9.71`) + GSAP の図解アニメーションを統合し、`1920×1080 / 30fps` の解説動画（MP4）を生成する **LearnVideo** ワークスペースのシステム構成および処理シーケンスをまとめた設計資料です。

---

## 概要・設計思想

- **台本駆動（Single Source of Truth）**: エピソード単位の掛け合い台本 `episodes/<ep>/script.yaml` を起点に、VOICEVOX 音声・口パク区間・タイムライン（`timeline.json`）・クレジット（`output/credits.txt`）を自動導出します。
- **関心の分離（静的シェル × 章別図解）**: 共通のヘッダー・立ち絵・字幕ドック・KaTeX 数式ランタイム・視線誘導ヘルパーは [templates/](../templates/) に集約し、各章は `episodes/<ep>/scenes/<chapterId>.html` に最小構造（`<style>` + `<div>` + `<script>`）で記述します。
- **多段階ゲートによる品質保証**: 台本静的検証（`--stage script`）、独立 9 観点監査（[script-audit-rubric.md](script-audit-rubric.md)）、レビュー HTML による人間確認、ビルド＆ブラウザスモーク（`--stage pre`）、自動スナップショット目視、`ffprobe` / 音量 / 立ち絵チラつき検査（`--stage post`）を標準パイプラインとして組み込んでいます。

---

## 1. システム全体アーキテクチャ構成図

入力設定・マルチエージェント制作・CLI ツール・ランタイムテンプレート・外部エンジンの依存関係を示します。

```mermaid
flowchart TB
    subgraph INPUT["入力・設定・アセット層"]
        EP_IN["episodes/ep/ : outline.md, script.yaml, scene-specs.json, dictionary.yaml, scenes/*.html"]
        CFG["config/ : characters.yaml, dictionary.yaml, orchestration.yaml, themes 4種 CSS"]
        ASSETS["assets/ : characters ZIP & PNG, bgm/, se/"]
    end

    subgraph AGENTS["AI マルチエージェント層 (config/orchestration.yaml)"]
        ORCH["親オーケストレーター : Antigravity Neon / Claude Code Opus"]
        AUDIT["Stage 1.5 独立監査 : Neon medium / Opus (コンテキスト分離)"]
        WORKERS["Stage 3 並列シーンワーカー : Hydrogen / Neon medium / Opus / Sonnet / Sol / Terra"]
    end

    subgraph TOOLS["CLI パイプライン層 (tools/)"]
        T_PORT["export-portraits.py : PSD から表情×口パク PNG 書出"]
        T_VV["check-voicevox.mjs + build-audio.mjs (lib/text-reading, lib/voicevox-launcher)"]
        T_REV["generate-review-html.mjs : script-review.html 生成"]
        T_BLD["build-episode.mjs : 章 HTML 統合・dist/ 生成"]
        T_HF["run-hyperframes.mjs (lib/snapshot-plan, lib/win-keep-awake)"]
        T_VER["verify-episode.mjs (lib/browser-smoke) : script / timeline / pre / post 検証"]
    end

    subgraph RUNTIME["テンプレート & ビルド済みランタイム (templates/ → dist/)"]
        TPL["templates/ : chapter-shell.html, diagram-kit.css, katex-theme.css, svg-icons.svg"]
        JS_RT["ランタイム JS : stage-runtime.js (dgMotion), diagram-math.js (dgMath), diagram-widgets.js (dgWidgets)"]
        LIBS["依存ライブラリ : GSAP 3.x, KaTeX 0.19.x"]
        DIST["episodes/ep/dist/ : index.html, compositions/*.html, vendor/diagram-*.js, assets/"]
    end

    subgraph ENGINE["外部エンジン & 出力成果物"]
        VV_ENG["VOICEVOX Engine (127.0.0.1:50021)"]
        HF_ENG["HyperFrames CLI v0.9.71 + Headless Chrome"]
        FF_ENG["FFmpeg / FFprobe"]
        OUT["成果物 : audio/, timeline.json, output/ep.mp4, script-review.html, credits.txt, cheatsheet"]
    end

    ORCH --> EP_IN
    EP_IN --> AUDIT
    AUDIT -. "REVISE / PASS" .-> ORCH
    ORCH --> WORKERS
    WORKERS --> EP_IN

    ASSETS --> T_PORT
    T_PORT --> ASSETS
    EP_IN --> T_VV
    CFG --> T_VV
    T_VV <--> VV_ENG
    T_VV --> OUT

    EP_IN --> T_REV
    OUT -. "timeline.json (任意読込)" .-> T_REV
    T_REV --> OUT

    EP_IN --> T_BLD
    CFG --> T_BLD
    ASSETS --> T_BLD
    TPL --> T_BLD
    JS_RT --> T_BLD
    LIBS --> T_BLD
    OUT --> T_BLD
    T_BLD --> DIST

    EP_IN --> T_VER
    CFG --> T_VER
    DIST --> T_VER
    T_VER <--> HF_ENG
    T_VER <--> FF_ENG

    DIST --> T_HF
    T_HF <--> HF_ENG
    HF_ENG <--> FF_ENG
    HF_ENG --> OUT
    T_VER --> OUT
```

---

## 2. エンドツーエンド制作ワークフロー ＆ 2段階ゲート

新規エピソード制作時（Stage 1 〜 Stage 5）における、ユーザー・親オーケストレーター・サブエージェント・CLI ツール間の全体シーケンスです。

```mermaid
sequenceDiagram
    autonumber
    actor User as ユーザー
    participant Orch as 親オーケストレーター
    participant Audit as 独立監査エージェント
    participant Workers as 並列ワーカー (最大3)
    participant CLI as CLIツール & 外部エンジン

    Note over User,CLI: Stage 1: 構成・台本設計
    User->>Orch: テーマ・制作要件を指示
    Orch->>Orch: outline.md / script.yaml / scene-specs.json / dictionary.yaml 作成
    Orch->>CLI: npm run episode:verify -- ep --stage script
    CLI-->>Orch: 台本・辞書・字幕幅・掛け合い比率の検証結果

    Note over User,CLI: Stage 1.5: 独立監査 & 人間確認ゲート (Gate 1)
    loop VERDICT: PASS まで (毎回新規コンテキストで起動)
        Orch->>Audit: 一次資料のみ渡して 9観点監査を依頼 (誘導禁止)
        Audit-->>Orch: VERDICT (REVISE 時は指摘箇所を修正)
    end
    Orch->>CLI: npm run episode:review-html -- ep
    CLI-->>Orch: output/script-review.html 生成
    Orch-->>User: レビューHTML・確認事項を提示して承認待機
    User-->>Orch: 台本承認 (Stage 2〜5 進行指示)

    Note over User,CLI: Stage 2: 音声・タイムライン確定
    Orch->>CLI: npm run episode:audio -- ep
    CLI-->>Orch: audio WAV群 / timeline.json / credits.txt 出力
    Orch->>CLI: npm run episode:verify -- ep --stage timeline
    CLI-->>Orch: 実秒数テンポ (32s/48s)・発話比率 PASS

    Note over User,CLI: Stage 3: 並列図解シーン実装 (標準: 1ワーカー2章 × 3並列)
    par Worker A (軽章)
        Orch->>Workers: 担当 chapters の specs / cues のみ渡して委譲
        Workers-->>Orch: scenes/ch01, last.html 編集 (ビルド禁止)
    and Worker B (重章前半)
        Orch->>Workers: 担当 chapters の specs / cues のみ渡して委譲
        Workers-->>Orch: scenes/ch02, ch03.html 編集 (ビルド禁止)
    and Worker C (重章後半)
        Orch->>Workers: 担当 chapters の specs / cues のみ渡して委譲
        Workers-->>Orch: scenes/ch04...html 編集 (ビルド禁止)
    end

    Note over User,CLI: Stage 4: 集約ビルド・検証・直接目視検品
    Orch->>CLI: episode:build → episode:lint → episode:verify --stage pre
    CLI-->>Orch: Lint Error 0 & Chrome スモークチェック PASS
    Orch->>CLI: npm run episode:snapshot -- ep --auto -o snap_dir --json
    CLI-->>Orch: 推奨時刻 PNG & contact-sheet*.jpg 生成
    Orch->>Orch: コンタクトシートを直接目視検品
    opt 視覚・レイアウト修正が必要な場合
        Orch->>Orch: 軽微修正またはワーカー再委譲 → 再ビルド・再撮影
    end

    Note over User,CLI: Stage 5: 本レンダリング・事後検証・納品
    Orch->>CLI: npm run episode:render -- ep
    CLI-->>Orch: output/ep.mp4 生成
    Orch->>CLI: npm run episode:verify -- ep --stage post --grid grid.jpg
    CLI-->>Orch: 仕様・音量・全フレーム立ち絵チラつき 0 件 PASS + 2x2グリッド
    Orch->>Orch: 2x2グリッド最終確認・cheatsheet / script-review 実測時刻 / README 更新
    Orch-->>User: 完成 MP4・チートシート・検証結果を納品
```

---

## 3. 音声生成・リップシンク ＆ HyperFrames ビルド詳細

[build-audio.mjs](../tools/build-audio.mjs) による音声合成・口パク区間抽出と、[build-episode.mjs](../tools/build-episode.mjs) による HyperFrames コンポジション組み立ての内部フローです。

```mermaid
sequenceDiagram
    autonumber
    participant AudioTool as tools/build-audio.mjs
    participant VV as VOICEVOX Engine (50021)
    participant BuildTool as tools/build-episode.mjs
    participant FS as episodes/ep/ ディレクトリ

    Note over AudioTool,FS: 前半: npm run episode:audio -- ep
    AudioTool->>FS: script.yaml, config/characters.yaml, グローバル/個別 dictionary.yaml 読込
    AudioTool->>AudioTool: lib/text-reading.mjs で辞書マージ・単位/数値範囲正規化
    loop 各チャプター・各セリフ
        AudioTool->>AudioTool: テキスト・speakerId・音声パラメータから SHA ハッシュ算出
        AudioTool->>FS: audio/cache/{hash}.wav 存在確認
        alt キャッシュミス時のみ
            AudioTool->>VV: lib/voicevox-launcher.mjs で起動確認 (/version)
            AudioTool->>VV: POST /audio_query (速度・音高・抑揚を設定)
            VV-->>AudioTool: AudioQuery JSON
            AudioTool->>VV: POST /synthesis
            VV-->>AudioTool: WAV バイナリ
            AudioTool->>FS: audio/cache/{hash}.wav へキャッシュ保存
        end
        AudioTool->>AudioTool: 16bit PCM RMS 解析 (extractMouthSpans) で口パク区間生成
        AudioTool->>FS: audio/lines/{chapterId}_001.wav 書き出し
    end
    AudioTool->>FS: timeline.json (各章 start/end, cues, mouthSpans) & output/credits.txt 出力

    Note over BuildTool,FS: 後半: npm run episode:build -- ep
    BuildTool->>FS: timeline.json (または --dry-timeline), config/themes/{theme}.css, templates/* 読込
    BuildTool->>FS: assets/characters/exported/* の使用 emotion PNG (closed/open) を dist/ へコピー
    BuildTool->>FS: gsap.min.js, katex (js/css/fonts), diagram-math, diagram-widgets, stage-runtime を dist/vendor/ へ配置
    loop 各チャプター
        BuildTool->>FS: scenes/{chapterId}.html を読込
        BuildTool->>BuildTool: style / HTML本体 / script に分離
        BuildTool->>FS: 分離 JS を dist/vendor/diagram-{chapterId}.js へ書き出し
        BuildTool->>BuildTool: chapter-shell.html に音声・SE・立ち絵・図解・runtimeデータを注入
        BuildTool->>FS: dist/compositions/{chapterId}.html 出力
    end
    BuildTool->>FS: 全章結合 comp-layer 要素 + BGM + svg-icons.svg を含む dist/index.html 出力
```

---

## 4. ブラウザランタイム・レンダリング ＆ 自動品質検証

ビルド済み `dist/` を用いた Pre-Render 検証（Lint・Browser Smoke・自動スナップショット）、Headless Chrome + HyperFrames によるレンダリング、および FFmpeg / FFprobe による Post-Render 検証のシーケンスです。

```mermaid
sequenceDiagram
    autonumber
    participant Runner as tools/run-hyperframes.mjs
    participant Verifier as tools/verify-episode.mjs
    participant HF as HyperFrames CLI
    participant Chrome as Headless Chrome + stage-runtime.js
    participant FF as FFmpeg / FFprobe

    Note over Runner,FF: 1. Lint & Pre-Render スモーク検証
    Runner->>HF: episode:lint (構造ルール・アニメーション禁止構文検査)
    HF-->>Runner: errorCount / warningCount
    Verifier->>Verifier: --stage pre: 台本・辞書・掛け合い・Lint を再確認
    Verifier->>Chrome: lib/browser-smoke.mjs が dist/ をローカルHTTP配信し全章シーク実行
    Chrome-->>Verifier: JSエラー・空白ステージ・縦割れ・安全領域はみ出しの検査結果
    Runner->>Runner: episode:snapshot --auto: lib/snapshot-plan.mjs で推奨時刻リスト算出
    Runner->>HF: hyperframes snapshot --at CSV --no-end
    HF->>Chrome: 各時刻へシーク & スクリーンショット撮影
    HF-->>Runner: PNG連番 & contact-sheet*.jpg 出力

    Note over Runner,FF: 2. MP4 レンダリング (npm run episode:render)
    Runner->>Runner: win-keep-awake 開始 & output/ep.mp4 ロック時 _v2 退避
    Runner->>HF: hyperframes render (--draft / --chapter / --segmented / --no-browser-gpu 対応)
    HF->>Chrome: dist/index.html & dist/compositions/*.html をロード
    loop 各チャプター初期化 (window.__hfChapterInit)
        Chrome->>Chrome: stage-runtime.js: 字幕 DOM 生成 (インライン KaTeX 対応)
        Chrome->>Chrome: 立ち絵口パク・つむぎカットイン・dgMath.hydrate 実行
        Chrome->>Chrome: window.__diagramBuilders[id](tl, cues) で GSAP Timeline 構築
    end
    loop 30fps 全フレーム決定シーク
        HF->>Chrome: フレーム時刻へシーク → 1920x1080 キャプチャ
        Chrome-->>HF: フレーム画像
    end
    HF->>FF: 連番フレーム + 音声トラック (セリフ + SE + BGM) を H.264 / AAC でエンコード
    FF-->>Runner: output/ep.mp4 書き出し

    Note over Verifier,FF: 3. Post-Render 品質検証 (--stage post --grid)
    Verifier->>FF: ffprobe で解像度 (1920x1080)・H.264・AAC (48kHz/2ch)・尺一致を検査
    Verifier->>FF: ffmpeg volumedetect で mean_volume (-50dB以上) & max_volume (-0.1dB以下) 検査
    Verifier->>FF: Metan / Zundamon / Tsumugi 3領域クロップの差分解析で全フレームチラつき検出
    FF-->>Verifier: alphaDipFlickers == 0 確認
    Verifier->>FF: ffmpeg xstack で 4 時点を 2x2 (1920x1080) グリッド画像へ出力
```

---

## 5. コンポジション階層 ＆ 1920×1080 レイヤー構成

ビルドされた `dist/index.html` と各チャプターの画面内安全領域（`1920×1080`）の構造です。詳細は [visual-style-guide.md](visual-style-guide.md) および [AGENTS.md](../AGENTS.md) を参照してください。

```mermaid
flowchart LR
    subgraph ROOT["dist/index.html (main コンポジション 1920x1080)"]
        SPRITE["svg-icons.svg (共有シンボル 26種)"]
        BGM["audio#bgm-main (track 3, loop)"]
        LAYERS["comp-layer 群 (compositions/ch01..chN.html, track 0)"]
    end

    subgraph CH["compositions/chapterId.html (chapter-shell.html)"]
        direction TB
        HDR["ヘッダーバー : 上端 y 0..72 (バッジ・タイトル・章見出し・進捗バー)"]
        STAGE["main.diagram-stage (default / wide / title) : 図解本体は y 805未満に収容"]
        TSUMUGI["春日部つむぎカットイン : 右上 x 1572..1888, y 90..254 (登場時のみスライドイン)"]
        subgraph DOCK["下部固定 UI 領域 (図解進入禁止)"]
            METAN["四国めたん立ち絵 : 左下 x 12..288, y 814..1080"]
            CAP["字幕ドック .caption-dock : 中央下 x 298..1622, y 890..1064"]
            ZUNDA["ずんだもん立ち絵 : 右下 x 1648..1908, y 814..1080"]
        end
        TRACKS["audio トラック : セリフ voice (track 1) + 効果音 se (track 2)"]
    end

    LAYERS --> CH
```

---

## 6. 主要 `npm run` コマンドと対応モジュール一覧

| コマンド | 実装スクリプト | 主な入出力・役割 |
| :--- | :--- | :--- |
| `npm run portraits:export` | [tools/export-portraits.py](../tools/export-portraits.py) | `assets/characters/*.zip` の PSD から立ち絵 PNG (`closed`/`open`) を書き出し |
| `npm run voice:check` | [tools/check-voicevox.mjs](../tools/check-voicevox.mjs) | VOICEVOX Engine (`50021`) 疎通・自動起動と `config/characters.yaml` ID 検証 |
| `npm run episode:audio -- <ep>` | [tools/build-audio.mjs](../tools/build-audio.mjs) | 音声キャッシュ合成・RMS 口パク計測・`timeline.json`・`output/credits.txt` 生成 |
| `npm run episode:review-html -- <ep>` | [tools/generate-review-html.mjs](../tools/generate-review-html.mjs) | 掛け合い・KaTeX・自動アラート確認用の `output/script-review.html` を生成 |
| `npm run episode:build -- <ep>` | [tools/build-episode.mjs](../tools/build-episode.mjs) | 各章 HTML・テーマ CSS・立ち絵・KaTeX・GSAP を `dist/` へパッケージング |
| `npm run episode:lint -- <ep>` | [tools/run-hyperframes.mjs](../tools/run-hyperframes.mjs) | HyperFrames CLI (`lint`) によるコンポジション構造・GSAP 禁止構文チェック |
| `npm run episode:snapshot -- <ep> --auto` | [tools/run-hyperframes.mjs](../tools/run-hyperframes.mjs) | [snapshot-plan.mjs](../tools/lib/snapshot-plan.mjs) 算出時刻で PNG & コンタクトシート撮影 |
| `npm run episode:verify -- <ep> --stage <st>` | [tools/verify-episode.mjs](../tools/verify-episode.mjs) | `script` / `timeline` / `pre` (Chrome スモーク含む) / `post` (仕様・音量・チラつき・グリッド) |
| `npm run episode:preview -- <ep>` | [tools/run-hyperframes.mjs](../tools/run-hyperframes.mjs) | HyperFrames 開発サーバを起動しブラウザでライブプレビュー |
| `npm run episode:render -- <ep>` | [tools/run-hyperframes.mjs](../tools/run-hyperframes.mjs) | スリープ抑止・ロック退避付きで本編 MP4 書き出し（`--draft` / `--chapter` / `--segmented` 対応） |
