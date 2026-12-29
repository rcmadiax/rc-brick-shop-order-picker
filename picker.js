
// Fail before importing any rows when a native order lacks lot-level identity.
function nativeLines(data){
 const seen=new Set()
 for(const r of data){
  if(!Number.isSafeInteger(r.pieces)||r.pieces<1)throw Error('Invalid piece count.')
  if(r.marketplace==='eBay')continue
  if(!r.order||!r.lot||!r.lot.trim())throw Error(r.marketplace+' is missing the lot ID. Export the original lot identifiers and try again.')
  const key=JSON.stringify([r.marketplace,r.order,r.lot])
  if(seen.has(key))throw Error(r.marketplace+' contains a repeated lot within an order. Check the export.')
  seen.add(key)
 }
 return data
}
let importSequence=0
async function batchKey(data){
 const fields=data.map(x=>[x.marketplace,x.order,x.id,x.bin,x.lot,x.units,x.pack,x.pieces,x.tracking,x.title,x.partNumber,x.color,x.buyer,x.orderLetter])
 const bytes=new TextEncoder().encode(JSON.stringify(fields))
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 return 'rcbs-picker:batch:'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
}

let rows=[], filter='all', sessionKey='', mode='pick', packages=[], packageIndex=0, sessionSummary='';
const $=s=>document.querySelector(s);
const ico=name=>RCUI.svg(name);
function parseCSV(t){let out=[],row=[],v='',q=false; t=String(t||'').replace(/^\uFEFF/,'');for(let i=0;i<t.length;i++){let c=t[i],n=t[i+1];if(q){if(c==='"'&&n==='"'){v+='"';i++}else if(c==='"')q=false;else v+=c}else{if(c==='"')q=true;else if(c===','){row.push(v);v=''}else if(c==='\n'){row.push(v.replace(/\r$/,''));out.push(row);row=[];v=''}else v+=c}}if(q)throw Error('CSV has an unclosed quoted value.');if(v||row.length){row.push(v.replace(/\r$/,''));out.push(row)}return out}
function natural(a,b){return String(a).localeCompare(String(b),undefined,{numeric:true,sensitivity:'base'})}
function cleanTitle(t){return String(t).replace(/^LEGO Parts\s*-\s*/i,'').replace(/^LEGO\s+/i,'').replace(/\s*-\s*QTY\s*\d+\s*$/i,'').trim()}
const colorIds={'White':1,'Tan':2,'Yellow':3,'Orange':4,'Red':5,'Green':6,'Blue':7,'Brown':8,'Light Gray':9,'Dark Gray':10,'Black':11,'Trans-Clear':12,'Trans-Black':251,'Trans-Red':17,'Trans-Neon Orange':18,'Trans-Light Blue':15,'Trans-Dark Blue':14,'Trans-Green':20,'Trans-Yellow':19,'Trans-Neon Green':16,'Reddish Brown':88,'Dark Red':59,'Dark Blue':63,'Dark Green':80,'Dark Tan':69,'Dark Orange':68,'Dark Pink':47,'Dark Purple':89,'Dark Turquoise':39,'Dark Azure':153,'Medium Azure':156,'Medium Blue':42,'Medium Lavender':157,'Lavender':154,'Bright Green':36,'Bright Light Orange':110,'Bright Light Yellow':103,'Bright Pink':104,'Light Aqua':152,'Light Bluish Gray':86,'Dark Bluish Gray':85,'Pearl Dark Gray':77,'Pearl Gold':115,'Pearl Light Gray':66,'Flat Silver':95,'Metallic Silver':67,'Metallic Gold':65,'Lime':34,'Olive Green':155,'Sand Blue':55,'Sand Green':48,'Sand Red':58,'Coral':220,'Magenta':71,'Yellowish Green':158};
const brickOwlColors={'Dark Stone Gray':'Dark Bluish Gray','Light Stone Gray':'Light Bluish Gray','Medium Stone Gray':'Light Bluish Gray'};
function partNo(t){let m=String(t).match(/-\s*No\s+([A-Za-z0-9]+)(?:\s*-|\s*$)/i);return m?m[1]:''}
function colorId(title,sku){let a=sku.split('-');if(a.length>=4&&/^\d+$/.test(a[a.length-1]))return a[a.length-1];let clean=cleanTitle(title);for(const name of Object.keys(colorIds).sort((a,b)=>b.length-a.length))if(clean.toLowerCase().startsWith(name.toLowerCase()+' '))return colorIds[name];return ''}
function imageUrl(row){let pn='',cid='';if(row.marketplace==='BRICK OWL'){let m=row.title.match(/\((\d+[a-z]?(?:\s*\/\s*\d+[a-z]?)*)\)\s*$/i);pn=m?m[1].split('/')[0].trim():'';cid=colorIds[brickOwlColors[row.color]||row.color]||'';}else if(row.marketplace==='BRICK LINK'){if(row.itemType!=='Part')return '';pn=row.partNumber;cid=colorId(row.title,'')}else{pn=partNo(row.title);cid=colorId(row.title,row.sku)}return pn&&cid?`https://img.bricklink.com/ItemImage/PN/${cid}/${encodeURIComponent(pn)}.png`:''}
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function state(){try{return JSON.parse(localStorage.getItem(sessionKey)||'{}')}catch{return {}}}
function save(confirmedKey){
  const st=state();
  st.picked=Object.fromEntries(rows.map(r=>[r.id,r.picked]));
  st.packed={...st.packed,...Object.fromEntries(packages.map(p=>[p.key,p.packed]))};
  if(confirmedKey)st.lastConfirmed=confirmedKey;
  localStorage.setItem(sessionKey,JSON.stringify(st));
}
// Excel-style sequence, starting at zero: A ... Z, AA ... AZ, BA.
function orderLetter(index){if(!Number.isSafeInteger(index)||index<0)throw Error('Invalid order label index.');let result='',n=index+1;while(n>0){n--;result=String.fromCharCode(65+n%26)+result;n=Math.floor(n/26)}return result}
// Brick Owl letters start at A; BrickLink continues after all Brick Owl orders.
function chronologicalOrderLabels(orderMap,marketplace){let dated=[...orderMap].map(([id,head])=>{let raw=head['Iso Order Time']||'',time=Date.parse(raw);if(!Number.isFinite(time))throw Error(marketplace+' order '+id+' has a missing or invalid order timestamp. Cannot assign chronological order labels.');return{id,time}});dated.sort((a,b)=>a.time-b.time||(a.id<b.id?-1:a.id>b.id?1:0));return new Map(dated.map((entry,index)=>[entry.id,orderLetter(index)]))}
function marketMarker(m,letter=''){let tag=`<div class='market-tag ${m==='BRICK OWL'?'brick-owl':m==='BRICK LINK'?'brick-link':'ebay'}' aria-label='${esc(m)}'>${esc(m.toUpperCase())}</div>`;if(!letter)return tag;return `<div class='market-marker' aria-label='${esc(m)} order bin ${esc(letter)}'><span class='order-letter' title='Order bin ${esc(letter)}' data-length='${letter.length}'>${esc(letter)}</span>${tag}</div>`}
// Brick Owl and BrickLink orders are packed at pick time. Keep the full
// checklist and its storage keys, but group only eBay rows for Pack.
function buildPackages(){
  const st=state(),map=new Map();
  const ebay=rows.filter(r=>r.marketplace==='eBay').sort((a,b)=>a.sourceIndex-b.sourceIndex);
  for(const r of ebay){
    const key=r.tracking?'TRACK:'+r.tracking:'ORDER:'+r.order;
    if(!map.has(key))map.set(key,{key,marketplace:r.marketplace,tracking:r.tracking,buyer:r.buyer||'Unknown buyer',orders:[],items:[],packed:!!st.packed?.[key]});
    const p=map.get(key);
    if(r.order&&!p.orders.includes(r.order))p.orders.push(r.order);
    p.items.push(r);
  }
  packages=[...map.values()];
}
// Derived from the entire batch, never the currently filtered picking list.
function letteredOrderProgress(){
  const groups=new Map();
  for(const r of rows){
    if(!r.orderLetter||!['BRICK OWL','BRICK LINK'].includes(r.marketplace))continue;
    const key=r.marketplace+'|'+r.order;
    if(!groups.has(key))groups.set(key,{key,letter:r.orderLetter,marketplace:r.marketplace,order:r.order,total:0,picked:0,pieces:0});
    const g=groups.get(key);g.total++;g.picked+=r.picked?1:0;g.pieces+=r.pieces;
  }
  return [...groups.values()].sort((a,b)=>a.letter.length-b.letter.length||a.letter.localeCompare(b.letter));
}
const trackerMedia=window.matchMedia('(max-width:599px), (max-width:760px) and (orientation:portrait), (max-width:760px) and (min-height:530px)');
function renderOrderTracker(){
  const tracker=$('#orderTracker'),badges=$('#orderBadges');
  if(trackerMedia.matches){if(tracker.parentElement!==$('#mobileTrackerAnchor'))$('#mobileTrackerAnchor').appendChild(tracker)}
  else if(tracker.parentElement!==$('#stats'))$('#stats .progress').after(tracker);
  const groups=letteredOrderProgress();
  tracker.hidden=mode!=='pick'||!groups.length;
  $('#mobileTrackerAnchor').hidden=tracker.hidden||!trackerMedia.matches;
  if(tracker.hidden)return;
  const ready=groups.filter(g=>g.picked===g.total).length;
  $('#orderReadyCount').textContent=`${ready} / ${groups.length} ready`;
  const oldScrollLeft=badges.scrollLeft,oldScrollTop=badges.scrollTop;
  badges.innerHTML=groups.map(g=>{
    const complete=g.picked===g.total,status=complete?'ready':g.picked?'in-progress':'waiting';
    const description=`Order ${g.letter}, ${g.marketplace}, ${g.order}: ${g.picked} of ${g.total} lots picked${complete?', ready to bag':''}`;
    return `<div class="tracker-badge ${status}" role="listitem" aria-label="${esc(description)}" title="${esc(description)}"><strong>${esc(g.letter)}</strong><span>${complete?'✓':`${g.picked}/${g.total}`}</span></div>`;
  }).join('');
  badges.scrollLeft=oldScrollLeft;badges.scrollTop=oldScrollTop;
}
if(trackerMedia.addEventListener)trackerMedia.addEventListener('change',renderOrderTracker);else trackerMedia.addListener(renderOrderTracker);
let completionTimer=null,noticeKey='';
function dismissCompletion(){clearTimeout(completionTimer);completionTimer=null;noticeKey='';$('#completionNotice').hidden=true;}
function showCompletion(g){
  clearTimeout(completionTimer);noticeKey=g.key;
  $('#completionNotice').hidden=false;
  $('#completionTitle').textContent=`Order ${g.letter} ✓`;
  $('#completionDetails').textContent=`${g.marketplace} · ${g.order} · ${g.total} of ${g.total} lots picked · ${g.pieces} pieces`;
  $('#completionLetter').textContent=g.letter;
  completionTimer=setTimeout(dismissCompletion,8000);
}
$('#dismissCompletion').onclick=dismissCompletion;
function togglePicked(r){
  const key=r.marketplace+'|'+r.order,wasPicked=r.picked;
  r.picked=!wasPicked;
  save();renderPick();
  if(wasPicked&&noticeKey===key)dismissCompletion();
  if(!wasPicked&&r.orderLetter){const g=letteredOrderProgress().find(g=>g.key===key);if(g&&g.picked===g.total)showCompletion(g)}
}
function updateStats(){let picked=rows.filter(r=>r.picked).length,total=rows.length,pct=total?Math.round(picked/total*100):0;if(mode==='pick'){$('#progressText').textContent=`${picked} / ${total}`;$('#pct').textContent=pct+'%';$('#bar').style.width=pct+'%'}else{let done=packages.filter(p=>p.packed).length,pt=packages.length,pp=pt?Math.round(done/pt*100):0;$('#progressText').textContent=`${done} / ${pt}`;$('#pct').textContent=pp+'%';$('#bar').style.width=pp+'%'}}
function renderPick(){mode='pick';$('#meta').textContent=sessionSummary;$('#workspaceTitle').textContent='Pick';$('#pickMode').setAttribute('aria-pressed','true');$('#packMode').setAttribute('aria-pressed','false');$('#progressText').setAttribute('aria-label','Picked items out of total');$('#pickMode').classList.add('on');$('#packMode').classList.remove('on');$('#filters').hidden=false;updateStats();renderOrderTracker();let shown=rows.filter(r=>filter==='all'||(filter==='picked'?r.picked:!r.picked));let html='',last='';for(const r of shown){if(r.bin!==last){html+=`<div class='group'>${ico('archive')}${esc(r.bin)}</div>`;last=r.bin}let u=imageUrl(r),img=u?`<div class='pickimgbox' data-img='${esc(u)}' title='Tap to enlarge'><img class='pickimg' src='${esc(u)}' alt='${esc(r.shortTitle)}'></div>`:`<div class='pickimgbox'><div class='noimg' role='img' aria-label='Image not available' title='Image not available'>${ico('camera')}<span>—</span></div></div>`;let detail=r.marketplace!=='eBay'?`Order ${esc(r.order)} · Lot ${esc(r.lot)} · ${r.pieces} pieces`:`Order ${esc(r.order)} · SKU ${esc(r.sku)} · ${r.units} listing unit${r.units==1?'':'s'} × QTY ${r.pack}`;html+=`<div class='pick-row'>${marketMarker(r.marketplace,r.orderLetter)}<button class='card ${r.picked?'picked':''}' data-id='${esc(r.id)}' aria-pressed='${r.picked}' aria-label='${esc(r.shortTitle)}, ${esc(r.marketplace)}, order ${esc(r.order)}, bin ${esc(r.bin)}, ${r.orderLetter?'order bin '+esc(r.orderLetter)+', ':''}${r.pieces} physical pieces, ${r.picked?'picked, tap to undo':'tap to pick'}'><div><div class='title'>${esc(r.shortTitle)}</div><div class='detail'>${detail}</div></div><div class='pickside'>${img}<div class='pick-amount'><div class='pick pickqty' title='Physical pieces'>× ${r.pieces}</div><span class='pick-state' aria-hidden='true'>${ico(r.picked?'check-circle':'circle')}</span></div></div></button></div>`}$('#list').innerHTML=html||`<div class='empty'>No ${filter} items.</div>`;document.querySelectorAll('.card').forEach(b=>b.onclick=e=>{if(e.target.closest('.pickimgbox[data-img]'))return;let r=rows.find(x=>x.id===b.dataset.id);togglePicked(r)});document.querySelectorAll('.pickimgbox[data-img]').forEach(x=>x.onclick=e=>{e.preventDefault();e.stopPropagation();$('#bigImg').src=x.dataset.img;$('#imgModal').hidden=false});const complete=rows.length>0&&rows.every(r=>r.picked);
  const canPack=complete&&packages.length>0;
  $('#packMode').disabled=!canPack;
  if(complete&&!packages.length)$('#workspaceTitle').textContent='Pick complete · No eBay packages';
  if(canPack&&!$('#startPack')){
    $('#sessionDetails').insertAdjacentHTML('afterend',`<div class='actions' id='packAction'><button class='startpack' id='startPack'>${ico('package')} ${packages.every(p=>p.packed)?'Review packing':'Start packing'} →</button></div>`);
    $('#startPack').onclick=startPacking;
  }else if(!canPack)$('#packAction')?.remove();
}
function startPacking(){
  if(!rows.length||!rows.every(r=>r.picked))return;
  buildPackages();
  if(!packages.length)return;
  packageIndex=packages.findIndex(p=>!p.packed);
  if(packageIndex===-1){
    const lastKey=state().lastConfirmed;
    const last=packages.findIndex(p=>p.key===lastKey);
    packageIndex=last<0?packages.length-1:last;
  }
  renderPack();
}
function showPackedScreen(){
  $('#list').innerHTML=`<section class="pack-finished">
    <div class="pack-success" role="status">
      <svg aria-hidden="true" focusable="false" viewBox="0 0 120 100">
        <path d="M13 52L45 84L107 16" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <strong>All eBay packages packed</strong>
    </div>
    <button type="button" id="reviewPackages">← Back to packages</button>
  </section>`;
  $('#reviewPackages').onclick=()=>renderPack(true);
  $('#reviewPackages').focus({preventScroll:true});
}
function renderPack(review=false){
  if(!packages.length||!rows.every(r=>r.picked))return;
  mode='pack';
  $('#list').scrollTop=0;
  $('#workspaceTitle').textContent='Pack';
  $('#pickMode').setAttribute('aria-pressed','false');
  $('#packMode').setAttribute('aria-pressed','true');
  $('#progressText').setAttribute('aria-label','Packed eBay packages out of total');
  $('#meta').textContent=`${packages.length} eBay package${packages.length===1?'':'s'}`;
  dismissCompletion();
  renderOrderTracker();
  $('#pickMode').classList.remove('on');
  $('#packMode').classList.add('on');
  $('#filters').hidden=true;
  $('#packAction')?.remove();
  updateStats();
  const finished=packages.every(pkg=>pkg.packed);
  if(finished&&!review)return showPackedScreen();
  packageIndex=Math.min(Math.max(packageIndex,0),packages.length-1);
  let p=packages[packageIndex],orders=p.orders.length,lines=p.items.length,pieces=p.items.reduce((s,r)=>s+r.pieces,0);let items=p.items.map(r=>{let u=imageUrl(r),img=u?`<div class='partimgbox' data-img='${esc(u)}'><img class='partimg' src='${esc(u)}' alt='${esc(r.shortTitle)}'></div>`:`<div class='partimgbox'><div class='noimg' role='img' aria-label='Image not available' title='Image not available'>${ico('camera')}<span>—</span></div></div>`;return `<div class='packline'>${marketMarker(r.marketplace,r.orderLetter)}<div class='packitem'><div class='packtext'><div class='packbin'>${ico('archive')} ${esc(r.bin)}</div><div class='packtitle'>${esc(r.shortTitle)}</div><div class='packqty' title='Physical pieces'>× ${r.pieces}</div><div class='detail'>Order ${esc(r.order)} · SKU ${esc(r.sku)}</div></div>${img}</div></div>`}).join('');let track=p.tracking?`<div class='tracking'><div class='label'>Confirm package tracking number</div><div class='num'>${esc(p.tracking)}</div></div>`:`<div class='combined'>⚠ NO TRACKING NUMBER — kept separate by order number</div>`;let comb=orders>1?`<div class='combined'>⚠ COMBINED SHIPMENT — ${orders} ORDERS<div class='orderids'>${p.orders.map(esc).join(' · ')}</div></div>`:`<div class='orderids'>${esc(p.marketplace)} · Order ${esc(p.orders[0]||'')}</div>`;$('#list').innerHTML=`<div class='package ${p.packed?'packed':''}'><div class='pkghead'><div><div class='pkgnum'>${ico('package')} ${packageIndex+1} / ${packages.length}</div><div class='buyer'>${esc(p.buyer)}</div></div><div class='check'>${p.packed?ico('check-circle')+' Packed':''}</div></div>${comb}${items}<div class='packsummary'>${lines} line item${lines==1?'':'s'} · ${pieces} physical piece${pieces==1?'':'s'}</div>${track.replace("class='tracking'","class='tracking packconfirm'")}<button class='packbtn' id='packedBtn'>${ico(p.packed?'refresh-cw':'check-circle')} ${p.packed?'Undo packed':'Mark packed'}</button><div class='navpack'><button id='prevPkg' aria-label='Previous package' ${packageIndex===0?'disabled':''}>←</button><button id='nextPkg' aria-label='Next package' ${packageIndex===packages.length-1?'disabled':''}>→</button></div>${finished?`<button type='button' id='finishReview'>Done</button>`:''}</div>`;document.querySelectorAll('.partimgbox[data-img]').forEach(x=>x.onclick=()=>{$('#bigImg').src=x.dataset.img;$('#imgModal').hidden=false});$('#packedBtn').onclick=()=>{
    p.packed=!p.packed;
    save(p.packed?p.key:null);
    if(p.packed){
      // Wrap around any skipped packages. Keep the last confirmed index for Back.
      for(let n=1;n<packages.length;n++){
        const next=(packageIndex+n)%packages.length;
        if(!packages[next].packed){packageIndex=next;break;}
      }
    }
    renderPack();
  };
  $('#prevPkg').onclick=()=>{packageIndex--;renderPack(true)};
  $('#nextPkg').onclick=()=>{packageIndex++;renderPack(true)};
  if(finished)$('#finishReview').onclick=startPacking;
}
function fileTable(t,required){let a=parseCSV(t);let hi=a.findIndex(r=>required.every(n=>r.includes(n)));if(hi<0)throw Error('Missing CSV headers: '+required.join(', '));let h=a[hi];let named=h.filter(Boolean);if(new Set(named).size!==named.length)throw Error('Duplicate CSV header.');let result=[];for(let j=hi+1;j<a.length;j++){let raw=a[j];if(!raw.some(x=>String(x).trim()))continue;result.push({r:Object.fromEntries(h.map((n,i)=>[n,String(raw[i]??'').trim()])),line:j})}return result}
function parseEbay(t){let a=fileTable(t,['Order Number','Item Title','Buyer Username']);let lastOrder='',lastBuyer='',data=[];for(let {r,line} of a){if(r['Order Number'])lastOrder=r['Order Number'];if(r['Buyer Username'])lastBuyer=r['Buyer Username'];let title=r['Item Title'];if(!title)continue;if(!lastOrder)throw Error('eBay item is missing an order number at row '+(line+1));let units=Number(r['Quantity']||1),m=title.match(/QTY\s*(\d+)/i),pack=m?Number(m[1]):1;if(!Number.isSafeInteger(units)||units<=0||!Number.isSafeInteger(pack)||pack<=0)throw Error('Invalid eBay quantity for order '+lastOrder);let sku=r['Custom Label']||'',id=[lastOrder,sku,title,line].join('|');data.push({id:'EBAY|'+id,legacyId:id,marketplace:'eBay',order:lastOrder,buyer:r['Buyer Username']||lastBuyer,tracking:r['Tracking Number']||'',sku,lot:'',bin:sku.split('-')[0]||'UNKNOWN',title,shortTitle:cleanTitle(title),units,pack,pieces:units*pack,sourceIndex:line})}if(!data.length)throw Error('No eBay items were found.');return data}
function parseBrickOwl(ordersCSV,itemsCSV){let orderRows=fileTable(ordersCSV,['Order Id','Total Lots','Total Quantity']),itemRows=fileTable(itemsCSV,['Order Id','Ordered Quantity','Personal Note','Name']);if(!orderRows.length)throw Error('Brick Owl orders export has no orders.');let orderMap=new Map();for(let {r} of orderRows){let o=r['Order Id'];if(!o||orderMap.has(o))throw Error('Duplicate or missing Brick Owl order ID: '+o);orderMap.set(o,r)}let labels=chronologicalOrderLabels(orderMap,'Brick Owl'),totals=new Map(),data=[];for(let {r,line} of itemRows){let order=r['Order Id'],head=orderMap.get(order);if(!head)throw Error('Brick Owl item references absent order '+order);let ordered=Number(r['Ordered Quantity']),refunded=Number(r['Refunded Quantity']||0);if(!Number.isSafeInteger(ordered)||ordered<0||!Number.isSafeInteger(refunded)||refunded<0||refunded>ordered)throw Error('Invalid quantity in Brick Owl order '+order);if(refunded>0)throw Error('Brick Owl order '+order+' contains refunded quantities; verify the exports before packing.');let bin=(r['Personal Note']||'').trim();if(!bin)throw Error('Brick Owl order '+order+' has a missing bin (Personal Note) on lot '+(r['Lot Id']||line));if(!ordered)continue;let n=totals.get(order)||{lots:0,pieces:0};n.lots++;n.pieces+=ordered;totals.set(order,n);let lot=r['Lot Id'];data.push({id:['BRICK_OWL',order,lot,line].join('|'),marketplace:'BRICK OWL',order,orderLetter:labels.get(order),buyer:head['Customer Username']||head['Buyer Name']||'Brick Owl buyer',tracking:'',sku:bin,lot,bin,title:r['Name'],shortTitle:cleanTitle(r['Name']),color:r['Color Name'],units:1,pack:ordered,pieces:ordered,sourceIndex:100000+line})}for(let [id,head] of orderMap){let n=totals.get(id)||{lots:0,pieces:0},expectedLots=Number(head['Total Lots']),expectedPieces=Number(head['Total Quantity']);if(!Number.isSafeInteger(expectedLots)||!Number.isSafeInteger(expectedPieces)||expectedLots!==n.lots||expectedPieces!==n.pieces)throw Error('Brick Owl order '+id+' does not reconcile: '+n.lots+'/'+expectedLots+' lots, '+n.pieces+'/'+expectedPieces+' pieces. Import stopped to prevent incorrect packing.')}return data}
// BrickLink ordercsv exports contain a summary row, then its lot rows with blank Order ID.
// Date is US M/D/YYYY; report order is the tie-breaker because no time is exported.
function brickLinkDate(raw,id){let m=String(raw).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)throw Error('BrickLink order '+id+' has an invalid Order Date (expected M/D/YYYY).');let month=Number(m[1]),day=Number(m[2]),year=Number(m[3]),d=new Date(Date.UTC(year,month-1,day));if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)throw Error('Invalid BrickLink date for order '+id);return d.getTime()}
function blPositive(raw,name){if(!/^\d+$/.test(String(raw))||!Number.isSafeInteger(Number(raw))||Number(raw)<=0)throw Error('Invalid '+name+': '+raw);return Number(raw)}
function parseBrickLink(t,offset=0){let a=fileTable(t,['Order ID','Order Date','Buyer','Total Lots','Total Items','Item Description','My Remarks','Qty','Item Number','Item Type','Inv ID']),heads=new Map(),data=[],current=null;for(let {r,line} of a){let id=r['Order ID'];if(id){if(!/^\d+$/.test(id)||heads.has(id))throw Error('Duplicate or invalid BrickLink order ID: '+id);current={id,buyer:r['Buyer']||'BrickLink buyer',time:brickLinkDate(r['Order Date'],id),index:heads.size,lots:blPositive(r['Total Lots'],'BrickLink total lots for '+id),pieces:blPositive(r['Total Items'],'BrickLink total items for '+id),actualLots:0,actualPieces:0};if(/cancel|refund/i.test(r['Order Status']||''))throw Error('BrickLink order '+id+' is cancelled or refunded; verify the report before packing.');heads.set(id,current)}let title=r['Item Description'],hasItem=title||r['Qty']||r['Item Number']||r['Inv ID'];if(!hasItem){if(!id)throw Error('Unrecognized BrickLink row '+(line+1));continue}if(!current)throw Error('BrickLink item precedes its order header at row '+(line+1));if(!title||!r['Item Number'])throw Error('BrickLink order '+current.id+' has an incomplete item at row '+(line+1));let qty=blPositive(r['Qty'],'BrickLink quantity for '+current.id),bin=r['My Remarks'];if(!bin)throw Error('BrickLink order '+current.id+' has a missing bin (My Remarks) at row '+(line+1));let lot=r['Inv ID'];current.actualLots++;current.actualPieces+=qty;data.push({id:['BRICK_LINK',current.id,lot,line].join('|'),marketplace:'BRICK LINK',order:current.id,buyer:current.buyer,tracking:'',sku:bin,lot,bin,title,shortTitle:title,partNumber:r['Item Number'],itemType:r['Item Type'],units:1,pack:qty,pieces:qty,sourceIndex:200000+line})}if(!heads.size)throw Error('BrickLink report has no orders.');for(let h of heads.values())if(h.lots!==h.actualLots||h.pieces!==h.actualPieces)throw Error('BrickLink order '+h.id+' does not reconcile: '+h.actualLots+'/'+h.lots+' lots, '+h.actualPieces+'/'+h.pieces+' pieces. Import stopped to prevent incorrect packing.');let labels=new Map([...heads.values()].sort((a,b)=>a.time-b.time||a.index-b.index).map((h,i)=>[h.id,orderLetter(offset+i)]));return data.map(r=>({...r,orderLetter:labels.get(r.order)}))}
function reportType(t){let h=parseCSV(t).slice(0,6);if(h.some(r=>r.includes('Order Number')&&r.includes('Item Title')))return 'ebay';if(h.some(r=>r.includes('Order Id')&&r.includes('Total Lots')&&r.includes('Total Quantity')))return 'boOrders';if(h.some(r=>r.includes('Order Id')&&r.includes('Ordered Quantity')))return 'boItems';if(h.some(r=>r.includes('Order ID')&&r.includes('Item Description')&&r.includes('My Remarks')&&r.includes('Total Items')))return 'brickLink';return ''}
async function parseOrderZip(file){if(typeof JSZip==='undefined')throw Error('ZIP reader could not load. Refresh the application.');let zip=await JSZip.loadAsync(file,{checkCRC32:true}),candidate=Object.values(zip.files).filter(e=>!e.dir&&/\.csv$/i.test(e.name)&&!e.name.split('/').some(s=>s==='__MACOSX'||s.startsWith('._')));if(!candidate.length||candidate.length>4)throw Error('The ZIP must contain 1–4 supported CSV reports. Found '+candidate.length+'.');let files=await Promise.all(candidate.map(async f=>{if(f._data&&f._data.uncompressedSize>10*1024*1024)throw Error('CSV is too large.');return{name:f.name,text:await f.async('string')}})),reports={};for(let f of files){let type=reportType(f.text);if(!type)throw Error('Unrecognized CSV in ZIP: '+f.name);if(reports[type])throw Error('Duplicate report type in ZIP: '+f.name);reports[type]=f.text}if(!!reports.boOrders!==!!reports.boItems)throw Error('Brick Owl requires both orders and order-items CSVs.');let ebay=reports.ebay?parseEbay(reports.ebay):[],bo=reports.boOrders?parseBrickOwl(reports.boOrders,reports.boItems):[],offset=new Set(bo.map(r=>r.order)).size,bl=reports.brickLink?parseBrickLink(reports.brickLink,offset):[];let result=[...ebay,...bo,...bl];if(!result.length)throw Error('No picking items were found.');return nativeLines(result)}
function parseSingleCSV(t){let type=reportType(t);if(type==='ebay')return parseEbay(t);if(type==='brickLink')return nativeLines(parseBrickLink(t));throw Error('Choose an eBay or BrickLink CSV, or a ZIP containing both Brick Owl reports.');}
async function loadRows(data,f,standalone,seq=++importSequence){
 nativeLines(data)
 const key=await batchKey(data)
 if(seq!==importSequence)return
 if(!localStorage.getItem(key)&&localStorage.getItem('rcbs-picker:'+f.name+':'+f.size)&&!confirm('An earlier version saved progress for a file with this name and size. Its contents cannot be verified. Start a fresh checklist? Cancel to leave the current batch unchanged.'))return
 dismissCompletion();sessionKey=key;let old=state();rows=data.map(r=>({...r,picked:!!(old.picked&&(old.picked[r.id]||(standalone&&old.picked[r.legacyId])))}));rows.sort((a,b)=>natural(a.bin,b.bin)||natural(a.shortTitle,b.shortTitle));buildPackages();let ebayRows=rows.filter(r=>r.marketplace==='eBay'),boRows=rows.filter(r=>r.marketplace==='BRICK OWL'),blRows=rows.filter(r=>r.marketplace==='BRICK LINK'),orders=new Set(rows.map(r=>r.marketplace+'|'+r.order)).size,units=ebayRows.reduce((s,r)=>s+r.units,0),pieces=rows.reduce((s,r)=>s+r.pieces,0);$('#stats').hidden=false;$('#filters').hidden=false;$('#modebar').hidden=false;sessionSummary=standalone&&!blRows.length?`${orders} orders · ${packages.length} eBay package${packages.length===1?'':'s'} · ${rows.length} line items · ${units} listing units · ${pieces} physical pieces`:`${orders} orders (${new Set(ebayRows.map(r=>r.order)).size} eBay + ${new Set(boRows.map(r=>r.order)).size} Brick Owl + ${new Set(blRows.map(r=>r.order)).size} BrickLink) · ${packages.length} eBay package${packages.length===1?'':'s'} · ${rows.length} line items · ${units} eBay listing units · ${boRows.length} Brick Owl lots · ${blRows.length} BrickLink lots · ${pieces} physical pieces`;$('#fname').textContent=f.name;mode='pick';filter='all';document.querySelectorAll('[data-f]').forEach(x=>{x.classList.toggle('on',x.dataset.f==='all');x.setAttribute('aria-pressed',String(x.dataset.f==='all'))});renderPick()}
