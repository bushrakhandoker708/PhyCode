// Keep every entry point on the same step, including replays and edits.
function focusEditor() {
  panel("editor");
  const target = choice === null ? $("choices").firstElementChild : $("code");
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"center"});
}
function openCoach(ask=false){
  panel("coach");
  if(ask) {
    $("tutor").open=true;
    $("query").focus({preventScroll:true});
    $("query").scrollIntoView({block:"center"});
  } else $("diagnosis").scrollIntoView({block:"center"});
}
$("graphPanel").ontoggle=()=>{if($("graphPanel").open) draw()};
$("editAgain").onclick=focusEditor;
$("tutorLink").onclick=()=>openCoach(true);

function guideFlow(){
  const d=data, ready=choice!==null, done=!!session.transferCorrect;
  const step=done && d?.pass ? 4 : d?.pass ? 3 : d ? 2 : ready ? 1 : 0;
  Array.from($("trail").children).forEach((li,i)=>{
    li.classList.toggle("complete",i<step);
    if(i===step) li.setAttribute("aria-current","step");
    else li.removeAttribute("aria-current");
  });
  $("predictionBox").hidden=!!d;
  $("evidenceBox").hidden=!d;
  $("playback").hidden=!d;
  $("coach").classList.toggle("pending",!d&&!debugMessage);
  $("tutorLink").hidden=!d&&!debugMessage;
  $("exam").hidden=!d?.pass||done;
  $("editAgain").hidden=!!d?.pass;
  $("predictLabel").textContent=session.runs?"Your original prediction":ready?"Prediction selected":"Start here · Make a prediction";
  $("instruction").textContent=session.runs||$("code").value!==starter?
    "Return inward acceleration at radius r, with GM = 1.":"Run this code once before you edit it.";
  $("run").textContent=session.runs ? "Run again":"Run Python";
  const action=$("primaryNext");
  action.disabled=false;
  action.hidden=false;
  const guide=(label,title,text,button,fn)=>{
    $("nextLabel").textContent=label;
    $("nextTitle").textContent=title;
    $("nextText").textContent=text;
    action.hidden=!button;
    action.textContent=button;
    action.onclick=fn;
  };
  if(!d){
    if(debugMessage) return guide("Python needs attention","Check your function",debugMessage,"Edit Python",focusEditor);
    if(!ready) return guide("Your first experiment","Will the pull change?","Choose a fraction, then run the starter code. A wrong guess is fine.","Make a prediction →",focusEditor);
    return guide("Ready to launch",session.runs?"Test your changes":"Try the first orbit",
      "Launch at r = "+fmt(+$("radius").value)+". Compare your path with Newton’s reference orbit.",
      "Run Python →",()=>$("run").click());
  }
  const t=d.pass||d.worst.error<=1e-6 ? d.tests.find(t=>t.r===2) : d.worst;
  $("evidenceLabel").textContent="Acceleration at r = "+precise(t.r);
  const delta=t.actual-t.expected;
  $("difference").textContent=t.error<=1e-6?"These values agree":
    t.actual<0?"The force points outward":fmt(100*Math.abs(delta)/t.expected)+"% too "+(delta>0?"high":"low");
  const max=Math.max(Math.abs(t.actual),t.expected);
  for(const [key,n] of [["actual",t.actual],["ref",t.expected]]){
    $(key+"Bar").style.width=100*Math.abs(n)/max+"%";
    $(key+"Value").textContent=fmt(n);
  }
  const twins=$("twins");
  twins.onclick=()=>openTwins(!!priorModel);
  twins.textContent=priorModel?"Compare edits →":"Compare orbits →";
  if(d.pass){
    return done ? guide("Orbit lab complete","You verified the model","Review your results or move on to escape speed.","Open lab book →",()=>document.querySelector("[data-to=review]").click()):
      guide("All sampled checks passed","Does the rule work elsewhere?","Try a new distance without the simulator.","Take the check →",()=>$("exam").click());
  }
  const hidden=d.twins[0].ok&&!d.twins[1].ok;
  if(hidden){
    twins.textContent="Compare two radii →";
    twins.onclick=()=>openTwins(false);
    guide("A hidden error","Passes at r = 1. Fails at r = 2.","Watch the same code at both distances, then edit the function.","",null);
  } else {
    guide("Check your results",d.worst.error>1e-6?"Mismatch at r = "+precise(d.worst.r):"The paths separate",
      d.worst.error>1e-6?measureText(d.worst):"Inspect the orbit checks and compare the paths.","See evidence →",()=>openCoach());
  }
}
