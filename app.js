{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PRESETS={
 uni:{name:'5-point university scale',grades:[['A',5,'70–100'],['B',4,'60–69'],['C',3,'50–59'],['D',2,'45–49'],['E',1,'40–44'],['F',0,'0–39']],
  classes:[['First Class',4.5],['Second Class Upper (2:1)',3.5],['Second Class Lower (2:2)',2.4],['Third Class',1.5],['Pass',1.0]]},
 poly:{name:'4-point polytechnic scale',grades:[['A',4,'75–100'],['AB',3.5,'70–74'],['B',3.25,'65–69'],['BC',3,'60–64'],['C',2.75,'55–59'],['CD',2.5,'50–54'],['D',2.25,'45–49'],['E',2,'40–44'],['F',0,'0–39']],
  classes:[['Distinction',3.5],['Upper Credit',3.0],['Lower Credit',2.5],['Pass',2.0]]}
};
const CATS=['Feeding','Transport','Data and airtime','Accommodation','School materials','Personal care','Social','Other'];
const KEY='campusmate-v1';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const emptySem=n=>({n,c:[{c:'',t:'',u:'',g:''},{c:'',t:'',u:'',g:''},{c:'',t:'',u:'',g:''}]});
const presetCopy=k=>({grades:PRESETS[k].grades.map(g=>[g[0],String(g[1])]),classes:PRESETS[k].classes.map(c=>[c[0],String(c[1])])});
const blank=()=>fixX({v:2,scale:'uni',custom:presetCopy('uni'),sems:[emptySem('First semester')],prior:{cg:'',u:''},tgt:{cls:1,cg:'',left:'',per:''},alt:{},
 bud:{allow:'',next:'',save:'',saved:'',start:'',view:'day',bills:[{n:'Transport',a:''},{n:'Data',a:''}],spent:[]},exams:[],hours:'',done:{},tasks:[],tt:[],name:'',ttView:'week',sd:{},onb:false},{});
let S;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const naira=v=>(v<0?'−':'')+'₦'+Math.round(Math.abs(v)).toLocaleString('en-NG');
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const daysTo=s=>{const d=parseD(s);return d?Math.round((d-today())/864e5):null};
const fmtD=s=>{const d=parseD(s);return d?d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):''};
const showErr=(id,t)=>{const e=$(id);if(!e)return;e.textContent=t||'';e.hidden=!t};

/* confirm dialog */
let dlgRes=null;
const confirmBox=(title,text,yes='Delete')=>new Promise(r=>{dlgRes=r;$('dlgT').textContent=title;$('dlgP').textContent=text;$('dlgYes').textContent=yes;$('dlg').hidden=false;$('dlgNo').focus()});
const closeDlg=v=>{$('dlg').hidden=true;if(dlgRes){dlgRes(v);dlgRes=null}};
$('dlgYes').addEventListener('click',()=>closeDlg(true));$('dlgNo').addEventListener('click',()=>closeDlg(false));
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))closeDlg(false)});


/* ===== grading scale ===== */
function SC(){
 if(S.scale!=='custom')return{...PRESETS[S.scale],max:Math.max(...PRESETS[S.scale].grades.map(g=>g[1]))};
 const grades=S.custom.grades.filter(g=>g[0].trim()&&g[1]!==''&&isFinite(parseFloat(g[1]))&&parseFloat(g[1])>=0).map(g=>[g[0].trim().toUpperCase(),parseFloat(g[1]),'']);
 const classes=S.custom.classes.filter(c=>c[0].trim()&&c[1]!==''&&isFinite(parseFloat(c[1]))).map(c=>[c[0].trim(),parseFloat(c[1])]).sort((a,b)=>b[1]-a[1]);
 return{name:'your custom scale',grades,classes,max:grades.length?Math.max(...grades.map(g=>g[1])):5};
}
function setScale(s){
 if(S.scale!==s){S.alt=S.alt||{};S.alt[S.scale]={sems:S.sems,prior:S.prior,tgt:S.tgt};const o=S.alt[s],b=blank();S.sems=o?o.sems:b.sems;S.prior=o?o.prior:b.prior;S.tgt=o?o.tgt:b.tgt;
  $('pCgpa').value=S.prior.cg;$('pUnits').value=S.prior.u;$('tLeft').value=S.tgt.left;$('tUnits').value=S.tgt.per;$('tCg').value=S.tgt.cg||'';$('priorBox').open=num(S.prior.cg)>0}
 S.scale=s;['uni','poly','custom'].forEach(k=>$({uni:'sUni',poly:'sPoly',custom:'sCus'}[k]).setAttribute('aria-pressed',k===s));
 $('customBox').hidden=s!=='custom';if(s==='custom')renderCustom();
 refreshScale();
}
function refreshScale(){const G=SC().grades.map(g=>g[0]);S.sems.forEach(m=>m.c.forEach(c=>{if(c.g&&!G.includes(c.g))c.g=''}));
 const n=SC().classes.length;if(S.tgt.cls!=='x'&&S.tgt.cls>=n)S.tgt.cls=0;renderSems();renderTgtOpts();renderScale();calcC();save()}
function renderScale(){const sc=SC();$('scaleNote').textContent='Using the '+sc.name+'.'+(S.scale==='custom'?'':' Confirm cut-offs with your school handbook, or choose Custom to set your own.');
 $('scaleList').innerHTML=sc.grades.map(g=>`<span>${esc(g[0])}${g[2]?' · '+g[2]:''} · ${g[1]}</span>`).join('')}
function renderCustom(){
 $('cuGrades').innerHTML=S.custom.grades.map((g,i)=>`<div class="cur"><input data-cg="${i}" data-k="0" value="${esc(g[0])}" maxlength="4" aria-label="Grade letter" placeholder="A"><input data-cg="${i}" data-k="1" value="${esc(g[1])}" type="number" inputmode="decimal" min="0" step="0.05" aria-label="Grade points" placeholder="5"><button type="button" class="x" data-del-cg="${i}" aria-label="Remove grade">×</button></div>`).join('');
 $('cuClasses').innerHTML=S.custom.classes.map((c,i)=>`<div class="cur"><input data-cc="${i}" data-k="0" value="${esc(c[0])}" maxlength="40" aria-label="Class name" placeholder="First Class"><input data-cc="${i}" data-k="1" value="${esc(c[1])}" type="number" inputmode="decimal" min="0" step="0.01" aria-label="Minimum CGPA" placeholder="4.50"><button type="button" class="x" data-del-cc="${i}" aria-label="Remove class">×</button></div>`).join('');
 checkCustom();
}
function checkCustom(){const L=S.custom.grades.map(g=>g[0].trim().toUpperCase()).filter(Boolean);let m='';
 if(new Set(L).size!==L.length)m='Each grade letter must be different.';
 else if(S.custom.grades.some(g=>g[1]!==''&&num(g[1])<0))m='Grade points cannot be negative.';
 else if(!SC().grades.length)m='Add at least one grade with its points.';
 showErr('cuErr',m)}
$('cuGrades').addEventListener('input',e=>{const t=e.target;if(t.dataset.cg===undefined)return;S.custom.grades[t.dataset.cg][t.dataset.k]=t.value;checkCustom();renderSemGrades();renderScale();renderTgtOpts();calcC();save()});
$('cuClasses').addEventListener('input',e=>{const t=e.target;if(t.dataset.cc===undefined)return;S.custom.classes[t.dataset.cc][t.dataset.k]=t.value;renderTgtOpts();calcC();save()});
$('cuGrades').addEventListener('click',e=>{const b=e.target.closest('[data-del-cg]');if(!b)return;S.custom.grades.splice(+b.dataset.delCg,1);renderCustom();refreshScale()});
$('cuClasses').addEventListener('click',e=>{const b=e.target.closest('[data-del-cc]');if(!b)return;S.custom.classes.splice(+b.dataset.delCc,1);renderCustom();refreshScale()});
$('cuAddG').addEventListener('click',()=>{S.custom.grades.push(['','']);renderCustom();save();const r=$('cuGrades').querySelectorAll('input[data-k="0"]');r[r.length-1]?.focus()});
$('cuAddC').addEventListener('click',()=>{S.custom.classes.push(['','']);renderCustom();save();const r=$('cuClasses').querySelectorAll('input[data-k="0"]');r[r.length-1]?.focus()});
$('cuFromUni').addEventListener('click',()=>{S.custom=presetCopy('uni');renderCustom();refreshScale()});
$('cuFromPoly').addEventListener('click',()=>{S.custom=presetCopy('poly');renderCustom();refreshScale()});

/* ===== CGPA ===== */
const gp=g=>{const f=SC().grades.find(x=>x[0]===g);return f?f[1]:null};
const unitOk=v=>v===''||(/^\d+$/.test(String(v).trim())&&+v>=1&&+v<=12);
function semCalc(m){let p=0,u=0;m.c.forEach(c=>{if(!unitOk(c.u)||c.u==='')return;const un=+c.u,q=gp(c.g);if(q!==null){p+=un*q;u+=un}});return{p,u}}
function gradeOpts(){return SC().grades.map(g=>`<option value="${esc(g[0])}">${esc(g[0])}</option>`).join('')}
function renderSems(){
 const opts=gradeOpts();
 $('sems').innerHTML=S.sems.map((m,i)=>`<div class="sem"><div class="semh"><input data-s="${i}" data-f="n" value="${esc(m.n)}" aria-label="Semester name" maxlength="40"><span class="gpa" id="gpa${i}">GPA –</span><button type="button" class="x" data-del-sem="${i}" aria-label="Remove ${esc(m.n)}">×</button></div>
<div class="crow hd"><span>Course code</span><span>Units</span><span>Grade</span><span></span></div>
${m.c.map((c,j)=>`<div class="crow"><input data-s="${i}" data-i="${j}" data-f="c" value="${esc(c.c)}" placeholder="MTH 101" aria-label="Course code" maxlength="20"><input data-s="${i}" data-i="${j}" data-f="u" value="${esc(c.u)}" type="number" inputmode="numeric" min="1" max="12" step="1" placeholder="3" aria-label="Course units"${unitOk(c.u)?'':' class="bad" aria-invalid="true"'}><select data-s="${i}" data-i="${j}" data-f="g" aria-label="Grade"><option value="">Grade</option>${opts}</select><button type="button" class="x" data-del-c="${i}.${j}" aria-label="Remove course">×</button><input class="tt" data-s="${i}" data-i="${j}" data-f="t" value="${esc(c.t||'')}" placeholder="Course title (optional)" aria-label="Course title" maxlength="60"></div>`).join('')}
<p class="err semerr" id="semErr${i}" hidden></p>
<div class="semf"><button type="button" class="add" data-add-c="${i}">+ Add course</button></div></div>`).join('')||'<div class="empty">No semesters yet. Tap "Add semester" to start.</div>';
 renderSemGrades();
}
function renderSemGrades(){const opts=gradeOpts();S.sems.forEach((m,i)=>m.c.forEach((c,j)=>{const el=document.querySelector(`select[data-s="${i}"][data-i="${j}"]`);if(!el)return;if(el.options.length-1!==SC().grades.length||[...el.options].slice(1).some((o,k)=>o.value!==SC().grades[k][0]))el.innerHTML='<option value="">Grade</option>'+opts;el.value=c.g;if(el.value!==c.g){c.g='';el.value=''}}))}
function renderTgtOpts(){const cl=SC().classes;$('tCls').innerHTML=cl.map((c,i)=>`<option value="${i}">${esc(c[0])} (${c[1].toFixed(2)}+)</option>`).join('')+'<option value="x">A specific CGPA</option>';
 $('tCls').value=S.tgt.cls==='x'?'x':String(Math.min(S.tgt.cls,Math.max(cl.length-1,0)));if(!cl.length)$('tCls').value='x';$('tCgWrap').hidden=$('tCls').value!=='x'}
const classOf=v=>{for(const c of SC().classes)if(v>=c[1]-1e-9)return c[0];return SC().classes.length?'Below '+SC().classes[SC().classes.length-1][0]:'No classes set'};
function semErrors(){S.sems.forEach((m,i)=>{const bad=m.c.some(c=>!unitOk(c.u));const miss=m.c.some(c=>c.u!==''&&unitOk(c.u)&&!c.g)||m.c.some(c=>c.g&&c.u==='');
 showErr('semErr'+i,bad?'Units must be a whole number from 1 to 12.':miss?'Some courses are missing units or a grade, so they are not counted yet.':'')})}
function hintFor(need){const g=SC().grades.slice().sort((a,b)=>a[1]-b[1]).find(x=>x[1]>=need-1e-9);return g?` That means mostly ${g[0]} grades or better.`:''}
function calcC(){const r=calcC0();renderAnal();return r}
function calcC0(){
 const sc=SC(),mx=sc.max;let P=0,U=0,last=null;const hist=[];
 const pc=num(S.prior.cg),pu=num(S.prior.u);let perr='';
 if(S.prior.cg!==''&&(pc<0||pc>mx))perr=`Your CGPA must be between 0 and ${mx.toFixed(2)} on this scale.`;
 else if(S.prior.u!==''&&(pu<0||!Number.isInteger(pu)))perr='Total units must be a whole number.';
 else if((S.prior.cg!==''&&S.prior.u==='')||(S.prior.cg===''&&S.prior.u!==''))perr='Enter both your current CGPA and total units.';
 showErr('pErr',perr);$('pCgpa').classList.toggle('bad',!!perr&&S.prior.cg!==''&&(pc<0||pc>mx));
 if(!perr&&pc>0&&pu>0){P+=pc*pu;U+=pu}
 S.sems.forEach((m,i)=>{const r=semCalc(m);P+=r.p;U+=r.u;const el=$('gpa'+i);if(el)el.textContent=r.u?'GPA '+(r.p/r.u).toFixed(2):'GPA –';if(r.u){last=r.p/r.u;hist.push({n:m.n,g:r.p/r.u,c:P/U})}});
 semErrors();
 const cg=U?P/U:0;
 $('cg').textContent=cg.toFixed(2);$('tu').textContent=U;$('lg').textContent=last===null?'–':last.toFixed(2);
 $('cgMeter').style.width=(mx?Math.min(cg/mx,1)*100:0).toFixed(1)+'%';
 const dot=$('clsDot');
 if(!U){$('cls').textContent='Add your courses';dot.style.background='#94a3b8'}
 else{$('cls').textContent=classOf(cg);const top=sc.classes;dot.style.background=top.length>1&&cg>=top[1][1]?'var(--good)':top.length&&cg>=top[top.length-1][1]?'#d97706':'var(--bad)'}
 $('gpaChart').innerHTML=hist.length?hist.map(h=>`<div class="gc"><span>${esc(h.n)}</span><b>${h.g.toFixed(2)}</b><div class="gb"><span style="width:${(h.g/mx*100).toFixed(1)}%"></span></div><small>CGPA after: ${h.c.toFixed(2)}</small></div>`).join(''):'<div class="empty">Your semester GPAs will show here.</div>';
 /* target */
 const out=$('tOut'),left=num(S.tgt.left),per=num(S.tgt.per);
 let T;if($('tCls').value==='x'){const v=num(S.tgt.cg);if(S.tgt.cg===''){out.className='msg info';out.textContent='Enter the CGPA you want to finish with.';return{cg,U}}
  if(v<=0||v>mx){out.className='msg bad';out.textContent=`Target CGPA must be between 0 and ${mx.toFixed(2)}.`;return{cg,U}}T=['a CGPA of '+v.toFixed(2),v]}
 else T=sc.classes[S.tgt.cls];
 if(!T){out.className='msg info';out.textContent='Add your classes of degree in the custom scale first.';return{cg,U}}
 if(S.tgt.left===''||S.tgt.per===''){out.className='msg info';out.textContent='Enter your semesters left and usual units to see your target.';return{cg,U}}
 if(!(Number.isInteger(left)&&left>=1&&left<=20)||!(Number.isInteger(per)&&per>=1&&per<=60)){out.className='msg bad';out.textContent='Semesters left must be 1 to 20 and units per semester 1 to 60, as whole numbers.';return{cg,U}}
 const R=left*per,need=(T[1]*(U+R)-P)/R,s=left>1?'s':'';
 if(!U){out.className='msg info';out.textContent=`To finish with ${T[0]}, aim for a GPA of at least ${T[1].toFixed(2)} in every semester.`+hintFor(T[1])}
 else if(need<=0){out.className='msg good';out.textContent=`You are on course for ${T[0]} even with low grades. Keep passing every course to stay safe.`}
 else if(need>mx+1e-9){let alt=null;for(const c of sc.classes){const n=(c[1]*(U+R)-P)/R;if(n<=mx){alt=[c,n];break}}
  out.className='msg bad';out.textContent=`${T[0]} is no longer possible with ${left} semester${s} left, even with the top grade in every course.`+(alt?` You can still reach ${alt[0][0]} with a GPA of ${Math.max(0,alt[1]).toFixed(2)} per semester. Go for it.`:'')}
 else{const hard=need>mx-0.5;out.className=hard?'msg warn':'msg good';out.textContent=`You need a GPA of at least ${need.toFixed(2)} in each of your next ${left} semester${s} to finish with ${T[0]}.`+hintFor(need)+(hard?' It is hard but possible. Focus on your high-unit courses.':' You can do this.')}
 return{cg,U,last,hist};
}
$('sems').addEventListener('input',e=>{const t=e.target,s=t.dataset.s;if(s===undefined)return;const f=t.dataset.f;
 if(f==='n')S.sems[s].n=t.value;else S.sems[s].c[t.dataset.i][f]=t.value;
 if(f==='u'){const ok=unitOk(t.value);t.classList.toggle('bad',!ok);t.toggleAttribute('aria-invalid',!ok)}calcC();save()});
$('sems').addEventListener('change',e=>{const t=e.target;if(t.dataset.f==='g'){S.sems[t.dataset.s].c[t.dataset.i].g=t.value;calcC();save()}});
$('sems').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.addC!==undefined){const m=S.sems[b.dataset.addC];m.c.push({c:'',t:'',u:'',g:''});renderSems();calcC();save();const r=document.querySelectorAll(`input[data-s="${b.dataset.addC}"][data-f="c"]`);r[r.length-1]?.focus()}
 else if(b.dataset.delC){const [i,j]=b.dataset.delC.split('.').map(Number);const c=S.sems[i].c[j];if((c.c||c.u||c.g)&&!await confirmBox('Remove this course?',(c.c||'This course')+' will be removed from '+S.sems[i].n+'.','Remove'))return;S.sems[i].c.splice(j,1);if(!S.sems[i].c.length)S.sems[i].c.push({c:'',t:'',u:'',g:''});renderSems();calcC();save()}
 else if(b.dataset.delSem!==undefined){const i=+b.dataset.delSem;if(!await confirmBox('Delete this semester?',`${S.sems[i].n} and all its courses will be deleted.`))return;S.sems.splice(i,1);renderSems();calcC();save()}});
const ordinal=['First','Second'];
$('addSem').addEventListener('click',()=>{const n=S.sems.length;S.sems.push(emptySem((ordinal[n%2])+' semester'));renderSems();calcC();save();const r=document.querySelectorAll(`input[data-s="${n}"][data-f="c"]`);r[0]?.focus()});
$('exCgpa').addEventListener('click',async()=>{if(S.sems.some(m=>m.c.some(c=>c.c||c.u||c.g))&&!await confirmBox('Replace with an example?','Your current courses on this scale will be replaced with example courses.','Replace'))return;
 const U=S.scale!=='poly';if(S.scale==='custom'){S.custom=presetCopy('uni');renderCustom()}
 S.sems=U?[{n:'100L first semester',c:[{c:'MTH 101',t:'Elementary Mathematics I',u:'3',g:'A'},{c:'PHY 101',t:'General Physics I',u:'3',g:'B'},{c:'CHM 101',t:'General Chemistry I',u:'3',g:'B'},{c:'GST 101',t:'Use of English',u:'2',g:'A'},{c:'BIO 101',t:'General Biology I',u:'3',g:'C'}]},{n:'100L second semester',c:[{c:'MTH 102',t:'Elementary Mathematics II',u:'3',g:'B'},{c:'PHY 102',t:'General Physics II',u:'3',g:'A'},{c:'CSC 102',t:'Introduction to Computing',u:'3',g:'A'},{c:'GST 102',t:'Philosophy and Logic',u:'2',g:'B'}]}]
 :[{n:'ND1 first semester',c:[{c:'COM 111',t:'Introduction to Computing',u:'3',g:'AB'},{c:'MTH 111',t:'Logic and Linear Algebra',u:'3',g:'B'},{c:'GNS 101',t:'Use of English I',u:'2',g:'A'},{c:'STA 111',t:'Descriptive Statistics',u:'2',g:'BC'}]},{n:'ND1 second semester',c:[{c:'COM 121',t:'Programming Using C',u:'3',g:'A'},{c:'MTH 121',t:'Calculus',u:'3',g:'BC'},{c:'GNS 102',t:'Communication in English',u:'2',g:'AB'}]}];
 S.prior={cg:'',u:''};$('pCgpa').value='';$('pUnits').value='';S.tgt={cls:0,cg:'',left:U?'6':'2',per:'20'};$('tLeft').value=S.tgt.left;$('tUnits').value=S.tgt.per;$('tCg').value='';renderTgtOpts();renderSems();calcC();save()});
$('clrCgpa').addEventListener('click',async()=>{if(!await confirmBox('Clear your CGPA records?','All semesters, courses and targets on this scale will be removed.','Clear'))return;const b=blank();S.sems=b.sems;S.prior=b.prior;S.tgt=b.tgt;$('pCgpa').value='';$('pUnits').value='';$('tLeft').value='';$('tUnits').value='';$('tCg').value='';renderTgtOpts();renderSems();calcC();save()});
[['pCgpa','cg'],['pUnits','u']].forEach(([id,k])=>$(id).addEventListener('input',e=>{S.prior[k]=e.target.value;calcC();save()}));
$('tCls').addEventListener('change',e=>{const v=e.target.value;S.tgt.cls=v==='x'?'x':+v;$('tCgWrap').hidden=v!=='x';calcC();save()});
[['tLeft','left'],['tUnits','per'],['tCg','cg']].forEach(([id,k])=>$(id).addEventListener('input',e=>{S.tgt[k]=e.target.value;calcC();save()}));
$('sUni').addEventListener('click',()=>setScale('uni'));$('sPoly').addEventListener('click',()=>setScale('poly'));$('sCus').addEventListener('click',()=>setScale('custom'));

/* ===== budget ===== */
$('spCat').innerHTML=CATS.map(c=>`<option>${c}</option>`).join('');
function renderBills(){$('bills').innerHTML=S.bud.bills.map((b,i)=>`<div class="brow"><input data-b="${i}" data-f="n" value="${esc(b.n)}" placeholder="Hostel" aria-label="Cost name" maxlength="30"><input data-b="${i}" data-f="a" value="${esc(b.a)}" type="number" inputmode="numeric" min="0" step="100" placeholder="₦ 0" aria-label="Cost amount"${num(b.a)<0?' class="bad"':''}><button type="button" class="x" data-del-b="${i}" aria-label="Remove cost">×</button></div>`).join('')}
function renderLog(){const L=S.bud.spent.map((s,i)=>({...s,i})).sort((a,b)=>(b.d||'').localeCompare(a.d||'')||b.i-a.i);
 $('spLog').innerHTML=L.length?L.slice(0,40).map(s=>`<li><span><span class="ct">${esc(s.cat||'Other')}</span>${esc(s.n)}<br><small>${esc(fmtD(s.d))}</small></span><span style="display:flex;align-items:center;gap:2px"><b>${naira(num(s.a))}</b><button type="button" class="ed" data-ed-s="${s.i}" aria-label="Edit ${esc(s.n)}">Edit</button><button type="button" class="x" data-del-s="${s.i}" aria-label="Delete ${esc(s.n)}">×</button></span></li>`).join('')+(L.length>40?`<li style="justify-content:center;color:var(--mute)">Showing your latest 40 of ${L.length} records.</li>`:''):'<li style="justify-content:center;color:var(--mute)">Nothing logged yet.</li>'}
