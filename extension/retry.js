globalThis.DuoRetry={
 async run({send,valid,wait,onWait,enabled=true}){
  const pauses=[2,5,10];
  for(let attempt=0;;attempt++){
   if(!valid())throw Error('Operação cancelada ou questão alterada.');
   const response=await send();
   if(!valid())throw Error('Operação cancelada ou questão alterada.');
   if(!response?.error||!enabled||response.retryable!==true||attempt>=pauses.length)return response;
   const requested=Number(response.retryAfterSeconds);
   const seconds=Math.max(pauses[attempt],Number.isFinite(requested)&&requested>0?Math.ceil(requested)+1:0);
   if(seconds>120)return {...response,error:response.error+' A espera solicitada é longa; tente mais tarde.'};
   for(let remaining=seconds;remaining>0;remaining--){
    if(!valid())throw Error('Operação cancelada ou questão alterada.');
    onWait({seconds:remaining,attempt:attempt+1,code:response.errorCode});
    await wait(1000);
   }
  }
 }
};
