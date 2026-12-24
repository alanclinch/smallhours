// picking the globe up by its stand and shaking it by hand
export default async ({ page, shot, run }) => { const ev = f => page.evaluate(f), M = page.mouse; await ev(() => { app.begin(); }); await run(5); await page.waitForTimeout(1300);
 await M.move(230, 620); await M.down(); for (let k = 0; k < 7; k++) { await M.move(230 + (k % 2 ? 260 : -60), 600, { steps: 3 }); await run(.05); } await shot('grab'); await M.up(); console.log('shakes', await ev(() => sim.you.shakes)); await run(1); await shot('after'); await run(6);
 await M.dblclick(640, 330); await run(2); const s = await ev(() => { const r = []; app.arm; const p = sim.all.filter(p => !p.inside); return p.length; }); console.log('outside', s); };
