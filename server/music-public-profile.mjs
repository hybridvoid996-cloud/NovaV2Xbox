export function musicProfileSource(value,provider='Spotify'){
 const text=String(value||'').trim();let u;
 try{u=new URL(text)}catch{if(provider==='Spotify'&&/^[A-Za-z0-9._-]{1,100}$/.test(text))u=new URL('https://open.spotify.com/user/'+text);else if(provider==='Apple Music'&&/^@?[A-Za-z0-9._-]{1,100}$/.test(text))u=new URL('https://music.apple.com/profile/'+text.replace(/^@/,''));else throw Error('Enter a username or a full public profile link.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use a public music profile.');
 if(u.hostname==='open.spotify.com'&&/^\/user\/[A-Za-z0-9._-]{1,100}\/?$/.test(u.pathname))return {provider:'Spotify',url:u.origin+u.pathname};
 if(u.hostname==='music.apple.com'&&/^\/(?:[a-z]{2}\/)?profile\/[A-Za-z0-9@._-]{1,100}\/?$/.test(u.pathname))return {provider:'Apple Music',url:u.origin+u.pathname};
 throw Error('Use a Spotify or Apple Music public profile link.');
}
export function parseMusicProfile(html,source){
 const clean=html.replace(/\\u002[fF]|\\\//g,'/').replace(/&amp;/g,'&');const found=new Map();
 const pattern=source.provider==='Spotify'?/https:\/\/open\.spotify\.com\/playlist\/[A-Za-z0-9]{22}/g:/https:\/\/music\.apple\.com\/[a-z]{2}\/playlist\/[A-Za-z0-9._%-]+\/pl\.[A-Za-z0-9.-]+/g;
 for(const m of clean.matchAll(pattern))found.set(m[0],{url:m[0],name:'Public playlist '+(found.size+1)});
 for(const match of clean.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)){
  let u;try{u=new URL(match[1],source.url)}catch{continue}const body=match[2];
  if(source.provider==='Spotify'&&u.origin==='https://open.spotify.com'&&/^\/playlist\/[A-Za-z0-9]{22}$/.test(u.pathname)||source.provider==='Apple Music'&&u.origin==='https://music.apple.com'&&/^\/[a-z]{2}\/playlist\/[^/]+\/pl\.[A-Za-z0-9.-]+$/.test(u.pathname)){
   const name=(body.match(/<span\b[^>]*>([^<]+)<\/span>/i)?.[1]||body.replace(/<[^>]+>/g,' ').trim()).replace(/&amp;/g,'&').slice(0,80),thumb=body.match(/<img\b[^>]*src="([^"]+)"/i)?.[1]||'';
   found.set(u.origin+u.pathname,{url:u.origin+u.pathname,name:name||'Public playlist '+(found.size+1),thumb:/^https:\/\/(?:i\.scdn\.co|is[1-5]-ssl\.mzstatic\.com)\//.test(thumb)?'/api/soundcloud?op=import-art&url='+encodeURIComponent(thumb):''});
  }
 }
 const title=(html.match(/<title[^>]*>([^<]*)/i)?.[1]||'Public music profile').replace(/&amp;/g,'&').slice(0,100);
 return {...source,name:title,playlists:[...found.values()].slice(0,40),partial:true,notice:'Only playlists exposed on this public profile are shown. Liked songs, favorite artists and private libraries require the owner’s permission.'};
}
export async function readMusicProfile(value,provider,{request=fetch}={}){
 const source=musicProfileSource(value,provider),r=await request(source.url,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:'text/html'}});
 if(!r.ok)throw Error('This profile is private or unavailable. Paste a public playlist link instead.');
 let size=0;const chunks=[];for await(const chunk of r.body){size+=chunk.length;if(size>4000000)throw Error('This profile is too large.');chunks.push(Buffer.from(chunk))}return parseMusicProfile(Buffer.concat(chunks).toString(),source);
}
