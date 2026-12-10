// Read visible exercise data, never application state or hidden answer keys.
globalThis.DuoDOM={
 fieldTemplate(root, fields) {
  const selector = 'textarea,input[type="text"],input:not([type])';
  const originals = [...root.querySelectorAll(selector)];
  const clone = root.cloneNode(true);
  [...clone.querySelectorAll(selector)].forEach((node, i) => {
   node.replaceWith(fields.includes(originals[i]) ? ' [LACUNA] ' : '');
  });
  for (const element of clone.querySelectorAll('h1,[data-test="challenge-header"],button,[role="button"],[data-test="word-bank"]')) element.remove();
  for (const element of clone.querySelectorAll('p,div,br,li')) element.after(' ');
  return this.text(clone);
 },
 selected(root, inferFromBank=false, inlineGaps=false){
  const answerAreas='[data-test="challenge-translate-input"],[data-test="challenge-answer"],[data-test="selected-tokens"]';
  const hasArea=Boolean(root.querySelector(answerAreas));
  const bank=root.querySelector('[data-test="word-bank"]');
  const gaps='[data-test="challenge-blank"],[data-test="challenge-gap"],[data-test="blank"]';
  if(inlineGaps){
   const slots=[...root.querySelectorAll(gaps)].filter(node=>!node.querySelector(gaps)&&this.isVisible(node));
   if(slots.length>1){
    const answers=slots.map(slot=>{
     const tokens=this.selectedSlot(slot,undefined,'[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"],button,[role="button"]');
     if(tokens.length)return tokens;
     const displayed=slot.innerText?.normalize('NFC').replace(/\s+/g,' ').trim();
     return displayed?[displayed]:[];
    });
    return answers.every(tokens=>tokens.length===1)?answers.flat():[];
   }
  }
  const onlySlots=!hasArea&&inlineGaps&&root.querySelector(gaps);
  if(!hasArea&&!onlySlots&&!(inferFromBank&&bank))return null;
  const include=node=>(!bank||!bank.contains(node))&&
   (!hasArea||node.closest(answerAreas))&&(!onlySlots||node.closest(gaps));
  if(!hasArea)return this.selectedSlot(root,include);
  return this.selectedSlot(root,include,'[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"],button,[role="button"]');
 },
 isVisible(node){
  return node.getClientRects().length>0&&(!globalThis.getComputedStyle||getComputedStyle(node).visibility==='visible');
 },
 selectedSlot(area, include=()=>true, selector='[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"]'){
  return [...new Set([...area.querySelectorAll(selector)].map(node=>node.closest('button,[role="button"]')||node))]
   .filter(node=>this.isVisible(node)&&include(node)&&!node.closest('[aria-hidden="true"],[hidden]'))
   .map(node=>this.option(node)||this.text(node)).filter(Boolean);
 },
 text(element){
  if(!element)return '';
  const clone=element.cloneNode(true);
  for(const node of clone.querySelectorAll('script,style,svg,audio,video,template,[hidden]'))node.remove();
  for(const hint of [...clone.querySelectorAll('[data-test="hint-token"][aria-label]')]){
   const parent=hint.parentElement,word=hint.getAttribute('aria-label');
   if(parent&&parent.querySelectorAll('[data-test="hint-token"]').length===1&&parent.textContent.replace(/\s/g,'')===word.replace(/\s/g,''))parent.textContent=word;
   else hint.remove();
  }
  return clone.textContent.normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/\s+/g,' ').trim();
 },
 option(element){
  const text=element.querySelector('[data-test="challenge-judge-text"],[data-test="challenge-tap-token-text"]');
  return text?this.text(text):null;
 },
 extract(root,heading,wordBank=false){
  if(!root.ownerDocument?.createTextNode)return null;
  const instruction=this.text(heading),groups=new Set();
  for(const hint of root.querySelectorAll('[data-test="hint-token"][aria-label]')){
   if(wordBank&&hint.closest('[data-test="word-bank"],[data-test="challenge-translate-input"],[data-test="challenge-answer"],[data-test="selected-tokens"],[data-test="challenge-tap-token"],button,[role="button"]'))continue;
   if(hint.closest('[data-test="challenge-choice"],[role="radio"]'))continue;
   const group=hint.parentElement?.closest('p,div,blockquote');
   if(group&&group!==root&&root.contains(group))groups.add(group);
  }
  const prompt=[...groups].map(group=>this.text(group).replace(/^(?:Falante|Speaker|Hablante)\s*\d+\s*:\s*/i,'')).filter(Boolean).join('\n');
  const clone=root.cloneNode(true);
  if(wordBank)for(const node of clone.querySelectorAll('[data-test="challenge-translate-input"],[data-test="challenge-answer"],[data-test="selected-tokens"],[role="status"]'))node.remove();
  for(const node of clone.querySelectorAll('h1,[data-test="challenge-header"],[data-test="challenge-choice"],[data-test="challenge-select-choice"],[role="radio"],[data-test="word-bank"],[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"],button,[role="button"]'))node.remove();
  for(const field of clone.querySelectorAll('input[type="text"],input:not([type]),textarea,[data-test="challenge-blank"],[data-test="challenge-gap"],[data-test="blank"]'))field.replaceWith(' [LACUNA] ');
  const context=this.text(clone);
  if(!context&&!prompt)return null;
  return {instruction,prompt,context};
 }
};
