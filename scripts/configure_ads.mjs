#!/usr/bin/env node
/**
 * 1-Command Ad Network & app-ads.txt Activator
 * Usage:
 *   node scripts/configure_ads.mjs --admob-pub=pub-XXXXXXXXXXXXXXXX --aads=2345678 --monetag-zone=8765432 --monetag-reward=https://...
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...rest] = arg.replace(/^--/, '').split('=');
    return [k, rest.join('=')];
  })
);

const configPaths = [
  path.join(root, 'web-preview', 'monetization-config.json'),
  path.join(root, 'docs', 'monetization-config.json'),
];

for (const cfgPath of configPaths) {
  if (!fs.existsSync(path.dirname(cfgPath))) continue;
  const current = fs.existsSync(cfgPath)
    ? JSON.parse(fs.readFileSync(cfgPath, 'utf8'))
    : { version: 1, enabled: true, networks: {} };

  if (args['aads']) current.networks.aadsBannerUnitId = args['aads'];
  if (args['monetag-zone']) current.networks.monetagInterstitialZoneId = args['monetag-zone'];
  if (args['monetag-reward']) current.networks.monetagRewardedSmartLink = args['monetag-reward'];
  if (args['adsense-pub']) {
    current.networks.adsensePublisherId = args['adsense-pub'].startsWith('ca-')
      ? args['adsense-pub']
      : `ca-${args['adsense-pub']}`;
  }

  fs.writeFileSync(cfgPath, JSON.stringify(current, null, 2) + '\n');
  console.log(`Updated ${cfgPath}`);
}

if (args['admob-pub']) {
  const pubId = args['admob-pub'].replace(/^ca-/, '');
  const line = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
  const adsTxtPath = path.join(root, 'docs', 'app-ads.txt');
  if (fs.existsSync(path.dirname(adsTxtPath))) {
    fs.writeFileSync(adsTxtPath, line);
    console.log(`Updated ${adsTxtPath} with Google AdMob DIRECT seller record: ${pubId}`);
  }
}
