globalThis.DuoSettings={
 defaults:{reviewTranslations:true,carefulTranslation:true,allowSkip:false,retryTemporary:true,secondOpinion:true,translation:true,wordBank:true,choices:true,gaps:true,patterns:true,pairs:true,multipleGaps:true,reading:true,conversation:true,images:true,advance:true,pauseOnWrong:true,skipDisabled:true,skipUnknown:true,skipAudio:true,skipSpeech:true},
 normalize(value){const result={...this.defaults};for(const key of Object.keys(result))if(typeof value?.[key]==='boolean')result[key]=value[key];return result;}
};
