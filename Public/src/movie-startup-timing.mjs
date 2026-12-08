export function movieStartupTiming(item,route){
 if(item?.type!=='anime')return {idle:14000,total:40000};
 let host;try{host=new URL(route).hostname}catch{}
 if(['ani.pm','anipm.pk'].includes(host))return {idle:60000,total:180000};
 return {idle:45000,total:120000};
}
