const $=q=>document.querySelector(q), app=$('#app'),overlay=$('#overlay');
let p=initial(),page=0,hour=18,sceneSite=-1,scene='',zoom=1,pan=[0,0],modal='',group=0,run,runs;
const num=(v,n=0)=>v==null||!Number.isFinite(v)?'—':v.toLocaleString('zh-CN',{minimumFractionDigits:n,maximumFractionDigits:n});
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const ic=(name,size=17)=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" width="${size}" height="${size}" aria-hidden="true">${icons[name]||icons.Info}</svg>`;
const btn=(a,t,c='btn',icon='',title='')=>`<button type="button" data-act="${a}" class="${c}" ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${icon?ic(icon):''}${t}</button>`;
const note=(t,w=false)=>`<div class="tip ${w?'warn':''}">${ic(w?'TriangleAlert':'Info',15)}<span>${t}</span></div>`;
const legend=items=>`<div class="legend">${items.map(([c,t])=>`<span class="leg"><i class="dot" style="background:${c}"></i>${t}</span>`).join('')}</div>`;
const fact=(k,v,u='')=>`<div><small>${k}</small><strong>${v} <small>${u}</small></strong></div>`;
const seg=(key,items,cl='seg',sel=p[key])=>`<div class="${cl}">${items.map((name,i)=>btn('select:'+key+':'+i,name,i===sel?'on':'')).join('')}</div>`;
const klass=(v)=>v<0?'warn':v>0?'green':'';
const money=(v,n=1)=>`<span class="${klass(v)}">${num(v,n)}</span>`;
const ttime=h=>String(h).padStart(2,'0')+':00';
const arrJoin=a=>a.join('');
const block=(title,inner,right='')=>`<div><div class="klabel between"><span>${title}</span>${right}</div>${inner}</div>`;
const tabnames=['站点选址','车位排布','光储配置','分时调度','投资回报'];
const subtitles=['选择候选地块，设定客流与接电条件','按场地尺寸试排车位，检查高峰服务能力','匹配车棚、屋面与设备上限，预览典型日发电','比较三种补储策略，追踪每一度电的来源和成本','对比整站现金流与设备增量价值'];
const navicons=['MapPinned','SquareParking','Sun','ChartNoAxesCombined','Wallet'];
const logo=`<svg viewBox="0 0 44 44" width="39" height="39" fill="none"><path d="M6 20a16 16 0 0 1 32 0" fill="#ffcc70"/><path d="M4 23c14 5 27-7 37-1M7 30c11 4 22-5 30-2M13 37c7 1 12-3 18-3" stroke="#8bdfbd" stroke-width="4.6" stroke-linecap="round"/><path d="M23 5l-9 11h8l-2 6 10-12h-8z" fill="#134339"/></svg>`;
function nav(){
 return `<header><div class="headnav"><div class="brand">${logo}<b>光序</b><span>光储充规划台</span></div><nav class="nav">${tabnames.map((n,i)=>btn('page:'+i,n,'step '+(page===i?'on':''),navicons[i])).join('')}</nav><div class="tools">${btn('sources','<span>数据依据</span>','headbtn','BookOpen','数据依据')+btn('export','导出方案','export','Download')}</div></div></header>`
}
function titlebar(){
 return `<div class="titlebar between"><div><div class="row"><h1 class="break">${page?tabnames[page]:esc(p.name)}</h1><span class="pill">${ic('CircleAlert',13)}模拟测算</span></div><div class="sub">${page?esc(p.name)+'　/　'+subtitles[page]:'鄂尔多斯市　/　'+districts[p.site]+'　/　'+(p.site?'虚构候选地块':'中心医院片区 · 场地待核实')}</div></div><div class="tools">${btn('optim','<span>配置比选</span>','btn','Sparkles','配置比选')+btn('library','<span>方案库</span>','btn','FolderOpen','方案库')+btn('params:'+([0,1,2,3,4][page]),'<span>参数中心</span>','btn','SlidersHorizontal','参数中心')+btn('save','<span>保存方案</span>','btn','BookmarkPlus','保存方案')}</div></div>`
}
function slider(k,label,u,min,max,step=1,ends=false){
 const v=getVal(k);
 return `<div class="sl"><div class="kv"><label for="sl-${k}">${label}</label><button class="val" data-act="precise:${k}" title="点击精确输入">${v}<small>${u}</small></button></div><input aria-label="${label}" id="sl-${k}" data-slide="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" style="--v:${(v-min)/(max-min)*100}%">${ends?'<div class="ends"><span>'+min+'</span><span>'+max+'</span></div>':''}</div>`
}
const weatherSwitch=()=>seg('sky',weather.map((n,i)=>ic(['Cloudy','CloudSun','Sun'][i],15)+n));
const scenarioSwitch=()=>block('测算情景',seg('scenario',variants,'seg em'),btn('params:0','编辑区间','link'));
function controls(){
 let {x,l,day:d,f}=run;
 const common=`<div class="between"><h2>${['站点条件','排布设置','设备选型','调度设置','财务假设'][page]}</h2>${btn('reset','重置','link dim','RotateCcw')}</div>`;
 let items;
 if(page===0)items=block('候选场地',btn('sites',`<span class="grow break">${esc(p.name)}</span>${ic('ChevronDown',16)}`,'selector','MapPin'))+
   scenarioSwitch()+'<div class="divider"></div><div class="sliderlist">'+
   slider('arrivals','预计日到站量','车次',10,500)+slider('share','私家车占比','%',0,100)+slider('grid','可用接电容量','kW',0,2000,10)+'</div>'+
   `<div class="kv small dim"><span>私家车 ${d.priv} 车次 · 营运车 ${d.taxi} 车次</span>${btn('params:5','客流曲线','link')}</div>`;
 if(page===1)items=block('车位方向',seg('layout',['垂直 90°','斜列 60°']))+
  '<div class="sliderlist">'+slider('length','场地净长','m',20,150)+slider('width','场地净宽','m',15,100)+slider('fast','直流快充位','个',0,80)+slider('slow','交流慢充位','个',0,80)+slider('wait','候车位','个',0,30)+'</div>'+
  `<div class="kv"><small>快充 ${p.fastkw} kW · 慢充 ${p.slowkw} kW</small>${btn('params:1','尺寸与功率','link')}</div>`;
 if(page===2)items=block('典型日天气',weatherSwitch())+'<div class="sliderlist">'+slider('pv','光伏装机','kWp',0,700,5)+slider('roof','额外可用屋面','m²',0,3600,10)+slider('tilt','组件倾角','°',0,65)+slider('batt','储能容量','kWh',0,1200,10)+slider('pcs','充放电功率','kW',0,500,5)+'</div>'+
 `<div class="kv"><small>气电待核 · 禁止上网</small>${btn('params:2','效率与朝向','link')}</div>`;
 if(page===3)items=block('典型日天气',weatherSwitch())+block('储能策略',seg('battery',['不补电','限量补电','成本调度'],'seg em',p.mode-2))+
 '<div class="sliderlist">'+slider('cap','限量策略每日上限','kWh',0,500,5)+slider('off','谷时购电价','元/度',0,2,.01)+slider('peak','峰时购电价','元/度',0,3,.01)+'</div>'+
 `<div class="kv"><small>平段 ${num(x.normal,2)} 元/度</small>${btn('params:5','编辑分时表','link')}</div>`+note('电网补储仅作假设比较，实际许可待合同核实。');
 if(page===4)items=scenarioSwitch()+block('对照配置',seg('mode',['纯购电','光充','光储 C0','光储 C1','光储 C2'],'pills'))+
  '<div class="sliderlist">'+slider('service','充电服务费','元/度',0,2,.01)+slider('rent','年度租金','万元',0,100,.5)+slider('period','运营期限','年',1,30)+slider('discount','年折现率','%',0,20,.5)+'</div>'+
  `<div class="kv"><small>项目口径 · 不含融资</small>${btn('params:4','编辑成本','link')}</div>`;
 return `<section class="card panel">${common+items}${page<4?btn('page:'+(page+1),'下一步　'+tabnames[page+1]+' '+ic('ArrowRight',18),'next primary'):btn('export','导出测算结果','next primary','Download')}</section>`
}
function mapPane(){
 if(sceneSite!==p.site){scene=districtScene(p);sceneSite=p.site}
 return `<section class="mapbox"><div class="scene">${scene}<span class="sitebubble">${esc(p.name)}</span></div>
 <div class="maptop">${btn('mapMenu',districts[p.site]+ic('ChevronDown',14),'float','Layers')+btn('compareSites','选址比选','float','ArrowRightLeft')}</div>
 <div class="maplist hidden">${districts.map((n,i)=>btn('site:'+i,n,' '+(i===p.site?'active':''),'MapPin')).join('')}</div>
 <div class="north" title="方向仅作示意"><svg viewBox="0 0 32 32" width="32"><path fill="#123e36" d="M16 8L9 26L16 22L23 26Z"/><path fill="#80aa9d" d="M16 8V22L23 26Z"/><text fill="#123e36" x="16" y="8" text-anchor="middle" font-size="8" font-weight="700">N</text></svg></div>
 <div class="zoom">${btn('plus','','square','Plus','放大')+btn('minus','','square','Minus','缩小')+btn('locate','','square','LocateFixed','复位')}</div>
 <div class="mapfoot"><div class="float">${ic('Layers',14)}场地示意 · 非实测地图</div></div></section>`
}
const labels=[['日交付电量','完成车次','光伏供电占比','预计总投资'],['理论车位','可用充电位','日完成车次','最大排队'],['可装光伏上限','光伏日发电量','日光伏入储','日弃光量'],['购电费','储能放电','光伏供电占比','节省电费'],['总投资','净现值 NPV','年均回报率 ROI','静态回收期']];
function indicators(r){
 const {day:d,l,f,all}=r;const pp=f.payback;
 return [
 [[d.energy,'kWh','Zap'],[d.done,'车次','CarFront'],[d.served?d.pct:null,'%','Sun',1],[f.invest,'万元','Wallet',1]],
 [[l.slots,'个','SquareParking'],[l.active,'个','PlugZap'],[d.done,'车次','CarFront'],[Math.max(...d.rows.map(o=>o.wait)),'辆','Clock3']],
 [[l.maxpv,'kWp','Sun'],[d.solar,'kWh','Zap'],[d.pin,'kWh','BatteryCharging'],[d.curtail,'kWh','CloudSun']],
 [[d.bill,'元/日','Wallet',1],[d.out,'kWh','BatteryCharging'],[d.served?d.pct:null,'%','Sun',1],[comparable(all[0],f)?all[0].days[p.sky].bill-d.bill:null,'元/日','Coins',1]],
 [[f.invest,'万元','Wallet',1],[f.npv,'万元','TrendingUp',1],[f.roi,'%','ChartNoAxesCombined',1],[pp,'年','Clock3',1]]
 ][page]
}
function strip(){
 const items=indicators(run);
 return `<section class="card strip">${items.map(([v,u,icon,n],i)=>{
   const vals=runs.map(r=>indicators(r)[i][0]),valid=vals.filter(t=>t!=null);
   const span=valid.length?num(Math.min(...valid),n)+' – '+num(Math.max(...valid),n)+(valid.length<3?' *':''):'—';
   const isPay=page===4&&i===3;
   return `<div class="metric"><div class="label">${ic(icon,18)}${labels[page][i]}</div><div class="num ${v<0?'warn':''}">${v==null?(isPay?run.f.invest?'未回本':'不适用':u==='%'?'不适用':'不可比'):num(v,n)}<small>${v==null?'':u}</small></div><small>${isPay&&valid.length<3?'部分情景未回本':(valid.length===3&&Math.max(...valid)-Math.min(...valid)<1e-6?'三组情景相同':'情景范围　'+span)}</small></div>`
 }).join('')}</section>`
}
function table(headers,rows,cl=''){
 return `<div class="tablewrap"><table class="${cl}"><thead><tr>${headers.map(a=>'<th>'+a+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="${r.sel?'sel ':''}${r.action?'selectable':''}" ${r.action?'data-act="'+r.action+'"':''}>${(r.cells||r).map(t=>'<td>'+t+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`
}
function plot(rows,series,{stack=false,line=null,suffix='',cursor=false}={}){
 const W=770,h=225,w=696,left=52,top=20,dx=w/rows.length;
 const value=(r,k)=>r[k];
 const vals=rows.flatMap(r=>stack?[sum(series.map(([k])=>r[k])),r[line?.[0]]||0]:series.map(([k])=>r[k]));
 const bottom=Math.min(0,...vals),max=Math.max(1,...vals),factor=10**Math.floor(Math.log10((max-bottom)/4));
 const gap=Math.ceil((max-bottom)/4/factor)*factor,lo=Math.floor(bottom/gap)*gap,hi=Math.ceil(max/gap)*gap;
 const y=v=>top+h-(v-lo)/(hi-lo)*h,xx=i=>left+dx*(i+.5);
 let s=`<svg viewBox="0 0 ${W} 292" aria-label="数值图表"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#13a589" stop-opacity=".24"/><stop offset="1" stop-color="#13a589" stop-opacity=".015"/></linearGradient></defs>`;
 for(let v=lo;v<hi+gap*.3;v+=gap)s+=`<line x1="${left}" y1="${y(v)}" x2="${left+w}" y2="${y(v)}" stroke="${v===0?'#99b6ab':'#e2ece5'}" stroke-dasharray="${v===0?'':'4 4'}"/><text x="${left-9}" y="${y(v)+4}" text-anchor="end">${num(v,gap<1?1:0)}</text>`;
 rows.forEach((r,i)=>{
   let pos=0;
   for(const [k,c,t,type] of series)if(type!=='line'){
     const end=pos+value(r,k);
     s+=`<rect x="${xx(i)-dx*.34}" width="${dx*.68}" y="${Math.min(y(pos),y(end))}" height="${Math.max(.01,Math.abs(y(pos)-y(end)))}" rx="2" fill="${r[k]<0?'#d78b69':c}"><title>${t} ${num(r[k],2)}</title></rect>`;
     if(stack)pos=end
   }
   if(i%(rows.length>18?3:rows.length>12?2:1)===0||i===rows.length-1)
   s+=`<text x="${xx(i)}" y="271" text-anchor="middle">${r.tick??String(i).padStart(2,'0')+suffix}</text>`;
 });
 for(const [k,c,t,type] of line?[line]:series)if(line||type==='line'){
   const path=rows.map((r,i)=>(i?'L':'M')+xx(i)+' '+y(r[k])).join(' ');
   if(page===2&&k==='solar')s+=`<path d="${path}L${xx(rows.length-1)} ${y(0)}H${xx(0)}Z" fill="url(#fade)"/>`;
   s+=`<path d="${path}" fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/>`;
   rows.forEach((r,i)=>s+=`<circle cx="${xx(i)}" cy="${y(r[k])}" r="3" fill="white" stroke="${c}" stroke-width="1.8"><title>${t} ${num(r[k],2)}</title></circle>`)
 }
 if(cursor)rows.forEach((r,i)=>s+=`<rect class="hr" data-act="hour:${i}" x="${xx(i)-dx/2}" y="${top}" width="${dx}" height="${h}" fill="${i===hour?'#17857015':'transparent'}" stroke="${i===hour?'#207e6288':'none'}" rx="4"><title>${ttime(i)} 点击查看明细</title></rect>`);
 return '<div class="chart">'+s+'</svg></div>'
}
function viz(){
 const {l,day:d,f,x}=run;
 if(page===0)return mapPane();
 if(page===1)return `<section class="card plan"><div class="between"><h2>车位平面试排</h2><span class="pill good">${num(p.length*p.width)} m² · 矩形假设</span></div><div class="planmap">${sitePlan(p,l)}</div>${legend([['#057e6b','快充 '+l.fast],['#5895c4','慢充 '+l.slow],['#e6ae49','候车 '+Math.min(l.slots,p.wait)],['#dce5df','预留 '+Math.max(0,l.slots-l.active-p.wait)]])}</section>`;
 const o=d.rows[hour], isF=page===4, storage=page===3;
 let series=page===2?[['solar','#078366','可用光伏','line'],['load','#cc8727','站内需求','line']]:storage?[['direct','#169574','光伏直供'],['out','#eba93f','电池放电'],['gridDirect','#6598c1','电网直供'],['short','#d4755b','缺电']]:[['cf','#40aa8e','年度净现金流'],['cum','#174f46','累计现金流','line']];
 const data=isF?[{cf:-f.invest,cum:-f.invest},...f.flows]:d.rows;
 return `<section class="card viz"><div class="between"><div><h2>${['','','光伏出力与充电需求','逐时供电构成','项目现金流'][page]}</h2><div class="sub">${isF?'万元 · 第 0 年为建设投入':weather[p.sky]+'典型日 · 每小时电量（kWh）'}</div></div>${isF?btn('annual','年度明细','btn','FileSpreadsheet'):btn('detail','逐时明细','btn','Clock3')}</div>
 ${legend(series.map(([k,c,t])=>[c,t]))}
 ${plot(data,series,{stack:storage,cursor:!isF})}
 ${isF?`<div class="facts">${fact('稳定年收入',num(f.revenue,1),'万元')+fact('年运营支出',num(f.bill+f.recurring+f.variable,1),'万元')+fact('交付成本',num(f.unit,2),'元/度')}</div>`:
 `<div class="between highlight"><div>${btn('hour:'+((hour+23)%24),'','square','ChevronLeft','上一小时')}<strong>${ttime(hour)}</strong>${btn('hour:'+((hour+1)%24),'','square','ChevronRight','下一小时')}</div><div class="row wrap small">${(storage?[['电价',num(o.price,2)+' 元'],['电网入储',num(o.gin,1)+' 度'],['放电',num(o.out,1)+' 度'],['SOC',num(o.soc,1)+'%']]:[['光伏',num(o.solar,1)],['直供',num(o.direct,1)],['入储',num(o.pin,1)],['弃光',num(o.curtail,1)]]).map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('')}</div></div>`}
 </section>`
}

