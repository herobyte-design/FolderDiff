# FolderDiff

Check a backup, compare deliveries or review changes between two copies of a project. Runs entirely in a desktop browser. No account, server, package installation or build required.

## Use

Download and extract the ZIP, then open **index.html**. Choose **Try example** for a synthetic comparison with one change, move, missing file, extra file and match.

Choose a source folder and a destination folder in a desktop browser with directory selection support. The browser may use the word “upload” in the picker. The app reads files locally and makes no network requests. Click **Compare folders**. Select a status and search either path to narrow results. CSV export includes all filtered rows across pages. Select **All** and clear search for a full inventory.

## Reading the report

|Result|Meaning|
|---|---|
|Identical|Same case-sensitive relative path and bytes|
|Changed|Same path, different size or contents|
|Missing|Only in the source, with no confirmed move|
|Extra|Only in the destination, with no confirmed move|
|Moved|Different paths with matching contents and a unique size among unmatched files on each side. The history of the files is unknown.|
|Unreadable|At least one file in this comparison could not be read completely|

File pairs of equal size are read in 2 MiB chunks until a difference is found. A comparison of two matching 100 GB folders can read 200 GB. Files with multiple possible move candidates stay separate. The tool does not modify files, follow changes live or compare permissions, timestamps or empty directories. Results cover only files the browser exposes. Re-select both folders after changes. Do not rely on a partial or unreadable result before removing a backup.

CSV contains relative paths and byte counts. Spreadsheet formula-like paths receive a leading apostrophe. Check filenames before sharing reports.

## Contributing

Run `node --test compare.test.cjs` on Node 20 or newer. Use **Try example** in a browser to verify filters and export. Useful contributions include accessible keyboard shortcuts, localization and an option to exclude generated directories. Include a synthetic test case and keep operation offline.

MIT license.