const startOfWeek=d=>{const x=new Date(d);const k=(x.getDay()+6)%7;x.setDate(x.getDate()-k);return x};
function calcB(){const r=calcB0();renderFin(r);renderFinX(r);return r}
function calcB0(){
 const B=S.bud,al=num(B.allow),sv=Math.max(num(B.save),0),saved=Math.max(num(B.saved),0),bills=B.bills.reduce((t,b)=>t+Math.max(num(b.a),0),0),td=ymd(today());
 const spent=B.spent.reduce((t,s)=>t+num(s.a),0),spentT=B.spent.filter(s=>s.d===td).reduce((t,s)=>t+num(s.a),0);
 const days=daysTo(B.next),left=al-bills-sv-spent,pool=al-bills-sv;
 let berr='';if(B.allow!==''&&al<0)berr='Allowance cannot be negative.';else if(B.save!==''&&num(B.save)<0)berr='Savings goal cannot be negative.';else if(al>0&&bills+sv>al)berr='Your fixed costs and savings goal are more than your allowance.';
 showErr('bErr',berr);
 $('bLeft').textContent=naira(left);$('bToday').textContent=naira(spentT);
 const dot=$('bDot'),st=$('bStat'),wk=B.view==='week';const W=[];
 $('dailyLab').textContent=wk?'You can spend per week':'You can spend per day';
 if(!al){$('daily').textContent='₦0';$('bTodayLeft').textContent='₦0';$('bDays').textContent=days===null?'–':Math.max(days,0);st.textContent='Enter your allowance';dot.style.background='#94a3b8';$('bBar').innerHTML='';$('bLeg').innerHTML=''}
 else{
  if(days===null){$('bDays').textContent='–';$('daily').textContent='Add date';$('bTodayLeft').textContent='–';st.textContent='Add your next allowance date';dot.style.background='#94a3b8'}
  else if(days<=0){$('bDays').textContent='0';$('daily').textContent=naira(Math.max(left,0));$('bTodayLeft').textContent=naira(Math.max(left,0));
   st.textContent=days===0?'Next allowance is due today':'Allowance date has passed';dot.style.background='#d97706';
   if(days<0)W.push(['warn','Your next allowance date has passed. Set your new allowance and date to keep planning.'])}
  else{const before=left+spentT,perDay=before/days,todayLeft=perDay-spentT;
   $('bDays').textContent=days;$('daily').textContent=naira(Math.max(wk?perDay*Math.min(7,days):perDay,0));$('bTodayLeft').textContent=naira(todayLeft);
   if(left<0){st.textContent='Over budget by '+naira(-left);dot.style.background='var(--bad)';W.push(['bad',`You have spent ${naira(-left)} more than your allowance allows. Cut spending or reduce your savings goal.`])}
   else if(pool>0&&left/pool<0.2){st.textContent='Running low';dot.style.background='#d97706';W.push(['warn',`Only ${Math.round(left/pool*100)}% of your spending money is left for ${days} day${days>1?'s':''}.`])}
   else{st.textContent=perDay<500?'Tight. Spend carefully':'On track';dot.style.background=perDay<500?'#d97706':'var(--good)'}
   if(perDay>0&&spentT>perDay)W.push(['bad',`You have gone over today's limit by ${naira(spentT-perDay)}. Spend less over the next few days to catch up.`])}
  const parts=[['Fixed costs',bills,'#142B4A'],['Spent',spent,'#2563EB'],['Saving',sv,'#0F9D78'],['Left',Math.max(left,0),'#CBD5E1']],tot=parts.reduce((t,p)=>t+Math.max(p[1],0),0);
  $('bBar').innerHTML=tot?parts.filter(p=>p[1]>0).map(p=>`<span style="width:${(p[1]/tot*100).toFixed(2)}%;background:${p[2]}"></span>`).join(''):'';
  $('bLeg').innerHTML=tot?parts.filter(p=>p[1]>0).map(p=>`<li><i style="background:${p[2]}"></i>${p[0]} ${naira(p[1])}</li>`).join(''):'';
 }
 $('bWarn').innerHTML=W.map(w=>`<div class="msg ${w[0]} wl">${esc(w[1])}</div>`).join('');
 /* savings */
 const pct=sv>0?Math.min(saved/sv,1):0;$('svMeter').style.width=(pct*100).toFixed(1)+'%';
 $('svText').textContent=sv>0?(saved>=sv?`Goal reached: ${naira(saved)} of ${naira(sv)}. Well done.`:`${naira(saved)} of ${naira(sv)} saved (${Math.round(pct*100)}%). ${naira(sv-saved)} to go.`):'Set a savings goal to track your progress.';
 /* summaries */
 const t0=today(),w0=startOfWeek(t0),wPrev=new Date(w0);wPrev.setDate(wPrev.getDate()-7);const m0=new Date(t0.getFullYear(),t0.getMonth(),1),mPrev=new Date(t0.getFullYear(),t0.getMonth()-1,1);
 let sw=0,spw=0,sm=0,spm=0;const cat={};
 B.spent.forEach(s=>{const d=parseD(s.d),a=num(s.a);if(!d)return;if(d>=w0)sw+=a;else if(d>=wPrev)spw+=a;if(d>=m0)sm+=a;else if(d>=mPrev)spm+=a;const c=s.cat||'Other';cat[c]=(cat[c]||0)+a});
 const cmp=(a,b,lbl)=>b>0?(a>b?`${naira(a-b)} more than last ${lbl}`:a<b?`${naira(b-a)} less than last ${lbl}`:`Same as last ${lbl}`):`Nothing logged last ${lbl}`;
 $('sWeek').textContent=naira(sw);$('sMonth').textContent=naira(sm);$('sWeekCmp').textContent=cmp(sw,spw,'week');$('sMonthCmp').textContent=cmp(sm,spm,'month');
 const cs=Object.entries(cat).sort((a,b)=>b[1]-a[1]),cmax=cs.length?cs[0][1]:0,ctot=cs.reduce((t,c)=>t+c[1],0);
 $('catBars').innerHTML=cs.length?cs.map(c=>`<div class="cb2"><span>${esc(c[0])}</span><div class="gb"><span style="width:${(c[1]/cmax*100).toFixed(1)}%"></span></div><b>${naira(c[1])} <small style="color:var(--mute);font-weight:400">${Math.round(c[1]/ctot*100)}%</small></b></div>`).join(''):'<div class="empty" style="margin-top:8px">Log your spending to see where your money goes.</div>';
 return{perDay:days>0?(left+spentT)/days:null,left,spentT,days};
}
[['bAllow','allow'],['bNext','next'],['bSave','save'],['bSaved','saved'],['bStart','start']].forEach(([id,k])=>$(id).addEventListener('input',e=>{S.bud[k]=e.target.value;calcB();save()}));
['bvDay','bvWeek'].forEach(id=>$(id).addEventListener('click',()=>{S.bud.view=id==='bvWeek'?'week':'day';$('bvDay').setAttribute('aria-pressed',S.bud.view==='day');$('bvWeek').setAttribute('aria-pressed',S.bud.view==='week');calcB();save()}));
$('bills').addEventListener('input',e=>{const t=e.target;if(t.dataset.b===undefined)return;S.bud.bills[t.dataset.b][t.dataset.f]=t.value;if(t.dataset.f==='a')t.classList.toggle('bad',num(t.value)<0);calcB();save()});
$('bills').addEventListener('click',async e=>{const b=e.target.closest('[data-del-b]');if(!b)return;const x=S.bud.bills[+b.dataset.delB];if((x.n||x.a)&&!await confirmBox('Remove this cost?',(x.n||'This cost')+' will be removed.','Remove'))return;S.bud.bills.splice(+b.dataset.delB,1);renderBills();calcB();save()});
$('addBill').addEventListener('click',()=>{S.bud.bills.push({n:'',a:''});renderBills();save();const r=$('bills').querySelectorAll('input[data-f="n"]');r[r.length-1]?.focus()});
let editS=null;
const resetSp=()=>{editS=null;$('spName').value='';$('spAmt').value='';$('spCat').value=CATS[0];$('spDate').value=ymd(today());$('spSubmit').textContent='+ Add spending';$('spCancel').hidden=true;showErr('spErr','')};
$('spForm').addEventListener('submit',e=>{e.preventDefault();const n=$('spName').value.trim(),a=num($('spAmt').value),d=$('spDate').value||ymd(today());
 if(!n){showErr('spErr','Enter what you spent the money on.');$('spName').focus();return}
 if(!(a>0)){showErr('spErr','Enter an amount above ₦0.');$('spAmt').focus();return}
 if(!parseD(d)){showErr('spErr','Choose a valid date.');return}
 const rec={n,a:String(Math.round(a)),d,cat:$('spCat').value};
 if(editS!==null&&S.bud.spent[editS])S.bud.spent[editS]={...S.bud.spent[editS],...rec};else S.bud.spent.push({id:uid(),...rec});
 resetSp();renderLog();calcB();save();$('spName').focus()});
$('spCancel').addEventListener('click',resetSp);
['spName','spAmt'].forEach(id=>$(id).addEventListener('input',()=>showErr('spErr','')));
$('spLog').addEventListener('click',async e=>{const d=e.target.closest('[data-del-s]'),ed=e.target.closest('[data-ed-s]');
 if(ed){const i=+ed.dataset.edS,s=S.bud.spent[i];editS=i;$('spName').value=s.n;$('spAmt').value=s.a;$('spCat').value=CATS.includes(s.cat)?s.cat:'Other';$('spDate').value=s.d;$('spSubmit').textContent='Save changes';$('spCancel').hidden=false;$('spName').focus();$('spForm').scrollIntoView({block:'center'});return}
 if(d){const i=+d.dataset.delS,s=S.bud.spent[i];if(!await confirmBox('Delete this record?',`${s.n}, ${naira(num(s.a))} on ${fmtD(s.d)}.`))return;S.bud.spent.splice(i,1);if(editS===i)resetSp();else if(editS!==null&&editS>i)editS--;renderLog();calcB();save()}});
$('exBud').addEventListener('click',async()=>{if((S.bud.allow||S.bud.spent.length)&&!await confirmBox('Replace with an example?','Your current budget and spending log will be replaced.','Replace'))return;
 const a=n=>{const d=today();d.setDate(d.getDate()+n);return ymd(d)};
 S.bud={allow:'60000',next:a(20),save:'5000',saved:'2000',view:S.bud.view,bills:[{n:'Transport',a:'6000'},{n:'Data',a:'3500'},{n:'Toiletries',a:'2500'}],spent:[{id:uid(),n:'Foodstuff',a:'8000',d:a(0),cat:'Feeding'},{id:uid(),n:'Photocopies',a:'700',d:a(0),cat:'School materials'},{id:uid(),n:'Keke to campus',a:'400',d:a(-2),cat:'Transport'},{id:uid(),n:'Data bundle',a:'1500',d:a(-8),cat:'Data and airtime'}]};fillBud();save()});
$('clrBud').addEventListener('click',async()=>{if(!await confirmBox('Clear your budget?','Your allowance, costs and full spending log will be removed.','Clear'))return;S.bud={...blank().bud,view:S.bud.view};fillBud();save()});
function fillBud(){$('bAllow').value=S.bud.allow;$('bStart').value=S.bud.start||'';$('bNext').value=S.bud.next;$('bSave').value=S.bud.save;$('bSaved').value=S.bud.saved;$('bvDay').setAttribute('aria-pressed',S.bud.view!=='week');$('bvWeek').setAttribute('aria-pressed',S.bud.view==='week');renderBills();renderLog();resetSp();calcB()}

/* ===== study ===== */
const gcal=e=>{const d=parseD(e.d);if(!d)return '#';const f=x=>x.getFullYear()+pad(x.getMonth()+1)+pad(x.getDate());let dates;
 if(/^\d{2}:\d{2}$/.test(e.t||'')){const [h,m]=e.t.split(':').map(Number);const s=new Date(d);s.setHours(h,m);const en=new Date(s.getTime()+2*36e5);const g=x=>f(x)+'T'+pad(x.getHours())+pad(x.getMinutes())+'00';dates=g(s)+'/'+g(en)}
 else{const n=new Date(d);n.setDate(n.getDate()+1);dates=f(d)+'/'+f(n)}
 return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Exam: '+e.c)+'&dates='+dates+'&ctz=Africa/Lagos'+(e.v?'&location='+encodeURIComponent(e.v):'')+'&details='+encodeURIComponent((e.n?e.n+'\n':'')+'Added from CampusMate')};
function allocate(H,pool){const units=Math.round(H*2),w=pool.map(e=>1/Math.max(1,e.dl)),tw=w.reduce((a,b)=>a+b,0);
 const raw=w.map(x=>x/tw*units),base=raw.map(Math.floor);let rem=units-base.reduce((a,b)=>a+b,0);
 raw.map((r,i)=>[r-base[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(rem>0){base[i]++;rem--}});
 return pool.map((e,i)=>({id:e.id,c:e.c,dl:e.dl,h:base[i]/2})).filter(r=>r.h>0)}
let editE=null;
const resetE=()=>{editE=null;['eCourse','eDate','eTime','eVenue','eNotes'].forEach(id=>$(id).value='');$('eSubmit').textContent='+ Add exam';$('eCancel').hidden=true;showErr('eErr','')};
function renderEx(){const L=S.exams.map((e,i)=>({...e,i,dl:daysTo(e.d)})).sort((a,b)=>(a.dl??1e9)-(b.dl??1e9)||(a.t||'').localeCompare(b.t||''));
 $('exList').innerHTML=L.length?L.map(e=>{const cls=e.dl<0?'done':e.dl<=2?'now':e.dl<=7?'soon':'';const top=e.dl<0?'Done':e.dl===0?'Today':e.dl;const bot=e.dl<0||e.dl===0?'':e.dl===1?'day':'days';
 const tp=e.topics||[],dn=tp.filter(t=>t.done).length;
 return `<div class="ex"><div><b>${esc(e.c)}</b><span class="exm">${esc(fmtD(e.d))}${e.t?' · '+esc(e.t):''}${e.v?' · '+esc(e.v):''}</span>${e.n?`<span class="exm">${esc(e.n)}</span>`:''}
<details class="tp" data-tp="${e.i}"${e.open?' open':''}><summary>Topics ${tp.length?`(${dn}/${tp.length} done)`:''}</summary><ul>${tp.map((t,k)=>`<li class="${t.done?'dn':''}"><input type="checkbox" id="tp${e.i}_${k}" data-tpi="${e.i}.${k}"${t.done?' checked':''}><span><label for="tp${e.i}_${k}">${esc(t.x)}</label></span><button type="button" class="x" data-tpd="${e.i}.${k}" aria-label="Remove topic ${esc(t.x)}">×</button></li>`).join('')}</ul>
<div class="tpa"><input data-tpn="${e.i}" placeholder="Add a topic" aria-label="New topic for ${esc(e.c)}" maxlength="60"><button type="button" class="btn" data-tpa="${e.i}">Add</button></div></details>
<div class="exa"><a href="${gcal(e)}" target="_blank" rel="noopener">Add to Google Calendar</a><button type="button" data-ed-e="${e.i}" style="color:var(--blue)">Edit</button><button type="button" data-del-e="${e.i}" aria-label="Remove ${esc(e.c)}">Remove</button></div></div><div class="cd ${cls}"><div class="num">${top}</div><small>${bot}</small></div></div>`}).join(''):'<div class="empty">No exams yet. Add your first paper above.</div>';
 const up=L.filter(e=>e.dl!==null&&e.dl>=0);$('nextEx').textContent=up.length?(up[0].dl===0?up[0].c+' today':up[0].c+' in '+up[0].dl+'d'):'–';
 const hv=S.hours,H=num(hv);let herr='';if(hv!==''&&(H<0.5||H>16))herr='Enter between 0.5 and 16 hours.';showErr('hErr',herr);$('sHours').classList.toggle('bad',!!herr);
 const HH=hv===''||herr?4:Math.round(H*2)/2,pool=up.filter(e=>e.dl<=30),td=ymd(today()),done=(S.done&&S.done[td])||{};
 if(!pool.length){$('plan').innerHTML=`<li style="font-weight:500;color:var(--mute)">${up.length?'Your exams are more than a month away. Read a little every day.':'Add your exams to get a daily plan.'}</li>`;$('planNote').textContent='';return}
 const rows=allocate(HH,pool);
 $('plan').innerHTML=rows.map(r=>`<li class="${done[r.id]?'dn':''}"><label><input type="checkbox" data-pd="${esc(r.id)}"${done[r.id]?' checked':''}><span>${esc(r.c)}${r.dl===0?'<span class="tag">Exam today</span>':r.dl===1?'<span class="tag">Final revision</span>':''}</span></label><span>${r.h} hr${r.h===1?'':'s'}</span></li>`).join('');
 const dc=rows.filter(r=>done[r.id]).length;$('planNote').textContent=`${HH} hour${HH===1?'':'s'} shared across ${rows.length} paper${rows.length>1?'s':''}, with more time for the closest. ${dc}/${rows.length} done today.`;
}
$('exForm').addEventListener('submit',e=>{e.preventDefault();const c=$('eCourse').value.trim(),d=$('eDate').value;
 if(!c){showErr('eErr','Enter the course for this exam.');$('eCourse').focus();return}
 if(!parseD(d)){showErr('eErr','Choose the exam date.');$('eDate').focus();return}
 const rec={c,d,t:$('eTime').value,v:$('eVenue').value.trim(),n:$('eNotes').value.trim()};
 if(editE!==null&&S.exams[editE])S.exams[editE]={...S.exams[editE],...rec};else S.exams.push({id:uid(),...rec,topics:[]});
 resetE();renderEx();save();$('eCourse').focus()});
$('eCancel').addEventListener('click',resetE);
['eCourse','eDate'].forEach(id=>$(id).addEventListener('input',()=>showErr('eErr','')));
$('exList').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.delE!==undefined){const i=+b.dataset.delE;if(!await confirmBox('Remove this exam?',`${S.exams[i].c} and its topics will be removed.`,'Remove'))return;S.exams.splice(i,1);if(editE!==null)resetE();renderEx();save()}
 else if(b.dataset.edE!==undefined){const i=+b.dataset.edE,x=S.exams[i];editE=i;$('eCourse').value=x.c;$('eDate').value=x.d;$('eTime').value=x.t||'';$('eVenue').value=x.v||'';$('eNotes').value=x.n||'';$('eSubmit').textContent='Save changes';$('eCancel').hidden=false;$('exForm').scrollIntoView({block:'center'});$('eCourse').focus()}
 else if(b.dataset.tpa!==undefined){addTopic(+b.dataset.tpa)}
 else if(b.dataset.tpd){const [i,k]=b.dataset.tpd.split('.').map(Number);S.exams[i].topics.splice(k,1);S.exams[i].open=true;renderEx();save()}});
function addTopic(i){const inp=document.querySelector(`input[data-tpn="${i}"]`),x=inp.value.trim();if(!x){inp.focus();return}S.exams[i].topics=S.exams[i].topics||[];S.exams[i].topics.push({x,done:false});S.exams[i].open=true;renderEx();save();document.querySelector(`input[data-tpn="${i}"]`)?.focus()}
$('exList').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.tpn!==undefined){e.preventDefault();addTopic(+e.target.dataset.tpn)}});
$('exList').addEventListener('change',e=>{const t=e.target;if(t.dataset.tpi){const [i,k]=t.dataset.tpi.split('.').map(Number);S.exams[i].topics[k].done=t.checked;S.exams[i].topics[k].dd=t.checked?ymd(today()):'';markStudy();S.exams[i].open=true;renderEx();save()}});
$('exList').addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.tp!==undefined){const x=S.exams[+d.dataset.tp];if(x){x.open=d.open;save()}}},true);
$('plan').addEventListener('change',e=>{const id=e.target.dataset.pd;if(!id)return;const td=ymd(today());S.done=S.done||{};S.done[td]=S.done[td]||{};S.done[td][id]=e.target.checked;markStudy();
 for(const k in S.done)if(k<ymd(new Date(today().getTime()-14*864e5)))delete S.done[k];renderEx();save()});
$('sHours').addEventListener('input',e=>{S.hours=e.target.value;renderEx();save()});
$('exStudy').addEventListener('click',async()=>{if(S.exams.length&&!await confirmBox('Replace with an example?','Your current exams and topics will be replaced.','Replace'))return;
 const a=n=>{const d=today();d.setDate(d.getDate()+n);return ymd(d)};
 S.exams=[{id:uid(),c:'MTH 201',d:a(3),t:'09:00',v:'Main Auditorium',n:'Bring calculator',topics:[{x:'Differentiation',done:true},{x:'Integration',done:false},{x:'Series',done:false}]},{id:uid(),c:'CSC 201',d:a(6),t:'12:00',v:'CBT Centre',n:'',topics:[]},{id:uid(),c:'GST 201',d:a(9),t:'',v:'',n:'',topics:[]},{id:uid(),c:'PHY 201',d:a(13),t:'14:00',v:'LT 2',n:'',topics:[]}];
 S.hours='5';$('sHours').value='5';resetE();renderEx();save()});
$('clrStudy').addEventListener('click',async()=>{if(!await confirmBox('Clear your exams?','All exams, topics and today\'s ticks will be removed.','Clear'))return;S.exams=[];S.hours='';S.done={};$('sHours').value='';resetE();renderEx();save()});

/* self-test from notes */
const STOP=new Set('about above after again against because been before being below between both could does doing during each from further have having here into itself more most other ought same should some such than that their theirs them themselves then there these they this those through under until very were what when where which while whom with would your yours also which known called usually often many much only every among within without upon used using made make makes'.split(' '));
function makeQuiz(text){const sents=text.replace(/\s+/g,' ').split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>{const w=s.split(' ').length;return w>=6&&w<=45});const out=[],used=new Set();
 for(const s of sents){const words=s.split(' ');let best=null,score=-1;
  words.forEach((w,i)=>{const clean=w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9%]+$/g,'');if(clean.length<4||STOP.has(clean.toLowerCase())||used.has(clean.toLowerCase()))return;
   let sc=clean.length;if(/\d/.test(clean))sc+=8;if(i>0&&/^[A-Z]/.test(clean))sc+=6;if(sc>score){score=sc;best=[i,clean,w]}});
  if(!best||score<6)continue;used.add(best[1].toLowerCase());const w=best[2];words[best[0]]=w.replace(best[1],'_____');out.push({q:words.join(' '),a:best[1]});if(out.length>=10)break}
 return out}
$('qMake').addEventListener('click',()=>{const t=$('qNotes').value.trim();if(t.split(/\s+/).length<15){showErr('qErr','Paste at least two or three full sentences from your notes.');$('qNotes').focus();return}
 const Q=makeQuiz(t);if(!Q.length){showErr('qErr','No clear sentences found. Use full sentences ending with a full stop.');return}showErr('qErr','');
 $('quiz').innerHTML=Q.map((q,i)=>`<li>${esc(q.q)}<br><button type="button" data-qa="${i}">Show answer</button> <span class="ans" id="qa${i}" hidden>${esc(q.a)}</span></li>`).join('')});
$('quiz').addEventListener('click',e=>{const b=e.target.closest('[data-qa]');if(!b)return;const a=$('qa'+b.dataset.qa);a.hidden=!a.hidden;b.textContent=a.hidden?'Show answer':'Hide answer'});
$('qClear').addEventListener('click',()=>{$('qNotes').value='';$('quiz').innerHTML='';showErr('qErr','')});

/* share */
$('shareBtn').addEventListener('click',async()=>{const url=location.href.split('#')[0];
 try{await navigator.clipboard.writeText('CampusMate: free CGPA calculator, allowance planner and exam study planner for Nigerian students. '+url);$('shareNote').textContent='Link copied. Paste it in your class group.'}
 catch(e){$('shareNote').textContent='Copy this link: '+url}});

/* study buddy (offline helper, not AI) */
const LI='https://www.linkedin.com/in/john-taiwo-metajuwa-6a55ab373';
const cm=$('cm'),cw=$('cw'),cb=$('cb');
const add=(t,who,link,tag)=>{const d=document.createElement('div');d.className='mg '+who;d.textContent=t;if(who==='b'){const g=document.createElement('span');g.className='mt'+(tag==='AI answer'?' ai':'');g.textContent=tag||'Offline helper';d.prepend(g)}if(link){d.append(document.createElement('br'));const a=document.createElement('a');a.href=link[1];if(/^https:/.test(link[1])){a.target='_blank';a.rel='noopener'}a.textContent=link[0];d.append(a)}cm.append(d);cm.scrollTop=cm.scrollHeight};
const myCg=()=>{const r=calcC();if(!r.U)return ['You have not added any courses yet. Open the CGPA tab, add your courses, units and grades, then ask me again.',['Open CGPA tab','#cgpa']];
 const T=SC().classes;let t=`Your CGPA is ${r.cg.toFixed(2)} over ${r.U} units. That is ${classOf(r.cg)} on the ${SC().name}.`;
 const up=T.slice().reverse().find(c=>c[1]>r.cg+1e-9);t+=up?`\n\nThe next class up is ${up[0]} at ${up[1].toFixed(2)}. Use the target planner to see the GPA you need each semester to get there.`:'\n\nYou are at the top class. Keep it up and protect it by passing every course.';return [t]};
const myBud=()=>{const r=calcB();if(!num(S.bud.allow))return ['Open the Budget tab and enter your allowance and next allowance date. I will then tell you how much you can spend each day.',['Open Budget tab','#budget']];
 return [`Your daily limit is ${$('daily').textContent} and you have ${naira(r.left)} left to spend. ${$('bStat').textContent}.\n\nTo stretch it: cook with friends instead of buying food daily, buy data weekly instead of daily, and log every spend so small ones don't pile up.`]};
