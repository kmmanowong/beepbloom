const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const { I, defs } = require('./icons.js');
const fontB64 = fs.readFileSync('/home/claude/arcade/gl/fonts/fredoka-700.woff').toString('base64');
const out = process.argv[2] || __dirname + '/out';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  for (const [k, body] of Object.entries(I)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="512" height="512"><defs>${defs}</defs>${body}</svg>`;
    fs.writeFileSync(path.join(out, `ic_${k}.svg`), svg.replace('font-family="Fredoka', 'font-family="Fredoka'));
    await p.setContent(`<html><head><style>@font-face{font-family:Fredoka;src:url(data:font/woff;base64,${fontB64});font-weight:800}html,body{margin:0;background:transparent}</style></head><body>${svg}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.locator('svg').screenshot({ path: path.join(out, `ic_${k}@512.png`), omitBackground: true });
  }
  await b.close();
})();
