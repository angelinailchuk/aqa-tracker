{
const CFG=window.APP_CONFIG||{};
const SCALE=['Не знає','Знає визначення','Пояснює з прикладами','Застосовує на практиці'];
const ROLES={admin:'Адмін',mentor:'Ментор',student:'Студент'};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>typeof v==='number'&&isFinite(v)?v:null;
const st={phase:'boot',role:'',email:'',sidSelf:null,cur:null,students:[],scores:{},reviews:[],users:[],canWrite:false,canEdit:false,view:'students',sid:null,block:null,mode:'m',filter:'all',open:null,pb:null,tx:null,apps:[],appSid:'all',appEdit:null,editing:false,arm:null,d:{},ld:{},err:'',timeout:false};
let db=null,auth=null,FV=null,unsubs=[],chain=Promise.resolve(),timer=null;
const dv=(id,def)=>id in st.d?st.d[id]:def;
const today=()=>new Date().toISOString().slice(0,10);
const fd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?`${m[3]}.${m[2]}.${m[1]}`:''};
const fdt=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('uk-UA',{day:'2-digit',month:'2-digit',year:'numeric'})};
const rid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const staff=()=>st.role==='admin'||st.role==='mentor';
const allLoaded=()=>['c','s','sc','r'].every(k=>st.ld[k]);
const blocks=()=>(st.cur&&Array.isArray(st.cur.blocks))?st.cur.blocks:[];
function blockPct(b,sc,k){const n=b.topics.length;if(!n)return 0;const m=(sc&&sc[k])||{};let s=0;for(const t of b.topics){const v=num(m[t.id]);if(v!=null)s+=v}return Math.round(s/(3*n)*100)}
function ratedN(b,sc,k){const m=(sc&&sc[k])||{};return b.topics.filter(t=>num(m[t.id])!=null).length}
function overall(sc,k){const bs=blocks().filter(b=>b.topics.length);if(!bs.length)return 0;return Math.round(bs.reduce((a,b)=>a+blockPct(b,sc,k),0)/bs.length)}
function status(sc){const ps=blocks().filter(b=>b.topics.length).map(b=>blockPct(b,sc,'m'));if(ps.length&&ps.every(p=>p>=70))return['Готовий до співбесіди','p-ok'];if(ps.every(p=>p===0))return['Старт','p-new'];return['Навчається','p-mid']}
function groupT(ts){const m=[];for(const t of ts){const g=t.g||'',l=m[m.length-1];if(!l||l[0]!==g)m.push([g,[]]);m[m.length-1][1].push(t)}return m}
const infoH=t=>`<div class="info">${t.rec?`<p><b>Що вивчити.</b> ${esc(t.rec)}</p>`:''}${t.task?`<p><b>Практика.</b> ${esc(t.task)}</p>`:''}</div>`;
const STG=[['hr','HR'],['tech','Technical'],['mgr','Manager']];
const SST={'':'—',sched:'Записано',pass:'Пройдено',fail:'Відмова'};
const TST={'':'—',got:'Отримано',sent:'Надіслано',pass:'Прийнято',fail:'Не прийнято'};
const RES={'':'В процесі',offer:'Офер',reject:'Відмова',noresp:'Без відповіді',closed:'Закрита'};
const FMT=['Remote','Гібрид','Офіс'];
const fdtm=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(s||'');return m?`${m[3]}.${m[2]}${m[4]?' '+m[4]:''}`:''};
const stOf=(a,k)=>((a.st||{})[k])||{};
const nextIv=a=>STG.filter(([k])=>stOf(a,k).s==='sched').map(([k,l])=>({k,l,d:stOf(a,k).d||''})).sort((x,y)=>String(x.d||'9').localeCompare(String(y.d||'9')))[0]||null;
{const css=document.createElement('style');css.textContent=`.atab{border-collapse:collapse;width:100%;min-width:1060px;font-size:14px}
.atab th{text-align:left;font-size:12px;color:var(--mute);font-weight:600;padding:8px 10px 8px 0;border-bottom:2px solid var(--ink);white-space:nowrap}
.atab td{padding:10px 10px 10px 0;border-bottom:1px solid var(--line);vertical-align:top}
.atab tr.ed>td{background:var(--band);padding:14px}
.co b{display:block;font-size:15px;line-height:1.3}.co span{display:block;color:var(--mute);font-size:13px}.co a{color:var(--acc);font-size:13px}
.chip{display:inline-block;padding:3px 9px;border-radius:99px;font-size:12px;font-weight:600;white-space:nowrap;color:var(--ink)}
.c-sched{background:color-mix(in srgb,var(--acc) 20%,transparent);color:var(--acc)}
.c-pass,.c-offer{background:var(--s3)}.c-fail,.c-reject{background:var(--s0)}.c-got,.c-sent,.c-proc{background:var(--s1)}
.c-none{color:var(--mute);padding-left:0}.c-noresp,.c-closed{background:var(--sn);color:var(--mute)}
.when{display:block;font-size:12px;color:var(--mute);margin-top:4px;white-space:nowrap}
.fb{max-width:240px;white-space:pre-line;color:var(--mute);font-size:13px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px;margin-top:18px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px}.kpi b{display:block;font-size:26px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}.kpi span{font-size:13px;color:var(--mute)}
.upc{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}.upc li{display:flex;gap:6px 12px;flex-wrap:wrap;font-size:15px}.upc time{font-weight:700;min-width:7.5em;font-variant-numeric:tabular-nums}
.aform{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px}.aform .wide{grid-column:1/-1}
.stg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;margin-top:12px}
.stg fieldset{border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0;display:grid;gap:8px;background:var(--card)}.stg legend{font-weight:700;font-size:14px;padding:0 4px}
.atools{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:14px}.atools label{min-width:220px}`;document.head.appendChild(css)}
const anyRated=sc=>blocks().some(b=>ratedN(b,sc,'m')>0);
const lvl=p=>p>=75?3:p>=50?2:p>=25?1:0;
const nameOf=r=>r.byName||r.by||'Ментор';
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',3500)}
function q(fn){chain=chain.then(fn).catch(e=>{const c=e&&e.code;if(c==='permission-denied')toast('Немає прав на цю дію');else toast('Не вдалося зберегти. Спробуйте ще раз.');console.error(e)});return chain}

