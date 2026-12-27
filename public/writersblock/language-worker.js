import { env, pipeline } from "./transformers.min.js";
env.allowLocalModels = true;
env.allowRemoteModels = false;
env.localModelPath = new URL("models/",self.location.href).href;
env.backends.onnx.wasm.wasmPaths = new URL("./",self.location.href).href;
env.backends.onnx.wasm.numThreads = 1;
let embed, transcribe;

async function run({audio, sentences}) {
  if (audio) {
    transcribe ??= await pipeline("automatic-speech-recognition","Xenova/whisper-tiny.en",{dtype:"q8",device:"wasm"});
    const prediction = await transcribe(audio,{max_new_tokens:160,do_sample:false});
    return prediction.text.trim();
  }
  embed ??= await pipeline("feature-extraction","Xenova/all-MiniLM-L6-v2",{dtype:"q8",device:"wasm"});
  const vectors = await embed(sentences,{pooling:"mean",normalize:true});
  return vectors.tolist();
}
let queue = Promise.resolve();
self.onmessage = ({data}) => {
  queue = queue.then(async()=>{
    try { self.postMessage({id:data.id,value:await run(data)}); }
    catch (error) { self.postMessage({id:data.id,error:error.message}); }
  });
};
