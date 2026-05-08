# Goldmann Visual Field Tracer

ゴールドマン視野検査の画像エクスポートを取り込み、標準テンプレートに重ね合わせて、刺激条件ごとのイソプターをスプライン補間でトレースするローカル Web アプリケーション。

## クイックスタート

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開く。

ビルド:

```bash
npm run build
npm run preview   # ビルドプレビュー
```

## ワークフロー

1. **画像読み込み** — 上部バーの "Open Image" もしくはドラッグ&ドロップで Goldmann 視野検査のエクスポート画像を読み込む。
2. **キャリブレーション** — ツールバーで `Calibrate` を選択し、画像上の4つの基準点を以下の順にクリック:
   1. 上端 (Superior, 90°)
   2. 右端 (90°)
   3. 下端 (Inferior, 90°)
   4. 左端 (90°)
   4点目をクリックした時点で最小二乗アフィン変換が計算され、テンプレート同心円が画像と整合される。
3. **刺激選択** — 右下の凡例または右サイドバーの `Stimulus` セレクタで対象（例: I/4e）を選ぶ。
4. **トレース** — ツールバーで `Trace` を選択し、イソプター上の代表点を順次クリック（順不同で可、自動で角度ソートされる）。Centripetal Catmull-Rom スプラインで閉ループが描画される。
5. **編集** — `Edit` モードで制御点をドラッグ、Shift+クリックで点削除、空白部分をクリックで点追加。
6. **エクスポート** — 上部の `Export PNG` / `Export JSON` から出力。JSON は再読み込み可能な完全な状態を保持。

## プロジェクト構成

```
src/
├── App.tsx                      # ルート + レイアウト
├── main.tsx
├── index.css
├── components/
│   ├── CanvasStage.tsx          # SVG ステージ。すべてのレイヤーをホスト
│   ├── ImageLayer.tsx           # 背景画像（アフィン変換適用）
│   ├── TemplateLayer.tsx        # 標準同心円・子午線グリッド
│   ├── CalibrationLayer.tsx     # キャリブレーション点と未確定マーカー
│   ├── IsopterLayer.tsx         # イソプターのスプラインと制御点
│   ├── ImageImporter.tsx        # ファイル選択 / ドラッグ&ドロップ
│   ├── Toolbar.tsx              # トップバー
│   ├── Sidebar.tsx              # 右サイドバー
│   ├── IsopterList.tsx
│   ├── IsopterEditor.tsx        # 色・太さ・刺激条件の編集
│   └── StimulusLegend.tsx       # 右下凡例（刺激条件チェックボックス）
├── core/
│   ├── coordinates.ts           # 画像px ↔ 視野角度の変換
│   ├── spline.ts                # Centripetal Catmull-Rom 実装
│   ├── registration.ts          # 4点 → アフィン行列
│   └── geometry.ts              # 補助幾何関数
├── store/
│   ├── types.ts                 # 型定義
│   └── useAppStore.ts           # Zustand ストア
├── data/
│   └── stimulusPresets.ts       # V/4e〜I/1e のプリセット
└── utils/
    ├── exportPNG.ts
    └── exportJSON.ts
```

## アーキテクチャの要点

### 真値は「度数座標」、ピクセルは派生

- すべてのイソプター制御点は `{x, y}` 度数（固視点中心）で保存される。
- 画像の表示は Image→Degree のアフィン変換を SVG `<image>` の transform 属性に適用することで実現する。
- これにより、画像の差し替え・再キャリブレーションを行ってもイソプターデータは保持される。

### SVG y-down 慣例

- 内部の度数座標も SVG に従い y は下向き正。
- 上方視野（superior）は `y < 0`、下方視野（inferior）は `y > 0`。
- 表示ラベルだけ「Superior / Inferior / Nasal / Temporal」を OD/OS に応じて切り替え。

### スプライン

- Centripetal Catmull-Rom (α=0.5) を使用。閉ループで自己交差・尖点に強い。
- 制御点は固視点からの極座標角度で自動ソート。クリック順は問わない。
- 任意点でのキュービックベジェ4点に変換し、SVG `path` の `M ... C ... C ... Z` に直接書き出す。

### レジストレーション

- 4点（上・右・下・左の90°端点）→ 6パラメータアフィン変換を最小二乗で求解。
- 画像の回転・スケール・小さな剪断にロバスト。
- 計算行列は `affineMatrix: [a, b, c, d, e, f]` として保存され、再キャリブレーションで更新可能。

## 既知のフェーズ2/3 タスク

- [ ] 暗点 (scotoma) 描画モード（閉領域 + 斜線ハッチ）
- [ ] 盲点テンプレート自動配置（OD/OS で位置反転）
- [ ] PDFエクスポート（カルテ貼付用レイアウト）
- [ ] 経時変化の overlay（複数JSONを重ね合わせ）
- [ ] 自動レジストレーション（OpenCV.js による同心円検出）
- [ ] 左右眼の比較ビュー
- [ ] イソプター面積の自動計算（deg²）

## 設計上の前提（変更可）

- **刺激プリセット**: `src/data/stimulusPresets.ts` を編集することで自由に追加・削除・色変更可。
- **テンプレートの度数刻み**: `TemplateLayer.tsx` の `RING_DEGREES` 配列で変更。
- **デフォルトイソプター太さ**: `stimulusPresets.ts` の各プリセット内 `defaultThickness`。
- **OD/OS 既定**: アプリ起動時の既定値。`useAppStore.ts` で変更。

## ライセンス

社内 / 研究室内利用前提。配布する場合は別途検討。
