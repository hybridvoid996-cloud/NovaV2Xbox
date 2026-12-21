import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFile} from 'node:fs/promises';
test('approval checks share pending work but a later gate rechecks the server',async()=>{
 const source=(await readFile(new URL('../Public/src/account-approval-gate.mjs',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace('export function','function');let count=0;
 const scope={auth:{currentUser:{uid:'alice'}},control:async()=>{count++;return {approved:true}},document:{removeEventListener(){},addEventListener(){}},setTimeout,clearTimeout,location:{reload(){}},window:{}};
 vm.runInNewContext(source+';globalThis.wait=waitForAccountApproval',scope);
 const a=scope.wait(),b=scope.wait();assert.equal(a,b);await a;assert.equal(count,1);await scope.wait();assert.equal(count,2);
});
