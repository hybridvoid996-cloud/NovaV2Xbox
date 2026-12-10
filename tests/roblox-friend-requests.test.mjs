import test from 'node:test';import assert from 'node:assert/strict';
import {createFriendRequestPoller} from '../Public/src/roblox-friend-requests.mjs';
import {mountFriendActions} from '../Public/src/roblox-friend-actions.mjs';
test('request polling announces only new incoming requests, retaining state across a temporary failure',async()=>{
 let rows=[{id:2,name:'Player'}],fail=false;const updates=[],notices=[];
 const poller=createFriendRequestPoller({friends:{requests:async()=>{if(fail)throw Error('offline');return {data:rows}}},onUpdate:r=>updates.push(r.map(p=>p.id)),onNew:r=>notices.push(r.map(p=>p.id))});
 await poller.refresh();await poller.refresh();fail=true;await poller.refresh();fail=false;rows=[...rows,{id:3,name:'New player'}];await poller.refresh();assert.deepEqual(notices,[[2],[3]]);assert.deepEqual(updates,[[2],[2],[2,3]]);poller.dispose();
});
test('saved seen requests update the badge without notifying again, and disposed accounts cannot notify',async()=>{
 const notices=[];let complete;const poller=createFriendRequestPoller({seen:[2],friends:{requests:async()=>({data:[{id:2}]})},onNew:r=>notices.push(r)});await poller.refresh();assert.equal(notices.length,0);poller.dispose();
 const pending=createFriendRequestPoller({friends:{requests:()=>new Promise(resolve=>complete=resolve)},onNew:r=>notices.push(r)});const run=pending.refresh();pending.dispose();complete({data:[{id:4}]});await run;assert.equal(notices.length,0);
});
function node(){return {children:[],textContent:'',isConnected:true,setAttribute(){},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=[...items]}}}
async function fixture(run){const original=globalThis.document;globalThis.document={createElement:node,hidden:false};try{await run()}finally{globalThis.document=original}}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('unknown (-1) friend status offers Add friend even when status lookup fails',()=>fixture(async()=>{
 const host=node();let sent=0;const ui=mountFriendActions(host,{id:2},{account:{id:1},status:-1,friends:{statuses:async()=>{throw Error('offline')},send:async()=>{sent++}}});await settle();assert.equal(host.children[0].textContent,'Add friend');assert.equal(host.children[0].disabled,false);await host.children[0].onclick();assert.equal(sent,1);assert.equal(host.children[0].textContent,'Request sent');ui.dispose();
}));
test('accepting a request offers Message and calls the selected person only',()=>fixture(async()=>{
 const host=node(),person={id:2,name:'Player'};let accepted=0,messaged;const ui=mountFriendActions(host,person,{account:{id:1},status:3,friends:{accept:async id=>accepted=id},onChat:p=>messaged=p});await host.children[0].onclick();assert.equal(accepted,2);assert.equal(host.children[1].textContent,'Message');host.children[1].onclick();assert.equal(messaged,person);ui.dispose();
}));
test('a Roblox write failure leaves Add friend available and does not claim success',()=>fixture(async()=>{
 const host=node();const ui=mountFriendActions(host,{id:2},{account:{id:1},status:0,friends:{send:async()=>{throw Error('Privacy restriction')}}});await host.children[0].onclick();assert.equal(host.children[0].textContent,'Add friend');assert.match(host.children.at(-1).textContent,/Privacy/);ui.dispose();
}));
