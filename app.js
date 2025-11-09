// Mobile King v2.5 (full)
const $ = (q) => document.querySelector(q);
const $$ = (q) => Array.from(document.querySelectorAll(q));
const DB_KEY = 'mk_db_v2_5_full';

const state = {
  days: [], // {id,date,opening,openingNotes,closeNotes,closedTotal,entries:[{id,type,title,amount,cost,createdAt,highlight}],cashTakenEntries:[{id,partner,amount,note,createdAt,highlight}], charges:[{id,desc,amount,date,createdAt,highlight}]}
  selectedDayId: null
};

function load(){ try{ const raw=localStorage.getItem(DB_KEY); if(raw) Object.assign(state, JSON.parse(raw)); }catch(e){ console.error(e); } }
function save(){ localStorage.setItem(DB_KEY, JSON.stringify(state)); render(); }
const fmtRs=(n)=>`Rs ${Number(n||0).toLocaleString('en-LK',{maximumFractionDigits:0})}`;
const isoDate=(d)=>{ const x=new Date(d); x.setMinutes(x.getMinutes()-x.getTimezoneOffset()); return x.toISOString().slice(0,10); };
function groupByWeek(days){ const m=new Map(); for(const d of days){ const dt=new Date(d.date+'T00:00:00'); const day=(dt.getDay()+6)%7; dt.setDate(dt.getDate()-day); const key=isoDate(dt); if(!m.has(key)) m.set(key,[]); m.get(key).push(d);} return Array.from(m.entries()).sort(([a],[b])=>a<b?1:-1); }
function latestDay(){ return [...state.days].sort((a,b)=>a.date<b.date?1:-1)[0] || null; }

function switchTab(pageId){ $$('.page').forEach(p=>p.classList.remove('active')); $('#'+pageId).classList.add('active'); $$('.tab').forEach(t=>t.classList.remove('active')); $$('.tab').find(t=>t.dataset.page===pageId)?.classList.add('active'); $('.title .subtitle').textContent={pageDays:'Days',pageSales:'Day',pagePartners:'Partners',pageAnalysis:'Analyse'}[pageId]; }
$$('.tab').forEach(btn=>btn.addEventListener('click',()=>switchTab(btn.dataset.page)));

// Days page
function renderDays(){
  const container=$('#daysList'); container.innerHTML='';
  const daysSorted=[...state.days].sort((a,b)=>a.date<b.date?1:-1);
  const weeks=groupByWeek(daysSorted);
  weeks.forEach(([wk,items],idx)=>{
    if(idx>0){ const sep=document.createElement('div'); sep.className='week-sep'; container.appendChild(sep); }
    items.forEach(day=>{
      const card=document.createElement('div'); card.className='card day';
      const info=document.createElement('div'); info.className='day-info';
      const d=new Date(day.date+'T00:00:00'); const weekday=d.toLocaleDateString(undefined,{weekday:'short'}); const dateTxt=d.toLocaleDateString(undefined,{month:'short',day:'2-digit'});
      const h4=document.createElement('h4'); h4.textContent=`${weekday}, ${dateTxt}`;
      const meta=document.createElement('div'); meta.className='meta'; meta.textContent=`Opening: ${fmtRs(day.opening)}${day.closedTotal?` • Closed: ${fmtRs(day.closedTotal)}`:''}`;
      info.appendChild(h4); info.appendChild(meta);
      const actions=document.createElement('div'); actions.className='row';
      const openBtn=document.createElement('button'); openBtn.className='btn btn-primary'; openBtn.textContent='Open'; openBtn.addEventListener('click',()=>openDay(day.id));
      const delBtn=document.createElement('button'); delBtn.className='btn btn-danger'; delBtn.textContent='Delete'; delBtn.addEventListener('click',()=>confirmDeleteDay(day));
      actions.appendChild(openBtn); actions.appendChild(delBtn);
      card.appendChild(info); card.appendChild(actions);
      container.appendChild(card);
    });
  });
  if(!state.days.length){ const empty=document.createElement('div'); empty.className='card'; empty.textContent='No days yet. Create your first day.'; container.appendChild(empty); }
}
function confirmDeleteDay(day){ showConfirm('Delete Day',`Delete "${new Date(day.date+'T00:00:00').toDateString()}"?`,()=>{ state.days=state.days.filter(d=>d.id!==day.id); if(state.selectedDayId===day.id) state.selectedDayId=null; save(); }); }
function openDay(id){ state.selectedDayId=id; save(); updateSalesPage(); switchTab('pageSales'); }

// New Day with duplicate prevention
$('#btnNewDay').addEventListener('click',()=>{ $('#ndDate').value=isoDate(new Date()); ['open20','open50','open100','open500','open1000','open5000'].forEach(id=>$('#'+id).value=0); updateOpenTotal(); $('#modalBackdrop').classList.remove('hidden'); $('#newDayModal').classList.remove('hidden'); });
$('#closeModal').addEventListener('click',()=>{ $('#modalBackdrop').classList.add('hidden'); $('#newDayModal').classList.add('hidden'); });
$('#modalBackdrop').addEventListener('click',()=>{ $('#modalBackdrop').classList.add('hidden'); $('#newDayModal').classList.add('hidden'); });
['open20','open50','open100','open500','open1000','open5000'].forEach(id=>$('#'+id).addEventListener('input',updateOpenTotal));
function updateOpenTotal(){ const v=(id,den)=>Number($('#'+id).value||0)*den; const total=v('open20',20)+v('open50',50)+v('open100',100)+v('open500',500)+v('open1000',1000)+v('open5000',5000); $('#openTotal').textContent=fmtRs(total); }
$('#newDayForm').addEventListener('submit',(e)=>{ e.preventDefault();
  if(!ensureOnline()) return; const date=$('#ndDate').value; if(state.days.some(d=>d.date===date)){ showInfo('A day already exists for this date.'); return; } const notes={20:Number($('#open20').value||0),50:Number($('#open50').value||0),100:Number($('#open100').value||0),500:Number($('#open500').value||0),1000:Number($('#open1000').value||0),5000:Number($('#open5000').value||0)}; const opening=20*notes[20]+50*notes[50]+100*notes[100]+500*notes[500]+1000*notes[1000]+5000*notes[5000]; const day={id:crypto.randomUUID(),date,opening,openingNotes:notes,closeNotes:{20:0,50:0,100:0,500:0,1000:0,5000:0},closedTotal:0,entries:[],cashTakenEntries:[],charges:[]}; state.days.push(day); $('#modalBackdrop').classList.add('hidden'); $('#newDayModal').classList.add('hidden'); save(); });

