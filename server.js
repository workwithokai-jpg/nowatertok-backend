/**
 * NoWaterTok backend — minimal extraction API
 *
 * Wraps yt-dlp (https://github.com/yt-dlp/yt-dlp), an open-source media
 * extractor that supports TikTok, Instagram, and Facebook among many
 * other sites. yt-dlp's maintainers actively patch it as platforms
 * change their internals, which is why this is more durable than
 * hand-rolled scraping logic.
 *
 * IMPORTANT CONTEXT (read before deploying):
 * - Running this publicly to let strangers download videos from
 *   TikTok/Instagram/Facebook is against those platforms' Terms of
 *   Service and can facilitate copyright infringement of creators'
 *   work. This carries real legal and hosting-account risk.
 * - yt-dlp itself is legal and widely used for personal archiving,
 *   accessibility, and content you own or have rights to.
 * - Free hosting tiers (Render, Railway, Fly.io) often suspend
 *   accounts running public scraping/downloader services once flagged.
 *
 * Requirements: Node.js 18+, yt-dlp installed on the host (or via the
 * yt-dlp-exec npm wrapper, used below), and ffmpeg for some formats.
 */

const express = require('express');
const cors = require('cors');
const ytdlp = require('yt-dlp-exec');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Basic rate limiting to avoid hammering platforms / your own server
const requestLog = new Map();
function isRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 10;
  const entry = requestLog.get(ip) || [];
  const recent = entry.filter(t => now - t < windowMs);
  recent.push(now);
  requestLog.set(ip, recent);
  return recent.length > maxRequests;
}

app.post('/extract', async (req, res) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'Too many requests. Slow down.' });
  }

  const { url } = req.body;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Missing url' });
  }

  const allowedHosts = ['tiktok.com', 'instagram.com', 'facebook.com', 'fb.watch'];
  let hostname;
  try {
    hostname = new URL(url).hostname.replace(/^www\./, '').replace(/^m\./, '').replace(/^vm\./, '').replace(/^vt\./, '');
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }
  if (!allowedHosts.some(h => hostname.endsWith(h))) {
    return res.status(400).json({ error: 'Unsupported platform' });
  }

  try {
    // Ask yt-dlp for the direct media URL without downloading server-side.
    // -g / --get-url returns the direct file URL(s) for the requested format.
    const output = await ytdlp(url, {
      getUrl: true,
      format: 'best',
      noWarnings: true,
      noCheckCertificates: true,
    });

    const directUrl = String(output).trim().split('\n')[0];
    if (!directUrl) throw new Error('No media URL returned');

    return res.json({ downloadUrl: directUrl });
  } catch (err) {
    console.error('Extraction error:', err.message);
    return res.status(502).json({
      error: 'Could not extract video. The link may be private, region-locked, or the platform changed its format.'
    });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`NoWaterTok backend listening on port ${PORT}`);
});
