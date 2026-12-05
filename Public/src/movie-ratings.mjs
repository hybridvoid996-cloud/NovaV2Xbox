export function movieRatings(storage,user='guest'){
 const key='nova-movie-ratings:'+user;
 const read=()=>{try{const v=JSON.parse(storage.getItem(key)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}};
 const id=item=>item.type+':'+item.id;
 return {has:item=>!!read()[id(item)],items:()=>Object.values(read()).map(v=>v.item).filter(Boolean),toggle(item){const data=read(),k=id(item);if(data[k])delete data[k];else data[k]={item,at:Date.now()};const bounded=Object.fromEntries(Object.entries(data).sort((a,b)=>(b[1].at||0)-(a[1].at||0)).slice(0,200));try{storage.setItem(key,JSON.stringify(bounded))}catch{}return !!bounded[k]}};
}
