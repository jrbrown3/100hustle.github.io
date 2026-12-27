# Adding a year

1. Copy `2025.json` to `2026.json` and fill in that year's figures and text.
   `risk.tag` is the short figure on the closed Risk sheet, shown in green. It compares with the S&P 500.
   `months` holds cumulative month-end returns in percent. A part-year works: list only the months you have.
2. Add the year to `index.json`, newest first: `["2026", "2025"]`.

The site opens on the first year in the list and shows a year picker once there are two or more.
No HTML, CSS or JavaScript changes are needed.
