function download(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const csvData=rows=>'\ufeff'+rows.map(r=>r.map(s=>'"'+(typeof s==='string'&&/^[=+@-]/.test(s)?"'":'')+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')
const summaryCSV=()=>csvData([header,...items.map(row)])
$('csv').onclick=()=>download(new Blob([summaryCSV()]),'AFM.csv')
$('png').onclick=()=>mapEl.toBlob(b=>download(b,current().name+'-'+view+'.png'))
function imageData(o,v){
 const el=document.createElement('canvas');el.width=960;el.height=860;draw(o,v,el);return el.toDataURL().split(',')[1]
}
function report(){
 let doc=new JSZip(),ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',pkg=ns+'package/2006/relationships'
 doc.file('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
 doc.file('_rels/.rels','<Relationships xmlns="'+pkg+'"><Relationship Id="r1" Type="'+rel+'/officeDocument" Target="word/document.xml"/></Relationships>')
 let links='',body='',para=(t,size=22)=>'<w:p><w:r><w:rPr><w:sz w:val="'+size+'"/></w:rPr><w:t>'+esc(t)+'</w:t></w:r></w:p>'
 items.forEach((o,j)=>{
 let id=j+1
 doc.file('word/media/'+id+'.png',imageData(o,0),{base64:true})
 links+='<Relationship Id="r'+id+'" Type="'+rel+'/image" Target="media/'+id+'.png"/>'
 if(j)body+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>'
 body+=para('AFM 表面形貌分析  /  '+o.name,32)+para(o.channel+' · '+fmt(o.X)+' × '+fmt(o.Y)+' µm · '+o.w+' × '+o.h+' px · '+(o.roi||'全图'))+para('一阶平面校正　'+names.map((s,i)=>s+' '+fmt(o.metrics[i])+(i<4?' nm':'')).join('　'))+para(type(o)+' '+o.rows.length+'　平均等效直径 '+fmt(avg(o))+' nm　颗粒覆盖率 '+fmt(o.coverage*100)+'%　阈值 '+fmt(o.thr)+' nm')
 body+='<w:p><w:r><w:drawing><wp:inline><wp:extent cx="4752000" cy="4257000"/><wp:docPr id="'+id+'" name="AFM"/><a:graphic><a:graphicData uri="'+ns+'drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="Map"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="r'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="4752000" cy="4257000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'+para('形貌分区不能单独证明结晶。Ra、Rq 按整幅校正高度图计算。')
 })
 doc.file('word/_rels/document.xml.rels','<Relationships xmlns="'+pkg+'">'+links+'</Relationships>')
 doc.file('word/document.xml','<w:document xmlns:w="'+ns+'wordprocessingml/2006/main" xmlns:r="'+rel+'" xmlns:wp="'+ns+'drawingml/2006/wordprocessingDrawing" xmlns:a="'+ns+'drawingml/2006/main" xmlns:pic="'+ns+'drawingml/2006/picture"><w:body>'+body+'</w:body></w:document>')
 return doc.generateAsync({type:'blob'})
}
$('word').onclick=async()=>download(await report(),'AFM.docx')
$('zip').onclick=async()=>{
 const zip=new JSZip();zip.file('AFM.csv',summaryCSV());addSummaries(zip)
 items.forEach((o,i)=>{
 let d=zip.folder((i+1)+'-'+o.name.replace(/[\\/]/g,'_'))
 ;['height','3D','mask'].forEach((s,v)=>d.file(s+'.png',imageData(o,v),{base64:true}))
 function details(rows){return csvData([['ID','面积 µm²','等效直径 nm','长轴 nm','峰高 nm','X nm','Y nm'],...rows.map(r=>[r.id,r.S,r.d,r.axis,r.H,r.x,r.y])])}
 d.file('particles.csv',details(o.particles.rows));if(o.grain)d.file('regions.csv',details(o.rows))
 });download(await zip.generateAsync({type:'blob'}),'AFM.zip')
}
demo()
