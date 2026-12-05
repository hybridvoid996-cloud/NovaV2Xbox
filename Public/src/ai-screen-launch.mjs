export function screenHelpURL(base,theme='chatgpt'){const url=new URL('/ai-screen.html',base);url.searchParams.set('theme',theme==='claude'?'claude':'chatgpt');return url.href;}
export function openScreenHelp(win,theme){const url=screenHelpURL(win.location.href,theme);const tab=win.open(url,'_blank','noopener');return {url,tab};}
