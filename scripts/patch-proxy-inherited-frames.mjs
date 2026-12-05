export function patchProxyInheritedFrames(source){
 const before='get url(){return new g.xP(this.unrewriteUrl(this.global.location.href))}';
 const after='get url(){const url=new g.xP(this.unrewriteUrl(this.global.location.href));if(url.protocol==="about:"&&["blank","srcdoc"].includes(url.pathname)){try{const parent=this.global.parent?.window?.[n.p];if(parent&&parent!==this)return parent.url}catch{}}return url}';
 if(source.includes(after))return source;
 if(!source.includes(before))throw Error('Proxy frame URL implementation changed; update the inherited-frame compatibility patch.');
 return source.replace(before,after);
}
