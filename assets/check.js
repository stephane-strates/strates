"use strict";
const numeric=v=>Number.isInteger(v)&&v>=1&&v<=4;
function assess(answers,priority){
  const axes=Array.from({length:4},(_,i)=>{
    const values=answers.slice(i*3,i*3+3);
    const valid=values.flatMap((v,j)=>numeric(v)?[{v,j}]:[]);
    const mean=valid.length>=2?valid.reduce((s,x)=>s+x.v,0)/valid.length:null;
    const lowest=valid.length?valid.reduce((a,b)=>a.v<=b.v?a:b).j:null;
    return {i,mean,valid:valid.length,lowest,priority:priority.includes(i),applicable:values.some(v=>v!=='na')};
  });
  const ordered=axes.filter(a=>a.applicable||a.priority).sort((a,b)=>{
    if(a.priority!==b.priority)return a.priority?-1:1;
    if((a.mean===null)!==(b.mean===null))return a.mean===null?1:-1;
    return (a.mean??5)-(b.mean??5)||a.i-b.i;
  });
  const focus=ordered.slice(0,2);
  let format=focus.length===0||focus.some(a=>a.mean===null||a.mean<2.5)?'check':focus.some(a=>a.mean<3.5)?'roadmap':'advisor';
  return {axes,focus,format};
}
if(typeof module!=="undefined")module.exports={assess};
if(typeof document!=="undefined"){
const root=document.getElementById("check-app");
if(root){
 const lang=document.documentElement.lang in CHECK_I18N?document.documentElement.lang:"fr",t=CHECK_I18N[lang];
 const state={step:-1,answers:Array(12).fill(null),priority:[]};
 const fmt=n=>new Intl.NumberFormat(lang,{minimumFractionDigits:1,maximumFractionDigits:1}).format(n);
 const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
 const button=(label,cls,action)=>{const b=node("button",cls,label);b.type="button";b.addEventListener("click",action);return b};
 const link=(label,cls,url)=>{const a=node("a",cls,label);a.href=url;return a};
 const focusHeading=()=>{const h=root.querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}window.scrollTo({top:0,behavior:"instant"})};
 function go(step){state.step=step;render();focusHeading()}
 function progress(step){
  const p=node("div","check-progress"),r=node("div","progress-top"),title=node("span",null,step===12?t.priorities:t.question+" "+(step+1)+" / 12");
  const completed=state.answers.filter(v=>v!=null).length;
  r.append(title,node("span",null,completed+" / 12"));
  const bar=node("progress");bar.max=12;bar.value=completed;bar.setAttribute("aria-label",t.question);p.append(r,bar);return p;
 }
 function chooseRow(value,heading,description,selected,minor,onSelect,type="radio"){
  const label=node("label","choice"+(selected?" selected":"")+(minor?" minor":""));
  const input=node("input");input.type=type;input.name="answer";input.value=String(value);input.checked=selected;
  const text=node("span");text.append(node("strong",null,heading));if(description)text.append(node("small",null,description));
  label.append(input,text);input.addEventListener("change",()=>onSelect(value,input,label));return label;
 }
 function controls(nextLabel,onNext,disabled=false){const c=node("div","check-controls"),back=button(t.prev,"btn secondary",()=>go(state.step-1)),next=button(nextLabel,"btn",onNext);next.disabled=disabled;c.append(back,next);return {c,next}}
 function render(){
  root.replaceChildren();
  if(state.step===-1){
   const d=node("div","check-intro");d.append(node("p","eyebrow","Strates Grid Maturity Check"),node("h1",null,t.title),node("p","lead",t.intro),node("p","result-meta",t.meta));
   const ul=node("ul","intro-axes");t.axes.forEach(a=>ul.append(node("li",null,a)));d.append(button(t.start,"btn intro-start",()=>go(0)),node("p","privacy",t.privacy),ul);root.append(d);return;
  }
  if(state.step<12){
   const step=state.step;root.append(progress(step));const q=node("div","q-area");
   q.append(node("p","eyebrow",t.axes[Math.floor(step/3)]),node("h1",null,t.q[step]));
   const list=node("fieldset","answer-list");list.append(node("legend",null,t.choose));
   const ui=controls(t.next,()=>go(step+1),state.answers[step]===null);
   function select(v,input,label){state.answers[step]=v;list.querySelectorAll("label").forEach(l=>l.classList.toggle("selected",l===label));ui.next.disabled=false;root.querySelector("progress").value=state.answers.filter(v=>v!=null).length;root.querySelector(".progress-top span:last-child").textContent=state.answers.filter(v=>v!=null).length+" / 12"}
   t.labels.forEach((name,i)=>list.append(chooseRow(i+1,name,t.desc[i],state.answers[step]===i+1,false,select)));
   list.append(chooseRow("unknown",t.unknown,null,state.answers[step]==="unknown",true,select),chooseRow("na",t.na,null,state.answers[step]==="na",true,select));
   q.append(list,ui.c);root.append(q);return;
  }
  if(state.step===12){
   root.append(progress(12));const q=node("div","q-area");q.append(node("p","eyebrow",t.priorities),node("h1",null,t.priorityQ),node("p","form-note",t.priorityHelp));
   const list=node("fieldset","answer-list");list.setAttribute("aria-label",t.priorities);
   function refresh(){for(const l of list.querySelectorAll("label")){const i=l.querySelector("input");i.disabled=state.priority.length>=2&&!i.checked;l.classList.toggle("selected",i.checked)}}
   t.axes.forEach((name,i)=>list.append(chooseRow(i,name,null,state.priority.includes(i),false,(v,input)=>{if(input.checked&&state.priority.length<2)state.priority.push(v);else if(!input.checked)state.priority=state.priority.filter(x=>x!==v);else input.checked=false;refresh()},"checkbox")));
   refresh();const ui=controls(t.see,()=>go(13));q.append(list,ui.c);root.append(q);return;
  }
  const result=assess(state.answers,state.priority),d=node("div","result");
  d.append(node("p","eyebrow","Strates Grid Maturity Check"),node("h1",null,t.results),node("p","lead",t.resultIntro));
  const scores=node("div","score-list");
  result.axes.forEach(a=>{
   const row=node("div","score-row"),label=node("div");label.append(node("strong",null,t.axes[a.i]),node("small",null,a.valid+"/3 "+t.coverage+(a.priority?" · "+t.priority:"")));
   const bar=node("div","bar");bar.setAttribute("role","meter");bar.setAttribute("aria-label",t.axes[a.i]);bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","4");if(a.mean!==null){const fill=node("span");fill.style.width=(a.mean/4*100)+"%";bar.append(fill);bar.setAttribute("aria-valuenow",String(a.mean))}else{bar.removeAttribute("role");bar.setAttribute("aria-hidden","true")}
   const score=node("span","score-number",a.mean===null?t.insufficient:fmt(a.mean)+" / 4");row.append(label,bar,score);scores.append(row);
  });
  d.append(scores,node("p","result-meta",t.method));
  if(result.focus.length){d.append(node("h2",null,result.focus.length===1?t.nextStep:t.nextSteps));result.focus.forEach(a=>{
    const box=node("article","recommendation");box.append(node("small",null,a.priority?t.selected:t.opportunity),node("h3",null,t.axes[a.i]),node("p",null,a.mean===null?t.clarify:a.mean>=3.5?t.maintain:t.actions[a.i*3+a.lowest]));d.append(box)
  })}
  if(result.focus.length){const format=node("div","format-note");format.append(node("p","eyebrow",t.format),node("h3",null,t[result.format]),node("p",null,t[result.format+"D"]));d.append(format);}else d.append(node("p","format-note",t.noFocus));
  const body=t.emailIntro+"\n\n"+t.results+"\n"+result.axes.map(a=>t.axes[a.i]+": "+(a.mean===null?t.insufficient:fmt(a.mean)+"/4")+" ("+a.valid+"/3 "+t.coverage+")").join("\n")+"\n\n"+t.priorities+": "+(state.priority.map(i=>t.axes[i]).join(", ")||t.noPriority)+"\n"+t.emailEnd;
  const actions=node("div","result-actions");actions.append(link(t.book,"btn","https://calendar.app.google/NgDCqgev8hTCoKu39"),link(t.email,"btn secondary","mailto:contact@strates.energy?subject="+encodeURIComponent(t.emailSubject)+"&body="+encodeURIComponent(body)),button(t.print,"btn secondary",()=>window.print()));
  d.append(actions,node("p","result-privacy",t.resultPrivacy));const nav=node("div","check-controls");nav.append(button(t.edit,"subtle",()=>go(0)),button(t.restart,"subtle",()=>{state.answers.fill(null);state.priority=[];go(-1)}));d.append(nav);root.append(d);
 }
 render();
}}
