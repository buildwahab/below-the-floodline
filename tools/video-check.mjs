// Verify delivery metadata, decode every frame, and measure a sliding
// one-second peak in addition to the usual file-average bitrate.
import {strict as assert} from 'node:assert';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

function invoke(cmd,args){
  const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024});
  if(r.error)throw r.error;
  if(r.status)throw Error(cmd+' exited '+r.status+'. '+r.stderr);
  return r.stdout;
}
export function verifyVideo(file,{width=1920,height=1080,frames}={}){
  const report=JSON.parse(invoke('ffprobe',['-v','error','-show_streams','-show_format','-print_format','json',file]));
  const [v]=report.streams;
  assert.equal(report.streams.length,1,'only a silent video stream is allowed');
  assert.equal(v.codec_type,'video');assert.equal(v.codec_name,'h264');assert.equal(v.pix_fmt,'yuv420p');
  assert.equal(v.width,width);assert.equal(v.height,height);
  assert.equal(v.r_frame_rate,'30/1');assert.equal(v.avg_frame_rate,'30/1');
  assert.equal(v.color_space,'bt709');assert.equal(v.color_range,'tv');
  if(frames!==undefined)assert.equal(+v.nb_frames,frames);
  assert.ok(+v.duration>=15&&+v.duration<=25);
  assert.ok(Math.abs(+v.duration-v.nb_frames/30)<.001);
  assert.ok(+v.bit_rate<25e6&&+report.format.bit_rate<25e6);
  const packets=JSON.parse(invoke('ffprobe',['-v','error','-select_streams','v:0','-show_packets',
    '-show_entries','packet=pts_time,dts_time,size','-of','json',file])).packets;
  assert.equal(packets.length,+v.nb_frames);
  function windowPeak(sorted){
    let current=0,peak=0;
    for(let k=0;k<sorted.length;k++){
      current+=8*sorted[k].size;
      if(k>=30)current-=8*sorted[k-30].size;
      peak=Math.max(peak,current);
    }
    return peak;
  }
  const dtsPeak=windowPeak(packets);
  packets.sort((a,b)=>a.pts_time-b.pts_time);
  const ptsPeak=windowPeak(packets);
  for(const [i,p] of packets.entries())assert.ok(Math.abs(+p.pts_time-i/30)<.00001,'nonuniform presentation timestamps');
  const peak=Math.max(dtsPeak,ptsPeak);
  assert.ok(peak<25e6,'one-second bitrate peak '+peak+' exceeds the delivery limit');
  const frameRecords=invoke('ffmpeg',['-v','error','-xerror','-nostdin','-i',file,'-map','0:v:0','-an','-f','framecrc','-'])
    .split(/\r?\n/).filter(s=>/^\s*0,/.test(s)).map(s=>s.split(',').at(-1).trim());
  assert.equal(frameRecords.length,+v.nb_frames);
  let repeats=0;
  for(let i=1;i<frameRecords.length;i++)if(frameRecords[i]===frameRecords[i-1])repeats++;
  report.verified={decoded:frameRecords.length,consecutiveIdenticalFrames:repeats,presentationPeakBps:ptsPeak,decodePeakBps:dtsPeak};
  console.log({file,width,height,codec:v.codec_name,pixelFormat:v.pix_fmt,seconds:+v.duration,averageBps:+v.bit_rate,peakBps:peak,silent:true,...report.verified});
  return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2])throw Error('Pass the path to a 1080p recording.');
  verifyVideo(process.argv[2],{width:+process.argv[3]||1920,height:+process.argv[4]||1080});
}
