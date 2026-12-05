// "Make it, take it?" vote before a 1v1. Both players vote; if the votes differ a wheel spins to decide.
// The host (or the local game vs the CPU) decides and tells the other player, so both see the same spin.
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const LIMIT=10000,SPIN_MS=3400,SEG=8;
const easeOut=k=>1-Math.pow(1-k,3);

export function startVote({host,cpu,send,sfx,done}){
 let mine=null,theirs=cpu?(Math.random()<.5?'yes':'no'):null,finished=false,closed=false;const t0=performance.now();
 const root=el('section','mitt');root.setAttribute('aria-label','Make it, take it vote');
 const card=el('div','mitt-card'),title=el('h2','','Make it, take it?'),sub=el('p','mitt-sub','Score and you keep the ball. Vote no and the ball switches after every basket.');
 const btns=el('div','mitt-btns'),yes=el('button','mitt-yes'),no=el('button','mitt-no');yes.type=no.type='button';yes.innerHTML='<kbd>Y</kbd> Yes';no.innerHTML='<kbd>N</kbd> No';yes.onclick=()=>vote('yes');no.onclick=()=>vote('no');btns.append(yes,no);
 const rows=el('div','mitt-rows'),bar=el('i','mitt-bar');card.append(title,sub,btns,rows,bar);root.append(card);document.body.append(root);
 const label=v=>v==='yes'?'Yes':'No';
 function paint(){rows.replaceChildren();const both=mine&&theirs;
  for(const [who,v] of [['You',mine],[cpu?'CPU':'Opponent',theirs]]){const r=el('div','mitt-row');r.append(el('span','',who),el('b',v?(both||who==='You'?'v-'+v:'v-in'):'',v?(both||who==='You'?label(v):'Voted'):'Waiting…'));rows.append(r)}
  yes.setAttribute('aria-pressed',String(mine==='yes'));no.setAttribute('aria-pressed',String(mine==='no'));yes.disabled=no.disabled=!!mine||finished}
 function vote(v){if(mine||finished||closed)return;mine=v;sfx?.chime?.(.4);paint();if(host)maybe();else send({t:'mittv',v})}
 function maybe(){if(host&&mine&&theirs&&!finished)decide()}
 function decide(){finished=true;const spin=mine!==theirs,r=spin?Math.random()<.5:mine==='yes';send({t:'mitt',r,spin,a:mine,b:theirs});paint();show(r,spin)}
 const tick=setInterval(()=>{if(closed)return clearInterval(tick);const k=Math.min(1,(performance.now()-t0)/LIMIT);bar.style.transform='scaleX('+(1-k)+')';
  if(!host&&mine&&!finished)send({t:'mittv',v:mine});
  if(host&&!finished&&k>=1){mine||='no';theirs||='no';decide()}},250);
 function onMessage(m){if(closed)return;if(host&&m.t==='mittv'&&!theirs&&!finished){theirs=m.v==='yes'?'yes':'no';paint();maybe()}
  if(!host&&m.t==='mitt'&&!finished){finished=true;theirs=m.a===mine?m.b:m.a;if(theirs!=='yes'&&theirs!=='no')theirs=null;paint();show(!!m.r,!!m.spin)}}
 function result(r){card.replaceChildren(el('span','mitt-kicker','Rule for this game'),el('h2','mitt-result',r?'Make it, take it':"Losers' ball"),el('p','mitt-sub',r?'Score and you keep the ball.':'The ball switches after every basket.'));sfx?.cheer?.(.6);setTimeout(()=>{close();done(r)},1500)}
 function show(r,spin){if(!spin)return setTimeout(()=>result(r),500);
  // the wheel: alternating TAKE IT / SWITCH, lands on the decided rule
  card.replaceChildren(el('span','mitt-kicker','Votes split · spinning'),el('h2','','Make it, take it?'));const wrap=el('div','mitt-wheel'),cv=el('canvas');cv.width=cv.height=520;wrap.append(cv,el('i','mitt-pointer'));card.append(wrap);
  const g=cv.getContext('2d'),R=250,draw=th=>{g.clearRect(0,0,520,520);g.save();g.translate(260,260);g.rotate(th);for(let i=0;i<SEG;i++){const a0=i*Math.PI*2/SEG,a1=a0+Math.PI*2/SEG;g.beginPath();g.moveTo(0,0);g.arc(0,0,R,a0,a1);g.closePath();g.fillStyle=i%2?'#6d4cff':'#ff7a2f';g.fill();g.strokeStyle='#0a0b0f';g.lineWidth=4;g.stroke();
    g.save();g.rotate((a0+a1)/2);g.fillStyle=i%2?'#fff':'#0a0b0f';g.font='italic 900 30px "Barlow Condensed",system-ui';g.textAlign='right';g.textBaseline='middle';g.fillText(i%2?'SWITCH':'TAKE IT',R-22,0);g.restore()}
   g.beginPath();g.arc(0,0,34,0,Math.PI*2);g.fillStyle='#0a0b0f';g.fill();g.strokeStyle='#fff';g.lineWidth=4;g.stroke();g.restore()};
  // segment i is TAKE IT when even; the pointer is at the top (-90deg)
  const choices=[...Array(SEG).keys()].filter(i=>(i%2===0)===r),i=choices[Math.floor(Math.random()*choices.length)],seg=Math.PI*2/SEG,c=(i+.5)*seg+(Math.random()-.5)*seg*.6;
  const end=-Math.PI/2-c+Math.PI*2*6;let last=-1;const s0=performance.now();
  const step=()=>{if(closed)return;const k=Math.min(1,(performance.now()-s0)/SPIN_MS),th=end*easeOut(k);draw(th);const under=Math.floor((((-Math.PI/2-th)%(Math.PI*2))+Math.PI*4)%(Math.PI*2)/seg);if(under!==last){last=under;sfx?.bounce?.(.12)}if(k<1)requestAnimationFrame(step);else setTimeout(()=>result(r),600)};
  draw(0);requestAnimationFrame(step)}
 function key(code){if(code==='KeyY'){vote('yes');return true}if(code==='KeyN'){vote('no');return true}return false}
 function close(){if(closed)return;closed=true;clearInterval(tick);root.remove()}
 paint();return {onMessage,key,close,get active(){return !closed}}}
