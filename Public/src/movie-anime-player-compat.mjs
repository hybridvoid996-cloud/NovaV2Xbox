// Keep Nova's audio choice in step with the public anime players' own settings.
export function animePlayerHTML(html,value){
 let url;try{url=new URL(value)}catch{return html}
 if(url.protocol!=='https:')return html;
 const audio=url.searchParams.get('lang');
 if(!['sub','dub'].includes(audio))return html;
 let settings;
 if(['ani.pm','anipm.pk'].includes(url.hostname)&&/^\/(?:ani|anime)\/[a-z0-9-]+(?:\/episode-\d+)?$/i.test(url.pathname))settings=`const key='anipm:app:v1';let prefs={};try{prefs=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}localStorage.setItem(key,JSON.stringify({...prefs,autoplayNext:false,defaultLang:${JSON.stringify(audio)}}));`;
 else if(url.hostname==='hianime.ms'&&/^\/watch-[a-z0-9-]+-episode-\d+-[a-z0-9]+$/i.test(url.pathname)){
  settings=`localStorage.setItem('hk-auto-next','0');localStorage.setItem('hk-audio',${JSON.stringify(audio)});if(typeof document!=='undefined'&&document.documentElement)document.documentElement.dataset.novaAnimeServerChoices='true';`;
  // The watch page's own redirect is incompatible with any embedded player.
  // Nova already sandboxes top navigation; remove only this exact frame-buster.
  html=html.replace('if(window.top!==window.self){window.top.location.href=window.location.href;}','');
  // Set both the initial active server and the page config before its scripts
  // run; a storage preference alone can be overridden by server-rendered Dub.
  html=html.replace(/data-hk-watch=(['"])([\s\S]*?)\1/i,(all,quote,value)=>{
   try{const config=JSON.parse(value.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,'&'));config.lang=audio;return 'data-hk-watch="'+JSON.stringify(config).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')+'"'}catch{return all}
  });
  const buttons=html.match(/<button\b[^>]*\bclass="[^"]*\bhk-srv\b[^"]*"[^>]*>/gi)||[];
  const preferred=buttons.find(tag=>tag.includes('data-version="'+audio+'"')&&tag.includes('data-server="tryembed"'));
  let marked=false;
  html=html.replace(/<button\b[^>]*\bclass="[^"]*\bhk-srv\b[^"]*"[^>]*>/gi,tag=>{
   const selected=!marked&&tag.includes('data-version="'+audio+'"')&&(!preferred||tag===preferred);if(selected)marked=true;
   return tag.replace(/class="([^"]*)"/,(_,classes)=>'class="'+classes.split(/\s+/).filter(c=>c!=='lit').concat(selected?['lit']:[]).join(' ')+'"').replace(/aria-pressed="[^"]*"/,'aria-pressed="'+selected+'"');
  });
  html+='<style>html,body{overflow:hidden!important}body:has(#hk-player){visibility:hidden!important}#hk-player,#hk-player *,body:has(#hk-player) .hk-servers,body:has(#hk-player) .hk-servers *{visibility:visible!important}#hk-player{position:fixed!important;inset:64px 0 0!important;width:100vw!important;height:calc(100vh - 64px)!important;max-width:none!important;margin:0!important;z-index:2147483000!important;border-radius:0!important}#hk-player iframe,#hk-player video{width:100%!important;height:100%!important}</style>';
  html+='<style>.hk-servers{position:fixed!important;inset:0 0 auto!important;z-index:2147483001!important;margin:0!important;padding:8px 12px!important;min-height:48px!important;background:#101010!important;color:white!important;box-sizing:border-box!important;overflow:auto!important}.hk-servers__hint{display:none!important}.hk-servers__row{display:flex!important;align-items:center!important;gap:8px!important;margin:0!important}.hk-servers__btns{display:flex!important;gap:6px!important}.hk-servers .hk-srv{padding:7px 12px!important;min-height:30px!important;border:1px solid #ffffff30!important;border-radius:8px!important;background:#ffffff0a!important;color:#eee!important}.hk-servers .hk-srv.lit{background:#eee!important;color:#111!important}#nova-anime-server-status{font:11px/1.4 system-ui!important;margin:4px 0 0!important}.hk-servers [data-hk-lang-row="'+(audio==='dub'?'sub':'dub')+'"]{display:none!important}</style>';
 }else return html;
 const script='<script>try{'+settings+'}catch{}</script>';
 return /<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,head=>head+script):script+html;
}
