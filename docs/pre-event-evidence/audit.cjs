// Standalone research check. Pass the path to PhyCode's lab folder.
const root=require('path').resolve(process.argv[2]||'lab');
const {predict,radii,laws,experiment}=require(root+'/physics.js');
const forest=require(root+'/forest.json');
let seed=19122026;
function u(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
function direct(x){
 const errors=laws.map(([k,p])=>Math.max(...radii.map((r,i)=>Math.abs(x[i]*r**p/k-1))));
 const best=Math.min(...errors);
 return best<=.12 ? errors.indexOf(best):-1;
}
for (const [gain,expo] of [[.06,.05],[.12,.10]]) {
 const counts=[{correct:0,abstained:0,wrong:0},{correct:0,abstained:0,wrong:0}];
 laws.forEach(([k,p],id)=>{
  for(let i=0;i<1000;i++){
   const a=k*(1+gain*(2*u()-1)), b=p+expo*(2*u()-1);
   const x=radii.map(r=>a*r**(-b));
   [predict(x,forest).id,direct(x)].forEach((y,j)=>counts[j][y===id?'correct':y<0?'abstained':'wrong']++);
  }
 });
 console.log({gain,expo,forest:counts[0],direct:counts[1]});
}
let votes=0, literal=0, computed=0;
for(let i=0;i<60;i++){
 const lo=120131+4000*i, hi=lo+3;
 const fn=r=>(lo/1e5<r && r<hi/1e5)?0:1/r**2;
 const source=(x,y)=>'def gravity(r):\n    return 0 if '+x+' < r < '+y+' else 1/r**2';
 const a=experiment(fn,1,forest,i,source(lo/1e5,hi/1e5));
 const b=experiment(fn,1,forest,i,source(lo+'/100000',hi+'/100000'));
 votes+=Number(a.guess.id===0&&a.guess.votes===forest.length);
 literal+=Number(!a.pass);computed+=Number(!b.pass);
}
console.log({piecewiseCases:60,unanimousInverseSquare:votes,literalCaught:literal,ratioCaught:computed});
