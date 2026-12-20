'use strict';
(() => {
  const APP_VERSION = '2.8.1';
  const MIN_INTERVAL=60000;
  const $el=id=>document.getElementById(id);
  const dialog=$el('updateDialog'), note=$el('updateNote');
  let lastCheck=0, checking=false, updating=false, latest=null, registrationPromise;
  const offline=()=>navigator.onLine===false;
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function compare(a,b){
    if(!/^\d+(\.\d+)*$/.test(a)||!/^\d+(\.\d+)*$/.test(b))throw Error('Invalid version');
    const x=a.split('.').map(Number),y=b.split('.').map(Number);
    for(let i=0;i<Math.max(x.length,y.length);i++){const n=(x[i]||0)-(y[i]||0);if(n)return Math.sign(n);}
    return 0;
  }
  function workerVersion(worker){
    if(!worker)return Promise.resolve(null);
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
      const timer=setTimeout(()=>finish(null),1500);
      channel.port1.onmessage=e=>finish(e.data);
      try{worker.postMessage('GET_VERSION',[channel.port2]);}catch(e){finish(null);}
    });
  }
  async function register(){
    if(offline()||!('serviceWorker' in navigator))return null;
    return navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  }
  function registration(){
    if(offline())return Promise.resolve(null);
    if(!registrationPromise)registrationPromise=register().then(reg=>{if(!reg)registrationPromise=null;return reg;}).catch(e=>{registrationPromise=null;return null;});
    return registrationPromise;
  }
  async function check(manual=false,force=false){
    if(offline()){if(manual)note.textContent='オフラインです';return;}
    if(checking||updating||(!manual&&(dialog.open||(!force&&Date.now()-lastCheck<MIN_INTERVAL))))return;
    checking=true;lastCheck=Date.now();
    registration();
    if(manual)note.textContent='更新を確認しています…';
    const abort=new AbortController(), timer=setTimeout(()=>abort.abort(),8000);
    try{
      const res=await fetch('./version.json',{cache:'no-store',signal:abort.signal});
      if(!res.ok)throw Error('Version check failed');
      const data=await res.json();
      if(typeof data.version!=='string')throw Error('Invalid version');
      if(compare(data.version,APP_VERSION)>0){
        latest=data.version;$el('latestVersion').textContent=latest;$el('updateError').textContent='';note.textContent='';
        if(!dialog.open)dialog.showModal();
      }else if(manual)note.textContent='最新版です';
    }catch(e){if(manual)note.textContent=offline()?'オフラインです':'更新を確認できませんでした';}
    finally{clearTimeout(timer);checking=false;}
  }
  async function performUpdate(){
    if(updating||!latest)return;
    if(offline()){$el('updateError').textContent='オフラインです。通信接続後に再試行してください。';return;}
    updating=true;$el('updateNow').disabled=true;$el('updateLater').disabled=true;
    $el('updateError').textContent='最新版を準備しています…';
    try{
      const reg=await registration();
      if(!reg){
        if('serviceWorker' in navigator)throw Error('Worker registration failed');
        save();const u=new URL('./',location.href);u.searchParams.set('v',latest);location.replace(u.href);return;
      }
      let current=await workerVersion(navigator.serviceWorker.controller);
      if(!current||compare(current,latest)<0){
        await reg.update();
        const deadline=Date.now()+20000;
        let sent=false;
        while(Date.now()<deadline){
          if(offline())throw Error('Offline');
          current=await workerVersion(navigator.serviceWorker.controller);
          if(current&&compare(current,latest)>=0)break;
          const waiting=reg.waiting;
          if(waiting&&!sent){
            const v=await workerVersion(waiting);
            if(v&&compare(v,latest)>=0){waiting.postMessage({type:'ACTIVATE_UPDATE',version:v});sent=true;}
          }
          await delay(250);
        }
        if(!current||compare(current,latest)<0)throw Error('Update not ready');
      }
      save();location.reload();
    }catch(e){
      $el('updateError').textContent='更新の準備ができませんでした。通信状況を確認して、しばらくしてから再試行してください。';
      updating=false;$el('updateNow').disabled=false;$el('updateLater').disabled=false;
    }
  }
  $el('versionButton').addEventListener('click',()=>check(true));
  $el('updateLater').addEventListener('click',()=>dialog.close());
  $el('updateNow').addEventListener('click',performUpdate);
  dialog.addEventListener('cancel',e=>{if(updating)e.preventDefault();});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();});
  window.addEventListener('pageshow',()=>check());
  window.addEventListener('focus',()=>check());
  window.addEventListener('online',()=>{note.textContent='';registration();check(false,true);});
  check();
})();
