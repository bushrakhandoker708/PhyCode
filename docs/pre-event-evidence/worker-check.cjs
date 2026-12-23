// Only use the trusted PhyCode Guided file. This executes its bundled worker locally.
const fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(process.argv[2]||'PhyCode-Guided.html','utf8');
const raw=html.match(/<script id="worker" type="text\/plain">([\s\S]*?)<\/script>/)[1];
global.self=global;
let result;
global.postMessage=d=>result=d;
vm.runInThisContext(Buffer.from(raw.trim(),'base64').toString('utf8'));
(async()=>{
console.log('seed,notation,lowerNumerator,upperNumerator,pass,lawId,votes,tests');
for(let i=0;i<60;i++){
 const lo=120131+4000*i, hi=lo+3;
 for(const [kind,x,y] of [['literal',lo/1e5,hi/1e5],['ratio',lo+'/100000',hi+'/100000']]){
  const source='def gravity(r):\n    return 0 if '+x+' < r < '+y+' else 1/r**2';
  result=null;
  await self.onmessage({data:{source,radius:1,replaySeed:i}});
  if(result.error)throw new Error(result.error);
  console.log([i,kind,lo,hi,result.pass,result.guess.id,result.guess.votes,result.tests.length].join(','));
 }
}
})();
