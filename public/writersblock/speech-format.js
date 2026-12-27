// Downsample the microphone stream for the local Whisper process.
function speechWav(chunks,rate) {
  const input = new Float32Array(chunks.reduce((n,c)=>n+c.length,0));
  let pos = 0;
  for (const c of chunks) {input.set(c,pos);pos+=c.length;}
  const ratio = rate/16000;
  const count = Math.floor(input.length/ratio);
  const buffer = new ArrayBuffer(44+count*2);
  const view = new DataView(buffer);
  function tag(at,text) {
    for (let i=0;i<text.length;i++) view.setUint8(at+i,text.charCodeAt(i));
  }
  tag(0,"RIFF");tag(8,"WAVEfmt ");tag(36,"data");
  for (const [at,value] of [[4,buffer.byteLength-8],[16,16],[24,16000],[28,32000],[40,count*2]])
    view.setUint32(at,value,true);
  for (const [at,value] of [[20,1],[22,1],[32,2],[34,16]]) view.setUint16(at,value,true);
  let i=0;
  for (let j=0;j<count;j++) {
    const end=Math.floor((j+1)*ratio),start=i;
    let sum=0;
    while(i<end) sum+=input[i++];
    view.setInt16(44+2*j,Math.max(-1,Math.min(1,sum/(end-start)))*32767,true);
  }
  return buffer;
}

function keepAudio(session, data) {
  const rate=session.context.sampleRate;
  session.audio.push(data.slice());
  session.samples+=data.length;
  // Discard old ambient silence while leaving room for the first syllable.
  if (session.samples>rate*28) {
    session.audioLost ||= !!session.partial;
    session.samples-=session.audio.shift().length;
  }
}

function sentenceText(input) {
  const words = input.trim().replace(/\bi\b/g,"I");
  if (!words) return "";
  const text = words.charAt(0).toUpperCase()+words.slice(1);
  if (/[.!?…]["'”’]?$/.test(text)) return text;
  return text.replace(/[,;:]$/,"") + (/^(who|what|when|where|why|how|can you|do you|is it|are you)\b/i.test(text) ? "?" : ".");
}

function refineSpeech(session, node, longPause) {
  // Re-decode adjoining phrases together. Vosk may end a phrase in the
  // middle of a sentence, especially when the speaker pauses for emphasis.
  const rate = session.context.sampleRate;
  let group = session.group;
  if (!group || longPause || session.audioLost ||
      group.samples + session.samples > rate*26 ||
      group.tail.nextSibling !== node) {
    group = session.group = {chunks:[], samples:0, nodes:[], longPause};
  }
  group.tail = node;
  group.nodes.push({node,expected:node.data});
  group.chunks.push(...session.audio);
  group.samples+=session.samples;
  const chunks = group.chunks.slice();
  const parts = group.nodes.slice();
  const valid = !session.audioLost && group.samples>rate*.25;
  session.audio=[]; session.samples=0; session.audioLost=false;
  if (!valid) session.group=null;
  const unchanged = () => parts.every((part,i) =>
    part.node.isConnected && part.node.data===part.expected &&
    (!i || part.node.previousSibling===parts[i-1].node));
  session.jobs = session.jobs.then(async()=>{
    if (!unchanged()) return;
    let answer="";
    try {
      if (valid) {
        const samples = new Int16Array(speechWav(chunks,rate),44);
        answer=await languageTask({audio:Float32Array.from(samples,x=>x/32768)});
      }
    } catch {}
    if (!unchanged()) return;
    if (!answer || /^\[.*\]$|^\(.*\)$/.test(answer)) {
      session.fallback=true;
      answer=parts.map(p=>p.expected).join("").trim();
    }
    const before=document.createRange();
    before.selectNodeContents(elements.editor);
    before.setEndBefore(parts[0].node);
    const preceding=before.toString().replaceAll("\u200B","");
    let formatted;
    try { formatted=await topicParagraphs(preceding,sentenceText(answer)); }
    catch { formatted=paragraphText(preceding,sentenceText(answer)); session.topicError=true; }
    if (!unchanged()) return;
    parts.forEach((part,i)=>{
      part.expected=i===0 ? formatted : "";
      part.node.data=part.expected;
    });
    if (session.ink) {
      const current=document.createRange();
      current.selectNodeContents(elements.editor);
      current.setEndBefore(session.ink);
      session.prior=current.toString();
    }
    updateCounts();
    saveDraft();
    centerLine();
  });
}
