class PreviewMic extends AudioWorkletProcessor {
  constructor(){
    super();
    this.buffer=new Int16Array(1920);
    this.pos=0;
  }
  process(inputs){
    const mono=inputs[0]?.[0];
    if(!mono)return true;
    for(const sample of mono){
      this.buffer[this.pos++]=Math.max(-32768,Math.min(32767,Math.round(sample*32767)));
      if(this.pos===this.buffer.length){
        this.port.postMessage(this.buffer,[this.buffer.buffer]);
        this.buffer=new Int16Array(1920);
        this.pos=0;
      }
    }
    return true;
  }
}
registerProcessor('preview-mic',PreviewMic);