const pct=x=>x==null?'—':num(x,1)+'%';
function sceneTable(){
 return table(['情景','日到站','日交付 / 度','完成率','光伏占比','总投资 / 万元','NPV / 万元','回收期'],runs.map((a,i)=>({sel:i===p.scenario,action:'select:scenario:'+i,cells:[variants[i],a.x.arrivals,num(a.day.energy),pct(a.f.complete),pct(a.f.green),num(a.f.invest,1),money(a.f.npv),a.f.payback?num(a.f.payback,1)+' 年':'未回本']})))
}
function configTable(){
 const {all}=run;
 return table(['供电方案','总投资 / 万元','年购电 / 万元','完成率','NPV / 万元','回收期','增量对照','差额 NPV / 万元'],all.map((a,i)=>{
  const j=i>=2?1:0;
  return {sel:i===p.mode,action:'select:mode:'+i,cells:[cids[i]+'　'+configs[i],num(a.invest,1),num(a.bill,2),pct(a.complete),money(a.npv),a.payback?num(a.payback,1)+' 年':a.invest?'未回本':'不适用',i?cids[i]+' − '+cids[j]:'基线',i?comparable(a,all[j])?money(a.npv-all[j].npv):'服务不同':'—']}
 }))
}
function dispatchTable(){
 const {all}=run;
 return table(['策略','电网入储 / 度','光伏入储 / 度','放出 / 度','弃光 / 度','光伏占比','未供 / 度','日电费 / 元'],all.slice(2).map((a,j)=>{
 const d=a.days[p.sky];return {sel:j+2===p.mode,action:'select:mode:'+(j+2),cells:[['C0 不补电','C1 限量补电','C2 成本调度'][j],num(d.gin,1),num(d.pin,1),num(d.out,1),num(d.curtail,1),pct(d.pct),num(d.short,1),num(d.bill,2)]}
 }))
}
const lower=(title,content,right='')=>`<section class="card lower"><div class="between"><h2>${title}</h2>${right}</div><div class="block">${content}</div></section>`;
function below(){
 const {l,day:d,all,f,x}=run;
 const notices=[];
 if(l.overflow)notices.push('场地还差 '+l.overflow+' 个位置。已按候车、快充、慢充顺序压减至可排数量，不代表原方案可落地。');
 if(l.maxpv<p.pv&&p.mode)notices.push('装机目标超过面积上限，按 '+l.maxpv+' kWp 测算。');
 if(f.complete<p.minServe)notices.push('完成率低于 '+p.minServe+'% 服务目标。请核对功率、到站高峰、车位和占位时间。');
 if(f.invest>p.budget)notices.push('超过模拟预算 '+num(f.invest-p.budget,1)+' 万元。');
 if(f.days.some(o=>o.short>.001))notices.push('有时段供电受限，实际交付量计费，服务不同的增量结果暂停。');
 let out=notices.length?'<div class="statusline">'+note(notices.join('　'),true)+'</div>':'';
 const sceneBox=()=>lower('上下行情景对照',sceneTable()+`<div class="summaryline">范围取三组输入的最小和最大结果，非置信区间。日指标取${weather[p.sky]}日，年指标按天气权重汇总。点击任一行可切换。</div>`,btn('params:0','调整区间','link','SlidersHorizontal'));
 if(page===0){
   out+=sceneBox()+lower('地块核查清单',`<div class="facts">${['场地授权与可用边界','现有充电设施及经营权','并网容量与购电合同'].map(s=>`<div><div class="row">${ic('CircleAlert',15)}${s}</div><p class="amber small">待核实</p></div>`).join('')}</div><p class="summaryline">${p.site?'此点位仅作城区对照情景。':'公开规划曾列出鄂尔多斯银行（中心医院东）停车场，现状、可经营范围及设备均待核实。若已有站点，需补录存量成本后再作增量比较。'}</p>`,btn('sources','查看资料','link','BookOpen'));
 }
 if(page===1){
   const line=[['priv','#16826d','私家车'],['taxi','#db9f39','网约 / 出租车']];
   out+=lower('分时到站与完成情况',legend([['#16826d','私家车'],['#db9f39','营运车'],['#28537c','完成车次']])+plot(d.rows,line,{stack:true,line:['done','#28537c','完成']})+`<div class="facts">${fact('私家车完成',d.doneP+' / '+d.priv)+fact('营运车完成',d.doneT+' / '+d.taxi)+fact('放弃 / 未充足',d.lost+' / '+(d.count-d.done),'车次')}</div><p class="summaryline">默认充电 1 小时，满位最多排至下一小时，功率不足可能部分交付。场地按双排车位和共用车道试排，未做转弯轨迹、结构或施工校核。</p>`,btn('params:5','分时到站权重','link','Settings2'))
 }
 if(page===2)out+=lower('设备与电量核对',`<div class="facts">${fact('车棚可铺面积',num(l.canopy),'m²')+fact('光伏装机 / 交流上限',num(Math.min(p.pv,l.maxpv))+' / '+p.inv,'kW')+fact('电池可用容量',num(p.batt*(p.maxSOC-p.minSOC)/100,1),'kWh')+fact('光伏直接利用',num(d.direct,1),'kWh')+fact('光伏就地消纳',d.solar?pct(d.used):'—')+fact('电池往返效率',pct(p.ce*p.de/100))}</div><p class="summaryline">可装上限取车棚可铺面积和额外屋面之和 × 装机密度。倾角与方位按简化系数调整模拟曲线，未经当地实测校准。</p>`,btn('params:2','全部设备参数','link','SlidersHorizontal'));
 if(page===3){
   const delta=all[2].days[p.sky].bill-d.bill;
   out+=lower('同一电池 · 三种调度',dispatchTable()+opsExplain()+`<div class="summaryline">${weather[p.sky]}日相对 C0 少付 ${num(delta,2)} 元电费。调度另外考虑模拟循环成本和需量费。电网入储后单独记账，不算作光伏。上方节省电费以纯购电为基准。</div>`,btn('detail','核对 24 小时','link','Clock3'));
   out+=lower('电池电量变化',plot(d.rows,[['soc','#0f8b71','期末 SOC %','line']])+note('每小时末电量占额定容量的百分比。日初回到日末同一储量，未计上网。'));
 }
 if(page===4){
   out+=lower('同站配置与增量比较',configTable()+breakEven()+`<div class="summaryline">点击行切换配置。三种光储充都与光充比较。服务量不一致时不计算节省。收益不重复叠加光伏自用和峰谷套利。</div>`,"<div class='row'>"+btn('traffic','保本车次','link','Calculator')+btn('annual','逐年差额','link','FileSpreadsheet')+'</div>' )+
   lower('建设投资拆分 · 万元',table(['项目','场地土建','接入配电','充电设备','光伏','储能与变流器','合计'],[[configs[p.mode],...f.capex.map(n=>num(n,2)),num(f.invest,2)]]),btn('params:4','更改报价','link','Settings2'))+sceneBox()+sensitivity();
 }
 return out
}
function render(refresh=true){
 if(refresh){runs=variants.map((_,i)=>solve(p,i));run=runs[p.scenario]}
 app.innerHTML=nav()+`<main>${titlebar()}<div class="main-grid">${viz()+controls()}</div>${strip()+below()}<footer>光序 · 鄂尔多斯　/　${variants[p.scenario]}情景 · ${weather[p.sky]}日 · ${configs[p.mode]}　/　所有输入均为模拟或手动假设，仅供方案讨论　${btn('help','测算口径','link','CircleHelp')}</footer></main>`;
 setView()
}

