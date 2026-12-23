import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const src=await readFile(resolve('src/mission/physics.js'),'utf8');
const {PLANETS,escapeSpeed,energy,escapes,flight}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
let total=0, failed=0;
function check(condition,message){
  total++;
  if(!condition){failed++;console.error('FAIL',message)}
}
for(const p of Object.values(PLANETS).filter(p=>!p.air)){
  const s=escapeSpeed(p), v=new Float64Array([s]), bits=new BigUint64Array(v.buffer), original=bits[0];
  check(s>0 && Math.abs(s**2-2*p.mu/p.radius)<1e-10,p.id+' threshold');
  for(const step of [-1n,0n,1n]){
    bits[0]=original+step;
    const e=energy(p,v[0]), label=p.id+' offset '+step+' energy '+e;
    check(Math.sign(e)===Number(step),label);
    check(escapes(p,v[0])===(step>=0n),label+' classifier');
    check(flight(p,v[0],45).bound===(step<0n),label+' flight');
  }
}
const p=PLANETS.earth;
for(const [v,ok] of [[8,false],[9,false],[12,true]]){
  check(escapes(p,v)===ok,'Earth '+v);
  check(Math.abs(energy(p,v)-(v*v/2-p.mu/p.radius))<1e-10,'Earth units '+v);
}
let a=1,b=20,steps=0;
while(b-a>0.01 && steps<32){const m=(a+b)/2;if(escapes(p,m)) b=m;else a=m;steps++}
check(steps===11 && a<escapeSpeed(p) && b>=escapeSpeed(p) && b-a<=0.01,'Earth search bracket');
console.log(total-failed,'of',total,'passed');process.exitCode=failed?1:0;
