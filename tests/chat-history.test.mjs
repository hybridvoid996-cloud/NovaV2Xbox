import test from 'node:test';import assert from 'node:assert/strict';
import {watchMessageHistory} from '../Public/src/chat-history.mjs';
test('history starts small, pages only on demand, and preserves live deletions',async()=>{
 let emit,stopped=false,limit,latest,status,calls=0;const api={watch(path,fn,error,count){emit=fn;limit=count;return()=>stopped=true},async messagePage(path,before,count){calls++;assert.equal(before,'b');assert.equal(count,2);return {a:{text:'old'}}}};
 const history=watchMessageHistory({api,path:'dms/a/b/messages',pageSize:2,onChange:(v,s)=>{latest=v;status=s},onError:e=>{throw e}});
 emit({b:{text:'one'},c:{text:'two'}});assert.equal(limit,2);assert.equal(calls,0);assert.equal(status.hasOlder,true);
 await history.loadOlder();assert.equal(calls,1);assert.equal(status.hasOlder,false);assert.deepEqual(Object.keys(latest),['a','b','c']);
 emit({c:{text:'edited'},d:{text:'new'}});assert.equal(latest.b.text,'one');assert.equal(latest.c.text,'edited');
 emit({d:{text:'new'}});assert.equal(latest.c.text,'edited'); // c rolled out of a full moving window
 emit({c:{text:'edited'},d:{text:'new'}});emit({c:{text:'edited'}});assert.equal(latest.d,undefined);
 history.dispose();assert.equal(stopped,true);await history.loadOlder();assert.equal(calls,1);
});
test('concurrent clicks share one page request and disposed views ignore its result',async()=>{
 let emit,resolve,changes=0,calls=0;const api={watch(p,fn){emit=fn;return()=>{}},messagePage(){calls++;return new Promise(r=>resolve=r)}};
 const h=watchMessageHistory({api,path:'test',pageSize:1,onChange:()=>changes++,onError:e=>{throw e}});emit({b:{}});
 const pending=h.loadOlder();await h.loadOlder();assert.equal(calls,1);h.dispose();const before=changes;resolve({a:{}});await pending;assert.equal(changes,before);
});
