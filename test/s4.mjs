// the big moments
export default async ({ page, shot, run }) => {
  const ev = (f, a) => page.evaluate(f, a); await ev(() => { app.begin(); app.snd.start = () => {}; }); await run(2); await page.waitForTimeout(1300);
  const fast = async (cond, max) => ev(([c, m]) => { const f = new Function('return ' + c); const t = performance.now(); for (let i = 0; i < m && performance.now() - t < 25000; i++) { sim.step(.5); sim.physics(.1); if (i % 4 === 0 && f()) return true; } return !!f(); }, [cond, max]);
  const look = (x, z, d, p = .55) => ev(([x, z, d, p]) => { app.select(null); Object.assign(app.want, { tx: x, tz: z, ty: .5, dist: d, pitch: p }); }, [x, z, d, p]);
  await ev(() => { app.dropNote('Mind the goose. It has been thinking.'); }); await run(16); await shot('note');
  await ev(() => { sim.you.aware = 20; sim.you.taps = 2; }); console.log('question', await fast('sim.question', 6000)); await ev(() => app.lookAtGreen()); await run(4); await shot('hello');
  await ev(() => sim.tapGlass(1)); await run(2); await shot('answer');
  await ev(() => { sim.snow.air = 0; sim.flags.elected = 'pending'; sim.meetQ.unshift({ type: 'election' }); }); console.log('election', await fast('sim.meeting && sim.meeting.phase === "talk" && sim.meeting.type === "election"', 6000)); await look(-.6, 1.6, 9, .5); await run(8); await shot('meeting');
  await fast('!sim.meeting', 1500); await ev(() => { sim.meetQ.unshift({ type: 'dance', why: 'Christmas' }); }); console.log('dance', await fast('sim.meeting && sim.meeting.phase === "dance"', 6000)); await look(-.6, 1.6, 10, .5); await run(5); await shot('dance');
  await fast('!sim.meeting', 1500); await ev(() => sim.setWeather('thaw', 900, true)); console.log('ice', await fast('sim.all.some(p => p.inwater)', 9000)); await look(5.4, 3.6, 8, .6); await run(3); await shot('pond');
  await ev(() => sim.setWeather('still', 900, true)); console.log('ghost', await fast('sim.ghost', 9000)); await ev(() => { const g = sim.ghost; app.flyTo({x:g.x,z:g.z}); app.want.dist=8; }); await run(3); await ev(() => app.doShake(.9, .5, .2)); await run(1.8); await shot('ghost');
  await fast('sim.hour > 10 && sim.hour < 15', 6000); await ev(() => sim.drop('note', 1, 2, 'Ida Nott')); console.log('ida', await fast('!sim.people.ida.hidden', 4000)); await ev(() => app.select('person', 'ida')); await run(9); await shot('ida');
};
