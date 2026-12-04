/* Connection status and offline-first UI states.

   - Online/Offline follows the browser connection status.
   - Server mode stores offline reports in browser storage.
   - When the connection returns, queued reports are automatically sent
     while this page is open.
   - Server mode requests a preliminary Gemini assessment before submission.
   - Fallback mode uses local sample data and does not contact the server.
   - Offline storage is browser-based; background sync while the page is
     closed is not implemented.

   Sync states:
     local     Saved locally
     pending   Waiting to synchronize
     syncing   Synchronization in progress
     submitted Accepted by the server (server mode).
*/
const NET={sim:false};
let autoSyncRunning=false;
const activeSyncIds=new Set();                                  // DEMO: simulate offline switch
const isOnline=()=>!NET.sim&&navigator.onLine!==false;

const SYNC_STEPS=[['local','Saved locally'],['pending','Pending sync'],['syncing','Syncing'],['submitted','Submitted']];
const SYNC_COPY={
  local:'Saved on this device. This sample-mode report is stored in this browser only and is not sent to the READYLINK server.',
  pending:'This sample-mode report is stored locally. It cannot be sent to the READYLINK server.',
  syncing:'Sample-mode synchronization is being demonstrated. No report is sent to the READYLINK server.',
  submitted:'This sample-mode report is stored in this browser only. It has not been submitted to the READYLINK server.'
};
/* Server mode (Phase 2): sending a report is real, but the offline queue is still basic (it lives in this browser only). */

const SYNC_COPY_SERVER={
  local:'Saved on this device. It stays here until you are back online. This browser keeps it in its own storage.',
  pending:'Your report is waiting to be sent. READYLINK will try automatically while this page is open. You can also select Send now.',
  syncing:'Sending this report to the READYLINK server.',
  submitted:'Submitted. The report is saved in the READYLINK database.'
};

const syncCopy=s=>(API.mode==='server'?SYNC_COPY_SERVER:SYNC_COPY)[s];
const syncState=r=>r.sync||'submitted';
const isQueued=r=>syncState(r)!=='submitted';
const findReport=id=>R.find(r=>r.id===id)||Q.find(r=>r.id===id);       // server reports, then the device queue
const myReports=()=>Q.concat(API.mode==='server'?MY:R.filter(r=>r.mine)); // the resident's reports, queued ones first. Server mode: MY comes from ?mine=1

const syncLabel=s=>SYNC_STEPS.find(x=>x[0]===s)[1];
const syncB=s=>`<span class="sy ${s}">${syncLabel(s)}</span>`;
const syncProg=s=>{const i=SYNC_STEPS.findIndex(x=>x[0]===s);return `<div class="prog" title="${syncLabel(s)}">${SYNC_STEPS.map((x,n)=>`<i class="${n<=i?'on':''}"></i>`).join('')}</div>`};
function syncSteps(cur){const i=SYNC_STEPS.findIndex(x=>x[0]===cur);
  return `<ol class="syncsteps" aria-label="Sync status">${SYNC_STEPS.map(([k,t],n)=>`<li class="${cur==='submitted'||n<i?'done':n===i?'cur '+k:''}">${t}</li>`).join('')}</ol>`}

function netPill(){const on=isOnline();
  return `<span class="net ${on?'on':'off'}" title="${on?'Connected':'No connection'}"><i></i>${on?'Online':'Offline'}${NET.sim?'<em>(simulated)</em>':''}</span>`}

function netBox(){
  return `<div class="netbox" aria-live="polite">
    ${netPill()}
    ${API.mode==='server'?'':`<button class="linkbtn" data-act="simoffline" aria-pressed="${NET.sim}">${NET.sim?'Stop testing offline':'Test offline mode'}</button>`}
  </div>`;
}



