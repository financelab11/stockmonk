const sharp = require("sharp");
const fs = require("fs");

function markSvg(size, { safe = false } = {}) {
  const dotX = safe ? 402 : 424;
  const dotY = safe ? 110 : 88;
  const dotR = safe ? 26 : 34;
  return `<svg width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
    <rect width="512" height="512" fill="#0b0b0b"/>
    <text x="252" y="368" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="330" font-weight="700" fill="#ffffff">S</text>
    <circle cx="${dotX}" cy="${dotY}" r="${dotR}" fill="#f09819"/>
  </svg>`;
}

function icoFromPngs(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(entries.length * 16);
  let offset = 6 + dir.length;
  entries.forEach((entry, index) => {
    const base = index * 16;
    dir.writeUInt8(entry.size >= 256 ? 0 : entry.size, base);
    dir.writeUInt8(entry.size >= 256 ? 0 : entry.size, base + 1);
    dir.writeUInt8(0, base + 2);
    dir.writeUInt8(0, base + 3);
    dir.writeUInt16LE(1, base + 4);
    dir.writeUInt16LE(32, base + 6);
    dir.writeUInt32LE(entry.data.length, base + 8);
    dir.writeUInt32LE(offset, base + 12);
    offset += entry.data.length;
  });
  return Buffer.concat([header, dir, ...entries.map((entry) => entry.data)]);
}

async function main() {
  const iconSizes = [16, 32, 48, 64, 128, 256];
  const entries = [];
  for (const size of iconSizes) {
    const data = await sharp(Buffer.from(markSvg(size)))
      .resize(size, size)
      .png()
      .toBuffer();
    entries.push({ size, data });
  }

  await sharp(Buffer.from(markSvg(512))).png().toFile("public/icons/icon-512.png");
  await sharp(Buffer.from(markSvg(192))).png().toFile("public/icons/icon-192.png");
  await sharp(Buffer.from(markSvg(180))).png().toFile("public/icons/apple-touch-icon.png");
  await sharp(Buffer.from(markSvg(32))).png().toFile("public/icons/favicon-32.png");
  await sharp(Buffer.from(markSvg(16))).png().toFile("public/icons/favicon-16.png");
  await sharp(Buffer.from(markSvg(256))).png().toFile("public/icons/favicon-256.png");
  await sharp(Buffer.from(markSvg(512, { safe: true })))
    .resize(512, 512)
    .png()
    .toFile("public/icons/maskable-512.png");
  await sharp(Buffer.from(markSvg(160))).png().toFile("public/brand/logo-mark.png");
  fs.writeFileSync("app/favicon.ico", icoFromPngs(entries));

  const ogSvg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#ffffff"/>
    <rect x="0" y="0" width="1200" height="6" fill="#0b0b0b"/>
    <rect x="72" y="122" width="176" height="176" fill="#0b0b0b"/>
    <text x="160" y="272" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="122" font-weight="700" fill="#ffffff">S</text>
    <circle cx="230" cy="140" r="15" fill="#f09819"/>
    <text x="292" y="246" font-family="Arial, Helvetica, sans-serif" font-size="68" font-weight="700" fill="#0b0b0b" letter-spacing="-2">STOCKMONK</text>
    <text x="294" y="294" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#666666">US equity research, from the filings up.</text>
    <rect x="292" y="330" width="64" height="4" fill="#f09819"/>
    <text x="292" y="386" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#333333">Statement-level research · Four-factor scores · Model portfolios</text>
    <text x="292" y="424" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#333333">No ratings. No price targets. The sources sit next to the numbers.</text>
    <text x="72" y="560" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#999999">3,696 US companies · 500 research reports · 105 model portfolios</text>
  </svg>`;
  await sharp(Buffer.from(ogSvg)).png().toFile("public/og.png");

  console.log("Brand assets written to public/icons, public/brand, app/favicon.ico and public/og.png");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
