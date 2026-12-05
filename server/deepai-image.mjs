export async function deepAIImage(request,{prompt,key,signal}){
 if(!key)throw Error('DeepAI image generation is not configured yet. The owner needs to add a DeepAI API key.');
 const response=await request('https://api.deepai.org/api/text2img',{method:'POST',headers:{'Content-Type':'application/json','api-key':key},body:JSON.stringify({text:prompt,width:'512',height:'512'}),signal});
 if(!response.ok)throw Error(response.status===429?'DeepAI is busy. Try again shortly.':response.status===401||response.status===403?'DeepAI rejected its server key or access.':response.status===402?'DeepAI needs API credit before it can generate images.':'DeepAI could not generate this image. No Nova tokens were charged.');
 const result=await response.json();let url;try{url=new URL(result.output_url)}catch{throw Error('DeepAI returned no image.')}if(url.protocol!=='https:'||url.username||url.password||!(url.hostname==='deepai.org'||url.hostname.endsWith('.deepai.org')))throw Error('DeepAI returned an unsupported image address.');
 return {text:'Here is your generated image.',imageUrl:url.href,model:'deepai:image',provider:'DeepAI',usage:{totalTokens:null}};
}