function hdr(){
  if(st.phase!=='app')return `<nav class="top"><span class="brand">AQA трекер</span></nav>`;
  const v=st.view,links=staff()?`<a href="#students" class="${v==='students'||v==='student'?'on':''}">Студенти</a><a href="#apps" class="${v==='apps'?'on':''}">Співбесіди</a><a href="#program" class="${v==='program'?'on':''}">Програма курсу</a>${st.canEdit?`<a href="#access" class="${v==='access'?'on':''}">Доступ</a>`:''}`:`<a href="#st-${esc(st.sidSelf)}" class="${v==='student'?'on':''}">Мій прогрес</a><a href="#apps-${esc(st.sidSelf)}" class="${v==='apps'?'on':''}">Співбесіди</a><a href="#program" class="${v==='program'?'on':''}">Програма курсу</a>`;
  return `<nav class="top"><span class="brand">AQA трекер</span>${links}<span class="ro">${esc(st.email)}</span><button class="lnk out" data-act="logout">Вийти</button></nav>`}
const legend=()=>`<div class="legend"><span><i class="sw ln"></i>ще не оцінювали</span><span><i class="sw l0"></i>0–24%</span><span><i class="sw l1"></i>25–49%</span><span><i class="sw l2"></i>50–74%</span><span><i class="sw l3"></i>75–100%</span><span>Готовий до співбесіди: кожен блок від 70%</span></div>`;
const engSel=(id,val)=>`<select id="${id}">${['','A1','A2','B1','B2','C1','C2'].map(x=>`<option value="${x}" ${dv(id,val||'')===x?'selected':''}>${x||'—'}</option>`).join('')}</select>`;
const msg=(t,btn)=>`<section class="band"><div class="wrap"><p class="note">${t}</p>${btn||''}</div></section>`;

function vLogin(){return `<section class="band head"><div class="wrap"><h1>AQA трекер прогресу</h1><p class="sub">Увійдіть через Google-акаунт, який ви дали ментору або адміністратору курсу.</p><div class="acts"><button class="btn" data-act="login">Увійти через Google</button></div></div></section>`}
function vDenied(){return `<section class="band head"><div class="wrap"><h1>Немає доступу</h1><p class="sub">Для ${esc(st.email)} доступ ще не налаштовано${st.role==='student'?' (студента не привʼязано до картки)':''}. Попросіть адміністратора курсу додати цю адресу.</p><div class="acts"><button class="btn ghost" data-act="logout">Вийти</button></div></div></section>`}

function vStudents(){
  const bs=blocks(),list=[...st.students].sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'uk'));
  const nT=bs.reduce((a,b)=>a+b.topics.length,0);
  const rows=list.map(s=>{const sc=st.scores[s.id],o=overall(sc,'m'),[t,c]=status(sc);
    return `<tr class="row" data-act="open" data-id="${esc(s.id)}"><td class="nm"><a href="#st-${esc(s.id)}">${esc(s.name||'Без імені')}</a><span class="mini">${[s.english?esc(s.english):'',s.start?'з '+fd(s.start):''].filter(Boolean).join(' · ')}</span></td>${bs.map(b=>{const p=blockPct(b,sc,'m');return ratedN(b,sc,'m')?`<td><span class="cell l${lvl(p)}" title="${esc(b.name)}: ${p}%">${p}</span></td>`:`<td><span class="cell ln" title="${esc(b.name)}: ще не оцінювали">—</span></td>`}).join('')}<td>${anyRated(sc)?`<span class="cell tot l${lvl(o)}">${o}%</span>`:'<span class="cell tot ln">—</span>'}</td><td><span class="pill ${c}">${t}</span></td></tr>`}).join('');
  const form=`<form class="add" data-form="add"><label for="nName">Новий студент<input id="nName" value="${esc(dv('nName',''))}" placeholder="Імʼя та прізвище" autocomplete="off"></label><label for="nStart">Старт<input id="nStart" type="date" value="${esc(dv('nStart',today()))}"></label><label for="nEng">English${engSel('nEng','')}</label><button class="btn">Додати</button></form>`;
  return `<section class="band head"><div class="wrap hrow"><div><h1>Прогрес студентів</h1><p class="sub">${list.length} студ. · ${nT} тем у ${bs.length} блоках · % від максимальної оцінки ментора</p></div>${form}</div></section>
<section class="band"><div class="wrap">${list.length?`<div class="scroll"><table class="matrix"><thead><tr><th>Студент</th>${bs.map(b=>`<th title="${esc(b.name)}">${esc(b.short||b.name)}</th>`).join('')}<th>Разом</th><th>Статус</th></tr></thead><tbody>${rows}</tbody></table></div>${legend()}`:`<p class="note">${allLoaded()?'Ще немає студентів. Додайте першого вище.':'Завантаження…'}</p>`}</div></section>`;
}

