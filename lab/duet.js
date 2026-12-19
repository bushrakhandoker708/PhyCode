// Keep the previous distinct implementation, even across radius-only reruns.
let recentModel, priorModel, pair, duetFrame, splitAt;
function updateDuet(d) {
  const code = $("code").value;
  if (recentModel && recentModel.code !== code) priorModel = recentModel;
  recentModel = {code, tracks:d.twins, pass:d.pass};
  $("twins").hidden = false;
  $("twins").textContent = priorModel ? "Compare before and after →" :
    d.twins[0].ok && !d.twins[1].ok ? "Why does the orbit break at r = 2? →" : "Compare r = 1 and r = 2 →";
}
function drawTrack(side,t,frame) {
  const g = $(side+"Sky").getContext("2d");
  const j = Math.min(t.xy.length-1,frame);
  g.setTransform(1,0,0,1,320,295);
  g.clearRect(-320,-295,640,590);
  const dot = (x,y,r,c) => {
    g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fill();
  };
  for(let k=1;k<100;k++) dot(310*Math.sin(k*703),285*Math.cos(k*56),k%3*0.8,"#fff8");
  const scale=252/Math.max(1,...t.xy.map(([x,y])=>Math.hypot(x,y)));
  const light=g.createRadialGradient(-20,-26,2,0,0,56);
  light.addColorStop(0,"#ffe7ab");light.addColorStop(.62,"#ed8150");light.addColorStop(1,"#872e50");
  const planet=Math.min(56,scale*.24);
  dot(0,0,planet,light);
  g.lineWidth=4;g.strokeStyle="#ffdb93";g.setLineDash([9,10]);
  g.beginPath();g.arc(0,0,scale,0,2*Math.PI);g.stroke();g.setLineDash([]);
  g.strokeStyle="#70f1ed";g.lineWidth=5;g.beginPath();
  for(let k=0;k<=j;k++) g.lineTo(t.xy[k][0]*scale,-t.xy[k][1]*scale);
  g.stroke();
  const [x,y]=t.xy[j], a=j*Math.PI/360;
  const u=scale*Math.cos(a),v=-scale*Math.sin(a);
  g.strokeStyle="#ff9486";g.lineWidth=2;g.beginPath();g.moveTo(u,v);g.lineTo(x*scale,-y*scale);g.stroke();
  dot(u,v,13,"#ffdb93");dot(x*scale,-y*scale,8,"#4bdbdf");
  $(side+"Gap").textContent = frame>j ? t.end : "Gap "+(100*t.gap[j]).toFixed(3)+"%";
}
function renderDuet(){
  const j=+$("duetTime").value;
  drawTrack("left",pair[0],j);drawTrack("right",pair[1],j);
  $("phase").textContent=(j/7.2).toFixed(1)+"% period";
}
function pauseDuet(){
  cancelAnimationFrame(duetFrame);duetFrame=null;
  $("duetPlay").textContent=+$("duetTime").value===720?"Replay":"Play";
}
function playDuet(){
  if(duetFrame) return pauseDuet();
  const start=performance.now(), from=+$("duetTime").value%720;
  $("duetPlay").textContent="Pause";
  function tick(now){
    $("duetTime").value=Math.min(720,from+(now-start)*.12);
    renderDuet();
    if(+$("duetTime").value===720) pauseDuet();
    else duetFrame=requestAnimationFrame(tick);
  }
  duetFrame=requestAnimationFrame(tick);
}
function showPair(edit){
  pauseDuet();
  const tracks=recentModel.tracks;
  const i=edit && Math.abs(priorModel.tracks[0].gap.at(-1)-tracks[0].gap.at(-1)) >
    Math.abs(priorModel.tracks[1].gap.at(-1)-tracks[1].gap.at(-1)) ? 0 : 1;
  pair=edit?[priorModel.tracks[i],tracks[i]]:tracks;
  $("duetTitle").textContent=edit?"Same launch, different code":"One function, two distances";
  $("editMode").disabled=!priorModel;
  $("editMode").setAttribute("aria-pressed",String(edit));
  $("radiiMode").setAttribute("aria-pressed",String(!edit));
  $("leftName").textContent=(edit?"Before · ":"")+"r = "+pair[0].radius;
  $("rightName").textContent=(edit?"After · ":"")+"r = "+pair[1].radius;
  const firsts=pair.map(t=>t.first).filter(x=>x>=0);
  splitAt=Math.min(...firsts);
  $("split").disabled=!firsts.length;
  const outcomes=pair.map(t=>t.ok?"within tolerance":"outside tolerance");
  $("insight").textContent=edit ? "Before, the orbit was "+outcomes[0]+". After your edit it is "+outcomes[1]+"."
    : tracks[0].ok && !tracks[1].ok ? "The first orbit hides the error. At twice the radius, Newton predicts 0.25. Your code gives "+fmt(data.tests.find(t=>t.r===2).actual)+"."
    : tracks.every(t=>t.ok) ? data.pass?"Both orbits agree within 1%. All sampled checks passed.":"Both orbits look right, but another check failed. Inspect the diagnosis."
    : "At radius 1 the orbit is "+outcomes[0]+". At radius 2 it is "+outcomes[1]+".";
  $("duetTime").value=720;renderDuet();pauseDuet();
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches) playDuet();
}
function openTwins(edit){
  stop();$("duet").showModal();showPair(edit);
  session.comparisons=(session.comparisons||0)+1;
  refresh();
};
$("duet").onclose=pauseDuet;
$("closeDuet").onclick=()=>$("duet").close();
$("editMode").onclick=()=>showPair(true);
$("radiiMode").onclick=()=>showPair(false);
$("split").onclick=()=>{pauseDuet();$("duetTime").value=splitAt;renderDuet();pauseDuet()};
$("duetPlay").onclick=playDuet;
$("duetTime").oninput=()=>{pauseDuet();renderDuet()};
$("revise").onclick=()=>{$("duet").close();panel("editor");$("code").focus();$("code").scrollIntoView({block:"center"})};

