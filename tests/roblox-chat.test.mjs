import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {conversationRows} from '../Public/src/roblox-chat.mjs';
import {participants,messageRows,createChatAPI} from '../Public/src/roblox-chat-api.mjs';

test('modern conversation participants and messages retain account identity and time order',()=>{
 const row={id:'9007199254740993',participant_user_ids:[1,2],user_data:{2:{display_name:'Friend'}}};
 assert.equal(conversationRows({conversations:[row]})[0].id,'9007199254740993');
 assert.equal(participants(row)[1].display_name,'Friend');
 assert.deepEqual(messageRows({messages:[{id:2,created_at:'2026-11-30T12:00:00Z'},{id:1,created_at:'2026-11-30T11:00:00Z'}]}).map(m=>m.id),[1,2]);
});

test('chat sends modern payload, retries CSRF once and requires confirmed delivery',async()=>{
 const calls=[],encode=data=>new TextEncoder().encode(JSON.stringify(data)).buffer;
 const api=createChatAPI(async request=>{calls.push(request);return calls.length===1?{status:403,headers:[['x-csrf-token','fixture']],body:encode({})}:{status:200,headers:[],body:encode({messages:[{id:'message-1',status:'success'}]})}});
 await api.send('9007199254740993','Test');
 assert.deepEqual(JSON.parse(new TextDecoder().decode(calls[1].body)),{conversation_id:'9007199254740993',messages:[{content:'Test'}]});
 assert.match(calls[1].url,/platform-chat-api\/v1\/send-messages$/);
 const unconfirmed=createChatAPI(async()=>({status:200,headers:[],body:encode({messages:[]})}));
 await assert.rejects(unconfirmed.send('1','Test'),/confirm delivery/);
});

test('chat preserves Roblox verification and distinguishes expired sessions and service failures',async()=>{
 const encode=data=>new TextEncoder().encode(JSON.stringify(data)).buffer;
 let calls=0;const challenged=createChatAPI(async()=>{calls++;return {status:403,headers:[['rblx-challenge-id','fixture'],['x-csrf-token','fixture']],body:encode({})}});
 await assert.rejects(challenged.send('1','Test'),/verification/);assert.equal(calls,1);
 for(const [status,message]of [[401,/expired/],[403,/permissions/],[429,/too many/],[503,/temporarily unavailable/]]){
  await assert.rejects(createChatAPI(async()=>({status,headers:[],body:encode({})})).list(),message);
 }
});
test('chat accepts conversation responses and rejects malformed data rather than showing fake empty history',()=>{assert.deepEqual(conversationRows([{id:1},{id:'2'},{id:-1}]),[{id:1},{id:'2'}]);assert.deepEqual(conversationRows({conversations:[]}),[]);assert.throws(()=>conversationRows({errors:[]}),/conversation list/)});
test('Chat route mounts Nova conversations without opening the Roblox website',async()=>{const source=await readFile(new URL('../Public/src/roblox-shell.mjs',import.meta.url),'utf8');const route=source.split("else if(next==='Chat')")[1].split("else if(next==='Notifications')")[0];assert.match(route,/mountRobloxChat/);assert.doesNotMatch(route,/official\(|roblox.com\/chat/)});