function vStudent(){
  const s=st.students.find(x=>x.id===st.sid),S=staff();
  if(!s)return msg(allLoaded()?'Студента не знайдено.':'Завантаження…',S?'<a class="back" href="#students">← Усі студенти</a>':'');
  const bs=blocks(),sc=st.scores[s.id]||{m:{},s:{},c:{}};
  if(!bs.find(b=>b.id===st.block))st.block=bs[0]&&bs[0].id;
  const rv=st.reviews.filter(r=>r.sid===s.id),last=rv[0],o=overall(sc,'m'),os=overall(sc,'s'),[t,c]=status(sc);
  const meta=[s.start?'Старт '+fd(s.start):'',s.english?'English '+esc(s.english):'',last?`Останнє ревʼю ${fdt(last.at)}, ${esc(nameOf(last))}`:'Ревʼю ще не було'].filter(Boolean).join(' · ');
  const edit=st.editing?`<div class="edit"><label for="eName">Імʼя<input id="eName" value="${esc(dv('eName',s.name||''))}"></label><label for="eStart">Старт<input id="eStart" type="date" value="${esc(dv('eStart',s.start||''))}"></label><label for="eEng">English${engSel('eEng',s.english)}</label><label for="eNote" class="wide">Коментар<textarea id="eNote" rows="2">${esc(dv('eNote',s.note||''))}</textarea></label></div><div class="acts"><button class="btn" data-act="esave">Зберегти</button><button class="btn ghost" data-act="edit">Скасувати</button>${st.canEdit?`<button class="btn ${st.arm==='del'?'warn':'ghost'}" data-act="del">${st.arm==='del'?'Точно видалити разом з оцінками?':'Видалити студента'}</button>`:''}</div>`:'';
  const b=bs.find(x=>x.id===st.block),k=S?st.mode:'s',ok=k==='m'?'s':'m',canRate=S||k==='s';
  let ts=b?b.topics:[];
  if(st.filter==='un')ts=ts.filter(x=>num((sc[k]||{})[x.id])==null);
  if(st.filter==='weak')ts=ts.filter(x=>{const v=num((sc.m||{})[x.id]);return v!=null&&v<=1});
  const rows=groupT(ts).map(([g,xs])=>(g?`<h3 class="gh">${esc(g)} <span class="cnt">${xs.length}</span></h3>`:'')+xs.map(x=>{const v=num((sc[k]||{})[x.id]),ov=num((sc[ok]||{})[x.id]),cm=String((sc.c||{})[x.id]||''),op=st.open===x.id;
    return `<div class="trow"><div class="tn">${esc(x.name)}${cm&&!op?`<div class="cm">${esc(cm)}</div>`:''}</div><div class="rate" role="group" aria-label="${esc(x.name)}">${[0,1,2,3].map(n=>`<button class="rb ${v===n?'on l'+n:''}" data-act="rate" data-t="${esc(x.id)}" data-v="${n}" title="${SCALE[n]}" aria-pressed="${v===n}" ${canRate?'':'disabled'}>${n}</button>`).join('')}</div><div class="side"><span>${k==='m'?'Самооцінка':'Ментор'}: ${ov==null?'—':ov}</span>${S?`<button class="lnk" data-act="cmt" data-t="${esc(x.id)}">${cm?'Змінити коментар':'Коментар'}</button>`:''}${x.rec||x.task?`<button class="lnk" data-act="tx" data-t="${esc(x.id)}" aria-expanded="${st.tx===x.id}">${st.tx===x.id?'Сховати завдання':'Завдання'}</button>`:''}</div>${st.tx===x.id?infoH(x):''}${op?`<div class="cedit"><textarea id="c-${esc(x.id)}" rows="2" placeholder="Що підтягнути, посилання на матеріал">${esc(dv('c-'+x.id,cm))}</textarea><div><button class="btn" data-act="csave" data-t="${esc(x.id)}">Зберегти</button><button class="btn ghost" data-act="ccancel">Скасувати</button></div></div>`:''}</div>`}).join('')).join('');
  const ctrl=S?`<div class="seg" role="group" aria-label="Хто оцінює"><button data-act="mode" data-v="m" class="${k==='m'?'on':''}">Оцінка ментора</button><button data-act="mode" data-v="s" class="${k==='s'?'on':''}">Самооцінка</button></div>`:'<span class="sm">Ваша самооцінка. Оцінку ментора видно праворуч.</span>';
  return `<section class="band head"><div class="wrap">${S?'<a class="back" href="#students">← Усі студенти</a>':''}<div class="hrow"><div><h1>${esc(s.name||'Без імені')}</h1><p class="sub">${meta}</p>${s.note&&!st.editing?`<p class="sub">${esc(s.note)}</p>`:''}<a class="lnk" href="#apps-${esc(s.id)}">${(()=>{const L=st.apps.filter(a=>a.sid===s.id),n=L.reduce((t,a)=>t+STG.filter(([k])=>['pass','fail'].includes(stOf(a,k).s)).length,0),w=L.filter(nextIv).length;return `Відгуків: ${L.length} · співбесід: ${n}${w?` · записано: ${w}`:''}`})()}</a>${S&&!st.editing?`<button class="lnk" data-act="edit">Редагувати дані</button>`:''}</div><div class="score"><span class="bign">${o}%</span><div><span class="pill ${c}">${t}</span><div class="sm">самооцінка ${os}%</div></div></div></div>${edit}</div></section>
<section class="band"><div class="wrap"><div class="bars">${bs.map(x=>{const p=blockPct(x,sc,'m'),ps=blockPct(x,sc,'s');return `<button class="bar ${x.id===st.block?'on':''}" data-act="block" data-id="${esc(x.id)}"><span class="bn">${esc(x.name)}</span><span class="track"><span class="fm l${lvl(p)}" style="width:${p}%"></span><span class="fs" style="width:${ps}%"></span></span><span class="pv">${p}%</span><span class="cnt">${ratedN(x,sc,'m')}/${x.topics.length} тем</span></button>`}).join('')}</div><div class="legend"><span><i class="sw" style="background:linear-gradient(90deg,var(--s0),var(--s1),var(--s2),var(--s3))"></i>Оцінка ментора, колір за рівнем</span><span><i class="sw" style="background:var(--acc);height:5px"></i>Самооцінка</span><span>Натисніть на блок, щоб побачити теми</span></div></div></section>
<section class="band" style="padding-top:0"><div class="wrap sgrid"><div><h2>${b?esc(b.name):''}</h2><div class="ctrl">${ctrl}<div class="seg" role="group" aria-label="Фільтр"><button data-act="filter" data-v="all" class="${st.filter==='all'?'on':''}">Усі</button><button data-act="filter" data-v="un" class="${st.filter==='un'?'on':''}">Неоцінені</button><button data-act="filter" data-v="weak" class="${st.filter==='weak'?'on':''}">Слабкі 0–1</button></div></div><p class="scale">0 не знає · 1 знає визначення · 2 пояснює з прикладами · 3 застосовує на практиці. Повторне натискання знімає оцінку.</p>${rows||'<p class="note">У цьому фільтрі тем немає.</p>'}</div>
<aside class="panel"><h2>Ревʼю</h2>${S?`<label for="rvText">Підсумок зустрічі</label><textarea id="rvText" rows="4" placeholder="Що вже добре, що підтягнути, які теми далі">${esc(dv('rvText',''))}</textarea><button class="btn" data-act="rvsave">Зберегти ревʼю · ${o}%</button>`:''}<ol class="rvl">${rv.map(r=>`<li><div class="rvh"><b>${fdt(r.at)}</b><span>${esc(nameOf(r))}</span><span class="pv">${num(r.pct)??'—'}%</span></div><p>${esc(r.text)}</p>${st.canEdit?`<button class="lnk" data-act="rvdel" data-t="${esc(r.id)}">${st.arm==='rvdel'+r.id?'Точно видалити?':'Видалити'}</button>`:''}</li>`).join('')||'<li class="sm">Ревʼю ще не було.</li>'}</ol></aside></div></section>`;
}

