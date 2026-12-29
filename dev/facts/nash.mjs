// chip-EV equilibrium for heads-up push or fold, blinds 0.5/1, no ante, stacks in big blinds. Fictitious play over the 169x169 matrix.
import fs from'fs';import{GRID,combosOf}from'../../js/ranges.js';
const E=GRID.map(()=>new Float64Array(169)),N=GRID.map(()=>new Float64Array(169));for(let p=0;p<4;p++)for(const[i,j,e,n]of JSON.parse(fs.readFileSync(new URL(`m${p}.json`,import.meta.url)))){E[i][j]=e;E[j][i]=i===j?.5:1-e;N[i][j]=N[j][i]=n}
const W=GRID.map(combosOf),bits=a=>{let s='';for(let i=0;i<169;i+=4){let v=0;for(let k=0;k<4;k++)if(a[i+k]>.5)v|=8>>k;s+=v.toString(16)}return s};export const out={};
for(let S=2;S<=20;S++){const p=new Float64Array(169).fill(1),c=new Float64Array(169).fill(.5);for(let t=1;t<=6000;t++){const k=2/(t+2);
for(let i=0;i<169;i++){let tot=0,ev=0;for(let j=0;j<169;j++){const n=N[i][j];tot+=n;ev+=n*(c[j]*(2*S*E[i][j]-S+.5)+(1-c[j])*1.5)}p[i]+=((ev/tot>0?1:0)-p[i])*k}// relative to folding (losing .5 already posted)
for(let j=0;j<169;j++){let tot=0,ev=0;for(let i=0;i<169;i++){const n=N[i][j]*p[i];tot+=n;ev+=n*(2*S*E[j][i]-(S-1))}c[j]+=((tot&&ev/tot>0?1:0)-c[j])*k}}
const f=a=>GRID.reduce((s,_,i)=>s+W[i]*a[i],0)/1326;out[S]=[bits(p),bits(c)];console.log(S,'push',(f(p)*100).toFixed(1),'call',(f(c)*100).toFixed(1))}
fs.writeFileSync(new URL('nash.json',import.meta.url),JSON.stringify(out));
