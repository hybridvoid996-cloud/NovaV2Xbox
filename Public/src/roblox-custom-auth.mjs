// User-initiated authentication goes directly to Roblox through the local engine's TLS transport.
// Never log, persist or send form passwords/codes to Nova's application backend.
export function createRobloxCustomAuth(upstream){
 let csrf='',otpSession='';
 const allowed=new Set(['https://auth.roblox.com/v2/login','https://apis.roblox.com/otp-service/v1/sendCode','https://apis.roblox.com/otp-service/v1/validateCode']);
 async function post(url,data){
  if(!allowed.has(url))throw Error('Unsupported Roblox sign-in endpoint.');
  const send=()=>upstream({url,method:'POST',headers:[['content-type','application/json'],['accept','application/json'],...(csrf?[['x-csrf-token',csrf]]:[])],body:new TextEncoder().encode(JSON.stringify(data)).buffer});
  let response=await send();const header=name=>response.headers.find(([k])=>k.toLowerCase()===name)?.[1];
  // Roblox's ordinary CSRF handshake permits one replay. Never replay a challenge.
  if(response.status===403&&header('x-csrf-token')&&!header('rblx-challenge-id')){csrf=header('x-csrf-token');response=await send()}
  let result;try{result=JSON.parse(new TextDecoder().decode(response.body))}catch{result={}}
  if(header('rblx-challenge-id')||result.twoStepVerificationData){const error=Error('Roblox requires account or browser verification. Complete the Roblox verification step to continue.');error.verificationRequired=true;throw error}
  if(response.status<200||response.status>=300){const code=typeof result==='number'?result:result.errors?.[0]?.code;const message=response.status===429||code===6?'Too many sign-in attempts. Wait before trying again.':code===2?'Roblox rejected those details or that code. Please check them.':code===8?'Roblox has restricted this sign-in method on the current network.':'Roblox could not complete sign-in (HTTP '+response.status+').';throw Error(message)}
  return result;
 }
 return {
  async password(identifier,password){if(!identifier.trim()||!password)throw Error('Enter your username and password.');return post('https://auth.roblox.com/v2/login',{ctype:identifier.includes('@')?'Email':'Username',cvalue:identifier.trim(),password})},
  async sendEmail(email){const result=await post('https://apis.roblox.com/otp-service/v1/sendCode',{origin:'login',contactType:'email',contactValue:email.trim()});if(!result.otpSessionToken)throw Error('Roblox did not start an email-code session.');otpSession=result.otpSessionToken;},
  async emailCode(code){if(!otpSession)throw Error('Request an email code first.');await post('https://apis.roblox.com/otp-service/v1/validateCode',{origin:'login',contactType:'email',otpSessionToken:otpSession,passCode:code});const result=await post('https://auth.roblox.com/v2/login',{ctype:'EmailOtpSessionToken',cvalue:otpSession,password:code});otpSession='';return result;},
  clear(){otpSession='';csrf=''}
 };
}
