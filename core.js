'use strict';
const $=id=>document.getElementById(id), CHANNEL=3610577, BASE=`https://api.thingspeak.com/channels/${CHANNEL}/feeds.json`, DEFAULT={station:'Stasiun AW-01',reference:100,warning:50,critical:80}, STORE='aquawatch-green-config-v1', AUTH='aquawatch-green-admin-v1';
let published={...DEFAULT},cfg={...DEFAULT},local=false,records=[],failed=false,loaded=false,busy=false,alarm=false,sound=false,audio=null,historyError=false;
const num=v=>v===null||v===undefined||String(v).trim()===''?NaN:Number(v),fmt=(v,n=1)=>Number.isFinite(v)?v.toLocaleString('id-ID',{minimumFractionDigits:n,maximumFractionDigits:n}):'—',stamp=t=>Number.isFinite(t)?new Date(t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',hour12:false}):'—',set=(id,v)=>{if($(id))$(id).textContent=v},validConfig=c=>c&&typeof c.station==='string'&&c.station.trim().length>0&&c.station.length<=60&&[c.reference,c.warning,c.critical].every(Number.isFinite)&&c.reference>=5&&c.reference<=400&&c.warning>=1&&c.critical>c.warning&&c.critical<=c.reference-2;
const stateNames={normal:'Normal',warning:'Siaga',danger:'Bahaya',unknown:'Tidak diketahui'};
function readLocal(){try{const c=JSON.parse(localStorage.getItem(STORE));local=validConfig(c);cfg=local?c:{...published}}catch{local=false;cfg={...published}}if($('localNotice'))$('localNotice').hidden=!local;}
async function initConfig(){try{const r=await fetch('config.json',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(r.ok){const c=await r.json();if(validConfig(c))published=c}}catch{}readLocal()}
function parse(f){return {id:f.entry_id,t:Date.parse(f.created_at),d:num(f.field2),r:num(f.field4),valid:String(f.field5)==='1'}}
const valid=r=>!!r&&r.valid&&Number.isFinite(r.t)&&r.d>=2&&r.d<=400, height=r=>valid(r)?Math.max(0,cfg.reference-r.d):NaN, classify=h=>!Number.isFinite(h)?'unknown':h>=cfg.critical?'danger':h>=cfg.warning?'warning':'normal';
function dataStatus(){const r=records.at(-1),age=r?(Date.now()-r.t)/1000:NaN,fresh=Number.isFinite(age)&&age>=-10&&age<=65,ok=!failed&&fresh&&valid(r),h=ok?height(r):NaN;return {r,age,fresh,ok,h,state:classify(h)}}
async function feed(params){const res=await fetch(`${BASE}?${params}`,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();if(!Array.isArray(data.feeds))throw Error('Format data tidak valid');return data.feeds.map(parse).filter(r=>Number.isFinite(r.t)).sort((a,b)=>a.t-b.t)}
async function refresh(){if(busy)return;busy=true;const btn=$('refresh');if(btn)btn.disabled=true;try{records=await feed('results=100');failed=false;loaded=true}catch{failed=true;loaded=true}finally{busy=false;if(btn)btn.disabled=false;renderLive();if(typeof onFeed==='function')onFeed()}}
function rateOf(r){const prev=records.at(-2);return valid(prev)&&valid(r)&&r.t>prev.t&&r.t-prev.t<=120000?(height(r)-height(prev))*60000/(r.t-prev.t):NaN}
function renderLive(){const {r,age,fresh,ok,h,state}=dataStatus(),label=!loaded?'Memuat data':failed?'Koneksi gagal':!r?'Belum ada data':!fresh?'Data kedaluwarsa':'Terhubung';const conn=$('connection');if(conn){conn.textContent=label;conn.className='pill '+(!failed&&fresh?'normal':'neutral')}
 if(ok){if(h>=cfg.critical)alarm=true;else if(h<=cfg.critical-5)alarm=false}else alarm=false;
 let title=!loaded?'Menunggu data':failed?'Koneksi ThingSpeak gagal':!r?'Belum ada data pengukuran':!fresh?'Data tidak mutakhir':!valid(r)?'Pembacaan sensor tidak valid':state==='danger'?'Peringatan muka air tinggi':state==='warning'?'Siaga — muka air meningkat':'Muka air dalam batas normal';
 let detail=ok?`Tinggi ${fmt(h)} cm · batas bahaya ${fmt(cfg.critical)} cm.`:'Status banjir tidak dapat ditentukan. Periksa perangkat dan koneksi.';if(ok&&alarm&&state!=='danger')detail+=' Alarm masih aktif sampai air turun 5 cm di bawah ambang bahaya.';
 if($('statusBanner'))$('statusBanner').className='status '+state;set('statusTitle',title);set('statusDetail',detail);set('lastTime',r?stamp(r.t):'—');set('height',ok?fmt(h)+' cm':'—');set('distance',ok?fmt(r.d)+' cm':'—');set('rate',ok&&Number.isFinite(rateOf(r))?(rateOf(r)>0?'+':'')+fmt(rateOf(r)):'—');set('rssi',!failed&&fresh&&Number.isFinite(r?.r)?fmt(r.r,0):'—');set('stationConnection',label);set('sensorState',ok?'Valid':!failed&&fresh&&r?'Tidak valid':'Tidak diketahui');set('age',Number.isFinite(age)?fmt(Math.max(0,age),0):'—');set('stationName',cfg.station);set('refMetric',fmt(cfg.reference)+' cm');set('warnMetric',fmt(cfg.warning));set('critMetric',fmt(cfg.critical));
 if($('thresholds')){$('thresholds').replaceChildren(...[['normal','Normal','< '+fmt(cfg.warning)+' cm','Pantau kondisi secara berkala.'],['warning','Siaga',fmt(cfg.warning)+' – < '+fmt(cfg.critical)+' cm','Tingkatkan kewaspadaan.'],['danger','Bahaya','≥ '+fmt(cfg.critical)+' cm','Ikuti informasi resmi dan arahan petugas.']].map(([s,n,v,desc])=>{const d=document.createElement('div');d.className='thresholdrow';const left=document.createElement('div'),tag=document.createElement('span'),small=document.createElement('small'),right=document.createElement('strong');tag.className='tag '+s;tag.textContent=n;small.textContent=desc;right.textContent=v;left.append(tag,small);d.append(left,right);return d}))}
 if($('river')){const Y=v=>270-Math.min(cfg.reference,Math.max(0,v))*185/cfg.reference;for(const [id,v] of [['warn',cfg.warning],['crit',cfg.critical]]){const y=Y(v);$(id+'Line').setAttribute('y1',y);$(id+'Line').setAttribute('y2',y);$(id+'Text').setAttribute('y',y-5);set(id+'Text',fmt(v,0)+' cm')};const y=Y(h);$('water').setAttribute('d',ok?`M0 ${y} Q25 ${y-4} 50 ${y} T100 ${y} T150 ${y} T200 ${y} T250 ${y} T300 ${y} T350 ${y} T400 ${y} T450 ${y} T500 ${y} T550 ${y} T600 ${y} V270H0Z`:'');$('beam').setAttribute('y2',ok?y:53);set('riverHeight',ok?fmt(h)+' cm dari titik nol':'Data muka air tidak tersedia')}
 syncSiren();
}
// Alarm elektronik: tiga denyut, dua nada tetap bergantian.
const SIREN_VOLUME = 1.00; // 0–1, mulai dengan volume perangkat rendah
let siren = null, testTimer = null, testing = false;

async function enableSound(){
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
    sound = audio.state === 'running';
    set('sound', sound ? 'Bisukan suara' : 'Aktifkan suara');
    syncSiren();
    return sound;
  } catch {
    sound = false;
    stopSiren();
    set('sound','Suara tidak tersedia');
    return false;
  }
}
// Buat pola alarm 2 detik: tiga denyut tegas, tanpa sweep frekuensi.
// Harmonik ganjil dibatasi oleh Nyquist; normalisasi puncak mencegah clipping.
function makeAlarmBuffer(context){
  const sr = context.sampleRate;
  const buffer = context.createBuffer(1, Math.round(sr * 2), sr);
  const samples = buffer.getChannelData(0);
  const pulses = [[0, 0.40, 1500], [0.50, 0.90, 2300], [1.00, 1.45, 1500]];
  for(const [start, end, hz] of pulses){
    const first = Math.round(start * sr), last = Math.round(end * sr);
    const harmonics = [1, 3, 5, 7].filter(k => k * hz < sr / 2);
    let peak = 0;
    for(let i = first; i < last; i++){
      const t = (i - first) / sr;
      const phase = 2 * Math.PI * hz * t;
      let v = 0;
      for(const k of harmonics) v += Math.sin(k * phase) / k;
      // Ramp 12 ms agar transisi tidak menghasilkan klik tajam.
      const envelope = Math.min(1, t / 0.012, (last - 1 - i) / sr / 0.012);
      samples[i] = v * Math.max(0, envelope);
      peak = Math.max(peak, Math.abs(samples[i]));
    }
    if(peak > 0) for(let i = first; i < last; i++) samples[i] /= peak;
  }
  return buffer;
}
function startSiren(){
  if(siren || !sound || !audio || audio.state !== 'running') return;
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = makeAlarmBuffer(audio);
  source.loop = true;
  gain.gain.value = SIREN_VOLUME;
  source.connect(gain);
  gain.connect(audio.destination);
  siren = {source, gain};
  source.start();
}
function stopSiren(){
  if(!siren) return;
  const {source, gain} = siren;
  siren = null;
  gain.disconnect();
  source.stop();
  source.disconnect();
}
function syncSiren(){
  if(sound && (alarm || testing)) startSiren();
  else stopSiren();
}
function muteSound(){
  sound = false;
  testing = false;
  clearTimeout(testTimer);
  testTimer = null;
  stopSiren();
  set('sound','Aktifkan suara');
}
async function testSiren(){
  if(!await enableSound()) return;
  clearTimeout(testTimer);
  testing = true;
  syncSiren();
  testTimer = setTimeout(()=>{
    testing = false;
    testTimer = null;
    syncSiren();
  },3000);
}
window.addEventListener('pagehide',muteSound);
function csvDownload(name,rows){download(name,rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function makeTable(id,rows,empty='Belum ada data.'){const body=$(id);if(!body)return;body.replaceChildren();if(!rows.length){const tr=body.insertRow(),td=tr.insertCell();td.colSpan=body.closest('table').querySelectorAll('th').length;td.textContent=empty;return}for(const row of rows){const tr=body.insertRow();for(const v of row){const td=tr.insertCell();td.textContent=v}}}
function drawChart(data){const el=$('chart');if(!el)return;const sorted=data.filter(r=>Number.isFinite(r.t));if(!sorted.some(valid)){el.textContent='Belum tersedia pengukuran valid untuk grafik.';return}const w=840,l=54,right=815,top=18,b=236,max=Math.max(cfg.critical*1.15,cfg.reference,...sorted.map(height).filter(Number.isFinite)),y=v=>b-(b-top)*v/max,a=sorted[0].t,z=sorted.at(-1).t,x=t=>a===z?right:l+(right-l)*(t-a)/(z-a);let markup=`<svg viewBox="0 0 ${w} 270" role="img" aria-label="Grafik tinggi muka air dalam sentimeter">`;for(let i=0;i<=4;i++){const v=max*i/4;markup+=`<path d="M${l} ${y(v)}H${right}" stroke="#dce3d9" stroke-dasharray="3 4"/><text x="45" y="${y(v)+4}" font-size="12" text-anchor="end" fill="#65766b">${v.toFixed(0)}</text>`}for(const [v,c] of [[cfg.warning,'#a67820'],[cfg.critical,'#b74d42']])markup+=`<path d="M${l} ${y(v)}H${right}" stroke="${c}" stroke-dasharray="6 4" stroke-width="1.5"/>`;let d='',prev=null;for(const r of sorted){if(!valid(r)){prev=null;continue}const point=`${x(r.t).toFixed(2)} ${y(height(r)).toFixed(2)}`;d+=(prev&&r.t-prev.t<=120000?'L':'M')+point;prev=r;markup+=`<circle cx="${x(r.t)}" cy="${y(height(r))}" r="${sorted.length>200?0.8:2.2}" fill="#287a59"/>`}markup+=`<path d="${d}" stroke="#287a59" stroke-width="2" fill="none"/>`;for(let i=0;i<=4;i++){const t=a+(z-a)*i/4;markup+=`<text x="${l+(right-l)*i/4}" y="256" font-size="11" text-anchor="${i===0?'start':i===4?'end':'middle'}" fill="#65766b">${new Date(t).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})}</text>`}el.innerHTML=markup+'</svg>';}
