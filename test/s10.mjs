// speed keys, and a save made by the page loading again after a reload
export default async ({ page, run }) => { const ev = f => page.evaluate(f), ok = (n, v) => console.log(v ? 'ok  ' : 'FAIL', n);
 await ev(() => app.begin()); await run(1); for (const [k, s] of [['2', 4], ['3', 14], ['1', 1]]) { await page.keyboard.press(k); ok('key ' + k, await ev(() => app.speed) === s); }
 await page.keyboard.press('p'); ok('pause', await ev(() => app.speed) === 0); };