// Evaluate only the saved editor source. Question text never becomes Python.
async function probeTutor(r) {
  if (!(r>=1 && r<=4)) return "Choose a radius from 1 to 4.";
  let point=data.tests.find(t=>t.r===r);
  if (!point) {
    point=await new Promise(resolve=>{
      let probe, deadline;
      function finish(value) {
        clearTimeout(deadline);
        probe?.terminate();
        if(cancelAnswer===cancel) cancelAnswer=null;
        resolve(value);
      }
      const cancel=()=>finish(null);
      cancelAnswer=cancel;
      try {
        const bytes=Uint8Array.from(atob($("worker").textContent.trim()),c=>c.charCodeAt(0));
        const url=URL.createObjectURL(new Blob([bytes],{type:"text/javascript"}));
        try {probe=new Worker(url)} finally {URL.revokeObjectURL(url)}
        probe.onmessage=e=>finish(e.data);
        probe.onerror=cancel;
        deadline=setTimeout(cancel,5000);
        probe.postMessage({probeOnly:true,radius:r,source:recentModel.code});
      } catch {cancel()}
    });
  }
  if (!point) return "This check could not finish. Try a simpler function.";
  if (point.error && !Number.isFinite(point.error)) return "Python stopped at this radius. "+point.error;
  session.radiusChecks=(session.radiusChecks||0)+1;
  refresh();
  const delta=point.actual-point.expected;
  return measureText(point)+(Math.abs(delta)<=1e-6 ? " Within tolerance at this radius." :
    " Your result is "+fmt(Math.abs(delta/point.expected)*100)+"% too "+(delta>0?"high.":"low."))+
    " This check is separate from your scored run.";
}

// A held-out reasoning question tests experiment design separately from arithmetic.
const anchor=2+Math.floor(Math.random()*3);
$("reasonQuestion").textContent="Two models predict the same acceleration at r = "+anchor+
  ". One falls as 1/r and the other as 1/r². Which test can distinguish them?";
const testsForReason=[
  ["Repeat at the same radius","Repeating a shared prediction cannot separate the two models."],
  ["Double the radius","One prediction halves while the other falls to a quarter."],
  ["Double only the probe mass","The falling probe’s mass cancels out of both acceleration laws."]
];
const offset=Math.floor(Math.random()*3);
for(let k=0;k<3;k++){
  const idx=(offset+k)%3, btn=document.createElement("button");
  btn.textContent=testsForReason[idx][0];
  btn.onclick=()=>{
    session.firstReasoningCorrect ??= idx===1;
    session.reasoningAttempts=(session.reasoningAttempts||0)+1;
    $("reasonFeedback").textContent=(idx===1?"Correct. ":"Try again. ")+testsForReason[idx][1];
    if(idx===1){
      session.reasoningSolved=true;
      for(const b of $("reasonOptions").children)b.disabled=true;
    } else btn.disabled=true;
  };
  $("reasonOptions").append(btn);
}
