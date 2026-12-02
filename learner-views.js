"use strict";

const percent = p => Number((p * 100).toFixed(2)) + "%";
const svgNS = "http://www.w3.org/2000/svg";
let vocabularyKey, vocabularyRows, sweepKey, sweepWorker, sweepData, validMix;

function node(tag, className, content) {
  const element = el(tag, content);
  element.className = className;
  return element;
}

function explorerLabels() {
  const edge = $("edge");
  const selectedEdge = edge.selectedIndex;
  const pairs = sourcePairs();
  const orientations = pairs.concat(pairs.map(([a,b]) => [b,a]));
  edge.replaceChildren(...orientations.map(([a,b]) =>
    new Option(model.states[a] + " / " + model.states[b], [a,b].join(","))
  ));
  edge.selectedIndex = Math.max(0, selectedEdge);
  $("explorerLegend").replaceChildren(el("strong", "Learned grammar"), ...model.states.map(swatch));
}

function resetViews() {
  vocabularyKey = null;
  explorerLabels();
  const pair = sourcePairs().findIndex(([a,b]) => mix[a] + mix[b] > 1 - 1e-10);
  $("edge").selectedIndex = pair < 0 ? 0 : pair;
}

function vocabularyDot(valueIndex) {
  const dot = node("span", valueIndex === 0 ? "lexDot present" : "lexDot absent");
  dot.title = model.featureName + " " + featureValues[valueIndex].label.toLowerCase();
  dot.setAttribute("aria-hidden", "true");
  return dot;
}

function updateVocabulary(force = false) {
  const key = JSON.stringify([model.counts, model.production, mix]);
  if (force || key !== vocabularyKey) {
    vocabularyRows = sample(model, mix).rows;
    vocabularyKey = key;
  }
  const rules = prepare(model);
  const result = classify(vocabularyRows, rules);
  const groups = vocabularyRows.map((row, a) => {
    const group = node("div", "vocabGroup");
    const name = model.classes[a].replace(/^class\s+/i, "");
    group.append(el("h5", "Class " + name), node("span", "dotCounts",
      row.map((n,y) => n + " " + featureValues[y].label.toLowerCase()).join(" · ")));
    // Large lexical inventories retain exact counts without creating thousands of dots.
    if (model.counts[a] <= 400) {
      const dots = node("div","dots");
      dots.setAttribute("aria-hidden","true");
      row.forEach((n,y) => {
        for (let i = 0; i < n; i++) {
          dots.append(vocabularyDot(y));
        }
      });
      group.append(dots);
    }
    return group;
  });
  const keyRow = node("div", "curveKey vocabKey");
  featureValues.forEach((value, y) => {
    const item = el("span");
    item.append(vocabularyDot(y), document.createTextNode(" " + model.featureName + " " + value.label.toLowerCase()));
    keyRow.append(item);
  });
  $("sampleResult").replaceChildren(keyRow, ...groups);
  const rows = rules.map((rule, i) => {
    const tolerable = el("span", result.passing[i] ? "Yes" : "No");
    tolerable.append(node("small", "testCount", rule.size < 2 ? "Fewer than 2 types" :
      result.exceptions[i] + " exceptions · " + rule.allowance + " allowed"));
    return [model.states[i], tolerable, result.winner === i ? "Yes" : "No"];
  });
  const outcome = node("p", "learningOutcome");
  const learned = result.winner === rules.length
    ? model.states[result.winner] + " (memorized forms)"
    : model.states[result.winner];
  outcome.append(el("strong", "Learning outcome: "), document.createTextNode(learned));
  $("childDecision").replaceChildren(table(["Rule", "Tolerable?", "Learned?"], rows), outcome);
}
$("sample").onclick = () => updateVocabulary(true);

function renderAcquisition(data) {
  const probabilities = data.outcomes.map(pct);
  $("outcomes").replaceChildren(table(model.states, [probabilities], "Probability of acquiring each grammar"));
}

function sourcePairs() { return [[0,1],[0,2],[1,2]]; }

