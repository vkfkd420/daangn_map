const fs = require('fs');
const h = fs.readFileSync(process.argv[2] || 'tmp_daangn.html', 'utf8');
const m = h.match(/window\.__remixContext = (\{.*?\});<\/script>/s);
if (!m) {
  console.log('no remix context');
  process.exit(1);
}
const ctx = JSON.parse(m[1]);
const idx = ctx.state.loaderData['routes/kr.buy-sell._index'];
if (!idx) {
  console.log('keys', Object.keys(ctx.state.loaderData));
  process.exit(1);
}
console.log('region', JSON.stringify(idx.region, null, 2));
console.log('articles', idx.allPage?.fleamarketArticles?.length);
const opts = idx.regionFilterOptions;
console.log('filterOptions type', typeof opts, Array.isArray(opts) ? opts.length : Object.keys(opts || {}).slice(0, 5));