// Confirm & Info modals
const cBackdrop=$('#confirmBackdrop'), cModal=$('#confirmModal'); let confirmOkCb=null;
function showConfirm(title,msg,onOk){ const __ok=onOk; onOk=()=>{ if(!ensureOnline()) return; __ok(); }; $('#confirmTitle').textContent=title; $('#confirmMessage').textContent=msg; confirmOkCb=onOk; cBackdrop.classList.remove('hidden'); cModal.classList.remove('hidden'); }
function hideConfirm(){ cBackdrop.classList.add('hidden'); cModal.classList.add('hidden'); confirmOkCb=null; }
$('#confirmCancel').addEventListener('click',hideConfirm); $('#confirmClose').addEventListener('click',hideConfirm); $('#confirmOk').addEventListener('click',()=>{ if(confirmOkCb) confirmOkCb(); hideConfirm(); });
function showInfo(msg){ $('#infoMessage').textContent=msg; $('#infoBackdrop').classList.remove('hidden'); $('#infoModal').classList.remove('hidden'); }
function hideInfo(){ $('#infoBackdrop').classList.add('hidden'); $('#infoModal').classList.add('hidden'); }
$('#infoClose').addEventListener('click',hideInfo); $('#infoOk').addEventListener('click',hideInfo); $('#infoBackdrop').addEventListener('click',hideInfo);

// Tabs and entry form (Sales)
const tabBtns=$$('.tbtn'); let currentTab='sales';
tabBtns.forEach(b=>b.addEventListener('click',()=>{ tabBtns.forEach(x=>x.classList.remove('active')); b.classList.add('active'); currentTab=b.dataset.t; $('#fieldTitleLabel').textContent=currentTab==='sales'?'Item name':(currentTab==='repairs'?'Repair description':'Expense description'); $('#fieldCostWrap').style.display=(currentTab==='expenses')?'none':'block'; }));
$('#clearForm').addEventListener('click',()=>$('#entryForm').reset());
$('#entryForm').addEventListener('submit',(e)=>{ e.preventDefault();
  if(!ensureOnline()) return; const d=getSelectedDay(); if(!d) return; const title=$('#fTitle').value.trim(); const amount=Number($('#fAmount').value||0); const cost=$('#fCost').value===''?null:Number($('#fCost').value||0); if(!title||amount<=0) return; const entry={id:crypto.randomUUID(),type:currentTab,title,amount,cost,createdAt:Date.now(),highlight:(currentTab==='sales'&&cost==null)}; d.entries.push(entry); $('#entryForm').reset(); save(); });
$('#btnBackToDays').addEventListener('click',()=>switchTab('pageDays'));

// Edit opening modal
function fillOpenEdit(notes){ $('#eopen20').value=notes[20]||0; $('#eopen50').value=notes[50]||0; $('#eopen100').value=notes[100]||0; $('#eopen500').value=notes[500]||0; $('#eopen1000').value=notes[1000]||0; $('#eopen5000').value=notes[5000]||0; updateEOpenTotal(); }
function updateEOpenTotal(){ const v=(id,den)=>Number($('#'+id).value||0)*den; const total=v('eopen20',20)+v('eopen50',50)+v('eopen100',100)+v('eopen500',500)+v('eopen1000',1000)+v('eopen5000',5000); $('#eopenTotal').textContent=fmtRs(total); }
['eopen20','eopen50','eopen100','eopen500','eopen1000','eopen5000'].forEach(id=>$('#'+id).addEventListener('input',updateEOpenTotal));
$('#btnEditOpening').addEventListener('click',()=>{ const d=getSelectedDay(); if(!d) return; fillOpenEdit(d.openingNotes||{20:0,50:0,100:0,500:0,1000:0,5000:0}); $('#openBackdrop').classList.remove('hidden'); $('#openModal').classList.remove('hidden'); });
$('#openClose').addEventListener('click',()=>{ $('#openBackdrop').classList.add('hidden'); $('#openModal').classList.add('hidden'); });
$('#openBackdrop').addEventListener('click',()=>{ $('#openBackdrop').classList.add('hidden'); $('#openModal').classList.add('hidden'); });
$('#saveOpenEdit').addEventListener('click',()=>{
  if(!ensureOnline()) return; const d=getSelectedDay(); if(!d) return; const notes={20:Number($('#eopen20').value||0),50:Number($('#eopen50').value||0),100:Number($('#eopen100').value||0),500:Number($('#eopen500').value||0),1000:Number($('#eopen1000').value||0),5000:Number($('#eopen5000').value||0)}; const opening=20*notes[20]+50*notes[50]+100*notes[100]+500*notes[500]+1000*notes[1000]+5000*notes[5000]; d.openingNotes=notes; d.opening=opening; $('#openBackdrop').classList.add('hidden'); $('#openModal').classList.add('hidden'); save(); });

