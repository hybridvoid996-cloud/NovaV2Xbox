// Conservative starting estimates; CPU count and RAM cannot identify GPU quality.
export function chooseRenderProfile({cores=4,memory=0,width=1280,height=720,mode='auto'}={}) {
  const valid=['auto','performance','balanced','quality'];
  if(!valid.includes(mode))mode='auto';
  const tier=mode==='auto'?(cores<=4||(memory>0&&memory<=4)?'performance':cores>=12&&memory>=16?'quality':'balanced'):mode;
  const budgets={performance:921600,balanced:2073600,quality:3686400};
  const ratio=Math.min(1.25,Math.sqrt(budgets[tier]/Math.max(1,width*height)));
  return {tier,mode,pixelRatio:Math.max(.5,ratio),maxPixels:budgets[tier]};
}

export function applyRenderSize(canvas,profile,width,height) {
  const ratio=Math.min(profile.pixelRatio,Math.sqrt(profile.maxPixels/Math.max(1,width*height)));
  canvas.width=Math.max(1,Math.round(width*ratio));
  canvas.height=Math.max(1,Math.round(height*ratio));
}
