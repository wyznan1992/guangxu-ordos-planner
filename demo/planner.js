// Candidate comparison only uses the user's inputs and a finite set of equipment sizes.
function candidates(base,gridAllowed){
 const result=[],l=layoutFor(base),keySet=new Set();
 for(const diff of [0,-2,2]){
  const fast=base.fast+diff,slow=base.slow-diff;
  if(fast<0||slow<0)continue;
  const change={...base,fast,slow};
  const roofLimit=layoutFor(change).maxpv;
  const sizes=[...new Set([0,...[.65,1,1.25].map(k=>Math.min(roofLimit,700,Math.round(base.pv*k)))])];
  const batteries=[...new Set([0,...[.5,1,1.5].map(k=>Math.min(1200,Math.round(base.batt*k)))])];
  for(const pv of sizes)for(const batt of batteries){
    if(!pv&&batt)continue;
    const par={...change,pv,batt};
    const {all}=solve(par);
    const modes=pv?(batt?(gridAllowed?[2,3,4]:[2]):[1]):[0];
    for(const mode of modes){
      const f=all[mode];
      if(mode>2&&f.days.every(d=>d.gin<.001))continue;
      const key=[fast,slow,pv,batt,mode].join('/');
      if(keySet.has(key))continue;keySet.add(key);
      const validDays=f.days.filter((d,i)=>[par.lowW,100-par.highW-par.lowW,par.highW][i]>0);
      const minDone=Math.min(...validDays.flatMap(d=>[d.priv?d.doneP/d.priv*100:100,d.taxi?d.doneT/d.taxi*100:100]));
      const why=[];
      if(l.overflow||!l.active)why.push('车位不足');
      if(minDone+1e-7<base.minServe)why.push('服务未达标');
      if(f.invest>base.budget)why.push('超过预算');
      if(!f.avg('energy'))why.push('无交付');
      if(batt&&base.pcs===0||pv&&base.inv===0)why.push('设备不可用');
      result.push({fast,slow,pv,batt,mode,minDone,why,npv:f.npv,roi:f.roi,green:f.green,unit:f.unit,invest:f.invest});
    }
  }
 }
 return result
}
let picks=[],goal=0,allowGrid=false;
function optimizeBody(){
 const order=[(a,b)=>b.npv-a.npv,(a,b)=>a.invest-b.invest||b.npv-a.npv,(a,b)=>b.green-a.green||b.npv-a.npv,(a,b)=>a.unit-b.unit||b.npv-a.npv][goal];
 picks.sort(order);
 const ok=picks.filter(t=>!t.why.length);
 const best=ok[0],base=run.f;
 let str=`<p>固定当前场地和${variants[p.scenario]}情景的同一批车辆，测试快慢充位互换、不同光伏装机与电池容量。按预算和两类车辆的最低完成率初筛，仅比较列出的候选。</p>
 <div class="block">${seg('goal',['净现值高','投入少','光伏占比高','单位成本低'],'seg em',goal)}</div>
 <div class="block between wrap"><label class="row"><input type="checkbox" style="accent-color:var(--teal)" id="allowGrid" ${allowGrid?'checked':''}>模拟允许电网入储</label><small>预算 ${num(p.budget)} 万 · 完成率 ≥ ${p.minServe}%</small></div>
 <div class="block">${note('已试算 '+picks.length+' 组，'+ok.length+' 组满足模拟约束。'+(best?('按此目标排序首位的 NPV 为 '+num(best.npv,1)+' 万元，相比当前配置'+(best.npv>=base.npv?'增加':'减少')+num(Math.abs(best.npv-base.npv),1)+' 万元。'+(best.npv<0?'该候选的净现值仍为负。':'')):'没有可选配置。请检查接电与充电功率、场地、预算或服务约束。'),!best||best.npv<0)}</div>`;
 if(best)str+=`<div class="block">${table(['采用','快 / 慢','光伏 kWp','电池 kWh','最低完成率','投资 万','NPV 万','ROI','光伏占比','元/度'],ok.slice(0,10).map(t=>[btn('pick:'+picks.indexOf(t),cids[t.mode]+' 选用','ghost'),t.fast+' / '+t.slow,t.pv,t.batt,pct(t.minDone),num(t.invest,1),money(t.npv),pct(t.roi),pct(t.green),num(t.unit,2)]),'dense')}</div>`;
 const rejects=[...new Set(picks.flatMap(a=>a.why))];
 return str+`<div class="prose"><h3>比较范围与约束</h3><p>快慢充位在当前数量间互换 2 个，总位数不变。光伏取 0、65%、100%、125%，电池取 0、50%、100%、150%，按可装上限裁剪。逆变器和变流器功率固定。A 为纯购电，B 为光充，C0 / C1 / C2 对应不补电、限量补电、成本调度。</p><p>逐个检查参与年化的天气下私家车和营运车完成率，取最低值。不同配置可能完成不同车次，按实际收入比较整站，不视为同等服务的节约。仅在这组候选中排序，投资可行性待核。</p>
 ${rejects.length?'<h3>未通过的原因（可能重叠）</h3><p>'+rejects.map(r=>r+' '+picks.filter(t=>t.why.includes(r)).length+' 组').join('　')+'</p>':''}
 <p>选用后将更新当前参数，可在方案库保存多个版本。若选用 A 或 B，光伏或储能会设为零，可以在设备页重新调整。</p></div>`
}
function sensitivity(){
 const items=Object.entries(rangeDefs).map(([k,[name,u]])=>{
  const changes=[0,1,2].map(s=>{
    const a=structuredClone(p);
    a.ranges[k][a.scenario]=a.ranges[k][s];
    return solve(a).f.npv
  });
  return {name,u,values:p.ranges[k],changes,diff:Math.max(...changes)-Math.min(...changes)}
 }).sort((a,b)=>b.diff-a.diff);
 const max=Math.max(...items.map(i=>i.diff),1);
 const rows=items.map(i=>[i.name+' <small>'+i.u+'</small>',i.values.join(' / '),...i.changes.map(v=>money(v)),`<div style="text-align:left;min-width:110px">${num(i.diff,1)}<div style="margin-top:3px;background:#dfede8;border-radius:20px;overflow:hidden"><div style="width:${i.diff/max*100}%;height:5px;background:#109774"></div></div></div>`]);
 return lower('哪些假设影响回报最大',table(['单独变动的因素','三档输入','保守 NPV','基准 NPV','乐观 NPV','跨度 / 万元'],rows,'dense')+`<p class="summaryline">其余条件固定在当前选择，仅替换单个因素。比较净现值（万元）跨度，请优先核实排在前面的假设。</p>`,btn('params:0','调整区间','link','SlidersHorizontal'))
}
function breakEven(){
 const {f,x}=run,vol=f.avg('energy')*365*(1-p.revShare/100)/1e4;
 const floor=vol>0?Math.max(0,(f.bill+f.recurring)/vol-x.sale):null;
 return '<div class="block">'+note(floor==null?'没有可计费交付量或分成已覆盖全部收入。':`维持当前交付量，稳定年经营保本服务费约 ${num(floor,3)} 元/度，当前为 ${num(x.service,2)} 元/度。仅覆盖经营支出，不含回收建设投入。`,floor==null||floor>x.service)+'</div>';
}
function opsExplain(){
 const {day:d,f,all}=run;
 const ref=all[2].days[p.sky],diff=ref.bill-d.bill;
 const use=p.mode===2?'未开启电网补储。':d.gin<.01?'受余电空间、充放窗口或补储成本限制，当前策略未补电。':'电网补储 '+num(d.gin,1)+' 度，其中 '+num(d.gout,1)+' 度在高价或缺电时段放出。';
 return '<div class="block">'+note(use+' 本地光伏直供 '+num(d.direct,1)+' 度，经电池再供 '+num(d.pout,1)+' 度。电池往返损耗 '+num(d.pin+d.gin-d.out,1)+' 度。')+'</div>'
}

