"use strict";
const $=id=>document.getElementById(id);
const colours=["#127269","#b65132","#595e95","#8c6823","#3380a2","#ad4c78"];
const colour=i=>colours[i%colours.length];
const pct=n=>(100*n).toFixed(2)+"%";
let model, mix, worker;
const featureValues = [
  {mark: "✓", label: "Present"},
  {mark: "✗", label: "Absent"}
];
function calculateAcquisition({data: [caseModel, mixture]}) {
  try {
    const rules = prepare(caseModel);
    postMessage(exact(caseModel, mixture, rules, {left: 12000000}));
  } catch (error) {
    postMessage({error: error.message});
  }
}
const workerSource = [prepare, probabilities, classify, exact].map(fn => fn.toString()).join("\n")
  + "\nonmessage = " + calculateAcquisition.toString();
const workerURL=URL.createObjectURL(new Blob([workerSource],{type:"text/javascript"}));
function el(tag,text){const node=document.createElement(tag);if(text!==undefined) node.textContent=text;return node;}
function swatch(name,i){const s=el("span"),dot=el("i");dot.className="swatch";dot.style.background=colour(i);s.append(dot,document.createTextNode(name));return s;}
function table(head,rows,caption){
  const t=el("table");if(caption)t.append(el("caption",caption));
  const tr=el("tr");head.forEach(x=>tr.append(el("th",x)));t.append(tr);
  rows.forEach(row=>{const r=el("tr");row.forEach(x=>{const td=el("td");td.append(x instanceof Node?x:document.createTextNode(String(x)));r.append(td)});t.append(r)});return t;
}
// Each clause predicts one outcome over a set of classes. A rule can have
// several clauses (as in short-a), but still receives a single productivity test.
let clauses;
function loadPreset(index) {
  model = JSON.parse(JSON.stringify(presets[index]));
  mix = model.mix.slice();
  clauses = model.predictions.map(row => {
    const values = [...new Set(row.filter(value => value !== null))];
    if (!values.length) values.push(model.targets[0]);
    return values.map(value => ({
      target: model.targets.indexOf(value),
      domain: row.map(prediction => prediction === value)
    }));
  });
  resetViews();
  $("predictorFields").replaceChildren(...model.predictors.map((_, i) => {
    const title = "Predictor feature " + (i + 1);
    const label = el("label", title);
    const input = nameField(model.predictors, i, title, vocabularyFields);
    input.id = "predictorFeature" + (i + 1);
    label.htmlFor = input.id;
    label.append(input);
    return label;
  }));
  vocabularyFields();
  $("targetFeature").value = model.featureName;
  ruleFields();
  mixtureFields();
  refresh();
}

function inputField(type, value, label) {
  const input = el("input");
  input.type = type;
  input.value = value;
  input.setAttribute("aria-label", label);
  return input;
}

function nameField(names, index, label, onRename) {
  const input = inputField("text", names[index], label);
  input.required = true;
  input.oninput = () => {
    const name = input.value.trim();
    const duplicate = names.some((other, i) => i !== index && other === name);
    input.setCustomValidity(name && !duplicate ? "" : "Enter a distinct, nonempty name.");
    if (!name || duplicate || names[index] === name) return;
    names[index] = name;
    onRename?.();
  };
  input.onblur = () => {
    input.value = names[index];
    input.setCustomValidity("");
  };
  return input;
}

function vocabularyFields() {
  const rows = model.classes.map((name, i) => {
    const label = nameField(model.classes, i, "Name of class " + (i + 1), () => {
      count.setAttribute("aria-label", "Type count for " + model.classes[i]);
      values.forEach((select, feature) => select.setAttribute("aria-label", model.classes[i] + " — " + model.predictors[feature]));
      ruleFields();
      refresh();
    });
    const count = inputField("number", model.counts[i], "Type count for " + name);
    count.min = 0;
    count.max = 100000;
    count.step = 1;
    count.required = true;
    count.onchange = () => {
      if (count.reportValidity()) {
        model.counts[i] = count.valueAsNumber;
        refresh();
      } else count.value = model.counts[i];
    };
    const values = model.classFeatures[i].map((present, feature) => {
      const select = el("select");
      select.setAttribute("aria-label", name + " — " + model.predictors[feature]);
      featureValues.forEach(value => select.add(new Option(value.mark, value.label)));
      select.selectedIndex = present ? 0 : 1;
      select.onchange = () => { model.classFeatures[i][feature] = select.selectedIndex === 0; };
      return select;
    });
    return [label, ...values, count];
  });
  $("classes").replaceChildren(table(["Class", ...model.predictors, "Type count"], rows));
}

