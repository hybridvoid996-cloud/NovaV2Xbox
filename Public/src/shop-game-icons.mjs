// Line icons for every Nova gambling game and lobby section (24×24, drawn with currentColor).
const S=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
export const GAME_ICONS={
 plinko:S('<circle cx="12" cy="4.5" r="1.1" fill="currentColor"/><circle cx="8.5" cy="9" r="1.1" fill="currentColor"/><circle cx="15.5" cy="9" r="1.1" fill="currentColor"/><circle cx="5" cy="13.5" r="1.1" fill="currentColor"/><circle cx="12" cy="13.5" r="1.1" fill="currentColor"/><circle cx="19" cy="13.5" r="1.1" fill="currentColor"/><path d="M3 20h18M7 17v3M12 17v3M17 17v3"/><circle cx="10" cy="11.2" r="1.6" fill="currentColor" stroke="none" opacity=".55"/>'),
 slots:S('<rect x="3" y="5" width="15" height="14" rx="2.5"/><path d="M7 9v6M10.5 9v6M14 9v6"/><path d="M18 9h1.5a1 1 0 0 1 1 1v3M20.5 13v-6"/><circle cx="20.5" cy="5.5" r="1.3"/>'),
 wheel:S('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 3.5V10M12 14v6.5M3.5 12H10M14 12h6.5M6 6l4.6 4.6M13.4 13.4 18 18M18 6l-4.6 4.6M10.6 13.4 6 18"/><path d="m12 1.5 1.5 2h-3z" fill="currentColor"/>'),
 limbo:S('<path d="M3 19 9 13l4 3 8-9"/><path d="M15 7h6v6"/><path d="M3 21h18" opacity=".5"/>'),
 roulette:S('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4"/><circle cx="15" cy="9" r="1.3" fill="currentColor"/>'),
 flip:S('<ellipse cx="12" cy="12" rx="7.5" ry="8.5"/><ellipse cx="12" cy="12" rx="4.3" ry="5.3"/><path d="M10.4 14.3V9.7l3.2 4.6V9.7"/>'),
 dice:S('<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/>'),
 mines:S('<path d="M12 3 20 9.5 12 21 4 9.5z"/><path d="M4 9.5h16M9 9.5 12 3l3 6.5L12 21z"/>'),
 crash:S('<path d="M5 19c2-6 5-11 14-14-1 6-4 11-11 14z"/><circle cx="14" cy="10" r="1.6"/><path d="M8 16l-4 4M6 13l-2.5.5M11 18l-.5 2.5"/>'),
 chicken:S('<path d="M8 21c-2.5-1-4-3.6-4-6.5C4 10 7 6 11 6c.4-1.6 1.6-3 3.4-3 0 1-.4 1.8-1 2.4 3.5.8 6.6 4.2 6.6 8.6 0 3.6-2.3 6-5 7"/><path d="M8 21h8M10 21v-2.5M14 21v-2.5"/><circle cx="14" cy="10" r="1" fill="currentColor"/><path d="M19.5 11.5 22 12l-2.4 1"/>'),
 blackjack:S('<rect x="3" y="6" width="11" height="15" rx="2" transform="rotate(-12 8.5 13.5)"/><rect x="10" y="3" width="11" height="15" rx="2"/><path d="M15.5 8.2c1.6-1.6 3.4.4 0 3.3-3.4-2.9-1.6-4.9 0-3.3z" fill="currentColor"/>'),
 horses:S('<path d="M7 21v-6.5L4.5 12 6 9l3 1c1-3 3.5-5 7-5l1.5-2 1 3 2 1.5-1.5 2-2-.5c-.5 2.5-2 4.5-4 5.5V21"/><path d="M7 21h6"/><circle cx="16" cy="7.5" r=".9" fill="currentColor"/>'),
 rocket:S('<path d="M12 2.5c3 2 4.5 5.5 4.5 9.5l-2 4h-5l-2-4c0-4 1.5-7.5 4.5-9.5z"/><circle cx="12" cy="9" r="1.7"/><path d="M9.5 16 7 19l1 1.5 2.5-1.5M14.5 16 17 19l-1 1.5-2.5-1.5M12 18v3.5"/><path d="M20 4a7 7 0 0 1 0 8M4 4a7 7 0 0 0 0 8" opacity=".6"/>'),
 duels:S('<circle cx="8.5" cy="12" r="5.5"/><circle cx="15.5" cy="12" r="5.5"/><path d="M8.5 9.5v5M15.5 9.5v5"/>'),
 arcade:S('<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.2" r="1.1" fill="currentColor"/><circle cx="17.8" cy="13.8" r="1.1" fill="currentColor"/>'),
 rounds:S('<circle cx="11" cy="14" r="7"/><path d="M14.5 7.5 16 6M17 3.5l.5-1.5M19.5 5.5 21 5M18.5 2.5 20 4"/><path d="M8.5 12.5a3 3 0 0 1 2-2.2"/>'),
 casino:S('<rect x="3" y="5" width="11" height="15" rx="2"/><rect x="10" y="3" width="11" height="15" rx="2"/><path d="M15.5 7.5 17.5 10l-2 2.5-2-2.5z" fill="currentColor"/>'),
 stats:S('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.6 3.5M17 6h2.5a2.5 2.5 0 0 1-2.6 3.5"/>'),
 trade:S('<path d="M3 3v18h18"/><path d="M7 14v3M7 10v2M11 9v6M11 6v1.5M15 12v4M15 8v2M19 6v8M19 3v1.5"/><rect x="6" y="11" width="2" height="4" rx=".5" fill="currentColor"/><rect x="10" y="7.5" width="2" height="6" rx=".5" fill="currentColor"/><rect x="14" y="10" width="2" height="4" rx=".5" fill="currentColor"/><rect x="18" y="5" width="2" height="7" rx=".5" fill="currentColor"/>')
};
// Match a game tile by its visible name.
GAME_ICONS.jackpot=S('<path d="M8 4h8l-1.5 3h-5z"/><path d="M9.5 7C5.5 9 4 12.5 4 15.5 4 18.5 7 21 12 21s8-2.5 8-5.5c0-3-1.5-6.5-5.5-8.5"/><path d="M13.8 11.5c-.4-.7-1.1-1-1.8-1-1 0-1.8.6-1.8 1.4 0 1.9 3.8 1 3.8 3 0 .8-.9 1.5-2 1.5-.8 0-1.6-.4-2-1.1M12 9.6v1M12 16.4v1"/>');
GAME_ICONS.colorwheel=S('<rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M7.25 7v10M12 7v10M16.75 7v10"/><path d="M12 3.5v2.5M10.5 4.5 12 6l1.5-1.5"/>');
export function iconFor(name){const n=String(name||'').toLowerCase();
 const pairs=[['jackpot','jackpot'],['color wheel','colorwheel'],['plinko','plinko'],['slot','slots'],['wheel','wheel'],['limbo','limbo'],['roulette','roulette'],['duel','duels'],['coin flip','flip'],['high','dice'],['mines','mines'],['rocket','rocket'],['crash','crash'],['chicken','chicken'],['blackjack','blackjack'],['horse','horses'],['arcade','arcade'],['round','rounds'],['casino','casino'],['leaderboard','stats'],['trading','trade']];
 for(const [k,v] of pairs)if(n.includes(k))return GAME_ICONS[v];return null}
