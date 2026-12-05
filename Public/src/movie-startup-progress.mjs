// Only a new startup stage extends the idle deadline; background traffic does not.
export function createMovieStartupProgress(progress,show){
 let stage=0;
 return (rank,message)=>{
  if(rank<=stage)return false;
  stage=rank;progress();show(message);return true;
 };
}
