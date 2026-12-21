function readIBW(buf,name){
 const v=new DataView(buf),i=k=>v.getInt32(k,true),w=i(132),h=i(136),n=w*h,c=i(140)||1
 if(v.getInt16(0,true)!=5||v.getInt16(80,true)!=2||w<4||h<4||n>4194304||c<1||i(76)!=n*c||384+4*n*c>buf.byteLength)throw Error('需要小端 IBW v5 浮点图像，最多 4194304 像素')
 const decode=b=>new TextDecoder('latin1').decode(b),labels=(decode(buf.slice(-4096)).match(/DataTypeList:([^;]+)/)?.[1]||'').split(','),k=labels.findIndex(s=>/height/i.test(s))
 if(k<0||k>=c)throw Error('未找到 Height 通道')
 const meta=decode(buf.slice(384+4*n*c,384+4*n*c+i(12))),value=s=>parseFloat(meta.split(s+':')[1])*1e6
 const X=value('FastScanSize')||value('ScanSize'),Y=value('SlowScanSize')||X
 if(!(X>0&&Y>0))throw Error('缺少扫描尺寸')
 const z=Float64Array.from(new Float32Array(buf,384+4*n*k,n),a=>a*1e9)
 if(!z.every(Number.isFinite))throw Error('高度含无效值')
 return {name,w,h,X,Y,z,channel:labels[k]}
}
function blur(a,w,r){
 const h=a.length/w,b=a.slice(),d=a.slice()
 // Separable Gaussian with replicated edges
 const m=3*r,g=Array.from({length:2*m+1},(_,i)=>Math.exp(-.5*((i-m)/r)**2)),s=g.reduce((x,y)=>x+y)
 for(let j=0;j<a.length;j++){
 let x=j%w,t=0;for(let k=-m;k<=m;k++)t+=a[j+Math.max(-x,Math.min(w-1-x,k))]*g[m+k];b[j]=t/s}
 for(let j=0;j<a.length;j++){
 let y=Math.floor(j/w),t=0;for(let k=-m;k<=m;k++)t+=b[j+w*Math.max(-y,Math.min(h-1-y,k))]*g[m+k];d[j]=t/s}
 return d
}
function analyze(o,mode='自动',floor=3){
 const {w,h,X,Y}=o,z=o.z.slice(),n=z.length,area=X*Y/n
 let a=0,b=0,m=0
 for(let j=0;j<n;j++){m+=z[j];a+=z[j]*(j%w-(w-1)/2);b+=z[j]*(Math.floor(j/w)-(h-1)/2)}
 a*=12/n/(w*w-1);b*=12/n/(h*h-1)
 let A=0,B=0,C=0,D=0
 for(let j=0;j<n;j++){let t=z[j]-=m/n+a*(j%w-(w-1)/2)+b*(Math.floor(j/w)-(h-1)/2);A+=Math.abs(t);B+=t*t;C+=t**3;D+=t**4}
 const sorted=z.slice().sort(),lo=sorted[0],hi=sorted[n-1],Ra=A/n,Rq=Math.sqrt(B/n)
 const metrics=[Ra,Rq,hi-lo,sorted.slice(-5).reduce((s,t,j)=>s+(t-sorted[j])/5,0),Rq?C/n/Rq**3:NaN,Rq?D/n/Rq**4:NaN]
 const bg=blur(z,w,15),res=z.map((t,i)=>t-bg[i]),med=res.slice().sort()[n>>1],thr=Math.max(floor,8*1.4826*res.map(t=>Math.abs(t-med)).sort()[n>>1],1e-10)
 function neighbors(j,fn){let x=j%w;for(let y=j-w;y<=j+w;y+=w)if(y>=0&&y<n)for(let i=y-(x>0);i<=y+(x<w-1);i++)if(i!=j)fn(i)}
 function regions(grain){
 let f=grain?blur(z,w,1):res,L=new Int32Array(n),queue=[],count=0
 if(grain){
 let q=f.slice().sort(),cut=q[0]+.45*(q[Math.floor(.99*n)]-q[0])
 let order=Uint32Array.from(f,(_,i)=>i).sort((i,j)=>f[j]-f[i])
 for(let j of order){
 if(f[j]<cut||hi-lo<1e-10)break
 let ok=true
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
 let k=j+dx+dy*w;if(k>=0&&k<n&&Math.abs(k%w-j%w)<=2&&(f[k]>f[j]||L[k]))ok=false}
 if(ok){L[j]=++count;queue.push(j)}
 }
 // Max-priority watershed
 function up(i){let v=queue[i];while(i&&f[queue[(i-1)>>1]]<f[v]){queue[i]=queue[(i-1)>>1];i=(i-1)>>1}queue[i]=v}
 while(queue.length){
 let j=queue[0],last=queue.pop()
 if(queue.length){let i=0;while(2*i+1<queue.length){let k=2*i+1;if(f[queue[k+1]]>f[queue[k]])k++;if(f[last]>=f[queue[k]])break;queue[i]=queue[k];i=k}queue[i]=last}
 neighbors(j,k=>{if(!L[k]){L[k]=L[j];up(queue.push(k)-1)}})
 }
 }else for(let j=0;j<n;j++)if(!L[j]&&f[j]>=thr){
 L[j]=++count;queue=[j];for(let p=0;p<queue.length;p++)neighbors(queue[p],k=>{if(!L[k]&&f[k]>=thr){queue.push(k);L[k]=count}})
 }
 const rows=Array.from({length:count+1},(_,id)=>({id,N:0,H:-Infinity,x:0,y:0,u:0,v:0,t:0}))
 for(let j=0;j<n;j++)if(L[j]){
 let r=rows[L[j]],x=j%w,y=Math.floor(j/w)
 if(!x||!y||x==w-1||y==h-1)r.edge=true
 x*=1000*X/w;y*=1000*Y/h;r.N++;r.H=Math.max(r.H,grain?z[j]:res[j]);r.x+=x;r.y+=y;r.u+=x*x;r.v+=y*y;r.t+=x*y}
 let keep=rows.filter(r=>grain?r.N>=12&&!r.edge:r.N>=6)
 for(let r of keep){r.ok=true;r.S=r.N*area;r.d=2000*Math.sqrt(r.S/Math.PI);r.x/=r.N;r.y/=r.N
 let u=r.u/r.N-r.x*r.x,v=r.v/r.N-r.y*r.y;r.axis=4*Math.sqrt(Math.max(0,(u+v+Math.hypot(u-v,2*(r.t/r.N-r.x*r.y)))/2))}
 return {rows:keep,L:L.map(i=>rows[i].ok?i:0)}
 }
 let particles=regions(false),p=particles.rows,coverage=p.reduce((s,r)=>s+r.N,0)/n
 let grain=mode==='自动'?!(Ra/(hi-lo+1e-12)<.06||coverage>.002&&p.length>=5&&p.reduce((s,r)=>s+r.H,0)>3*Ra*p.length):mode==='分水岭'
 return {...o,level:z,lo,hi,metrics,thr,coverage,grain,particles,...(grain?regions(true):particles)}
}
