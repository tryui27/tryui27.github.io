import {TAX} from './tax-data.mjs';
export function number(raw,{min=0,max=100000000,integer=false,optional=false}={}) {
  const s=String(raw).normalize('NFKC').trim();
  if(s==='') {if(optional)return null;throw Error('数値を入力してください。');}
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,4})?$/.test(s))throw Error('0以上の数値を入力してください。');
  const n=Number(s.replaceAll(',',''));
  if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error(`${min.toLocaleString('ja-JP')}〜${max.toLocaleString('ja-JP')}の${integer?'整数':'数値'}を入力してください。`);
  return n;
}
export function autoTax(v) {
  if(!['kei','regular'].includes(v.kind)||!['gasoline','hybrid','diesel'].includes(v.engine))return null;
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(v.registered))return null;
  if(v.registered<'1900-01'||v.registered>`${TAX.fiscalYear+1}-03`)return null;
  if(v.kind==='kei'&&(v.cc>660||v.engine==='diesel'))return null;
  if(!Number.isFinite(v.cc)||v.cc<=0||v.cc>10000)return null;
  const years=v.engine==='diesel'?11:13;
  const aged=v.engine!=='hybrid'&&v.registered<=`${TAX.fiscalYear-years}-03`;
  if(v.kind==='kei')return {amount:TAX.kei[aged?'aged':v.registered<'2015-04'?'old':'modern'],reason:aged?'13年経過の重課':'初度検査年月による標準税額'};
  const i=TAX.limits.findIndex(n=>v.cc<=n);
  return {amount:(aged?TAX.aged:v.registered<'2019-10'?TAX.old:TAX.modern)[i],reason:aged?`${years}年経過の重課`:v.registered<'2019-10'?'2019年9月以前の標準税額':'2019年10月以降の標準税額'};
}
export function maintenance(v) {
  if(!Number.isFinite(v.efficiency)||v.efficiency<=0||!Number.isFinite(v.interval)||v.interval<=0)throw Error('燃費と車検間隔は0より大きい値が必要です。');
  for(const k of ['km','fuel','tax','insurance','inspection','parking','maintenance','other'])if(!Number.isFinite(v[k])||v[k]<0)throw Error('費用には0以上の数値が必要です。');
  const parts=[v.km/v.efficiency*v.fuel,v.tax,v.insurance,v.inspection/v.interval,v.parking*12,v.maintenance,v.other];
  const annual=parts.reduce((a,b)=>a+b,0);return {parts,annual,monthly:annual/12};
}
// Monthly fixed-rate amortization. No bonus/balloon payments. No rounding until display.
export function loan(principal,apr,months) {
  if(!Number.isFinite(principal)||principal<0||!Number.isFinite(apr)||apr<0||apr>30||!Number.isInteger(months)||months<1||months>120)throw Error('ローン条件が範囲外です。');
  const r=apr/1200;
  const payment=principal===0?0:r===0?principal/months:principal*r/(-Math.expm1(-months*Math.log1p(r)));
  const paid=[0],balance=[principal];let b=principal;
  for(let m=1;m<=120;m++) {
    let pay=0;
    if(m<=months&&b>0){const interest=b*r;pay=m===months?b+interest:Math.min(payment,b+interest);b=Math.max(0,b+interest-pay);}
    paid.push(paid[m-1]+pay);balance.push(b);
  }
  return {payment,paid,balance,interest:paid[120]-principal};
}
export function replacement(a,b,p) {
  const old=maintenance(a),next=maintenance(b);
  const purchase=p.price+p.fees-p.discount;
  if(purchase<0)throw Error('値引き額が購入価格と諸費用の合計を超えています。');
  const burden=purchase-p.sale+p.debt;
  const borrowing=p.useLoan?p.borrowing:0;
  if(borrowing>Math.max(0,burden))throw Error('新しい借入額は、売却・残債精算後の実質負担額以下にしてください。');
  const oldLoan=loan(p.debt,p.oldApr,p.oldMonths),newLoan=loan(borrowing,p.newApr,p.newMonths);
  const keep=[],buy=[];
  for(let m=0;m<=120;m++) {
    keep.push(old.monthly*m+oldLoan.paid[m]+(m>=p.repairMonth?p.repair:0));
    buy.push(burden-borrowing+next.monthly*m+newLoan.paid[m]);
  }
  const gaps=keep.map((x,i)=>x-buy[i]);
  const first=gaps.findIndex(x=>x>=-1e-6);
  const stable=gaps.findIndex((x,i)=>x>=-1e-6&&gaps.slice(i).every(y=>y>=-1e-6));
  const saving=old.annual-next.annual;
  return {old,next,burden,saving,simpleYears:saving>0?Math.max(0,burden)/saving:null,oldLoan,newLoan,keep,buy,gaps,first,stable};
}
