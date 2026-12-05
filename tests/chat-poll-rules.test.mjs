// Poll votes are saved as number-emoji reactions; the database rules must allow every one of them,
// or voting fails with "permission_denied".
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const POLL=['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'];
const key=e=>Array.from(e).map(c=>c.codePointAt(0).toString(16)).join('-');
test('every poll choice is an allowed reaction in channels, DMs and group chats',async()=>{
 const rules=JSON.parse(await readFile(new URL('../firebase-voice.rules.json',import.meta.url),'utf8')).rules.novaChatV2.reactions;
 const source=await readFile(new URL('../Public/src/nchat/messages.mjs',import.meta.url),'utf8');
 for(const e of POLL)assert.ok(source.includes(e),'the chat still uses '+e+' for polls');
 for(const area of ['channels','dms','groupMessages']){const text=JSON.stringify(rules[area]);
  for(const e of POLL){assert.ok(text.includes("$emoji === '"+key(e)+"' && newData.val() === '"+e+"'"),area+' allows '+e);assert.ok(text.includes("newData.val() === '"+e+"'"),area+' allows '+e+' in the old single-value form')}}
});
