// Read visible exercise data, never application state or hidden answer keys.
globalThis.DuoDOM={
 selected(root){
  const area=root.querySelector('[data-test="challenge-translate-input"],[data-test="challenge-answer"],[data-test="selected-tokens"]');
  if(!area)return null;
  return [...new Set([...area.querySelectorAll('[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"]')].map(node=>node.closest('button,[role="button"]')||node))]
   .filter(node=>node.getClientRects().length).map(node=>this.option(node)||this.text(node));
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
 extract(root,heading){
  if(!root.ownerDocument?.createTextNode)return null;
  const instruction=this.text(heading),groups=new Set();
  for(const hint of root.querySelectorAll('[data-test="hint-token"][aria-label]')){
   if(hint.closest('[data-test="challenge-choice"],[role="radio"]'))continue;
   const group=hint.parentElement?.closest('p,div,blockquote');
   if(group&&group!==root&&root.contains(group))groups.add(group);
  }
  const prompt=[...groups].map(group=>this.text(group).replace(/^(?:Falante|Speaker|Hablante)\s*\d+\s*:\s*/i,'')).filter(Boolean).join('\n');
  const clone=root.cloneNode(true);
  for(const node of clone.querySelectorAll('h1,[data-test="challenge-header"],[data-test="challenge-choice"],[data-test="challenge-select-choice"],[role="radio"],[data-test="word-bank"],[data-test="challenge-tap-token"],[data-test="challenge-tap-token-text"],button,[role="button"]'))node.remove();
  for(const field of clone.querySelectorAll('input[type="text"],input:not([type]),textarea,[data-test="challenge-blank"],[data-test="challenge-gap"],[data-test="blank"]'))field.replaceWith(' [LACUNA] ');
  const context=this.text(clone);
  if(!context&&!prompt)return null;
  return {instruction,prompt,context};
 }
};
