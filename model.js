"use strict";
// The index of each row/column is shared by the configuration and the result.
function prepare(model) {
  const {classes, counts, targets, states, predictions, production} = model;
  for (const names of [classes, targets, states]) {
    if (!Array.isArray(names) || !names.length || names.length > 64 ||
        names.some(n => typeof n !== "string" || !n.trim()) || new Set(names).size !== names.length)
      throw Error("Use 1–64 distinct nonempty names in each list.");
  }
  if (states.length < 2) throw Error("Supply a candidate and a fallback state.");
  if (counts.length !== classes.length || counts.some(n => !Number.isSafeInteger(n) || n < 0 || n > 100000))
    throw Error("Enter one integer type count (0–100,000) per class.");
  if (predictions.length !== states.length - 1) throw Error("Supply one prediction row per candidate. The last state is the fallback.");
  const rules = predictions.map(row => {
    if (row.length !== classes.length || row.some(y => y !== null && !targets.includes(y)))
      throw Error("Each prediction must name a target or be null (outside the domain).");
    const indexes = row.map(y => targets.indexOf(y));
    const size = counts.reduce((sum, n, a) => sum + (indexes[a] < 0 ? 0 : n), 0);
    return {indexes, size, allowance: size < 2 ? -1 : Math.floor(size / Math.log(size))};
  });
  if (!Array.isArray(production) || production.length !== states.length) throw Error("Supply productions for every grammar.");
  for (const grammar of production) {
    if (grammar.length !== classes.length) throw Error("Supply a production distribution for every class.");
    for (const p of grammar)
      if (!Array.isArray(p) || p.length !== targets.length || p.some(v => !Number.isFinite(v) || v < 0) ||
          Math.abs(p.reduce((a,b)=>a+b,0)-1) > 1e-10) throw Error("Each production vector must be nonnegative and sum to one.");
  }
  rules.priority = rules.map((_,i)=>i);
  if(model.priority !== "listed") rules.priority.sort((i,j)=>rules[j].size-rules[i].size || i-j);
  return rules;
}

function probabilities(m, mix) {
  return m.classes.map((_,a) => m.targets.map((_,y) =>
    mix.reduce((sum,p,g) => sum + p*m.production[g][a][y], 0)));
}
function classify(rows, rules) {
  const exceptions = rules.map(r => r.size - r.indexes.reduce((sum,y,a) => sum+(y<0 ? 0 : rows[a][y]),0));
  const passing = exceptions.map((e,i) => e <= rules[i].allowance);
  const first = rules.priority.find(i => passing[i]);
  return {exceptions, passing, winner:first === undefined ? rules.length : first};
}
function sample(m,mix) {
  const rows = probabilities(m,mix).map((p,a) => {
    const row = p.map(()=>0);
    for(let i=0;i<m.counts[a];i++){
      let remaining=Math.random(), y=0;
      while(y<p.length-1 && remaining>=p[y]) remaining-=p[y++];
      row[y]++;
    }
    return row;
  });
  return {rows,...classify(rows,prepare(m))};
}
function exact(m,mix,rules,budget) {
  const probs=probabilities(m,mix);
  let tables=1;
  probs.forEach((p,a)=>{
    const k=p.filter(v=>v>0).length;
    let options=1;
    for(let j=1;j<k;j++) options *= (m.counts[a]+j)/j;
    if(options*m.targets.length>500000) throw Error("Too many possible class histograms. Reduce class size or target count.");
    tables *= options;
  });
  const cost=Math.round(tables)*rules.length*m.classes.length;
  if(cost>budget.left || !Number.isFinite(cost)) throw Error("Exact enumeration is too large for this run. Reduce the class counts or the number of target values.");
  budget.left-=cost;
  const logFact=[0];
  for(let k=1;k<=Math.max(...m.counts);k++) logFact.push(logFact[k-1]+Math.log(k));
  const choices=probs.map((p,a)=>{
    const n=m.counts[a], support=p.map((v,i)=>v>0?i:-1).filter(i=>i>=0);
    const result=[], row=p.map(()=>0);
    function fill(pos,left,logMass){
      const y=support[pos], last=pos===support.length-1;
      for(let k=last?left:0;k<=left;k++){
        row[y]=k;
        const weight=logMass+k*Math.log(p[y])-logFact[k];
        if(last) result.push([row.slice(), Math.exp(weight)]);
        else fill(pos+1,left-k,weight);
      }
    }
    fill(0,n,logFact[n]);
    return result;
  });
  const outcomes=m.states.map(()=>0), eligible=rules.map(()=>0), rows=[];
  function visit(a,weight){
    if(a===choices.length){
      const result=classify(rows,rules);
      outcomes[result.winner]+=weight;
      result.passing.forEach((pass,i)=>{if(pass) eligible[i]+=weight;});
      return;
    }
    for(const [row,p] of choices[a]){
      if(p===0) continue;
      rows[a]=row;
      visit(a+1,p*weight);
    }
  }
  visit(0,1);
  const total=outcomes.reduce((a,b)=>a+b,0);
  return {outcomes:outcomes.map(v=>v/total),eligible:eligible.map(v=>v/total)};
}
function simulate(m,mix,steps,rho){
  const rules=prepare(m), budget={left:12000000};
  const first=exact(m,mix,rules,budget), history=[mix.slice()];
  for(let t=0;t<steps;t++){
    const previous=history[t];
    const result=t===0 ? first : exact(m,previous,rules,budget);
    history.push(previous.map((v,i)=>(1-rho)*v+rho*result.outcomes[i]));
  }
  return {first,history,rules};
}
