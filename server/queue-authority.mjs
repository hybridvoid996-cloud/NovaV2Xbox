import {STALE_MS} from './nova-queue.mjs';
export async function hasQueueAdmission(db,uid,now=Date.now()){
 const active=(await db.ref('novaQueue/active/'+uid).get()).val();
 return !!active&&Object.values(active.tabs||{}).some(at=>Number(at)>now-STALE_MS);
}
export const isQueueGameAction=action=>['hoopsReward','novaFlip','battlegroundReward','battlegroundGift'].includes(action);
export async function hasQueueWaiting(db,uid,now=Date.now()){
 const waiting=(await db.ref('novaQueue/waiting/'+uid).get()).val();
 return !!waiting&&Object.values(waiting.tabs||{}).some(at=>Number(at)>now-STALE_MS);
}
export const queueSafeAction=action=>/^(?:account|support|recovery|queue)/.test(action)||['status','appeal','public','liveFeed','codeAnnouncements','gameStatuses','syncChatProfile','aiWorkspace','chatAIMessage','rankProfile','rankBoard','leaderboardProfile','dailyRewardsStatus'].includes(action);
