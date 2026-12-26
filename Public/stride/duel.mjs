// 1v1 never stops: whoever goes down comes straight back. The board only counts
// how often each of you got the other.
export function score(){
 const s={foe:null,mine:0,theirs:0};
 return {state:s,
  // Counting starts over when somebody else takes the other seat.
  rival(id){if(id===s.foe)return false;s.foe=id;s.mine=s.theirs=0;return true},
  point(side){if(s.foe===null)return false;if(side>0)s.mine++;else s.theirs++;return true}};
}
const el=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e};
const put=(e,text)=>{if(e.textContent!==text)e.textContent=text};
// The board at the top of the screen.
export function duelBoard(side){
 const board=el('div');board.id='duelBoard';
 const seats=[0,1].map(i=>{const seat=el('div','seat');seat.dataset.side=i?1-side:side;const name=el('b'),tag=el('small'),points=el('strong'),words=el('div');words.append(name,tag);seat.append(words,points);return {seat,name,tag,points}});
 const middle=el('div','middle'),title=el('b'),note=el('small');put(title,'1V1');put(note,'Eliminations');middle.append(title,note);board.append(seats[0].seat,middle,seats[1].seat);document.body.append(board);
 return {
  paint(s,names,bot){
   [s.mine,s.theirs].forEach((n,i)=>{const q=seats[i];put(q.name,names[i]);put(q.tag,i?s.foe===null?'':bot?'Practice bot':'Opponent':'You');if(q.points.textContent!==String(n)){put(q.points,String(n));q.points.classList.remove('up');if(n){void q.points.offsetWidth;q.points.classList.add('up')}}});
  }};
}
