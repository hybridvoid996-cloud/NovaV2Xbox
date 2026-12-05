// A sandboxed child cannot inspect ancestors across an opaque-origin boundary.
// Controller hooks are optional; use the child's supplied context and transport
// when the browser denies ancestor discovery. Never relax the iframe sandbox.
export function patchControllerFrames(source){
 if(source.includes('novaOpaqueFrameBoundary'))return source;
 const before='for(;e.parent!==e;){let r=e[i.pX];if(!r){e=e.parent.window;continue}let s=r.descriptors.get("window.frameElement",e);if(s&&s[t.I]){o=s[t.I];break}e=e.parent.window}';
 if(source.split(before).length!==2)throw Error('Controller frame discovery changed; review opaque-frame support.');
 const after='for(;e.parent!==e;){try{let r=e[i.pX];if(!r){e=e.parent.window;continue}let s=r.descriptors.get("window.frameElement",e);if(s&&s[t.I]){o=s[t.I];break}e=e.parent.window}catch(novaOpaqueFrameBoundary){if(novaOpaqueFrameBoundary.name!=="SecurityError")throw novaOpaqueFrameBoundary;break}}';
 return source.replace(before,after);
}
