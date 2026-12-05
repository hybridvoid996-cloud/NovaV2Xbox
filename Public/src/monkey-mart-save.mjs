export const monkeySaveKey='monkeymart_config';
export const monkeyBackupKey='nova-monkeymart-backup';
export function readMonkeySave(raw){
 if(typeof raw!=='string'||raw.length>262144)throw Error('Start Monkey Mart and create a save first.');
 const data=JSON.parse(raw);
 if(!data||Array.isArray(data)||typeof data!=='object'||!Number.isInteger(data.numMarket)||!Array.isArray(data.have_places1)||typeof data.coins1!=='number')throw Error('This Monkey Mart save format is not supported.');
 return data;
}
export function changeMonkeySave(raw,action,amount){
 const data=readMonkeySave(raw);
 if(action==='money'){
  if(!Number.isSafeInteger(amount)||amount<0||amount>999999999)throw Error('Enter a whole amount from 0 to 999,999,999.');
  for(const key of Object.keys(data))if(/^cash[1-6CH]$/.test(key)&&typeof data[key]==='number')data[key]=amount;
 }else if(action==='gems'){
  if(!Number.isSafeInteger(amount)||amount<0||amount>999999)throw Error('Enter a whole amount from 0 to 999,999.');
  if(typeof data.amount_gems!=='number')throw Error('Gem balance is unavailable.');data.amount_gems=amount;
 }else if(action==='hats'){
  if(!Array.isArray(data.have_hats)||!data.have_hats.length||data.have_hats.some(row=>!Array.isArray(row)||typeof row[0]!=='boolean'))throw Error('Hat collection is unavailable.');
  for(const row of data.have_hats)row[0]=true;
 }else throw Error('Choose a valid Monkey Mart tool.');
 return JSON.stringify(data);
}
export function applyMonkeySave(storage,action,amount){
 const raw=storage.getItem(monkeySaveKey);readMonkeySave(raw);
 const next=action==='reset'?null:changeMonkeySave(raw,action,amount);
 storage.setItem(monkeyBackupKey,JSON.stringify({version:1,savedAt:Date.now(),raw}));
 if(next===null)storage.removeItem(monkeySaveKey);else storage.setItem(monkeySaveKey,next);
}
export function restoreMonkeySave(storage){
 const backup=JSON.parse(storage.getItem(monkeyBackupKey)||'null');
 if(backup?.version!==1)throw Error('No backup is available yet.');
 readMonkeySave(backup.raw);storage.setItem(monkeySaveKey,backup.raw);
}
