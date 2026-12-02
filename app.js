"use strict";
const $=id=>document.getElementById(id);
const colours=["#127269","#b65132","#595e95","#8c6823","#3380a2","#ad4c78"];
const colour=i=>colours[i%colours.length];
const pct=n=>(100*n).toFixed(2)+"%";
let model, mix, historyRows=[], worker, latestSample;
const workerSource=[prepare,probabilities,classify,exact,simulate].map(fn=>fn.toString()).join("\n")+
  "\nonmessage=({data})=>{try{postMessage(simulate(...data))}catch(e){postMessage({error:e.message})}}";
const workerURL=URL.createObjectURL(new Blob([workerSource],{type:"text/javascript"}));
function el(tag,text){const node=document.createElement(tag);if(text!==undefined) node.textContent=text;return node;}
function swatch(name,i){const s=el("span"),dot=el("i");dot.className="swatch";dot.style.background=colour(i);s.append(dot,document.createTextNode(name));return s;}
function table(head,rows,caption){
  const t=el("table");if(caption)t.append(el("caption",caption));
  const tr=el("tr");head.forEach(x=>tr.append(el("th",x)));t.append(tr);
  rows.forEach(row=>{const r=el("tr");row.forEach(x=>{const td=el("td");td.append(x instanceof Node?x:document.createTextNode(String(x)));r.append(td)});t.append(r)});return t;
}
function field(label,input){const d=el("div");d.className="field";const l=el("label",label);l.htmlFor=input.id;d.append(l,input);return d;}
function control(type,id,value){const inp=el("input");inp.type=type;inp.id=id;inp.value=value;return inp;}
function validateMix(p,n){
  if(!Array.isArray(p)||p.length!==n||p.some(x=>!Number.isFinite(x)||x<0)||Math.abs(p.reduce((a,b)=>a+b,0)-1)>1e-10)
    throw Error("Source shares must match the states and sum to one.");
}
function loadPreset(){
  model=JSON.parse(JSON.stringify(presets[$("preset").selectedIndex]));mix=model.mix.slice();
  $("steps").value=40;$("turnover").value=.1;$("editor").hidden=true;$("editorError").textContent="";
  controls();definition();refresh();
}
function controls(){
  $("mixture").replaceChildren();$("classes").replaceChildren();
  model.states.forEach((state,i)=>{
    const inp=control("range","share"+i,100*mix[i]);inp.min=0;inp.max=100;inp.step=.1;inp.className="slider";
    const row=el("div");row.className="field";const l=el("label");l.htmlFor=inp.id;l.append(swatch(state,i));
    const out=el("output");out.id="shareValue"+i;out.htmlFor=inp.id;row.append(l,out);$("mixture").append(row,inp);
    inp.oninput=()=>{
      const chosen=Number(inp.value)/100, rest=mix.reduce((s,p,j)=>s+(j===i?0:p),0);
      mix=mix.map((p,j)=>j===i?chosen:(1-chosen)*(rest?p/rest:1/(mix.length-1)));
      syncMix();refresh();
    };
  });
  syncMix();
  model.classes.forEach((name,i)=>{
    const inp=control("number","count"+i,model.counts[i]);inp.min=0;inp.max=100000;inp.step=1;
    inp.onchange=()=>{if(!inp.value||!inp.checkValidity()){inp.reportValidity();inp.value=model.counts[i];return}model.counts[i]=Number(inp.value);refresh()};
    $("classes").append(field(name,inp));
  });
  $("priority").value=model.priority||"largest";
}
function syncMix(){mix.forEach((p,i)=>{$("share"+i).value=100*p;$("shareValue"+i).textContent=(p*100).toFixed(1)+"%"})}
function definition(){
  const area=$("definition");area.replaceChildren();
  function add(t){const d=el("div");d.className="scroll";d.append(t);area.append(d)}
  add(table(["Rule",...model.classes],model.predictions.map((row,r)=>[model.states[r],...row.map((value,a)=>{
    const input=el("select");input.setAttribute("aria-label",model.states[r]+" prediction for "+model.classes[a]);
    [null,...model.targets].forEach(v=>input.add(new Option(v===null?"Outside domain":v)));
    input.selectedIndex=value===null?0:model.targets.indexOf(value)+1;
    input.onchange=()=>{row[a]=input.selectedIndex?model.targets[input.selectedIndex-1]:null;refresh()};return input;
  })]),"Predictions"));
  add(table(["Source grammar",...model.classes],model.production.map((row,g)=>[model.states[g],...row.map((p,a)=>{
    const input=control("text","production"+g+"_"+a,p.join(", "));input.setAttribute("aria-label",model.states[g]+" production for "+model.classes[a]+", "+model.targets.join(", "));
    input.onchange=()=>{
      const parts=input.value.split(",").map(s=>s.trim()), values=parts.map(Number);
      if(parts.includes("")||values.length!==model.targets.length||values.some(v=>!Number.isFinite(v)||v<0)||Math.abs(values.reduce((x,y)=>x+y,0)-1)>1e-10){
        input.value=row[a].join(", ");$("status").textContent="Production edit reverted. Enter probabilities in target order that sum to 1.";return;
      }
      row[a]=values;refresh();
    };return input;
  })]),"Production probabilities · "+model.targets.join(", ")));
}
function roll(){
  latestSample=sample(model,mix);
  const {rows,winner,exceptions,passing}=latestSample;
  $("sampleResult").replaceChildren(table(["Lexical class",...model.targets],rows.map((r,a)=>[model.classes[a],...r])));
  const p=el("p");p.append(el("strong","Acquired: "+model.states[winner]),document.createTextNode(" · "+model.predictions.map((_,i)=>model.states[i]+": "+exceptions[i]+" exceptions ("+(passing[i]?"pass":"fail")+")").join(" · ")));$("sampleResult").append(p);
}
function refresh(){
  if(worker)worker.terminate();historyRows=[];$("outcomes").replaceChildren();$("trajectory").replaceChildren();
  $("legend").replaceChildren(...model.states.map(swatch));draw();roll();
  if(!$("steps").value||!$("turnover").value||!$("steps").checkValidity()||!$("turnover").checkValidity()){
    $("status").textContent="Enter 0–200 whole updates and turnover between 0 and 1.";return;
  }
  $("status").textContent="Calculating…";
  worker=new Worker(workerURL);
  worker.onerror=()=>{$("status").textContent="The calculation could not run in this browser."};
  worker.onmessage=({data})=>{
    worker.terminate();worker=null;
    if(data.error){$("status").textContent=data.error;return}
    $("status").textContent="";historyRows=data.history;
    $("outcomes").replaceChildren(table(["Grammar","Input share","TP passes","Acquired"],model.states.map((s,i)=>[swatch(s,i),pct(mix[i]),i<data.first.eligible.length?pct(data.first.eligible[i]):"—",pct(data.first.outcomes[i])])));
    $("trajectory").replaceChildren(table(["Update",...model.states],historyRows.map((row,t)=>[t,...row.map(pct)])));draw();
  };
  worker.postMessage([model,mix,Number($("steps").value),Number($("turnover").value)]);
}
function draw(){
  const cv=$("chart"),w=cv.clientWidth,h=cv.clientHeight,dpr=window.devicePixelRatio||1;
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const ctx=cv.getContext("2d");ctx.scale(dpr,dpr);
  const left=43,right=w-12,top=12,bottom=h-25;ctx.font="12px system-ui";ctx.fillStyle="#536669";
  for(let tick=0;tick<=4;tick++){
    const y=bottom-(bottom-top)*tick/4;ctx.textAlign="right";ctx.fillText(tick*25+"%",left-7,y+4);
    ctx.strokeStyle="#dbe2df";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
  }
  const end=historyRows.length-1;if(end<0)return;
  const x=t=>left+(right-left)*t/Math.max(1,end);
  const ticks=new Set(Array.from({length:5},(_,i)=>Math.round(i*end/4)));
  ctx.textAlign="center";ticks.forEach(t=>ctx.fillText(t,x(t),bottom+18));
  model.states.forEach((_,g)=>{
    ctx.strokeStyle=colour(g);ctx.lineWidth=2.8;ctx.beginPath();
    historyRows.forEach((row,t)=>{const y=bottom-row[g]*(bottom-top);if(t)ctx.lineTo(x(t),y);else ctx.moveTo(x(t),y)});
    ctx.stroke();ctx.fillStyle=colour(g);ctx.beginPath();ctx.arc(x(end),bottom-historyRows[end][g]*(bottom-top),3,0,2*Math.PI);ctx.fill();
  });
}
$("preset").onchange=loadPreset;$("reset").onclick=loadPreset;$("sample").onclick=roll;
$("priority").onchange=()=>{model.priority=$("priority").value;refresh()};
$("turnover").onchange=refresh;$("steps").onchange=refresh;
$("edit").onclick=()=>{$("editor").hidden=false;$("json").value=JSON.stringify({...model,mix},null,2);$("editorError").textContent="";$("json").focus()};
$("cancel").onclick=()=>{$("editor").hidden=true};
$("apply").onclick=()=>{
  try{const next=JSON.parse($("json").value);prepare(next);validateMix(next.mix,next.states.length);
    if(next.priority && !["largest","listed"].includes(next.priority))throw Error("Unknown rule priority.");
    model=next;mix=next.mix.slice();$("editor").hidden=true;controls();definition();refresh();
  }catch(e){$("editorError").textContent=e.message}
};
window.addEventListener("resize",draw);loadPreset();
