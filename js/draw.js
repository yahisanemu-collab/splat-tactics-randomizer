function shuffle(values){
  const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
function sample(items){return items[Math.floor(Math.random()*items.length)];}

export function pickDraw(options, previousId) {
  const distinct = options.filter(item => item.id !== previousId);
  const item = sample(distinct.length ? distinct : options);
  return { id: item.id, order: shuffle([0, 1, 2, 3]) };
}

export function animateDraw(options, finalId, showPreview, finish) {
  const intervals=[60,65,70,75,85,95,110,130,150,175,210,260,320,390];
  const candidates=options.filter(c=>c.id!==finalId);
  let i=0,last=null;
  function tick(){
    if(i>=intervals.length){finish();return;}
    const preview = pickDraw(candidates.length ? candidates : options, last);
    last = preview.id;
    showPreview(preview);

    setTimeout(tick,intervals[i++]);
  }
  tick();
}
