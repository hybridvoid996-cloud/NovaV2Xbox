import {randomUUID} from 'node:crypto';
export const KEEP_CHANNELS=['welcome','announcements','updates','leaks','links','owner-lounge','report'];
export const PUBLIC_CHANNELS=['general','community-links','ai-assistance','suggestions'];
export async function manageServer(db,uid,b){
 // Staff inbox clean-up: any staff member (owner, admin or moderator) can delete reports and suggestions.
 if(b.kind==='deleteTicket'||b.kind==='clearTickets'){
  const [role,access]=await Promise.all([db.ref('novaChatV2/roles/'+uid).get(),db.ref('novaChatV2/staffAccess/'+uid+'/moderator').get()]);
  if(!['owner','admin','moderator'].includes(role.val())&&access.val()!==true)throw Error('Only staff can manage the inbox.');
  const key=/^[A-Za-z0-9_-]{1,128}$/;
  if(b.kind==='deleteTicket'){
   if(!key.test(b.uid||'')||!key.test(b.id||''))throw Error('Choose a ticket.');
   await db.ref().update({['novaChatV2/feedback/'+b.uid+'/'+b.id]:null,['novaChatV2/feedbackReplies/'+b.uid+'/'+b.id]:null});
   return {ok:true,deleted:1};
  }
  if(b.confirm!=='CLEAR INBOX')throw Error('Type CLEAR INBOX to confirm.');
  const all=(await db.ref('novaChatV2/feedback').get()).val()||{};const patch={};let n=0;
  for(const [owner,tickets]of Object.entries(all))for(const id of Object.keys(tickets||{})){if(b.only&&tickets[id]?.kind!==b.only)continue;patch['novaChatV2/feedback/'+owner+'/'+id]=null;patch['novaChatV2/feedbackReplies/'+owner+'/'+id]=null;n++}
  if(n)await db.ref().update(patch);return {ok:true,deleted:n};
 }
 if((await db.ref('novaChatV2/roles/'+uid).get()).val()!=='owner')throw Error('Only owners can manage server roles and channels.');
 const root='novaChatV2/',valid=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v),name=String(b.name||'').trim();
 if(b.kind==='appearance'){const old=(await db.ref(root+'server').get()).val()||{};if(!name||name.length>40)throw Error('Use a server name of 1–40 characters.');const image=v=>typeof v==='string'&&v.length<=1000000&&(!v||/^https:\/\/|^data:image\/(png|jpeg|webp|gif);base64,/.test(v));if(!image(b.icon||'')||!image(b.banner||''))throw Error('Use an HTTPS image or uploaded image.');await db.ref(root+'server').set({...old,name,description:String(b.description||'').slice(0,400),icon:b.icon||'',banner:b.banner||''});return {ok:true}}
 if(b.kind==='deleteCategory'){if(!valid(b.id))throw Error('Choose a category.');const channels=(await db.ref(root+'serverChannels').get()).val()||{};if(Object.values(channels).some(c=>c.category===b.id))throw Error('Move or remove the category’s channels first.');await db.ref(root+'serverCategories/'+b.id).remove();return {ok:true}}
 if(b.kind==='deleteRole'){if(!valid(b.id)||!(await db.ref(root+'customRoles/'+b.id).get()).exists())throw Error('Choose a custom role.');await db.ref(root+'customRoles/'+b.id).remove();const members=(await db.ref(root+'memberRoles').get()).val()||{};for(const [person,roles]of Object.entries(members))if(roles[b.id]){await db.ref(root+'memberRoles/'+person+'/'+b.id).remove();await refreshAccess(db,person)}return {ok:true}}
 if(b.kind==='category'){if(name.length<1||name.length>40)throw Error('Use a category name under 40 characters.');const id=b.id||randomUUID();if(!valid(id))throw Error('Invalid category.');await db.ref(root+'serverCategories/'+id).set({name,order:Number.isFinite(Number(b.order))?Number(b.order):Date.now()});return {ok:true}}
 if(b.kind==='channel'){if(!/^[a-z0-9-]{1,40}$/.test(name))throw Error('Use lowercase letters, numbers and hyphens.');if(!valid(b.category)||!(await db.ref(root+'serverCategories/'+b.category).get()).exists())throw Error('Choose a category.');if(['welcome','general','announcements','updates','links','leaks','report','suggestions','owner-lounge','ai-assistance','community-links'].includes(name))throw Error('That channel name is reserved.');const id=b.id||name;if(!valid(id))throw Error('Invalid channel.');if(b.id&&!(await db.ref(root+'serverChannels/'+id).get()).exists())throw Error('Channel no longer exists.');if(!b.id&&(await db.ref(root+'serverChannels/'+id).get()).exists())throw Error('That channel exists. Choose it to edit.');await db.ref(root+'serverChannels/'+id).set({name,category:b.category,staffOnly:b.staffOnly===true,readOnly:b.readOnly===true,topic:String(b.topic||'').slice(0,200),order:Number(b.order)||0,slowMode:Math.max(0,Math.min(3600,Math.trunc(Number(b.slowMode)||0)))});return {ok:true}}
 if(b.kind==='role'){if(name.length<1||name.length>30)throw Error('Use a role name under 30 characters.');if(!/^#[0-9a-f]{6}$/i.test(b.from)||!/^#[0-9a-f]{6}$/i.test(b.to))throw Error('Choose two gradient colors.');const id=b.id||randomUUID();if(!valid(id)||['owner','admin','moderator','member','RobloxAccess','nitro'].includes(id))throw Error('Invalid custom role ID.');await db.ref(root+'customRoles/'+id).set({name,from:b.from,to:b.to,permission:['administrator','moderator','member'].includes(b.permission)?b.permission:'member',order:Number(b.order)||0});const members=(await db.ref(root+'memberRoles').get()).val()||{};for(const [person,roles]of Object.entries(members))if(roles[id])await refreshAccess(db,person);return {ok:true}}
 if(b.kind==='assign'){if(!valid(b.uid)||!(await db.ref('novaAccounts/'+b.uid).get()).exists()||!valid(b.role)||!(await db.ref(root+'customRoles/'+b.role).get()).exists())throw Error('Choose a user and a custom role.');await db.ref(root+'memberRoles/'+b.uid+'/'+b.role).set(b.enabled===false?null:true);await refreshAccess(db,b.uid);return {ok:true}}
 // Owner reset: clears public channel history but keeps owner-only channels (and their history),
 // read-only/staff custom channels, reports (stored separately) and every DM / group message.
 if(b.kind==='resetPublic'){
  if(b.confirm!=='CLEAR PUBLIC CHAT')throw Error('Type CLEAR PUBLIC CHAT to confirm.');
  const custom=(await db.ref(root+'serverChannels').get()).val()||{};
  const cleared=[...new Set([...PUBLIC_CHANNELS,...Object.entries(custom).filter(([id,c])=>valid(id)&&!c?.readOnly&&!c?.staffOnly).map(([id])=>id)])].filter(id=>!KEEP_CHANNELS.includes(id));
  const patch={};for(const id of cleared){patch[root+'channels/'+id]=null;patch[root+'reactions/channels/'+id]=null;patch[root+'typing/channels/'+id]=null}
  if(cleared.length)await db.ref().update(patch);
  return {ok:true,cleared};
 }
 if(b.kind==='deleteChannel'){if(!valid(b.id))throw Error('Invalid channel.');await db.ref(root+'serverChannels/'+b.id).remove();return {ok:true}}
 throw Error('Choose a server setting.');
}
async function refreshAccess(db,uid){const definitions=(await db.ref('novaChatV2/customRoles').get()).val()||{},roles=(await db.ref('novaChatV2/memberRoles/'+uid).get()).val()||{};const permissions=Object.keys(roles).map(id=>definitions[id]?.permission);await db.ref('novaChatV2/staffAccess/'+uid).set({administrator:permissions.includes('administrator'),moderator:permissions.some(p=>['administrator','moderator'].includes(p))})}

