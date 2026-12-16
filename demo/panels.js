const rangeDefs={
 arrivals:['日到站量','车次',10,500,1],privateK:['私家车目标电量','kWh',1,150,1],taxiK:['营运车目标电量','kWh',1,150,1],
 sun:['光伏参考利用小时','h/年',0,3000,1],service:['充电服务费','元/度',0,2,.01],sale:['向车主收取的电费','元/度',0,3,.01],
 off:['谷时购电价','元/度',0,2,.01],normal:['平时购电价','元/度',0,3,.01],peak:['峰时购电价','元/度',0,3,.01],build:['设备与工程报价系数','%',20,300,1]};
const groups=[
 {},
 {length:['场地净长','m',20,150,1],width:['场地净宽','m',15,100,1],reserve:['设备与检修预留带宽','m',1,15,.1],entrance:['出入口合计预留宽度','m',3,18,.1],bay:['车位宽度','m',2,5,.1],depth:['车位长度','m',4,8,.1],lane:['车道宽度','m',3,12,.1],
 fast:['目标快充位','个',0,80,1],slow:['目标慢充位','个',0,80,1],wait:['候车位','个',0,30,1],
 fastkw:['快充单枪功率','kW',1,650,1],slowkw:['慢充单枪功率','kW',1,60,1],cabinet:['共享充电总功率','kW',0,5000,1],grid:['可用接电功率','kW',0,2000,1],
 dwell:['每车占位时间（含充电）','h',1,6,1],share:['私家车占比','%',0,100,1],chargeEff:['充电设备效率','%',50,100,1],aux:['站内辅助负荷','kW',0,200,1],minServe:['目标完成率','%',0,100,1]},
 {pv:['目标光伏装机','kWp',0,700,1],inv:['逆变器交流上限','kW',0,1000,1],roof:['额外可用屋面','m²',0,3600,1],coverage:['充电位车棚覆盖比例','%',0,100,1],density:['光伏装机密度','kWp/m²',.01,.5,.01],tilt:['组件倾角','°',0,65,1],az:['朝向（正南 180°）','°',90,270,1],loss:['发电额外损失','%',0,100,1],
 batt:['电池额定容量','kWh',0,1200,1],pcs:['充放电功率','kW',0,500,1],minSOC:['SOC 下限与日初','%',0,95,1],maxSOC:['SOC 上限','%',5,100,1],ce:['电池充电效率','%',50,100,1],de:['电池放电效率','%',50,100,1]},
 {cap:['C1 电网入储上限','度/日',0,500,1],endBuy:['谷电补储窗口结束','时',1,12,1],release:['允许开始放电','时',12,23,1],wear:['循环成本（调度参考）','元/放电度',0,2,.001],lowW:['弱光日占比','%',0,100,1],highW:['晴好日占比','%',0,100,1],lowSun:['弱光发电倍率','%',0,100,1],highSun:['晴好发电倍率','%',100,250,1]},
 {period:['运营年限','年',1,30,1],discount:['年折现率','%',0,20,.1],budget:['建设预算','万元',0,5000,1],civil:['场地土建及预备费','万元',0,2000,.1],connect:['配电与接入','万元',0,2000,.1],acCost:['单个慢充位投入','万元',0,100,.01],dcCost:['单个快充位投入','万元',0,100,.01],pvCost:['光伏造价','元/W',0,20,.01],batCost:['电池造价','元/Wh',0,10,.01],pcsCost:['储能变流器','万元/kW',0,1,.001],rent:['年度租金','万元',0,100,.1],fixed:['人工保险等年固定费','万元',0,300,.1],maint:['年运维占总投资','%',0,20,.1],feePower:['需量费（按模拟峰值）','元/kW·月',0,200,.1],revShare:['收入分成与平台费','%',0,100,.1],tax:['正利润简化税率','%',0,50,.1],ramp:['首年运营天数比例','%',0,100,1],replace:['更换电芯年份（0 不换）','年',0,30,1],repl:['更换费占储能投入','%',0,150,1],salvage:['期末净残值率','%',0,100,1]},{}
];
const tabs=['上下区间','车位与客流','光伏与电池','调度与天气','投资与运营','24 小时表'];
const defs=Object.assign({},rangeDefs,...groups);
const getVal=(k,v=p)=>k in rangeDefs?v.ranges[k][v.scenario]:v[k];
const updateValue=(k,v,obj=p)=>{if(k in rangeDefs)obj.ranges[k][obj.scenario]=v;else obj[k]=v};
const field=(d,val,attr)=>`<input type="number" min="${d[2]}" max="${d[3]}" step="${d[4]}" value="${val}" aria-label="${d[0]}" title="${d[0]} · ${d[2]} 至 ${d[3]}" required ${attr}>`;
const setting=(k,v)=>`<label>${defs[k][0]}<span class="unitbox">${field(defs[k],v,'data-key="'+k+'"')}<small>${defs[k][1]}</small></span></label>`;
let draft,preciseKey;
function parameterBody(){
 const f=draft;
 const tips=['逐列编辑，三组假设独立运行。场地和设备由三组共用。区间是情景结果的最低与最高值，非市场预测。','几何试排按双排共用车道。到站时间按权重分配，满位最多等待 1 小时，其余未服务单列。','方位角东 90°、南 180°、西 270°。模型仅用简化系数。自定义光伏曲线后不再额外调整角度。','凌晨至窗口结束前按低价优先补储。光伏余电优先，预留晚间缺电，余量按高价时段先放。常态天数占剩余比例。','金额以万元为主。充电收入按车端电费与服务费之和。三情景的报价系数统一作用于建设成本。','到站和光伏为相对权重，系统会按全天总量归一化。购电价取各情景的峰平谷输入。价格时段按模拟设置，可逐小时修改。'];
 let body='';
 if(group===0)body=table(['项目 / 单位',...variants],Object.entries(rangeDefs).map(([k,d])=>[d[0]+'<br><small>'+d[1]+'</small>',...f.ranges[k].map((v,i)=>`<div class="tiny">${field(d,v,'data-range="'+k+'" data-col="'+i+'"')}</div>`)]),'dense');
 else if(group===5){
  body=`<div class="between"><label><input id="custom" type="checkbox" ${f.customSun?'checked':''}> 光伏权重已含角度修正</label>${btn('curvesReset','还原曲线','link','RotateCcw')}</div><br>`+table(['小时','私家车','营运车','光伏','价段'],H.map(h=>[ttime(h),...['privateCurve','taxiCurve','sunCurve'].map((k,i)=>`<div class="tiny">${field([['私家车','营运车','光伏'][i]+ttime(h),'',0,999,1],f[k][h],'data-curve="'+k+'" data-hour="'+h+'"')}</div>`),`<select data-price="${h}" aria-label="${h}时价段">${['谷','平','峰'].map((t,i)=>`<option value="${i}" ${i===f.prices[h]?'selected':''}>${t}</option>`).join('')}</select>`]),'dense')
 }else body=`<div class="fields">${Object.keys(groups[group]).map(k=>setting(k,f[k])).join('')}</div>`;
 if(group===0)body+=`<div class="block"><label class="field">自定义站点名称<span class="unitbox"><input maxlength="32" id="name" value="${esc(f.name)}"></span></label><textarea id="notes" maxlength="500" placeholder="自由输入 · 记录材料来源、日期、现场问题或假设理由">${esc(f.notes)}</textarea></div>`
 if(group===3)body+=`<div class="block">${note('气电含义待甲方确认，目前不计入供给。上网收入为 0。C1 / C2 为模拟购电入储，不表示具备许可。')}</div>`
 return `<div class="tabs">${tabs.map((t,i)=>btn('tab:'+i,t,i===group?'sel':'')).join('')}</div><div class="block">${note(tips[group])}</div><div class="block">${body}</div>`
}
function readDraft(){
 const b=overlay.querySelector('.body');
 for(const el of b.querySelectorAll('input[type=number]')){
  if(!el.checkValidity()){el.reportValidity();return false}
  const {key,range,col,curve,hour}=el.dataset;
  if(key)updateValue(key,+el.value,draft);
  if(range)draft.ranges[range][+col]=+el.value;
  if(curve)draft[curve][+hour]=+el.value;
 }
 if($('#custom')){draft.customSun=$('#custom').checked;b.querySelectorAll('select').forEach(el=>draft.prices[+el.dataset.price]=+el.value)}
 if($('#name')){draft.name=$('#name').value.trim()||siteNames[draft.site];draft.notes=$('#notes').value}
 const msg=validate(draft);if(msg){toast(msg);return false}
 return true
}
function validate(a){
 if(!a||!Number.isInteger(a.site)||a.site<0||a.site>=3)return '站点编号无效';
 for(const [k,d] of Object.entries(defs)){
    const arr=k in rangeDefs?a.ranges?.[k]:[a[k]];
    if(!Array.isArray(arr)||arr.length!==(k in rangeDefs?3:1)||arr.some(n=>!Number.isFinite(n)||n<d[2]||n>d[3]||Math.abs(n/d[4]-Math.round(n/d[4]))>1e-6))return d[0]+'应为 '+d[2]+' 至 '+d[3]+'，步长 '+d[4]
 }
 if(a.minSOC>=a.maxSOC)return 'SOC 下限必须小于上限';
 if(a.lowW+a.highW>100)return '弱光和晴好天数占比合计不能超过 100%';
 if(a.endBuy>a.release)return '补储窗口不能晚于放电开始时间';
 for(const k of ['privateCurve','taxiCurve','sunCurve','prices']){
    const arr=a[k];if(!Array.isArray(arr)||arr.length!==24||arr.some(t=>!Number.isInteger(t)||t<0||t>(k==='prices'?2:999))||k!=='prices'&&!sum(arr))return '检查 24 小时数据，曲线不能全为零'
 }
 for(const [k,max] of Object.entries({layout:1,sky:2,mode:4,scenario:2}))if(!Number.isInteger(a[k])||a[k]<0||a[k]>max)return '选项无效';
 if(typeof a.name!=='string'||!a.name.trim()||a.name.length>32||typeof a.notes!=='string'||a.notes.length>500||typeof a.customSun!=='boolean')return '站点名称或备注无效';
 return ''
}
const refs=[
 ['康巴什区电动汽车充电设施专项规划（2023—2030）','https://www.kbs.gov.cn/zwgk/zcwj/202312/P020231219662180892771.pdf','表 5-10 第 62 项曾列出鄂尔多斯银行（中心医院东）停车场，3 个交流桩、12 个直流终端为历史规划。演示设备组合独立设定。医院出租车设施另列，不合并。'],
 ['鄂尔多斯市卫健委 · 市中心医院','https://wjw.ordos.gov.cn/zfxxgkx/fdzdgk_xxgk/zsdw_jgjj/202412/t20241219_1285774.html','苏都街 6 号为医院地址，仅用于定位片区。银行停车场边界、开口、车位及占用未核实。'],
 ['康巴什区充电基础设施建设运营管理办法','https://www.kbs.gov.cn/protect/P0202512/P020251217/P020251217357830842935.pdf','第十六条涉及政府投资公共停车场特许经营。须核对产权、运营权限和项目适用性。'],
 ['鄂尔多斯市统计局 · 新型储能产业调研','https://tjj.ordos.gov.cn/dhtjsj/tjfx_78353/202608/t20260803_1833091.html','报告提及区域光伏年均利用 1600–1700 小时。不能直接代表这块屋面，本工具以可调模拟小时数和权重计算。'],
 ['蒙西工商业代理购电公告 · 2026 年 1 月','https://www.xlgl.gov.cn/xlgl/slsy/xwdt/tzgg/2026011409325470498/index.html','按月公告，仅作机制参考。购电主体、峰谷价格、入储许可、需量及税费均待核。'],
 ['蒙西代理购电表 · 2024 年 12 月','https://www.tpsq.gov.cn/tpsq/ztzl/yhyshj/2024121209555848581/2024121209552626348.pdf','初始时段参考该历史表的大风季划分。金额均为模拟值，需用当期合同及结算单更新。']
];
const sourceBody=()=>`<div class="prose">${note('公开资料查阅于 2026-12-16。地图为原创概念示意，位置和尺寸非实测。所有试算值均为模拟或用户假设。',true)}
<h3>本站还缺什么</h3><p>可用红线与授权、现有设备清单、逐时到站与交付量、接电批复、合同与收费、设备报价、运维分成和税务口径。气电待确认，暂不计入。若已有站，请先补齐存量投入差额。</p>
${refs.map(([t,u,d])=>`<a href="${u}" target="_blank" rel="noreferrer">${t}${ic('ExternalLink',14)}</a><p>${d}</p>`).join('')}
<h3>自填备注</h3><p class="break">${esc(p.notes||'暂无，可在参数中心补充')}</p></div>`;
const helpBody=()=>`<div class="prose">${note('三个情景仅限条件比较。所有估算均不能替代工程校核、场地授权或投资审批。',true)}
<h3>车位与服务</h3><p>矩形场地扣除检修、出入口及车道后排双排车位。先保留候车区，再排快充与慢充。到站按相对权重分配整数车次。营运车优先快充，私家车按补电量选择空枪。每车充电窗口 1 小时，其余占位时间不交付，最多等到下一小时。按相同典型日循环以承接跨日占位。完成率只计足额交付车次，部分电量仍按实计费。</p>
<h3>光伏与气象</h3><p>发电量以装机 × 参考年小时 ÷ 365 为基准，叠加天气比例、角度近似与损失，按光伏权重逐时分配，再受逆变器限幅。倾角以 30°、正南为模拟参考，方位会偏移出力时点。可用自定义权重替代角度修正。年值按弱光、常态和晴好日占比汇总，季节、积雪与逐年衰减未单独建模。</p>
<h3>能量与策略</h3><p>按交流母线记账。光伏直供优先，放电开始前的余电在电池可用空间、功率和晚间需求允许时入储。其余弃光。C0 不购电入储，C1 限量，C2 在可行档位中选成本较低者。C1/C2 都先给光伏留空间，再按预设低价窗口内从便宜到贵安排购电，优先补接入缺口，再替代高价购电。候选按电费、需量估算和循环成本排序，不保证全局最优。</p>
<p>电池日初日末都在 SOC 下限。按存量比例分摊放电来源。光伏供电占比 =（直供 + 光伏来源放电）÷ 实际站内负荷，不含电池充电，未计入认证绿电。消纳率含进入电池的光伏。时段内不可同时充放，固定规则不向电网反送。</p>
<h3>财务与敏感性</h3><p>项目现金流不含贷款。收入按车端交付量 ×（电费 + 服务费）。首年运营比例只缩放收入、购电量电费和抽成。需量按参与年化的最大典型日峰值 × 月费率 × 12 保守估算。按整期直线折旧至残值。ROI 为年均息税前利润 ÷ 总投资。税按正营业利润简算，更换直接计现金支出，不再重复扣循环成本。</p><p>第 0 年记总投入，年末计收付，最后一年加净残值。NPV 按年折现现金流求和。回收期按累计净流入插值，受更换或残值影响时取年末。三个情景的上下沿只表示三次重算的范围。若税、租赁或融资口径不完整，不据此立项。</p></div>`;