$("targetFeature").oninput = event => {
  const name = event.target.value.trim();
  if (!name || name === model.featureName) return;
  model.featureName = name;
  ruleFields();
  if (!$("sample").disabled) updateVocabulary();
};
$("targetFeature").onblur = event => { event.target.value = model.featureName; };

function syncPredictions() {
  model.predictions = clauses.map(rule => model.classes.map((_, i) => {
    const clause = rule.find(part => part.domain[i]);
    return clause ? model.targets[clause.target] : null;
  }));
}

function ruleFields() {
  const rows = [];
  clauses.forEach((rule, r) => {
    rule.forEach((part, j) => {
      const domain = el("div");
      domain.className = "domainChoices";
      model.classes.forEach((name, a) => {
        const box = el("input");
        box.type = "checkbox";
        box.checked = part.domain[a];
        box.setAttribute("aria-label", model.states[r] + ", clause " + (j + 1) + ", " + name);
        box.onchange = () => {
          // A class can belong to at most one clause of this rule.
          if (box.checked) rule.forEach(other => { other.domain[a] = false; });
          part.domain[a] = box.checked;
          syncPredictions();
          if (rule.length > 1) {
            rule.forEach((other,k) => { domainBox(r,k,a).checked = other.domain[a]; });
          }
          refresh();
        };
        box.id = "domain-" + [r,j,a].join("-");
        const label = el("label");
        label.append(box, document.createTextNode(name));
        domain.append(label);
      });
      const prediction = el("select");
      prediction.id = "prediction-" + r + "-" + j;
      prediction.setAttribute("aria-label", model.states[r] + " prediction, clause " + (j + 1));
      featureValues.forEach(value => prediction.add(new Option(value.mark + " " + value.label)));
      prediction.selectedIndex = part.target;
      prediction.onchange = () => {
        part.target = prediction.selectedIndex;
        syncPredictions();
        refresh();
      };
      let ruleName = "";
      if (j === 0) {
        ruleName = nameField(model.states, r, "Name of rule " + (r + 1), () => {
          rule.forEach((_, k) => {
            const prefix = model.states[r] + ", clause " + (k + 1) + ", ";
            model.classes.forEach((name, a) => domainBox(r,k,a).setAttribute("aria-label", prefix + name));
            $("prediction-" + r + "-" + k).setAttribute("aria-label", model.states[r] + " prediction, clause " + (k + 1));
          });
          mixtureFields();
          explorerLabels();
          refresh();
        });
      }
      rows.push([ruleName, domain, prediction]);
    });
  });
  $("definition").replaceChildren(table(["Rule", "Domain", "Predicted " + model.featureName + " value"], rows));
}

function domainBox(rule, part, index) {
  return $("domain-" + [rule, part, index].join("-"));
}

function mixtureFields() {
  $("mixture").replaceChildren(...model.states.map((name, i) => {
    const label = el("label");
    const input = inputField("number", Number((mix[i] * 100).toFixed(8)), name + " source share (%)");
    input.id = "share" + i;
    input.min = 0;
    input.max = 100;
    input.step = "any";
    input.required = true;
    input.oninput = () => {
      mix[i] = input.validity.valid ? input.valueAsNumber / 100 : NaN;
      refresh();
    };
    label.append(swatch(name, i), input, document.createTextNode("%"));
    return label;
  }));
}
function refresh(){
  if (worker) worker.terminate();
  worker = null;
  $("outcomes").replaceChildren();
  const total = mix.reduce((sum, share) => sum + share, 0);
  const valid = Number.isFinite(total) && Math.abs(total - 1) < 1e-9;
  $("sample").disabled = !valid;
  updateExplorer(valid);
  if (!valid) {
    $("mixStatus").textContent = Number.isFinite(total)
      ? "Total " + Number((100 * total).toFixed(6)) + "%. Enter shares totaling 100%."
      : "Enter a percentage from 0 to 100 for each source.";
    $("childDecision").replaceChildren();
    $("sampleResult").replaceChildren();
    $("status").textContent = "";
    return;
  }
  $("mixStatus").textContent = "";
  updateVocabulary();
  $("status").textContent = "Calculating…";
  const current = new Worker(workerURL);
  worker = current;
  current.onmessage = ({data}) => {
    if (worker !== current) return;
    current.terminate();
    worker = null;
    $("status").textContent = data.error || "";
    if (data.error) return;
    renderAcquisition(data);
  };
  current.onerror = () => {
    if (worker !== current) return;
    current.terminate();
    worker = null;
    $("status").textContent = "The acquisition calculation could not run in this browser.";
  };
  current.postMessage([model, mix]);
}
