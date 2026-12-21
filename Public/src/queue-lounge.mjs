import {NOVA_CREATED_GAMES} from './nova-created-games.mjs';

export const QUEUE_GAMES=NOVA_CREATED_GAMES.filter(g=>['battleground','hoops','novaflip','novaweed'].includes(g.page));
const AI={page:'ai',name:'Nova AI',kind:'ai'};

export function mountQueueLounge(overlay,{onActiveExit,onPlaying}={}){
 const make=(tag,className,label)=>{
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(label)node.textContent=label;
  return node;
 };
 let state={state:'waiting'},stage=null,current=null;
 const section=make('section','nq-lounge');
 const cards=make('div','nq-lounge-games');
 section.append(make('h2','','While you wait'),make('p','','Play a Nova game or chat with Nova AI. Your place in line stays saved.'),cards);
 const room=overlay.querySelector('.nq-room');
 if(room)room.before(section);
 else overlay.querySelector('.nq-shell').append(section);

 function clearStage(){
  stage?.remove();
  stage=null;
  current=null;
  overlay.classList.remove('nq-playing');
 }
 function close(){
  clearStage();
  onPlaying?.(null);
  if(state.state==='active')onActiveExit?.();
 }
 function open(item){
  clearStage();
  current=item;
  stage=make('section','nq-game-stage');
  const back=make('button','nq-game-back','← Back to queue');
  back.type='button';
  back.onclick=close;
  const frame=make('iframe');
  const path='/'+item.page+'.html';
  frame.title=item.name;
  frame.src=path;
  if(item.kind!=='ai'){
   frame.allow='autoplay; fullscreen; gamepad';
   frame.allowFullscreen=true;
  }
  frame.onload=()=>{
   if(!frame.isConnected)return;
   try{
    const url=new URL(frame.contentWindow.location.href);
    if(url.href==='about:blank')return;
    if(url.origin!==location.origin||url.pathname!==path)close();
   }catch{close()}
  };
  stage.append(back,frame);
  overlay.append(stage);
  overlay.classList.add('nq-playing');
  onPlaying?.(item.name,item);
  back.focus();
 }
 for(const game of QUEUE_GAMES){
  const button=make('button');
  button.type='button';
  const image=make('img');
  image.src=game.art;
  image.alt='';
  image.loading='lazy';
  button.append(image,make('strong','',game.name));
  button.onclick=()=>open(game);
  cards.append(button);
 }
 const ai=make('button','nq-btn ghost nq-ai','Open Nova AI');
 ai.type='button';
 ai.onclick=()=>open(AI);
 section.append(ai);
 return {
  get playing(){return !!current},
  update(next){
   state=next;
   const admitted=state.state==='active';
   stage?.classList.toggle('nq-admitted',admitted);
   if(stage)stage.querySelector('button').textContent=admitted?'← Enter Nova':'← Back to queue';
  },
  dispose(){clearStage();section.remove()}
 };
}
