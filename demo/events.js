const sitesCache={};
let timer;
function toast(t){const n=$('#toast');n.textContent=t;n.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('show'),3200)}
function closeDrawer(){modal='';draft=null;overlay.innerHTML='';document.body.style.overflow=''}
function setView(){
 const n=$('.scene');if(!n)return;
 n.style.transform=`translate(${pan[0]}px,${pan[1]}px) scale(${zoom})`;n.classList.toggle('zoomed',zoom>1)
}
function switchPage(i){
 page=+i;
 if((page===2||page===3)&&p.mode<2){p.mode=2;toast('切换到 C0 光储配置，以查看设备与调度')}
 render();window.scrollTo(0,0)
}
function restore(obj){
 if(!obj||obj.version!==VERSION)throw Error('快照版本不匹配');
 const err=validate(obj.input);if(err)throw Error(err);
 const base=initial(obj.input.site);
 for(const k of Object.keys(base))base[k]=structuredClone(obj.input[k]);
 base.ranges=Object.fromEntries(Object.keys(rangeDefs).map(k=>[k,base.ranges[k]]));
 p=base;page=0;zoom=1;pan=[0,0];closeDrawer();render();window.scrollTo(0,0);toast('已从输入快照复算')
}
function chooseSite(i){
 sitesCache[p.site]=p;p=sitesCache[i]||initial(i);zoom=1;pan=[0,0];closeDrawer();switchPage(0)
}
function act(action){
 const [a,b,c]=action.split(':');
 switch(a){
 case 'optim':allowGrid=false;goal=0;picks=candidates(p,allowGrid);drawer('optim');break;
 case 'pick':{
  const {mode,pv,batt,fast,slow}=picks[+b];
  Object.assign(p,{mode,pv,batt,fast,slow});closeDrawer();switchPage(4);toast('已应用候选配置，更新全部三组情景');break}
 case 'page':switchPage(+b);break;
 case 'close':closeDrawer();break;
 case 'select':
   if(b==='goal'){goal=+c;drawer('optim');break}
   if(b==='battery')p.mode=+c+2;else p[b]=+c;render();break;
 case 'site':chooseSite(+b);break;
 case 'mapMenu':$('.maplist').classList.toggle('hidden');break;
 case 'plus':case 'minus':case 'locate':
   zoom=a==='locate'?1:clamp(zoom+(a==='plus'?.35:-.35),1,2.75);
   if(zoom===1)pan=[0,0];else pan=pan.map(t=>t*(a==='minus'?.7:1));setView();break;
 case 'tab':if(readDraft())drawer('params',+b);break;
 case 'curvesReset':{const init=initial();for(const k of ['privateCurve','taxiCurve','sunCurve','prices','customSun'])draft[k]=init[k];drawer('params',5);break}
 case 'apply':
   if(readDraft()){p=draft;closeDrawer();render();toast('参数已更新，三组情景已重新计算')}break;
 case 'hour':hour=+b;render(false);break;
 case 'confirmReset':p=initial(p.site);zoom=1;pan=[0,0];closeDrawer();render();toast('已重置当前场地');break;
 case 'confirmSave':{
   const title=$('#saveName').value.trim();if(!title)return toast('请填写名称');
   try{const items=library();items.unshift({...snapshot(),title});localStorage.setItem(storeKey,JSON.stringify(items));closeDrawer();toast('已保存在本机方案库')}
   catch(e){toast('本地存储不可用，已改为下载快照');act('json')}break}
 case 'restore':try{restore(library()[+b])}catch(e){toast(e.message)}break;
 case 'delete':{
   const ls=library();if(confirm('从方案库删除「'+ls[+b].title+'」？')){ls.splice(+b,1);localStorage.setItem(storeKey,JSON.stringify(ls));drawer('library')}break}
 case 'csv':{
   const data=b==='hour'?hourly():annual();
   const meta=[['光序模拟测算',variants[p.scenario],configs[p.mode],weather[p.sky],b==='hour'?'kWh 元':'万元',VERSION],...data];
   download('\ufeff'+meta.map(row=>row.join(',')).join('\r\n'),'text/csv;charset=utf-8',b==='hour'?'逐时电量.csv':'年度现金流.csv');break}
 case 'json':download(JSON.stringify(snapshot(),null,2),'application/json','参数.json');break;
 case 'report':report();break;
 case 'import':{
  const file=document.createElement('input');file.type='file';file.accept='.json';file.onchange=async()=>{
    try{const src=file.files[0];if(!src)return;if(src.size>1e6)throw Error('文件过大，请选择本站 JSON 快照');restore(JSON.parse(await src.text()))}catch(e){toast('无法导入，'+e.message)}
  };file.click();break}
 default:drawer(a,b)
 }
}
document.addEventListener('click',e=>{
 const cmd=e.target.closest('[data-act]');
 if(e.target.classList.contains('shade')){closeDrawer();return}
 if(!cmd?.matches('[data-act="mapMenu"]'))$('.maplist')?.classList.add('hidden');
 if(cmd)act(cmd.dataset.act)
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDrawer();$('.maplist')?.classList.add('hidden')}if(e.key==='Enter'&&modal==='precise')act('apply')});
let frame;
function refreshPartial(){
 frame=null;
 const old=app.querySelector('.panel');runs=variants.map((_,i)=>solve(p,i));run=runs[p.scenario];
 if(page!==0)app.querySelector('.main-grid section').outerHTML=viz();
 const container=document.createElement('div');container.innerHTML=controls();
 const slider=old.querySelector('.sliderlist');
 container.querySelector('.sliderlist').replaceWith(slider.cloneNode(true));
 for(const el of ['.kv.small','.tip','.kv:not(.sl .kv):not(.klabel)']){
  const a=old.querySelector(el),b=container.querySelector(el);if(a&&b&&!a.contains(slider))a.innerHTML=b.innerHTML;
 }
 const foot=app.querySelector('footer');
 for(const el of app.querySelectorAll('.strip,.lower,.statusline'))el.remove();
 foot.insertAdjacentHTML('beforebegin',strip()+below())
}
app.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.slide;if(!k)return;
 updateValue(k,+el.value);
 el.style.setProperty('--v',((el.value-el.min)/(el.max-el.min)*100)+'%');
 el.parentElement.querySelector('.val').firstChild.textContent=el.value;
 cancelAnimationFrame(frame);frame=requestAnimationFrame(refreshPartial)
});
app.addEventListener('change',e=>{
 if(e.target.dataset.slide && frame){cancelAnimationFrame(frame);refreshPartial()}
});
let drag;
app.addEventListener('pointerdown',e=>{
 const n=e.target.closest('.scene');if(!n||zoom<=1)return;
 n.setPointerCapture(e.pointerId);n.classList.add('drag');drag=[e.clientX-pan[0],e.clientY-pan[1]]
});
app.addEventListener('pointermove',e=>{
 if(!drag)return;const n=$('.scene');if(!n)return;
 const maxX=n.offsetWidth*(zoom-1)/2,maxY=n.offsetHeight*(zoom-1)/2;
 pan=[clamp(e.clientX-drag[0],-maxX,maxX),clamp(e.clientY-drag[1],-maxY,maxY)];setView()
});
for(const type of ['pointerup','pointercancel'])app.addEventListener(type,()=>{drag=null;$('.scene')?.classList.remove('drag')});
render();

overlay.addEventListener('change',e=>{
 if(e.target.id==='allowGrid'){allowGrid=e.target.checked;picks=candidates(p,allowGrid);drawer('optim')}
})