function vProgram(){
  const bs=blocks(),tot=bs.reduce((a,b)=>a+b.topics.length,0),sel=bs.find(b=>b.id===st.pb);
  const n=bs.length,cols=n<=5?Math.max(n,1):([5,6,4,3].find(c=>n%c===0)||Math.min(6,Math.ceil(n/2)));
  const grid=`<div class="pgrid" style="--c:${cols}">${bs.map(b=>`<button class="pcard ${b.id===st.pb?'on':''}" data-act="pblock" data-id="${esc(b.id)}" aria-expanded="${b.id===st.pb}" aria-controls="pdetail"><span class="pn">${esc(b.name)}</span><span class="pc">${b.topics.length}</span><span class="cnt">тем</span></button>`).join('')}</div>`;
  const item=(t,i)=>{const has=t.rec||t.task,op=st.tx===t.id;const inner=`<span class="no">${i}</span><span class="ptn">${esc(t.name)}</span>${has?`<span class="tk">${op?'Сховати':'Завдання'}</span>`:'<span></span>'}`;
    return `<li>${has?`<button class="pt" data-act="tx" data-t="${esc(t.id)}" aria-expanded="${op}">${inner}</button>${op?infoH(t):''}`:`<div class="pt">${inner}</div>`}</li>`};
  const detail=b=>{let i=0;return `<div id="pdetail" class="panel"><div class="bh"><h2>${esc(b.name)}</h2><span class="cnt">${b.topics.length} тем</span><button class="x" data-act="pblock" data-id="${esc(b.id)}">Згорнути</button></div><div class="grps">${groupT(b.topics).map(([g,ts])=>`<section class="grp">${g?`<h3>${esc(g)} <span class="cnt">${ts.length}</span></h3>`:''}<ol class="pl">${ts.map(t=>item(t,++i)).join('')}</ol></section>`).join('')||'<p class="sm">У блоці ще немає тем.</p>'}</div></div>`};
  return `<section class="band head"><div class="wrap"><h1>Програма курсу</h1><p class="sub">${tot} тем у ${bs.length} блоках · натисніть на тему з позначкою «Завдання», щоб побачити рекомендації та практику</p></div></section>
<section class="band"><div class="wrap">${grid}${sel?detail(sel):'<p class="scale" style="margin-top:14px">Натисніть на блок, щоб побачити теми всередині.</p>'}</div></section>`;
}

