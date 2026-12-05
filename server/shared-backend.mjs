// Public address only; credentials stay on the primary deployment.
export const SHARED_BACKEND='https://main.dfe9ub9t2h0uu.amplifyapp.com';
export const REMOTE_BACKEND='https://main.dfe9ub9t2h0uu.amplifyapp.com';
const endpoints=new Set(['account-support','account-recovery','account-login','owner-control','chat-owner','staff-users','voice','voice-account','remote','music']);
export function withSharedBackend(endpoint,handler,{env=process.env,request=fetch}={}){
 if(!endpoints.has(endpoint))throw Error('Unsupported shared endpoint');
 return async(req,res)=>{
  const primary=endpoint==='remote'?REMOTE_BACKEND:SHARED_BACKEND;
  const host=String(req.headers?.host||'').toLowerCase();
  if(env.FIREBASE_SERVICE_ACCOUNT_JSON||host===new URL(primary).host)return handler(req,res);
  const reply=(status,error)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify({error}))};
  if(req.headers?.['x-nova-shared-hop'])return reply(503,'The primary Nova backend needs its server configuration.');
  if(!['POST','GET'].includes(req.method))return reply(405,'Unsupported request method.');
  try{
   const bodyLimit=endpoint==='owner-control'?3200000:250000;
   let body;if(req.method==='POST'){
    if(req.body!==undefined)body=typeof req.body==='string'?req.body:JSON.stringify(req.body);
    else{body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>bodyLimit)return reply(413,'Request too large.')}}
    if(Buffer.byteLength(body)>bodyLimit)return reply(413,'Request too large.');
   }
   const headers={'Content-Type':'application/json','X-Nova-Shared-Hop':'1'};
   if(req.headers?.authorization)headers.Authorization=req.headers.authorization;
   let aiGeneration=false;try{const payload=JSON.parse(body||'{}');aiGeneration=endpoint==='owner-control'&&payload.action==='aiWorkspace'&&payload.op==='generate'}catch{}
   const response=await request(primary+'/api/'+endpoint,{method:req.method,headers,body,redirect:'error',signal:AbortSignal.timeout(aiGeneration?95000:endpoint==='account-support'?40000:endpoint==='owner-control'?35000:12000)});
   const result=await response.text();
   try{const data=JSON.parse(result);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid response')}catch{return reply(503,response.status===402||/^\s*Payment required/i.test(result)?'The main Nova backend is restricted by Vercel. The site owner needs to check Vercel usage and billing.':'The main Nova backend returned an unavailable response. Try again shortly.')}
   if(endpoint==='owner-control'&&response.status===400){
    let payload;try{payload=JSON.parse(body||'{}')}catch{}
    if(['updateReact','storeCasino','storeMarket','hoopsReward','aiWorkspace','chatMutualFriends','chatFriendRequest','chatDirectory','chatRequests','chatRequestSend','chatRequestAccept','chatRequestIgnore','rankPulse','rankProfile','rankBoard','rankMusic','rankMovie','dailyRewardsStatus','streakClaim','streakRestore','streakProfile','friendInviteCreate','friendInviteClaim'].includes(payload?.action)&&JSON.parse(result).error==='Unknown action.')return reply(503,'The latest Nova features need to be published to the main account server.');
   }
   // Keep local tool fixes current, after the primary backend authorizes this user.
   let output=result;
   if(endpoint==='owner-control'&&response.ok&&/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)){
    let payload;try{payload=JSON.parse(body||'{}')}catch{}
    const approved=JSON.parse(result);
    if(payload?.action==='buildNowTools'&&typeof approved.code==='string'){
     const {buildNowTools}=await import('./buildnow-tools.mjs');output=JSON.stringify({...approved,code:await buildNowTools()});
    }
   }
   res.statusCode=response.status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(output);
  }catch{return reply(503,'The shared Nova backend is unavailable. Try again shortly.')}
 }
}