const myEx=()=>{renderEx();if(!S.exams.length)return ['Open the Study tab and add your exams with their dates. I will count down and plan what to read each day.',['Open Study tab','#study']];
 return [`Your next paper: ${$('nextEx').textContent}. Today's plan is in the Study tab.\n\nRead hardest topics when you're fresh, practise past questions, and sleep well the night before.`,['Open Study tab','#study']]};
const KB=[
[/my (cgpa|gpa|result|grade)|what('s| is) my/,myCg],
[/how.*(cgpa|gpa).*(calculat|work|comput)|calculate (cgpa|gpa)/,()=>['Multiply each course\'s grade point by its units, add them all, then divide by your total units.\n\nExample: A (5) in a 3-unit course = 15 points. B (4) in a 2-unit course = 8 points. 23 points ÷ 5 units = GPA 4.60. CampusMate does this for you automatically.']],
[/first class|2:1|two.?one|upper|distinction|class of degree|degree class|2:2|third class/,()=>{const s=SC();return [`On the ${s.name}: `+s.classes.map(c=>`${c[0]} from ${c[1].toFixed(2)}`).join(', ')+`.\n\nSet your goal in the target planner on the CGPA tab to see the GPA you need each semester. If your school uses different cut-offs, choose Custom at the top.`]}],
[/carry.?over|failed|retake|resit/,()=>['A failed course usually stays on your record and you retake it later. In CampusMate, add the failed attempt with grade F in that semester, then add the course again with your new grade in the semester you retook it.\n\nTo avoid carry-overs: attend classes, do every test and assignment, and see the lecturer early if you are struggling.']],
[/custom|my school.*(scale|grading)|different (scale|grading)/,()=>['Tap "Custom" at the top, then set the grades, points and class cut-offs your school uses. Your custom scale is saved on your phone.']],
[/unit|credit load/,()=>['Units (credit units) show how much a course weighs. A 4-unit course affects your CGPA more than a 2-unit course, so give your high-unit courses extra attention.']],
[/quiz|test me|question|practice|past question/,()=>['Use "Test yourself from your notes" in the Study tab. Paste a few paragraphs and CampusMate makes fill-in-the-blank questions you can answer and check.',['Open Study tab','#study']]],
[/summar/,()=>['A quick way to summarise notes: read a section, close the book, then write the main idea in one sentence and three key points from memory. Check what you missed. That trains your memory far better than copying.']],
[/strateg|how (do|should|can) i (read|study)|study tips|read better|concentrat|focus/,()=>['Study methods that work:\n• Test yourself instead of only re-reading.\n• Read in 45-minute blocks with short breaks.\n• Spread revision over several days instead of one night.\n• Explain the topic aloud as if teaching a friend.\n• Do past questions under time.']],
[/assignment|coursework|deadline|homework|submission/,()=>{const o=S.tasks.filter(a=>a.st!=='Completed');const ov=o.filter(isOver);return [o.length?`You have ${o.length} assignment${o.length>1?'s':''} to do${ov.length?`, and ${ov.length} ${ov.length>1?'are':'is'} overdue`:''}. Start with the highest priority one with the closest deadline.`:'You have no pending assignments. Add them in the Assignments tab to track deadlines.',['Open Assignments','#tasks']]}],
[/timetable|lecture|class(es)? today|venue/,()=>{const C=todayClasses();return [C.length?'Today\'s classes: '+C.map(t=>`${t.c} ${t.s}–${t.e}${t.v?' at '+t.v:''}`).join('; ')+'.':S.tt.length?'You have no classes today.':'Add your lectures in the Timetable tab and I\'ll show today\'s classes.',['Open Timetable','#tt']]}],
[/allowance|budget|money|spend|broke|save|feeding|food/,myBud],
[/exam|read|study|timetable|test|prepare|revision/,myEx],
[/polytechnic|\bnd\b|hnd|poly/,()=>['Tap "Polytechnic" at the top to switch to the 4-point scale: A 4.0, AB 3.5, B 3.25, BC 3.0, C 2.75, CD 2.5, D 2.25, E 2.0, F 0. Classes: Distinction 3.50+, Upper Credit 3.00+, Lower Credit 2.50+, Pass 2.00+.']],
[/store|shop|business|sell|e-?commerce|online|side hustle|shopify|website/,()=>['Many students earn by selling online. John Taiwo builds professional online stores and helps owners run them. Chat with him on WhatsApp at 0903 058 1984 or message him on LinkedIn.',['Chat with John on WhatsApp','https://wa.me/2349030581984']]],
[/explain|what is|meaning|define|teach me/,()=>['I\'m an offline helper, so I can\'t explain new academic topics yet. For a topic, try your lecture notes, a textbook, or ask a coursemate to explain it, then use "Test yourself from your notes" in the Study tab to check you understand it.']],
[/safe|private|data/,()=>['Your grades, money, exams and plans stay in this browser. Questions you send to the AI study buddy go to the AI provider to get a reply, so never type passwords or bank details. See the privacy policy.',['Read the privacy policy','#privacy']]],
[/stress|tired|sad|worried|scared|fail/,()=>['School can feel heavy sometimes, and that\'s normal. Break work into small steps, rest well, and talk to a friend, a course adviser or your school\'s counselling unit if it gets too much. You don\'t have to handle it alone.']],
[/^(hi|hello|hey|good (morning|afternoon|evening))/,()=>['Hello! I can explain your CGPA, help you plan your allowance, or help you prepare for exams. Tap a question below or type your own.']],
[/thank/,()=>['You\'re welcome. All the best this semester!']]];
const local=q=>{const s=q.toLowerCase();for(const [re,f] of KB)if(re.test(s))return f();return ['I can help with your CGPA, class of degree, carry-overs, allowance, exam planning and study methods. Try "What is my CGPA?" or "Give me study tips".']};
const QS=['What is my CGPA?','What do I need for a First Class?','How do I make my allowance last?','Give me study tips','Quiz me from my notes','Is my attendance okay?','Find scholarships'];
$('qs').innerHTML=QS.map((q,i)=>`<button type="button" data-q="${i}">${q}</button>`).join('');
let AI=false;const aiHist=[];
const PERSONAL=/attendance|this course|my course|reminder|savings goal|flash ?cards? due|my (cgpa|gpa|result|grade)|what('s| is) my|allowance|budget|money|spend|broke|assignment|coursework|deadline|timetable|lecture|class(es)? today|custom|^(hi|hello|hey|thank)/;
const aiMsg=()=>{const d=document.createElement('div');d.className='mg b';const g=document.createElement('span');g.className='mt ai';g.textContent='AI answer';const t=document.createElement('span');t.textContent='Thinking…';d.append(g,t);cm.append(d);cm.scrollTop=cm.scrollHeight;return[d,t,g]};
async function callAI(payload){const r=await fetch('/api/buddy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
 const j=await r.json().catch(()=>({}));if(!r.ok||!j.answer)throw new Error(j.error||'failed');return j.answer}
const failText=e=>e.message==='rate_limited'?'You have reached the AI limit for this hour. ':e.message==='daily_cap'?'AI answers have reached today\'s limit. ':'AI answers are unavailable right now. ';
const ask=async q=>{q=q.trim();if(!q)return;add(q,'u');$('ci').value='';
 if(!AI||!navigator.onLine||PERSONAL.test(q.toLowerCase())){const [t,l]=local(q);setTimeout(()=>add(t,'b',l),200);return}
 const [d,t,g]=aiMsg();
 try{const a=await callAI({q,history:aiHist.slice(-6),ctx:buddyCtx()});t.textContent=a;aiHist.push({role:'user',content:q},{role:'assistant',content:a})}
 catch(e){const [x]=local(q);g.textContent='Offline helper';g.className='mt';t.textContent=failText(e)+'Here is a quick offline answer:\n\n'+x}
 cm.scrollTop=cm.scrollHeight};
const AIQS=[['Explain a topic simply','Explain in simple terms: '],['Solve step by step','Solve this step by step and explain each step: '],['Explain this code','Explain this code line by line: '],['Summarise my notes',null],['Quiz me on a topic','Give me 5 multiple-choice questions with answers on: '],['What is my CGPA?',''],['Give me study tips','']];
fetch('/api/buddy').then(r=>r.ok?r.json():null).then(j=>{if(!j||!j.ai)return;AI=true;
 $('qs').innerHTML=AIQS.map((q,i)=>`<button type="button" data-aq="${i}">${q[0]}</button>`).join('');
 $('cw').querySelector('.ch small').textContent='AI answers on. Explain topics, summarise notes, practise';
 $('ci').placeholder='Ask anything about your studies';$('aiNote').hidden=false}).catch(()=>{});
$('qs').addEventListener('click',e=>{const b=e.target.closest('[data-aq]');if(!b)return;const [l,p]=AIQS[+b.dataset.aq];
 if(p===null){$('cFile').click();return}if(p===''){ask(l);return}$('ci').value=p;$('ci').focus()});
$('qs').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b&&!AI)ask(QS[b.dataset.q])});
$('cf').addEventListener('submit',e=>{e.preventDefault();ask($('ci').value)});
const notesOffline=(txt,name)=>{$('qNotes').value=txt.slice(0,8000);$('qMake').click();add(`I've put "${name}" into "Test yourself from your notes" and made practice questions from it. Summaries need AI answers, which aren't available here.`,'b',['Open Study tab','#study'])};
let notesHandler=notesOffline;
notesHandler=async(txt,name)=>{if(!AI||!navigator.onLine){notesOffline(txt,name);return}
 const [d,t,g]=aiMsg();
 try{const a=await callAI({q:'Summarise these notes for revision in short, simple points. Then write 5 practice questions with brief answers.',notes:txt.slice(0,12000),ctx:buddyCtx()});t.textContent=a;aiHist.push({role:'user',content:'(Attached notes: '+name+') Summarise and make practice questions.'},{role:'assistant',content:a})}
 catch(e){d.remove();add(failText(e),'b');notesOffline(txt,name)}
 cm.scrollTop=cm.scrollHeight};
$('cFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
 if(f.size>300000){add('That file is too large. Attach a text file under 300 KB.','b');return}
 if(!/\.(txt|md)$/i.test(f.name)&&!/^text\//.test(f.type)){add('Please attach notes as a .txt file. For Word or PDF notes, copy the text and paste it into "Test yourself from your notes" in the Study tab.','b');return}
 const rd=new FileReader();rd.onload=()=>{const t=String(rd.result||'').trim();if(t.split(/\s+/).length<15){add('That file has too little text to work with.','b');return}add('Attached: '+f.name,'u');notesHandler(t,f.name)};rd.onerror=()=>add('Could not read that file.','b');rd.readAsText(f)});
cm.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a)openC(false)});
const openC=o=>{cw.hidden=!o;cb.hidden=o;cb.setAttribute('aria-expanded',o);if(o){if(!cm.children.length)add(AI?'Hi! I\'m your AI study buddy. I can explain topics, summarise notes you attach, make practice questions, and check your CGPA, allowance and exams.':'Hi! I\'m your study buddy, a quick offline helper. Ask me about your CGPA, your allowance, your exams or study methods.','b',null,AI?'AI answer':'');$('ci').focus()}else cb.focus()};
cb.addEventListener('click',()=>openC(true));$('cx').addEventListener('click',()=>openC(false));
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('onb').hidden)closeOnb('');else if(!$('dlg').hidden)closeDlg(false);else if(!cw.hidden)openC(false)}});

/* ===== navigation ===== */
const VIEWS=['home','dash','cgpa','budget','study','tasks','tt','about','privacy','att','cal','cards','quiz','opps','career','set','courses','rem','review','guide'];
const ALIAS={contact:'about',faq:'about',creator:'about',store:'about',why:'home',data:'about',academics:'cgpa',finance:'budget',resources:'opps',settings:'set',profile:'set',reminders:'rem',rate:'review',help:'guide',howto:'guide',tutorial:'guide',reviews:'review',feedback:'review',attendance:'att',calendar:'cal',flashcards:'cards',notes:'cards',scholarships:'opps'};
const hasData=()=>!!S&&(S.sems.some(m=>m.c.some(c=>c.u||c.g))||num(S.prior.cg)>0||num(S.bud.allow)>0||S.exams.length>0||S.tasks.length>0||S.tt.length>0||hasX());
let curView='';
function route(){const h=location.hash.slice(1);let target=ALIAS[h]||h;if(!VIEWS.includes(target))target=hasData()?'dash':'home';
 VIEWS.forEach(v=>{$('v-'+v).hidden=v!==target});
 const act=document.querySelector(`nav.tabs a[href="#${h}"]`)?h:target;
 document.querySelectorAll('nav.tabs a').forEach(a=>{if(a.getAttribute('href')==='#'+act){a.setAttribute('aria-current','page');try{a.scrollIntoView({block:'nearest',inline:'nearest'})}catch(e){}}else a.removeAttribute('aria-current')});
 if(target==='dash')renderDash();if(target==='tasks')renderTasks();if(target==='tt')renderTT();if(target==='budget')calcB();if(target==='cgpa')setTimeout(drawTrend,0);if(target==='study')renderEx();
 if(ALIAS[h]&&target==='about'&&$(h))setTimeout(()=>{try{$(h).scrollIntoView({block:'start'})}catch(e){}},0);else if(curView!==target)scrollTo(0,0);
 curView=target;afterRoute(target)}
addEventListener('hashchange',route);
$('navBuddy').addEventListener('click',()=>openC(true));
$('skip').addEventListener('click',()=>{const m=$('main');m.focus();m.scrollIntoView()});

/* ===== assignments ===== */
let aFilter='open',editA=null;
const dueDate=a=>{const d=parseD(a.d);if(!d)return null;if(/^\d{2}:\d{2}$/.test(a.t||'')){const [h,m]=a.t.split(':').map(Number);d.setHours(h,m)}else d.setHours(23,59);return d};
function dueInfo(a){const d=dueDate(a);if(!d)return['No date','grey'];if(a.st==='Completed')return['Completed','green'];
 const now=new Date(),days=daysTo(a.d);
 if(d<now){const late=Math.max(0,-days);return[late===0?'Overdue today':`Overdue by ${late} day${late>1?'s':''}`,'red']}
 if(days===0)return['Due today'+(a.t?' at '+a.t:''),'amber'];if(days===1)return['Due tomorrow','amber'];return[`Due in ${days} days`,days<=3?'amber':'blue']}
const isOver=a=>{const d=dueDate(a);return a.st!=='Completed'&&d&&d<new Date()};
const PRI={High:'red',Medium:'amber',Low:'grey'};
function courseOptions(){const set=new Set();S.sems.forEach(m=>m.c.forEach(c=>c.c&&set.add(c.c.trim())));S.exams.forEach(e=>e.c&&set.add(e.c.trim()));S.tt.forEach(t=>t.c&&set.add(t.c.trim()));extraCourses().forEach(c=>set.add(c));
 $('courseList').innerHTML=[...set].sort().map(c=>`<option value="${esc(c)}">`).join('')}