function appEditor(a,isNew){
  const v=(id,def)=>esc(dv(id,def??''));
  const sel=(id,map,cur)=>`<select id="${id}">${Object.entries(map).map(([k,l])=>`<option value="${k}" ${dv(id,cur||'')===k?'selected':''}>${l}</option>`).join('')}</select>`;
  const studs=staff()&&isNew?`<label for="aSid">Студент<select id="aSid">${[...st.students].sort((x,y)=>String(x.name).localeCompare(String(y.name),'uk')).map(s=>`<option value="${esc(s.id)}" ${dv('aSid',st.appSid!=='all'?st.appSid:'')===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`:'';
  return `<div class="aform">${studs}<label for="aCo">Компанія<input id="aCo" value="${v('aCo',a.company)}" placeholder="Назва компанії"></label><label for="aPos">Позиція<input id="aPos" value="${v('aPos',a.position)}" placeholder="Junior QA Automation"></label><label for="aFmt">Формат<select id="aFmt">${['',...FMT].map(f=>`<option value="${f}" ${dv('aFmt',a.format||'')===f?'selected':''}>${f||'—'}</option>`).join('')}</select></label><label for="aDate">Дата подачі<input id="aDate" type="date" value="${v('aDate',a.applied||(isNew?today():''))}"></label><label for="aSrc">Джерело<input id="aSrc" value="${v('aSrc',a.source)}" placeholder="Djinni, DOU, LinkedIn"></label><label for="aLink">Посилання на вакансію<input id="aLink" type="url" value="${v('aLink',a.link)}" placeholder="https://"></label><label for="aSal">Зарплата / вилка<input id="aSal" value="${v('aSal',a.salary)}" placeholder="1500–1800 $"></label><label for="aRes">Результат${sel('aRes',RES,a.result)}</label></div>
<div class="stg">${STG.map(([k,l])=>`<fieldset><legend>${l}</legend><label for="s_${k}">Статус${sel('s_'+k,SST,stOf(a,k).s)}</label><label for="d_${k}">Дата й час<input id="d_${k}" type="datetime-local" value="${v('d_'+k,stOf(a,k).d)}"></label></fieldset>`).join('')}<fieldset><legend>Тестове завдання</legend><label for="aTest">Статус${sel('aTest',TST,a.test)}</label></fieldset></div>
<div class="aform" style="margin-top:12px"><label for="aFb" class="wide">Фідбек<textarea id="aFb" rows="2" placeholder="Що сказали, на чому зрізався">${v('aFb',a.feedback)}</textarea></label><label for="aNote" class="wide">Нотатки<textarea id="aNote" rows="2" placeholder="Стек, яке CV відправлено, контакти">${v('aNote',a.notes)}</textarea></label></div>
<div class="acts"><button class="btn" data-act="asave" data-t="${esc(isNew?'new':a.id)}">Зберегти</button><button class="btn ghost" data-act="acancel">Скасувати</button>${!isNew?`<button class="btn ${st.arm==='adel'+a.id?'warn':'ghost'}" data-act="adel" data-t="${esc(a.id)}">${st.arm==='adel'+a.id?'Точно видалити?':'Видалити'}</button>`:''}</div>`;
}
function vApps(){
  const S=staff(),sid=S?st.appSid:st.sidSelf,all=S&&sid==='all';
  const sName=id=>{const s=st.students.find(x=>x.id===id);return s?s.name:'—'};
  const list=st.apps.filter(a=>all||a.sid===sid).sort((x,y)=>String(y.applied||'').localeCompare(String(x.applied||''))||String(y.created||'').localeCompare(String(x.created||'')));
  const reached=k=>list.filter(a=>stOf(a,k).s).length;
  const held=list.reduce((t,a)=>t+STG.filter(([k])=>['pass','fail'].includes(stOf(a,k).s)).length,0);const kp=[['Відгуків подано',list.length],['Співбесід проведено',held],['HR',reached('hr')],['Technical',reached('tech')],['Manager',reached('mgr')],['Записано зараз',list.filter(nextIv).length],['Офери',list.filter(a=>a.result==='offer').length],['Відмови',list.filter(a=>a.result==='reject'||STG.some(([k])=>stOf(a,k).s==='fail')).length]];
  const now=new Date(Date.now()-864e5).toISOString().slice(0,16);
  const up=list.map(a=>({a,n:nextIv(a)})).filter(x=>x.n&&(!x.n.d||x.n.d>=now)).sort((x,y)=>String(x.n.d||'9').localeCompare(String(y.n.d||'9')));
  const chip=(cls,t)=>`<span class="chip c-${cls}">${t}</span>`;
  const stageCell=(a,k)=>{const o=stOf(a,k);return o.s?`${chip(o.s,SST[o.s])}${o.d?`<span class="when">${fdtm(o.d)}</span>`:''}`:chip('none','—')};
  const head=`<tr>${all?'<th>Студент</th>':''}<th>Компанія / позиція</th><th>Подано</th><th>Записана співбесіда</th>${STG.map(([,l])=>`<th>${l}</th>`).join('')}<th>Тестове</th><th>Результат</th><th>Фідбек</th><th></th></tr>`;
  const cols=all?11:10;
  const rows=list.map(a=>{const n=nextIv(a),ed=st.appEdit===a.id;
    return `<tr>${all?`<td><a class="lnk" href="#apps-${esc(a.sid)}">${esc(sName(a.sid))}</a></td>`:''}<td class="co"><b>${esc(a.company||'—')}</b><span>${esc(a.position||'')}</span><span>${[esc(a.format||''),esc(a.source||''),esc(a.salary||'')].filter(Boolean).join(' · ')}</span>${/^https:\/\//.test(a.link||'')?`<a href="${esc(a.link)}" target="_blank" rel="noopener">вакансія ↗</a>`:''}</td><td>${fd(a.applied)||'—'}</td><td>${n?`${chip('sched','Так · '+n.l)}${n.d?`<span class="when">${fdtm(n.d)}</span>`:''}`:chip('none','Ні')}</td>${STG.map(([k])=>`<td>${stageCell(a,k)}</td>`).join('')}<td>${a.test?chip(a.test,TST[a.test]):chip('none','—')}</td><td>${chip(a.result||'proc',RES[a.result||''])}</td><td><div class="fb">${esc(a.feedback||'')}</div></td><td><button class="lnk" data-act="aedit" data-t="${esc(a.id)}">${ed?'Згорнути':'Редагувати'}</button></td></tr>${ed?`<tr class="ed"><td colspan="${cols}">${appEditor(a,false)}</td></tr>`:''}`}).join('');
  const filter=S?`<div class="atools"><label for="appSid">Студент<select id="appSid" data-act-change="appsid"><option value="all" ${all?'selected':''}>Усі студенти</option>${[...st.students].sort((x,y)=>String(x.name).localeCompare(String(y.name),'uk')).map(s=>`<option value="${esc(s.id)}" ${sid===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>${!all?`<a class="lnk" href="#st-${esc(sid)}">Картка студента →</a>`:''}</div>`:'';
  const title=all?'Співбесіди студентів':(S?'Співбесіди: '+esc(sName(sid)):'Мої співбесіди');
  return `<section class="band head"><div class="wrap">${filter}<div class="hrow"><div><h1>${title}</h1><p class="sub">Кожна компанія проходить три етапи: HR, Technical, Manager. «Записана співбесіда» показує найближчий запланований етап.</p></div><button class="btn" data-act="anew">Додати компанію</button></div><div class="kpis">${kp.map(([l,n])=>`<div class="kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>${up.length?`<h2 style="margin-top:22px">Найближчі співбесіди</h2><ul class="upc">${up.map(({a,n})=>`<li><time>${n.d?fdtm(n.d):'дата не вказана'}</time><span><b>${esc(a.company||'—')}</b> · ${n.l}${all?' · '+esc(sName(a.sid)):''}</span></li>`).join('')}</ul>`:''}</div></section>
<section class="band"><div class="wrap">${st.appEdit==='new'?`<div class="panel" style="margin-bottom:18px"><h2>Нова компанія</h2>${appEditor({},true)}</div>`:''}${list.length?`<div class="scroll"><table class="atab"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`:`<p class="note">${st.ld.a?'Ще немає жодної компанії. Натисніть «Додати компанію».':'Завантаження…'}</p>`}</div></section>`;
}
function vAccess(){
  const owner=String(CFG.ownerEmail||'').toLowerCase();
  const us=[...st.users].sort((a,b)=>(a.role+a.id).localeCompare(b.role+b.id));
  const sName=id=>{const s=st.students.find(x=>x.id===id);return s?s.name:''};
  const opts=[...st.students].sort((a,b)=>String(a.name).localeCompare(String(b.name),'uk')).map(s=>`<option value="${esc(s.id)}" ${dv('uSid','')===s.id?'selected':''}>${esc(s.name)}</option>`).join('');
  const rows=`<tr><td>${esc(owner)}</td><td>Адмін (власник)</td><td></td><td></td></tr>`+us.filter(u=>u.id!==owner).map(u=>`<tr><td>${esc(u.id)}</td><td>${esc(ROLES[u.role]||u.role)}</td><td>${u.role==='student'?esc(sName(u.sid)||'не знайдено'):''}</td><td><button class="x ${st.arm==='udel'+u.id?'arm':''}" data-act="udel" data-t="${esc(u.id)}">${st.arm==='udel'+u.id?'Забрати доступ?':'Забрати доступ'}</button></td></tr>`).join('');
  const imp=!st.cur?`<div class="panel" style="margin-bottom:20px"><h2>База порожня</h2><p class="sub">Оберіть файл seed.json, щоб завантажити програму курсу, студентів і оцінки.</p><div class="acts"><input type="file" id="seedFile" accept=".json,application/json"><button class="btn" data-act="import">Імпортувати</button></div></div>`:'';
  return `<section class="band head"><div class="wrap hrow"><div><h1>Доступ</h1><p class="sub">Хто може входити в трекер. Ментор оцінює всіх і пише ревʼю, студент бачить лише свою картку і ставить самооцінку.</p></div><form class="add" data-form="user"><label for="uEmail">Google email<input id="uEmail" type="email" value="${esc(dv('uEmail',''))}" placeholder="name@gmail.com" autocomplete="off"></label><label for="uRole">Роль<select id="uRole">${['mentor','student','admin'].map(r=>`<option value="${r}" ${dv('uRole','mentor')===r?'selected':''}>${ROLES[r]}</option>`).join('')}</select></label><label for="uSid">Картка студента<select id="uSid"><option value="">—</option>${opts}</select></label><button class="btn">Надати доступ</button></form></div></section>
<section class="band"><div class="wrap">${imp}<div class="scroll"><table class="utab stack"><thead><tr><th>Email</th><th>Роль</th><th>Студент</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div></section>`;
}

function render(){
  const a=document.activeElement,aid=a&&a.id;let ss=null,se=null;try{ss=a.selectionStart;se=a.selectionEnd}catch(_){}
  let body;
  if(st.err)body=msg(esc(st.err));
  else if(st.phase==='boot'||st.phase==='loading')body=msg('Завантаження…');
  else if(st.phase==='login')body=vLogin();
  else if(st.phase==='denied')body=vDenied();
  else if(st.view==='access'&&st.canEdit)body=vAccess();
  else if(!st.cur)body=msg(st.timeout?'Дані поки недоступні. Перевірте зʼєднання.':st.ld.c?(st.canEdit?'Програму курсу ще не імпортовано. Відкрийте вкладку «Доступ».':'Програму курсу ще не додано.'):'Завантаження…');
  else if(st.view==='program')body=vProgram();
  else if(st.view==='apps')body=vApps();
  else if(st.view==='student')body=vStudent();
  else body=vStudents();
  $('#app').innerHTML=hdr()+body;
  if(aid){const e=document.getElementById(aid);if(e){e.focus({preventScroll:true});try{if(ss!=null)e.setSelectionRange(ss,se)}catch(_){}}}
}

function route(){const h=location.hash.slice(1);st.editing=false;st.arm=null;st.open=null;st.tx=null;
  if(st.phase==='app'&&!staff()&&h!=='program'&&h!=='st-'+st.sidSelf&&h!=='apps-'+st.sidSelf){location.hash=h==='apps'?'apps-'+st.sidSelf:'st-'+st.sidSelf;return}
  st.appEdit=null;
  if(h==='program')st.view='program';
  else if(h==='access')st.view='access';
  else if(h==='apps'||h.startsWith('apps-')){st.view='apps';st.appSid=h==='apps'?'all':h.slice(5)}
  else if(h.startsWith('st-')){st.view='student';const id=h.slice(3);if(st.sid!==id){st.sid=id;st.block=null;st.filter='all';delete st.d.rvText}}
  else st.view='students';
  render();window.scrollTo(0,0)}

const scoreRef=sid=>db.collection('scores').doc(sid);
function rate(tid,v){const sid=st.sid,k=staff()?st.mode:'s',had=!!st.scores[sid];
  const cur=num(((st.scores[sid]||{})[k]||{})[tid]),nv=cur===v?null:v;
  q(()=>had?scoreRef(sid).update({[k+'.'+tid]:nv===null?FV.delete():nv}):scoreRef(sid).set({m:{},s:{},c:{},[k]:nv===null?{}:{[tid]:nv}}))}
function saveC(tid){const e=document.getElementById('c-'+tid);const v=e?e.value.trim():'';const sid=st.sid,had=!!st.scores[sid];
  delete st.d['c-'+tid];st.open=null;render();
  q(()=>had?scoreRef(sid).update({['c.'+tid]:v?v:FV.delete()}):scoreRef(sid).set({m:{},s:{},c:v?{[tid]:v}:{}}))}
function saveRv(){const e=$('#rvText'),text=e?e.value.trim():'';if(!text){toast('Напишіть підсумок ревʼю');return}
  const sc=st.scores[st.sid],u=auth.currentUser,data={sid:st.sid,at:new Date().toISOString(),by:st.email,byName:(u&&u.displayName)||st.email,text,pct:overall(sc,'m'),blocks:Object.fromEntries(blocks().map(b=>[b.id,blockPct(b,sc,'m')]))};
  delete st.d.rvText;e.value='';q(()=>db.collection('reviews').add(data))}
function addStudent(){const name=($('#nName').value||'').trim();if(!name){toast('Вкажіть імʼя студента');return}
  const id=rid('s'),data={name,start:$('#nStart').value||'',english:$('#nEng').value||'',note:'',created:new Date().toISOString()};
  ['nName','nStart','nEng'].forEach(k=>delete st.d[k]);$('#nName').value='';
  q(async()=>{await db.collection('students').doc(id).set(data);await scoreRef(id).set({m:{},s:{},c:{}})})}
function saveEdit(){const s=st.students.find(x=>x.id===st.sid);if(!s)return;const name=$('#eName').value.trim()||s.name;
  const data={name,start:$('#eStart').value||'',english:$('#eEng').value||'',note:$('#eNote').value.trim()};
  ['eName','eStart','eEng','eNote'].forEach(k=>delete st.d[k]);st.editing=false;render();q(()=>db.collection('students').doc(s.id).update(data))}
function delStudent(){const id=st.sid,rv=st.reviews.filter(r=>r.sid===id).map(r=>r.id);location.hash='students';
  q(async()=>{const b=db.batch();b.delete(db.collection('students').doc(id));b.delete(scoreRef(id));rv.forEach(r=>b.delete(db.collection('reviews').doc(r)));await b.commit()})}
function addUser(){const email=($('#uEmail').value||'').trim().toLowerCase(),role=$('#uRole').value,sid=$('#uSid').value;
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){toast('Вкажіть коректний email');return}
  if(role==='student'&&!sid){toast('Для студента оберіть його картку');return}
  ['uEmail','uSid'].forEach(k=>delete st.d[k]);$('#uEmail').value='';
  q(()=>db.collection('users').doc(email).set(role==='student'?{role,sid}:{role}))}
const AF=['aCo','aPos','aFmt','aDate','aSrc','aLink','aSal','aRes','aTest','aFb','aNote','aSid',...STG.flatMap(([k])=>['s_'+k,'d_'+k])];
function clearAF(){AF.forEach(k=>delete st.d[k])}
function saveApp(id){const g=k=>{const e=document.getElementById(k);return e?String(e.value||'').trim():''};
  const company=g('aCo');if(!company){toast('Вкажіть компанію');return}
  const link=g('aLink');if(link&&!/^https:\/\//.test(link)){toast('Посилання має починатися з https://');return}
  const data={company,position:g('aPos'),format:g('aFmt'),applied:g('aDate'),source:g('aSrc'),link,salary:g('aSal'),result:g('aRes'),test:g('aTest'),feedback:g('aFb'),notes:g('aNote'),st:Object.fromEntries(STG.map(([k])=>[k,{s:g('s_'+k),d:g('d_'+k)}])),updated:new Date().toISOString()};
  clearAF();st.appEdit=null;
  if(id==='new'){const sid=staff()?(g('aSid')||(st.appSid!=='all'?st.appSid:'')):st.sidSelf;if(!sid){toast('Оберіть студента');return}
    data.sid=sid;data.created=new Date().toISOString();data.by=st.email;render();q(()=>db.collection('applications').add(data))}
  else{render();q(()=>db.collection('applications').doc(id).update(data))}}
async function importSeed(){const f=$('#seedFile')&&$('#seedFile').files[0];if(!f){toast('Оберіть файл seed.json');return}
  try{const d=JSON.parse(await f.text());if(!d.curriculum||!Array.isArray(d.curriculum.blocks))throw new Error('format');
    const b=db.batch();b.set(db.doc('meta/curriculum'),d.curriculum);
    (d.students||[]).forEach(s=>b.set(db.collection('students').doc(s.id),s.data));
    (d.scores||[]).forEach(s=>b.set(scoreRef(s.id),s.data));
    (d.reviews||[]).forEach(s=>b.set(db.collection('reviews').doc(s.id),s.data));
    await b.commit();toast('Дані імпортовано')}catch(e){console.error(e);toast(e&&e.code==='permission-denied'?'Немає прав на імпорт':'Не вдалося прочитати файл')}}

document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,t=el.dataset.t;
  if(a==='del'||a==='udel'||a==='rvdel'||a==='adel'){const key=a==='del'?'del':a+t;if(st.arm!==key){st.arm=key;render();return}st.arm=null;
    if(a==='del')return delStudent();
    if(a==='udel')return q(()=>db.collection('users').doc(t).delete());
    if(a==='adel'){st.appEdit=null;clearAF();return q(()=>db.collection('applications').doc(t).delete())}
    return q(()=>db.collection('reviews').doc(t).delete())}
  st.arm=null;
  switch(a){
  case 'login':auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(err=>{if(err&&err.code!=='auth/popup-closed-by-user')toast('Не вдалося увійти: '+(err.code||''))});break;
  case 'logout':auth.signOut();location.hash='';break;
  case 'open':if(e.target.closest('a'))return;location.hash='st-'+el.dataset.id;break;
  case 'tx':st.tx=st.tx===t?null:t;render();break;
  case 'block':st.block=el.dataset.id;st.open=null;render();break;
  case 'pblock':st.pb=st.pb===el.dataset.id?null:el.dataset.id;render();if(st.pb){const d=document.getElementById('pdetail');if(d)d.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}break;
  case 'mode':st.mode=el.dataset.v;render();break;
  case 'filter':st.filter=el.dataset.v;render();break;
  case 'rate':rate(t,+el.dataset.v);break;
  case 'cmt':st.open=t;render();{const x=document.getElementById('c-'+t);if(x)x.focus()}break;
  case 'ccancel':delete st.d['c-'+st.open];st.open=null;render();break;
  case 'csave':saveC(t);break;
  case 'rvsave':saveRv();break;
  case 'edit':st.editing=!st.editing;['eName','eStart','eEng','eNote'].forEach(k=>delete st.d[k]);render();break;
  case 'esave':saveEdit();break;
  case 'import':importSeed();break;
  case 'anew':clearAF();st.appEdit=st.appEdit==='new'?null:'new';render();break;
  case 'aedit':clearAF();st.appEdit=st.appEdit===t?null:t;render();break;
  case 'acancel':clearAF();st.appEdit=null;render();break;
  case 'asave':saveApp(t);break;
  }});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.dataset.form;if(f==='add')addStudent();if(f==='user')addUser()});
document.addEventListener('input',e=>{if(e.target.id)st.d[e.target.id]=e.target.value});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='appSid'){location.hash=el.value==='all'?'apps':'apps-'+el.value;return}if(el.id&&el.tagName==='SELECT')st.d[el.id]=el.value});

