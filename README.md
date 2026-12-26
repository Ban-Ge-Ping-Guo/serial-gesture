# Serial Gesture

After downloading and extracting the repository, open the [new workspace](studio/index.html) in your browser. Add the Y-only control gesture and see which columns remain. The [original interface](index.html) and [architecture diagram](studio/architecture.html) also open locally.

[中文指南](README.zh-CN.md)

![serial-gesture in the browser](docs/preview.jpg)

Find a likely joystick axis or sensor channel in a numeric serial log. Mark the periods when you moved the target and when you deliberately left it alone. Inspect the competing signals, then confirm names manually. The tool runs locally with no server or serial-port permissions.

## Walkthrough

Open `index.html` in a modern browser. The interface is in Chinese. The built-in [recording](examples/joystick.csv) is synthetic.

1. The first experiment leaves columns 3 and 7 tied. Both respond two rows after the annotated action.
2. Choose **再做一次对照 · 只动 Y**. The target X stays still while Y moves. Column 7 responds to Y, lowering its absolute correlation to about 0.707. Only column 3 remains above the threshold.
3. Choose **相同副本**. Columns 3 and 8 are identical even after the control experiment. Both stay nominated. The tool never renames a field automatically.
4. Click a field, enter a name such as joystick_x below the table, and use **确认名称**. Export the renamed data, download the scores, or save a JSON session.

## Analyze your own data

- Use one uniformly spaced numeric sample per row. Record rest, a held positive or negative displacement, release and a control movement on an unrelated axis. Avoid moving both axes simultaneously.
- **粘贴与格式** configures the delimiter, header and whether to ignore column 1 during analysis (e.g. elapsed milliseconds). Defaults are comma, header and skip first column. Select settings before importing. TSV files with a tab in the first line automatically use tabs. Use **载入文本** to apply pasted data.
- UTF-8, optional BOM, comma, semicolon or tab. Quoted single-line fields are allowed. Every data field, even an excluded index, must be numeric. No blank or malformed rows. Limits: 6–20,000 rows, 32 total columns, absolute values ≤1e30, imported file ≤5,000,000 bytes. Headerless data gets generated names.
- Drag across the plot or enter inclusive, one-based data rows. The header never counts. Choose 静止 (rest), 正向保持 (+1), 反向保持 (−1) or 对照动作 (control). Add each window. At least one rest window and one direction are required. Use at most 64 non-overlapping ranges of at least three rows each.
- Set lag from 0 to 20 rows. Newly loaded files default to 0. Use **清空标注** to start a fresh set of windows for another axis while keeping confirmed names. Save before loading another dataset. The chart independently scales the selected channel and up to two competitors.

## Outputs

**导出命名 CSV** preserves numeric text, column order and sample order. Headers starting with spreadsheet formula prefixes receive a protective apostrophe. **导出匹配分数** includes original and assigned names, signed and absolute correlation, lag, constant flag and nomination flag. **保存会话** includes the raw input, settings, labels and confirmed names. Treat it like the original log. Restore with **恢复会话**.

## Design and checks

`csv.js` parses rows. `core.js` computes weighted Pearson correlation between the gesture template and the channel at each nonnegative lag. Every marked window has equal total weight. Controls and rest have template value zero. All lags share a common input domain, trimming the final rows by the maximum lag. If a window retains fewer than three samples, reduce the lag or move the annotation. The best absolute score wins within a column; ties prefer the smallest lag. All columns scoring at least 0.80 and within 0.025 of the best are kept. Constants cannot qualify. `plot.js` handles the canvas and brush, `sample.js` generates the demo and `app.js` coordinates the workspace.

Run `node --test` with Node 20+. Tests cover ambiguity after duplication, an independent control, lag and polarity, TSV, constants, invalid ranges and CSV naming.

## Scope and future work

The score describes agreement with a template, not identity, probability, units or causality. The search assumes constant row lag, fixed polarity and uniform sampling. Shared movement, quantization, drift and very short windows can mislead it. It does not decode packet formats or capture live traffic. Extensions could add timestamp resampling, synchronized action prompts, repeated-trial stability reports and a device-specific channel-map exporter.
