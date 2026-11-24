// A schedule date is metadata, not a veto on an explicitly available anime
// track. Episode-count placeholders alone never unlock a future episode.
export function movieEpisodeUpcoming(episode,{type,audio='sub',now=Date.now()}={}){
 if(type==='anime'&&episode?.[audio==='dub'?'dub':'sub']===true)return false;
 const date=String(episode?.airDate||'');if(!date)return false;
 if(/^\d{4}-\d{2}-\d{2}$/.test(date))return date>new Date(now).toISOString().slice(0,10);
 const scheduled=Date.parse(date);return Number.isFinite(scheduled)&&scheduled>now;
}
