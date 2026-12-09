// HDR rendering needs a renderable floating-point color buffer. Some managed
// devices expose WebGL but cannot render into the game's HDR/MSAA targets.
export function createCompatibleRenderer(Renderer,canvas,safe=false){
 let failure;
 if(!safe)try{return {renderer:new Renderer({canvas,antialias:true,powerPreference:'high-performance'}),compatible:false}}catch(error){failure=error}
 try{return {renderer:new Renderer({canvas,antialias:false,powerPreference:'default'}),compatible:true}}catch(error){failure=error}
 // Managed/older devices sometimes expose WebGL 1 but reject WebGL 2.
 // The bundled renderer supports both; request the older context explicitly.
 if(canvas.getContext)try{const context=canvas.getContext('webgl',{antialias:false,alpha:false,depth:true,stencil:false,powerPreference:'default',failIfMajorPerformanceCaveat:false});if(context)return {renderer:new Renderer({canvas,context,antialias:false,powerPreference:'default'}),compatible:true}}catch(error){failure=error}
 throw failure;
}
export function postProcessingOptions(renderer){
 const supported=!!renderer.extensions?.has('EXT_color_buffer_float');
 if(!supported)return {supported:false,samples:0};
 let samples=0;
 try{const gl=renderer.getContext();const values=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);samples=Math.max(0,...Array.from(values||[]).filter(n=>Number.isInteger(n)&&n>0&&n<=4))}catch{}
 return {supported:true,samples};
}