// Curves use exact evaluations at 1% intervals. The map samples a triangular lattice.
function calculateSweep({data: m}) {
  try {
    const rules = prepare(m);
    const budget = {left: 32000000};
    const outcome = shares => exact(m, shares, rules, budget).outcomes;
    const curves = sourcePairs().map(([a,b]) => Array.from({length:101}, (_,i) => {
      const shares = [0,0,0];
      shares[a] = 1 - i/100;
      shares[b] = i/100;
      return outcome(shares);
    }));
    const n = 32;
    const grid = Array.from({length:n+1}, (_,i) => Array.from({length:n+1-i}, (_,j) =>
      outcome([i/n, j/n, (n-i-j)/n])));
    postMessage({curves, n, grid});
  } catch (error) { postMessage({error: error.message}); }
}
const gridWorkerCode = [prepare,probabilities,classify,exact,sourcePairs].map(f=>f.toString()).join("\n")
  + "\nonmessage = " + calculateSweep.toString();
const gridURL = URL.createObjectURL(new Blob([gridWorkerCode], {type:"text/javascript"}));

function updateExplorer(valid) {
  validMix = valid;
  const key = JSON.stringify(model);
  if (sweepKey === key) {
    if (sweepData) drawExplorer();
    return;
  }
  sweepKey = key;
  sweepData = null;
  if (sweepWorker) sweepWorker.terminate();
  $("curve").replaceChildren();
  $("triangle").replaceChildren();
  $("sweepStatus").textContent = "Calculating mixture plots…";
  const current = new Worker(gridURL);
  sweepWorker = current;
  function finish(data) {
    if (sweepWorker !== current) return;
    current.terminate();
    sweepWorker = null;
    $("sweepStatus").textContent = data.error || "";
    if (!data.error) { sweepData = data; drawExplorer(); }
  }
  current.onmessage = event => finish(event.data);
  current.onerror = () => finish({error:"The mixture plots could not be calculated."});
  current.postMessage(model);
}

function svgElement(tag, attrs, text) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,value);
  if (text !== undefined) element.textContent = text;
  return element;
}
function chart(label) {
  return svgElement("svg",{viewBox:"0 0 440 285",role:"img","aria-label":label});
}
function plotText(svg,x,y,text,anchor="middle") {
  svg.append(svgElement("text",{x,y,"text-anchor":anchor},text));
}
function selectedPoint(svg,x,y) {
  svg.append(svgElement("circle",{cx:x,cy:y,r:5,fill:"white",stroke:"#152d32","stroke-width":2}));
}
function localPoint(svg,event) {
  return new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
}
function applyMixture(shares) {
  mix = shares;
  mixtureFields();
  refresh();
}
function axisTitle(svg, x, y, text, angle = 0) {
  svg.append(svgElement("text", {transform:`translate(${x} ${y}) rotate(${angle})`, "text-anchor":"middle"}, text));
}
function drawCurve() {
  const [a,b] = $("edge").value.split(",").map(Number);
  const k = sourcePairs().findIndex(pair => pair.includes(a) && pair.includes(b));
  const yLabel = "Probability of learning " + model.states[a];
  const xLabel = "Proportion of " + model.states[b] + " input";
  const svg = chart("Probability of learning each grammar (" + model.states.join(", ") + ") versus " + xLabel);
  const x = p => 68 + 344*p, y = p => 238 - 210*p;
  for (const p of [0,.25,.5,.75,1]) {
    svg.append(svgElement("line",{x1:x(0),x2:x(1),y1:y(p),y2:y(p),stroke:"#dce2df"}));
    plotText(svg,x(0)-7,y(p)+4,percent(p),"end");
    plotText(svg,x(p),255,percent(p));
  }
  axisTitle(svg, 15, y(.5), yLabel, -90);
  axisTitle(svg, x(.5), 277, xLabel);
  // Cached edges run from the lower to the higher source index.
  model.states.forEach((grammar, g) => {
    const points = sweepData.curves[k].map((row,i) => {
      const share = a < b ? i/100 : 1-i/100;
      return [x(share), y(row[g])].join(",");
    }).join(" ");
    const line = svgElement("polyline", {points, fill:"none", stroke:colour(g), "stroke-width":2.6});
    line.append(svgElement("title", {}, "Probability of learning " + grammar));
    svg.append(line);
  });
  if (validMix && mix[a]+mix[b] > 1-1e-9) {
    const px = x(mix[b]);
    svg.append(svgElement("line",{x1:px,x2:px,y1:y(0),y2:y(1),stroke:"#334547","stroke-dasharray":"4 4"}));
  }
  svg.onclick = event => {
    const pt = localPoint(svg,event);
    if (pt.y<y(1)-3 || pt.y>y(0)+3 || pt.x<x(0)-3 || pt.x>x(1)+3) return;
    const p = Math.max(0,Math.min(100,Math.round(100*(pt.x-x(0))/(x(1)-x(0)))))/100;
    const shares = [0,0,0]; shares[a]=1-p; shares[b]=p; applyMixture(shares);
  };
  $("curve").replaceChildren(svg);
}

