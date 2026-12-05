const fs = require("fs");
const sharp = require("sharp");

const SOURCE = "reference/stockmonk-logo.png";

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
  const source = fs.readFileSync(SOURCE);

  const iconSizes = [16, 32, 48, 64, 128, 256];
  const entries = [];
  for (const size of iconSizes) {
    const data = await sharp(source).resize(size, size).png().toBuffer();
    entries.push({ size, data });
  }

  await sharp(source)
    .resize(512, 512)
    .png()
    .toFile("public/icons/icon-512.png");
  await sharp(source)
    .resize(192, 192)
    .png()
    .toFile("public/icons/icon-192.png");
  await sharp(source)
    .resize(180, 180)
    .png()
    .toFile("public/icons/apple-touch-icon.png");
  await sharp(source)
    .resize(32, 32)
    .png()
    .toFile("public/icons/favicon-32.png");
  await sharp(source)
    .resize(16, 16)
    .png()
    .toFile("public/icons/favicon-16.png");
  await sharp(source)
    .resize(256, 256)
    .png()
    .toFile("public/icons/favicon-256.png");
  await sharp(source)
    .resize(410, 410)
    .extend({
      top: 51,
      bottom: 51,
      left: 51,
      right: 51,
      background: "#0b0b0b",
    })
    .resize(512, 512)
    .png()
    .toFile("public/icons/maskable-512.png");
  await sharp(source)
    .resize(160, 160)
    .png()
    .toFile("public/brand/logo-mark.png");
  fs.writeFileSync("app/favicon.ico", icoFromPngs(entries));

  const logo = await sharp(source).resize(168, 168).png().toBuffer();
  const ogSvg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#ffffff"/>
    <rect x="0" y="0" width="1200" height="6" fill="#0b0b0b"/>
    <text x="72" y="264" font-family="Arial, Helvetica, sans-serif" font-size="68" font-weight="700" fill="#0b0b0b" letter-spacing="-2">STOCKMONK</text>
    <text x="74" y="312" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#666666">US equity research, from the filings up.</text>
    <rect x="72" y="348" width="64" height="4" fill="#f09819"/>
    <text x="72" y="404" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#333333">Statement-level research · Four-factor scores · Model portfolios</text>
    <text x="72" y="442" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#333333">No ratings. No price targets. The sources sit next to the numbers.</text>
    <text x="72" y="560" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#999999">3,696 US companies · 500 research reports · 105 model portfolios</text>
  </svg>`;
  await sharp(Buffer.from(ogSvg))
    .composite([{ input: logo, left: 960, top: 96 }])
    .png()
    .toFile("public/og.png");

  console.log(
    "Brand assets written to public/icons, public/brand, app/favicon.ico and public/og.png",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
