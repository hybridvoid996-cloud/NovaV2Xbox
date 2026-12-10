export function shouldAnnounceRoblox(status){
 return status?.publicAnnouncement===true&&status.publicOpen===true&&status.paused!==true;
}
