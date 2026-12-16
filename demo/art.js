// Original schematic vector artwork. Distances and road geometry are illustrative.
function districtScene(p){
 let seed=233+p.site; const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const choose=a=>a[Math.floor(rand()*a.length)];
 const pt=(x,y,z=0)=>[450+x*.945-y*.327,286+x*.237+y*.678-z];
 const xy=(...a)=>pt(...a).map(x=>x.toFixed(1)).join(',');
 const plane=(x,y,w,h,z=0)=>[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]];
 const poly=(pts,c,attrs='')=>`<polygon points="${pts.map(a=>xy(...a)).join(' ')}" fill="${c}" ${attrs}/>`;
 const rect=(x,y,w,h,c,z=0,attr='')=>poly(plane(x,y,w,h,z),c,attr);
 const roadLine=(x,y,a,b,color,width=1,dash='')=>`<line x1="${pt(x,y)[0]}" y1="${pt(x,y)[1]}" x2="${pt(a,b)[0]}" y2="${pt(a,b)[1]}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
 const cube=(x,y,w,d,h,top,front,right,base=0)=>{
   let [a,b,c,e]=plane(x,y,w,d,base),up=plane(x,y,w,d,base+h);
   return poly([b,c,up[2],up[1]],right)+poly([c,e,up[3],up[2]],front)+poly(up,top)
 }
 let svg=`<svg class="city" viewBox="0 0 900 552" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-label="城区场地示意，非测绘地图">
 <defs><linearGradient id="lawn" x2="1" y2="1"><stop stop-color="#cbdcc7"/><stop offset="1" stop-color="#adcbb4"/></linearGradient>
 <radialGradient id="foliage" cx="30%" cy="23%" r="75%"><stop stop-color="#c3d996"/><stop offset=".5" stop-color="#9cc388"/><stop offset=".97" stop-color="#6ba47e"/></radialGradient>
 <radialGradient id="pine" cx="30%" cy="22%" r="78%"><stop stop-color="#aad0a1"/><stop offset=".6" stop-color="#7ab28d"/><stop offset="1" stop-color="#4c8974"/></radialGradient>
 <linearGradient id="pave" x2=".3" y2="1"><stop stop-color="#aed7ce"/><stop offset="1" stop-color="#77c6b0"/></linearGradient>
 <filter id="pinSh" x="-60%" y="-60%" width="240%" height="250%"><feDropShadow dx="1" dy="4" stdDeviation="4" flood-color="#153e39" flood-opacity=".28"/></filter>
 <pattern id="roofCell" width="9.45" height="7.1" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .25 -.48 1 0 0)"><rect width="10" height="8" fill="#356687"/><path d="M0 7V0H10" stroke="#9fc7d9" stroke-width=".85" fill="none"/></pattern></defs>
 <rect width="900" height="552" fill="#e1e6e0"/>`;
 const arr=[],add=(x,y,s)=>arr.push({z:y+.25*x,s});
 function tree(x,y,r=10){
   const [u,v]=pt(x,y),rr=r*(.74+rand()*.55);
   add(x,y,`<g transform="translate(${u.toFixed(1)} ${v.toFixed(1)}) scale(${(rr/10).toFixed(2)})"><ellipse cx="6" cy="3" rx="12" ry="6.6" fill="#285841" opacity=".14"/><path d="M0 0V-7" stroke="#856c52" stroke-width="2.2"/><ellipse cy="-10" rx="9" ry="10.5" fill="url(#${rand()>.46?'foliage':'pine'})"/><path d="M-6 -12q.6 -4 5 -5" fill="none" stroke="white" stroke-width="1.6" opacity=".23" stroke-linecap="round"/></g>`)
 }
 function building(x,y,w,d,h,hospital=false){
   let roof=choose(['#f8f7ee','#f5f4e9','#f6f9f8','#f6f4eb']),s=rect(x+10,y+h*.14,w+h*.32,d+h*.28,'#516e692b');
   s+=cube(x,y,w,d,h,roof,'#dee4df','#bdcfcf');
   for(let z=5;z<h-5;z+=11){
     s+=poly([[x+3,y+d,z],[x+w-3,y+d,z],[x+w-3,y+d,z+6],[x+3,y+d,z+6]],hospital?'#80abb6':'#acbfc1');
     s+=poly([[x+w,y+3,z],[x+w,y+d-3,z],[x+w,y+d-3,z+6],[x+w,y+3,z+6]],hospital?'#6496a4':'#92abae')
   }
   for(let k=8;k<w;k+=13)s+=poly([[x+k,y+d,0],[x+k+2.8,y+d,0],[x+k+2.8,y+d,h-2],[x+k,y+d,h-2]],'#e8eee9');
   for(let k=7;k<d-2;k+=12)s+=poly([[x+w,y+k,0],[x+w,y+k+2,0],[x+w,y+k+2,h-2],[x+w,y+k,h-2]],'#c4d5d3');
   s+=rect(x+3,y+3,w-6,d-6,'#dfe6e2',h)+rect(x+5,y+5,w-10,d-10,roof,h);
   s+=cube(x+8,y+7,w*.34,d*.31,5,'#fffef5','#d0d9d4','#b0c5c2',h);
   if(w>58)s+=cube(x+w*.58,y+7,15,11,4,'#ecefe8','#cdd8d2','#b4c5c1',h)
   if(hospital){
     s+=cube(x+w*.5-17,y+d,34,3,h+1,'#fff','#f9f8f1','#e5e4df');
     const [u,v]=pt(x+w*.5,y+d+3,h-17);
     s+=`<path d="M-4 -12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z" fill="#eb806d" transform="translate(${u} ${v}) skewY(14)"/>`
   }
   add(x+w/2,y+d,s)
 }
 function car(x,y,hor=false,paint=null){
    const w=hor?16:8,d=hor?8:16,c=paint||choose(['#ffffff','#fffdf3','#43768a','#f1b765','#72858f','#dfe9e9']);
    add(x+w/2,y+d,rect(x+2,y+2,w,d,'#41595744')+cube(x,y,w,d,3,c,'#b6c7c8','#819298')+cube(x+w*.14,y+d*.16,w*.72,d*.68,3,'#466270','#577181','#688393',3)+rect(x+w*.23,y+d*.27,w*.54,d*.45,c,6))
 }
 const xs=[-586,-224,233,610],ys=[-460,-157,155,437];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   let x=xs[i]+39,y=ys[j]+36,w=xs[i+1]-x-39,d=ys[j+1]-y-36;
   svg+=rect(x-10,y-10,w+20,d+20,'#f2f2e9')+rect(x,y,w,d,'url(#lawn)');
   if(i!==1||j!==1){
     const hosp=i===0&&j===1;
     svg+=rect(x+14,y+13,w-28,d-26,'#e3e6dd');
     if(hosp){
        building(x+24,y+35,70,130,48);
        building(x+104,y+25,142,74,82,p.site===0);
        building(x+114,y+108,133,43,27);
        for(let v=0;v<8;v++)car(x+95+v*18,y+182)
     }else if(i===2&&j===1){
        building(x+27,y+29,114,56,47);building(x+160,y+30,94,108,89);
        building(x+40,y+116,86,44,44);
        for(let k=0;k<12;k++)tree(x+30+k*17,y+185,12)
     }else{
       for(let a=0;a<3;a++)for(let b=0;b<2;b++){
          const bx=x+24+(w-42)/3*a,by=y+19+(d-24)/2*b;
          if(rand()<.14){for(let v=0;v<11;v++)tree(bx+rand()*60,by+rand()*45,13)}
          else building(bx,by+rand()*12,(w-57)/3-6,44+rand()*15,24+rand()*64)
       }
     }
   }
   for(let k=3;k<w-4;k+=18){tree(x+k,y+4,9);if(k<w*.4||k>w*.6)tree(x+k,y+d-5,9)}
   for(let k=22;k<d-8;k+=19){tree(x+3,y+k,9);tree(x+w-5,y+k,8)}
 }
 for(const x of xs){
    svg+=rect(x-28,-900,56,1800,'#c3cecc');
    for(let a of [-1.4,1.4,-14,14])svg+=roadLine(x+a,-900,x+a,900,Math.abs(a)<3?'#fbefcf':'#fcfcf8',1.2,Math.abs(a)<3?'':'8 6');
 }
 for(const y of ys){
    svg+=rect(-900,y-25,1800,50,'#c4cfcd');
    for(let a of [-1.3,1.3,-13,13])svg+=roadLine(-900,y+a,900,y+a,Math.abs(a)<3?'#ffefc8':'#fff',1.15,Math.abs(a)<3?'':'9 6');
    for(const x of xs){
       svg+=rect(x-32,y-26,64,52,'#c4cfcd');
       for(let k=-21;k<=22;k+=6) for(let s of [-1,1])svg+=rect(x+k,y+s*35-5,3.6,10,'#ffffffdb')+rect(x+s*40-5,y+k,10,3.6,'#ffffffdb')
    }
    for(let n=-500;n<610;n+=67+rand()*74)if(!xs.some(x=>Math.abs(n-x)<70))car(n,y+(rand()<.5?-17:10),true)
 }
 for(const x of xs)for(let n=-470;n<440;n+=62+rand()*45)if(!ys.some(y=>Math.abs(n-y)<55))car(x+(rand()<.5?-21:13),n)
 const mid=`stroke-linejoin="round" stroke-width="4.5" stroke="#00836d"`;
 svg+=rect(-168,-104,346,203,'#ffffff',0,'stroke="white" stroke-width="9"')+rect(-168,-104,346,203,'url(#pave)',0,mid);
 svg+=rect(-160,-96,330,187,'none',0,'stroke="white" stroke-width="1.5" stroke-dasharray="6 4"');
 svg+=rect(-150,-85,310,157,'#8eb4ac')+rect(-150,-39,310,56,'#c3d6cf')+rect(-10,-15,40,135,'#c3d6cf');
 for(let i=0;i<17;i++){for(let k of [-79,26]){
    if(k>0&&i>=7&&i<=10)continue;
    let x=-144+i*17.5;svg+=rect(x,k,17.5,39,'none',0,'stroke="#edf7ee" stroke-width="1.7"');
    if(rand()<.84)car(x+4,k+11);
    add(x+1,k+38,cube(x+1,k+35,3.8,4,8,'#fafffd','#fafbf8','#64998d'))
 }}
 for(const [x,y,w] of [[-146,-85,119],[31,-85,119],[-146,26,103],[49,26,101]]){
   let s=rect(x+6,y+5,w,35,'#0b3b4a30');
   for(const a of [x+5,x+w-10])s+=cube(a,y+9,4,4,20,'#fff','#e5edee','#819d9b');
   s+=cube(x,y,w,34,2.6,'url(#roofCell)','#c4dae4','#95b6cd',20)+rect(x,y,w,34,'none',22.6,'stroke="#f4fbfc" stroke-width="1.8"');
   add(x+w/2,y+60,s)
 }
 for(let i=0;i<10;i++){tree(-148+i*31,78,6);tree(-148+i*31,-93,6)}
 svg+=arr.sort((a,b)=>a.z-b.z).map(o=>o.s).join('');
 function sign(x,y,txt){
   const w=txt.length*13+24;
   return `<g transform="translate(${x} ${y})"><rect x="${-w/2}" y="-15" width="${w}" height="27" rx="8" fill="#fffffff2" stroke="#1437291a"/><text font-size="13" fill="#435e5b" font-weight="600" x="0" y="3" text-anchor="middle">${txt}</text></g>`
 }
 svg+=sign(150,182,['市中心医院','商业中心','社区中心'][p.site])+sign(767,295,['办公区','商务区','居民区'][p.site])+sign(585,76,'住宅区');
 svg+=`<g font-size="14" letter-spacing="4" fill="#657f7d" text-anchor="middle"><text transform="translate(393 378) rotate(14)">${p.site===0?'苏都街':'城市主路'}</text><text transform="translate(205 303) rotate(-64.3)">${p.site===0?'恩和路':'支路'}</text></g>
 <ellipse cx="455" cy="280" rx="33" ry="17" fill="#08645844"/><ellipse cx="455" cy="278" rx="16" ry="8" fill="#f6fff8c9"/>
 <g filter="url(#pinSh)" transform="translate(455 241)"><path d="M0 36C-6 30 -26 10 -26 -6A26 26 0 0 1 26 -6C26 10 6 30 0 36Z" fill="#006f5a" stroke="white" stroke-width="3"/><path d="M4 -22L-13 -3H-3L-6 11L12 -10H2Z" fill="#f8d574"/></g>`;
 return svg+'</svg>'
}

function sitePlan(p,l){
 const sc=Math.min(722/p.length,390/p.width),W=p.length*sc,D=p.width*sc;
 const x=(860-W)/2,y=(494-D)/2,w=l.pitch*sc,d=l.deep*sc,off=p.entrance*sc/2;
 let s=`<svg viewBox="0 0 860 508" class="diagram"><defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#9acbc4" stroke-opacity=".35"/></pattern></defs><rect width="860" height="508" fill="#ebf4f0"/><rect width="860" height="508" fill="url(#grid)"/>
 <g font-size="15" text-anchor="middle" fill="#54776c"><text x="430" y="${y-16}">${p.length} m</text><text transform="translate(${x-19} 250) rotate(-90)">${p.width} m</text></g>
 <g transform="translate(${x} ${y})"><rect width="${W}" height="${D}" rx="3" fill="#fdfefc" stroke="#529083" stroke-width="2"/>
 <rect width="${W}" height="${p.reserve*sc}" fill="#badbd0"/><text x="${W/2}" y="${p.reserve*sc*.55+4}" fill="#3e6b60" font-size="${Math.min(p.reserve*sc*.64,14)}" text-anchor="middle">设备及检修预留区 · ${p.reserve} m</text>`;
 for(let row=0;row<l.rows;row++){
   const y=p.reserve*sc+row*d+Math.ceil(row/2)*p.lane*sc;
   if(row%2===0)s+=`<rect y="${y+d}" width="${W}" height="${p.lane*sc}" fill="#e7eeeb"/><path d="M0 ${y+d+p.lane*sc/2}h${W}" stroke="white" stroke-width="3" stroke-dasharray="25 12"/><text x="${W*.5}" y="${y+d+p.lane*sc/2+4}" font-size="13" text-anchor="middle" fill="#658078">→　行车道 ${p.lane} m　→</text>`;
   for(let c=0;c<l.cols;c++){
     let i=row*l.cols+c, k=i<l.fast?0:i<l.active?1:i<l.active+p.wait?2:3;
     const fill=['#057e6b','#5895c4','#e6ae49','#dce5df'][k];
     s+=`<g transform="translate(${off+c*w+1} ${y+2}) skewX(${p.layout?Math.atan(l.edge/l.deep)*180/Math.PI:0})">
     <rect width="${Math.max(1,w-2)}" height="${d-4}" fill="${fill}" rx="2"/>
     <rect x="${w*.17}" y="${d*.13}" width="${w*.6}" height="${d*.58}" rx="${w*.13}" stroke="white" opacity=".6" fill="none"/>
     <text x="${w*.47}" y="${d*.52}" fill="${k===3?'#68857e':'white'}" text-anchor="middle" font-size="${Math.min(13,w*.32,d*.24)}">${i+1}</text></g>`
   }
 }
 return s+`<path d="M${off/2} ${D+25}v-42l-6 8m6-8 6 8M${W-off/2} ${D-17}v42l-6-8m6 8 6-8" stroke="#067955" stroke-width="3" fill="none"/></g></svg>`
}
