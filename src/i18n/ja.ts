const ja: Record<string, string> = {
  // Toolbar
  'toolbar.title': 'Goldmann Tracer',
  'toolbar.openImage': '画像を開く',
  'toolbar.openImageHint': '視野検査画像を開く',
  'toolbar.recalibrate': '再キャリブレーション',
  'toolbar.recalibrateHint': 'キャリブレーション点をクリアして再設定',
  'toolbar.loadJson': 'JSON読込',
  'toolbar.loadJsonHint': 'トレーシングJSONファイルを読み込む',
  'toolbar.exportJson': 'JSON出力',
  'toolbar.exportJsonHint': 'トレーシングJSONを出力',
  'toolbar.exportPng': 'PNG出力',
  'toolbar.exportPngHint': 'PNG画像を出力',
  'toolbar.exportPdf': 'PDF出力',
  'toolbar.exportPdfHint': 'PDFレポートを出力',
  'toolbar.reset': 'リセット',
  'toolbar.resetHint': 'すべてのデータをクリア',
  'toolbar.resetConfirm': 'すべてのデータがクリアされます。よろしいですか？',
  'toolbar.undo': '元に戻す',
  'toolbar.redo': 'やり直し',
  'toolbar.language': '言語',

  'toolbar.exportScotomaCsv': 'CSV出力',
  'toolbar.exportScotomaCsvHint': '暗点立体角CSVを出力',

  // Tools
  'tool.pan': '移動',
  'tool.panHint': 'ステージを移動 (V)',
  'tool.calibrate': 'キャリブ',
  'tool.calibrateHint': '画像のキャリブレーション (C)',
  'tool.trace': 'トレース',
  'tool.traceHint': 'イソプターをトレース (T)',
  'tool.traceScotoma': '暗点',
  'tool.traceScotomaHint': '暗点をトレース (S)',
  'tool.edit': '編集',
  'tool.editHint': 'トレース点を編集 (E)',

  // Sidebar
  'sidebar.disclaimer': '研究・教育目的専用。',
  'sidebar.disclaimerDetail': ' ファイルはブラウザ内でローカル処理されます。医療機器として使用しないでください。',
  'sidebar.eye': '眼',
  'sidebar.patient': '患者 / 検査',
  'sidebar.idHash': 'ID ハッシュ',
  'sidebar.date': '日付',
  'sidebar.examiner': '検査者',
  'sidebar.va': '視力',
  'sidebar.vaPlaceholder': '20/20 等',
  'sidebar.refraction': '屈折',
  'sidebar.refractionPlaceholder': '-1.50 cyl...',
  'sidebar.fixation': '固視',
  'sidebar.fixationPlaceholder': 'Good / Fair / Poor',
  'sidebar.comments': 'コメント',
  'sidebar.newIsopter': '新規イソプター',
  'sidebar.stimulus': '視標',
  'sidebar.createAndTrace': '+ 作成してトレース開始',
  'sidebar.calibrateFirst': 'トレース前にキャリブレーションを完了してください。',
  'sidebar.isopters': 'イソプター',
  'sidebar.editActiveIsopter': 'アクティブイソプター編集',
  'sidebar.scotoma': '暗点',
  'sidebar.newScotoma': '+ 新規暗点',
  'sidebar.editActiveScotoma': 'アクティブ暗点編集',

  // Isopter / Scotoma list
  'list.noIsopters': '(イソプターなし)',
  'list.noScotomas': '(暗点なし)',
  'list.deleteIsopter': 'イソプター「{name}」を削除しますか？',
  'list.deleteScotoma': '暗点「{name}」を削除しますか？',
  'list.pts': '{n} 点',
  'list.open': '(未閉)',
  'list.delete': '削除',
  'list.showHide': '表示/非表示',

  // Isopter / Scotoma editor
  'editor.selectIsopter': '(リストからイソプターを選択するか、新規作成してください。)',
  'editor.selectScotoma': '(暗点を選択するか、新規作成してください。)',
  'editor.stimulus': '視標',
  'editor.label': 'ラベル',
  'editor.color': '色',
  'editor.resetStyle': 'リセット',
  'editor.resetStyleHint': 'プリセットのスタイルに戻す',
  'editor.styleLocked': 'スタイルはこの視標の最初のイソプターに固定されています。',
  'editor.scotomaStyleLocked': 'スタイルはこの視標の最初の暗点に固定されています。',
  'editor.thickness': '太さ',
  'editor.dashed': '破線',
  'editor.points': '点数',
  'editor.status': 'ステータス',
  'editor.reopen': '再開',
  'editor.reopenIsopterHint': 'このイソプターを再開して点を追加可能にする',
  'editor.reopenScotomaHint': 'この暗点を再開して点を追加可能にする',
  'editor.close': '閉じる',
  'editor.closeIsopterHint': 'このイソプターを閉じて完了する',
  'editor.closeScotomaHint': 'この暗点を閉じて完了する',

  // StimulusLegend
  'legend.stimuli': '視標',
  'legend.deleteAll': '{stimulus} のイソプター {n} 個を削除しますか？',
  'legend.calibrateFirst': 'まずキャリブレーションを完了してください。',

  // ImageImporter
  'importer.title': 'Goldmann 視野検査画像を読み込み',
  'importer.instruction': '画像をドラッグ&ドロップ または クリックしてファイルを選択',
  'importer.formats': 'PNG / JPEG / TIFF 等。読み込み後にキャリブレーションへ進みます。',
  'importer.invalidFile': '画像ファイルを指定してください。',

  // CanvasStage banners
  'banner.calibration': 'キャリブレーション {n}/4 - クリック順: 上 (70度 Sup) → 右 (90度) → 下 (70度 Inf) → 左 (90度)',
  'banner.trace': 'トレースモード: クリックで点を追加。ダブルクリックまたはEnterで閉じます。',
  'banner.traceClose': '閉じる',
  'banner.scotoma': '暗点モード: クリックで境界点を追加。ダブルクリックまたはEnterで閉じます。',
  'banner.edit': '編集モード: コントロール点をドラッグして移動。Shift+クリックで点を削除。',
  'banner.calibrateFirst': 'まずキャリブレーションを完了してください。',

  // TemplateLayer
  'template.superior': 'Superior',
  'template.inferior': 'Inferior',
  'template.nasal': 'Nasal',
  'template.temporal': 'Temporal',

  // Export
  'export.isopters': 'イソプター',
  'export.scotomas': '暗点',
  'export.none': '(なし)',
  'export.jsonFailed': 'JSONインポート失敗: ',

  // PDF header
  'pdf.title': 'Goldmann 視野検査レポート',
  'pdf.patientId': '患者ID',
  'pdf.examDate': '検査日',
  'pdf.eye': '眼',
  'pdf.examiner': '検査者',
  'pdf.va': '視力',
  'pdf.refraction': '屈折',
  'pdf.fixation': '固視状態',
  'pdf.comments': 'コメント',

  // Auto-save
  'autosave.banner': '前回のセッションが見つかりました。復元しますか？',
  'autosave.restore': '復元',
  'autosave.dismiss': '閉じる',
  'autosave.clear': 'クリア',
};

export default ja;
