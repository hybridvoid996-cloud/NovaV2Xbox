const readData=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read this image.'));reader.readAsDataURL(file)});
export async function compressChatImage(file){
 if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>10*1024*1024)throw Error('Choose a JPG, PNG or WebP under 10 MB, or a GIF under 2 MB.');
 if(file.type==='image/gif'){if(file.size>2*1024*1024)throw Error('Choose a GIF under 2 MB, or share its link.');return readData(file)}
 // Small pictures stay untouched. GIFs keep their animation.
 if(file.size<=96*1024)return readData(file);
 const bitmap=await createImageBitmap(file);
 try{
  const canvas=document.createElement('canvas');let scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  for(let i=0;i<6;i++){
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/webp',.84);
   if(data.length<=350000){if(file.size*4/3<data.length)return readData(file);return data}
   scale*=.75;
  }
  throw Error('This image is too detailed. Try a smaller screenshot or share a link.');
 }finally{bitmap.close()}
}