function hourly(r=run){
 const headers=['时段','到站','排队','完成','交付','站内需求','光伏可用','直供','光伏入储','电网入储','放电','其中光伏','SOC %','电网购入','弃光','缺电','电价','电费'];
 return [headers,...r.day.rows.map(o=>[ttime(o.h),o.priv+o.taxi,o.wait,o.done,...[o.energy,o.load,o.solar,o.direct,o.pin,o.gin,o.out,o.pout,o.soc,o.grid,o.curtail,o.short,o.price,o.bill].map(n=>+n.toFixed(3))])]
}
function annual(r=run,par=p){
 const {all,f}=r;
 const delta=(i,j,y)=>comparable(all[i],all[j])?+(all[i].cash[y]-all[j].cash[y]).toFixed(4):'服务不同';
 return [['年份','收入','经营支出','简化税费','替换','残值','现金流','累计','累计折现','B−A','C0−B','C1−B','C2−B'],...[{y:0,rev:0,annual:0,tax:0,swap:0,residual:0,cf:-f.invest,cum:-f.invest,npv:-f.invest},...f.flows].map(o=>[o.y,...[o.rev,o.annual,o.tax,o.swap,o.residual,o.cf,o.cum,o.npv].map(n=>+n.toFixed(4)),delta(1,0,o.y),delta(2,1,o.y),delta(3,1,o.y),delta(4,1,o.y)])]
}
const snapshot=()=>({version:VERSION,recorded:new Date().toISOString(),simulated:true,input:structuredClone(p)});
const storeKey='guangxu.snapshots.1';
function library(){try{return JSON.parse(localStorage.getItem(storeKey)||'[]')}catch{return []}}
function siteCards(){
 return `<p class="dim">保留当前地块的手动修改，另两块为城市类型模拟初值。点击卡片查看该地块。城区、成本及客群不同，不能直接认定最优站点。</p><div class="compareCards">${siteNames.map((name,i)=>{
   const s=i===p.site?p:(sitesCache[i]||initial(i)),a=solve(s);
   return `<button data-act="site:${i}" class="${i===p.site?'sel':''}"><small>${districts[i]} · ${variants[s.scenario]}</small><h3>${esc(s.name)}</h3><span class="pill">${i?'虚构点位':'规划线索 · 待核'}</span>${[['可排充电位',a.l.active+' 个'],['预计日到站',a.x.arrivals+' 次'],['充电完成率',pct(a.f.complete)],['接电上限',s.grid+' kW'],['光伏供电',pct(a.f.green)],['项目净现值',num(a.f.npv,1)+' 万'],['服务与预算',a.f.complete>=s.minServe&&a.f.invest<=s.budget&&!a.l.overflow?'模拟通过':'需调整']].map(([k,v])=>'<div class="kv"><span>'+k+'</span><b>'+v+'</b></div>').join('')}</button>`
 }).join('')}</div>${note('地块还需核实产权、通行与实际竞品、露天或屋面条件、租期与接入批复。各地块只在本次打开期间保留修改，长期留存请保存方案。')}`
}
let modalTitle='';
function drawer(type,arg){
 modal=type;let title='',body='',buttons='',wide=false;
 switch(type){
 case 'params':if(!draft)draft=structuredClone(p);group=+arg;title='参数中心';body=parameterBody();buttons=btn('apply','应用并重算','primary','Check');break;
 case 'precise':preciseKey=arg;draft=structuredClone(p);title='精确输入';body=setting(arg,getVal(arg))+'<p class="block">允许范围 '+defs[arg][2]+' – '+defs[arg][3]+' '+defs[arg][1]+'</p>';buttons=btn('apply','确认调整','primary','Check');break;
 case 'traffic':title='保本车次试算';body=trafficResult();break;
 case 'optim':title='配置比选 · 模拟条件';wide=true;body=optimizeBody();break;
 case 'sites':case 'compareSites':title='候选场地比选';body=siteCards();wide=true;break;
 case 'detail':case 'annual':{
  const h=type==='detail',data=h?hourly():annual();
  title=h?'逐时电量平衡':'逐年项目现金流';wide=true;
  body=`<p>${variants[p.scenario]}情景 / ${configs[p.mode]}　${h?weather[p.sky]+'日，电量为 kWh，电价元/度，电费元':'金额单位为万元，差额从各方案未舍入现金流得出'}</p><div class="block">${table(data[0],data.slice(1),'dense')}</div><p class="block">可左右滚动查看更多列。${h?'放电中的光伏部分已扣除充放损耗。':'第 0 年为建设投资，项目口径不含融资。'}</p>`;
  buttons=btn('csv:'+(h?'hour':'year'),'下载 CSV','primary','Download');break}
 case 'sources':title='数据依据与待核事项';body=sourceBody();buttons=btn('help','测算口径','primary','Calculator');break;
 case 'help':title='测算口径与边界';body=helpBody();break;
 case 'reset':title='重置当前场地？';body=note('恢复此场地的初始模拟输入。不会改动方案库和其他地块。',true);buttons=btn('confirmReset','恢复初值','primary','RotateCcw');break;
 case 'save':title='保存当前方案';body=`<label class="field">名称<span class="unitbox"><input id="saveName" maxlength="48" value="${esc(p.name)} · ${variants[p.scenario]} · ${cids[p.mode]}"></span></label><p class="block">在当前浏览器本地保存完整输入和版本，不上传数据。跨电脑或跨浏览器使用请导出 JSON 快照。</p>`;buttons=btn('confirmSave','保存副本','primary','BookmarkPlus');break;
 case 'library':{
  title='方案库';body=`<p>点击已存方案恢复输入。读取前请先保存需要保留的修改。</p>`;
  const a=library();
  if(!a.length)body+='<div class="block">'+note('还没有保存的方案，可以保存当前测算，或从本地导入快照。')+'</div>';
  body+=a.map((o,i)=>`<div class="between"><button class="listbtn" data-act="restore:${i}">${ic('FileText')}<div class="grow break">${esc(o.title)}<em>${esc(new Date(o.recorded).toLocaleString('zh-CN'))} · v${esc(o.version)}</em></div>${ic('ChevronRight')}</button>${btn('delete:'+i,'','square','Trash2','删除此快照')}</div>`).join('');
  buttons=btn('import','导入快照','btn','Upload')+btn('save','保存方案','primary','BookmarkPlus');break}
 case 'export':
 title='导出方案';body=`<h3 class="break">${esc(p.name)}</h3><p>${variants[p.scenario]}情景 · ${configs[p.mode]} · ${weather[p.sky]} · 模拟数据</p>`+[
   ['report','完整测算报告','离线 HTML，含区间、图表、时序、财务和输入，可打印为 PDF','FileText'],
   ['csv:hour','24 小时供电表','逐时车流、充放、电量来源与电费 · CSV','Clock3'],
   ['csv:year','年度现金流','逐年收支、替换、残值和增量对照 · CSV','FileSpreadsheet'],
   ['json','可复算参数快照','所有场地输入、三组假设与当前策略 · JSON','Database'],
   ['import','导入已有快照','同版本输入复算，会替换当前未保存的输入','Upload']
 ].map(([a,t,d,i])=>btn(a,`<div class="grow"><b>${t}</b><em>${d}</em></div>${ic('ChevronRight')}`,'listbtn',i)).join('');break;
 }
 modalTitle=title;
 overlay.innerHTML=`<div class="shade"><aside class="drawer ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${title}"><div class="between"><h2>${title}</h2>${btn('close','','square','X','关闭')}</div><div class="body">${body}</div><div class="row">${btn('close',draft?'取消':'关闭')}<div class="grow"></div>${buttons}</div></aside></div>`;
 document.body.style.overflow='hidden';
 if(type==='precise')overlay.querySelector('input').select();
}
function download(data,mime,suffix){
 const a=document.createElement('a');const url=URL.createObjectURL(new Blob([data],{type:mime}));a.href=url;
 a.download='光序-'+p.name.replace(/[^\u3400-\u9fffA-Za-z0-9 _-]/g,'')+'-'+variants[p.scenario]+'-'+cids[p.mode]+'-'+suffix;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function report(){
 const year=annual(),hr=hourly(),{day:d,f,l}=run;
 const style=document.querySelector('style').textContent;
 const params=table(['参数','所选输入','单位'],Object.entries(defs).map(([k,a])=>[a[0],getVal(k),a[1]]));
 const report=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>光序 · 模拟测算报告</title><style>${style}.tablewrap{max-height:none}main{padding:30px}h2{margin:22px 0 12px}.card{margin:16px 0}.selectable{cursor:auto!important}.planfig{max-width:720px;margin:auto}td,th{font-size:12px;padding:8px} @page{size:A4 landscape;margin:12mm}@media print{body{background:white}main{padding:0}.tablewrap{overflow:visible}td,th{font-size:9px;padding:4px 3px}tr,.tip,h2{break-inside:avoid}h2{break-after:avoid}.planfig{max-width:570px}.primary,.lower button{display:none}.seg{display:none}.chart{max-width:680px}a{color:#183f38}}</style><body><main>
 <div class="between"><h1>光序 · ${esc(p.name)}　模拟测算报告</h1><button class="primary" onclick="window.print()">打印 / PDF</button></div>
 <p>${districts[p.site]} · ${variants[p.scenario]}情景 · ${weather[p.sky]}日 · ${configs[p.mode]} · ${new Date().toLocaleString('zh-CN')} · v${VERSION}</p>
 ${note('全篇为模拟或手工假设，地块未核实。气电关闭，不计上网。不得作为工程、合同或投资结论。',true)}
 <h2>服务与财务摘要</h2><p>可用充电位 ${l.active} 个，典型日交付 ${num(d.energy,1)} kWh，年加权完成率 ${pct(f.complete)}，年光伏供电占比 ${pct(f.green)}。总投资 ${num(f.invest,2)} 万元，项目 NPV ${num(f.npv,2)} 万元，ROI ${pct(f.roi)}，静态回收 ${f.payback?num(f.payback,2)+' 年':'期限内未回本或无投入'}。</p>
 <p>排布缺位 ${l.overflow} 个，实际使用装机 ${p.mode?Math.min(l.maxpv,p.pv):0} kWp，日未满足电量 ${num(d.short,2)} kWh。预算 ${p.budget} 万元，完成率目标 ${p.minServe}%。</p>
 <h2>情景区间</h2>${sceneTable()}<h2>概念排布 · 非施工图</h2><div class="planfig">${sitePlan(p,l)}</div><p>按编号依次为快充 ${l.fast}、慢充 ${l.slow}、候车 ${Math.min(l.slots,p.wait)}，其余预留。</p>
 <h2>同站投资对照</h2>${configTable()}<h2>调度对照</h2>${dispatchTable()}
 <h2>逐时供电 · kWh，元</h2>${plot(d.rows,[['direct','#159776','直供'],['out','#e8aa43','放电'],['gridDirect','#5892c8','电网直供'],['short','#df7b69','缺电']],{stack:true})}<p>绿为光伏，黄为电池，蓝为电网，红为缺口。横轴为小时。</p>${table(hr[0],hr.slice(1))}
 <h2>年度现金流与增量 · 万元</h2>${plot([{cf:-f.invest,cum:-f.invest},...f.flows],[['cf','#40aa8e','年度现金流'],['cum','#174f46','累计','line']])}<p>柱形为现金流，折线为未折现累计值。横轴为年度。</p>${table(year[0],year.slice(1))}<h2>参数与输入</h2>${params}
 <h2>三组输入</h2>${table(['因素',...variants],Object.entries(rangeDefs).map(([k,d])=>[d[0]+' / '+d[1],...p.ranges[k]]))}
 <h2>原始权重与时段</h2>${table(['时刻','私家车','营运车','光伏','购电段'],H.map(h=>[ttime(h),p.privateCurve[h],p.taxiCurve[h],p.sunCurve[h],['谷','平','峰'][p.prices[h]]]))}
 <p>曲线已含朝向修正　 ${p.customSun?'是':'否'}，布置为 ${p.layout?'60°':'90°'}。</p><h2>来源与界限</h2>${sourceBody()}${helpBody()}</main></body></html>`;
 download(report,'text/html;charset=utf-8','模拟报告.html')
}

