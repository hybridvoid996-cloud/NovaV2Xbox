// Require the provider error's distinctive wording, not an ordinary movie title.
export function isMovieProviderError(text,title=''){
 const content=(String(title)+' '+String(text)).replace(/\s+/g,' ').trim().slice(0,12000);
 return /Web server is down/i.test(content)&&/Error (?:code )?521|Cloudflare/i.test(content)|| /Website Access Blocked/i.test(content)&&/Cloudflare has restricted access/i.test(content)|| /(?:remove|disable)[\s\S]{0,60}\bsandbox\b[\s\S]{0,80}(?:attribute|iframe|frame|playback|video|player)|(?:player|video|playback)[\s\S]{0,80}(?:blocked|not (?:allowed|supported)|cannot (?:run|play))[\s\S]{0,70}\bsandbox(?:ed)?\b|\bsandbox(?:ed)?\s+(?:iframe|frame)[\s\S]{0,80}(?:not (?:allowed|supported)|blocked)/i.test(content)|| /No working sources found[\s\S]{0,100}Please try again/i.test(content)|| /\bUnable to play media[.!]?(?:\s|$)/i.test(content)|| /(?:playback error|video (?:could not|failed to) load|error loading (?:video|player))[\s\S]{0,300}(?:failed to fetch|network error)|(?:failed to fetch)[\s\S]{0,150}(?:retry|try again|switch server)/i.test(content)||
  /No available servers found/i.test(content)&&/Playback Error|No alternative servers available/i.test(content)||
  /Sorry, you have been blocked|You are unable to access/i.test(content)&&/Cloudflare Ray ID/i.test(content)||
  /(?:can't|cannot) find the file you are looking for/i.test(content)&&/Error Code:\s*410/i.test(content)||
  /(?:DEPLOYMENT_NOT_FOUND|DEPLOYMENT_DISABLED|FUNCTION_INVOCATION_FAILED|FUNCTION_INVOCATION_TIMEOUT)/.test(content)||
  /\b404\b/.test(content)&&/\bNOT_FOUND\b/.test(content)||
  /404\s*:?\s*(?:NOT_FOUND|This page could not be found|This page (?:does not|doesn't) exist)/i.test(content)||
  /(?:deployment|page) (?:could not be found|does not exist|doesn't exist)|page not found/i.test(content)&&/\bvercel\b/i.test(content)||
  /^(?:404\s*[:|–—-]?\s*)?(?:this page could not be found|this page (?:does not|doesn't) exist|page not found)[.!\s]*$/i.test(String(title).trim());
}
