# Spiritual Gifts Survey

A digitized version of the classic 80-statement Spiritual Gifts Survey, presented as a single-question-at-a-time interactive web form.

**Live site:** https://benkaiser.github.io/spiritual-gifts/

## Features

- One-question-at-a-time flow with a progress bar.
- Auto-saves to `localStorage` on every answer (refresh-safe).
- Multiple people can take the survey on the same device — each can be given an optional name and is timestamped.
- Computes scores across 16 spiritual gifts (Leadership, Administration, Teaching, Knowledge, Wisdom, Prophecy, Discernment, Exhortation, Shepherding, Faith, Evangelism, Apostleship, Service/Helps, Mercy, Giving, Hospitality).
- Renders a horizontal bar-chart profile and highlights the top three gifts.
- 100% client-side; no data leaves the browser.

## Local development

Just open `index.html` in a browser, or serve with any static server, e.g.:

```
python3 -m http.server
```

## Scoring

Each gift has 5 corresponding statements; the score is the sum (range 5–25). The mappings match the original paper survey scoring sheet.