function trafficResult(){
 const base=structuredClone(p),s=base.scenario;
 const evaluate=n=>{
   base.ranges.arrivals[s]=n;
   const {f,l}=solve(base);
   const ok=f.days.every((d,i)=>[base.lowW,100-base.lowW-base.highW,base.highW][i]===0||
    (d.priv===0||100*d.doneP/d.priv>=base.minServe)&&(d.taxi===0||100*d.doneT/d.taxi>=base.minServe));
   return {n,complete:f.complete,ok:ok&&!l.overflow&&l.active>0,profit:f.profit,npv:f.npv}
 };
 const entries=[];let first=null,prev=null,investment=null;
 for(let n=10;n<=500;n++){
   const r=evaluate(n);if(r.ok&&r.profit>=0&&!first)first=r;
   if(r.ok&&r.npv>=0&&!investment)investment=r;
   entries.push(r);
 }
 const rows=entries.filter(r=>r.n===run.x.arrivals||r.n===10||r.n%100===0||Math.abs(r.n-first?.n)<=1||Math.abs(r.n-investment?.n)<=1);
 return `<p>${esc(p.name)}　·　${configs[p.mode]}　·　${variants[s]}情景</p><div class="block">${note('固定其他假设，每次增加 1 车次，重算每日 10 到 500 车次。各客群在纳入年化的每种天气下均需达到 '+p.minServe+'% 完成率。')}</div>
 <div class="facts block">${fact('当前到站',run.x.arrivals,'车次/日')+fact('首次经营保本',first?first.n:'未达到',first?'车次/日':'')+fact('首次 NPV 非负',investment?investment.n:'未达到',investment?'车次/日':'')}</div>
 <div class="block">${table(['日到站','年完成率','服务与排布','经营净流入 / 万','NPV / 万'],rows.map(r=>({sel:r.n===run.x.arrivals,cells:[r.n,pct(r.complete),r.ok?'达标':'未达标',money(r.profit,2),money(r.npv,2)]})),'dense')}</div>
 <div class="prose"><h3>如何理解临界车次</h3><p>经营保本采用稳定年收入减运营支出，不含建设投资、替换及所得税。NPV 另含初始投资、税费、首年爬坡和折现。仅列首次达标的整数车次，受时段分配、排队和限电影响，之后未必持续达标。区间内未达到时不向外推算。</p></div>`
}

