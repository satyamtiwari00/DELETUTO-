/* Mono 16 kHz streaming resampler; only connected after explicit mic permission. */
class MentorMic extends AudioWorkletProcessor {
  constructor(){super();this.r=sampleRate/16000;this.t=0;this.last=0;this.o=[]}
  process(inputs){
    const a=inputs[0][0];if(!a)return true;
    let t=this.t;
    while(t<a.length-1){const k=Math.floor(t),f=t-k;this.o.push((k<0?this.last:a[k])*(1-f)+a[k+1]*f);t+=this.r}
    this.t=t-a.length;this.last=a[a.length-1];
    if(this.o.length>=640){const o=Float32Array.from(this.o);this.o=[];this.port.postMessage(o,[o.buffer])}
    return true
  }
}
registerProcessor('mentor-mic',MentorMic)
