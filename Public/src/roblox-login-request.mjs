// Preserve Roblox's real login origin when the proxy forwards browser headers.
// CSRF/challenge headers and responses are left intact; verification stays on Roblox.
export function robloxLoginHeaders(target,headers,novaOrigin){
 const url=new URL(target),out=headers.map(pair=>[...pair]);
 if(!['apis.roblox.com','auth.roblox.com'].includes(url.hostname)||!/^\/(?:otp-service\/v1\/|v[123]\/)/.test(url.pathname))return out;
 const local=value=>{try{return new URL(value).origin===novaOrigin}catch{return false}};
 let corrected=false;
 for(const entry of out){const key=entry[0].toLowerCase();if(key==='origin'&&local(entry[1])){entry[1]='https://www.roblox.com';corrected=true}if(key==='referer'&&local(entry[1])){entry[1]='https://www.roblox.com/login';corrected=true}}
 if(corrected)for(const entry of out)if(entry[0].toLowerCase()==='sec-fetch-site')entry[1]='same-site';
 return out;
}
export function robloxEmailLoginStatus(target,response,payload){
 const url=new URL(target);if(url.hostname!=='apis.roblox.com'||!/^\/otp-service\/v1\/(sendCode|resendCode|validateCode)$/.test(url.pathname))return null;
 if(response.status>=200&&response.status<300)return '';
 const code=typeof payload==='number'?payload:typeof payload?.code==='number'?payload.code:null;
 if(code===2)return 'Roblox rejected that code. Request a fresh code and enter it on this same sign-in screen.';
 if(code===3)return 'This Roblox email-code session expired. Start again on this sign-in screen.';
 if(code===6)return 'Roblox is limiting email-code attempts. Wait before requesting another code.';
 if(code===8)return 'Roblox does not allow email-code login from this network. Use another sign-in method offered by Roblox.';
 if(response.status===429)return 'Roblox is limiting email-code attempts. Wait before requesting another code.';
 if(response.status===403)return 'Roblox rejected this email-code request. Complete any verification shown in the Roblox screen, or use Quick Sign-in.';
 if(response.status>=400)return 'Roblox email-code login returned HTTP '+response.status+'. Try a fresh code on this same sign-in screen.';
 return null;
}

// Display only a status, never challenge metadata, codes, or session tokens.
export function robloxVerificationStatus(target,response){
 const url=new URL(target);
 if(!['auth.roblox.com','apis.roblox.com'].includes(url.hostname))return null;
 if(response.headers?.some(([name])=>name.toLowerCase()==='rblx-challenge-id'))return 'Roblox requires verification. Complete the verification in this screen; Nova is waiting for Roblox to confirm sign-in.';
 if(url.hostname==='apis.roblox.com'&&url.pathname.startsWith('/challenge/')){
  if(response.status>=400)return 'Roblox did not accept browser verification (HTTP '+response.status+'). The puzzle may be complete, but sign-in has not been approved. Restart sign-in to request a fresh verification.';
  if(response.status>=200&&response.status<300)return 'Verification submitted. Waiting for Roblox to finish sign-in…';
 }
 return null;
}

// Report connection failures without exposing URLs, cookies, challenge IDs or form data.
export function robloxVerificationConnectionStatus(target,response,error){
 let url;try{url=new URL(target)}catch{return null}
 const host=url.hostname.toLowerCase();
 const provider=['funcaptcha.com','arkoselabs.com','perimeterx.net','px-cloud.net','px-cdn.net'].some(domain=>host===domain||host.endsWith('.'+domain));
 const verification=provider||host==='www.roblox.com'&&url.pathname==='/device-probe'||host==='apis.roblox.com'&&url.pathname.startsWith('/challenge/');
 const auth=host==='auth.roblox.com'&&/^\/v[123]\/(?:signup|login)$/.test(url.pathname);
 if(!verification&&!auth)return null;
 const label=auth?'Roblox account request':'Roblox verification';
 if(error)return label+' could not reach its server. Your details have not been confirmed. Retry when the connection is available.';
 if(response?.status===429)return label+' is rate-limiting requests (HTTP 429). Wait before retrying.';
 if(response?.status>=500)return label+' returned a service error (HTTP '+response.status+'). Try again later.';
 if(verification&&response?.status>=400)return label+' rejected a request (HTTP '+response.status+'). Completing the hold button does not guarantee Roblox will approve the session.';
 return null;
}
