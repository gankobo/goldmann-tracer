const en = {
  // Toolbar
  'toolbar.title': 'Goldmann Tracer',
  'toolbar.openImage': 'Open Image',
  'toolbar.openImageHint': 'Open a visual field image',
  'toolbar.recalibrate': 'Re-calibrate',
  'toolbar.recalibrateHint': 'Clear calibration points and recalibrate',
  'toolbar.loadJson': 'Load JSON',
  'toolbar.loadJsonHint': 'Load a tracing JSON file',
  'toolbar.exportJson': 'Export JSON',
  'toolbar.exportJsonHint': 'Export tracing JSON',
  'toolbar.exportScotomaCsv': 'Export CSV',
  'toolbar.exportScotomaCsvHint': 'Export scotoma solid angle CSV',
  'toolbar.exportPng': 'Export PNG',
  'toolbar.exportPngHint': 'Export PNG image',
  'toolbar.exportPdf': 'Export PDF',
  'toolbar.exportPdfHint': 'Export PDF report',
  'toolbar.reset': 'Reset',
  'toolbar.resetHint': 'Clear all app data',
  'toolbar.resetConfirm': 'All data will be cleared. Are you sure?',
  'toolbar.undo': 'Undo',
  'toolbar.redo': 'Redo',
  'toolbar.language': 'Language',

  // Tools
  'tool.pan': 'Pan',
  'tool.panHint': 'Move the stage (V)',
  'tool.calibrate': 'Calibrate',
  'tool.calibrateHint': 'Calibrate image alignment (C)',
  'tool.trace': 'Trace',
  'tool.traceHint': 'Trace an isopter (T)',
  'tool.traceScotoma': 'Scotoma',
  'tool.traceScotomaHint': 'Trace a scotoma (S)',
  'tool.edit': 'Edit',
  'tool.editHint': 'Edit traced points (E)',

  // Sidebar
  'sidebar.disclaimer': 'Research / education use only.',
  'sidebar.disclaimerDetail': ' Files are processed locally in this browser. Do not use as a medical device.',
  'sidebar.eye': 'Eye',
  'sidebar.patient': 'Patient / Exam',
  'sidebar.idHash': 'ID hash',
  'sidebar.date': 'Date',
  'sidebar.examiner': 'Examiner',
  'sidebar.va': 'VA',
  'sidebar.vaPlaceholder': '20/20 etc.',
  'sidebar.refraction': 'Refraction',
  'sidebar.refractionPlaceholder': '-1.50 cyl...',
  'sidebar.fixation': 'Fixation',
  'sidebar.fixationPlaceholder': 'Good / Fair / Poor',
  'sidebar.comments': 'Comments',
  'sidebar.newIsopter': 'New Isopter',
  'sidebar.stimulus': 'Stimulus',
  'sidebar.createAndTrace': '+ Create & Start Tracing',
  'sidebar.calibrateFirst': 'Complete calibration before tracing.',
  'sidebar.isopters': 'Isopters',
  'sidebar.editActiveIsopter': 'Edit Active Isopter',
  'sidebar.scotoma': 'Scotoma',
  'sidebar.newScotoma': '+ New Scotoma',
  'sidebar.editActiveScotoma': 'Edit Active Scotoma',

  // Isopter / Scotoma list
  'list.noIsopters': '(No isopters yet)',
  'list.noScotomas': '(No scotomas yet)',
  'list.deleteIsopter': 'Delete isopter "{name}"?',
  'list.deleteScotoma': 'Delete scotoma "{name}"?',
  'list.pts': '{n} pts',
  'list.open': '(open)',
  'list.delete': 'Delete',
  'list.showHide': 'Show or hide',

  // Isopter / Scotoma editor
  'editor.selectIsopter': '(Select an isopter from the list or create a new one.)',
  'editor.selectScotoma': '(Select a scotoma or create a new one.)',
  'editor.stimulus': 'Stimulus',
  'editor.label': 'Label',
  'editor.color': 'Color',
  'editor.resetStyle': 'Reset',
  'editor.resetStyleHint': 'Restore the preset style',
  'editor.styleLocked': 'Style is locked to the first isopter for this stimulus.',
  'editor.scotomaStyleLocked': 'Style is locked to the first scotoma for this stimulus.',
  'editor.thickness': 'Thickness',
  'editor.dashed': 'Dashed',
  'editor.points': 'Points',
  'editor.status': 'Status',
  'editor.reopen': 'Reopen',
  'editor.reopenIsopterHint': 'Reopen this isopter so more points can be added',
  'editor.reopenScotomaHint': 'Reopen this scotoma so more points can be added',
  'editor.close': 'Close',
  'editor.closeIsopterHint': 'Close and finish this isopter',
  'editor.closeScotomaHint': 'Close and finish this scotoma',

  // StimulusLegend
  'legend.stimuli': 'Stimuli',
  'legend.deleteAll': 'Delete {n} isopter(s) for {stimulus}?',
  'legend.calibrateFirst': 'Please complete calibration first.',

  // ImageImporter
  'importer.title': 'Load Goldmann Visual Field Image',
  'importer.instruction': 'Drag and drop an image, or click to select a file',
  'importer.formats': 'PNG / JPEG / TIFF etc. Calibration follows after loading.',
  'importer.invalidFile': 'Please select an image file.',

  // CanvasStage banners
  'banner.calibration': 'Calibration {n}/4 - click in order: Top (70 deg Sup) - Right (90 deg) - Bottom (70 deg Inf) - Left (90 deg)',
  'banner.trace': 'Trace mode: click to add points. Double-click or press Enter to close.',
  'banner.traceClose': 'Close',
  'banner.scotoma': 'Scotoma mode: click to add boundary points. Double-click or press Enter to close.',
  'banner.edit': 'Edit mode: drag control points to move them. Shift-click a point to delete it.',
  'banner.calibrateFirst': 'Please complete calibration first.',

  // TemplateLayer
  'template.superior': 'Superior',
  'template.inferior': 'Inferior',
  'template.nasal': 'Nasal',
  'template.temporal': 'Temporal',

  // Export
  'export.isopters': 'Isopters',
  'export.scotomas': 'Scotomas',
  'export.none': '(none)',
  'export.jsonFailed': 'JSON import failed: ',

  // PDF header
  'pdf.title': 'Goldmann Visual Field Report',
  'pdf.patientId': 'Patient ID',
  'pdf.examDate': 'Exam Date',
  'pdf.eye': 'Eye',
  'pdf.examiner': 'Examiner',
  'pdf.va': 'VA',
  'pdf.refraction': 'Refraction',
  'pdf.fixation': 'Fixation Quality',
  'pdf.comments': 'Comments',

  // Auto-save
  'autosave.banner': 'A previous session was found. Would you like to restore it?',
  'autosave.restore': 'Restore',
  'autosave.dismiss': 'Dismiss',
  'autosave.clear': 'Clear',
} as const;

export type TranslationKey = keyof typeof en;
export default en;
