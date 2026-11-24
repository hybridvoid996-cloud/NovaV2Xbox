(()=>{
 // Settings is a normal full-page destination, including inside Nova's blank host.
 window.openNovaSettings=()=>location.assign(new URL('settings.html?from=home',location.href).href);
 window.closeNovaSettings=()=>location.assign(new URL('home.html',location.href).href);
})();
