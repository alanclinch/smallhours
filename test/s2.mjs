export default async ({ page, shot, run }) => { await page.evaluate(() => { app.begin(); sim.off += 0; }); await run(28); await page.waitForTimeout(1300); await shot('dusk');
 await page.evaluate(() => { app.turn(170); app.dialEnd(170); }); await run(12); await shot('night');
 await page.evaluate(() => { Object.assign(app.want, { dist: 13, tx: -4, tz: -1.5, ty: .8, pitch: .42 }); }); await run(4); await shot('nightnear');
 await page.evaluate(() => { app.select('house', 'pub'); }); await run(4); await shot('pub');
 await page.evaluate(() => { app.home(); }); await run(2); await page.evaluate(() => app.doShake(.9, .7, .5)); await run(.9); await shot('shake1'); await run(2.2); await shot('shake2');
 await page.evaluate(() => { const p = sim.all.find(p => !p.inside); if (p) app.select('person', p.id); }); await run(3); await shot('aftershake'); await run(12); await shot('later'); };
