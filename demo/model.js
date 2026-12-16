'use strict';
const VERSION='1.0.0', H=Array.from({length:24},(_,h)=>h), sum=a=>a.reduce((s,x)=>s+x,0), clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const districts=['康巴什区','东胜区','伊金霍洛旗'], siteNames=['中心医院东侧停车场','商圈公共停车场','社区公共停车场'];
const variants=['保守','基准','乐观'], weather=['弱光','常态','晴好'], configs=['纯购电','光伏 + 充电','光储 · 不补电','光储 · 限量补电','光储 · 成本调度'];
const cids=['A','B','C0','C1','C2'];
function initial(i=0){
  const d=[96,132,72][i];
  return {site:i,name:siteNames[i],scenario:1,sky:1,mode:2, layout:0,
    length:[56,64,49][i], width:[36,40,33][i],reserve:6,entrance:6,bay:2.6,depth:5.4,lane:6,
    fast:[9,12,6][i],slow:[6,8,10][i],fastkw:70,slowkw:11,cabinet:[460,600,350][i],grid:[400,520,300][i],wait:6,dwell:1,share:[70,60,87][i],
    chargeEff:94,aux:2,
    roof:[1100,780,940][i],density:0.2,coverage:80,pv:[215,165,180][i],inv:190,az:180,tilt:25,loss:5,
    batt:240,pcs:100,minSOC:10,maxSOC:90,ce:94,de:94,cap:60,endBuy:6,release:16,wear:0.035,
    lowW:30,highW:30,lowSun:46,highSun:154,
    period:15,discount:6,replace:9,repl:42,salvage:5,ramp:80,
    civil:30,connect:26,rent:[8,13,6][i],fixed:8,maint:1.4,feePower:0,tax:0,revShare:4,acCost:0.55,dcCost:4.2,pvCost:3.2,batCost:1.05,pcsCost:0.022,
    budget:250,minServe:90, notes:'',
    ranges:{arrivals:[Math.round(d*.64),d,Math.round(d*1.4)], privateK:[11,15,19],taxiK:[22,27,31],sun:[1250,1500,1680],service:[.25,.42,.55],sale:[.73,.78,.83],off:[.43,.34,.28],normal:[.68,.59,.53],peak:[.95,.87,.79],build:[115,100,91]},
    prices:[0,0,0,0,1,1,2,2,1,1,1,0,0,0,0,0,1,1,2,2,2,2,1,1],
    privateCurve:[1,0,0,0,0,1,2,4,10,11,8,5,3,4,7,9,8,6,7,6,5,3,2,1],
    taxiCurve:[1,1,0,0,1,2,3,3,2,2,3,5,8,9,4,3,4,7,9,6,4,3,2,2],
    sunCurve:[0,0,0,0,0,0,1,8,23,45,68,84,98,100,92,75,49,25,9,1,0,0,0,0],
    customSun:false
  }
}
function layoutFor(p){
  const angled=p.layout===1, a=angled?Math.PI/3:Math.PI/2;
  const pitch=p.bay/Math.sin(a),deep=p.depth*Math.sin(a)+p.bay*Math.cos(a);
  const edge=angled?p.depth*Math.cos(a):0;
  const cols=Math.max(0,Math.floor((p.length-p.entrance-edge)/pitch));
  const rows=Math.max(0,Math.floor((p.width-p.reserve)/(2*deep+p.lane)))*2;
  const slots=cols*rows, room=Math.max(0,slots-p.wait);
  const fast=Math.min(p.fast,room), slow=Math.min(p.slow,room-fast),active=fast+slow;
  const canopy=Math.min(p.length*p.width,active*deep*pitch)*p.coverage/100;
  const maxpv=Math.floor((p.roof+canopy)*p.density);
  return {slots,cols,rows,fast,slow,active,maxpv,canopy,deep,pitch,edge,overflow:Math.max(0,p.fast+p.slow+p.wait-slots)}
}
function splitTotal(values,n){
  let left=0;const t=sum(values);
  return values.map(v=>{const b=Math.round(left);left+=n*v/t;return Math.round(left)-b})
}
function demand(p,x,l){
  const n=Math.round(x.arrivals*p.share/100),priv=splitTotal(p.privateCurve,n), taxi=splitTotal(p.taxiCurve,x.arrivals-n);
  // Each request is a one-hour block. Cars may occupy a bay after charging.
  let held=[],rows=[],queue=[];
  for(let t=0;t<72;t++){
    const h=t%24, used=k=>sum(held.filter(r=>r.k===k&&r.until>t).map(r=>r.count));
    let free=[Math.max(0,l.fast-used(0)),Math.max(0,l.slow-used(1))],groups=[];
    const process=(type,count,delayed)=>{
      // Reserve higher-power bays for the larger requests first.
      for(const k of (type||x.privateK>p.slowkw*p.chargeEff/100?[0,1]:[1,0])){
        const ct=Math.min(count,free[k]);if(ct<=0)continue;
        const need=type?x.taxiK:x.privateK, give=Math.min(need,(k?p.slowkw:p.fastkw)*p.chargeEff/100);
        groups.push({type,ct,need,give,delayed});held.push({k,count:ct,until:t+p.dwell});
        free[k]-=ct;count-=ct;
      }
      return count
    }
    held=held.filter(r=>r.until>t);
    let lost=[0,0],ret=0;for(const item of queue){const rest=process(item.type,item.ct,true);lost[item.type]+=rest;ret+=item.ct-rest}
    queue=[];
    let wf=Math.min(p.wait,l.slots);
    for(const type of [1,0]){
      const left=process(type,type?taxi[h]:priv[h],false),hold=Math.min(left,wf);
      lost[type]+=left-hold; wf-=hold;if(hold)queue.push({type,ct:hold});
    }
    const requested=sum(groups.map(g=>g.ct*g.give))/(p.chargeEff/100);
    const load=Math.min(requested,p.cabinet)+p.aux;
    if(t>=48)rows.push({h,priv:priv[h],taxi:taxi[h],groups,load,requested,lost:sum(lost),wait:sum(queue.map(q=>q.ct)),ret,
      count:sum(groups.map(g=>g.ct)),occupied:l.active-sum(free),price:[x.off,x.normal,x.peak][p.prices[h]]})
  }
  return rows
}
function genProfile(p,x,l,w){
  const shift=p.customSun?0:(p.az-180)/60;
  const at=i=>p.sunCurve[i]||0;
  const arr=H.map(h=>{const u=h-shift,k=Math.floor(u);return at(k)*(1-u+k)+at(k+1)*(u-k)});
  const coef=p.customSun?1:Math.max(.35, Math.cos((p.tilt-30)*Math.PI/180)*(.8+.2*Math.cos((p.az-180)*Math.PI/180)));
  const ratio=[p.lowSun/100,1,p.highSun/100][w];
  const target=Math.min(p.pv,l.maxpv)*x.sun/365*coef*(1-p.loss/100)*ratio;
  return arr.map(v=>Math.min(p.inv,v*target/(sum(arr)||1)))
}
function runDay(p,req,pv,mode){
  const ce=p.ce/100,de=p.de/100,eff=ce*de,capacity=mode>=2?p.batt*(p.maxSOC-p.minSOC)/100:0;
  const r=req.map((q,h)=>{const solar=mode?pv[h]:0, direct=Math.min(q.load,solar),gap=q.load-direct;
    return {...q,solar,direct,gap,out:0,pin:0,gin:0,available:Math.max(0,solar-direct),chargeMax:h<p.release?Math.min(p.pcs,Math.max(0,solar-direct)):0,disMax:h>=p.release?Math.min(p.pcs,gap):0}
  });
  const total=k=>sum(r.map(o=>o[k]));
  const pvBudget=Math.min(total('chargeMax'),capacity/ce,total('disMax')/eff);
  const gridRoom=Math.max(0,Math.min(capacity/ce,total('disMax')/eff)-pvBudget);
  const buySlots=r.filter(o=>o.h<p.endBuy&&o.h<p.release&&o.available<1e-7)
    .sort((a,b)=>a.price-b.price||a.h-b.h);
  const sales=r.filter(o=>o.disMax>0).sort((a,b)=>b.price-a.price||a.h-b.h);
  const required=o=>Math.min(o.disMax,Math.max(0,o.gap-p.grid));
  const compulsory=sum(sales.map(required));
  // Dispatch by marginal value after reserving discharge for grid shortages.
  function allocate(inGrid){
    let gridLeft=inGrid,pvLeft=pvBudget;
    for(const o of buySlots){o.gin=Math.min(gridLeft,p.pcs,Math.max(0,p.grid-o.gap));gridLeft-=o.gin}
    for(const o of r){o.pin=Math.min(pvLeft,o.chargeMax);pvLeft-=o.pin;o.out=0}
    let left=(pvBudget-pvLeft+inGrid-gridLeft)*eff;
    for(const o of sales){o.out=Math.min(required(o),left);left-=o.out}
    for(const o of sales){const y=Math.min(o.disMax-o.out,left);o.out+=y;left-=y}
    let cost=0,lack=0,peak=0;
    for(const o of r){
      const g=Math.min(p.grid,Math.max(0,o.gap-o.out))+o.gin;
      cost+=o.price*g+o.out*p.wear;peak=Math.max(peak,g);lack+=Math.max(0,o.gap-o.out-p.grid)
    }
    return {cost:cost+peak*p.feePower*12/365,lack,bought:inGrid-gridLeft}
  }
  let best=allocate(0);
  if(mode>=3 && gridRoom>0){
    const lim=Math.min(gridRoom,mode===3?p.cap:Infinity,sum(buySlots.map(o=>Math.min(p.pcs,Math.max(0,p.grid-o.gap)))));
    const levels=new Set([lim,clamp(compulsory/eff-pvBudget,0,lim)]);
    let pos=0;for(const o of buySlots){pos+=Math.min(p.pcs,Math.max(0,p.grid-o.gap));levels.add(Math.min(pos,lim))}
    pos=compulsory;for(const o of sales){pos+=o.disMax-required(o); levels.add(clamp(pos/eff-pvBudget,0,lim))}
    for(let k=1;k<20;k++)levels.add(lim*k/20);
    for(const size of levels){const alt=allocate(size);if(alt.lack<best.lack-1e-7||Math.abs(alt.lack-best.lack)<1e-7&&alt.cost<best.cost-1e-7)best=alt}
    allocate(best.bought)
  }
  let ep=0,eg=0,maxGrid=0;
  for(const o of r){
    ep+=o.pin*ce; eg+=o.gin*ce;
    o.pout=o.out*(ep+eg>1e-8?ep/(ep+eg):0);o.gout=o.out-o.pout;
    ep=Math.max(0,ep-o.pout/de);eg=Math.max(0,eg-o.gout/de);
    o.soc=capacity?100*(ep+eg)/p.batt+p.minSOC:0;
    o.gridDirect=Math.min(p.grid,Math.max(0,o.gap-o.out));o.grid=o.gridDirect+o.gin;maxGrid=Math.max(o.grid,maxGrid);
    o.curtail=Math.max(0,o.available-o.pin);o.short=Math.max(0,o.gap-o.out-o.gridDirect);
    o.bill=o.grid*o.price;o.served=o.load-o.short;
    const scale=o.requested?clamp((o.served-p.aux)/o.requested,0,1):0;
    o.energy=sum(o.groups.map(g=>g.give*g.ct*scale));
    for(const type of [0,1])o[type?'doneT':'doneP']=sum(o.groups.map(g=>+(g.type===type&&g.give*scale>=g.need-1e-7)*g.ct));
    o.done=o.doneT+o.doneP;o.green=o.direct+o.pout;
  }
  const all={rows:r,maxGrid};
  for(const k of ['load','solar','direct','pin','gin','out','pout','gout','grid','curtail','short','bill','energy','green','served','done','doneP','doneT','wait','taxi','priv','lost','count'])all[k]=total(k)
  all.pct=all.served?all.green/all.served*100:0;all.used=all.solar?(1-all.curtail/all.solar)*100:0;
  return all
}
function finance(p,x,l,days,m){
  const w=[p.lowW,100-p.lowW-p.highW,p.highW].map(v=>v/100);
  const avg=k=>sum(days.map((day,i)=>day[k]*w[i]));
  const capex=[p.civil,p.connect,p.dcCost*l.fast+p.acCost*l.slow,m?Math.min(l.maxpv,p.pv)*p.pvCost/10:0,m>=2&&p.batt>0?p.batt*p.batCost/10+p.pcs*p.pcsCost:0].map(a=>a*x.build/100);
  const invest=sum(capex),revenue=avg('energy')*(x.sale+x.service)*365/1e4, bill=avg('bill')*365/1e4,
  demandFee=Math.max(...days.filter((_,i)=>w[i]>0).map(d=>d.maxGrid))*12*p.feePower/1e4,
  variable=revenue*p.revShare/100, recurring=p.rent+p.fixed+invest*p.maint/100+demandFee, wear=avg('out')*365*p.wear/1e4;
  // wear is a dispatch shadow cost. Financial statements use actual replacements instead.
  let cash=[-invest],flows=[],cum=-invest,npv=-invest,earn=0,discCost=invest,discVol=0,payback=null;
  for(let y=1;y<=p.period;y++){
    const up=y===1?p.ramp/100:1,rev=revenue*up, annual=(bill+variable)*up+recurring,
      residual=y===p.period?invest*p.salvage/100:0, swap=p.replace===y?capex[4]*p.repl/100:0,
      ebit=rev-annual-invest*(1-p.salvage/100)/p.period,tax=Math.max(0,ebit)*p.tax/100,
      cf=rev-annual-tax-swap+residual,df=(1+p.discount/100)**y;
    earn+=ebit;npv+=cf/df;discCost+=(annual+swap+tax-residual)/df;discVol+=avg('energy')*365*up/df;
    if(cum<0&&cum+cf>=0)payback=(residual||swap)?y:y-1-cum/cf;
    cum+=cf;if(cum<0)payback=null;
    flows.push({y,rev,annual,tax,swap,residual,cf,cum,npv});cash.push(cf)
  }
  return {days,capex,invest,flows,cash,revenue,bill,variable,demandFee,recurring,wear,profit:revenue-bill-variable-recurring,
    npv,roi:invest?earn/p.period/invest*100:null,payback:invest?payback:null,unit:discVol?discCost*1e4/discVol:null,
    complete:avg('done')/x.arrivals*100,green:avg('served')?avg('green')/avg('served')*100:0,avg}
}
function solve(p,s=p.scenario){
  const x=Object.fromEntries(Object.entries(p.ranges).map(([k,v])=>[k,v[s]])),l=layoutFor(p),q=demand(p,x,l);
  const profiles=weather.map((_,i)=>genProfile(p,x,l,i));
  const all=configs.map((_,m)=>finance(p,x,l,profiles.map(pv=>runDay(p,q,pv,m)),m));
  const f=all[p.mode], day=f.days[p.sky];
  return {x,l,q,all,f,day}
}
function comparable(a,b){
  return a.days.every((da,i)=>da.rows.every((o,h)=>Math.abs(o.energy-b.days[i].rows[h].energy)<1e-5&&Math.abs(o.short-b.days[i].rows[h].short)<1e-5))
}
if(typeof module!=='undefined')module.exports={solve,initial,runDay,layoutFor,comparable};
