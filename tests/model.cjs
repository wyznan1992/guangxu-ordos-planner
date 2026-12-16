const {solve,initial,comparable,runDay,layoutFor}=require('../demo/model');
const assert=require('node:assert/strict');
function near(a,b){assert(Math.abs(a-b)<1e-6,`${a} != ${b}`)}
const sample={...initial(),pcs:25,batt:100,ce:90,de:90,minSOC:5,maxSOC:95,grid:50,aux:0,wear:0};
const req=sample.prices.map((_,h)=>({h,load:h<8||h>=20?10:h<16?20:40,price:h<8?.4:h<12?.8:h<16?.4:h<20?1:.6,groups:[],requested:0}));
for(const sky of [35,45]){
 const pv=req.map(({h})=>h<8||h>=16?0:h<12?20:sky)
 for(const [m,bill] of (sky===45?[312,216,135,135,135]:[312,216,167.4,159.2,151]).entries()){
  const test=runDay({...sample,cap:20},req,pv,m);
  near(test.bill,bill);near(test.green,m===0?0:m===1?160:sky===45?241:208.6)
 }
}
let seed=7;
const ran=()=> (seed=seed*16807%2147483647)/2147483647;
for(let i=0;i<120;i++){
 const p={...initial(i%3),grid:Math.floor(ran()*700),pv:i===1?0:Math.floor(ran()*700),share:Math.floor(ran()*100),
 batt:i===0?0:Math.floor(ran()*400),cap:Math.floor(ran()*160),pcs:Math.floor(ran()*190),layout:i%2,
 width:15+Math.floor(ran()*80),length:25+Math.floor(ran()*80),fast:Math.floor(ran()*15),dwell:1+Math.floor(ran()*3)};
 const {all,l,x}=solve(p,i%3);
 assert(l.slots>=l.active);
 for(const [m,r] of all.entries()){
   near(r.npv,r.cash.reduce((s,v,y)=>s+v/(1+p.discount/100)**y,0));
   assert(Number.isFinite(r.npv));
   for(const d of r.days){
    near(d.load,d.direct+d.grid-d.gin+d.out+d.short);
    near(d.count+d.lost,x.arrivals);assert(d.done<=d.count);
    if(m===3)assert(d.gin<=p.cap+1e-6);
    if(m<3)near(d.gin,0);
    let stock=0;
    for(const o of d.rows){
     near(o.solar,o.direct+o.pin+o.curtail);
     assert(o.grid<=p.grid+1e-6);
     near(o.grid,o.gridDirect+o.gin);
     near(o.served,o.direct+o.gridDirect+o.out);
     near(o.out*(o.pin+o.gin),0);
     assert(o.pout<=o.out+1e-7&&o.gout>=-1e-6);
     stock+=(o.pin+o.gin)*p.ce/100-o.out/(p.de/100);
     assert(stock>=-1e-6&&stock<=p.batt*(p.maxSOC-p.minSOC)/100+1e-6)
    }
    near(stock,0)
   }
 }
}
console.log('PASS: manual 10 cases, 120 station inputs × 5 configurations × 3 weather cases')