function triangleXY(a,b) {
  return [352-132*a-264*b, 238-210*a];
}
function triangleTicks(svg) {
  function tick([x,y], dx, dy, label, anchor = "middle") {
    svg.append(svgElement("line", {x1:x, y1:y, x2:x+dx, y2:y+dy, stroke:"#728780"}));
    plotText(svg, x+2*dx, y+2*dy+4, label, anchor);
  }
  for (const p of [0,.25,.5,.75,1]) {
    const label = percent(p);
    tick(triangleXY(p,1-p), -5,-3, label, "end");
    tick(triangleXY(0,p), 0,6, label);
    tick(triangleXY(1-p,0), 5,-3, label, "start");
  }
}
function drawTriangle() {
  const {n,grid} = sweepData;
  const svg = chart("Acquisition probabilities for " + model.states.join(", ") + " by three-source mixture");
  const palette = model.states.map((_, g) => colour(g).slice(1).match(/../g).map(hex => parseInt(hex, 16)));
  const vertexColours = grid.map(row => row.map(outcomes =>
    [0,1,2].map(channel => outcomes.reduce((sum, p, g) => sum + p * palette[g][channel], 0))
  ));
  function facet(vertices) {
    const points = vertices.map(([i,j])=>triangleXY(i/n,j/n).join(",")).join(" ");
    const channels = [0,1,2].map(channel => Math.round(
      vertices.reduce((sum, [i,j]) => sum + vertexColours[i][j][channel], 0) / vertices.length
    ));
    const fill = "rgb(" + channels.join(",") + ")";
    svg.append(svgElement("polygon",{points,fill,stroke:fill,"stroke-width":.55}));
  }
  for (let i=0;i<n;i++) for (let j=0;j<n-i;j++) {
    facet([[i,j],[i+1,j],[i,j+1]]);
    if (i+j<n-1) facet([[i+1,j],[i+1,j+1],[i,j+1]]);
  }
  svg.append(svgElement("polygon",{points:"220,28 88,238 352,238",fill:"none",stroke:"#728780"}));
  triangleTicks(svg);
  const inputLabel = i => "% of " + model.states[i] + " input";
  const slopeAngle = Math.atan2(210,132) * 180 / Math.PI;
  axisTitle(svg, 108, 117, inputLabel(0), -slopeAngle);
  axisTitle(svg, 220, 277, inputLabel(1));
  axisTitle(svg, 332, 117, inputLabel(2), slopeAngle);
  if (validMix) selectedPoint(svg,...triangleXY(mix[0],mix[1]));
  svg.onclick = event => {
    const pt = localPoint(svg,event);
    const a = (238-pt.y)/210, b=(352-132*a-pt.x)/264;
    const shares = [a,b,1-a-b];
    if (Math.min(...shares)<-.004) return;
    const positive = shares.map(v=>Math.max(0,v)), total = positive.reduce((s,v)=>s+v,0);
    applyMixture(positive.map(v=>v/total));
  };
  $("triangle").replaceChildren(svg);
}
function drawExplorer() { drawCurve(); drawTriangle(); }
$("edge").onchange = () => { if (sweepData) drawCurve(); };