// Close locker modal (dynamic, solid)
function buildCloseLockerModal(d) {
  const existing = document.getElementById('dynamicCloseModal');
  if (existing) existing.remove();
  const modal = document.createElement('div');
  modal.id = 'dynamicCloseModal';
  modal.className = 'modal'; modal.style.zIndex = 10000;
  modal.innerHTML = `
    <div class="modal-header">
      <h3>Close Locker</h3>
      <button id="dynCloseCancel" class="icon-btn">✕</button>
    </div>
    <div class="cash-calc">
      <div class="notes-grid">
        <label>Rs 20 <input type="number" min="0" value="${d.closeNotes?.[20]||0}" id="dyn20"></label>
        <label>Rs 50 <input type="number" min="0" value="${d.closeNotes?.[50]||0}" id="dyn50"></label>
        <label>Rs 100 <input type="number" min="0" value="${d.closeNotes?.[100]||0}" id="dyn100"></label>
        <label>Rs 500 <input type="number" min="0" value="${d.closeNotes?.[500]||0}" id="dyn500"></label>
        <label>Rs 1000 <input type="number" min="0" value="${d.closeNotes?.[1000]||0}" id="dyn1000"></label>
        <label>Rs 5000 <input type="number" min="0" value="${d.closeNotes?.[5000]||0}" id="dyn5000"></label>
      </div>
      <div class="row between">
        <div class="muted">Total</div>
        <div id="dynTotal" class="hero-sub">Rs 0</div>
      </div>
      <div class="row right" style="margin-top:10px">
        <button id="dynSave" class="btn btn-primary">Save</button>
      </div>
    </div>`;
  const backdrop=document.createElement('div'); backdrop.id='dynamicCloseBackdrop'; backdrop.className='backdrop'; backdrop.style.zIndex=9999;
  document.body.appendChild(backdrop); document.body.appendChild(modal);
  function updateDynTotal(){ const v=(id,den)=>Number($('#'+id).value||0)*den; const total=v('dyn20',20)+v('dyn50',50)+v('dyn100',100)+v('dyn500',500)+v('dyn1000',1000)+v('dyn5000',5000); $('#dynTotal').textContent='Rs '+total.toLocaleString('en-LK'); }
  ;['dyn20','dyn50','dyn100','dyn500','dyn1000','dyn5000'].forEach(id=>$('#'+id).addEventListener('input',updateDynTotal));
  updateDynTotal();
  $('#dynSave').addEventListener('click',()=>{
  if(!ensureOnline()) return; const notes={20:Number($('#dyn20').value||0),50:Number($('#dyn50').value||0),100:Number($('#dyn100').value||0),500:Number($('#dyn500').value||0),1000:Number($('#dyn1000').value||0),5000:Number($('#dyn5000').value||0)}; const total=20*notes[20]+50*notes[50]+100*notes[100]+500*notes[500]+1000*notes[1000]+5000*notes[5000]; d.closeNotes=notes; d.closedTotal=total; modal.remove(); backdrop.remove(); save(); });
  function closeDyn(){ modal.remove(); backdrop.remove(); }
  $('#dynCloseCancel').addEventListener('click', closeDyn); backdrop.addEventListener('click', closeDyn); window.addEventListener('keydown', (e)=>{ if(e.key==='Escape') closeDyn(); });
  modal.style.opacity=0; setTimeout(()=>{ modal.style.transition='opacity .2s ease'; modal.style.opacity=1; },10);
}
$('#btnEditClose').addEventListener('click',()=>{ const d=getSelectedDay(); if(!d) return; buildCloseLockerModal(d); });

function getSelectedDay(){ return state.days.find(d=>d.id===state.selectedDayId); }

// Entries list
function calcShares(e){
  if(e.type==='sales'){
    const cost=e.cost??0; const profit=e.amount-cost; const removed10=profit*0.10; const split=(profit-removed10)/2;
    const sadun=cost+removed10+split; const sheshan=split; return {sheshan,sadun};
  }
  if(e.type==='repairs'){ const profit=e.amount-(e.cost??0); const half=profit/2; return {sheshan:half,sadun:half}; }
  if(e.type==='expenses'){ const half=-(e.amount/2); return {sheshan:half,sadun:half}; }
  return {sheshan:0,sadun:0};
}
function renderEntries(){
  const d=getSelectedDay(); const list=$('#entriesList'); list.innerHTML='';
  if(!d){ list.innerHTML='<div class="muted">Open a day.</div>'; return; }
  const order=$('#sortSelect').value;
  const items=d.entries.slice().sort((a,b)=> order==='new' ? (a.createdAt<b.createdAt?1:-1) : (a.createdAt>b.createdAt?1:-1) );
  if(!items.length){ list.innerHTML='<div class="muted">No entries yet.</div>'; return; }
  items.forEach(e=>{
    const shares=calcShares(e);
    const box=document.createElement('div'); box.className='entry'+(e.highlight?' highlight':'');
    const top=document.createElement('div'); top.className='entry-top';
    top.innerHTML=`<div class="entry-title">${e.title}</div><div class="entry-amt">${fmtRs(e.amount)}</div>`;
    const sub=document.createElement('div'); sub.className='entry-sub';
    const left=document.createElement('div'); const dt=new Date(e.createdAt); let leftTxt=`${dt.toLocaleString()}`; if(e.cost!=null) leftTxt+=` • Cost ${fmtRs(e.cost)}`; left.textContent=leftTxt;
    const right=document.createElement('div'); right.textContent=`Sheshan ${fmtRs(shares.sheshan)} • Sadun ${fmtRs(shares.sadun)}`;
    sub.appendChild(left); sub.appendChild(right);
    const actions=document.createElement('div'); actions.className='entry-actions';
    const edit=document.createElement('button'); edit.className='btn btn-soft'; edit.textContent='Edit';
    edit.addEventListener('click',()=>openEditModal(e));
    const del=document.createElement('button'); del.className='btn btn-danger'; del.textContent='Del';
    del.addEventListener('click',()=>{ showConfirm('Delete Entry',`Delete "${e.title}" (${fmtRs(e.amount)})?`,()=>{ d.entries=d.entries.filter(x=>x.id!==e.id); save(); }); });
    const star=document.createElement('button'); star.className='star'+(e.highlight?' on':''); star.textContent='★'; star.addEventListener('click',()=>{ e.highlight=!e.highlight; save(); });
    actions.appendChild(edit); actions.appendChild(del); actions.appendChild(star);
    box.appendChild(top); box.appendChild(sub); box.appendChild(actions);
    list.appendChild(box);
  });
}
$('#sortSelect').addEventListener('change',renderEntries);

