import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {route,applyControl,fps} from '../tools/route.mjs';
import {Game} from '../src/game.js';
test('single take is 15–25 seconds of ordinary play with no state overrides',()=>{
  const {events,frames,mode,seconds}=route();
  assert.equal(mode,'end');assert.ok(seconds>=15&&seconds<=25);
  const fresh=new Game();fresh.start();
  for(const frame of frames){
    const c=frame.command;
    assert.ok(Object.keys(c).every(k=>['dt','look','input','action','turn','dir'].includes(k)));
    assert.equal(c.dt,1/fps);
    assert.ok(Math.hypot(c.input.x,c.input.z)<1.001);
    if(c.look)assert.ok(Math.abs(c.look[0])<.12,'no sudden camera change');
    if(c.turn!==undefined)assert.ok(fresh.mode==='panel'&&fresh.panelMix>.935);
    if(c.action==='use')assert.ok(fresh.canUse);
    applyControl(fresh,c);
    assert.equal(frame.mode,fresh.mode);assert.equal(frame.z,fresh.player.z);
  }
  assert.equal(fresh.mode,'end');
  assert.equal(fresh.moves,9);
  assert.equal(fresh.flash,false);
  assert.equal(frames.length,24*fps);
  assert.ok(fresh.flow.connected);
  for(const e of ['jump','land','panel','pump','return','torch','finish'])assert.ok(events.some(({name})=>name===e));
});
