export const HOOPS_WIN_BASES=Object.freeze({'1v1':40000,'2v2':45000,'3v3':50000,'4v4':55000,'5v5':60000});
export const HOOPS_BOT_WIN_COINS=20000;
export const UNO_WIN_COINS=60000;
export const UNO_BOT_WIN_COINS=40000;
export const BATTLEGROUND_KO_COINS=10000;
export const EARN_GAMES=Object.freeze([
 {id:'hoops',name:'Nova Hoops',image:'/Img/games/nova-hoops-online.jpg?v=2',reward:'40K+',unit:'vs players · 20K vs bots',description:'Beat bots for 20,000 coins. Wins against players start at 40,000 coins and grow with game size and your win bonus.',detail:'12 rewarded wins per day · 75-second reward cooldown',href:'/hoops.html'},
 {id:'battleground',name:'Nova Battleground',image:'/Img/games/nova-battleground.jpg?v=1',reward:'10K',unit:'per verified player KO',description:'Land the knockout in an online fight against another player. Practice dummies do not award coins.',detail:'200 rewarded KOs per day · repeat-opponent cooldown applies',href:'/battleground.html'},
 {id:'novaflip',name:'Nova UNO',image:'/content/covers/nova-flip.svg?v=2',reward:'60K',unit:'vs players · 40K vs bots',description:'Win against players for 60,000 coins, or beat the bots for 40,000. Free play—no entry fee or betting required.',detail:'15 rewarded wins per day · games must last at least 30 seconds',href:'/novaflip.html'}
]);
