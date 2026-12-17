export async function claimKOReward({killer,victim,event,notify=()=>{}}){
 try{const {control}=await import('../control-client.js');const result=await control('battlegroundReward',{killer,victim,event});if(result.coinsWon)notify('+'+result.coinsWon.toLocaleString()+' Nova Coins');return result}catch(error){notify(error.message||'KO reward could not be confirmed.')}
}
