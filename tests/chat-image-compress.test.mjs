import test from 'node:test';import assert from 'node:assert/strict';
import {compressChatImage} from '../Public/src/chat-image-compress.mjs';
test('large still images shrink within the payload target and release decoded graphics',async()=>{
 const old={createImageBitmap:globalThis.createImageBitmap,document:globalThis.document};let closed=false,canvas;
 globalThis.createImageBitmap=async()=>({width:4000,height:3000,close(){closed=true}});
 globalThis.document={createElement:()=>canvas={width:0,height:0,getContext:()=>({drawImage(){}}),toDataURL:()=> 'data:image/webp;base64,'+'a'.repeat(canvas.width>1000?400000:200000)}};
 try{const data=await compressChatImage({type:'image/png',size:2*1024*1024});assert.ok(data.length<=350000);assert.ok(canvas.width<=1600);assert.equal(closed,true)}finally{Object.assign(globalThis,old)}
});
test('unsupported files and oversized animated GIFs are rejected',async()=>{
 await assert.rejects(compressChatImage({type:'image/svg+xml',size:20}));await assert.rejects(compressChatImage({type:'image/gif',size:3*1024*1024}));
});
