import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '../server/data');

const HANGJEONG_URL =
  'https://raw.githubusercontent.com/vuski/admdongkor/master/ver20250401/HangJeongDong_ver20250401.geojson';
const LEGAL_URL =
  'https://raw.githubusercontent.com/southkorea/seoul-maps/master/juso/2015/json/seoul_neighborhoods_geo_simple.json';

async function download(url, outPath) {
  console.log(`Downloading ${path.basename(outPath)}...`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download ${url} (${response.status})`);
  }

  const text = await response.text();
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(outPath, text);
  console.log(`Saved ${path.basename(outPath)} (${(text.length / 1024 / 1024).toFixed(2)} MB)`);
}

async function extractSeoulHangjeong(sourcePath, outPath) {
  const collection = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  const seoulFeatures = collection.features.filter((feature) => feature.properties?.sido === '11');

  fs.writeFileSync(
    outPath,
    JSON.stringify({
      type: 'FeatureCollection',
      features: seoulFeatures,
    }),
  );

  console.log(`Extracted ${seoulFeatures.length} Seoul hangjeongdong features`);
  fs.unlinkSync(sourcePath);
}

async function main() {
  const tempPath = path.join(dataDir, 'HangJeongDong_full.geojson');
  await download(HANGJEONG_URL, tempPath);
  await extractSeoulHangjeong(tempPath, path.join(dataDir, 'seoul_hangjeongdong.geojson'));
  await download(LEGAL_URL, path.join(dataDir, 'seoul_neighborhoods_geo_simple.json'));
  console.log('Boundary data ready.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