/* Note shown on the Review step, before sending. */
function connNote(){
  return isOnline()
   ?`<div class="note">${ic('check',16)}<span>${API.mode==='server'
      ?'You are online. Sending saves your report in the READYLINK database.'
      :'You are online. Reports are saved in this browser only and are not sent to the READYLINK server.'}</span></div>`
   :`<div class="note">${ic('info',16)}<span>${API.mode==='server'
      ?'You are offline. Your report details are saved in this browser until the connection returns. READYLINK will then request the server assessment and send your report while this page is open.'
      :'You are offline. Your report is saved in this browser only. It is not sent to the READYLINK server.'}</span></div>${syncSteps('local')}`;
}


/* Sync card used on the success screen and on Track report for reports that are not submitted yet. */
function syncBox(r,withNet=true){const s=syncState(r),can=s==='pending'&&isOnline();
  return `<div class="syncbox"><div class="sb-head"><b>Sync status</b>${API.mode==='server'?'':'<span class="demotag" style="margin:0">Sample mode</span>'}</div>${syncSteps(s)}<p class="small muted">${syncCopy(s)}</p>
  ${s!=='submitted'?`<div class="act"><button class="btn primary sm" data-act="syncnow" data-id="${r.id}" ${can?'':'disabled'}>${s==='syncing'?(API.mode==='server'?'Sending…':'Syncing…'):(API.mode==='server'?'Send now':'Sync now (demo)')}</button></div>`:''}${withNet?netBox():''}</div>`}

/* DEMO: updates the queue states to match the connection, then redraws. */
async function applyConnectivity(){await API.setConnectivity(isOnline());await loadQueue()}
function renderNet(){if(!IS_ADMIN_APP())render(true)}
async function onConnectionChange(){
  await applyConnectivity();
  renderNet();

  if(isOnline()&&API.mode==='server'){
    autoSyncPending();
  }
}

async function autoSyncPending(){
  if(autoSyncRunning||!isOnline()||API.mode!=='server')return;

  autoSyncRunning=true;

  try{
    await loadQueue();

    const pending=Q
      .filter(r=>syncState(r)==='pending')
      .map(r=>r.id);

    for(const id of pending){
      if(!isOnline())break;

      const success=await syncNow(id,{automatic:true});

      if(!success)break;
    }
  }catch(e){
    console.error('Automatic sync failed:',e);
  }finally{
    autoSyncRunning=false;
  }
}
addEventListener('online',onConnectionChange);
addEventListener('offline',onConnectionChange);

/* DEMO: simulates one sync. TODO(offline): replace API.syncReport with the real sync call. */

async function syncNow(id,options={}){
  const automatic=Boolean(options.automatic);
  const r=findReport(id);

  if(!r||!isQueued(r)||syncState(r)==='syncing')return false;
  if(activeSyncIds.has(id))return false;

  if(!isOnline()||syncState(r)!=='pending'){
    if(!automatic){
      toast(API.mode==='server'?'Connect first, then send.':'Connect first, then sync (demo)');
    }
    return false;
  }

  activeSyncIds.add(id);

  try{
    await API.setQueueState(id,'syncing');
    await loadQueue();
    render(true);

    const nr=await API.syncReport(id);

    try{
      await Promise.all([loadReports(),loadQueue()]);
    }catch(refreshErr){
      if(!R.some(x=>x.id===nr.id))R.unshift(nr);
      try{await loadQueue()}catch(queueErr){}
    }

    if(D.done&&D.done.id===id)D.done=findReport(nr.id)||nr;

    if(!automatic){
      toast(API.mode==='server'?'Report sent to the server.':'Submitted (demo). No real server yet.');
    }

    if(location.hash==='#/track/'+id){
      goto('#/track/'+nr.id);
    }else{
      render(true);
    }

    return true;

  }catch(e){
    try{
      await API.setQueueState(id,'pending');
      await loadQueue();
    }catch(queueErr){}

    if(!automatic){
      toast((e&&e.userMessage)||'Sync failed. Try again.');
    }

    render(true);
    return false;

  }finally{
    activeSyncIds.delete(id);
  }
}
