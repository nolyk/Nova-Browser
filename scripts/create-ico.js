const toIco = require('to-ico');
const fs = require('fs');
const path = require('path');

const iconsDir = path.resolve(__dirname, '..', 'assets', 'icons', 'app-icons');

// Read all standard ICO sizes as PNG buffers
const sizes = [16, 24, 32, 48, 64, 128, 256];
const pngBuffers = sizes.map(s => {
  const f = path.join(iconsDir, `app-icon-${s}.png`);
  console.log(`Reading ${s}x${s}: ${f}`);
  return fs.readFileSync(f);
});

toIco(pngBuffers)
  .then(buf => {
    const icoPath = path.join(iconsDir, 'app-icon.ico');
    fs.writeFileSync(icoPath, buf);
    console.log(`Created: ${icoPath} (${buf.length} bytes, ${sizes.length} sizes embedded)`);

    const buildDir = path.resolve(__dirname, '..', 'build');
    if (!fs.existsSync(buildDir)) fs.mkdirSync(buildDir, { recursive: true });
    fs.writeFileSync(path.join(buildDir, 'icon.ico'), buf);
    console.log('Copied to build/icon.ico');
  })
  .catch(err => {
    console.error('Failed:', err);
    process.exit(1);
  });
