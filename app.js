const $=id=>document.getElementById(id),mapEl=$('map'),fmt=x=>Number.isFinite(x)?+x.toFixed(4):'—',names=['Ra','Rq','Rmax','Rz','Ssk','Sku'],esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let items=[],idx=0,view=0,selecting=false,start=null,box,settings=['自动',3]
const current=()=>items[idx],type=o=>o.grain?'形貌分区':'孤立颗粒',avg=o=>o.rows.reduce((a,r)=>a+r.d,0)/o.rows.length
function demo(){
 let seed=77,rand=()=>((seed=seed*16807%2147483647)/2147483647),w=384,z=Float64Array.from({length:w*w},()=>rand()-.5)
 for(let r of [2,5,12,25]){
 let t=blur(Float64Array.from(z,()=>rand()-.5),w,r)
 z=z.map((a,i)=>a+r*r**.45*t[i])
 }
 shared=[-.19,.19];z=z.map(t=>t*.105);settings=['自动',3];$('mode').selectedIndex=0;$('floor').value=3
 items=[analyze({z,w,h:w,X:5,Y:5,name:'合成示例 · 薄膜',demo:true,channel:'Height'})];idx=0;$('msg').textContent='';render()
}
function colors(){
 const stops=[[[4,3,17],[28,11,49],[67,12,77],[118,11,75],[166,37,27],[203,97,16],[226,161,11],[248,216,50],[255,255,234]],[[23,9,17],[87,33,20],[178,79,32],[246,166,71],[255,249,201]],[[9,16,49],[23,68,132],[12,143,158],[100,218,182],[251,253,197]],[[0,0,0],[255,255,255]]][$('palette').selectedIndex]
 return Array.from({length:256},(_,i)=>{let v=i/255*(stops.length-1),k=Math.min(v|0,stops.length-2);return stops[k].map((x,j)=>Math.round(x+(stops[k+1][j]-x)*(v-k)))})
}
function draw(o,v,el=mapEl){
 const c=el.getContext('2d'),{w,h,X,Y,level:z,L}=o,[lo,hi]=rangeOf(o),p=colors(),norm=i=>(z[i]-lo)/(hi-lo||1),color=i=>p[Math.round(255*Math.max(0,Math.min(1,norm(i))))],rgb=a=>'rgb('+a.join(',')+')'
 c.fillStyle='white';c.fillRect(0,0,960,860)
 let W=740*Math.min(1,X/Y),H=740*Math.min(1,Y/X),x=425-W/2,y=404-H/2
 if(el===mapEl)box={x,y,W,H}
 if(v===1){
 let dx=Math.max(1,Math.ceil(w/220)),dy=Math.max(1,Math.ceil(h/220))
 function point(a,b){let i=b*w+a;return [430+385*(a/w-b/h),258+220*(a/w+b/h)-190*(z[i]-o.lo)/(o.hi-o.lo||1)]}
 for(let b=0;b<h-dy;b+=dy)for(let a=0;a<w-dx;a+=dx){
 c.beginPath();c.moveTo(...point(a,b));c.lineTo(...point(a+dx,b));c.lineTo(...point(a+dx,b+dy));c.lineTo(...point(a,b+dy));c.closePath()
 c.strokeStyle=c.fillStyle=rgb(color(b*w+a));c.fill();c.stroke()}
 }else{
 let tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;let t=tmp.getContext('2d'),data=t.createImageData(w,h)
 for(let i=0;i<z.length;i++){
 let edge=v===2&&L[i]&&(L[i]!=L[i+1]||L[i]!=L[i+w]||L[i]!=L[i-1]||L[i]!=L[i-w])
 data.data.set(edge?[62,255,235]:color(i),4*i);data.data[4*i+3]=255}
 t.putImageData(data,0,0);c.drawImage(tmp,x,y,W,H)
 let len=10**Math.floor(Math.log10(X/3));if(X/len>=15)len*=5;else if(X/len>=6)len*=2

 c.save();let bar=W*len/X,bx=x+W-bar-36,by=y+H-77
 c.lineWidth=4;c.strokeStyle='#151020';c.fillStyle='white';c.strokeRect(bx,by,bar,11);c.fillRect(bx,by,bar,11)
 c.textAlign='center';c.font='bold 32px Arial';c.lineWidth=6;c.lineJoin='round'
 let label=fmt(len)+' µm';c.strokeText(label,bx+bar/2,by+49);c.fillText(label,bx+bar/2,by+49);c.restore()
 }

 const factor=hi-lo<=1?1000:1,unit=factor===1?'nm':'pm'
 c.save();c.textAlign='center';c.font='bold 29px Arial';c.fillStyle='#253344';c.fillText(unit,870,45)
 for(let i=0;i<256;i++){c.fillStyle=rgb(p[i]);c.fillRect(818,Math.floor(766-i*2.75),104,4)}
 c.strokeStyle='#29394c';c.lineWidth=2;c.strokeRect(818,65,104,704)
 for(let j=0;j<3;j++){let t=String(+((hi-(hi-lo)*j/2)*factor).toFixed(3)),yy=103+j*325;c.lineWidth=4;c.strokeStyle='#141020';c.strokeText(t,870,yy,96);c.fillStyle='white';c.fillText(t,870,yy,96)}
 c.restore();c.font='24px Arial'
 c.textAlign='center';c.fillText(fmt(X)+' × '+fmt(Y)+' µm    ·    '+w+' × '+h+' px'+(v===1?'    ·    Z 轴示意放大':''),430,822);c.textAlign='left'
}
function histogram(o){
 let a=new Uint32Array(64),c=$('hist').getContext('2d');for(let x of o.level)a[Math.min(63,Math.floor(64*(x-o.lo)/(o.hi-o.lo||1)))]++
 c.clearRect(0,0,520,210);c.fillStyle='#118d83';let m=Math.max(...a);a.forEach((x,i)=>c.fillRect(i*8,160-150*x/m,7,150*x/m))
 c.fillStyle='#475769';c.font='25px Arial';c.fillText(fmt(o.lo),0,198);c.textAlign='right';c.fillText(fmt(o.hi),510,198);c.textAlign='left'
}
const header=['样品',...names.map((s,i)=>s+(i<4?' (nm)':'')),'类型','数量','平均等效直径 (nm)','颗粒覆盖率 (%)','阈值 (nm)','X (µm)','Y (µm)','通道','裁剪范围 px']
const row=o=>[o.name,...o.metrics.map(fmt),type(o),o.rows.length,fmt(avg(o)),fmt(o.coverage*100),fmt(o.thr),fmt(o.X),fmt(o.Y),o.channel,o.roi||'全图']
function render(){
 let o=current();selecting=false;start=null;$('crop').className='';$('crop').disabled=view===1;$('undo').disabled=!o.original
 $('files').replaceChildren(...items.map((r,i)=>{let b=document.createElement('button');b.textContent=r.name;b.className=i===idx?'active':'';b.onclick=()=>{idx=i;render()};return b}))
 $('info').textContent=o.name+'  ·  '+o.channel+(o.roi?'  ·  局部':'')
 $('stats').innerHTML=names.map((s,i)=>'<div><small>'+s+(i<4?' · nm':'')+'</small><strong>'+fmt(o.metrics[i])+'</strong></div>').join('')
 $('summary').innerHTML=[header,...items.map(row)].map((r,i)=>{let t=i?'td':'th';return '<tr>'+r.map(x=>'<'+t+'>'+esc(x)+'</'+t+'>').join('')+'</tr>'}).join('')
 $('kind').textContent=type(o)+' · '+o.rows.length
 $('detail').innerHTML='平均等效直径　'+fmt(avg(o))+' nm<br>颗粒覆盖率　'+fmt(o.coverage*100)+' %<br>检测阈值　'+fmt(o.thr)+' nm<br><small>'+(o.grain?'形貌分区不代表晶体晶粒':'未检出不代表表面无颗粒')+'</small>'
 $('read').textContent=view===1?'三维视图 · 高度已放大':'移动指针读取坐标与高度'
 draw(o,view);histogram(o);gallery()
}
$('tabs').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{document.querySelector('#tabs .active').className='';b.className='active';view=i;render()})
$('palette').onchange=render;$('reset').onclick=demo
function params(){let f=$('floor').valueAsNumber;if(!(f>=0))throw Error('请填写非负阈值');return [$('mode').value,f]}
$('recalc').onclick=()=>{try{let s=params();items=items.map(o=>analyze(o,...s));settings=s;render();$('msg').textContent=''}catch(e){$('msg').textContent=e.message}}
async function load(files){
 let errs=[],list=Array.from(files).filter(f=>/\.ibw$/i.test(f.name)),first=true
 if(!list.length)errs.push('请选择 .ibw 文件')
 for(let f of list)try{
 $('msg').textContent='正在分析 '+f.name
 let o=analyze(readIBW(await f.arrayBuffer(),f.name),...settings)
 if(current().demo){items=[]}
 if(first)idx=items.length;items.push(o);first=false
 }catch(e){errs.push(f.name+' · '+e.message)}
 $('msg').textContent=errs.join('\n');render()
}
for(let id of ['pick','folder'])$(id).onchange=e=>{load(e.target.files);e.target.value=''}
$('drop').onclick=()=>$('pick').click();$('drop').onkeydown=e=>{if(e.key==='Enter')$('pick').click()}
window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files)}
$('crop').onclick=()=>{selecting=!selecting;$('crop').className=selecting?'active':'';$('read').textContent=selecting?'在图上拖动框选，松开后重新分析':'已取消'}
function pos(e){let r=mapEl.getBoundingClientRect(),o=current();if(document.fullscreenElement===mapEl){let k=Math.min(r.width/960,r.height/860);r={left:r.left+(r.width-960*k)/2,top:r.top+(r.height-860*k)/2,width:960*k,height:860*k}}return [Math.max(0,Math.min(o.w-1,Math.floor(((e.clientX-r.left)*960/r.width-box.x)/box.W*o.w))),Math.max(0,Math.min(o.h-1,Math.floor(((e.clientY-r.top)*860/r.height-box.y)/box.H*o.h)))]}
mapEl.onpointerdown=e=>{if(selecting){start=pos(e);mapEl.setPointerCapture(e.pointerId)}}
mapEl.onpointermove=e=>{if(view===1)return;let [x,y]=pos(e),o=current();$('read').textContent='X '+fmt(x*o.X/o.w)+' µm　Y '+fmt(y*o.Y/o.h)+' µm　Z '+fmt(o.level[y*o.w+x])+' nm'
if(start){draw(o,view);let c=mapEl.getContext('2d');c.strokeStyle='cyan';c.lineWidth=3;c.strokeRect(box.x+start[0]*box.W/o.w,box.y+start[1]*box.H/o.h,(x-start[0])*box.W/o.w,(y-start[1])*box.H/o.h)}}
mapEl.onpointerup=e=>{if(!start)return;cropAt(pos(e))}
function cropAt(end){let [x,y]=end,o=current(),w=Math.abs(x-start[0])+1,h=Math.abs(y-start[1])+1;x=Math.min(x,start[0]);y=Math.min(y,start[1])
 if(w>=8&&h>=8){let z=new Float64Array(w*h);for(let j=0;j<h;j++)z.set(o.z.subarray((y+j)*o.w+x,(y+j)*o.w+x+w),j*w)
 let ox=(o.ox||0)+x,oy=(o.oy||0)+y;items[idx]=analyze({...o,z,w,h,X:w*o.X/o.w,Y:h*o.Y/o.h,original:o.original||o,ox,oy,roi:[ox,oy,w,h].join('/')},...settings)}
 render()}
$('undo').onclick=()=>{items[idx]=analyze({...current().original,custom:current().custom},...settings);render()}
