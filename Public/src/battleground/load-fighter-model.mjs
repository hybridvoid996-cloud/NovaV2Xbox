// Keep startup usable when a model request fails or returns an HTML error page.
export async function loadFighterModel(loader, {fetcher=fetch, fallback=()=>import('./fighter-model-data.mjs'), timeout=12000}={}) {
  const path='/models/battleground/fighter.glb?v=1';
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try {
    const response=await fetcher(path,{signal:controller.signal});
    if(!response.ok)throw new Error('Fighter download: HTTP '+response.status);
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength<12||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw new Error('Fighter download was not a model');
    return await loader.parseAsync(bytes,'/models/battleground/');
  } catch(error) {
    console.warn('Fighter download unavailable; using bundled fighter.',error);
    const {fighterModel}=await fallback();
    const bytes=Uint8Array.from(atob(fighterModel),c=>c.charCodeAt(0));
    return loader.parseAsync(bytes.buffer,'/models/battleground/');
  } finally {clearTimeout(timer)}
}
