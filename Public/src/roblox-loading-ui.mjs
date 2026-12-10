import {mountRobloxCursorCapture} from './roblox-cursor-capture.mjs';

export function mountRobloxLoadingUI(){
 const cue=document.createElement('div');cue.id='nova-roblox-loading-cue';cue.hidden=true;cue.setAttribute('role','status');
 cue.innerHTML='<span class="nova-game-spinner" aria-hidden="true"></span><span><strong>Getting your game ready</strong><small>This may take a bit. Please be patient.</small></span>';
 document.querySelector('.loading-card')?.append(cue);
 const button=document.createElement('button');button.id='nova-roblox-mouse';button.type='button';button.hidden=true;button.title='Capture the mouse for the game. Press Esc to release.';document.body.append(button);
 const capture=mountRobloxCursorCapture({button,onStatus:message=>{button.title=message}});
 const overlay=document.getElementById('loading-overlay');
 const update=()=>{const playing=!!overlay&&(overlay.hidden||getComputedStyle(overlay).display==='none'||overlay.classList.contains('loading-exiting'));button.hidden=!playing;if(playing)cue.hidden=true};
 const observer=new MutationObserver(update);if(overlay)observer.observe(overlay,{attributes:true,attributeFilter:['hidden','style','class']});update();
 return {button,preparing(){cue.hidden=false;update()},dispose(){capture.dispose();observer.disconnect();cue.remove();button.remove()}};
}
