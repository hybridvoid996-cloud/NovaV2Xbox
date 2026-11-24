import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {conversationRows} from '../Public/src/roblox-chat.mjs';
test('chat accepts conversation responses and rejects malformed data rather than showing fake empty history',()=>{assert.deepEqual(conversationRows([{id:1},{id:'2'},{id:-1}]),[{id:1},{id:'2'}]);assert.deepEqual(conversationRows({conversations:[]}),[]);assert.throws(()=>conversationRows({errors:[]}),/conversation list/)});
test('Chat route mounts Nova conversations without opening the Roblox website',async()=>{const source=await readFile(new URL('../Public/src/roblox-shell.mjs',import.meta.url),'utf8');const route=source.split("else if(next==='Chat')")[1].split("else if(next==='Notifications')")[0];assert.match(route,/mountRobloxChat/);assert.doesNotMatch(route,/official\(|roblox.com\/chat/)});
