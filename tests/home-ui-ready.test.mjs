import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../Public/src/home-ui-ready.js',import.meta.url),'utf8');
function setup(){let timeout;const window={};vm.runInNewContext(source,{window,setTimeout:fn=>(timeout=fn,1),clearTimeout(){}});return {ui:window.NovaHomeUI,expire:()=>timeout()}}
test('home stays locked until both current menus finish, regardless of order',async()=>{for(const order of [['shell','library'],['library','shell']]){const {ui}=setup();let complete=false;const pending=ui.wait().then(()=>complete=true);ui.ready(order[0]);await Promise.resolve();await Promise.resolve();assert.equal(complete,false);ui.ready(order[1]);await pending;assert.equal(complete,true)}});
test('already loaded menus do not delay startup',async()=>{const {ui}=setup();ui.ready('shell');ui.ready('library');await ui.wait()});
test('a failed menu load produces a retry error rather than opening legacy menus',async()=>{const {ui,expire}=setup();const pending=ui.wait();ui.ready('shell');expire();await assert.rejects(pending,/menus could not finish loading/)});