// Edit entry modal
let editingEntry = null;
function openEditModal(e){
  editingEntry = e;
  $('#editDesc').value = e.title;
  $('#editAmount').value = e.amount;
  if(e.type==='expenses'){ $('#editCostWrap').style.display='none'; } else { $('#editCostWrap').style.display='block'; $('#editCost').value = e.cost==null? '' : e.cost; }
  $('#editLabel').textContent = e.type==='sales' ? 'Item name' : (e.type==='repairs' ? 'Repair description' : 'Expense description');
  $('#editTitle').textContent = 'Edit ' + (e.type.charAt(0).toUpperCase()+e.type.slice(1));
  $('#editBackdrop').classList.remove('hidden'); $('#editModal').classList.remove('hidden');
}
function closeEditModal(){ $('#editBackdrop').classList.add('hidden'); $('#editModal').classList.add('hidden'); editingEntry=null; }
$('#editClose').addEventListener('click', closeEditModal);
$('#editCancel').addEventListener('click', closeEditModal);
$('#editBackdrop').addEventListener('click', closeEditModal);
$('#editForm').addEventListener('submit', (ev)=>{
  if(!ensureOnline()) return;
  ev.preventDefault();
  if(!editingEntry) return;
  editingEntry.title = $('#editDesc').value.trim();
  editingEntry.amount = Number($('#editAmount').value||0);
  if(editingEntry.type!=='expenses'){
    const c = $('#editCost').value;
    editingEntry.cost = c===''? null : Number(c);
    if(editingEntry.type==='sales' && editingEntry.cost==null){ editingEntry.highlight = true; }
  }
  closeEditModal(); save();
});

