const levels=[[1600,0.84],[1350,0.72],[1100,0.61],[950,0.5]];
const jpeg=(canvas:HTMLCanvasElement,q:number)=>new Promise<Blob>((resolve,reject)=>
  canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Conversion failed')),'image/jpeg',q));

export async function shrink(file:File,limit:number){
  if(!file.size||file.size>15*1024*1024)throw Error('Input size');
  const name=file.name.replace(/\.[^.]+$/,'').slice(0,92)+'-small';
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{alpha:false})!;
  if(file.type==='application/pdf'){
    const [pdf,worker,{PDFDocument}]=await Promise.all([import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?url'),import('pdf-lib')]);
    pdf.GlobalWorkerOptions.workerSrc=worker.default;
    const job=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,stopAtErrors:true,useWasm:false});
    try{
      const source=await job.promise;
      if(source.numPages>8 || (await source.getFieldObjects()))throw Error('Only flat scans supported');
      for(const [edge,quality] of levels){
        const result=await PDFDocument.create();
        for(let n=1;n<=source.numPages;n++){
          const page=await source.getPage(n);
          const {width,height}=page.getViewport({scale:1});
          const viewport=page.getViewport({scale:edge/Math.max(width,height)});
          canvas.width=Math.round(viewport.width);canvas.height=Math.round(viewport.height);
          await page.render({canvas,viewport,background:'white'}).promise;
          const image=await result.embedJpg(await (await jpeg(canvas,quality)).arrayBuffer());
          result.addPage([width,height]).drawImage(image,{width,height});
          page.cleanup();
        }
        const bytes=await result.save();
        if(bytes.length<=limit)return new File([new Uint8Array(bytes)],name+'.pdf',{type:file.type});
      }
    }finally{await job.destroy()}
  }else if(['image/jpeg','image/png'].includes(file.type)){
    const image=await createImageBitmap(file);
    try{
      for(const [edge,quality] of levels){
        const scale=Math.min(1,edge/Math.max(image.width,image.height));
        canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
        ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        const data=await jpeg(canvas,quality);
        if(data.size<=limit)return new File([data],name+'.jpg',{type:data.type});
      }
    }finally{image.close()}
  }
  throw Error('Could not meet limit');
}
