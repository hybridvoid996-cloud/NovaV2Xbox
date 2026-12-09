// Targeted, idempotent recovery invitation. Dry-run unless --apply is supplied.
import fs from 'node:fs/promises';
const args=process.argv.slice(2),key=args.indexOf('--credential-file');
if(key>=0)process.env.FIREBASE_SERVICE_ACCOUNT_JSON=await fs.readFile(args[key+1],'utf8');
const {services}=await import('../server/voice-service.js');
const {db}=await services();
const start=Date.parse('2026-12-08T00:00:00-05:00'),end=start+86400000;
const prefix=n=>{const chars='-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';let s='';for(let i=0;i<8;i++){s=chars[n%64]+s;n=Math.floor(n/64)}return s};
const [roomsSnap,auditSnap]=await Promise.all([
 db.ref('novaAccountSupport/rooms').orderByChild('createdAt').startAt(start).endAt(end-1).limitToLast(500).get(),
 db.ref('novaControl/audit').orderByKey().startAt(prefix(start)).endAt(prefix(end-1)+'~').get()
]);
const rooms=Object.entries(roomsSnap.val()||{}).filter(([,r])=>r.status==='closed');
const approvals=Object.values(auditSnap.val()||{}).filter(a=>a.action==='supportApprove'&&a.at>=start&&a.at<end);
const accounts=[...new Set(approvals.map(a=>a.target).filter(v=>typeof v==='string'&&v&&!/[.#$\[\]/]/.test(v)))];
const id='recovery-retry-20261208-v1',now=Date.now(),invite={id,at:now,until:now+86400000,message:'If you could not enter Nova after account approval, would you like another recovery review? An owner will verify ownership again before approving access.'};
console.log(JSON.stringify({date:'2026-12-08',timezone:'America/New_York',closedRooms:rooms.length,approvals:approvals.length,approvedAccounts:accounts.length,apply:args.includes('--apply')}));
if(args.includes('--apply')){
 let roomInvitations=0,accountInvitations=0;
 for(const [room] of rooms){const tx=await db.ref('novaAccountSupport/rooms/'+room).transaction(r=>{if(!r)return r;if(r.status!=='closed'||r.retryInvite?.id===id)return;return {...r,expiresAt:Math.max(r.expiresAt||0,invite.until),retryInvite:invite}});if(tx.committed)roomInvitations++}
 for(const uid of accounts){const tx=await db.ref('novaAccountSupport/retryInvites/'+uid).transaction(v=>v?.id===id?undefined:invite);if(tx.committed)accountInvitations++}
 console.log(JSON.stringify({roomInvitations,accountInvitations,automaticApprovals:0,automaticSignIns:0}));
}
process.exit(0);