// Sales page summary
function computeCashInHand(d){
  const sumSales=d.entries.filter(x=>x.type==='sales').reduce((s,x)=>s+Number(x.amount||0),0);
  const sumRepairs=d.entries.filter(x=>x.type==='repairs').reduce((s,x)=>s+(Number(x.amount||0)-Number(x.cost||0)),0);
  const sumExpenses=d.entries.filter(x=>x.type==='expenses').reduce((s,x)=>s+Number(x.amount||0),0);
  const takens=d.cashTakenEntries.reduce((s,x)=>s+Number(x.amount||0),0);
  return d.opening + sumSales + sumRepairs - sumExpenses - takens;
}
function updateSalesPage(){
  const d=getSelectedDay();
  $('#salesDayTitle').textContent=d?new Date(d.date+'T00:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'2-digit'}):'Day';
  $('#salesDayMeta').textContent=d?d.date:'Open a day from the Days tab';
  $('#openingValue').textContent=d?fmtRs(d.opening):'Rs 0';
  $('#closedValue').textContent=d?`Closed Balance: ${fmtRs(d.closedTotal||0)}`:'Closed Balance: Rs 0';
  if(d && d.closeNotes){
    $('#closeCounts').textContent = `Rs 20×${d.closeNotes[20]||0} • Rs 50×${d.closeNotes[50]||0} • Rs 100×${d.closeNotes[100]||0} • Rs 500×${d.closeNotes[500]||0} • Rs 1000×${d.closeNotes[1000]||0} • Rs 5000×${d.closeNotes[5000]||0}`;
  }else{ $('#closeCounts').textContent=''; }
  $('#cashInHandLine').textContent=d?`Cash in Hand: ${fmtRs(computeCashInHand(d))}`:'Cash in Hand: Rs 0';
  renderEntries();
}

// Partners page
$('#btnBackToSales').addEventListener('click',()=>switchTab('pageSales'));
function getPartnersDay(){ return getSelectedDay(); } // last opened day
function renderPartnersPage(){
  const d = getPartnersDay();
  $('#ptSheshan').textContent = d ? fmtRs(d.cashTakenEntries.filter(x=>x.partner==='sheshan').reduce((s,x)=>s+Number(x.amount||0),0)) : 'Rs 0';
  $('#ptSadun').textContent   = d ? fmtRs(d.cashTakenEntries.filter(x=>x.partner==='sadun').reduce((s,x)=>s+Number(x.amount||0),0))   : 'Rs 0';

  const list = $('#cashTakenList'); list.innerHTML='';
  if(!d){ list.innerHTML='<div class="muted">Create a day first.</div>'; return; }
  const items = d.cashTakenEntries.slice().sort((a,b)=>a.createdAt<b.createdAt?1:-1);
  items.forEach(e=>{
    const box = document.createElement('div'); box.className='entry'+(e.highlight?' highlight':'');
    const top = document.createElement('div'); top.className='entry-top';
    top.innerHTML = `<div class="entry-title">${e.partner==='sheshan'?'Sheshan':'Sadun'}${e.note? ' — '+e.note:''}</div><div class="entry-amt">${fmtRs(e.amount)}</div>`;
    const sub = document.createElement('div'); sub.className='entry-sub';
    sub.innerHTML = `<div>${new Date(e.createdAt).toLocaleString()}</div><div></div>`;
    const actions=document.createElement('div'); actions.className='entry-actions';
    const edit=document.createElement('button'); edit.className='btn btn-soft'; edit.textContent='Edit';
    edit.addEventListener('click',()=>openCashEdit(e));
    const del=document.createElement('button'); del.className='btn btn-danger'; del.textContent='Del';
    del.addEventListener('click',()=>{ showConfirm('Delete Cash Taken',`Delete ${fmtRs(e.amount)}?`,()=>{ d.cashTakenEntries=d.cashTakenEntries.filter(x=>x.id!==e.id); save(); }); });
    const star=document.createElement('button'); star.className='star'+(e.highlight?' on':''); star.textContent='★'; star.addEventListener('click',()=>{ e.highlight=!e.highlight; save(); });
    actions.appendChild(edit); actions.appendChild(del); actions.appendChild(star);
    box.appendChild(top); box.appendChild(sub); box.appendChild(actions);
    list.appendChild(box);
  });

  const ds = $('#dailySummaryContent');
  if(!d){ ds.innerHTML=''; return; }
  const sumSales=d.entries.filter(x=>x.type==='sales').reduce((s,x)=>s+Number(x.amount||0),0);
  const sumRep=d.entries.filter(x=>x.type==='repairs').reduce((s,x)=>s+(Number(x.amount||0)-Number(x.cost||0)),0);
  const sumExp=d.entries.filter(x=>x.type==='expenses').reduce((s,x)=>s+Number(x.amount||0),0);
  const takenTotal=d.cashTakenEntries.reduce((s,x)=>s+Number(x.amount||0),0);
  const cashIn= d.opening + sumSales + sumRep - sumExp - takenTotal;
  ds.innerHTML = `
    <div class="summary-grid">
      <div class="cardline"><span>Opening</span><strong>${fmtRs(d.opening)}</strong></div>
      <div class="cardline"><span>Sales</span><strong>${fmtRs(sumSales)}</strong></div>
      <div class="cardline"><span>Repairs (profit)</span><strong>${fmtRs(sumRep)}</strong></div>
      <div class="cardline"><span>Expenses</span><strong>${fmtRs(sumExp)}</strong></div>
      <div class="cardline"><span>Cash Taken</span><strong>${fmtRs(takenTotal)}</strong></div>
      <div class="cardline"><span>Cash in Hand</span><strong>${fmtRs(cashIn)}</strong></div>
    </div>`;

  const cl = $('#chargesList'); cl.innerHTML='';
  d.charges.slice().sort((a,b)=>a.createdAt<b.createdAt?1:-1).forEach(ch=>{
    const box = document.createElement('div'); box.className='entry'+(ch.highlight?' highlight':'');
    const top = document.createElement('div'); top.className='entry-top';
    top.innerHTML = `<div class="entry-title">${ch.desc} — ${ch.date}</div><div class="entry-amt">${fmtRs(ch.amount)}</div>`;
    const sub = document.createElement('div'); sub.className='entry-sub'; sub.innerHTML = `<div>${new Date(ch.createdAt).toLocaleString()}</div><div></div>`;
    const actions=document.createElement('div'); actions.className='entry-actions';
    const edit=document.createElement('button'); edit.className='btn btn-soft'; edit.textContent='Edit';
    edit.addEventListener('click',()=>openChargeEdit(ch));
    const del=document.createElement('button'); del.className='btn btn-danger'; del.textContent='Del';
    del.addEventListener('click',()=>{ showConfirm('Delete Charge',`Delete "${ch.desc}" (${fmtRs(ch.amount)})?`,()=>{ d.charges=d.charges.filter(x=>x.id!==ch.id); save(); }); });
    const star=document.createElement('button'); star.className='star'+(ch.highlight?' on':''); star.textContent='★';
    star.addEventListener('click',()=>{ ch.highlight=!ch.highlight; save(); });
    actions.appendChild(edit); actions.appendChild(del); actions.appendChild(star);
    box.appendChild(top); box.appendChild(sub); box.appendChild(actions);
    cl.appendChild(box);
  });
}
$('#addCashSheshan').addEventListener('click',()=>openCashAdd('sheshan'));
$('#addCashSadun').addEventListener('click',()=>openCashAdd('sadun'));

function openCashAdd(partner){
  const d = getPartnersDay(); if(!d) return showInfo('Create a day first.');
  const title = partner==='sheshan'?'Sheshan':'Sadun';
  const modal = document.createElement('div'); modal.className='modal'; modal.id='cashModal';
  modal.innerHTML = `<div class="modal-header"><h3>Add Cash — ${title}</h3><button id="cashClose" class="icon-btn">✕</button></div>
    <form id="cashForm" class="form-grid">
      <input id="cashAmt" type="number" min="0" step="0.01" placeholder="Amount (Rs)" required>
      <input id="cashNote" type="text" placeholder="Note (optional)">
      <div class="row right"><button type="submit" class="btn btn-primary">Save</button></div>
    </form>`;
  const b = document.createElement('div'); b.className='backdrop'; b.id='cashBackdrop';
  document.body.appendChild(b); document.body.appendChild(modal);
  $('#cashClose').addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  b.addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  $('#cashForm').addEventListener('submit',(e)=>{
  if(!ensureOnline()) return;
    e.preventDefault();
    const amount = Number($('#cashAmt').value||0);
    const note = $('#cashNote').value.trim();
    if(amount<=0) return;
    d.cashTakenEntries.push({id:crypto.randomUUID(), partner, amount, note, createdAt:Date.now(), highlight:false});
    b.remove(); modal.remove(); save();
  });
}
function openCashEdit(e){
  const d = getPartnersDay(); if(!d) return;
  const modal = document.createElement('div'); modal.className='modal'; modal.id='cashModal';
  modal.innerHTML = `<div class="modal-header"><h3>Edit Cash — ${e.partner==='sheshan'?'Sheshan':'Sadun'}</h3><button id="cashClose" class="icon-btn">✕</button></div>
    <form id="cashForm" class="form-grid">
      <input id="cashAmt" type="number" min="0" step="0.01" value="${e.amount}" required>
      <input id="cashNote" type="text" value="${e.note||''}" placeholder="Note (optional)">
      <div class="row right">
        <button type="button" id="cashCancel" class="btn btn-soft">Cancel</button>
        <button type="submit" class="btn btn-primary">Save</button>
      </div>
    </form>`;
  const b = document.createElement('div'); b.className='backdrop'; b.id='cashBackdrop';
  document.body.appendChild(b); document.body.appendChild(modal);
  $('#cashClose').addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  $('#cashCancel').addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  b.addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  $('#cashForm').addEventListener('submit',(ev)=>{
  if(!ensureOnline()) return;
    ev.preventDefault();
    e.amount = Number($('#cashAmt').value||0);
    e.note = $('#cashNote').value.trim();
    b.remove(); modal.remove(); save();
  });
}

// Charge form
$('#clearCharge').addEventListener('click',()=>$('#chargeForm').reset());
$('#chargeForm').addEventListener('submit',(e)=>{
  if(!ensureOnline()) return;
  e.preventDefault();
  const d = getPartnersDay(); if(!d) return showInfo('Create a day first.');
  const desc = $('#chargeDesc').value.trim();
  const amount = Number($('#chargeAmt').value||0);
  const date = $('#chargeDate').value || isoDate(new Date());
  if(!desc || amount<=0) return;
  d.charges.push({id:crypto.randomUUID(), desc, amount, date, createdAt:Date.now(), highlight:false});
  $('#chargeForm').reset(); save();
});
function openChargeEdit(ch){
  const modal = document.createElement('div'); modal.className='modal'; modal.id='chargeModal';
  modal.innerHTML = `<div class="modal-header"><h3>Edit Charge</h3><button id="chargeClose" class="icon-btn">✕</button></div>
    <form id="chForm" class="form-grid">
      <input id="chDesc" type="text" value="${ch.desc}" required>
      <input id="chAmt" type="number" min="0" step="0.01" value="${ch.amount}" required>
      <input id="chDate" type="date" value="${ch.date}">
      <div class="row right">
        <button type="button" id="chCancel" class="btn btn-soft">Cancel</button>
        <button type="submit" class="btn btn-primary">Save</button>
      </div>
    </form>`;
  const b = document.createElement('div'); b.className='backdrop'; b.id='chargeBackdrop';
  document.body.appendChild(b); document.body.appendChild(modal);
  $('#chargeClose').addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  $('#chCancel').addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  b.addEventListener('click', ()=>{ b.remove(); modal.remove(); });
  $('#chForm').addEventListener('submit',(ev)=>{
  if(!ensureOnline()) return;
    ev.preventDefault();
    ch.desc = $('#chDesc').value.trim();
    ch.amount = Number($('#chAmt').value||0);
    ch.date = $('#chDate').value || ch.date;
    b.remove(); modal.remove(); save();
  });
}

// Analysis page
function monthKey(dt){ const d=new Date(dt); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }
function refreshMonthSelect(){
  const sel = $('#monthSelect'); sel.innerHTML='';
  const months = new Set();
  state.days.forEach(d=>months.add(monthKey(d.date)));
  months.add(monthKey(new Date()));
  const arr=[...months].sort().reverse();
  arr.forEach(k=>{
    const label=new Date(`${k}-01T00:00:00`).toLocaleDateString(undefined,{month:'long',year:'numeric'});
    const opt=document.createElement('option'); opt.value=k; opt.textContent=label; sel.appendChild(opt);
  });
  sel.value = monthKey(new Date());
}
$('#btnAnalyse').addEventListener('click', renderAnalysis);
function renderAnalysis(){
  const k = $('#monthSelect').value || monthKey(new Date());
  const monthLabel = new Date(`${k}-01T00:00:00`).toLocaleDateString(undefined,{month:'long',year:'numeric'});
  $('#summaryMonth').textContent = monthLabel;

  let sales=0, repairs=0, expenses=0, cashSh=0, cashSa=0;
  let chargesList=[];
  state.days.forEach(d=>{
    if(monthKey(d.date)===k){
      sales += d.entries.filter(x=>x.type==='sales').reduce((s,x)=>s+Number(x.amount||0),0);
      repairs += d.entries.filter(x=>x.type==='repairs').reduce((s,x)=>s+(Number(x.amount||0)-Number(x.cost||0)),0);
      expenses += d.entries.filter(x=>x.type==='expenses').reduce((s,x)=>s+Number(x.amount||0),0);
      cashSh += d.cashTakenEntries.filter(x=>x.partner==='sheshan').reduce((s,x)=>s+Number(x.amount||0),0);
      cashSa += d.cashTakenEntries.filter(x=>x.partner==='sadun').reduce((s,x)=>s+Number(x.amount||0),0);
      chargesList = chargesList.concat(d.charges.filter(c=>monthKey(c.date)===k));
    }
  });
  const chargesTotal = chargesList.reduce((s,c)=>s+Number(c.amount||0),0);
  const expWithCharges = expenses + chargesTotal;

  $('#analysisSummary').innerHTML = `
    <div class="summary-grid">
      <div class="cardline"><span>Sales</span><strong>${fmtRs(sales)}</strong></div>
      <div class="cardline"><span>Repairs</span><strong>${fmtRs(repairs)}</strong></div>
      <div class="cardline"><span>Expenses</span><strong>${fmtRs(expWithCharges)}</strong></div>
      <div class="cardline"><span>Cash Taken — Sheshan</span><strong>${fmtRs(cashSh)}</strong></div>
      <div class="cardline"><span>Cash Taken — Sadun</span><strong>${fmtRs(cashSa)}</strong></div>
    </div>`;

  const cv = $('#chartCanvas'); const ctx=cv.getContext('2d');
  ctx.clearRect(0,0,cv.width,cv.height);
  const data=[sales, repairs, expWithCharges];
  const labels=['Sales','Repairs','Expenses'];
  const max = Math.max(1, ...data);
  const barW = 120, gap=80; let x=80; const base=220;
  ctx.font='12px sans-serif'; ctx.fillStyle='#111';
  data.forEach((v,i)=>{
    const h = Math.round((v/max)*160);
    ctx.fillStyle='#6aa3ff'; ctx.fillRect(x, base-h, barW, h);
    ctx.fillStyle='#111'; ctx.fillText(labels[i], x+barW/2-20, base+20);
    ctx.fillText('Rs '+Number(v).toLocaleString('en-LK'), x+10, base-h-8);
    x += barW + gap;
  });

  const mc = $('#monthlyCharges'); mc.innerHTML='';
  if(!chargesList.length){ mc.innerHTML='<div class="muted">No charges this month.</div>'; }
  chargesList.sort((a,b)=>a.date<b.date?-1:1).forEach(ch=>{
    const box=document.createElement('div'); box.className='entry';
    const top=document.createElement('div'); top.className='entry-top';
    top.innerHTML=`<div class="entry-title">${ch.desc} — ${ch.date}</div><div class="entry-amt">${fmtRs(ch.amount)}</div>`;
    box.appendChild(top); mc.appendChild(box);
  });

  const gh = $('#globalHighlights'); gh.innerHTML='';
  state.days.forEach(d=>{
    d.entries.filter(e=>e.highlight).forEach(e=>{
      const box=document.createElement('div'); box.className='entry highlight';
      box.innerHTML=`<div class="entry-top"><div class="entry-title">${e.title} — ${d.date}</div><div class="entry-amt">${fmtRs(e.amount)}</div></div>`;
      gh.appendChild(box);
    });
    d.cashTakenEntries.filter(e=>e.highlight).forEach(e=>{
      const box=document.createElement('div'); box.className='entry highlight';
      box.innerHTML=`<div class="entry-top"><div class="entry-title">${e.partner==='sheshan'?'Sheshan':'Sadun'} ${e.note? '— '+e.note:''} — ${d.date}</div><div class="entry-amt">${fmtRs(e.amount)}</div></div>`;
      gh.appendChild(box);
    });
    d.charges.filter(c=>c.highlight).forEach(c=>{
      const box=document.createElement('div'); box.className='entry highlight';
      box.innerHTML=`<div class="entry-top"><div class="entry-title">${c.desc} — ${c.date}</div><div class="entry-amt">${fmtRs(c.amount)}</div></div>`;
      gh.appendChild(box);
    });
  });
}

// Navigation + render
function render(){
  renderDays();
  updateSalesPage();
  renderPartnersPage();
  refreshMonthSelect();
  updateSyncPill();
}

// Sync indicator
function updateSyncPill(){ $('#syncStatus').textContent = navigator.onLine ? 'Auto sync ON' : 'Auto sync OFF'; }
window.addEventListener('online',updateSyncPill); window.addEventListener('offline',updateSyncPill);

// Start
load(); render();


// === v2.10 override: Partners balances display ===
function renderPartnersPage(){
  const d = getPartnersDay();
  // Header
  if(d){
    const dateObj = new Date(d.date+'T00:00:00');
    document.getElementById('partnersDayTitle').textContent = 'Partners — ' + dateObj.toLocaleDateString(undefined,{weekday:'short', month:'short', day:'2-digit'});
    document.getElementById('partnersDayMeta').textContent = d.date;
  } else {
    document.getElementById('partnersDayTitle').textContent = 'Partners';
    document.getElementById('partnersDayMeta').textContent = 'Open a day from the Days tab';
  }

  const shElem = document.getElementById('ptSheshan');
  const saElem = document.getElementById('ptSadun');
  const list = document.getElementById('cashTakenList');
  if(list) list.innerHTML='';

  if(!d){
    if(list) list.innerHTML='<div class="muted">Create a day first.</div>';
    if(shElem) shElem.textContent='Rs 0';
    if(saElem) saElem.textContent='Rs 0';
    return;
  }

  // Compute shares from entries (day only)
  let shShare = 0, saShare = 0;
  d.entries.forEach(e=>{
    const s = calcShares(e);
    shShare += Number(s.sheshan)||0;
    saShare += Number(s.sadun)||0;
  });

  // Cash taken
  const takenSh = d.cashTakenEntries.filter(x=>x.partner==='sheshan').reduce((s,x)=>s+Number(x.amount||0),0);
  const takenSa = d.cashTakenEntries.filter(x=>x.partner==='sadun').reduce((s,x)=>s+Number(x.amount||0),0);

  const shBalance = shShare - takenSh;
  const saBalance = saShare - takenSa;

  if(shElem){
    shElem.innerHTML = "<div style='font-size:1.3em;font-weight:800'>Balance after Cash Taken: Rs "+shBalance.toLocaleString('en-LK')+"</div>"+
                       "<div style='font-size:.9em;color:#64748b'>Share: Rs "+shShare.toLocaleString('en-LK')+" (from entries)</div>";
  }
  if(saElem){
    saElem.innerHTML = "<div style='font-size:1.3em;font-weight:800'>Balance after Cash Taken: Rs "+saBalance.toLocaleString('en-LK')+"</div>"+
                       "<div style='font-size:.9em;color:#64748b'>Share: Rs "+saShare.toLocaleString('en-LK')+" (from entries)</div>";
  }

  // Cash taken list render (newest first)
  if(list){
    const items = d.cashTakenEntries.slice().sort((a,b)=>a.createdAt<b.createdAt?1:-1);
    items.forEach(e=>{
      const box=document.createElement('div'); box.className='entry'+(e.highlight?' highlight':'');
      const top=document.createElement('div'); top.className='entry-top';
      top.innerHTML = "<div class='entry-title'>"+(e.partner==='sheshan'?'Sheshan':'Sadun')+(e.note?(' — '+e.note):'')+"</div><div class='entry-amt'>Rs "+Number(e.amount||0).toLocaleString('en-LK')+"</div>";
      const sub=document.createElement('div'); sub.className='entry-sub'; sub.innerHTML="<div>"+new Date(e.createdAt).toLocaleString()+"</div><div></div>";
      const actions=document.createElement('div'); actions.className='entry-actions';
      const ed=document.createElement('button'); ed.className='btn btn-soft'; ed.textContent='Edit'; ed.addEventListener('click',()=>openCashEdit(e));
      const del=document.createElement('button'); del.className='btn btn-danger'; del.textContent='Del'; del.addEventListener('click',()=>{ showConfirm('Delete Cash Taken',"Delete Rs "+Number(e.amount||0).toLocaleString('en-LK')+"?",()=>{ d.cashTakenEntries=d.cashTakenEntries.filter(x=>x.id!==e.id); save(); }); });
      const star=document.createElement('button'); star.className='star'+(e.highlight?' on':''); star.textContent='★'; star.addEventListener('click',()=>{ e.highlight=!e.highlight; save(); });
      actions.appendChild(ed); actions.appendChild(del); actions.appendChild(star);
      box.appendChild(top); box.appendChild(sub); box.appendChild(actions);
      list.appendChild(box);
    });
  }

  // Daily summary stays from earlier implementation
  if(typeof computeCashInHand==='function'){
    const ds = document.getElementById('dailySummaryContent');
    if(ds){
      const sumSales=d.entries.filter(x=>x.type==='sales').reduce((s,x)=>s+Number(x.amount||0),0);
      const sumRep=d.entries.filter(x=>x.type==='repairs').reduce((s,x)=>s+(Number(x.amount||0)-Number(x.cost||0)),0);
      const sumExp=d.entries.filter(x=>x.type==='expenses').reduce((s,x)=>s+Number(x.amount||0),0);
      const takenTotal=d.cashTakenEntries.reduce((s,x)=>s+Number(x.amount||0),0);
      const cashIn= d.opening + sumSales + sumRep - sumExp - takenTotal;
      ds.innerHTML = "<div class='summary-grid'>"
        +"<div class='cardline'><span>Opening</span><strong>"+fmtRs(d.opening)+"</strong></div>"
        +"<div class='cardline'><span>Sales</span><strong>"+fmtRs(sumSales)+"</strong></div>"
        +"<div class='cardline'><span>Repairs (profit)</span><strong>"+fmtRs(sumRep)+"</strong></div>"
        +"<div class='cardline'><span>Expenses</span><strong>"+fmtRs(sumExp)+"</strong></div>"
        +"<div class='cardline'><span>Cash Taken</span><strong>"+fmtRs(takenTotal)+"</strong></div>"
        +"<div class='cardline'><span>Cash in Hand</span><strong>"+fmtRs(cashIn)+"</strong></div>"
        +"</div>";
    }
  }

}

function ensureOnline(){
  if(!navigator.onLine){
    try{ showInfo('⚠️ Your device is offline. Auto Sync is OFF — connect to the internet to add, edit, or delete.'); }catch(_){}
    return false;
  }
  return true;
}

// v3.2 bootstrap: PWA install + sync indicator + RTDB realtime
(async ()=>{
  if(!localStorage.getItem('mk_authed')){ location.href='login.html'; return; }
  // Install button
  let deferredPrompt=null;
  window.addEventListener('beforeinstallprompt',(e)=>{ e.preventDefault(); deferredPrompt=e; const b=document.getElementById('installBtn'); if(b) b.style.display='inline-block'; });
  const btn=document.getElementById('installBtn');
  if(btn){ btn.addEventListener('click', async ()=>{ if(deferredPrompt){ deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt=null; btn.style.display='none'; } }); }
  // Sync status
  function updateSync(){ const el=document.getElementById('syncStatus'); if(!el) return; el.textContent = navigator.onLine?'Auto sync ON':'Auto sync OFF'; el.style.color = navigator.onLine?'#16a34a':'#6b7280'; }
  window.addEventListener('online', updateSync); window.addEventListener('offline', updateSync); updateSync();
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('./sw.js'); }

  // RTDB
  const { initFirebase } = await import('./firebase.js');
  const { auth, rtdb, onAuthStateChanged, ref, set, onValue } = await initFirebase();
  const key='mk_db_v2_5_full';

  function localToDays(){ try{ const obj=JSON.parse(localStorage.getItem(key)||'{}'); return obj.days||{}; }catch(_){ return {}; } }
  function writeDaysToLocal(days){ const base=JSON.parse(localStorage.getItem(key)||'{}'); base.days = days||{}; localStorage.setItem(key, JSON.stringify(base)); }

  onAuthStateChanged(auth, (user)=>{
    if(!user){ localStorage.removeItem('mk_authed'); location.href='login.html'; return; }
    const daysRef = ref(rtdb, 'days');
    onValue(daysRef, (snap)=>{ const cloud=snap.val()||{}; writeDaysToLocal(cloud); try{ render(); }catch(_){ } });
    let pushTimer=null;
    const origSetItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function(k,v){
      origSetItem(k,v);
      if(k===key){
        clearTimeout(pushTimer);
        pushTimer=setTimeout(async ()=>{
          try{ const days=localToDays(); await set(daysRef, days); }catch(_){}
        },200);
      }
    };
  });
})();