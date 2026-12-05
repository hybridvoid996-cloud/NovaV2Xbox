import {control} from './control-client.js';
export function showQuizSessions(host){
 const title=document.createElement('p');title.textContent='Active quiz tools · Pause stops Nova’s bots and blocks new joins for that account. Resume restores access; users must join again.';host.append(title);
 const list=document.createElement('div'),message=document.createElement('p');message.setAttribute('role','status');host.append(message,list);
 let stopped=false,busy=false;
 const load=async()=>{if(stopped||busy)return;busy=true;try{const data=await control('quizSessionControl',{op:'list'});if(stopped)return;list.replaceChildren();message.textContent='';
  for(const row of data.sessions){const card=document.createElement('article');card.className='card';const name=document.createElement('h3');name.textContent=row.name;const info=document.createElement('p');info.className='muted';info.textContent=row.uid+' · '+(row.product||'Quiz tools')+' · '+(row.bots||0)+' bots · '+row.state;const button=document.createElement('button');button.textContent=row.paused?'Resume access':'Pause account';button.onclick=async()=>{button.disabled=true;try{await control('quizSessionControl',{op:'pause',uid:row.uid,paused:!row.paused});await load();}catch(e){message.textContent=e.message;}finally{button.disabled=false}};card.append(name,info,button);list.append(card);}
  if(!data.sessions.length)message.textContent='No active quiz sessions.';
 }catch(e){if(!stopped)message.textContent=e.message;}finally{busy=false}};
 load();const timer=setInterval(load,5000);return()=>{stopped=true;clearInterval(timer);};
}