function loaded(k,snap){st.ld[k]=1;if(allLoaded()&&!snap.metadata.fromCache){clearTimeout(timer);st.timeout=false}render()}
function fail(e){console.error(e);st.err=e&&e.code==='permission-denied'?'Немає прав на перегляд цих даних. Зверніться до адміністратора курсу.':'Не вдалося завантажити дані. Оновіть сторінку пізніше.';render()}
function subscribe(){
  const on=(ref,fn,k)=>unsubs.push(ref.onSnapshot(s=>{fn(s);if(k)loaded(k,s);else render()},fail));
  const docs=s=>s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));
  const byAt=a=>a.sort((x,y)=>String(y.at).localeCompare(String(x.at)));
  on(db.doc('meta/curriculum'),s=>{st.cur=s.exists?s.data():null},'c');
  if(staff()){
    on(db.collection('students'),s=>{st.students=docs(s)},'s');
    on(db.collection('scores'),s=>{const o={};s.docs.forEach(d=>{o[d.id]=d.data()});st.scores=o},'sc');
    on(db.collection('reviews'),s=>{st.reviews=byAt(docs(s))},'r');
    if(st.canEdit)on(db.collection('users'),s=>{st.users=docs(s)});
    on(db.collection('applications'),s=>{st.apps=docs(s);st.ld.a=1});
  }else{
    const sid=st.sidSelf;
    on(db.collection('students').doc(sid),s=>{st.students=s.exists?[Object.assign({},s.data(),{id:s.id})]:[]},'s');
    on(scoreRef(sid),s=>{st.scores=s.exists?{[sid]:s.data()}:{}},'sc');
    on(db.collection('reviews').where('sid','==',sid),s=>{st.reviews=byAt(docs(s))},'r');
    on(db.collection('applications').where('sid','==',sid),s=>{st.apps=docs(s);st.ld.a=1});
  }
  timer=setTimeout(()=>{if(!allLoaded()){st.timeout=true;render()}},10000);
}

