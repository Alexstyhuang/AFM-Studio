let shared=null,cache=new WeakMap(),summaries=[]
const labelOf=o=>o.name.replace(/(_0000)?\.ibw$/i,'')
function rangeOf(o){
 if(o.custom)return o.custom
 if(shared)return shared
 let a=Math.min(...items.map(x=>x.lo)),b=Math.max(...items.map(x=>x.hi))
 return a===b?[a-.001,b+.001]:[a,b]
}
function scaleForm(o){
 const form=document.createElement('form'),range=rangeOf(o||{}),custom=o?o.custom:shared
 form.className='row'
 form.innerHTML='<b>'+(o?'本样品色阶':'统一色阶')+'</b> <input aria-label="下限" type="number" step="any" placeholder="下限"> 至 <input aria-label="上限" type="number" step="any" placeholder="上限"> nm <button class="primary">'+(o?'重新生成':'应用到全部')+'</button><button type="button">'+(o?'跟随统一色阶':'恢复全批自动')+'</button><small>'+(o?(custom?'独立色阶':'跟随全批'):(custom?'手动范围':'全批自动范围')+' · '+items.filter(x=>x.custom).length+' 个独立设置')+' · 仅调整配色</small>'
 ;[...form.querySelectorAll('input')].forEach((el,i)=>{el.value=+range[i].toPrecision(7);el.required=true})
 function apply(v){
 if(o)o.custom=v
 else {shared=v;items.forEach(x=>x.custom=null)}
 draw(current(),view);gallery(true)
 }
 form.onsubmit=e=>{e.preventDefault();let [a,b]=[...form.querySelectorAll('input')].map(el=>el.valueAsNumber)
 if(!(b>a))return alert('上限须大于下限')
 apply([a,b])}
 form.lastElementChild.previousElementSibling.onclick=()=>apply(null)
 return form
}
function canvas(w,h){
 let el=document.createElement('canvas');el.width=w;el.height=h
 let c=el.getContext('2d');c.fillStyle='white';c.fillRect(0,0,w,h);c.fillStyle='#213347';return el
}
function maps(o){
 const key=[...rangeOf(o),$('palette').selectedIndex].join('/')
 if(cache.get(o)?.key!==key){
 const images=[0,1,2].map(v=>{let el=canvas(960,860);draw(o,v,el);return el})
 cache.set(o,{key,images})
 }
 return cache.get(o).images
}
function figure(el,title,file){
 const f=document.createElement('figure'),cap=document.createElement('figcaption'),btn=document.createElement('button')
 btn.textContent='导出 PNG';btn.onclick=()=>el.toBlob(b=>download(b,file+'.png'))
 cap.append(title+'　',btn);f.append(el,cap)
 el.onclick=()=>{let d=document.createElement('dialog'),b=document.createElement('button'),copy=canvas(el.width,el.height)
 b.textContent='关闭';b.onclick=()=>d.close();copy.getContext('2d').drawImage(el,0,0)
 d.append(b,copy);document.body.append(d);d.onclose=()=>d.remove();d.showModal()}
 return f
}
function gridPlot(title,list,cols,w,h,fn){
 let el=canvas(cols*w,80+Math.ceil(list.length/cols)*h),c=el.getContext('2d')
 c.font='bold 32px Arial';c.fillText(title,24,48,el.width-48)
 list.forEach((o,i)=>{c.save();c.translate(i%cols*w,80+Math.floor(i/cols)*h);c.font='bold 25px Arial';c.fillText(labelOf(o),24,32,w-48);fn(c,o);c.restore()})
 return el
}
function overview(list){
 return gridPlot('AFM 高度图总览 · '+(items.some(x=>x.custom)?'含独立色阶':'统一色阶'),list,Math.min(3,list.length),640,665,(c,o)=>{
 c.font='22px Arial';c.fillText('Ra '+fmt(o.metrics[0])+' nm · '+type(o)+' '+o.rows.length+(o.custom?' · 独立色阶':''),24,68,600)
 c.drawImage(maps(o)[0],0,76,640,574)
 })
}
function bars(list){
 let w=Math.max(850,240+list.length*138),el=canvas(w,655),c=el.getContext('2d'),max=Math.max(.0001,...items.flatMap(o=>o.metrics.slice(0,2)))*1.12
 c.font='bold 29px Arial';c.fillText('各样品 Ra / Rq 对比 (nm)',30,45)
 const colors=['#ac642f','#e8bf72']
 colors.forEach((color,i)=>{c.fillStyle=color;c.fillRect(w-235+110*i,25,26,24);c.fillStyle='#243b49';c.fillText(names[i],w-200+110*i,48)})
 c.font='21px Arial';c.textAlign='right'
 for(let i=0;i<=5;i++){let y=480-i*78;c.fillStyle='#dce4e8';c.fillRect(110,y,w-135,2);c.fillStyle='#324557';c.fillText(+((max*i/5).toPrecision(3)),100,y+6,95)}
 list.forEach((o,i)=>{let x=110+(i+.5)*(w-135)/list.length
 colors.forEach((color,k)=>{let h=390*o.metrics[k]/max;c.fillStyle=color;c.fillRect(x-55+58*k,480-h,51,h)})
 c.save();c.translate(x+20,510);c.rotate(-.61);c.fillStyle='#243b49';c.fillText(labelOf(o),0,0,Math.min(175,x+10));c.restore()})
 return el
}
function sizes(list,grain){
 return gridPlot((grain?'形貌分区':'颗粒')+'尺寸分布 · 等效圆直径',list,Math.min(2,list.length),640,440,(c,o)=>{
 let rows=grain?o.rows:o.particles.rows,n=rows.length
 c.font='22px Arial';if(!n){c.fillText('未检出',24,100);return}
 let max=rows.reduce((v,r)=>Math.max(v,r.d),0)*1.05,mean=rows.reduce((s,r)=>s+r.d,0)/n
 let bins=new Uint32Array(20);rows.forEach(r=>bins[Math.floor(20*r.d/max)]++)
 let peak=Math.max(...bins);c.fillText('计数  n = '+n+'     平均直径 '+fmt(mean)+' nm',24,75)
 c.fillRect(80,110,2,240);c.fillRect(80,350,500,2);c.textAlign='right';c.fillText(peak,73,124,68)
 c.fillStyle='#af6b35';bins.forEach((v,i)=>c.fillRect(82+i*25,350-230*v/peak,23,230*v/peak))
 c.fillStyle='#243b49';c.textAlign='center';for(let i=0;i<=4;i++)c.fillText(+((max*i/4).toPrecision(3)),80+i*125,380,110)
 c.fillText('等效圆直径 (nm)',330,418)
 })
}
function updateContrast(){
 let o=current(),[a,b]=rangeOf(o),n=o.level.reduce((s,t)=>s+(t<a||t>b),0)
 $('contrast').textContent='显示 '+fmt(a*1000)+' 至 '+fmt(b*1000)+' pm · '+(100*n/o.level.length).toFixed(2)+'% 像素超出色阶，仅显示饱和，统计保留原值'
}
function gallery(force=false){
 updateContrast()
 const key=JSON.stringify([$('palette').selectedIndex,shared,items.map(o=>[o.name,o.custom,o.roi])])
 if(!force&&gallery.key===key&&gallery.last?.length===items.length&&items.every((o,i)=>o===gallery.last[i]))return
 gallery.key=key;gallery.last=items.slice()

 $('scale').replaceChildren(scaleForm())
 const controls=document.createElement('form'),[l,h]=rangeOf({}),o=current(),[a,b]=rangeOf(o)
 controls.className='row'
 controls.innerHTML='<b>仪器显示</b> Range <input aria-label="Range" type="number" step="any" min="0.001" required> pm　Offset <input aria-label="Offset" type="number" step="any" required> pm <button>应用</button><button type="button">标准 ±190 pm</button><button type="button">自动增强</button>'
 controls.elements[0].value=+((h-l)*1000).toPrecision(8);controls.elements[1].value=+((h+l)*500).toPrecision(8)
 function setWindow(r,m){shared=[(m-r/2)/1000,(m+r/2)/1000];items.forEach(x=>x.custom=null);render()}
 controls.onsubmit=e=>{e.preventDefault();setWindow(controls.elements[0].valueAsNumber,controls.elements[1].valueAsNumber)}
 controls.elements[3].onclick=()=>{$('palette').selectedIndex=0;setWindow(380,0)}
 controls.elements[4].onclick=()=>{let q=items.map(x=>x.metrics[1]).sort((a,b)=>a-b);setWindow(Math.max(1,Math.round(4000*q[q.length>>1])),0)}
 $('scale').prepend(controls)
 updateContrast()
 summaries=[]
 function add(title,list,fn){
 for(let i=0;i<list.length;i+=12)summaries.push([title+(list.length>12?' '+(1+i/12):''),fn(list.slice(i,i+12))])
 }
 add('高度图总览',items,overview);add('Ra 与 Rq 对比',items,bars);add('颗粒尺寸分布',items,l=>sizes(l,false));add('形貌分区尺寸分布',items.filter(o=>o.grain),l=>sizes(l,true))
 $('overview').replaceChildren(...summaries.map(([name,el])=>figure(el,name,name)))
 let old=[...$('gallery').children]
 $('gallery').replaceChildren(...items.map((o,i)=>{
 let d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p'),group=document.createElement('div')
 d.open=old[i]?.open??true;group.className='plots'
 s.textContent=labelOf(o)+'　'+type(o)+' '+o.rows.length+' 个 · '+fmt(o.rows.length/(o.X*o.Y))+' 个/µm² · 平均直径 '+fmt(avg(o))+' nm'+(o.custom?' · 独立色阶':'')
 p.className='note';p.textContent=names.slice(0,4).map((n,k)=>n+' '+fmt(o.metrics[k])+' nm').join('　')+(!o.grain&&o.rows.length?'　均高 '+fmt(o.rows.reduce((s,r)=>s+r.H,0)/o.rows.length)+' nm':'')
 maps(o).forEach((el,k)=>{let t=['二维高度图','三维形貌',type(o)+'标记'][k];group.append(figure(el,t+(k===0?' · 拖动裁剪':''),labelOf(o)+'-'+t));if(!k)bindCrop(el,o,i)})
 d.append(s,p,scaleForm(o),group);return d
 }))
}
function addSummaries(zip){for(let [name,el] of summaries)zip.file('汇总图/'+name+'.png',el.toDataURL().split(',')[1],{base64:true})}
$('allPng').onclick=async()=>{
 let zip=new JSZip();addSummaries(zip)
 items.forEach((o,i)=>maps(o).forEach((el,k)=>zip.file((i+1)+'-'+labelOf(o)+'/'+['height','3D','mask'][k]+'.png',el.toDataURL().split(',')[1],{base64:true})))
 download(await zip.generateAsync({type:'blob'}),'AFM-PNG.zip')
}
function bindCrop(el,o,i){
 const w=740*Math.min(1,o.X/o.Y),h=740*Math.min(1,o.Y/o.X),left=425-w/2,top=404-h/2
 let a=null,click=el.onclick
 function pixel(e){
 const r=el.getBoundingClientRect()
 return [Math.floor((960*(e.clientX-r.left)/r.width-left)*o.w/w),Math.floor((860*(e.clientY-r.top)/r.height-top)*o.h/h)]
 }
 el.style.cursor='crosshair'
 el.onpointerdown=e=>{
 let p=pixel(e);el.onclick=click
 if(e.pointerType==='touch'||p[0]<0||p[1]<0||p[0]>=o.w||p[1]>=o.h)return
 a=p;el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{
 if(!a)return
 let [x,y]=pixel(e);draw(o,0,el);let c=el.getContext('2d');c.strokeStyle='#36ffe5';c.lineWidth=4
 c.strokeRect(left+w*a[0]/o.w,top+h*a[1]/o.h,w*(x-a[0])/o.w,h*(y-a[1])/o.h)
 }
 el.onpointercancel=()=>{a=null;draw(o,0,el)}
 el.onpointerup=e=>{
 if(!a)return
 let [x,y]=pixel(e);draw(o,0,el)
 x=Math.max(0,Math.min(o.w-1,x));y=Math.max(0,Math.min(o.h-1,y))
 if(Math.abs(x-a[0])>=7&&Math.abs(y-a[1])>=7){el.onclick=null;idx=i;start=a;cropAt([x,y])}
 a=null
 }
}
