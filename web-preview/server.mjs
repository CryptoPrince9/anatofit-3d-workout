import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const APK_PATH = path.join(PROJECT_ROOT, 'dist', 'AnatoFit-v1.0.0.apk');
const PORT = Number(process.env.PORT || 4782);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.apk': 'application/vnd.android.package-archive',
};

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#090B10"/>
  <circle cx="256" cy="126" r="44" fill="#FF2A3C"/>
  <path d="M156 210h200l-28 128H184z" fill="#FF2A3C"/>
  <path d="M192 350h50v108h-50zM270 350h50v108h-50z" fill="#FF8C1A"/>
</svg>`;

function getLocalWifiIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

const server = http.createServer((req, res) => {
  const cleanPath = (req.url || '/').split('?')[0];

  if (cleanPath === '/api/lan-info') {
    const ip = getLocalWifiIp();
    const apkExists = fs.existsSync(APK_PATH);
    const apkSizeKb = apkExists ? Math.round(fs.statSync(APK_PATH).size / 1024) : 0;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        lanIp: ip,
        port: PORT,
        lanUrl: `http://${ip}:${PORT}`,
        apkDownloadUrl: `http://${ip}:${PORT}/AnatoFit-v1.0.0.apk`,
        apkPageUrl: `http://${ip}:${PORT}/download`,
        apkReady: apkExists,
        apkSizeKb,
      })
    );
    return;
  }

  // Serve signed Android APK directly to mobile phones over Wi-Fi
  if (cleanPath === '/AnatoFit-v1.0.0.apk' || cleanPath === '/apk') {
    if (!fs.existsSync(APK_PATH)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('APK not built yet.');
      return;
    }
    const stat = fs.statSync(APK_PATH);
    res.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="AnatoFit-v1.0.0.apk"',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(APK_PATH).pipe(res);
    return;
  }

  // Mobile-friendly 1-tap APK Download Landing Page
  if (cleanPath === '/download') {
    const ip = getLocalWifiIp();
    const exists = fs.existsSync(APK_PATH);
    const sizeKb = exists ? (fs.statSync(APK_PATH).size / 1024).toFixed(1) : '0';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Download AnatoFit Android APK</title>
<style>
  body{margin:0;background:#090B10;color:#fff;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px;}
  .card{max-width:440px;width:100%;background:#121620;border:2px solid #2A334A;border-radius:22px;padding:26px;text-align:center;}
  .tag{color:#FF2A3C;font-size:12px;font-weight:800;letter-spacing:1px;}
  h1{font-size:26px;margin:8px 0 10px;}
  p{color:#C8D1E6;line-height:1.5;font-size:16px;}
  a.dl{display:block;background:#FF2A3C;color:#fff;text-decoration:none;font-size:19px;font-weight:900;padding:18px;border-radius:16px;margin:20px 0 12px;}
  .steps{text-align:left;background:#1A2030;border-radius:14px;padding:14px 18px;font-size:14px;color:#C8D1E6;line-height:1.6;}
</style></head><body>
<div class="card">
  <div class="tag">ANDROID 7.0 – 16 · V1/V2/V3 SIGNED APK</div>
  <h1>AnatoFit 3D v1.0.0</h1>
  <p>100% standalone offline Android app (${sizeKb} KB) with 3D glowing muscle animations, Voice Coach, Wake-Lock & Streaks.</p>
  <a class="dl" href="/AnatoFit-v1.0.0.apk">📲 Download AnatoFit-v1.0.0.apk</a>
  <div class="steps">
    <strong>How to install on Android:</strong><br/>
    1. Tap the red download button above.<br/>
    2. Open the downloaded <code>AnatoFit-v1.0.0.apk</code> notification.<br/>
    3. If prompted, allow <em>Install unknown apps</em> (and tap <em>More details → Install anyway</em> if Play Protect asks about a new developer package).<br/>
    4. Launch <strong>AnatoFit 3D</strong> anytime—even in Airplane Mode!
  </div>
  <p style="font-size:13px;color:#8E9BB8;margin-top:14px;">Direct URL: http://${ip}:${PORT}/AnatoFit-v1.0.0.apk</p>
</div></body></html>`);
    return;
  }

  if (cleanPath === '/icon.svg') {
    res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
    res.end(ICON_SVG);
    return;
  }

  const relFile = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const safeFile = path.normalize(relFile).replace(/^(\.\.(\/|\\|$))+/, '');
  const absPath = path.join(__dirname, safeFile);

  fs.readFile(absPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(absPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ip = getLocalWifiIp();
  console.log(`AnatoFit Mobile Server running:`);
  console.log(`  App Preview  : http://localhost:${PORT}`);
  console.log(`  APK Download : http://${ip}:${PORT}/download`);
});
