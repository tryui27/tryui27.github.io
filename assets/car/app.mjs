import {number,autoTax,maintenance,replacement} from './engine.mjs';
import {TAX,DEFAULTS} from './tax-data.mjs';
const $=id=>document.getElementById(id),kind=document.body.dataset.tool;
const fmt=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:0});
const yen=x=>fmt.format(Math.round(x))+'円',signed=x=>(x>0?'+':x<0?'−':'')+yen(Math.abs(x));
const KEYS=Object.keys(DEFAULTS.a),KEY='sontoku:car-transfer:v1';
// Central defaults also become the native form-reset values. HTML values are a no-JS fallback.
for(const pref of ['a','b'])for(const key of KEYS){
  const el=$(pref+'-'+key),raw=DEFAULTS[pref][key],value=typeof raw==='number'?new Intl.NumberFormat('ja-JP',{maximumFractionDigits:4}).format(raw):String(raw);
  if(el.tagName==='SELECT')for(const option of el.options)option.defaultSelected=option.value===value;
  else el.defaultValue=value;
  el.value=value;
}
let valid=false,latest=null,ga=false,counted=false,timer;
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function add(parent,tag,text,cls){const e=node(tag,text,cls);parent.append(e);return e;}
function clear(e){e.replaceChildren();}
function metric(parent,label,value,cls=''){const e=add(parent,'div',undefined,'metric');add(e,'span',label);add(e,'strong',value,cls);}
function tile(label,value){const e=add($('summary-tiles'),'div',undefined,'tile');add(e,'span',label);add(e,'strong',value);}
function read(id,errors){const el=$(id);try{const val=number(el.value,{min:Number(el.dataset.min),max:Number(el.dataset.max),integer:el.dataset.integer==='true',optional:el.hasAttribute('data-optional')});el.removeAttribute('aria-invalid');$(id+'-err').textContent='';return val;}catch(e){el.setAttribute('aria-invalid','true');$(id+'-err').textContent=e.message;errors.push(id);return null;}}
function car(prefix,errors){const v={};for(const key of KEYS){const id=prefix+'-'+key;v[key]=$(id).hasAttribute('data-number')?read(id,errors):$(id).value;}
  if(v.taxMode==='auto'){
    const t=autoTax(v);if(t){v.tax=t.amount;$(prefix+'-tax').value=fmt.format(t.amount);$(prefix+'-tax').removeAttribute('aria-invalid');$(prefix+'-tax-err').textContent='';const pos=errors.indexOf(prefix+'-tax');if(pos>=0)errors.splice(pos,1);$(prefix+'-tax-note').textContent=`${TAX.fiscalYear}年度：${t.reason}。手動修正できます。`;}
    else{errors.push(prefix+'-taxMode');$(prefix+'-tax-note').textContent='この条件では自動判定できません。車両条件を確認するか「納税額を手動入力」を選んでください。';}
  }else $(prefix+'-tax-note').textContent='手動入力の税額を使用しています。納税通知書の年額を確認してください。';
  document.querySelector('#'+prefix+'-card .simple-assumptions').textContent=`現在の詳細条件：車検${v.interval}年ごと、整備費 年${yen(v.maintenance??0)}、その他 年${yen(v.other??0)}。詳細モードで変更できます。`;
  return v;
}
function table(parent,caption,headers,rows){const wrap=add(parent,'div',undefined,'table-scroll'),t=add(wrap,'table');add(t,'caption',caption);const tr=add(add(t,'thead'),'tr');headers.forEach(x=>{const h=add(tr,'th',x);h.scope='col';});const b=add(t,'tbody');rows.forEach(row=>{const tr=add(b,'tr');row.forEach((x,i)=>{const c=add(tr,i?'td':'th',x);if(!i)c.scope='row';});});return t;}
const labels=['燃料費','自動車税','任意保険','車検（年平均）','駐車場','整備費','その他'];
function breakdown(parent,c,title){const e=add(parent,'section');add(e,'h3',title);const chart=add(e,'div',undefined,'bars');c.parts.forEach((value,i)=>{const row=add(chart,'div',undefined,'bar-row');add(row,'span',labels[i]);const track=add(row,'div',undefined,'track'),fill=add(track,'div',undefined,'fill');fill.style.width=(c.annual?value/c.annual*100:0)+'%';add(row,'strong',yen(value));});}
function svgElement(tag,attrs,text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
function lineChart(parent,r){add(parent,'h3','0〜10年の累計支出');const legend=add(parent,'div',undefined,'chart-legend');for(const [txt,cls]of [['乗り続ける','old'],['買い替える','new']]){const e=add(legend,'span',txt,cls);e.prepend(node('i'));}
  const width=Math.max(300,Math.min(700,parent.clientWidth));
  const svg=svgElement('svg',{viewBox:`0 0 ${width} 340`,role:'img','aria-label':'累計支出の比較。オレンジが乗り続ける場合、青が買い替える場合。詳しい数値は下の表。',class:'chart'});
  svg.append(svgElement('title',{},'0〜10年間の累計支出比較'));
  const lo=Math.min(0,...r.keep,...r.buy),hi=Math.max(1,...r.keep,...r.buy),span=hi-lo;
  const x=m=>76+m/120*(width-92),y=v=>285-(v-lo)/span*240;
  for(let i=0;i<=4;i++){const v=lo+span*i/4;svg.append(svgElement('line',{x1:76,x2:width-16,y1:y(v),y2:y(v),stroke:'#dce3ef'}));svg.append(svgElement('text',{x:68,y:y(v)+5,'text-anchor':'end'},fmt.format(v/10000)));}
  svg.append(svgElement('text',{x:15,y:25},'万円'));
  for(let i=0;i<=10;i+=2)svg.append(svgElement('text',{x:x(i*12),y:315,'text-anchor':'middle'},i+'年'));
  for(const [values,color]of [[r.keep,'#d48224'],[r.buy,'#285ada']]){svg.append(svgElement('polyline',{points:values.map((v,m)=>x(m)+','+y(v)).join(' '),fill:'none',stroke:color,'stroke-width':3,'vector-effect':'non-scaling-stroke'}));}
  parent.append(svg);add(parent,'p','年平均の維持費を月に均等配分し、ローン返済と指定月の修理を加算。将来の売却はこのグラフに含めません。','help');
}
function when(m){return m===0?'開始時点':`${Math.floor(m/12)}年${m%12}か月後`;}
function renderCost(a,b,two){const ca=maintenance(a),cb=two?maintenance(b):null;
  $('verdict').textContent=two?(Math.abs(ca.annual-cb.annual)<.5?'2台の年間維持費は同額です':`${ca.annual<cb.annual?'車A':'車B'}が年間 ${yen(Math.abs(ca.annual-cb.annual))} 安い`):`車Aの維持費は月平均 ${yen(ca.monthly)}`;
  tile('車Aの年間維持費',yen(ca.annual));tile('車Aの月間維持費',yen(ca.monthly));if(two)tile('車Bの年間維持費',yen(cb.annual));
  const out=$('result-body');table(out,'期間別の維持費（購入代・ローンを除く）',two?['期間','車A','車B','A − B']:['期間','車A'],[1/12,1,3,5,10].map(y=>[y===1/12?'月平均':`${y}年間`,yen(ca.annual*y),...(two?[yen(cb.annual*y),signed((ca.annual-cb.annual)*y)]:[])]));
  if(two)add(out,'p','差額 A − B がプラスなら車B、マイナスなら車Aの維持費が安い計算です。','help');
  const charts=add(out,'div',undefined,'two-breakdowns');breakdown(charts,ca,'車A：年間維持費の内訳');if(two)breakdown(charts,cb,'車B：年間維持費の内訳');
}
function renderReplace(a,b,p,resales){const r=replacement(a,b,p),out=$('result-body');latest={a,b,p,r};const gap=r.gaps[120];
  $('verdict').textContent=Math.abs(gap)<.5?'10年間の累計支出は同額です':`10年間の累計支出は「${gap>0?'買い替え':'乗り続ける'}」が ${yen(Math.abs(gap))} 少ない`;
  tile('現在の年間維持費',yen(r.old.annual));tile('買い替え後の年間維持費',yen(r.next.annual));tile('年間節約額',signed(r.saving));
  const m=add(out,'div',undefined,'metrics');metric(m,'月間節約額',signed(r.saving/12),r.saving>=0?'positive':'negative');metric(m,'買い替え実質負担額',yen(r.burden));
  metric(m,'維持費だけの簡易回収年数',r.simpleYears===null?'維持費の節約では回収できません':r.simpleYears===0?'追加負担なし':r.simpleYears.toFixed(1)+'年');
  metric(m,'累計支出の最初の損益分岐点',r.first<0?'10年以内に到達しません':when(r.first));
  add(out,'p',r.first<0?'比較開始から10年まで、買い替えの累計支出が乗り続ける費用を上回ります。':r.stable===r.first?'この時点以降、10年目まで買い替えの累計支出が同額以下になります。':`途中で費用差が再逆転します。10年目まで買い替えが同額以下で続くのは${r.stable<0?'この比較期間内にはありません':when(r.stable)+'以降です'}。`,'notice');
  add(out,'p','簡易回収年数は、ローン利息・修理費・支払い時期を除く目安です。損益分岐点は月末単位の累計支出を比較し、将来売却・資産価値を含めません。','help');
  lineChart(out,r);
  table(out,'3年・5年・10年の総支出差（将来売却前）',['期間','乗り続ける','買い替える','節約額：継続 − 買替'],[3,5,10].map(y=>[y+'年後',yen(r.keep[y*12]),yen(r.buy[y*12]),signed(r.gaps[y*12])]));
  table(out,'各時点で残るローン元本（上の累計支出には未計上）',['期間','現在のローン','買い替えローン'],[3,5,10].map(y=>[y+'年後',yen(r.oldLoan.balance[y*12]),yen(r.newLoan.balance[y*12])]));
  add(out,'p','3・5年時点は支払いの先送りで有利に見える場合があります。残債も確認してください。10年時点では入力可能な全ローン（最長120か月）が完済します。','help');
  table(out,'ローンと初期支出',['内訳','金額'],[['買い替え時の現金負担（借入前の実質負担 − 新規借入）',yen(r.buy[0])],['現在ローンの今後の月額返済',yen(r.oldLoan.payment)],['現在ローンの今後の利息合計',yen(r.oldLoan.interest)],['新しいローンの月額返済',yen(r.newLoan.payment)],['新しいローンの利息合計',yen(r.newLoan.interest)]]);
  add(out,'h3','将来売却する場合の比較');
  const rows=[];for(const y of [3,5,10]){const va=resales['a'+y],vb=resales['b'+y];if(va===null&&vb===null){rows.push([y+'年後','未考慮','未考慮','両方の売却価格が未入力']);continue;}if(va===null||vb===null){rows.push([y+'年後','—','—','両方の売却価格を入力してください']);continue;}
    const ka=r.keep[y*12]+r.oldLoan.balance[y*12]-va,kb=r.buy[y*12]+r.newLoan.balance[y*12]-vb;rows.push([y+'年後',yen(ka),yen(kb),signed(ka-kb)]);}
  table(out,'売却・残債精算後の実質費用（任意入力）',['時点','乗り続ける','買い替える','節約額：継続 − 買替'],rows);
  add(out,'p','各時点の累計支出＋その時点の残債−入力した売却価格。売却価格0円と未入力は区別します。予測価格は保証されず、売却時の手数料は価格から差し引いて入力してください。','help');
}
function render(){try{
  valid=false;const errors=[],two=kind==='replace'||$('compare-two').checked;
  $('b-card').hidden=!two;document.querySelector('.vehicle-grid').classList.toggle('single',!two);
  const a=car('a',errors),b=two?car('b',errors):{...DEFAULTS.b};const p={},resales={};
  if(kind==='replace'){
    for(const id of ['price','fees','discount','sale','debt','repair','repairMonth'])p[id]=read(id,errors);
    p.useLoan=$('useLoan').checked;$('old-loan-fields').hidden=!(p.debt>0);$('new-loan-fields').hidden=!p.useLoan;
    p.oldApr=p.debt>0?read('oldApr',errors):0;p.oldMonths=p.debt>0?read('oldMonths',errors):1;
    p.borrowing=p.useLoan?read('borrowing',errors):0;p.newApr=p.useLoan?read('newApr',errors):0;p.newMonths=p.useLoan?read('newMonths',errors):1;
    for(const y of [3,5,10])for(const pref of ['a','b'])resales[pref+y]=read(`resale-${pref}-${y}`,errors);
  }
  clear($('summary-tiles'));clear($('result-body'));
  if(errors.length){$('verdict').textContent='入力を確認してください';$('errors').hidden=false;$('errors').textContent='未入力または範囲外の項目があります。詳細欄も確認してください。';if(errors.some(id=>$(id)?.closest('.detail-fields')))setMode(true);return;}
  if(kind==='cost')renderCost(a,b,two);else renderReplace(a,b,p,resales);
  $('errors').hidden=true;valid=true;latest={...latest,a,b};$('runtime-error').hidden=true;
  document.querySelectorAll('#result-body td').forEach(e=>{if(e.textContent.startsWith('+'))e.classList.add('positive');if(e.textContent.startsWith('−'))e.classList.add('negative');});
}catch(e){clear($('result-body'));clear($('summary-tiles'));$('verdict').textContent='条件を確認してください';$('errors').hidden=false;$('errors').textContent=e.message;}}
function setMode(detail){document.body.classList.toggle('detailed',detail);$('simple-mode').setAttribute('aria-pressed',String(!detail));$('detail-mode').setAttribute('aria-pressed',String(detail));}
$('simple-mode').onclick=()=>setMode(false);$('detail-mode').onclick=()=>setMode(true);
$('calculator').addEventListener('submit',e=>e.preventDefault());
$('calculator').addEventListener('input',e=>{if(/^[ab]-tax$/.test(e.target.id))$(e.target.id.slice(0,1)+'-taxMode').value='manual';clearTimeout(timer);timer=setTimeout(()=>{render();if(ga&&valid&&!counted){window.gtag('event','car_calculator_used');counted=true;}},120);});
$('calculator').addEventListener('change',()=>{clearTimeout(timer);render();});
$('calculator').addEventListener('focusout',e=>{const el=e.target;if(el.matches('[data-number]')){try{const n=number(el.value,{optional:el.hasAttribute('data-optional')});if(n!==null)el.value=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:4}).format(n);}catch(_){}}});
$('reset').onclick=()=>{$('reset-confirm').hidden=false;$('reset-yes').focus();};
$('reset-no').onclick=()=>{$('reset-confirm').hidden=true;$('reset').focus();};
$('reset-yes').onclick=()=>{clearTimeout(timer);HTMLFormElement.prototype.reset.call($('calculator'));setMode(false);try{sessionStorage.removeItem(KEY);}catch(_){}$('transfer-status').textContent='';$('reset-confirm').hidden=true;render();$('reset').focus();};
$('transfer').onclick=()=>{clearTimeout(timer);render();if(!valid){$('transfer-status').textContent='入力エラーを修正してから引き継いでください。';return;}try{sessionStorage.setItem(KEY,JSON.stringify({version:1,expires:Date.now()+1800000,target:kind==='cost'?'replace':'cost',a:latest.a,b:latest.b}));location.assign(kind==='cost'?'/car-replace/':'/car-cost/');}catch(_){$('transfer-status').textContent='このブラウザでは一時保存できません。入力を引き継がずに開いてください。';}};
try{const raw=sessionStorage.getItem(KEY);if(raw){sessionStorage.removeItem(KEY);if(raw.length<10000){const data=JSON.parse(raw);if(data.version===1&&data.target===kind&&Number.isFinite(data.expires)&&data.expires>Date.now()&&data.expires<=Date.now()+1800000){for(const pref of ['a','b'])for(const k of KEYS){const value=data[pref]?.[k],el=$(pref+'-'+k);if(typeof value==='number'&&Number.isFinite(value)||typeof value==='string'&&value.length<50){el.value=String(value);}}if(kind==='cost')$('compare-two').checked=true;setMode(true);$('transfer-status').textContent='維持費の入力を引き継ぎました。';}}}}catch(_){$('transfer-status').textContent='引き継ぎデータを読み込めませんでした。初期値を確認してください。';}
render();
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(render,150);});
// Keep the existing production-only analytics policy; never include field values.
if(location.origin==='https://tryui27.github.io'){
  const beacon=document.createElement('script');beacon.type='module';beacon.src='https://static.cloudflareinsights.com/beacon.min.js';beacon.dataset.cfBeacon=JSON.stringify({token:'03471727cda3453fb627c3b456bc0070'});document.body.append(beacon);$('analytics-choice').hidden=false;
}
$('analytics-no').onclick=()=>{$('analytics-choice').hidden=true;};
$('analytics-yes').onclick=()=>{$('analytics-choice').hidden=true;if(ga||location.origin!=='https://tryui27.github.io')return;ga=true;window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments);};window.gtag('js',new Date());window.gtag('config','G-89P0K2XWLD',{allow_google_signals:false,allow_ad_personalization_signals:false});const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-89P0K2XWLD';document.head.append(s);};