function sortedTasks(){return S.tasks.map((a,i)=>({...a,i})).sort((a,b)=>(a.st==='Completed')-(b.st==='Completed')||((dueDate(a)||8.64e15)-(dueDate(b)||8.64e15))||({High:0,Medium:1,Low:2}[a.p]-{High:0,Medium:1,Low:2}[b.p]))}
function taskCard(a,full){const [lbl,col]=dueInfo(a);return `<div class="as${isOver(a)?' over':''}${a.st==='Completed'?' donex':''}"><div class="t"><div><b>${esc(a.ti)}</b><div class="r" style="margin-top:4px">${a.c?`<span class="badge grey">${esc(a.c)}</span>`:''}<span class="badge ${PRI[a.p]||'grey'}">${esc(a.p)} priority</span><span class="badge ${col}">${esc(lbl)}</span></div></div></div>
${full&&a.ds?`<p>${esc(a.ds)}</p>`:''}${full?`<p>${esc(fmtD(a.d))}${a.t?' · '+esc(a.t):''}</p><div class="r"><label class="f" style="display:flex;align-items:center;gap:6px">Status <select data-ast="${a.i}" aria-label="Status of ${esc(a.ti)}">${['Pending','Ongoing','Completed'].map(s=>`<option${a.st===s?' selected':''}>${s}</option>`).join('')}</select></label><button type="button" class="ed" data-aed="${a.i}">Edit</button><button type="button" class="ed" style="color:var(--bad)" data-adel="${a.i}">Delete</button></div>`:''}</div>`}
function renderTasks(){courseOptions();const L=sortedTasks();
 const list=L.filter(a=>aFilter==='all'||(aFilter==='open'?a.st!=='Completed':a.st===aFilter));
 const open=L.filter(a=>a.st!=='Completed').length,over=L.filter(isOver).length,done=L.length-open;
 $('aSum').textContent=L.length?`${open} to do · ${over} overdue · ${done} completed`:'';
 $('aList').innerHTML=list.length?list.map(a=>taskCard(a,true)).join(''):`<div class="empty" style="margin-top:10px">${L.length?'Nothing here.':'No assignments yet. Add your first one.'}</div>`;
 document.querySelectorAll('.fl2 button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.af===aFilter))}
const resetA=()=>{editA=null;['aTitle','aCourse','aDue','aTime','aDesc'].forEach(id=>$(id).value='');$('aPri').value='Medium';$('aSubmit').textContent='+ Add assignment';$('aCancel').hidden=true;showErr('aErr','')};
$('aForm').addEventListener('submit',e=>{e.preventDefault();const ti=$('aTitle').value.trim(),d=$('aDue').value;
 if(!ti){showErr('aErr','Enter the assignment title.');$('aTitle').focus();return}
 if(!parseD(d)){showErr('aErr','Choose the due date.');$('aDue').focus();return}
 const rec={ti,c:$('aCourse').value.trim(),p:$('aPri').value,d,t:$('aTime').value,ds:$('aDesc').value.trim()};
 if(editA!==null&&S.tasks[editA])S.tasks[editA]={...S.tasks[editA],...rec};else S.tasks.push({id:uid(),...rec,st:'Pending'});
 resetA();renderTasks();save();$('aTitle').focus()});
$('aCancel').addEventListener('click',resetA);
['aTitle','aDue'].forEach(id=>$(id).addEventListener('input',()=>showErr('aErr','')));
document.querySelector('.fl2').addEventListener('click',e=>{const b=e.target.closest('[data-af]');if(!b)return;aFilter=b.dataset.af;renderTasks()});
$('aList').addEventListener('change',e=>{const s=e.target.dataset.ast;if(s===undefined)return;S.tasks[+s].st=e.target.value;renderTasks();save()});
$('aList').addEventListener('click',async e=>{const ed=e.target.closest('[data-aed]'),dl=e.target.closest('[data-adel]');
 if(ed){const i=+ed.dataset.aed,a=S.tasks[i];editA=i;$('aTitle').value=a.ti;$('aCourse').value=a.c||'';$('aPri').value=a.p;$('aDue').value=a.d;$('aTime').value=a.t||'';$('aDesc').value=a.ds||'';$('aSubmit').textContent='Save changes';$('aCancel').hidden=false;$('aForm').scrollIntoView({block:'center'});$('aTitle').focus()}
 if(dl){const i=+dl.dataset.adel;if(!await confirmBox('Delete this assignment?',S.tasks[i].ti+' will be deleted.'))return;S.tasks.splice(i,1);if(editA!==null)resetA();renderTasks();save()}});
$('exTasks').addEventListener('click',async()=>{if(S.tasks.length&&!await confirmBox('Add example assignments?','Three example assignments will be added to your list.','Add'))return;
 const a=n=>{const d=today();d.setDate(d.getDate()+n);return ymd(d)};
 S.tasks.push({id:uid(),ti:'Lab report on titration',c:'CHM 201',p:'High',d:a(2),t:'10:00',ds:'Submit hard copy to the course rep',st:'Ongoing'},{id:uid(),ti:'Essay on Nigerian economy',c:'ECO 202',p:'Medium',d:a(6),t:'',ds:'1,500 words',st:'Pending'},{id:uid(),ti:'Tutorial questions 1–10',c:'MTH 201',p:'Low',d:a(-1),t:'',ds:'',st:'Pending'});renderTasks();save()});

/* ===== timetable ===== */
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const dIdx=()=>(new Date().getDay()+6)%7;
$('tDay').innerHTML=DAYS.map((d,i)=>`<option value="${i}">${d}</option>`).join('');$('tDay').value=String(Math.min(dIdx(),4));
let editT=null;
const tMin=s=>{const m=/^(\d{2}):(\d{2})$/.exec(s||'');return m?+m[1]*60+ +m[2]:null};
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
function classRow(t,live){return `<div class="cls${live?' live':''}"><span class="tm">${esc(t.s)}<br>${esc(t.e)}</span><div><b>${esc(t.c)}${live?' <span class="badge green">Now</span>':''}</b><small>${esc(t.nm||'')}${t.nm&&t.v?' · ':''}${esc(t.v||'')}</small></div>${t.i!==undefined?`<span><button type="button" class="ed" data-ted="${t.i}">Edit</button><button type="button" class="x" data-tdel="${t.i}" aria-label="Delete ${esc(t.c)} on ${DAYS[t.day]}">×</button></span>`:'<span></span>'}</div>`}
function todayClasses(){const di=dIdx(),nm=nowMin();return S.tt.map((t,i)=>({...t,i})).filter(t=>t.day===di).sort((a,b)=>tMin(a.s)-tMin(b.s)).map(t=>({...t,live:tMin(t.s)<=nm&&nm<tMin(t.e)}))}
function renderTT(){courseOptions();const wk=S.ttView!=='day',di=dIdx();$('ttDay').setAttribute('aria-pressed',!wk);$('ttWeek').setAttribute('aria-pressed',wk);$('ttTitle').textContent=wk?'This week':'Today, '+DAYS[di];
 if(!S.tt.length){$('ttList').innerHTML='<div class="empty">No classes yet. Add your lectures to build your timetable.</div>';return}
 if(!wk){const L=todayClasses();$('ttList').innerHTML=L.length?L.map(t=>classRow(t,t.live)).join(''):'<div class="empty">No classes today.</div>';return}
 $('ttList').innerHTML=DAYS.map((d,k)=>{const L=S.tt.map((t,i)=>({...t,i})).filter(t=>t.day===k).sort((a,b)=>tMin(a.s)-tMin(b.s));if(!L.length)return '';const nm=nowMin();
  return `<div class="tday"><h3 class="${k===di?'now':''}">${d}${k===di?' · Today':''}</h3>${L.map(t=>classRow(t,k===di&&tMin(t.s)<=nm&&nm<tMin(t.e))).join('')}</div>`}).join('')}
const resetT=()=>{editT=null;['tCode','tName','tVenue','tStart','tEnd'].forEach(id=>$(id).value='');$('tSubmit').textContent='+ Add class';$('tCancel').hidden=true;showErr('tErr','');$('tWarn').hidden=true};
$('tForm').addEventListener('submit',async e=>{e.preventDefault();const c=$('tCode').value.trim(),s=$('tStart').value,en=$('tEnd').value,day=+$('tDay').value;
 if(!c){showErr('tErr','Enter the course code.');$('tCode').focus();return}
 if(tMin(s)===null||tMin(en)===null){showErr('tErr','Enter the start and end times.');return}
 if(tMin(en)<=tMin(s)){showErr('tErr','The class must end after it starts.');$('tEnd').focus();return}
 const clash=S.tt.find((t,i)=>i!==editT&&t.day===day&&tMin(s)<tMin(t.e)&&tMin(t.s)<tMin(en));
 if(clash&&!await confirmBox('These classes overlap',`${c} overlaps with ${clash.c} (${clash.s}–${clash.e}) on ${DAYS[day]}.`,'Save anyway'))return;
 const rec={c,nm:$('tName').value.trim(),day,s,e:en,v:$('tVenue').value.trim()};
 if(editT!==null&&S.tt[editT])S.tt[editT]={...S.tt[editT],...rec};else S.tt.push({id:uid(),...rec});
 resetT();renderTT();save();$('tCode').focus()});
$('tCancel').addEventListener('click',resetT);
['tCode','tStart','tEnd'].forEach(id=>$(id).addEventListener('input',()=>showErr('tErr','')));
$('ttList').addEventListener('click',async e=>{const ed=e.target.closest('[data-ted]'),dl=e.target.closest('[data-tdel]');
 if(ed){const i=+ed.dataset.ted,t=S.tt[i];editT=i;$('tCode').value=t.c;$('tName').value=t.nm||'';$('tDay').value=String(t.day);$('tVenue').value=t.v||'';$('tStart').value=t.s;$('tEnd').value=t.e;$('tSubmit').textContent='Save changes';$('tCancel').hidden=false;$('tForm').scrollIntoView({block:'center'});$('tCode').focus()}
 if(dl){const i=+dl.dataset.tdel;if(!await confirmBox('Delete this class?',`${S.tt[i].c} on ${DAYS[S.tt[i].day]} at ${S.tt[i].s}.`))return;S.tt.splice(i,1);if(editT!==null)resetT();renderTT();save()}});
['ttDay','ttWeek'].forEach(id=>$(id).addEventListener('click',()=>{S.ttView=id==='ttDay'?'day':'week';renderTT();save()}));
$('exTt').addEventListener('click',async()=>{if(S.tt.length&&!await confirmBox('Replace with an example?','Your current timetable will be replaced.','Replace'))return;
 const r=(c,nm,day,s,e,v)=>({id:uid(),c,nm,day,s,e,v});
 S.tt=[r('MTH 201','Mathematical Methods',0,'08:00','10:00','LT 1'),r('CSC 201','Data Structures',0,'12:00','14:00','CBT Centre'),r('PHY 201','Electromagnetism',1,'10:00','12:00','Physics Lab'),r('GST 201','Entrepreneurship',2,'14:00','16:00','Main Auditorium'),r('CSC 203','Discrete Structures',3,'09:00','11:00','LT 3'),r('MTH 203','Linear Algebra',4,'08:00','10:00','LT 1')];
 S.ttView='week';resetT();renderTT();save()});
$('clrTt').addEventListener('click',async()=>{if(!await confirmBox('Clear your timetable?','All your classes will be removed.','Clear'))return;S.tt=[];resetT();renderTT();save()});


/* ===== study streak ===== */
function markStudy(){const td=ymd(today());S.sd=S.sd||{};const ids=new Set(S.exams.map(e=>e.id)),dn=(S.done&&S.done[td])||{};const any=Object.keys(dn).some(k=>dn[k]&&ids.has(k))||S.exams.some(e=>(e.topics||[]).some(t=>t.done&&t.dd===td));
 if(any)S.sd[td]=1;else delete S.sd[td];const keys=Object.keys(S.sd).sort();while(keys.length>400)delete S.sd[keys.shift()]}
function streakInfo(){const sd=S.sd||{};let d=today();if(!sd[ymd(d)])d.setDate(d.getDate()-1);let cur=0;while(sd[ymd(d)]){cur++;d.setDate(d.getDate()-1)}
 const ks=Object.keys(sd).sort();let best=0,run=0,prev=null;ks.forEach(k=>{const x=parseD(k);run=prev&&Math.round((x-prev)/864e5)===1?run+1:1;best=Math.max(best,run);prev=x});
 return{cur,best,today:!!sd[ymd(today())]}}
function renderStreak(){const s=streakInfo();$('stkN').textContent=`${s.cur} day${s.cur===1?'':'s'} streak`;
 $('stkB').textContent=s.cur?(s.today?`Studied today. Best: ${s.best} day${s.best===1?'':'s'}.`:`Tick a task today to keep it going. Best: ${s.best}.`):(s.best?`Best so far: ${s.best} day${s.best===1?'':'s'}. Start again today.`:'Tick a study task or topic to start a streak.');
 const L=[];for(let k=6;k>=0;k--){const d=today();d.setDate(d.getDate()-k);L.push(d)}
 $('stkDots').innerHTML=L.map(d=>{const on=(S.sd||{})[ymd(d)];return `<li class="${on?'on':''}" title="${esc(fmtD(ymd(d)))}${on?': studied':''}"><span>${d.toLocaleDateString('en-GB',{weekday:'narrow'})}</span></li>`}).join('')}

/* ===== dashboard ===== */
function planToday(){const up=S.exams.map(e=>({...e,dl:daysTo(e.d)})).filter(e=>e.dl!==null&&e.dl>=0).sort((a,b)=>a.dl-b.dl);const H=num(S.hours),HH=S.hours===''||H<0.5||H>16?4:Math.round(H*2)/2;
 const pool=up.filter(e=>e.dl<=30);return{up,rows:pool.length?allocate(HH,pool):[]}}
function renderDash(){
 const hr=new Date().getHours(),g=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';$('greet').textContent=g+(S.name?', '+S.name:'');
 $('dDate').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const r=calcC(),sc=SC();$('dCg').textContent=r.U?r.cg.toFixed(2):'–';$('dCls').textContent=r.U?classOf(r.cg):'Add your courses';$('dCgM').style.width=(r.U?Math.min(r.cg/sc.max,1)*100:0).toFixed(1)+'%';
 const up1=sc.classes.slice().reverse().find(c=>c[1]>r.cg+1e-9);$('dTgt').textContent=r.U?(up1?`Next: ${up1[0]} at ${up1[1].toFixed(2)}`:'You are in the top class'):'';
 $('dLg').textContent=r.last==null?'–':r.last.toFixed(2);$('dLgN').textContent=r.hist&&r.hist.length?r.hist[r.hist.length-1].n:'No semesters yet';
 const b=calcB();if(!num(S.bud.allow)){$('dDay').textContent='–';$('dLeft').textContent='Set up your allowance'}else{$('dDay').textContent=$('bTodayLeft').textContent;$('dLeft').textContent=`${naira(b.left)} left${b.days>0?` · ${b.days} day${b.days>1?'s':''} to go`:''}`}
 const {up,rows}=planToday();const tps=up.flatMap(e=>e.topics||[]),td2=tps.filter(t=>t.done).length;
 $('dStudy').textContent=tps.length?Math.round(td2/tps.length*100)+'%':'–';$('dStudyN').textContent=tps.length?`${td2} of ${tps.length} topics done`:up.length?'Add topics to your exams':'No upcoming exams';
 const td=ymd(today()),done=(S.done&&S.done[td])||{};
 $('dPlan').innerHTML=rows.length?rows.map(x=>`<li class="${done[x.id]?'dn':''}"><label><input type="checkbox" data-pd="${esc(x.id)}"${done[x.id]?' checked':''}><span>${esc(x.c)}${x.dl===0?'<span class="tag">Exam today</span>':x.dl===1?'<span class="tag">Final revision</span>':''}</span></label><span>${x.h} hr${x.h===1?'':'s'}</span></li>`).join(''):`<li style="font-weight:500;color:var(--mute)">${up.length?'Your exams are more than a month away.':'Add exams in the Study planner to get daily tasks.'}</li>`;
 const T=sortedTasks().filter(a=>a.st!=='Completed').slice(0,4);
 $('dTasks').innerHTML=T.length?T.map(a=>{const [l,c]=dueInfo(a);return `<div class="ri"><span><b>${esc(a.ti)}</b><small>${esc(a.c||'No course')} · ${esc(a.p)} priority</small></span><span class="badge ${c}">${esc(l)}</span></div>`}).join(''):'<div class="empty">No pending assignments.</div>';
 $('dExams').innerHTML=up.length?up.slice(0,3).map(e=>`<div class="ri"><span><b>${esc(e.c)}</b><small>${esc(fmtD(e.d))}${e.t?' · '+esc(e.t):''}${e.v?' · '+esc(e.v):''}</small></span><span class="badge ${e.dl<=2?'red':e.dl<=7?'amber':'blue'}">${e.dl===0?'Today':e.dl===1?'Tomorrow':e.dl+' days'}</span></div>`).join(''):'<div class="empty">No upcoming exams.</div>';
 const C=todayClasses();$('dClasses').innerHTML=C.length?C.map(t=>classRow({...t,i:undefined},t.live)).join(''):`<div class="empty">${S.tt.length?'No classes today.':'Add your lectures in the Timetable.'}</div>`;
 const SP=S.bud.spent.slice().sort((a,b)=>(b.d||'').localeCompare(a.d||'')).slice(0,4);
 $('dSpend').innerHTML=SP.length?SP.map(s=>`<li><span><span class="ct">${esc(s.cat||'Other')}</span>${esc(s.n)}<br><small>${esc(fmtD(s.d))}</small></span><b>${naira(num(s.a))}</b></li>`).join(''):'<li style="justify-content:center;color:var(--mute)">No spending logged yet.</li>';
 /* reminders */
 const R=[];const ov=S.tasks.filter(isOver);if(ov.length)R.push(['bad',`${ov.length} assignment${ov.length>1?'s are':' is'} overdue: ${ov.slice(0,2).map(a=>a.ti).join(', ')}${ov.length>2?'…':''}.`]);
 const soonT=S.tasks.filter(a=>a.st!=='Completed'&&!isOver(a)&&daysTo(a.d)!==null&&daysTo(a.d)<=1);if(soonT.length)R.push(['warn',`Due soon: ${soonT.map(a=>a.ti).slice(0,2).join(', ')}.`]);
 const soonE=up.filter(e=>e.dl<=2);if(soonE.length)R.push(['warn',`Exam${soonE.length>1?'s':''} coming up: ${soonE.map(e=>e.c+(e.dl===0?' today':e.dl===1?' tomorrow':' in 2 days')).join(', ')}.`]);
 document.querySelectorAll('#bWarn .msg').forEach(m=>R.push([m.classList.contains('bad')?'bad':'warn',m.textContent]));
 dashX(R);rvNudge(R);guideCta();
 if(!hasData())R.push(['info','Welcome to CampusMate. Start by adding your courses in CGPA, your allowance in Finance, or your exams in Study. Everything you add shows up here.']);
 $('dRem').innerHTML=R.map(x=>`<div class="msg ${x[0]}">${esc(x[1])}</div>`).join('');renderStreak();
}
$('dPlan').addEventListener('change',e=>{const id=e.target.dataset.pd;if(!id)return;const td=ymd(today());S.done=S.done||{};S.done[td]=S.done[td]||{};S.done[td][id]=e.target.checked;markStudy();save();renderDash();renderEx()});
$('uName').addEventListener('input',e=>{S.name=e.target.value.trim().slice(0,24);save();$('pfName').value=S.name;const hr=new Date().getHours();$('greet').textContent=(hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+(S.name?', '+S.name:'')});
setInterval(()=>{if(curView==='att')renderAtt();if(curView==='dash')renderDash();if(curView==='tt')renderTT()},60000);


/* ===== academic analytics ===== */
function semHistory(){const sc=SC();let P=0,U=0;const pc=num(S.prior.cg),pu=num(S.prior.u);if(pc>0&&pu>0&&pc<=sc.max&&Number.isInteger(pu)){P=pc*pu;U=pu}
 const h=[];S.sems.forEach(m=>{const r=semCalc(m);if(!r.u)return;P+=r.p;U+=r.u;h.push({n:m.n,g:r.p/r.u,c:P/U})});return h}
function targetValue(){const sc=SC();if($('tCls').value==='x'){const v=num(S.tgt.cg);return v>0&&v<=sc.max?['CGPA '+v.toFixed(2),v]:null}const c=sc.classes[S.tgt.cls];return c?[c[0],c[1]]:null}
function drawTrend(){const svg=$('trend'),W=svg.clientWidth;if(!W)return;const H=220,sc=SC(),mx=sc.max||5,h=semHistory(),T=targetValue();
 const pl=34,pr=12,pt=12,pb=28,iw=W-pl-pr,ih=H-pt-pb;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('height',H);
 const y=v=>pt+ih-(v/mx)*ih,x=i=>pl+(h.length<2?iw/2:i*iw/(h.length-1));
 let o='';for(let v=0;v<=mx+1e-9;v+=mx>4.5?1:0.5){o+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="#E2E8F0"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#64748B">${v.toFixed(v%1?1:0)}</text>`}
 if(!h.length){o+=`<text x="${pl+iw/2}" y="${pt+ih/2}" text-anchor="middle" font-size="13" fill="#64748B">Add courses with units and grades to see your trend</text>`;svg.innerHTML=o;$('legT').hidden=true;return}
 if(T){o+=`<line x1="${pl}" x2="${W-pr}" y1="${y(T[1])}" y2="${y(T[1])}" stroke="#0F9D78" stroke-width="2" stroke-dasharray="6 5"/>`}
 $('legT').hidden=!T;
 const path=k=>h.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join('');
 if(h.length>1){o+=`<path d="${path('g')}" fill="none" stroke="#2563EB" stroke-width="2"/><path d="${path('c')}" fill="none" stroke="#142B4A" stroke-width="3"/>`}
 h.forEach((p,i)=>{o+=`<circle cx="${x(i)}" cy="${y(p.g)}" r="4.5" fill="#2563EB"><title>${esc(p.n)}: GPA ${p.g.toFixed(2)}</title></circle><circle cx="${x(i)}" cy="${y(p.c)}" r="4" fill="#142B4A"><title>${esc(p.n)}: CGPA ${p.c.toFixed(2)}</title></circle>`;
  const every=Math.ceil(h.length/Math.max(1,Math.floor(iw/46)));if(i%every===0||i===h.length-1)o+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle" font-size="11" fill="#64748B">S${i+1}</text>`});
 const L=h[h.length-1];o+=`<text x="${Math.min(x(h.length-1),W-pr-2)}" y="${Math.max(y(L.c)-10,pt+10)}" text-anchor="end" font-size="12" font-weight="700" fill="#142B4A">${L.c.toFixed(2)}</text>`;
 svg.innerHTML=o}
const trendRO=new ResizeObserver(()=>drawTrend());trendRO.observe($('trend'));
function renderAnal(){const sc=SC(),mx=sc.max,T=targetValue(),h=semHistory();
 const all=[];S.sems.forEach(m=>m.c.forEach(c=>{if(c.u===''||!unitOk(c.u))return;const q=gp(c.g);if(q===null)return;all.push({c:c.c||'Unnamed course',t:c.t||'',g:c.g,q,u:+c.u,sem:m.n})}));
 const cg=h.length?h[h.length-1].c:(num(S.prior.cg)>0?num(S.prior.cg):0);
 $('anTgt').textContent=T&&cg?`${cg.toFixed(2)} of ${T[1].toFixed(2)} target (${Math.min(100,Math.round(cg/T[1]*100))}%)`:'';
 const cnt={};sc.grades.forEach(g=>cnt[g[0]]=0);all.forEach(c=>cnt[c.g]++);const cm=Math.max(1,...Object.values(cnt));
 $('gDist').innerHTML=all.length?sc.grades.map(g=>`<div class="cb2"><span>${esc(g[0])}</span><div class="gb"><span style="width:${(cnt[g[0]]/cm*100).toFixed(1)}%;background:${g[1]>=mx*0.8?'#0F9D78':g[1]>=mx*0.6?'#2563EB':'#D97706'}"></span></div><b>${cnt[g[0]]}</b></div>`).join(''):'<div class="empty">No graded courses yet.</div>';
 const best=all.slice().sort((a,b)=>b.q-a.q||b.u-a.u).slice(0,5);
 $('bestC').innerHTML=best.length?best.map(c=>`<li><span><b>${esc(c.c)}</b><small>${esc(c.t||c.sem)}</small></span><span class="badge green">${esc(c.g)} · ${c.u}u</span></li>`).join(''):'<li class="empty">No graded courses yet.</li>';
 const low=all.filter(c=>c.q<mx*0.6).sort((a,b)=>a.q-b.q||b.u-a.u).slice(0,5);
 $('lowC').innerHTML=all.length?(low.length?low.map(c=>`<li><span><b>${esc(c.c)}</b><small>${esc(c.t||c.sem)}</small></span><span class="badge ${c.q===0?'red':'amber'}">${esc(c.g)} · ${c.u}u</span></li>`).join(''):'<li class="empty">No weak grades. Well done.</li>'):'<li class="empty">No graded courses yet.</li>';
 drawTrend()}

/* ===== finance analytics ===== */
function renderFin(info){const B=S.bud,al=num(B.allow),bills=B.bills.reduce((t,b)=>t+Math.max(num(b.a),0),0),sv=Math.max(num(B.save),0),pool=al-bills-sv,spent=B.spent.reduce((t,s)=>t+num(s.a),0);
 const st=parseD(B.start),nx=parseD(B.next),t0=today();let exp=null;
 if(st&&nx&&nx>st&&al>0){const tot=Math.round((nx-st)/864e5),el=Math.min(tot,Math.max(0,Math.round((t0-st)/864e5)+1));exp=pool*el/tot}
 const rows=[['Spending money',Math.max(pool,0),'#CBD5E1'],...(exp!==null?[['Expected by today',Math.max(exp,0),'#2563EB']]:[]),['Actually spent',spent,spent>(exp??pool)?'#C0392B':'#142B4A']],mxv=Math.max(1,...rows.map(r=>r[1]));
 $('bva').innerHTML=al>0?rows.map(r=>`<div class="cb2"><span>${r[0]}</span><div class="gb"><span style="width:${(r[1]/mxv*100).toFixed(1)}%;background:${r[2]}"></span></div><b>${naira(r[1])}</b></div>`).join(''):'<div class="empty">Enter your allowance to compare.</div>';
 $('bvaNote').textContent=al<=0?'':exp!==null?(spent<=exp?`You are ${naira(exp-spent)} under where you planned to be. Good pace.`:`You are ${naira(spent-exp)} ahead of your planned spending. Slow down a little.`):'Add the date you received your allowance to compare against your planned pace.';
 const wk=[0,0,0,0],w0=startOfWeek(t0);const days=[];for(let k=13;k>=0;k--){const d=new Date(t0);d.setDate(d.getDate()-k);days.push({d,k:ymd(d),v:0})}
 B.spent.forEach(s=>{const d=parseD(s.d),a=num(s.a);if(!d)return;const diff=Math.floor((w0-startOfWeek(d))/(7*864e5));if(diff>=0&&diff<4)wk[diff]+=a;const x=days.find(z=>z.k===s.d);if(x)x.v+=a});
 const wl=['This week','Last week','2 weeks ago','3 weeks ago'],wm=Math.max(1,...wk);
 $('wk4').innerHTML=wl.map((l,i)=>`<div class="cb2"><span>${l}</span><div class="gb"><span style="width:${(wk[i]/wm*100).toFixed(1)}%;background:${i?'#94A3B8':'#2563EB'}"></span></div><b>${naira(wk[i])}</b></div>`).join('');
 const lim=info&&info.perDay>0?info.perDay:null,dm=Math.max(1,lim||0,...days.map(z=>z.v));
 $('d14').innerHTML=`<div class="d14c">${days.map(z=>`<div class="col${lim&&z.v>lim?' over':''}" title="${esc(fmtD(z.k))}: ${naira(z.v)}"><span style="height:${(z.v/dm*100).toFixed(1)}%"></span></div>`).join('')}${lim?`<div class="lim" style="bottom:${(lim/dm*100).toFixed(1)}%"></div>`:''}</div><div class="d14l">${days.map(z=>`<small>${z.d.getDate()}</small>`).join('')}</div>`;
 const tot14=days.reduce((t,z)=>t+z.v,0),over=lim?days.filter(z=>z.v>lim).length:0;
 $('d14Note').textContent=`${naira(tot14)} spent in the last 14 days, about ${naira(tot14/14)} a day.`+(lim?` The line shows your current daily limit of ${naira(lim)}${over?`; ${over} day${over>1?'s were':' was'} over it.`:'.'}`:'')}

/* ===== backup and restore ===== */
const framed=(()=>{try{return window.self!==window.top}catch(e){return true}})();
$('bkDl').hidden=framed;
const backupText=()=>JSON.stringify({app:'CampusMate',version:2,exported:new Date().toISOString(),data:S});
$('bkCopy').addEventListener('click',async()=>{const t=backupText();$('bkOut').value=t;$('bkOut').hidden=false;
 try{await navigator.clipboard.writeText(t);$('bkNote').textContent='Backup code copied. Paste it somewhere safe, like a note or a message to yourself.'}
 catch(e){$('bkOut').select();$('bkNote').textContent='Copy is blocked here. Select all the text in the box above and copy it.'}});
$('bkDl').addEventListener('click',()=>{try{const b=new Blob([backupText()],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`campusmate-backup-${ymd(today())}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);$('bkNote').textContent='Backup file saved to your downloads.'}catch(e){$('bkNote').textContent='Download failed. Use "Copy backup code" instead.'}});
function parseBackup(t){let o;try{o=JSON.parse(t)}catch(e){return[null,'That is not a valid backup. Check that you copied all of it.']}
 if(!o||o.app!=='CampusMate'||typeof o.data!=='object'||!o.data)return[null,'This is not a CampusMate backup.'];
 if(!Array.isArray(o.data.sems)||typeof o.data.bud!=='object'||!Array.isArray(o.data.exams))return[null,'This backup is incomplete or damaged.'];
 return[migrate(o.data),'']}
async function restore(t){showErr('bkErr','');if(t.length>2e6){showErr('bkErr','This file is too large to be a CampusMate backup.');return}
 const [d,err]=parseBackup(t);if(err){showErr('bkErr',err);return}
 const n=d.sems.reduce((a,m)=>a+m.c.filter(c=>c.c||c.u).length,0);
 if(!await confirmBox('Restore this backup?',`It has ${n} course${n===1?'':'s'}, ${d.bud.spent.length} spending record${d.bud.spent.length===1?'':'s'}, ${d.exams.length} exam${d.exams.length===1?'':'s'}, ${d.tasks.length} assignment${d.tasks.length===1?'':'s'} and ${d.tt.length} class${d.tt.length===1?'':'es'}. Everything currently saved here will be replaced.`,'Restore'))return;
 start(d);save();$('bkIn').value='';$('bkNote').textContent='Backup restored.';if(location.hash==='#dash')route();else location.hash='#dash'}
$('bkRestore').addEventListener('click',()=>{const t=$('bkIn').value.trim();if(!t){showErr('bkErr','Paste your backup code first.');$('bkIn').focus();return}restore(t)});
$('bkFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;if(f.size>2e6){showErr('bkErr','This file is too large to be a CampusMate backup.');return}
 const rd=new FileReader();rd.onload=()=>restore(String(rd.result||''));rd.onerror=()=>showErr('bkErr','Could not read that file.');rd.readAsText(f)});
$('bkWipe').addEventListener('click',async()=>{if(!await confirmBox('Delete all your data?','All your courses, money records, exams, assignments and timetable will be removed from this device. This cannot be undone unless you have a backup.','Delete everything'))return;
 try{localStorage.removeItem(KEY)}catch(e){}start(blank());save();$('bkNote').textContent='All data deleted.';if(location.hash==='#home')route();else location.hash='#home'});


/* ===== onboarding ===== */
function pickIn(box,btn){box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b===btn))}
document.querySelectorAll('#onb .och').forEach(box=>box.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pickIn(box,b)}));
function openOnb(){$('onbName').value=S.name||'';$('onb').hidden=false;setTimeout(()=>$('onbName').focus(),50)}
function closeOnb(go){S.onb=true;save();$('onb').hidden=true;if(go){if(location.hash==='#'+go)route();else location.hash='#'+go}}
$('onbSkip').addEventListener('click',()=>closeOnb(''));$('onbGuide').addEventListener('click',()=>closeOnb('guide'));
$('onbGo').addEventListener('click',()=>{S.name=$('onbName').value.trim().slice(0,24);$('uName').value=S.name;
 const sc=document.querySelector('#onb [data-sc][aria-checked="true"]').dataset.sc,go=document.querySelector('#onb [data-go][aria-checked="true"]').dataset.go;
 if(sc!==S.scale)setScale(sc);closeOnb(go)});


/* ================= CampusMate v2 additions ================= */
const str=(v,n)=>String(v??'').slice(0,n);
const okD=s=>!!parseD(s);
const addDays=(s,n)=>{const d=parseD(s)||today();d.setDate(d.getDate()+n);return ymd(d)};
const shortD=s=>{const d=parseD(s);return d?d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''};
const tidyC=c=>String(c||'').trim().replace(/\s+/g,' ').toUpperCase();
function extraCourses(){const o=[];(S.courses||[]).forEach(c=>o.push(c.code));(S.att&&S.att.rec||[]).forEach(r=>o.push(r.c));(S.notes||[]).forEach(n=>n.c&&o.push(n.c));(S.cards||[]).forEach(c=>c.c&&o.push(c.c));return o.filter(Boolean).map(c=>c.trim())}
function allCourses(){courseOptions();return [...$('courseList').options].map(o=>o.value)}

/* ---------- data migration for new parts ---------- */
const CTYPES=['Registration','School fees','Test or exam','Deadline','No lectures','Event','Personal reminder','Other'];
const APTY=['Scholarship','SIWES','Internship','Job','Loan','Training','Other'];
const APST=['Planning','Applied','Interview','Offer','Not selected'];
const LEVELS=['100 level','200 level','300 level','400 level','500 level','600 level','ND 1','ND 2','HND 1','HND 2','Postgraduate'];
const arr=a=>Array.isArray(a)?a:[];
function fixX(o,st){st=st||{};
 const p=st.prof||{};o.prof={inst:str(p.inst,60),course:str(p.course,60),level:LEVELS.includes(p.level)?p.level:''};
 const a=st.att||{};o.att={target:str(a.target,4),rec:arr(a.rec).filter(r=>r&&r.c&&okD(r.d)).slice(-3000).map(r=>({id:r.id||uid(),c:str(r.c,30),d:r.d,p:!!r.p}))};
 o.cal=arr(st.cal).filter(e=>e&&e.ti&&okD(e.d)).slice(-500).map(e=>({id:e.id||uid(),ti:str(e.ti,60),ty:CTYPES.includes(e.ty)?e.ty:'Other',d:e.d,t:/^\d{2}:\d{2}$/.test(e.t||'')?e.t:'',n:str(e.n,120)}));
 o.courses=arr(st.courses).filter(c=>c&&c.code).slice(0,60).map(c=>({id:c.id||uid(),code:tidyC(c.code).slice(0,20),title:str(c.title,80),units:/^\d{1,2}$/.test(String(c.units??''))?String(c.units):'',lec:str(c.lec,60)}));
 const sk=st.skl&&typeof st.skl==='object'?st.skl:{};o.skl={};for(const k in sk)if(/^[a-z]{2,8}$/.test(k)&&[0,1,2].includes(sk[k]))o.skl[k]=sk[k];
 const ip=st.ip&&typeof st.ip==='object'?st.ip:{};o.ip={};for(const k in ip)if(/^[a-z]{2,8}$/.test(k))o.ip[k]=!!ip[k];
 o.notes=arr(st.notes).filter(n=>n&&(n.ti||n.tx)).slice(-200).map(n=>({id:n.id||uid(),c:str(n.c,30),ti:str(n.ti,60),tx:str(n.tx,10000),u:okD(n.u)?n.u:ymd(today())}));
 o.cards=arr(st.cards).filter(c=>c&&c.q&&c.a).slice(-2000).map(c=>({id:c.id||uid(),c:str(c.c,30),q:str(c.q,200),a:str(c.a,300),b:Math.min(6,Math.max(0,parseInt(c.b)||0)),due:okD(c.due)?c.due:ymd(today()),n:str(c.n,20)}));
 o.qh=arr(st.qh).filter(q=>q&&okD(q.d)).slice(-20).map(q=>({d:q.d,c:str(q.c,30),n:parseInt(q.n)||0,s:parseInt(q.s)||0}));
 o.goals=arr(st.goals).filter(g=>g&&g.n).slice(-30).map(g=>({id:g.id||uid(),n:str(g.n,40),t:str(g.t,12),s:str(g.s,12),by:okD(g.by)?g.by:''}));
 o.apps=arr(st.apps).filter(x=>x&&x.org).slice(-200).map(x=>({id:x.id||uid(),org:str(x.org,60),role:str(x.role,60),ty:APTY.includes(x.ty)?x.ty:'Other',st:APST.includes(x.st)?x.st:'Planning',d:okD(x.d)?x.d:'',link:/^https:\/\/[^\s"'<>]+$/.test(x.link||'')?str(x.link,200):''}));
 const cv=st.cv&&typeof st.cv==='object'?st.cv:{};o.cv={};['name','phone','email','loc','sum','edu','exp','skills','ach','ref'].forEach(k=>o.cv[k]=str(cv[k],1500));
 const iv=st.iv&&typeof st.iv==='object'?st.iv:{};o.iv={};for(const k in iv)if(/^q\d{1,2}$/.test(k))o.iv[k]=str(iv[k],1500);
 const rv=st.rv&&typeof st.rv==='object'?st.rv:{};o.rv={last:okD(rv.last)?rv.last:'',stars:[1,2,3,4,5].includes(rv.stars)?rv.stars:0};o.gseen=!!st.gseen;const hs=st.hs&&typeof st.hs==='object'?st.hs:{};o.hs={};for(const k in hs)if(/^[a-z]{2,8}$/.test(k)&&hs[k])o.hs[k]=1;o.rvq=arr(st.rvq).filter(q=>q&&[1,2,3,4,5].includes(q.stars)).slice(-1);
 return o}
const hasX=()=>!!S&&((S.courses&&S.courses.length)||(S.att&&S.att.rec.length)||S.cal.length||S.notes.length||S.cards.length||S.goals.length||S.apps.length);

/* ---------- navigation groups ---------- */
const GRP={acad:[['cgpa','CGPA'],['courses','My courses'],['tt','Timetable'],['att','Attendance'],['cal','Calendar'],['rem','Reminders'],['tasks','Assignments']],
 study:[['study','Exam planner'],['cards','Notes and flashcards'],['quiz','Practice quiz']],
 res:[['opps','Opportunities'],['career','Career toolkit']],
 set:[['guide','How to use'],['set','Profile and settings'],['review','Rate CampusMate'],['about','About and your data'],['privacy','Privacy']]};
const groupOf=v=>v==='budget'?'fin':v==='home'||v==='dash'?v:(Object.keys(GRP).find(g=>GRP[g].some(x=>x[0]===v))||'');
function afterRoute(target){const g=groupOf(target);
 document.querySelectorAll('nav.tabs a[data-g],.bnav a[data-g]').forEach(a=>{if(a.dataset.g===g)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const sn=$('subnav'),L=GRP[g];if(L){sn.innerHTML=L.map(x=>`<a href="#${x[0]}"${x[0]===target?' aria-current="page"':''}>${esc(x[1])}</a>`).join('');sn.hidden=false;try{sn.querySelector('[aria-current]').scrollIntoView({block:'nearest',inline:'nearest'})}catch(e){}}else{sn.hidden=true;sn.innerHTML=''}
 const R={guide:renderGuide,review:renderReview,home:loadHomeReviews,courses:renderCourses,rem:renderRem,att:renderAtt,cal:renderCal,cards:renderCards,quiz:renderQuizSetup,opps:renderOpps,career:renderCareer,set:renderSet};if(R[target])R[target]();qhSync(target);
 const ttl={home:'CampusMate',dash:'Dashboard'};const lab=(L||[]).find(x=>x[0]===target);document.title=(lab?lab[1]:ttl[target]||({budget:'Finance'})[target]||'CampusMate')+(target==='home'?': student toolkit':' · CampusMate')}
const more=$('more');
const openMore=o=>{more.hidden=!o;if(o)more.querySelector('a,button').focus();else $('bMore').focus()};
$('bMore').addEventListener('click',()=>openMore(true));
more.addEventListener('click',e=>{if(e.target===more||e.target.closest('a'))openMore(false);const b=e.target.closest('[data-buddy]');if(b){more.hidden=true;openC(true)}});
$('bMoreX').addEventListener('click',()=>openMore(false));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!more.hidden)openMore(false)});
document.addEventListener('click',e=>{const a=e.target.closest('[data-focus]');if(!a)return;const id=a.dataset.focus;setTimeout(()=>{const el=$(id);if(el){try{el.scrollIntoView({block:'center'})}catch(x){}el.focus({preventScroll:true})}},80)});
document.addEventListener('click',e=>{if(e.target.closest('[data-openbuddy]'))openC(true)});

/* ---------- attendance ---------- */
const atT=()=>{const v=num(S.att.target);return v>=1&&v<=100?v/100:.75};
function atStats(){const m={};S.att.rec.forEach(r=>{const k=tidyC(r.c);(m[k]=m[k]||{c:k,p:0,n:0,rec:[]});m[k].n++;if(r.p)m[k].p++;m[k].rec.push(r)});return Object.values(m).sort((a,b)=>a.c.localeCompare(b.c))}
function atAdvice(x,T){const pc=x.p/x.n;if(pc>=T-1e-9){const k=Math.floor(x.p/T-x.n+1e-9);return[k>0?`You can miss ${k} more lecture${k>1?'s':''} and stay at ${Math.round(T*100)}%.`:'Attend the next lecture to stay safe.','good']}
 if(T>=1)return['You need every lecture from now on.','bad'];const m=Math.ceil((T*x.n-x.p)/(1-T)-1e-9);return[`Attend the next ${m} lecture${m>1?'s':''} in a row to get back to ${Math.round(T*100)}%.`,'bad']}
function recAtt(c,d,p){c=tidyC(c);const ex=S.att.rec.find(r=>tidyC(r.c)===c&&r.d===d);if(ex)ex.p=p;else S.att.rec.push({id:uid(),c,d,p});save()}
function renderAtt(){$('atTarget').value=S.att.target;if(!$('atDate').value)$('atDate').value=ymd(today());courseOptions();
 const td=ymd(today()),C=todayClasses();
 $('atToday').innerHTML=C.length?C.map(t=>{const r=S.att.rec.find(x=>tidyC(x.c)===tidyC(t.c)&&x.d===td);return `<div class="atrow"><span><b>${esc(t.c)}</b><small class="note" style="display:block;margin:0">${esc(t.s)}–${esc(t.e)}${t.v?' · '+esc(t.v):''}</small></span><span class="b2" role="group" aria-label="${esc(t.c)} today"><button type="button" class="y" data-atc="${esc(t.c)}" data-atp="1" aria-pressed="${!!(r&&r.p)}">Attended</button><button type="button" class="n" data-atc="${esc(t.c)}" data-atp="0" aria-pressed="${!!(r&&!r.p)}">Missed</button></span></div>`}).join(''):`<div class="empty">${S.tt.length?'No lectures on your timetable today.':'Add your lectures to the Timetable and they will show here each day.'}</div>`;
 const T=atT(),L=atStats();let P=0,N=0;L.forEach(x=>{P+=x.p;N+=x.n});
 $('atAll').textContent=N?Math.round(P/N*100)+'% overall':'No records';$('atAll').className='badge '+(N?(P/N>=T?'green':'red'):'grey');
 const low=L.filter(x=>x.p/x.n<T-1e-9);
 $('atSum').textContent=N?(low.length?`${low.length} course${low.length>1?'s are':' is'} below ${Math.round(T*100)}%.`:`All courses are at or above ${Math.round(T*100)}%.`):'';
 $('atList').innerHTML=L.length?L.map(x=>{const pc=x.p/x.n,[adv,col]=atAdvice(x,T),cl=pc>=T?(pc-T<.05?'c-warn':'c-good'):'c-bad';
  const recs=x.rec.slice().sort((a,b)=>b.d.localeCompare(a.d));
  return `<div class="atc"><div class="t"><b>${esc(x.c)}</b><span class="pc ${cl}">${Math.round(pc*100)}%</span></div><div class="meter" role="img" aria-label="${Math.round(pc*100)} percent"><span style="width:${(pc*100).toFixed(1)}%;background:${pc>=T?'var(--good)':'var(--bad)'}"></span></div><small>${x.p} of ${x.n} lectures attended. <span class="${col==='good'?'c-good':'c-bad'}">${esc(adv)}</span></small>
  <details><summary>History</summary>${recs.map(r=>`<div class="atr"><span>${esc(fmtD(r.d))} · ${r.p?'Attended':'<span class="c-bad">Missed</span>'}</span><button type="button" class="x" data-atdel="${esc(r.id)}" aria-label="Delete ${esc(x.c)} record for ${esc(fmtD(r.d))}">×</button></div>`).join('')}</details></div>`}).join(''):'<div class="empty">No attendance yet. Mark today\'s lectures or record one on the left.</div>'}
$('atToday').addEventListener('click',e=>{const b=e.target.closest('[data-atc]');if(!b)return;recAtt(b.dataset.atc,ymd(today()),b.dataset.atp==='1');renderAtt()});
const atAdd=p=>{const c=$('atCourse').value.trim(),d=$('atDate').value;
 if(!c){showErr('atErr','Enter the course code.');$('atCourse').focus();return}if(!okD(d)){showErr('atErr','Choose the date of the lecture.');$('atDate').focus();return}
 if(daysTo(d)>0){showErr('atErr','That date is in the future.');$('atDate').focus();return}showErr('atErr','');recAtt(c,d,p);renderAtt();$('atCourse').value='';$('atCourse').focus()};
$('atYes').addEventListener('click',()=>atAdd(true));$('atNo').addEventListener('click',()=>atAdd(false));
$('atList').addEventListener('click',async e=>{const b=e.target.closest('[data-atdel]');if(!b)return;if(!await confirmBox('Delete this record?','This lecture will be removed from your attendance.'))return;S.att.rec=S.att.rec.filter(r=>r.id!==b.dataset.atdel);save();renderAtt()});
$('atTarget').addEventListener('input',e=>{const v=e.target.value;if(v!==''&&(num(v)<1||num(v)>100)){showErr('atTErr','Enter a percentage from 1 to 100.');return}showErr('atTErr','');S.att.target=v;save();renderAtt()});
$('atEx').addEventListener('click',async()=>{if(S.att.rec.length&&!await confirmBox('Replace with an example?','Your attendance records will be replaced.','Replace'))return;
 const R=[];const mk=(c,pat)=>pat.split('').forEach((x,i)=>R.push({id:uid(),c,d:addDays(ymd(today()),-(pat.length-i)*3),p:x==='1'}));
 mk('MTH 201','1111111011');mk('CSC 201','1101101100');mk('GST 201','11111');S.att.rec=R;if(!S.att.target)S.att.target='75';save();renderAtt()});

/* ---------- academic calendar ---------- */
let calM=null,calSel='',editCal=null;
function calItems(){const I=[];S.cal.forEach(e=>I.push({d:e.d,k:'ev',ti:e.ti,s:e.ty+(e.n?' · '+e.n:''),id:e.id}));
 S.exams.forEach(e=>e.d&&I.push({d:e.d,k:'ex',ti:e.c+' exam',s:[e.t,e.v].filter(Boolean).join(' · ')}));
 S.tasks.forEach(a=>a.d&&a.st!=='Completed'&&I.push({d:a.d,k:'as',ti:a.ti,s:(a.c?a.c+' · ':'')+'Assignment due'+(a.t?' '+a.t:'')}));return I}
const KC={ev:'var(--blue)',ex:'var(--bad)',as:'#D97706'};
function calRow(x,del){return `<div class="ri"><span style="display:flex;gap:10px;align-items:flex-start"><i style="flex:none;width:8px;height:8px;border-radius:50%;margin-top:8px;background:${KC[x.k]}"></i><span><b>${esc(x.ti)}</b><small>${esc(fmtD(x.d))}${x.s?' · '+esc(x.s):''}</small></span></span>${del&&x.id?`<span style="flex:none"><button type="button" class="ed" data-cled="${esc(x.id)}">Edit</button><button type="button" class="x" data-cldel="${esc(x.id)}" aria-label="Delete ${esc(x.ti)}">×</button></span>`:(x.dl!==undefined?`<span class="badge ${x.dl<=2?'red':x.dl<=7?'amber':'blue'}">${x.dl===0?'Today':x.dl===1?'Tomorrow':x.dl+' days'}</span>`:'')}</div>`}
function renderCal(){if(!calM){const t=today();calM=new Date(t.getFullYear(),t.getMonth(),1)}
 $('calMonth').textContent=calM.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
 const I=calItems(),by={};I.forEach(x=>(by[x.d]=by[x.d]||[]).push(x));
 const st=new Date(calM);st.setDate(1-((calM.getDay()+6)%7));const td=ymd(today());let h='';
 for(let i=0;i<42;i++){const d=new Date(st);d.setDate(st.getDate()+i);const k=ymd(d),L=by[k]||[];if(i===35&&d.getMonth()!==calM.getMonth())break;
  const ks=[...new Set(L.map(x=>x.k))];
  h+=`<button type="button" role="gridcell" data-day="${k}" class="${d.getMonth()!==calM.getMonth()?'out ':''}${k===td?'td':''}" aria-pressed="${k===calSel}" aria-label="${esc(d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}))}${L.length?', '+L.length+' item'+(L.length>1?'s':''):''}">${d.getDate()}<span class="dots">${ks.map(k2=>`<i class="k-${k2}"></i>`).join('')}</span></button>`}
 $('calDays').innerHTML=h;
 const D=calSel?(by[calSel]||[]):[];$('calDay').innerHTML=calSel?`<p class="note" style="margin:6px 0 0;font-weight:600">${esc(fmtD(calSel))}</p>`+(D.length?D.map(x=>calRow(x,true)).join(''):'<div class="empty" style="margin-top:8px">Nothing on this day.</div>'):'';
 const up=I.map(x=>({...x,dl:daysTo(x.d)})).filter(x=>x.dl>=0&&x.dl<=60).sort((a,b)=>a.dl-b.dl);
 $('calUp').innerHTML=up.length?up.map(x=>calRow(x,false)).join(''):'<div class="empty">Nothing in the next 60 days. Add school dates on the left.</div>';
 const ev=S.cal.slice().sort((a,b)=>a.d.localeCompare(b.d)).filter(e=>daysTo(e.d)>=0);
 if(ev.length)$('calUp').innerHTML+=`<details class="fcall"><summary>Manage your dates (${S.cal.length})</summary>${S.cal.slice().sort((a,b)=>b.d.localeCompare(a.d)).map(e=>calRow({d:e.d,k:'ev',ti:e.ti,s:e.ty,id:e.id},true)).join('')}</details>`;
 else if(S.cal.length)$('calUp').innerHTML+=`<details class="fcall"><summary>Past dates (${S.cal.length})</summary>${S.cal.slice().sort((a,b)=>b.d.localeCompare(a.d)).map(e=>calRow({d:e.d,k:'ev',ti:e.ti,s:e.ty,id:e.id},true)).join('')}</details>`}
$('calPrev').addEventListener('click',()=>{calM.setMonth(calM.getMonth()-1);renderCal()});
$('calNext').addEventListener('click',()=>{calM.setMonth(calM.getMonth()+1);renderCal()});
$('calDays').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;calSel=calSel===b.dataset.day?'':b.dataset.day;if(calSel&&!$('cD').value)$('cD').value=calSel;renderCal();const nb=document.querySelector(`[data-day="${b.dataset.day}"]`);nb&&nb.focus()});
const resetCal=()=>{editCal=null;$('calForm').reset();$('cTy').value='Other';$('cSubmit').textContent='+ Add date';$('cCancel').hidden=true;showErr('cErr','')};
$('calForm').addEventListener('submit',e=>{e.preventDefault();const ti=$('cTi').value.trim(),d=$('cD').value;
 if(!ti){showErr('cErr','Write what the date is for.');$('cTi').focus();return}if(!okD(d)){showErr('cErr','Choose a date.');$('cD').focus();return}
 const o={ti:ti.slice(0,60),ty:CTYPES.includes($('cTy').value)?$('cTy').value:'Other',d,n:$('cN').value.trim().slice(0,120)};
 if(editCal){Object.assign(S.cal.find(x=>x.id===editCal)||{},o)}else S.cal.push({id:uid(),...o});
 save();const pd=parseD(d);calM=new Date(pd.getFullYear(),pd.getMonth(),1);calSel=d;resetCal();renderCal()});
$('cCancel').addEventListener('click',resetCal);
document.getElementById('v-cal').addEventListener('click',async e=>{const ed=e.target.closest('[data-cled]'),dl=e.target.closest('[data-cldel]');
 if(ed){const x=S.cal.find(c=>c.id===ed.dataset.cled);if(!x)return;editCal=x.id;$('cTi').value=x.ti;$('cTy').value=x.ty;$('cD').value=x.d;$('cN').value=x.n;$('cSubmit').textContent='Save changes';$('cCancel').hidden=false;$('cTi').focus();return}
 if(dl){const x=S.cal.find(c=>c.id===dl.dataset.cldel);if(!x||!await confirmBox('Delete this date?',`"${x.ti}" will be removed from your calendar.`))return;S.cal=S.cal.filter(c=>c.id!==x.id);if(editCal===x.id)resetCal();save();renderCal()}});

/* ---------- notes and flashcards ---------- */
const BOX=[0,1,2,4,8,16,32];
let editN=null,fcCur=null,fcShow=false,nOpen=new Set();
const dueCards=c=>{const td=ymd(today());return S.cards.filter(x=>(!c||tidyC(x.c)===c)&&x.due<=td)};
function courseSel(id,list,all){const el=$(id),v=el.value;el.innerHTML=`<option value="">${all}</option>`+list.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');el.value=list.includes(v)?v:''}
const cardCourses=()=>[...new Set(S.cards.map(c=>tidyC(c.c)).filter(Boolean))].sort();
function cardsFrom(text){const out=[],seen=new Set(),seenA=new Set();
 text.split(/\n+/).forEach(l=>{const m=/^\s*[-•*\d.)]*\s*([^:–—\-]{2,80}?)\s*(?::|\s[-–—]\s)\s*(.{2,300})$/.exec(l);if(m){const q=m[1].trim(),a=m[2].trim().replace(/\.$/,'');if(q.split(' ').length<=8&&!seen.has(q.toLowerCase())){seen.add(q.toLowerCase());out.push({q:q.endsWith('?')?q:`What is ${q.replace(/^(the|a|an)\s+/i,'')}?`,a})}}});
 const rest=text.split(/\n+/).filter(l=>!/(?::|\s[-–—]\s)/.test(l)).join(' ');if(rest.split(/\s+/).length>=6)makeQuiz(rest).forEach(x=>{if(!seenA.has(x.a.toLowerCase())){seenA.add(x.a.toLowerCase());out.push({q:'Fill the gap: '+x.q,a:x.a})}});
 return out.slice(0,40)}
function renderNotes(){const cs=[...new Set(S.notes.map(n=>tidyC(n.c)).filter(Boolean))].sort();courseSel('nFilter',cs,'All courses');const f=$('nFilter').value;
 const L=S.notes.filter(n=>!f||tidyC(n.c)===f).slice().sort((a,b)=>b.u.localeCompare(a.u));
 $('nList').innerHTML=L.length?L.map(n=>{const k=S.cards.filter(c=>c.n===n.id).length,op=nOpen.has(n.id);return `<div class="nt"><div class="t"><span><b>${esc(n.ti||'Untitled')}</b><small>${esc(n.c||'No course')} · ${esc(shortD(n.u))}${k?` · ${k} flashcard${k>1?'s':''}`:''}</small></span><button type="button" class="x" data-ndel="${esc(n.id)}" aria-label="Delete note ${esc(n.ti)}">×</button></div>
 ${op?`<pre>${esc(n.tx)}</pre>`:''}<div class="ac"><button type="button" class="ed" data-nopen="${esc(n.id)}" aria-expanded="${op}">${op?'Hide':'Read'}</button><button type="button" class="ed" data-nfc="${esc(n.id)}">Make flashcards</button><button type="button" class="ed" data-ned="${esc(n.id)}">Edit</button></div></div>`}).join(''):`<div class="empty">${S.notes.length?'No notes for this course.':'No notes yet. Save your first note above.'}</div>`}
function renderFC(){const cs=cardCourses();courseSel('fcCourse',cs,'All courses');const c=$('fcCourse').value,D=dueCards(c);
 $('fcDue').textContent=`${dueCards('').length} due`;$('fcDue').className='badge '+(dueCards('').length?'amber':'green');$('fcCount').textContent=S.cards.length;
 if(fcCur&&!S.cards.some(x=>x.id===fcCur))fcCur=null;if(fcCur&&!D.some(x=>x.id===fcCur)&&!fcShow)fcCur=null;
 if(!fcCur&&D.length){fcCur=D.sort((a,b)=>a.due.localeCompare(b.due)||a.b-b.b)[0].id;fcShow=false}
 const x=S.cards.find(k=>k.id===fcCur);
 if(!S.cards.length)$('fcBox').innerHTML='<div class="empty">No flashcards yet. Add one below, or tap "Make flashcards" on a note.</div>';
 else if(!x){const nx=S.cards.filter(k=>!c||tidyC(k.c)===c).sort((a,b)=>a.due.localeCompare(b.due))[0];$('fcBox').innerHTML=`<div class="msg good" style="margin:0">All caught up${c?' for '+esc(c):''}. ${nx?'Next review: '+esc(fmtD(nx.due))+'.':''}</div>`}
 else $('fcBox').innerHTML=`<div class="flash"><div class="fm">${esc(x.c||'No course')} · ${D.length} left today</div><div class="fq">${esc(x.q)}</div>${fcShow?`<div class="fa">${esc(x.a)}</div>`:''}</div>
 ${fcShow?`<div class="fcb"><button type="button" class="btn bad2" data-fr="0">I didn't know it</button><button type="button" class="btn good2" data-fr="1">I knew it</button></div>`:`<div class="fcb" style="grid-template-columns:1fr"><button type="button" class="btn solid" id="fcShowBtn">Show answer</button></div>`}`;
 $('fcList').innerHTML=S.cards.length?S.cards.slice().reverse().map(k=>`<div class="ri"><span><b>${esc(k.q)}</b><small>${esc(k.a)} · ${esc(k.c||'No course')} · next ${esc(shortD(k.due))}</small></span><button type="button" class="x" data-fcdel="${esc(k.id)}" aria-label="Delete flashcard">×</button></div>`).join(''):''}
function renderCards(){courseOptions();renderNotes();renderFC()}
const resetN=()=>{editN=null;$('nForm').reset();$('nSubmit').textContent='Save note';$('nCancel').hidden=true;showErr('nErr','')};
$('nForm').addEventListener('submit',e=>{e.preventDefault();const tx=$('nText').value.trim(),ti=$('nTitle').value.trim(),c=$('nCourse').value.trim();
 if(!tx){showErr('nErr','Write or paste your notes first.');$('nText').focus();return}
 const o={c:tidyC(c).slice(0,30),ti:(ti||tx.split(/\n/)[0].slice(0,40)).slice(0,60),tx:tx.slice(0,10000),u:ymd(today())};
 if(editN){Object.assign(S.notes.find(n=>n.id===editN)||{},o)}else{if(S.notes.length>=200){showErr('nErr','You have 200 notes, the most CampusMate can keep. Delete some old ones first.');return}S.notes.push({id:uid(),...o})}
 save();resetN();renderCards()});
$('nCancel').addEventListener('click',resetN);
$('nFilter').addEventListener('change',renderNotes);
$('nEx').addEventListener('click',()=>{$('nCourse').value='BIO 101';$('nTitle').value='Photosynthesis';$('nText').value='Photosynthesis: the process by which green plants make food using sunlight, water and carbon dioxide.\nChlorophyll: the green pigment that absorbs light energy.\nStomata: tiny pores on leaves that let carbon dioxide in.\nGlucose: the sugar plants make during photosynthesis.\nOxygen is released as a by-product of photosynthesis and leaves the plant through the stomata.';$('nText').focus()});
$('nList').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.nopen){nOpen.has(d.nopen)?nOpen.delete(d.nopen):nOpen.add(d.nopen);renderNotes();document.querySelector(`[data-nopen="${d.nopen}"]`)?.focus();return}
 if(d.ned){const n=S.notes.find(x=>x.id===d.ned);if(!n)return;editN=n.id;$('nCourse').value=n.c;$('nTitle').value=n.ti;$('nText').value=n.tx;$('nSubmit').textContent='Save changes';$('nCancel').hidden=false;$('nText').focus();return}
 if(d.ndel){const n=S.notes.find(x=>x.id===d.ndel);if(!n||!await confirmBox('Delete this note?',`"${n.ti}" will be deleted. Flashcards made from it stay.`))return;S.notes=S.notes.filter(x=>x.id!==n.id);if(editN===n.id)resetN();save();renderCards();return}
 if(d.nfc){const n=S.notes.find(x=>x.id===d.nfc);if(!n)return;const have=new Set(S.cards.filter(c=>c.n===n.id).map(c=>c.q.toLowerCase()));
  const C=cardsFrom(n.tx).filter(c=>!have.has(c.q.toLowerCase()));
  if(!C.length){await confirmBox(have.size?'No new flashcards':'Couldn\'t make flashcards',have.size?'Every flashcard from this note already exists.':'Write one fact per line as "Term: meaning", or use full sentences ending with a full stop.','OK');return}
  if(S.cards.length+C.length>2000){await confirmBox('Too many flashcards','You can keep up to 2,000 flashcards. Delete some first.','OK');return}
  C.forEach(c=>S.cards.push({id:uid(),c:n.c,q:c.q.slice(0,200),a:c.a.slice(0,300),b:0,due:ymd(today()),n:n.id}));save();renderCards();
  const m=document.createElement('div');m.className='msg good';m.textContent=`Made ${C.length} flashcard${C.length>1?'s':''} from "${n.ti}". Review them on the right${innerWidth<900?' (above)':''}, or take a practice quiz.`;b.closest('.nt').append(m)}});
$('fcCourse').addEventListener('change',()=>{fcCur=null;renderFC()});
$('fcBox').addEventListener('click',e=>{if(e.target.id==='fcShowBtn'){fcShow=true;renderFC();$('fcBox').querySelector('[data-fr="1"]')?.focus();return}
 const r=e.target.closest('[data-fr]');if(!r)return;const x=S.cards.find(k=>k.id===fcCur);if(!x)return;
 x.b=r.dataset.fr==='1'?Math.min(6,x.b+1):0;x.due=addDays(ymd(today()),r.dataset.fr==='1'?BOX[x.b]:0);if(r.dataset.fr==='0')x.due=addDays(ymd(today()),1);
 markStudy2();save();fcCur=null;fcShow=false;renderFC();($('fcShowBtn')||$('fcCourse')).focus()});
const markStudy2=()=>{S.sd=S.sd||{};S.sd[ymd(today())]=1};
$('fcForm').addEventListener('submit',e=>{e.preventDefault();const q=$('fcQ').value.trim(),a=$('fcA').value.trim();
 if(!q){showErr('fcErr','Write the front of the card.');$('fcQ').focus();return}if(!a){showErr('fcErr','Write the answer.');$('fcA').focus();return}
 if(S.cards.length>=2000){showErr('fcErr','You can keep up to 2,000 flashcards.');return}showErr('fcErr','');
 S.cards.push({id:uid(),c:tidyC($('fcC').value).slice(0,30),q,a,b:0,due:ymd(today()),n:''});save();$('fcQ').value='';$('fcA').value='';$('fcQ').focus();renderCards()});
$('fcList').addEventListener('click',async e=>{const b=e.target.closest('[data-fcdel]');if(!b)return;if(!await confirmBox('Delete this flashcard?','It will be removed from your reviews and quizzes.'))return;S.cards=S.cards.filter(k=>k.id!==b.dataset.fcdel);save();renderFC()});

/* ---------- practice quiz ---------- */
let QZ=null;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function renderQuizSetup(){courseSel('qzCourse',cardCourses(),'All courses');renderQzHist();if(!QZ)$('qzBox').innerHTML=S.cards.length<4?'<div class="empty">You need at least 4 flashcards with different answers to make a quiz.</div>':''}
function renderQzHist(){$('qzHist').innerHTML=S.qh.length?S.qh.slice().reverse().slice(0,8).map(q=>{const p=Math.round(q.s/q.n*100);return `<div class="ri"><span><b>${esc(q.c||'All courses')}</b><small>${esc(fmtD(q.d))} · ${q.n} questions</small></span><span class="badge ${p>=70?'green':p>=50?'amber':'red'}">${q.s}/${q.n} · ${p}%</span></div>`}).join(''):'<div class="empty">No quizzes taken yet.</div>'}
$('qzGo').addEventListener('click',()=>{const c=$('qzCourse').value,pool=S.cards.filter(k=>!c||tidyC(k.c)===c);
 const answers=[...new Set(S.cards.map(k=>k.a.trim()))];if(pool.length<1||answers.length<4){showErr('qzErr',S.cards.length?'You need at least 4 flashcards with different answers. Add a few more.':'Add some flashcards first.');return}showErr('qzErr','');
 const n=Math.min(+$('qzN').value||10,pool.length),pick=shuffle(pool.slice()).slice(0,n);
 QZ={c,i:0,s:0,wrong:[],Q:pick.map(k=>{const same=shuffle([...new Set(S.cards.filter(o=>tidyC(o.c)===tidyC(k.c)&&o.a.trim()!==k.a.trim()).map(o=>o.a.trim()))]),oth=shuffle(answers.filter(a=>a!==k.a.trim()&&!same.includes(a)));const d=same.concat(oth).slice(0,3);return{q:k.q,a:k.a.trim(),o:shuffle([k.a.trim(),...d])}}),done:false};drawQ()});
function drawQ(){const q=QZ.Q[QZ.i],L='ABCD';
 $('qzBox').innerHTML=`<div class="qprog" role="progressbar" aria-valuemin="0" aria-valuemax="${QZ.Q.length}" aria-valuenow="${QZ.i}" aria-label="Quiz progress"><span style="width:${QZ.i/QZ.Q.length*100}%"></span></div><p class="note" style="margin:0">Question ${QZ.i+1} of ${QZ.Q.length} · Score ${QZ.s}</p><p class="qq" id="qzQ" tabindex="-1">${esc(q.q)}</p><div class="qopt" role="group" aria-labelledby="qzQ">${q.o.map((o,j)=>`<button type="button" data-qo="${j}"><b>${L[j]}</b><span>${esc(o)}</span></button>`).join('')}</div><div id="qzFb" aria-live="polite"></div>`;
 $('qzQ').focus({preventScroll:true})}
$('qzBox').addEventListener('click',e=>{if(!QZ)return;const o=e.target.closest('[data-qo]');
 if(o&&!o.disabled){const q=QZ.Q[QZ.i],pick=q.o[+o.dataset.qo],ok=pick===q.a;if(ok)QZ.s++;else QZ.wrong.push(q);
  document.querySelectorAll('#qzBox [data-qo]').forEach(b=>{b.disabled=true;const v=q.o[+b.dataset.qo];if(v===q.a)b.classList.add('ok');else if(b===o)b.classList.add('no')});
  $('qzFb').innerHTML=`<div class="msg ${ok?'good':'bad'}" style="margin-top:12px">${ok?'Correct!':'Not quite. The answer is: '+esc(q.a)}</div><div class="btns" style="justify-content:flex-start"><button type="button" class="btn solid" id="qzNext">${QZ.i+1<QZ.Q.length?'Next question':'See my score'}</button></div>`;$('qzNext').focus();return}
 if(e.target.id==='qzNext'){QZ.i++;if(QZ.i<QZ.Q.length){drawQ();return}
  const p=Math.round(QZ.s/QZ.Q.length*100);S.qh.push({d:ymd(today()),c:QZ.c,n:QZ.Q.length,s:QZ.s});S.qh=S.qh.slice(-20);markStudy2();save();
  $('qzBox').innerHTML=`<div class="score"><div class="big">${QZ.s}/${QZ.Q.length}</div><p style="margin:6px 0 0;font-weight:600;color:var(--deep)">${p}% · ${p>=70?'Well done!':p>=50?'Good effort. Review the ones you missed.':'Keep practising. Review your flashcards and try again.'}</p></div>${QZ.wrong.length?`<h3 class="h3">Review these</h3>${QZ.wrong.map(w=>`<div class="ri"><span><b>${esc(w.q)}</b><small>Answer: ${esc(w.a)}</small></span></div>`).join('')}`:''}<div class="btns" style="justify-content:flex-start"><button type="button" class="btn solid" id="qzAgain">Take another quiz</button></div>`;
  QZ=null;renderQzHist();$('qzAgain').focus();return}
 if(e.target.id==='qzAgain'){$('qzGo').click()}});

/* ---------- finance: this week and savings goals ---------- */
const weekSum=off=>{const end=today();end.setDate(end.getDate()-off*7);const st=new Date(end);st.setDate(end.getDate()-6);const a=ymd(st),b=ymd(end);
 const L=S.bud.spent.filter(s=>s.d>=a&&s.d<=b),by={};let t=0;L.forEach(s=>{const v=Math.max(num(s.a),0);t+=v;by[s.cat||'Other']=(by[s.cat||'Other']||0)+v});return{t,by,n:L.length,a,b}};
function renderFinX(info){const w=weekSum(0),p=weekSum(1),top=Object.entries(w.by).sort((a,b)=>b[1]-a[1]);
 const ch=p.t>0?(w.t-p.t)/p.t:null;let W=[];
 if(ch!==null&&ch>.25&&w.t-p.t>=1000)W.push(['warn',`You spent ${Math.round(ch*100)}% more than the week before.`]);
 if(top.length&&w.t>0&&top[0][1]/w.t>.5&&w.n>=3)W.push(['warn',`${top[0][0]} took ${Math.round(top[0][1]/w.t*100)}% of your spending this week.`]);
 const b=num(S.bud.allow)?(info||calcB0()):null;if(b&&b.days>0&&b.left>0&&w.t/7*b.days>b.left)W.push(['bad',`At this week's pace you would need ${naira(w.t/7*b.days)} before your next allowance, but you have ${naira(b.left)} left.`]);
 if(ch!==null&&ch<-.15)W.push(['good',`Nice: you spent ${Math.round(-ch*100)}% less than the week before.`]);
 $('wkSum').innerHTML=`<div class="g2"><div><p class="lab">Last 7 days</p><p class="dv" style="font-size:26px">${naira(w.t)}</p><p class="ds">${w.n} item${w.n===1?'':'s'} · ${naira(w.t/7)} a day</p></div><div><p class="lab">The 7 days before</p><p class="dv" style="font-size:26px;color:var(--mute)">${naira(p.t)}</p><p class="ds">${ch===null?'No spending logged':(ch>=0?'+':'−')+Math.abs(Math.round(ch*100))+'% change'}</p></div></div>
 ${top.length?`<h3 class="h3">Where it went</h3>${top.map(([k,v])=>`<div class="bar2"><span>${esc(k)}</span><div class="meter"><span style="width:${(v/top[0][1]*100).toFixed(1)}%"></span></div><b>${naira(v)}</b></div>`).join('')}`:'<div class="empty" style="margin-top:12px">Log your spending to see a weekly summary.</div>'}
 ${W.map(x=>`<div class="msg ${x[0]}" style="margin-top:10px">${esc(x[1])}</div>`).join('')}`;
 renderGoals()}
function goalInfo(g){const t=Math.max(num(g.t),0),s=Math.max(num(g.s),0),dl=g.by?daysTo(g.by):null,left=Math.max(t-s,0),wk=dl!==null&&dl>0?left/Math.max(dl/7,1):null;return{t,s,dl,left,wk,pc:t?Math.min(s/t,1):0}}
function renderGoals(){$('glList').innerHTML=S.goals.length?S.goals.map(g=>{const x=goalInfo(g);return `<div class="atc"><div class="t"><b>${esc(g.n)}</b><button type="button" class="x" data-gdel="${esc(g.id)}" aria-label="Delete goal ${esc(g.n)}">×</button></div>
 <div class="meter" role="img" aria-label="${Math.round(x.pc*100)} percent saved"><span style="width:${(x.pc*100).toFixed(1)}%;background:var(--good)"></span></div>
 <small>${naira(x.s)} of ${naira(x.t)} saved${x.pc>=1?' · Goal reached!':x.dl===null?'':x.dl<0?' · Target date passed':x.dl===0?' · Due today':` · Save about ${naira(x.wk)} a week to reach it by ${esc(fmtD(g.by))}`}</small>
 <div class="r2" style="display:flex;gap:8px;margin-top:8px;align-items:center"><label class="sr" for="ga-${esc(g.id)}">Amount to add to ${esc(g.n)}</label><input class="in" id="ga-${esc(g.id)}" type="number" inputmode="numeric" min="1" step="100" placeholder="₦ amount" style="margin:0;min-height:42px"><button type="button" class="btn" data-gadd="${esc(g.id)}" style="flex:none;min-height:42px;margin:0;width:auto">Add savings</button></div></div>`}).join(''):'<div class="empty">No savings goals yet.</div>'}
$('glForm').addEventListener('submit',e=>{e.preventDefault();const n=$('glN').value.trim(),t=$('glT').value,by=$('glBy').value;
 if(!n){showErr('glErr','Name your goal.');$('glN').focus();return}if(!(num(t)>0)){showErr('glErr','Enter how much you want to save.');$('glT').focus();return}
 if(by&&daysTo(by)<0){showErr('glErr','Choose a date in the future, or leave it empty.');$('glBy').focus();return}showErr('glErr','');
 S.goals.push({id:uid(),n:n.slice(0,40),t:String(Math.round(num(t))),s:'0',by:okD(by)?by:''});save();$('glForm').reset();renderGoals()});
$('glList').addEventListener('click',async e=>{const a=e.target.closest('[data-gadd]'),d=e.target.closest('[data-gdel]');
 if(a){const g=S.goals.find(x=>x.id===a.dataset.gadd),inp=$('ga-'+a.dataset.gadd);const v=num(inp.value);if(!g)return;if(!(v>0)){inp.focus();return}g.s=String(Math.round(num(g.s)+v));save();renderGoals();$('ga-'+g.id).focus();return}
 if(d){const g=S.goals.find(x=>x.id===d.dataset.gdel);if(!g||!await confirmBox('Delete this goal?',`"${g.n}" and its progress will be removed.`))return;S.goals=S.goals.filter(x=>x.id!==g.id);save();renderGoals()}});

/* ---------- opportunities ---------- */
const CHK='17 Dec 2026';
const OPPS=[
 {t:'Loan',n:'NELFUND student loan',w:'Nigerian students in public universities, polytechnics, colleges of education and some technical colleges.',d:'Interest-free Federal Government loans. Tuition is paid straight to your school, and you can also ask for an upkeep allowance. Repayment starts after you finish school and NYSC.',r:'Your school must first upload your record to NELFUND. You then apply online with your JAMB or admission number.',u:'https://www.nelf.gov.ng',x:'The only official portal is nelf.gov.ng.'},
 {t:'Scholarship',n:'Federal Government scholarships (FSB)',w:'Nigerian undergraduates and postgraduates.',d:'The Federal Scholarship Board runs the Nigerian Scholarship Award and the Education Bursary Award, and nominates Nigerians for foreign scholarships such as the Bilateral Education Agreement and Commonwealth awards.',r:'Apply online through the Federal Ministry of Education website. Calls usually ask for your transcript and the printed application slip.',u:'https://education.gov.ng/federal-scholarships/'},
 {t:'Scholarship',n:'MTN Foundation scholarships',w:'300-level STEM students in public universities, polytechnics and colleges of education, blind students, and medical students.',d:'Yearly cash awards for high-performing students.',r:'STEM applicants need a strong CGPA (the most recent call asked for 3.5 on a 5-point scale, or 3.0 for polytechnics).',u:'https://www.mtn.ng/scholarships/'},
 {t:'Scholarship',n:'PTDF In-Country Scholarship',w:'Students in oil and gas related courses at Nigerian federal and state universities.',d:'Merit-based awards for undergraduates, MSc and PhD students.',r:'The most recent undergraduate call was for 2nd-year students with a CGPA of at least 3.5/5.0 or 3.0/4.0, with transcripts and admission letter uploaded online.',u:'https://scholarship.ptdf.gov.ng'},
 {t:'Scholarship',n:'NLNG Undergraduate Scholarship',w:'First-year students in Nigerian public universities.',d:'A merit scholarship with a selection test.',r:'You must not already hold another scholarship and must not be related to NLNG staff. Applying is free and NLNG says it does not use agents.',u:'https://nigerialng.com/csr/Pages/Education.aspx'},
 {t:'Scholarship',n:'Mastercard Foundation Scholars',w:'Young Africans: 29 or under for a bachelor\'s degree, 35 or under for a master\'s.',d:'Full scholarships at partner universities in Africa and abroad.',r:'You apply through each partner university, and each sets its own deadline and requirements. Some charge admission fees, which are refunded if you are selected.',u:'https://mastercardfdn.org/en/what-we-do/our-programs/mastercard-foundation-scholars-program/where-to-apply/'},
 {t:'Postgraduate',n:'Chevening Scholarships (UK)',w:'Graduates with at least two years of work experience.',d:'Fully funded one-year master\'s degrees in the UK from the UK Government. Good to plan for after NYSC.',r:'An undergraduate degree, at least two years of work experience, and a promise to return to Nigeria for at least two years afterwards.',u:'https://www.chevening.org/scholarships/eligibility/'},
 {t:'Postgraduate',n:'Commonwealth Scholarships (UK)',w:'Graduates applying for a master\'s or PhD in the UK.',d:'UK Government scholarships for study in the UK.',r:'Nigerian applicants are nominated through the Federal Scholarship Board. Read the call on the Federal Ministry of Education website.',u:'https://cscuk.fcdo.gov.uk/about-us/scholarships/'},
 {t:'SIWES and NYSC',n:'SIWES industrial training',w:'Students in courses that require industrial training.',d:'Run by the Industrial Training Fund with your school\'s SIWES unit.',r:'Ask your SIWES coordinator for the forms and logbook early, find a placement, and keep your logbook up to date.',u:'https://www.itf.gov.ng'},
 {t:'SIWES and NYSC',n:'Shell Nigeria SIWES and internships',w:'Students who need industrial training, in fields such as IT, sciences, social sciences and commercial.',d:'Industrial training at Shell in Nigeria, working with experienced professionals.',r:'Read who can apply on the official page before you submit.',u:'https://www.shell.com.ng/careers/students-and-graduates/student-industrial-training-and-internship-program.html'},
 {t:'SIWES and NYSC',n:'NYSC',w:'Graduates of Nigerian and foreign institutions.',d:'The compulsory one-year national service.',r:'Your school must upload your details before you can register, and registration only opens for a short window per batch.',u:'https://www.nysc.gov.ng'},
 {t:'Graduate jobs',n:'Shell Nigeria Graduate Programme',w:'Graduates who have completed NYSC.',d:'A three-year structured programme across technical, commercial and corporate roles.',r:'Apply online when roles open. Shell disqualifies candidates who submit more than one application.',u:'https://www.shell.com.ng/careers/students-and-graduates.html'},
 {t:'Competitions',n:'Hult Prize',w:'Teams of 2 to 4 students enrolled in a degree programme at any university.',d:'A global student startup competition for businesses with social or environmental impact, with up to US$1 million in funding for the winning team.',r:'Register your team online. All members must be current students and able to prove it.',u:'https://www.hultprize.org/register'},
 {t:'Competitions',n:'Microsoft Imagine Cup',w:'Early-stage startups building software products, with a Student Startup category.',d:'Microsoft\'s global technology startup competition.',r:'Read the official rules for the current year\'s eligibility, categories and technology requirements.',u:'https://imaginecup.microsoft.com/en-us'},
 {t:'Skills',n:'3MTT tech training',w:'Nigerians who want technical and digital skills.',d:'The Federal Government\'s 3 Million Technical Talent programme, run with NITDA, offers free tech training in cohorts.',r:'Apply on the official site when a new cohort opens.',u:'https://3mtt.nitda.gov.ng'}];
const OPF=['All','Scholarship','Loan','Postgraduate','SIWES and NYSC','Graduate jobs','Competitions','Skills'];let opF='All';
function renderOpps(){$('opF').innerHTML=OPF.map(f=>`<button type="button" data-of="${esc(f)}" aria-pressed="${f===opF}">${esc(f==='Scholarship'?'Scholarships':f==='Loan'?'Loans':f)}</button>`).join('');
 const L=OPPS.filter(o=>opF==='All'||o.t===opF);
 $('opList').innerHTML=L.map(o=>{const tracked=S.apps.some(a=>a.org===o.n);return `<article class="op"><span class="badge" style="align-self:flex-start">${esc(o.t)}</span><h2>${esc(o.n)}</h2><p class="who"><b>For:</b> ${esc(o.w)}</p><p>${esc(o.d)}</p>${o.r?`<p class="who"><b>What you need:</b> ${esc(o.r)}</p>`:''}${o.x?`<p class="who">${esc(o.x)}</p>`:''}<p class="chkd">Official link checked ${CHK}. Dates change each year.</p><div class="btns"><a class="btn solid" href="${esc(o.u)}" target="_blank" rel="noopener">Official page<span class="sr"> for ${esc(o.n)} (opens in a new tab)</span></a><button type="button" class="btn" data-otrack="${esc(o.n)}"${tracked?' disabled':''}>${tracked?'In your tracker':'Track it'}</button></div></article>`}).join('')}
$('opF').addEventListener('click',e=>{const b=e.target.closest('[data-of]');if(!b)return;opF=b.dataset.of;renderOpps();$('opF').querySelector(`[data-of="${opF}"]`).focus()});
$('opList').addEventListener('click',e=>{const b=e.target.closest('[data-otrack]');if(!b)return;const o=OPPS.find(x=>x.n===b.dataset.otrack);if(!o)return;
 S.apps.push({id:uid(),org:o.n,role:{Loan:'Student loan',Skills:'Training','Graduate jobs':'Graduate programme',Competitions:'Competition','SIWES and NYSC':o.n==='NYSC'?'NYSC':'Industrial training',Postgraduate:'Postgraduate scholarship'}[o.t]||'Scholarship',ty:o.t==='Loan'?'Loan':o.t==='Skills'?'Training':o.t==='Graduate jobs'?'Job':o.t==='Competitions'?'Other':o.t==='SIWES and NYSC'?(o.n==='NYSC'?'Other':'SIWES'):'Scholarship',st:'Planning',d:'',link:o.u});save();renderOpps();
 const m=document.createElement('p');m.className='note';m.innerHTML='Added to your <a href="#career">application tracker</a>.';b.closest('.op').append(m)});

/* ---------- career toolkit ---------- */
const IVQ=[['Tell me about yourself.','Give a 60-second answer: your course and level, one or two strengths with a real example, and why you want this role.'],
 ['Why do you want to work here?','Mention something specific about the organisation and connect it to what you want to learn.'],
 ['What are your strengths?','Pick two strengths and prove each with a short, true example from school, work or volunteering.'],
 ['What is a weakness you are working on?','Choose a real but small weakness and say what you are doing to improve it.'],
 ['Tell me about a time you solved a problem.','Use the STAR method: Situation, Task, Action, Result. Keep it under two minutes.'],
 ['Tell me about a time you worked in a team.','Explain your role clearly, what you did, and what the team achieved.'],
 ['Where do you see yourself in five years?','Show ambition that fits the career path, without sounding like you will leave soon.'],
 ['Do you have any questions for us?','Always say yes. Ask what a typical day looks like, or what success looks like in the role.']];
function cvText(){const c=S.cv,L=[],lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
 L.push(c.name||'Your name');L.push([c.phone,c.email,c.loc].filter(Boolean).join(' | '));
 if(c.sum)L.push('','PROFILE',c.sum);if(c.edu)L.push('','EDUCATION',...lines(c.edu).map(x=>'- '+x));if(c.exp)L.push('','EXPERIENCE',...lines(c.exp).map(x=>'- '+x));
 if(c.skills)L.push('','SKILLS',c.skills.split(',').map(s=>s.trim()).filter(Boolean).join(', '));if(c.ach)L.push('','AWARDS AND ACTIVITIES',...lines(c.ach).map(x=>'- '+x));
 L.push('','REFEREES',c.ref||'Available on request');return L.join('\n')}
function cvHTML(){const c=S.cv,li=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('');
 return `<h1>${esc(c.name||'Your name')}</h1><p class="ct">${esc([c.phone,c.email,c.loc].filter(Boolean).join('  |  '))}</p>${c.sum?`<h2>Profile</h2><p>${esc(c.sum)}</p>`:''}${c.edu?`<h2>Education</h2><ul>${li(c.edu)}</ul>`:''}${c.exp?`<h2>Experience</h2><ul>${li(c.exp)}</ul>`:''}${c.skills?`<h2>Skills</h2><p>${esc(c.skills.split(',').map(s=>s.trim()).filter(Boolean).join(' · '))}</p>`:''}${c.ach?`<h2>Awards and activities</h2><ul>${li(c.ach)}</ul>`:''}<h2>Referees</h2><p>${esc(c.ref||'Available on request')}</p>`}
function renderCareer(){document.querySelectorAll('.cvf').forEach(i=>{if(document.activeElement!==i)i.value=S.cv[i.dataset.k]||''});
 if(!S.cv.name&&S.name&&!$('cvName').value)$('cvName').placeholder=S.name+' …';
 $('ivList').innerHTML=IVQ.map((q,i)=>`<details class="iv"><summary>${esc(q[0])}${S.iv['q'+i]?' <span class="badge green">Answered</span>':''}</summary><p>${esc(q[1])}</p><label class="sr" for="iv${i}">Your answer</label><textarea class="in ta tx" id="iv${i}" data-iv="${i}" rows="4" maxlength="1500">${esc(S.iv['q'+i]||'')}</textarea></details>`).join('');
 renderApps();renderSkills()}
document.querySelectorAll('.cvf').forEach(i=>i.addEventListener('input',()=>{S.cv[i.dataset.k]=i.value.slice(0,1500);save()}));
$('ivList').addEventListener('input',e=>{const t=e.target.closest('[data-iv]');if(!t)return;S.iv['q'+t.dataset.iv]=t.value.slice(0,1500);save()});
$('cvPrint').addEventListener('click',()=>{if(!S.cv.name){$('cvNote').textContent='Add your name first.';$('cvName').focus();return}$('cvOut').innerHTML=cvHTML();document.body.classList.add('pcv');$('cvNote').textContent='Choose "Save as PDF" in the print window to keep a copy.';
 const done=()=>{document.body.classList.remove('pcv');removeEventListener('afterprint',done)};addEventListener('afterprint',done);try{print()}catch(e){done()}setTimeout(done,60000)});
$('cvCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(cvText());$('cvNote').textContent='CV copied. Paste it into a document or email.'}catch(e){$('cvNote').textContent='Copying is blocked here. Use "Print or save as PDF" instead.'}});
$('clGo').addEventListener('click',()=>{const g=id=>$(id).value.trim(),org=g('clOrg'),role=g('clRole'),why=g('clWhy'),str2=g('clStr');
 if(!org||!role){$('clNote').textContent='Fill in the organisation and the role.';(org?$('clRole'):$('clOrg')).focus();return}
 const nm=S.cv.name||S.name||'[Your name]',crs=S.prof.course?`${S.prof.level?S.prof.level+' ':''}${S.prof.course} student`:'student',sch=S.prof.inst?` at ${S.prof.inst}`:'';
 $('clOut').value=`Dear Hiring Manager,\n\nI am writing to apply for the ${role} position at ${org}. I am a ${crs}${sch}, and I would value the chance to learn and contribute to your team.\n\n${why?`I am interested in ${org} because of ${why.replace(/\.$/,'')}. `:''}${str2?`${str2.replace(/\s+$/,'')}${/[.!?]$/.test(str2)?'':'.'} `:''}I am reliable, I learn quickly, and I take my work seriously.\n\nI have attached my CV for your review. Thank you for considering my application. I would be glad to discuss how I can support ${org}.\n\nYours faithfully,\n${nm}${S.cv.phone?'\n'+S.cv.phone:''}${S.cv.email?'\n'+S.cv.email:''}`;
 $('clNote').textContent='Draft ready. Read it carefully and change anything that is not true or not in your own words.';$('clOut').focus()});
$('clCopy').addEventListener('click',async()=>{if(!$('clOut').value.trim()){$('clNote').textContent='Write your draft first.';return}try{await navigator.clipboard.writeText($('clOut').value);$('clNote').textContent='Letter copied.'}catch(e){$('clOut').select();$('clNote').textContent='Copying is blocked here. The text is selected so you can copy it yourself.'}});
function renderApps(){const L=S.apps.slice().sort((a,b)=>(APST.indexOf(a.st)>=3)-(APST.indexOf(b.st)>=3)||(a.d||'9').localeCompare(b.d||'9'));
 $('apSum').textContent=`${S.apps.filter(a=>a.st==='Planning'||a.st==='Applied'||a.st==='Interview').length} active`;
 $('apList').innerHTML=L.length?L.map(a=>{const dl=a.d?daysTo(a.d):null;return `<div class="ap"><div class="t"><span><b>${esc(a.org)}</b><small>${esc(a.role||a.ty)} · ${esc(a.ty)}${a.d?' · deadline '+esc(fmtD(a.d)):''}</small></span><button type="button" class="x" data-apdel="${esc(a.id)}" aria-label="Delete ${esc(a.org)}">×</button></div>
 <div class="r2"><label class="sr" for="aps-${esc(a.id)}">Status of ${esc(a.org)}</label><select class="in" id="aps-${esc(a.id)}" data-apst="${esc(a.id)}">${APST.map(s=>`<option${s===a.st?' selected':''}>${s}</option>`).join('')}</select>${dl!==null&&dl>=0&&a.st==='Planning'?`<span class="badge ${dl<=3?'red':dl<=10?'amber':'blue'}">${dl===0?'Due today':dl+' days left'}</span>`:''}${a.link?`<a href="${esc(a.link)}" target="_blank" rel="noopener" class="ed" style="display:inline-flex;align-items:center;text-decoration:none">Official page</a>`:''}</div></div>`}).join(''):'<div class="empty">Nothing tracked yet. Add one above, or tap "Track it" on an opportunity.</div>'}
$('apForm').addEventListener('submit',e=>{e.preventDefault();const org=$('apOrg').value.trim(),link=$('apLink').value.trim(),d=$('apD').value;
 if(!org){showErr('apErr','Enter the organisation.');$('apOrg').focus();return}if(link&&!/^https:\/\/[^\s"'<>]+$/.test(link)){showErr('apErr','Links must start with https://');$('apLink').focus();return}showErr('apErr','');
 S.apps.push({id:uid(),org:org.slice(0,60),role:$('apRole').value.trim().slice(0,60),ty:APTY.includes($('apTy').value)?$('apTy').value:'Other',st:'Planning',d:okD(d)?d:'',link:link.slice(0,200)});save();$('apForm').reset();renderApps()});
$('apList').addEventListener('change',e=>{const s=e.target.closest('[data-apst]');if(!s)return;const a=S.apps.find(x=>x.id===s.dataset.apst);if(a&&APST.includes(s.value)){a.st=s.value;save();renderApps();$('aps-'+a.id)?.focus()}});
$('apList').addEventListener('click',async e=>{const b=e.target.closest('[data-apdel]');if(!b)return;const a=S.apps.find(x=>x.id===b.dataset.apdel);if(!a||!await confirmBox('Remove this application?',`"${a.org}" will be removed from your tracker.`))return;S.apps=S.apps.filter(x=>x.id!==a.id);save();renderApps()});

/* ---------- profile and settings ---------- */
function renderSet(){$('pfName').value=S.name||'';$('pfInst').value=S.prof.inst;$('pfCourse').value=S.prof.course;$('pfLevel').value=S.prof.level;$('pfScale').textContent=SC().name}
$('pfName').addEventListener('input',e=>{S.name=e.target.value.trim().slice(0,24);$('uName').value=S.name;save()});
$('pfInst').addEventListener('input',e=>{S.prof.inst=e.target.value.slice(0,60);save()});
$('pfCourse').addEventListener('input',e=>{S.prof.course=e.target.value.slice(0,60);save()});
$('pfLevel').addEventListener('change',e=>{S.prof.level=LEVELS.includes(e.target.value)?e.target.value:'';save()});

/* ---------- dashboard additions ---------- */
function dashX(R){const T=atT(),st=atStats();let P=0,N=0;st.forEach(x=>{P+=x.p;N+=x.n});
 $('dAtt').textContent=N?Math.round(P/N*100)+'%':'–';$('dAttN').textContent=N?`${st.filter(x=>x.p/x.n<T-1e-9).length?st.filter(x=>x.p/x.n<T-1e-9).length+' below '+Math.round(T*100)+'%':'All courses on track'}`:'Mark lectures you attend';
 const g=S.goals.map(goalInfo);let gs=0,gt=0;g.forEach(x=>{gs+=x.s;gt+=x.t});if(!gt){gs=Math.max(num(S.bud.saved),0);gt=Math.max(num(S.bud.save),0)}
 $('dSav').textContent=gt?Math.round(Math.min(gs/gt,1)*100)+'%':'–';$('dSavN').textContent=gt?`${naira(gs)} of ${naira(gt)}`:'Set a savings goal';$('dSavM').style.width=(gt?Math.min(gs/gt,1)*100:0).toFixed(1)+'%';
 const low=st.filter(x=>x.p/x.n<T-1e-9);if(low.length)R.push(['warn',`Attendance below ${Math.round(T*100)}% in ${low.map(x=>x.c).slice(0,3).join(', ')}.`]);
 const due=dueCards('').length;
 const td=ymd(today()),ce=S.cal.filter(e=>{const d=daysTo(e.d);return d!==null&&d>=0&&d<=3});ce.forEach(e=>R.push([daysTo(e.d)<=1?'warn':'info',`${e.ti}: ${daysTo(e.d)===0?'today':daysTo(e.d)===1?'tomorrow':'in '+daysTo(e.d)+' days'}.`]));
 const ad=S.apps.filter(a=>a.st==='Planning'&&a.d&&daysTo(a.d)>=0&&daysTo(a.d)<=3);ad.forEach(a=>R.push(['warn',`Application deadline: ${a.org} ${daysTo(a.d)===0?'today':daysTo(a.d)===1?'tomorrow':'in '+daysTo(a.d)+' days'}.`]));
 /* timeline */
 const nm=nowMin(),I=[];todayClasses().forEach(t=>I.push({m:tMin(t.s),tm:t.s,ti:t.c+(t.nm?' · '+t.nm:''),s:`Lecture until ${t.e}${t.v?' at '+t.v:''}`,c:'var(--blue)',now:t.live,past:tMin(t.e)<=nm}));
 S.exams.filter(e=>e.d===td).forEach(e=>I.push({m:tMin(e.t)??0,tm:e.t||'Today',ti:e.c+' exam',s:e.v||'Good luck!',c:'var(--bad)'}));
 S.tasks.filter(a=>a.d===td&&a.st!=='Completed').forEach(a=>I.push({m:tMin(a.t)??1439,tm:a.t||'Today',ti:a.ti,s:'Assignment due'+(a.c?' · '+a.c:''),c:'#D97706',past:isOver(a)}));
 S.cal.filter(e=>e.d===td).forEach(e=>I.push({m:-1,tm:'All day',ti:e.ti,s:e.ty,c:'var(--deep)'}));
 const {rows}=planToday(),dn=(S.done&&S.done[td])||{};rows.forEach(r=>I.push({m:2000,tm:r.h+' hr'+(r.h===1?'':'s'),ti:'Study '+r.c,s:dn[r.id]?'Done':'From your reading plan',c:'var(--good)',past:!!dn[r.id]}));
 if(due)I.push({m:2001,tm:'Review',ti:`${due} flashcard${due>1?'s':''} due`,s:'Notes and flashcards',c:'#7C3AED',href:'#cards'});
 I.sort((a,b)=>a.m-b.m);
 $('dTl').innerHTML=I.length?`<ol class="tl">${I.map(x=>`<li class="${x.now?'now':''}${x.past?' past':''}"><span class="tm">${esc(x.tm)}</span><span class="ev" style="--c:${x.c}"><b>${x.href?`<a href="${x.href}">${esc(x.ti)}</a>`:esc(x.ti)}${x.now?' <span class="badge green">Now</span>':''}</b><small>${esc(x.s)}</small></span></li>`).join('')}</ol>`:'<div class="empty">Nothing scheduled today. Add lectures, exams or dates and your day appears here.</div>'}

/* ---------- study buddy: extra offline answers ---------- */
KB.unshift(
 [/attendance|attend(ed)? (class|lecture)|miss(ed)? (class|lecture)/,()=>{const st=atStats(),T=atT();if(!st.length)return['Open Attendance under Academics and mark each lecture you attend or miss. CampusMate will show your percentage per course and warn you before you fall below your school\'s minimum.',['Open Attendance','#att']];const low=st.filter(x=>x.p/x.n<T-1e-9);return[low.length?`You are below ${Math.round(T*100)}% in ${low.map(x=>`${x.c} (${Math.round(x.p/x.n*100)}%)`).join(', ')}. ${atAdvice(low[0],T)[0]}`:`All your courses are at or above ${Math.round(T*100)}%. Keep attending.`,['Open Attendance','#att']]}],
 [/flash ?cards?|spaced repetition|memori[sz]e/,()=>[`Flashcards with spaced repetition are one of the best ways to remember facts. ${S.cards.length?`You have ${dueCards('').length} card${dueCards('').length===1?'':'s'} due today.`:'Save a note, then tap "Make flashcards".'} Review a few every day instead of cramming.`,['Open flashcards','#cards']]],
 [/multiple.?choice|mock exam|practice quiz/,()=>['Take a practice quiz made from your flashcards. Choose a course and 5, 10 or 20 questions.',['Open practice quiz','#quiz']]],
 [/calendar|school fees|registration|resumption|matriculation/,()=>{const up=S.cal.filter(e=>daysTo(e.d)>=0).sort((a,b)=>a.d.localeCompare(b.d));return[up.length?`Next on your calendar: ${up[0].ti} on ${fmtD(up[0].d)}.`:'Add school dates like registration and school fees deadlines to your Academic calendar so you get reminders on your dashboard.',['Open calendar','#cal']]}],
 [/scholarship|bursary|student loan|nelfund|grant|siwes|nysc|internship|opportunit/,()=>['Open Resources, then Opportunities, for official links to student loans, scholarships, SIWES, NYSC and free training. Always apply on the official website and never pay an agent.',['Open opportunities','#opps']]],
 [/\bcv\b|resume|cover letter|interview|job/,()=>['Open Resources, then Career toolkit. You can build a one-page CV, draft a cover letter, practise interview questions and track your applications.',['Open career toolkit','#career']]],
 [/savings? goal|save (up )?for/,()=>{const g=S.goals[0];return[g?`${g.n}: ${naira(goalInfo(g).s)} of ${naira(goalInfo(g).t)} saved.`:'Add a savings goal in Finance, such as a laptop or next semester\'s fees. CampusMate shows how much to save each week.',['Open Finance','#budget']]}]);

/* ================= CampusMate v2.1: courses, reminders, career extras ================= */
const sameC=(a,b)=>tidyC(a)===tidyC(b)&&tidyC(a)!=='';
/* prefill another page's form after navigating */
document.addEventListener('click',e=>{const a=e.target.closest('[data-pre]');if(!a)return;let o={};try{o=JSON.parse(a.dataset.pre)}catch(x){return}
 setTimeout(()=>{for(const k in o){if(k==='_f')continue;const el=$(k);if(!el)continue;el.value=o[k];el.dispatchEvent(new Event('change',{bubbles:true}))}const f=o._f&&$(o._f);if(f){try{f.scrollIntoView({block:'center'})}catch(x){}f.focus({preventScroll:true})}},140)});

/* ---------- courses ---------- */
let editCr=null,crOpen='';
function courseInfo(code){const k=tidyC(code),T=atT();
 let grade=null;S.sems.forEach(m=>m.c.forEach(c=>{if(sameC(c.c,k)&&c.g)grade={g:c.g,sem:m.n,u:c.u}}));
 const at=atStats().find(x=>x.c===k);
 const notes=S.notes.filter(n=>sameC(n.c,k)),cards=S.cards.filter(c=>sameC(c.c,k)),td=ymd(today());
 const due=cards.filter(c=>c.due<=td).length,mast=cards.filter(c=>c.b>=3).length;
 const tasks=S.tasks.filter(a=>sameC(a.c,k)),open=tasks.filter(a=>a.st!=='Completed');
 const ex=S.exams.filter(e=>sameC(e.c,k)).map(e=>({...e,dl:daysTo(e.d)})).sort((a,b)=>(a.dl??1e9)-(b.dl??1e9));const nx=ex.find(e=>e.dl!==null&&e.dl>=0)||null;
 const tps=ex.flatMap(e=>e.topics||[]),tdn=tps.filter(t=>t.done).length;
 const cls=S.tt.filter(t=>sameC(t.c,k)).length;
 const parts=[];if(tps.length)parts.push(tdn/tps.length);if(cards.length)parts.push(mast/cards.length);
 return{k,grade,at,atPc:at?at.p/at.n:null,atLow:at?at.p/at.n<T-1e-9:false,notes:notes.length,cards:cards.length,due,mast,open:open.length,over:open.filter(isOver).length,nx,tps:tps.length,tdn,cls,prog:parts.length?parts.reduce((a,b)=>a+b,0)/parts.length:null}}
function renderCourses(){const L=S.courses.slice().sort((a,b)=>a.code.localeCompare(b.code));$('crSum').textContent=`${L.length} course${L.length===1?'':'s'}`;
 $('crList').innerHTML=L.length?L.map(c=>{const x=courseInfo(c.code),op=crOpen===c.id,pre=o=>esc(JSON.stringify(o));
  const chips=[x.grade?`<span class="badge green">Grade ${esc(x.grade.g)}</span>`:'',x.atPc!==null?`<span class="badge ${x.atLow?'red':'green'}">${Math.round(x.atPc*100)}% attendance</span>`:'',x.open?`<span class="badge ${x.over?'red':'amber'}">${x.open} assignment${x.open>1?'s':''}${x.over?' · '+x.over+' overdue':''}</span>`:'',x.nx?`<span class="badge ${x.nx.dl<=7?'red':'blue'}">Exam ${x.nx.dl===0?'today':x.nx.dl===1?'tomorrow':'in '+x.nx.dl+' days'}</span>`:'',x.due?`<span class="badge amber">${x.due} card${x.due>1?'s':''} due</span>`:''].filter(Boolean).join('');
  return `<div class="crc${op?' open':''}"><button type="button" class="crh" data-cro="${esc(c.id)}" aria-expanded="${op}"><span><b>${esc(c.code)}</b><small>${esc(c.title||'No title')}${c.units?' · '+esc(c.units)+' unit'+(c.units==='1'?'':'s'):''}${c.lec?' · '+esc(c.lec):''}</small></span><span class="pc2">${x.prog===null?'':Math.round(x.prog*100)+'%'}</span></button>
  ${chips?`<div class="r">${chips}</div>`:''}
  ${op?`<div class="crd">
   <div class="crs"><div><span>Revision progress</span><b>${x.prog===null?'–':Math.round(x.prog*100)+'%'}</b><small>${x.tps?x.tdn+' of '+x.tps+' exam topics done':'No exam topics yet'}${x.cards?' · '+x.mast+' of '+x.cards+' cards learnt':''}</small></div>
   <div><span>Attendance</span><b class="${x.atLow?'c-bad':''}">${x.atPc===null?'–':Math.round(x.atPc*100)+'%'}</b><small>${x.at?x.at.p+' of '+x.at.n+' lectures':'No records yet'}</small></div>
   <div><span>Grade</span><b>${x.grade?esc(x.grade.g):'–'}</b><small>${x.grade?esc(x.grade.sem):'Add it in CGPA'}</small></div>
   <div><span>Next exam</span><b>${x.nx?esc(shortD(x.nx.d)):'–'}</b><small>${x.nx?(x.nx.v?esc(x.nx.v):'Venue not set'):'Not added'}</small></div></div>
   <div class="crl"><span>${x.notes} note${x.notes===1?'':'s'}</span><span>${x.cards} flashcard${x.cards===1?'':'s'}</span><span>${x.cls} class${x.cls===1?'':'es'} a week</span></div>
   <div class="cra">
    <a class="btn" href="#cards" data-pre="${pre({nCourse:c.code,_f:'nTitle'})}">Add notes</a>
    <a class="btn" href="#cards" data-pre="${pre({fcC:c.code,_f:'fcQ'})}">Add revision question</a>
    <a class="btn" href="#tasks" data-pre="${pre({aCourse:c.code,_f:'aTitle'})}">Add assignment</a>
    <a class="btn" href="#study" data-pre="${pre({eCourse:c.code,_f:'eDate'})}">Add exam date</a>
    <a class="btn" href="#att" data-pre="${pre({atCourse:c.code,_f:'atYes'})}">Record attendance</a>
    ${x.cards>=1?`<a class="btn" href="#quiz" data-pre="${pre({qzCourse:tidyC(c.code),_f:'qzGo'})}">Quiz me</a>`:''}
   </div>
   <div class="btns" style="justify-content:flex-start;margin-top:8px"><button type="button" class="ed" data-cred="${esc(c.id)}">Edit course</button><button type="button" class="ed" data-crdel="${esc(c.id)}" style="color:var(--bad)">Remove course</button></div>
  </div>`:''}</div>`}).join(''):`<div class="empty">No courses yet. Add your first course, or bring in the ones you already entered elsewhere.</div>`}
const resetCr=()=>{editCr=null;$('crForm').reset();$('crSubmit').textContent='+ Add course';$('crFormT').textContent='Add a course';$('crCancel').hidden=true;showErr('crErr','')};
$('crForm').addEventListener('submit',e=>{e.preventDefault();const code=tidyC($('crCode').value).slice(0,20),u=$('crUnits').value.trim();
 if(!code){showErr('crErr','Enter the course code, for example CSC 201.');$('crCode').focus();return}
 if(u!==''&&!(/^\d{1,2}$/.test(u)&&+u<=15)){showErr('crErr','Units must be a whole number from 0 to 15.');$('crUnits').focus();return}
 if(S.courses.some(c=>c.code===code&&c.id!==editCr)){showErr('crErr',`${code} is already in your courses.`);$('crCode').focus();return}
 if(!editCr&&S.courses.length>=60){showErr('crErr','You can keep up to 60 courses.');return}showErr('crErr','');
 const o={code,title:$('crTitle').value.trim().slice(0,80),units:u,lec:$('crLec').value.trim().slice(0,60)};
 if(editCr)Object.assign(S.courses.find(c=>c.id===editCr)||{},o);else S.courses.push({id:uid(),...o});
 save();crOpen=(S.courses.find(c=>c.code===code)||{}).id||'';resetCr();renderCourses();$('crNote').textContent=`${code} saved.`});
$('crCancel').addEventListener('click',resetCr);
$('crImport').addEventListener('click',()=>{const have=new Set(S.courses.map(c=>c.code));let n=0;
 const addC=(code,title,units)=>{code=tidyC(code).slice(0,20);if(!code||have.has(code)){const ex=S.courses.find(c=>c.code===code);if(ex){if(!ex.title&&title)ex.title=String(title).slice(0,80);if(!ex.units&&/^\d{1,2}$/.test(String(units||'')))ex.units=String(units)}return}
  if(S.courses.length>=60)return;have.add(code);S.courses.push({id:uid(),code,title:String(title||'').slice(0,80),units:/^\d{1,2}$/.test(String(units||''))?String(units):'',lec:''});n++};
 S.sems.forEach(m=>m.c.forEach(c=>addC(c.c,c.t,c.u)));S.tt.forEach(t=>addC(t.c,t.nm,''));S.exams.forEach(e=>addC(e.c,'',''));S.tasks.forEach(a=>addC(a.c,'',''));extraCourses().forEach(c=>addC(c,'',''));
 save();renderCourses();$('crNote').textContent=n?`Added ${n} course${n>1?'s':''} from your other pages.`:'No new courses found. Your other pages have no course codes that aren\'t here already.'});
$('crList').addEventListener('click',async e=>{const o=e.target.closest('[data-cro]'),ed=e.target.closest('[data-cred]'),dl=e.target.closest('[data-crdel]');
 if(o){crOpen=crOpen===o.dataset.cro?'':o.dataset.cro;renderCourses();document.querySelector(`[data-cro="${o.dataset.cro}"]`)?.focus();return}
 if(ed){const c=S.courses.find(x=>x.id===ed.dataset.cred);if(!c)return;editCr=c.id;$('crCode').value=c.code;$('crTitle').value=c.title;$('crUnits').value=c.units;$('crLec').value=c.lec;$('crSubmit').textContent='Save changes';$('crFormT').textContent='Edit '+c.code;$('crCancel').hidden=false;$('crCode').focus();return}
 if(dl){const c=S.courses.find(x=>x.id===dl.dataset.crdel);if(!c||!await confirmBox('Remove this course?',`${c.code} will be removed from My courses. Its notes, flashcards, grades, assignments, exams and attendance stay where they are.`,'Remove'))return;S.courses=S.courses.filter(x=>x.id!==c.id);if(editCr===c.id)resetCr();save();renderCourses()}});

/* ---------- reminder centre ---------- */
function remItems(){const out=[],T=atT(),td=ymd(today()),p=x=>out.push(x);
 S.tasks.filter(a=>a.st!=='Completed'&&a.d).forEach(a=>{const dl=daysTo(a.d);if(isOver(a))p({g:0,ti:'Assignment overdue: '+a.ti,s:(a.c?a.c+' · ':'')+'was due '+fmtD(a.d),h:'#tasks'});else if(dl!==null&&dl<=30)p({g:dl,ti:a.ti,s:(a.c?a.c+' · ':'')+'Assignment due'+(a.t?' at '+a.t:''),h:'#tasks',d:a.d})});
 S.exams.forEach(e=>{const dl=daysTo(e.d);if(dl!==null&&dl>=0&&dl<=30)p({g:dl,ti:e.c+' exam',s:[e.t,e.v].filter(Boolean).join(' · ')||'Exam',h:'#study',d:e.d})});
 S.cal.forEach(e=>{const dl=daysTo(e.d);if(dl===null||dl>30)return;if(dl<0){if(e.ty==='Personal reminder')p({g:0,ti:e.ti,s:'Personal reminder · was '+fmtD(e.d),id:e.id,d:e.d});return}p({g:dl,ti:e.ti,s:e.ty+(e.t?' · '+e.t:'')+(e.n?' · '+e.n:''),h:e.ty==='Personal reminder'?'':'#cal',id:e.ty==='Personal reminder'?e.id:'',d:e.d})});
 S.apps.filter(a=>a.st==='Planning'&&a.d).forEach(a=>{const dl=daysTo(a.d);if(dl!==null&&dl>=0&&dl<=30)p({g:dl,ti:'Application deadline: '+a.org,s:a.role||a.ty,h:'#career',d:a.d})});
 atStats().filter(x=>x.p/x.n<T-1e-9).forEach(x=>p({g:-1,ti:`${x.c} attendance is ${Math.round(x.p/x.n*100)}%`,s:atAdvice(x,T)[0],h:'#att'}));
 document.querySelectorAll('#bWarn .msg.bad').forEach(m=>p({g:-1,ti:'Spending',s:m.textContent,h:'#budget'}));
 const due=dueCards('').length;if(due)p({g:0.5,ti:`${due} flashcard${due>1?'s':''} to review`,s:'Spaced repetition keeps them fresh',h:'#cards'});
 return out}
const RGRP=[[-1,-1,'Needs attention'],[0,0.5,'Today'],[1,1,'Tomorrow'],[2,7,'This week'],[8,30,'Later this month']];
function renderRem(){calcB();const I=remItems();$('remSum').textContent=I.length+' item'+(I.length===1?'':'s');$('remSum').className='badge '+(I.some(x=>x.g<=0)?'amber':'');
 if(!$('remD').value)$('remD').value=ymd(today());
 $('remList').innerHTML=I.length?RGRP.map(([a,b,l])=>{const G=I.filter(x=>x.g>=a&&x.g<=b).sort((x,y)=>(x.d||'').localeCompare(y.d||''));return G.length?`<h3 class="h3">${l}</h3>`+G.map(x=>`<div class="ri"><span><b>${x.h?`<a href="${x.h}">${esc(x.ti)}</a>`:esc(x.ti)}</b><small>${esc(x.s)}${x.d&&x.g>1?' · '+esc(fmtD(x.d)):''}</small></span>${x.id?`<button type="button" class="ed" data-rmdone="${esc(x.id)}">Done</button>`:''}</div>`).join(''):''}).join(''):'<div class="empty">Nothing needs your attention in the next 30 days.</div>'}
$('remForm').addEventListener('submit',e=>{e.preventDefault();const ti=$('remTi').value.trim(),d=$('remD').value,t=$('remT').value;
 if(!ti){showErr('remErr','Write what you want to be reminded about.');$('remTi').focus();return}if(!okD(d)){showErr('remErr','Choose a date.');$('remD').focus();return}
 if(daysTo(d)<0){showErr('remErr','Choose today or a future date.');$('remD').focus();return}showErr('remErr','');
 S.cal.push({id:uid(),ti:ti.slice(0,60),ty:'Personal reminder',d,t:/^\d{2}:\d{2}$/.test(t)?t:'',n:''});save();$('remTi').value='';$('remT').value='';renderRem()});
$('remList').addEventListener('click',e=>{const b=e.target.closest('[data-rmdone]');if(!b)return;S.cal=S.cal.filter(x=>x.id!==b.dataset.rmdone);save();renderRem()});

/* ---------- skills and internship checklist ---------- */
const SKILLS=[['excel','Spreadsheets (Excel or Google Sheets)','Track your own budget or results in a sheet, then learn formulas, sorting and charts.'],
 ['email','Professional emails','Write clear subject lines, greet properly, keep it short, and sign with your full name and phone number.'],
 ['speak','Presentations and public speaking','Volunteer to present in class or fellowship. Practise out loud and time yourself.'],
 ['digital','Digital tools','Get comfortable with Word, PowerPoint, Google Docs and video calls. Many interviews are online now.'],
 ['data','Data or coding basics','Pick one free course and finish it. Build one small project you can show.'],
 ['design','Basic design (Canva)','Design a flyer for a student event. Good-looking work helps in any job.'],
 ['team','Teamwork and leadership','Join a club, department association or project group and take on a real role.'],
 ['time','Time management','Use your timetable, reading plan and reminders every day. Employers notice reliability.']];
const SKL=['Not started','Learning','Confident'];
const IP=[['cv','CV updated and saved as a PDF'],['mail','A professional email address (your name, not a nickname)'],['letter','Introduction or SIWES letter from your department'],['forms','ITF forms and logbook ready (for SIWES)'],['id','Student ID card and passport photographs'],['list','A list of 10 organisations to approach, with contacts'],['prac','Practised answers to 3 interview questions'],['money','A budget for transport and lunch during the placement']];
function renderSkills(){$('skList').innerHTML=SKILLS.map(([k,n,t])=>{const v=S.skl[k]||0;return `<div class="sk"><div><b>${esc(n)}</b><small>${esc(t)}</small></div><div class="fl2" role="group" aria-label="${esc(n)}">${SKL.map((l,i)=>`<button type="button" data-sk="${k}" data-sv="${i}" aria-pressed="${v===i}">${l}</button>`).join('')}</div></div>`}).join('');
 $('ipList').innerHTML=IP.map(([k,l])=>`<li><label><input type="checkbox" data-ip="${k}"${S.ip[k]?' checked':''}><span>${esc(l)}</span></label></li>`).join('')+`<li class="note" style="list-style:none;margin-top:6px">${IP.filter(x=>S.ip[x[0]]).length} of ${IP.length} ready</li>`}
$('skList').addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(!b)return;S.skl[b.dataset.sk]=+b.dataset.sv;save();renderSkills();document.querySelector(`[data-sk="${b.dataset.sk}"][data-sv="${b.dataset.sv}"]`)?.focus()});
$('ipList').addEventListener('change',e=>{const c=e.target.closest('[data-ip]');if(!c)return;S.ip[c.dataset.ip]=c.checked;save();renderSkills();document.querySelector(`[data-ip="${c.dataset.ip}"]`)?.focus()});

/* ---------- study buddy: course context + more offline answers ---------- */
function fillBuddyCourses(){const el=$('cCrs');if(!el)return;const v=el.value,L=[...new Set(S.courses.map(c=>c.code).concat(allCourses().map(tidyC)))].filter(Boolean).sort();
 el.innerHTML='<option value="">All my courses</option>'+L.map(c=>{const t=(S.courses.find(x=>x.code===c)||{}).title;return `<option value="${esc(c)}">${esc(c)}${t?' · '+esc(t):''}</option>`}).join('');el.value=L.includes(v)?v:''}
const buddyCtx=()=>{const c=$('cCrs')&&$('cCrs').value,crs=c?S.courses.find(x=>x.code===c):null;return{course:c?(c+(crs&&crs.title?' '+crs.title:'')):'',programme:S.prof.course,level:S.prof.level}};
cb.addEventListener('click',fillBuddyCourses);
KB.unshift([/this course|my course|selected course/,()=>{const c=$('cCrs')&&$('cCrs').value;if(!c)return['Choose a course at the top of this chat, then ask again. I will show its attendance, assignments, exam and flashcards.',['Open My courses','#courses']];const x=courseInfo(c);
 return[`${c}: ${x.atPc===null?'no attendance yet':Math.round(x.atPc*100)+'% attendance'}, ${x.open} open assignment${x.open===1?'':'s'}, ${x.nx?'exam on '+fmtD(x.nx.d):'no exam date yet'}, ${x.cards} flashcard${x.cards===1?'':'s'} (${x.due} due today)${x.grade?', grade '+x.grade.g:''}.`,['Open My courses','#courses']]}],
 [/remind|reminder|notification/,()=>{const n=remItems().length;return[n?`You have ${n} item${n>1?'s':''} in your reminder centre.`:'Nothing needs your attention in the next 30 days. You can add personal reminders in the reminder centre.',['Open reminders','#rem']]}],
 [/\bskills?\b|siwes checklist|placement/,()=>['Open Resources, then Career toolkit, for a skills checklist and an internship and SIWES checklist.',['Open career toolkit','#career']]]);

/* ================= CampusMate v2.2: student reviews ================= */
const REVIEW_URL='https://campusmate-nigeria.netlify.app/api/review';
const RV_TOOLS=['CGPA','Courses','Timetable','Attendance','Calendar','Assignments','Exam planner','Flashcards','Quizzes','Finance','Study buddy','Opportunities','Career'];
const RV_HELPS=['More organised','Better grades','Money lasts longer','Less stress','Never miss deadlines','Not yet'];
const RV_LAB=['','Poor','Fair','Good','Very good','Excellent'];
let rvStars=0;const rvSel={tools:new Set(),helps:new Set()};
function rvUsageSummary(){return{courses:S.courses.length,semesters:S.sems.length,exams:S.exams.length,assignments:S.tasks.length,classes:S.tt.length,attendance:S.att.rec.length,notes:S.notes.length,flashcards:S.cards.length,quizzes:S.qh.length,spending:S.bud.spent.length,goals:S.goals.length,studydays:Object.keys(S.sd||{}).length}}
function rvPayload(){return{stars:rvStars,often:$('rvOften').value,tools:[...rvSel.tools],helps:[...rvSel.helps],comment:$('rvComment').value.trim().slice(0,1000),name:$('rvName').value.trim().slice(0,24),school:$('rvSchool').value.trim().slice(0,60),level:$('rvLevel').value.trim().slice(0,20),show:$('rvShow').checked,usage:$('rvUsage').checked?rvUsageSummary():null,website:$('rvWeb').value,version:'v2'}}
function rvWaText(p){return`CampusMate review: ${'★'.repeat(p.stars)}${'☆'.repeat(5-p.stars)} (${RV_LAB[p.stars]})${p.often?'\nI use it: '+p.often:''}${p.tools.length?'\nMost helpful: '+p.tools.join(', '):''}${p.helps.length?'\nIt helps me: '+p.helps.join(', '):''}${p.comment?'\n'+p.comment:''}${p.name?'\n— '+p.name+(p.level?', '+p.level:'')+(p.school?', '+p.school:''):''}`}
const rvWaLink=p=>'https://wa.me/2349030581984?text='+encodeURIComponent(rvWaText(p));
function rvDrawStars(){$('rvStars').innerHTML=[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${n===rvStars}" aria-label="${n} star${n>1?'s':''}, ${RV_LAB[n]}" data-star="${n}" class="${n<=rvStars?'on':''}"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg></button>`).join('');$('rvStarLab').textContent=rvStars?`${rvStars} of 5: ${RV_LAB[rvStars]}`:'Tap a star'}
function rvChips(id,list,set){$(id).innerHTML=list.map(t=>`<button type="button" data-chip="${esc(t)}" aria-pressed="${set.has(t)}">${esc(t)}</button>`).join('')}
function renderReview(){rvDrawStars();rvChips('rvTools',RV_TOOLS,rvSel.tools);rvChips('rvHelps',RV_HELPS,rvSel.helps);
 if(!$('rvSchool').value&&S.prof.inst)$('rvSchool').value=S.prof.inst;if(!$('rvLevel').value&&S.prof.level)$('rvLevel').value=S.prof.level;if(!$('rvName').value&&S.name)$('rvName').value=S.name;
 $('rvUsagePrev').textContent=Object.entries(rvUsageSummary()).map(([k,v])=>k+': '+v).join('\n');$('rvUsagePrev').hidden=!$('rvUsage').checked;
 $('rvSend').textContent=REVIEW_URL?'Send review':'Send on WhatsApp';
 $('rvLast').textContent=S.rv.last?`You last sent a review on ${fmtD(S.rv.last)} (${S.rv.stars} star${S.rv.stars>1?'s':''}).${S.rvq.length?' One review is waiting to be sent when your connection works.':''}`:''}
$('rvStars').addEventListener('click',e=>{const b=e.target.closest('[data-star]');if(!b)return;rvStars=+b.dataset.star;showErr('rvErr','');rvDrawStars();$('rvStars').querySelector(`[data-star="${rvStars}"]`).focus()});
$('rvStars').addEventListener('keydown',e=>{if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();rvStars=Math.min(5,Math.max(1,(rvStars||0)+(e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1)));rvDrawStars();$('rvStars').querySelector(`[data-star="${rvStars}"]`).focus()});
['rvTools','rvHelps'].forEach(id=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-chip]');if(!b)return;const set=id==='rvTools'?rvSel.tools:rvSel.helps,t=b.dataset.chip;
 if(id==='rvHelps'&&t==='Not yet'){set.clear();set.add(t)}else{set.has(t)?set.delete(t):set.add(t);if(id==='rvHelps')set.delete('Not yet')}
 rvChips(id,id==='rvTools'?RV_TOOLS:RV_HELPS,set);$(id).querySelector(`[data-chip="${CSS.escape(t)}"]`)?.focus()}));
$('rvUsage').addEventListener('change',()=>{$('rvUsagePrev').hidden=!$('rvUsage').checked});
const rvDone=p=>{S.rv={last:ymd(today()),stars:p.stars};save()};
const rvThanks=(html,cls='good')=>{$('rvMsg').innerHTML=`<div class="msg ${cls}" style="margin-top:12px">${html}</div>`};
async function rvPost(p){const r=await fetch(REVIEW_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});return r.status}
$('rvForm').addEventListener('submit',async e=>{e.preventDefault();if(!rvStars){showErr('rvErr','Choose a star rating first.');$('rvStars').querySelector('button').focus();return}
 if(S.rv.last&&daysTo(S.rv.last)>-30&&!e.submitter?.dataset.again){showErr('rvErr',`You sent a review on ${fmtD(S.rv.last)}. You can send another 30 days after that.`);return}
 showErr('rvErr','');const p=rvPayload();$('rvWa').href=rvWaLink(p);
 if(!REVIEW_URL){rvThanks('Opening WhatsApp with your review. Tap send in WhatsApp to deliver it to John.');rvDone(p);renderReview();try{window.open($('rvWa').href,'_blank','noopener')}catch(x){}$('rvWa').hidden=false;$('rvWa').textContent='Open WhatsApp again';return}
 $('rvSend').disabled=true;$('rvSend').textContent='Sending…';let st=0;try{st=await rvPost(p)}catch(x){st=0}$('rvSend').disabled=false;
 if(st===200){rvDone(p);rvThanks('Thank you! Your review was sent. It helps make CampusMate better for every student.');$('rvWa').hidden=true;$('rvForm').querySelectorAll('textarea').forEach(t=>t.value='');rvStars=0;rvSel.tools.clear();rvSel.helps.clear();renderReview();return}
 if(st===429){rvThanks('You have sent enough reviews for today. Thank you!','info');renderReview();return}
 if(st===0){S.rvq=[p];save();rvDone(p);rvThanks('No connection right now. Your review is saved and will be sent automatically next time CampusMate can reach the internet. You can also send it on WhatsApp.','info');$('rvWa').hidden=false;renderReview();return}
 rvThanks('The review could not be sent right now. Please send it on WhatsApp instead.','bad');$('rvWa').hidden=false;renderReview()});
async function rvRetry(){if(!REVIEW_URL||!S.rvq.length||!navigator.onLine)return;try{const st=await rvPost(S.rvq[0]);if(st===200||st===400||st===429){S.rvq=[];save()}}catch(x){}}
addEventListener('online',rvRetry);setTimeout(rvRetry,4000);
let rvHomeLoaded=false;
async function loadHomeReviews(){if(rvHomeLoaded||!REVIEW_URL)return;rvHomeLoaded=true;try{const r=await fetch(REVIEW_URL+'?public=1');if(!r.ok)return;const d=await r.json(),L=(d.reviews||[]).slice(0,6);if(!L.length)return;
 $('hmRevList').innerHTML=L.map(v=>`<figure class="hm-q"><div class="st" aria-label="${v.stars} out of 5 stars">${'★'.repeat(v.stars)}${'☆'.repeat(5-v.stars)}</div><blockquote>${esc(v.comment)}</blockquote><figcaption>${esc(v.name)}${v.level?', '+esc(v.level):''}${v.school?', '+esc(v.school):''}</figcaption></figure>`).join('');$('hmRev').hidden=false}catch(x){}}
KB.unshift([/review|rate campusmate|feedback|suggest(ion)?|improve campusmate/,()=>['Thank you! Tap Settings, then Rate CampusMate, to give stars and tell John what to improve.',['Rate CampusMate','#review']]]);
function rvNudge(R){if(!S.rv.last&&Object.keys(S.sd||{}).length>=5)R.push(['info','Is CampusMate helping you? Rate it in Settings, under Rate CampusMate.'])}
const GIMG={"01-start":"guide-01-start.webp","14-menu":"guide-14-menu.webp","02-cgpa":"guide-02-cgpa.webp","03-cgpa-result":"guide-03-cgpa-result.webp","04-timetable":"guide-04-timetable.webp","05-attendance":"guide-05-attendance.webp","06-exams":"guide-06-exams.webp","08-flashcards":"guide-08-flashcards.webp","09-finance":"guide-09-finance.webp","10-quick":"guide-10-quick.webp","12-buddy":"guide-12-buddy.webp","13-backup":"guide-13-backup.webp"};

/* ================= CampusMate v2.3: how-to-use guide and page help ================= */
function loadGuideImgs(){document.querySelectorAll('img[data-gimg]:not([src])').forEach(i=>{const u=GIMG[i.dataset.gimg];if(u)i.src=u})}
function renderGuide(){loadGuideImgs();if(!S.gseen){S.gseen=true;save()}}
const gScroll=id=>{const el=$(id);if(!el)return;try{el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}catch(x){el.scrollIntoView()}const h=el.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-gto]');if(b){e.preventDefault();gScroll(b.dataset.gto);return}
 const a=e.target.closest('[data-gstep]');if(a){const id=a.dataset.gstep;setTimeout(()=>gScroll(id),180)}});
function qhSync(v){const d=document.querySelector(`#v-${v} details.qh`);if(!d)return;d.open=!S.hs[v]}
document.addEventListener('toggle',e=>{const d=e.target;if(!(d instanceof HTMLElement)||!d.classList.contains('qh'))return;const v=(d.closest('.view')||{}).id;if(!v)return;const k=v.slice(2);if(!d.open&&!S.hs[k]){S.hs[k]=1;save()}},true);
function guideCta(){const c=$('gCta');if(c)c.hidden=!!S.gseen}
$('gCtaX')?.addEventListener('click',()=>{S.gseen=true;save();guideCta()});
KB.unshift([/how (do|to|can) (i |we )?use|confus|don.?t (really )?(know|understand) how|tutorial|guide|help me use|how does (it|this|campusmate) work/,()=>['Open the picture guide: it shows each tool step by step in about 2 minutes. Every page also has a "How to use this page" box at the top.',['Open the guide','#guide']]]);

/* boot + migration */
function migrate(st){const b=blank();if(!st||!Array.isArray(st.sems))return b;
 const fixSems=a=>(Array.isArray(a)?a:[]).map(m=>({n:String(m.n||'Semester'),c:(Array.isArray(m.c)?m.c:[]).map(c=>({c:String(c.c||''),t:String(c.t||''),u:String(c.u??''),g:String(c.g||'')}))}));
 const o={...b,...st,v:2};o.sems=fixSems(st.sems);o.prior={...b.prior,...st.prior};o.tgt={...b.tgt,...st.tgt};
 o.custom=st.custom&&Array.isArray(st.custom.grades)?st.custom:b.custom;o.alt=st.alt||{};
 for(const k in o.alt){if(o.alt[k])o.alt[k].sems=fixSems(o.alt[k].sems)}
 o.bud={...b.bud,...st.bud};o.bud.bills=Array.isArray(o.bud.bills)?o.bud.bills:[];o.bud.spent=(Array.isArray(o.bud.spent)?o.bud.spent:[]).map(s=>({id:s.id||uid(),n:String(s.n||''),a:String(s.a||'0'),d:s.d||ymd(today()),cat:s.cat||'Other'}));
 o.exams=(Array.isArray(st.exams)?st.exams:[]).map(e=>({id:e.id||uid(),c:String(e.c||''),d:e.d||'',t:e.t||'',v:e.v||'',n:e.n||'',topics:Array.isArray(e.topics)?e.topics.filter(t=>t&&t.x).map(t=>({x:String(t.x),done:!!t.done,dd:t.dd||''})):[]}));
 o.done=st.done&&typeof st.done==='object'?st.done:{};o.sd=st.sd&&typeof st.sd==='object'&&!Array.isArray(st.sd)?st.sd:{};
 o.onb=!!st.onb||st.sems.some(m=>Array.isArray(m.c)&&m.c.some(c=>c&&(c.u||c.g)))||num(st.prior&&st.prior.cg)>0||num(st.bud&&st.bud.allow)>0||(Array.isArray(st.exams)&&st.exams.length>0)||(Array.isArray(st.tasks)&&st.tasks.length>0)||(Array.isArray(st.tt)&&st.tt.length>0);o.name=String(st.name||'').slice(0,24);o.ttView=st.ttView==='day'?'day':'week';
 o.tasks=(Array.isArray(st.tasks)?st.tasks:[]).filter(a=>a&&a.ti).map(a=>({id:a.id||uid(),ti:String(a.ti),c:String(a.c||''),p:['High','Medium','Low'].includes(a.p)?a.p:'Medium',d:a.d||'',t:a.t||'',ds:String(a.ds||''),st:['Pending','Ongoing','Completed'].includes(a.st)?a.st:'Pending'}));
 o.tt=(Array.isArray(st.tt)?st.tt:[]).filter(t=>t&&t.c).map(t=>({id:t.id||uid(),c:String(t.c),nm:String(t.nm||''),day:Math.min(6,Math.max(0,parseInt(t.day)||0)),s:t.s||'08:00',e:t.e||'09:00',v:String(t.v||'')}));if(!['uni','poly','custom'].includes(o.scale))o.scale='uni';return fixX(o,st)}
function start(d){
 let st=d&&d.sems?d:null;
 if(!st){try{st=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}}
 S=migrate(st);
 $('pCgpa').value=S.prior.cg;$('pUnits').value=S.prior.u;$('tLeft').value=S.tgt.left;$('tUnits').value=S.tgt.per;$('tCg').value=S.tgt.cg||'';$('sHours').value=S.hours;
 if(num(S.prior.cg)>0)$('priorBox').open=true;$('uName').value=S.name;
 const sc=S.scale;S.scale=sc;setScale(sc);fillBud();renderEx();route();save();
 window.claude?.hot?.snapshot?.(()=>S);
 if(!S.onb&&!hasData())openOnb();
}
try{const h=window.claude?.hot;if(h&&h.ready)h.ready(start);else start(h?.data??null)}catch(e){start(null)}
}
