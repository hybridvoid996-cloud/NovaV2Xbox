import {readAccountApproval} from './account-approval.mjs';
import {services} from './voice-service.js';
import {isProtectedOwner} from './protected-owners.mjs';
// Auth/bootstrap/recovery must remain usable before approval. Public assets do not
// carry a Firebase bearer token; their handlers retain existing authorization.
export async function guardApprovedRequest(req,res,pathname){
 if(pathname==='/api/owner-control'||/^\/api\/(?:account-|login-handoff|secure-appeal|health)/.test(pathname))return true;
 const match=/^Bearer (.+)$/i.exec(req.headers.authorization||'');if(!match)return true;
 const {auth,db}=await services(false);let who;try{who=await auth.verifyIdToken(match[1])}catch{return true}
 const owner=isProtectedOwner(who.uid)||(await db.ref('novaChatV2/roles/'+who.uid).get()).val()==='owner';
 const approval=await readAccountApproval({db,uid:who.uid,owner});if(approval.approved)return true;
 res.statusCode=403;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify({error:'Your account is waiting for owner approval.',code:'ACCOUNT_APPROVAL_REQUIRED'}));return false;
}
