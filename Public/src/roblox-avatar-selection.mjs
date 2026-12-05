const singleSlots=new Set([2,11,12,17,18,24]);
export function avatarSelection(equipped,value,type,{remove=false,toggle=true}={}){
 const id=Number(value);if(!Number.isSafeInteger(id)||id<1)throw Error('Enter a valid asset ID.');
 const current=equipped.map(asset=>Number(asset.id));
 if(remove||toggle&&current.includes(id))return current.filter(existing=>existing!==id);
 return [...new Set([...equipped.filter(asset=>!singleSlots.has(Number(type))||Number(asset.assetType?.id)!==Number(type)).map(asset=>Number(asset.id)),id])];
}
