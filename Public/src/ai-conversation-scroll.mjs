export function createConversationScroller({container,content,enabled=()=>true,onState=()=>{},schedule=callback=>requestAnimationFrame(callback),cancel=id=>cancelAnimationFrame(id),observe=typeof ResizeObserver==='function'?ResizeObserver:null}){
 let following=true,rendering=false,lastTop=container.scrollTop,frame=0,disposed=false,intent=0,lastHeight=container.scrollHeight,lastViewport=container.clientHeight;
 const nearBottom=()=>container.scrollHeight-container.clientHeight-container.scrollTop<64;
 const update=()=>onState({following,atBottom:nearBottom(),scrollable:container.scrollHeight>container.clientHeight+2});
 const move=()=>{frame=0;if(disposed||rendering)return;if(following&&enabled()){container.scrollTop=container.scrollHeight;lastTop=container.scrollTop}update()};
 const queue=()=>{if(!frame&&!disposed)frame=schedule(move)};
 const reading=()=>{following=false;intent++;};
 const wheel=e=>{if(e.deltaY<0)reading()};
 const key=e=>{if(['ArrowUp','PageUp','Home'].includes(e.key)||e.key===' '&&e.shiftKey)reading()};
 const scroll=()=>{if(rendering)return;const top=container.scrollTop,layoutChanged=lastHeight!==container.scrollHeight||lastViewport!==container.clientHeight;if(!layoutChanged&&top<lastTop-1)reading();if(nearBottom())following=true;lastTop=top;lastHeight=container.scrollHeight;lastViewport=container.clientHeight;if(layoutChanged&&following)queue();update()};
 container.addEventListener('wheel',wheel,{passive:true});container.addEventListener('keydown',key);container.addEventListener('scroll',scroll,{passive:true});
 const resize=observe?new observe(queue):null;resize?.observe(content);resize?.observe(container);
 return {
  beforeRender({force=false}={}){rendering=true;return {top:container.scrollTop,follow:enabled()&&(force||following),intent}},
  afterRender(snapshot){if(frame)cancel(frame);frame=schedule(()=>{frame=0;if(disposed)return;if(snapshot.intent===intent){following=snapshot.follow;if(snapshot.follow)container.scrollTop=container.scrollHeight;else container.scrollTop=snapshot.top}lastTop=container.scrollTop;rendering=false;update()})},
  latest(){intent++;following=true;container.scrollTop=container.scrollHeight;lastTop=container.scrollTop;update()},
  resize:queue,
  dispose(){disposed=true;cancel(frame);resize?.disconnect();container.removeEventListener('wheel',wheel);container.removeEventListener('keydown',key);container.removeEventListener('scroll',scroll)}
 };
}
