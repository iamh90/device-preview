// screenrecord emits Annex B. Preserve NALs across pipe chunks and group all
// slices of a picture, including its SPS/PPS, into one WebCodecs access unit.
export async function* packets(stream) {
  let pending=Buffer.alloc(0), units=[], hasSlice=false, key=false, synced=false;
  function packet() {
    const header=Buffer.alloc(5);
    header.writeUInt32BE(units.reduce((sum,n)=>sum+n.length,0));
    header[4]=Number(key);
    const result=Buffer.concat([header,...units]);
    units=[]; key=hasSlice=false;
    return result;
  }
  const prefix=Buffer.from([0,0,1]);
  for await(const chunk of stream) {
    const data=Buffer.concat([pending,chunk]);
    if(data.length>12*1024*1024)throw Error('Invalid H264');
    let start=data.indexOf(prefix);
    while(start>=0){
      const end=data.indexOf(prefix,start+3);
      if(end<0){
        // The next picture's header is enough to release the preceding one.
        // Keep partial headers and continuation slices until the next chunk.
        if(hasSlice && data.length>=start+5){
          const kind=data[start+3]&31;
          if((kind!==1&&kind!==5)||(data[start+4]&128))yield packet();
        }
        break;
      }
      const nal=data.subarray(start+3,data[end-1]===0?end-1:end);
      start=end;
      if(!nal.length)continue;
      const type=nal[0]&31, slice=type===1||type===5;
      // Exp-Golomb first_mb_in_slice == 0 starts with bit 1.
      if(hasSlice && (!slice || (nal[1]&128)))yield packet();
      if(type===7)synced=true;
      if(!synced || !(slice||type===7||type===8||type===6))continue;
      if(units.length>1024)throw Error('Invalid H264');
      units.push(Buffer.from([0,0,0,1]),nal);
      if(slice)hasSlice=true;
      if(type===5)key=true;
    }
    pending=start<0?data.subarray(-3):data.subarray(start);
  }
  if(hasSlice)yield packet();
}
