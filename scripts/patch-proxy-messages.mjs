// Native Nova parents do not carry Scramjet metadata. Preserve their real origin.
export function patchProxyMessages(source){
 if(source.includes('novaNativeSenderOrigin'))return source;
 const flag=source.includes('o="about:srcdoc"===r.url.href')?'o':'s';
 const before=flag+'="about:srcdoc"===r.url.href||"about:blank"===r.url.href;e.args[0]={$scramjet$messagetype:"window",$scramjet$origin:'+flag+'?r.global.parent[n.p].url.origin:r.url.origin,';
 const after=flag+'=r&&("about:srcdoc"===r.url.href||"about:blank"===r.url.href),novaNativeSenderOrigin=r?('+flag+'?r.global.parent[n.p]?.url.origin||r.url.origin:r.url.origin):t("return location.origin")();e.args[0]={$scramjet$messagetype:"window",$scramjet$origin:novaNativeSenderOrigin,';
 if(!source.includes(before))throw Error('Proxy postMessage implementation changed; update the compatibility patch.');
 return source.replace(before,after);
}
