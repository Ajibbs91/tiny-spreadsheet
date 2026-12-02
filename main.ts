import fs from'node:fs';
const O=process.env.MAKEFUN_OUTPUT_DIR??'/output',I=process.env.MAKEFUN_INPUT_DIR??'/input';
const M={e:'#NAME?'},U={e:'#NUM!'},A={e:'#N/A'},R={e:'#REF!'},D={e:'#DIV/0!'},V={e:'#VALUE!'},e=v=>v&&typeof v=='object',EP=Date.UTC(1899,11,30);
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?\d+(?::\$?[A-Z]\$?\d+)?)(?![\w.(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const NT=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
function parse(src){
 let m,i=0;const ts=[];TOK.lastIndex=0;
 while((m=TOK.exec(src))!==null)ts.push(m);
 const op=v=>ts[i]&&ts[i][5]===v;
 const P={'=':1,'<>':1,'<':1,'>':1,'<=':1,'>=':1,'&':2,'+':3,'-':3,'*':4,'/':4,'^':5};
 const ex=p=>{
  let a;
  if(op('+')||op('-'))a=['n',ts[i++][5],ex(6)];
  else{
   const t=ts[i++];
   if(t[1]!==undefined)a=['l',+t[1]];
   else if(t[2])a=['l',t[2].slice(1,-1).replace(/""/g,'"')];
   else if(t[3]){const[x,y=x]=t[3].replace(/\$/g,'').split(':').map(s=>[s.charCodeAt(0)-64,+s.slice(1)]);a=['g',[Math.min(y[0],x[0]),Math.min(y[1],x[1]),Math.max(y[0],x[0]),Math.max(y[1],x[1])],x===y]}
   else if(t[4]){const w=t[4].toUpperCase(),b=[];if(!op('('))a=w==='FALSE'?['l',false]:w==='TRUE'?['l',true]:['m',w];else{for(i++;!op(')');op(',')&&i++)b.push(ex(0));i++;a=['f',w,b]}}
   else{a=ex(0);i++}
  }
  while(op('%')){a=['p',0,a];i++}
  for(;;){const t=ts[i];if(!t||t[5]==null)break;const q=P[t[5]];if(q===undefined||p>q)break;i++;a=['b',t[5],a,ex(q+1)]}
  return a;
 };
 return ex(0);
}
function workbook(text){
 const cells=new Map();
 for(const line of text.split('\n')){
  if(!line)continue;
  const t=line.indexOf('\t'),s=line.slice(t+1),ref=line.slice(0,t),x={c:ref.charCodeAt(0)-64,r:+ref.slice(1),ref};
  if(s[0]==='=')x.ast=parse(s.slice(1));
  else x.v=s[0]==="'"?s.slice(1):s==='FALSE'?false:s==='TRUE'?true:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
  cells.set(x.c+x.r*32,x);
 }
 const forms=[...cells.values()].filter(x=>x.ast);
 const rects=f=>{const o=[],s=[f.ast];for(let i=0;i<s.length;i++){const n=s[i],k=n[0];if(k==='g')o.push(n[1]);else if(k==='b')s.push(n[2],n[3]);else if(k==='p'||k==='n')s.push(n[2]);else if(k==='f')s.push(...n[2])}return o};
 const named=f=>{const o=[];for(const q of rects(f))for(const g of forms)if(g.r>=q[1]&&g.r<=q[3]&&g.c>=q[0]&&g.c<=q[2])o.push(g);return o};
 const adj=new Map(forms.map(f=>[f,named(f)]));
 const circ=new Set();
 for(const f of forms){const seen=new Set([f]),st=[...adj.get(f)];while(st.length){const w=st.pop();if(w===f){circ.add(f);break}if(!seen.has(w)){seen.add(w);st.push(...adj.get(w))}}}
 const get=(c,r)=>{const x=cells.get(r*32+c);if(!x)return null;if(!x.ast)return x.v;if(circ.has(x))return{e:'#CIRC!'};if(!('v' in x)){const v=ev(x.ast);x.v=v==null?0:v}return x.v};
 const N=v=>typeof v==='number'?v:v===null?0:e(v)?v:typeof v==='boolean'?(v?1:0):(m=>m?+m[1]/(m[2]?100:1):V)(NT.exec(v));
 const T=v=>typeof v==='string'?v:v===null?'':e(v)?v:typeof v==='boolean'?(v?'TRUE':'FALSE'):String(Number(v.toPrecision(15)));
 const B=v=>typeof v==='boolean'?v:e(v)?v:v===null?false:typeof v==='number'?v!==0:(u=>u==='FALSE'?false:u==='TRUE'?true:V)(v.toUpperCase());
 const rk=v=>typeof v==='string'?1:typeof v==='number'?0:2;
 const O=(a,b)=>{if(b===null)b=typeof a==='number'?0:typeof a==='string'?'':false;if(a===null)a=typeof b==='number'?0:typeof b==='string'?'':false;const x=rk(a),y=rk(b);return x!==y?x-y:x===1?((u,v)=>u<v?-1:u>v?1:0)(a.toLowerCase(),b.toLowerCase()):a-b||0};
 const f=x=>isFinite(x)?x:U;
 const W=v=>e(v)?v:Math.trunc(v);
 const Q=n=>n[0]!=='g'?null:n[1];
 const C=q=>{const o=[];for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)o[o.length]=get(c,r);return o};
 const Z=a=>W(N(ev(a)));
 const ns=a=>{const o=[];for(const n of a){const q=Q(n);if(q)for(const v of C(q)){if(typeof v==='number')o.push(v);else if(e(v))return v}else{const v=N(ev(n));if(e(v))return v;o.push(v)}}return o};
 const L=(v,l,t)=>{let k=-1;const r=rk(v);for(let j=0;j<l.length;j++){const x=l[j];if(x===null||e(x)||rk(x)!==r)continue;const o=O(x,v);if(t===0&&o===0)return j;if(t===0)continue;if(t>0?o<=0:o>=0)k=j;else break}return k};
 const S=(a,l)=>{if(a.length<1||a.length>2)return V;const t=T(ev(a[0]));if(e(t))return t;const n=a.length===2?Z(a[1]):1;if(e(n)||n<0)return V;return l?t.slice(0,n):n?t.slice(-n):''};
 const P=(a,k)=>{if(a.length!==1)return V;const n=Z(a[0]);if(e(n))return n;if(n>2958465||n<61)return U;const d=new Date(EP+n*864e5);return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()][k]};
 const agg=(a,k)=>{
  const x=ns(a);
  if(x.e)return x;
  if(x.length===0)return k===1?D:0;
  let s=0;for(const y of x)s+=y;
  if(k===2)return Math.min(...x);
  if(k===3)return Math.max(...x);
  const d=k?x.length:1;
  return f(s/d);
 };
 const G={
  SUM:a=>agg(a,0),
  AVERAGE:a=>agg(a,1),
  MIN:a=>agg(a,2),
  MAX:a=>agg(a,3),
  COUNT:a=>{let n=0;for(const x of a){const q=Q(x);if(q){for(const v of C(q))if(typeof v==='number')n++;}else{const v=ev(x);n+=typeof v==='number'||typeof v==='boolean'||(typeof v==='string'&&!e(N(v)))}}return n},
  IF:a=>a.length>3||a.length<2?V:(c=>e(c)?c:c?ev(a[1]):a.length===3?ev(a[2]):false)(B(ev(a[0]))),
  VLOOKUP:a=>{if(a.length<3||a.length>4)return V;const v=ev(a[0]);if(e(v))return v;if(v===null)return A;const q=Q(a[1]);if(!q)return V;const col=Z(a[2]);if(e(col))return col;const ap=a.length===4?B(ev(a[3])):true;if(e(ap))return ap;if(col<1)return V;if(q[2]-q[0]+1<col)return R;const k=L(v,C([q[0],q[1],q[0],q[3]]),ap?1:0);return k<0?A:get(q[0]+col-1,q[1]+k)},
  INDEX:a=>{if(a.length<2||a.length>3)return V;const q=Q(a[0]);if(!q)return V;let row=Z(a[1]);if(e(row))return row;let col=1;if(a.length===3){col=Z(a[2]);if(e(col))return col}else if(q[1]===q[3]&&q[2]>q[0]){col=row;row=1}if(col<1||row<1)return V;if(row>q[3]-q[1]+1||col>q[2]-q[0]+1)return R;return get(q[0]+col-1,q[1]+row-1)},
  MATCH:a=>{if(a.length<2||a.length>3)return V;const v=ev(a[0]);if(e(v))return v;if(v===null)return A;const q=Q(a[1]);if(!q)return V;let t=1;if(a.length===3){t=Z(a[2]);if(e(t))return t;t=t>0?1:t<0?-1:0}if(q[1]!==q[3]&&q[0]!==q[2])return A;const k=L(v,C(q),t);return k<0?A:k+1},
  CONCAT:a=>{let s='';for(const x of a){const q=Q(x);for(const v of q?C(q):[ev(x)]){const t=T(v);if(e(t))return t;s=s+t}}return s},
  LEFT:a=>S(a,1),
  RIGHT:a=>S(a,0),
  LEN:a=>{if(a.length!==1)return V;const t=T(ev(a[0]));return e(t)?t:t.length},
  DATE:a=>{if(a.length!==3)return V;const p=a.map(Z);for(const v of p)if(e(v))return v;const y=p[0],m=p[1],d=p[2];if(y>9999||y<1900)return U;const s=(Date.UTC(y,m-1,d)-EP)/864e5;return s!==s||s<61||s>2958465?U:s},
  YEAR:a=>P(a,0),
  MONTH:a=>P(a,1),
  DAY:a=>P(a,2),
 };
 function ev(n){
  const k=n[0];
  if(k==='l')return n[1];
  if(k==='g')return n[2]===true?get(n[1][0],n[1][1]):V;
  if(k==='m')return M;
  if(k==='n'){const v=ev(n[2]);if(n[1]==='+')return v;const x=N(v);return e(x)?x:-x||0}
  if(k==='p'){const x=N(ev(n[2]));if(e(x))return x;return x/100}
  if(k==='f'){const g=G[n[1]];return g?g(n[2]):M}
  const op=n[1],a=ev(n[2]),b=ev(n[3]);
  if(op==='&'){const s=T(a);if(e(s))return s;const t=T(b);return e(t)?t:s.concat(t)}
  if('<=>'.indexOf(op[0])>=0){if(e(a))return a;if(e(b))return b;const o=O(a,b);return{'=':o===0,'<>':o!==0,'<':o<0,'>':o>0,'<=':o<=0,'>=':o>=0}[op]}
  const x=N(a),y=N(b);if(e(x))return x;else if(e(y))return y;
  if(op==='+')return f(y+x);
  if(op==='-')return f(x-y);
  if(op==='*')return f(y*x);
  if(op==='/')return y==0?D:f(x/y);
  if(x===0)return y===0?U:y>=0?0:D;
  const p=x**y;
  return p!==p?U:f(p);
 }
 const fmt=v=>{
  if(e(v))return v.e;
  if(typeof v==='boolean')return v?'TRUE':'FALSE';
  if(typeof v==='string')return JSON.stringify(v);
  return String(v===0?0:v);
 };
 return forms.map(x=>`${x.ref}\t${fmt(get(x.c,x.r))}\n`).join('');
}
fs.readdirSync(I).forEach(id=>{
 const p='/'+id;
 fs.mkdirSync(O+p,{recursive:true});
 fs.writeFileSync(O+p+'/values.txt',workbook(fs.readFileSync(I+p+'/workbook.txt','utf8')));
});
