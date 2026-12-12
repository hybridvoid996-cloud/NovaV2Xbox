export function musicPlaybackLabel(snapshot,catalog='Music'){
 if(!snapshot.track)return {text:'Ready to play',state:'idle'};
 const providers={alternative:'Void',void:'Void',noah:'Noah',niche:'Niche',zenith:'Zenith',abs:'Abstract',ach:'Achcroma',tb:'TB Music',reading:'Reading',soundcloud:'SoundCloud'};
 const provider=providers[snapshot.provider]||providers[String(snapshot.track.id).split(':')[0]]||catalog;
 const state=snapshot.error?'error':snapshot.busy?'loading':snapshot.playing?'playing':'paused';
 return {text:provider+' · '+({error:'Reconnect',loading:'Connecting',playing:'Playing',paused:'Paused'}[state]),state};
}
