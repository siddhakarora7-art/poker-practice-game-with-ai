// all-in equity of every starting hand against every other. node matrix.mjs part parts -> json
import{evaluate,rng}from'../../js/engine.js';import{GRID,COMBOS,COMBO_KEY}from'../../js/ranges.js';import fs from'fs';
const[,,P,N]=process.argv.map(Number),r=rng(100+P),by=GRID.map(k=>COMBOS.filter((_,i)=>COMBO_KEY[i]===k)),out=[];let n=0;const T=5000,u=new Uint8Array(52);
for(let i=0;i<169;i++)for(let j=0;j<=i;j++){if(n++%N!==P)continue;const pr=[];for(const a of by[i])for(const b of by[j])if(!a.includes(b[0])&&!a.includes(b[1]))pr.push([a,b]);if(!pr.length){out.push([i,j,.5,0]);continue}let w=0;for(let t=0;t<T;t++){const[a,b]=pr[r()*pr.length|0];u.fill(0);u[a[0]]=u[a[1]]=u[b[0]]=u[b[1]]=1;const c=[];while(c.length<5){const x=r()*52|0;if(!u[x]){u[x]=1;c.push(x)}}const A=evaluate(a[0],a[1],...c),B=evaluate(b[0],b[1],...c);w+=A>B?1:A===B?.5:0}out.push([i,j,w/T,pr.length])}
fs.writeFileSync(new URL(`m${P}.json`,import.meta.url),JSON.stringify(out));
