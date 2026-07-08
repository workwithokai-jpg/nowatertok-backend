# NoWaterTok Backend

Minimal extraction API for NoWaterTok, wrapping [yt-dlp](https://github.com/yt-dlp/yt-dlp) to fetch direct video URLs from TikTok, Instagram, and Facebook links.

## Setup

```bash
npm install
pip install yt-dlp
npm start
```

Server runs on port 3000 by default (or `process.env.PORT`).

## Endpoints

- `POST /extract` — body `{ "url": "<video link>" }`, returns `{ "downloadUrl": "<direct file url>" }`
- `GET /health` — returns `{ "status": "ok" }`

## Notes

- Free hosting tiers (Render, Railway) may suspend accounts running public scraping/downloader services.
- This service is not affiliated with TikTok, Instagram, or Meta. Only use it to download content you own or have permission to reuse.
