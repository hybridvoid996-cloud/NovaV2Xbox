// One missing quality variant must not discard an otherwise usable player.
export function createMovieMediaFailures(){
 const failures=new Map();
 return (target,status)=>{
  if(!/\.m3u8$/i.test(target.pathname))return false;
  if(status>=200&&status<300){failures.delete(target.hostname);return false}
  if(![401,403,404,410,451].includes(status))return false;
  const count=(failures.get(target.hostname)||0)+1;
  failures.set(target.hostname,count);
  return count>=2;
 };
}
