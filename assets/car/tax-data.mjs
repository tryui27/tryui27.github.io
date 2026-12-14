// Reviewed 2026-12-14. Annual rates only; private passenger cars.
export const TAX = {
  fiscalYear: 2026, checked: '2026-12-14',
  sources: [
    'https://www.pref.chiba.lg.jp/zeimu/aramashi/shurui/jidousha/documents/zeigakuhyour08.pdf',
    'https://www.city.chiba.jp/zaiseikyoku/zeimu/kazeikanri/zeiseikaiseikeiji.html'
  ],
  limits: [1000,1500,2000,2500,3000,3500,4000,4500,6000,Infinity],
  old: [29500,34500,39500,45000,51000,58000,66500,76500,88000,111000],
  modern: [25000,30500,36000,43500,50000,57000,65500,75500,87000,110000],
  aged: [33900,39600,45400,51700,58600,66700,76400,87900,101200,127600],
  kei: {old:7200,modern:10800,aged:12900}
};
export const DEFAULTS = {
  a:{kind:'regular',engine:'gasoline',cc:1500,registered:'2018-04',weight:1200,km:10000,efficiency:15,fuel:170,taxMode:'auto',tax:34500,insurance:60000,inspection:100000,interval:2,parking:8000,maintenance:30000,other:0},
  b:{kind:'kei',engine:'gasoline',cc:660,registered:'2022-04',weight:900,km:10000,efficiency:22,fuel:170,taxMode:'auto',tax:10800,insurance:50000,inspection:80000,interval:2,parking:8000,maintenance:20000,other:0}
};
