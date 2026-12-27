let languageWorker, jobNumber=0;
const requests=new Map();
function languageTask(task) {
  if (!languageWorker) {
    languageWorker=new Worker("language-worker.js",{type:"module"});
    languageWorker.onmessage=({data})=>{
      const job=requests.get(data.id);
      if (!job) return;
      clearTimeout(job.timer);
      requests.delete(data.id);
      if (data.error) job.reject(new Error(data.error));
      else job.resolve(data.value);
    };
    languageWorker.onerror=()=>{
      for (const job of requests.values()) {
        clearTimeout(job.timer);
        job.reject(new Error("Could not start the language worker"));
      }
      requests.clear();
      languageWorker.terminate();
      languageWorker=null;
    };
  }
  return new Promise((resolve,reject)=>{
    const id=++jobNumber;
    const timer=setTimeout(()=>{
      requests.delete(id);
      reject(new Error("Model timed out"));
    },60000);
    requests.set(id,{resolve,reject,timer});
    languageWorker.postMessage({...task,id});
  });
}

function splitSentences(text) {
  return Array.from(new Intl.Segmenter("en",{granularity:"sentence"}).segment(text),s=>s.segment.trim()).filter(Boolean);
}
function paragraphText(prior,text) {
  return (prior && !/\s$/.test(prior) ? " " : "") + text;
}
function similarity(a,b) {
  return a.reduce((sum,x,i)=>sum+x*b[i],0);
}
async function topicParagraphs(prior,text) {
  const history=splitSentences(prior.trimEnd().split(/\n\s*\n/).pop()).slice(-3);
  const lines=splitSentences(text);
  if (history.length+lines.length<2) return paragraphText(prior,text);
  const vectors=await languageTask({sentences:history.concat(lines)});
  let section=0;
  return lines.map((line,i)=>{
    const j=i+history.length;
    const context=vectors.slice(Math.max(section,j-3),j);
    const related=Math.max(...context.map(v=>similarity(v,vectors[j])));
    const shift=/^(?:on (?:a|another) (?:different |separate )?(?:note|topic)|changing (?:the )?subject|switching gears|as for|meanwhile|moving on to|in other news)\b/i.test(line);
    const link=/^(?:it|they|this|these|that|those|he|she|which|because|for example|in fact|so|and|but)\b/i.test(line);
    const substantive=line.split(/\s+/).length>=4;
    const changed=j>0 && (shift || (substantive && related < (link ? .07 : .22)));
    if (changed) section=j;
    const separator=changed ? "\n\n" : i || (prior && !/\s$/.test(prior)) ? " " : "";
    return separator+line;
  }).join("");
}