addEventListener('hashchange',route);
const fb=CFG.firebase||{};
if(!window.firebase||!fb.apiKey||/ВСТАВТЕ|YOUR_/i.test(fb.apiKey)||!CFG.ownerEmail||/ВАШ_EMAIL/i.test(CFG.ownerEmail)){st.err='Застосунок ще не налаштовано: заповніть config.js за інструкцією в README.';render()}
else{
  firebase.initializeApp(fb);auth=firebase.auth();db=firebase.firestore();FV=firebase.firestore.FieldValue;
  auth.onAuthStateChanged(async u=>{
    unsubs.forEach(f=>f());unsubs=[];clearTimeout(timer);
    Object.assign(st,{role:'',sidSelf:null,cur:null,students:[],scores:{},reviews:[],users:[],apps:[],appEdit:null,ld:{},err:'',timeout:false,d:{}});
    if(!u){st.phase='login';render();return}
    st.email=String(u.email||'').toLowerCase();st.phase='loading';render();
    const owner=st.email===String(CFG.ownerEmail).toLowerCase();
    let r=null;try{const d=await db.collection('users').doc(st.email).get();r=d.exists?d.data():null}catch(e){console.error(e)}
    st.role=owner?'admin':(r&&ROLES[r.role]?r.role:'');st.sidSelf=r&&r.sid||null;
    if(!st.role||(st.role==='student'&&!st.sidSelf)){st.phase='denied';render();return}
    st.canWrite=staff();st.canEdit=st.role==='admin';st.mode='m';st.phase='app';
    if(!staff()){st.view='student';st.sid=st.sidSelf}
    subscribe();route();
  });
}
}
