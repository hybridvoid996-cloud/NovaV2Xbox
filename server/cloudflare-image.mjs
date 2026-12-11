export function cloudflareImageReady(env){return /^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID||'')&&!!env.CLOUDFLARE_AI_TOKEN?.trim();}
export async function cloudflareImage(request,{prompt,env,signal}){
 if(!cloudflareImageReady(env))throw Error('Nova image generation needs its Cloudflare connection configured.');
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>2048)throw Error('Describe your image in 2,048 characters or fewer.');
 const response=await request('https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+'/ai/run/@cf/black-forest-labs/flux-1-schnell',{method:'POST',headers:{Authorization:'Bearer '+env.CLOUDFLARE_AI_TOKEN.trim(),'Content-Type':'application/json'},body:JSON.stringify({prompt:prompt.trim(),steps:4}),signal});
 if(!response.ok)throw Error(response.status===429?'The image service reached its limit or is busy. Please try later. No Nova tokens were charged.':response.status===401||response.status===403?'Cloudflare rejected Nova’s image API permissions.':'The image service could not generate your image. No Nova tokens were charged.');
 const data=await response.json();const image=data?.result?.image;
 if(data.success===false||typeof image!=='string'||image.length>2800000||!/^[A-Za-z0-9+/]+={0,2}$/.test(image))throw Error('The image service returned no valid image.');
 const bytes=Buffer.from(image,'base64');const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255,png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));if(!jpeg&&!png)throw Error('The image service returned an unsupported image.');
 return {text:'Here is your generated image.',imageUrl:'data:image/'+(jpeg?'jpeg':'png')+';base64,'+image,model:'cloudflare:image',provider:'Cloudflare · FLUX.1 Schnell',usage:{totalTokens:null}};
}
