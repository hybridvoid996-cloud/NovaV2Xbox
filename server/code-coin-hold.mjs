export const CODE_COIN_HOLD_MS=14*86400000;
// Stored alongside redemption and balance in the same transaction. Each grant
// expires independently; redeeming another code cannot unlock an earlier grant.
export function holdCodeCoins(progress,hash,coins,now){
 const holds=progress.codeCoinHolds||={};
 for(const [id,hold] of Object.entries(holds))if(hold.until<=now)delete holds[id];
 if(coins>0)holds[hash]={coins,until:now+CODE_COIN_HOLD_MS};
}
export function transferableCoins(progress,now){
 const locked=Object.values(progress?.codeCoinHolds||{}).reduce((sum,h)=>sum+(h.until>now&&Number.isSafeInteger(h.coins)&&h.coins>0?h.coins:0),0);
 return Math.max(0,(progress?.coins||0)-locked);
}
export function checkCoinTransfer(progress,coins,now){
 if(coins<=(progress?.coins||0)&&coins>transferableCoins(progress,now))throw Error('Coins from reward codes cannot be traded or used for gifts for 14 days after redemption. Use your transferable coins or wait for the hold to expire.');
}
