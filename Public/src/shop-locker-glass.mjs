import {mountMovieWallpaper} from './movie-wallpaper.mjs';
// Embedded shop pages do not mount the normal shop wallpaper. The locker gets
// the same saved Nova background, using a still frame instead of a second loop.
if(!document.getElementById('shop-wallpaper')){
 mountMovieWallpaper();
 const layer=document.getElementById('movie-wallpaper');
 if(layer){layer.id='shop-locker-wallpaper';layer.setAttribute('aria-hidden','true')}
}
