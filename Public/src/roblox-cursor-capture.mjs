// Roblox manages its own pointer lock. Forcing it breaks the game's mouse mode.
export function mountRobloxCursorCapture(){return {dispose(){}}}
