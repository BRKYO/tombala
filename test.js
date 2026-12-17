// Self-check for card generation: node test.js
const vm = require('vm'), fs = require('fs'), assert = require('assert');
const ctx = {};
vm.runInNewContext(fs.readFileSync(__dirname + '/game.js', 'utf8') + ';this.genCard=genCard;this.fullRows=fullRows;', ctx);

for (let code = 1000; code <= 9999; code++) {
  const g = ctx.genCard(code);
  assert.deepStrictEqual(g, ctx.genCard(String(code)), 'deterministic');
  const all = g.flat().filter(Boolean);
  assert.strictEqual(all.length, 15);
  assert.strictEqual(new Set(all).size, 15);
  g.forEach(row => assert.strictEqual(row.filter(Boolean).length, 5));
  for (let c = 0; c < 9; c++) {
    const col = g.map(r => r[c]).filter(Boolean);
    assert(col.length >= 1, 'column used');
    col.forEach(n => assert(n >= (c ? c * 10 : 1) && n <= (c === 8 ? 90 : c * 10 + 9), 'range'));
    assert.strictEqual(JSON.stringify(col), JSON.stringify([...col].sort((a, b) => a - b)), 'sorted');
  }
}
const g = ctx.genCard(4821);
assert.strictEqual(ctx.fullRows(g, () => false), 0);
assert.strictEqual(ctx.fullRows(g, n => g[0].includes(n)), 1);
assert.strictEqual(ctx.fullRows(g, () => true), 3);
console.log('ok: 9000 cards valid');
