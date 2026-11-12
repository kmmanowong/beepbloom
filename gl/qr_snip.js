function qrMatrix(text){
  const data=[...new TextEncoder().encode(text)];
  const T=[null,[10,[[1,16]]],[16,[[1,28]]],[26,[[1,44]]],[18,[[2,32]]],[24,[[2,43]]],[16,[[4,27]]],[18,[[4,31]]],[22,[[2,38],[2,39]]],[22,[[3,36],[2,37]]],[26,[[4,43],[1,44]]]];
  const AL=[null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  let v=1;for(;v<=6;v++){const cap=T[v][1].reduce((a,[c,d])=>a+c*d,0),cc=v<10?8:16;if(4+cc+8*data.length<=cap*8)break}
  if(v>6)throw new Error("too long");
  const [ecn,blocks]=T[v],cap=blocks.reduce((a,[c,d])=>a+c*d,0),cc=v<10?8:16;
  const bits=[];const put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>>i&1)};
  put(4,4);put(data.length,cc);data.forEach(b=>put(b,8));put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(bits.slice(i,i+8).reduce((a,b)=>a<<1|b,0));for(let p=0;cw.length<cap;p++)cw.push(p%2?0x11:0xEC);
  const EX=new Array(512),LG=new Array(256);for(let i=0,x=1;i<255;i++){EX[i]=x;LG[x]=i;x<<=1;if(x&256)x^=0x11d}for(let i=255;i<512;i++)EX[i]=EX[i-255];
  const mul=(a,b)=>a&&b?EX[LG[a]+LG[b]]:0;
  let gen=[1];for(let i=0;i<ecn;i++){const ng=new Array(gen.length+1).fill(0);gen.forEach((g,j)=>{ng[j]^=g;ng[j+1]^=mul(g,EX[i])});gen=ng}
  const rs=d=>{const r=new Array(ecn).fill(0);d.forEach(b=>{const f=b^r.shift();r.push(0);if(f)for(let j=0;j<ecn;j++)r[j]^=mul(gen[j+1],f)});return r};
  const db=[],eb=[];let o=0;blocks.forEach(([c,d])=>{for(let k=0;k<c;k++){const b=cw.slice(o,o+d);o+=d;db.push(b);eb.push(rs(b))}});
  const out=[];const mx=Math.max(...db.map(b=>b.length));for(let i=0;i<mx;i++)db.forEach(b=>{if(i<b.length)out.push(b[i])});for(let i=0;i<ecn;i++)eb.forEach(b=>out.push(b[i]));
  const N=17+4*v,M=[...Array(N)].map(()=>new Array(N).fill(null)),F=[...Array(N)].map(()=>new Array(N).fill(false));
  const set=(r,c,val)=>{M[r][c]=val?1:0;F[r][c]=true};
  const finder=(r,c)=>{for(let i=-1;i<=7;i++)for(let j=-1;j<=7;j++){const rr=r+i,cc2=c+j;if(rr<0||cc2<0||rr>=N||cc2>=N)continue;
    const on=i>=0&&i<=6&&j>=0&&j<=6&&(i===0||i===6||j===0||j===6||(i>=2&&i<=4&&j>=2&&j<=4));set(rr,cc2,on)}};
  finder(0,0);finder(0,N-7);finder(N-7,0);
  for(let i=8;i<N-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  const al=AL[v];al.forEach(r=>al.forEach(c=>{if(F[r][c])return;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1)}));
  set(N-8,8,1);
  for(let i=0;i<9;i++){if(!F[8][i])F[8][i]=true;if(!F[i][8])F[i][8]=true}for(let i=0;i<8;i++){F[8][N-1-i]=true;F[N-1-i][8]=true}
  if(v>=7){let rem=v;for(let i=0;i<12;i++)rem=rem<<1^((rem>>>11)*0x1f25);const vb=v<<12|rem;for(let i=0;i<18;i++){const b=vb>>>i&1,a=N-11+i%3,c=Math.floor(i/3);set(a,c,b);set(c,a,b)}}
  let bi=0;const tot=out.length*8;const bit=()=>{const b=bi<tot?out[bi>>>3]>>>(7-(bi&7))&1:0;bi++;return b};
  for(let right=N-1,up=true;right>=1;right-=2){if(right===6)right=5;for(let s=0;s<N;s++){const r=up?N-1-s:s;for(let j=0;j<2;j++){const c=right-j;if(!F[r][c])M[r][c]=bit()}}up=!up}
  const MASKS=[(r,c)=>(r+c)%2===0,(r,c)=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2===0,(r,c)=>r*c%2+r*c%3===0,(r,c)=>(r*c%2+r*c%3)%2===0,(r,c)=>((r+c)%2+r*c%3)%2===0];
  const fmt=mask=>{const d=(0<<3)|mask;let rem=d;for(let i=0;i<10;i++)rem=rem<<1^((rem>>>9)*0x537);return (d<<10|rem)^0x5412};
  const build=mask=>{const X=M.map((row,r)=>row.map((x,c)=>F[r][c]?x:(x^(MASKS[mask](r,c)?1:0))));const f=fmt(mask);
    for(let i=0;i<15;i++){const b=f>>>i&1;
      if(i<6)X[i][8]=b;else if(i<8)X[i+1][8]=b;else X[N-15+i][8]=b;
      if(i<8)X[8][N-1-i]=b;else if(i<9)X[8][15-i-1+1]=b;else X[8][15-i-1]=b}
    X[N-8][8]=1;return X};
  const pen=X=>{let p=0;for(let r=0;r<N;r++)for(const line of [X[r],X.map(row=>row[r])]){let run=1;for(let i=1;i<=N;i++){if(i<N&&line[i]===line[i-1])run++;else{if(run>=5)p+=run-2;run=1}}
      const s=line.join("");let k=-1;while((k=s.indexOf("1011101",k+1))!==-1){if(s.slice(Math.max(0,k-4),k)==="0000"||s.slice(k+7,k+11)==="0000")p+=40}}
    for(let r=0;r<N-1;r++)for(let c=0;c<N-1;c++){const a=X[r][c];if(a===X[r+1][c]&&a===X[r][c+1]&&a===X[r+1][c+1])p+=3}
    const dark=X.flat().reduce((a,b)=>a+b,0);p+=Math.floor(Math.abs(dark*20-N*N*10)/(N*N))*10;return p};
  let best=null,bp=1e9;for(let m=0;m<8;m++){const X=build(m),q=pen(X);if(q<bp){bp=q;best=X}}
  return best}


function qrSVG(text){const m=qrMatrix(text),n=m.length,q=4;let d="";m.forEach((row,r)=>row.forEach((v,c)=>{if(v)d+=`M${c+q} ${r+q}h1v1h-1z`}));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n+q*2} ${n+q*2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0c0817"/></svg>`}