$('#file').onchange=async e=>{let f=e.target.files[0];if(!f)return;const seq=++importSequence;try{const isZip=/\.zip$/i.test(f.name),isCsv=/\.csv$/i.test(f.name);if(!isZip&&!isCsv)throw Error('Choose a supported ZIP or a single eBay or BrickLink CSV.');let data=isZip?await parseOrderZip(f):parseSingleCSV(await f.text());await loadRows(data,f,isCsv,seq)}catch(err){if(seq===importSequence)alert('Could not import orders: '+(err.message||err))}finally{e.target.value=''}};
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});renderPick()});$('#reset').onclick=()=>{if(confirm('Reset every item to unpicked and every package to unpacked?')){dismissCompletion();rows.forEach(r=>r.picked=false);packages.forEach(p=>p.packed=false);localStorage.removeItem(sessionKey);mode='pick';renderPick()}};$('#pickMode').onclick=renderPick;$('#packMode').onclick=startPacking;
$('#closeImg').onclick=()=>{$('#imgModal').hidden=true;$('#bigImg').src=''};$('#imgModal').onclick=e=>{if(e.target.id==='imgModal'){$('#imgModal').hidden=true;$('#bigImg').src=''}};
document.addEventListener('error',event=>{const image=event.target;if(!(image instanceof HTMLImageElement)||!image.matches('.pickimg, .partimg'))return;const box=image.parentElement;if(!box)return;box.removeAttribute('data-img');box.innerHTML=`<div class='noimg' role='img' aria-label='Image not available' title='Image not available'>${ico('camera')}<span>—</span></div>`},true);

let viewportFrame=0;
function measureViewport(){cancelAnimationFrame(viewportFrame);viewportFrame=requestAnimationFrame(()=>{const v=window.visualViewport;if(v&&Math.abs(v.scale-1)<0.01&&v.height>0){document.documentElement.style.setProperty('--visible-height',Math.floor(v.height)+'px');}else document.documentElement.style.removeProperty('--visible-height');});}
window.addEventListener('resize',measureViewport);window.addEventListener('pageshow',measureViewport);if(window.visualViewport)window.visualViewport.addEventListener('resize',measureViewport);measureViewport();
