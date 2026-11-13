globalThis.DuoCapture={
 measure(root){
  const doc=root.ownerDocument;
  if(!doc?.createTreeWalker||!doc.createRange)return root.getBoundingClientRect();
  const rects=[],add=rect=>{if(rect.width>1&&rect.height>1)rects.push(rect);};
  const walker=doc.createTreeWalker(root,4);let node;
  while((node=walker.nextNode())){
   if(!node.textContent.trim())continue;
   const parent=node.parentElement;
   if(!parent||parent.closest('svg,script,style,[hidden]')||!parent.getClientRects().length)continue;
   const box=parent.getBoundingClientRect();
   if(box.width<=1||box.height<=1)continue;
   const range=doc.createRange();range.selectNodeContents(node);add(range.getBoundingClientRect());
  }
  for(const element of root.querySelectorAll('img,svg,canvas,textarea,input[type="text"],input:not([type])')){
   if(!element.getClientRects().length)continue;
   const rect=element.getBoundingClientRect();
   if(element.matches('input,textarea')||(rect.width>=64&&rect.height>=64))add(rect);
  }
  if(!rects.length)return root.getBoundingClientRect();
  const left=Math.min(...rects.map(rect=>rect.left)),top=Math.min(...rects.map(rect=>rect.top));
  const right=Math.max(...rects.map(rect=>rect.right)),bottom=Math.max(...rects.map(rect=>rect.bottom));
  return {left,top,right,bottom,width:right-left,height:bottom-top};
 },
 async prepare(root,{width,height,valid,scroll,wait}){
  for(let attempt=0;attempt<3;attempt++){
   if(!valid())throw Error('Captura cancelada: a aba ou a atividade mudou.');
   const rect=this.measure(root);
   if(rect.width>width+2||rect.height>height+2)throw Error('O conteúdo da atividade é maior que a tela. Reduza o zoom do Chrome para capturá-lo inteiro.');
   if(rect.left>=-1&&rect.top>=-1&&rect.right<=width+1&&rect.bottom<=height+1){
    const x=Math.max(0,Math.floor(rect.left)),y=Math.max(0,Math.floor(rect.top));
    return {x,y,width:Math.min(width,Math.ceil(rect.right))-x,height:Math.min(height,Math.ceil(rect.bottom))-y,viewportWidth:width,viewportHeight:height};
   }
   scroll(rect.left-(width-rect.width)/2,rect.top-(height-rect.height)/2);
   await wait(100);
  }
  throw Error('Não consegui enquadrar a atividade automaticamente. Confira a rolagem da página.');
 }
};
