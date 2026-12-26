const $=x=>document.getElementById(x),root=$("root");
const lim=(a,l=0,h=1)=>Math.min(h,Math.max(l,a)),pi=Math.PI,tau=pi*2,lerp=(a,b,t)=>a+(b-a)*t,mono="Consolas,'Microsoft YaHei',sans-serif",sans="Bahnschrift,'Microsoft YaHei',sans-serif"
const btn=(id,m,z='')=>`<button id="${id}" class="${z}">${m}</button>`,pick=(id,opts,idx=0)=>`<select id=${id}>${opts.map(([key,name],i)=>`<option ${i===idx?'selected':''} value="${key}">${name}</option>`).join('')}</select>`,range=(id,value,min,max,step=1)=>`<input aria-label="${id}" id="${id}" type=range value="${value}" min="${min}" max="${max}" step="${step}">`,num=(id,val,min,max)=>`<input aria-label="${id}" id="${id}" type=number value="${val}" min="${min}" max="${max}">`
const line=(m,t)=>`<div class=line><span>${m}</span>${t}</div>`,box=(id,z='')=>`<div class="plot ${z}"><canvas id="${id}"></canvas></div>`,file=(msg='打开 CSV')=>`<label class=btn>${msg}<input type=file hidden id=open></label>`
function heading(name,tools='',mark=''){return `<header><b class="brand">${mark||title}</b><span class=eng>${name}</span><div class=tools>${tools}</div></header>`}
function click(id,f){$(id).onclick=f}
function input(id,f){$(id).oninput=e=>f(+e.target.value)}
function out(id,t){$(id).textContent=t}
let noticeTimer
function note(t){out('notice',t);$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,3400)}
function save(name,text){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(text instanceof Blob?text:new Blob([text]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)}
let ctx,W,H
function begin(id,b=bg){
const e=$(id),d=lim(devicePixelRatio,1,2);W=e.clientWidth;H=e.clientHeight;if(!W||!H)return false
if(e.width!==Math.round(W*d)||e.height!==Math.round(H*d)){e.width=Math.round(W*d);e.height=Math.round(H*d)}
ctx=e.getContext('2d');ctx.setTransform(d,0,0,d,0,0);rect(0,0,W,H,b);return true
}
function rect(x,y,w,h,f,r){ctx.fillStyle=f;if(r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}else ctx.fillRect(x,y,w,h)}
function path(points,c=ink,s=1,fill){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}if(c){ctx.strokeStyle=c;ctx.lineWidth=s;ctx.stroke()}}
function ln(x,y,u,w,c,s){path([[x,y],[u,w]],c,s)}
function dot(x,y,r,f=ink,c,w=1,a=0,b=tau){ctx.beginPath();ctx.arc(x,y,Math.max(.01,r),a,b);if(f){ctx.fillStyle=f;ctx.fill()}if(c){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}}
function txt(t,x,y,s=13,c=ink,align='center',font=mono,bold=400){ctx.fillStyle=c;ctx.font=`${bold} ${s}px ${font}`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y)}
function dots(x,y,w,h,c=ink+'33',d=13,r=.8){const tile=document.createElement('canvas');tile.width=tile.height=d
 const tc=tile.getContext('2d');tc.fillStyle=c;tc.fillRect(0,0,r,r)
 ctx.save();ctx.translate(x,y);ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,w,h);ctx.restore()}
function drag(id,f,hover=false,end=()=>{}){
const e=$(id);let st=null;function go(ev,start){const r=e.getBoundingClientRect(),x=ev.clientX-r.x,y=ev.clientY-r.y;if(start)st={x,y};if(st||hover)f(x,y,r.width,r.height,st,start)}
e.onpointerdown=ev=>{e.setPointerCapture(ev.pointerId);go(ev,true)};e.onpointermove=ev=>go(ev,false);e.onpointerup=e.onpointercancel=()=>{end();st=null}
}
function watch(f){let fr;const ob=new ResizeObserver(()=>{cancelAnimationFrame(fr);fr=requestAnimationFrame(f)});ob.observe(root);document.querySelectorAll('.plot').forEach(n=>ob.observe(n));requestAnimationFrame(f)}
function grad(x,y,u,v,...colors){let g=ctx.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function terminal(x,y,color=ink){dot(x,y,6,bg,color);dot(x,y,3,color)}
function wheel(x,y,r,amount,color=col,light=false){
let t=pi*.73+amount*1.54*pi;
dot(x,y,r*1.19,null,ink+'38',r*.075,pi*.73,pi*2.27);dot(x,y,r*1.19,null,color,r*.08,pi*.73,t)
dot(x,y+3,r*1.04,'#0005');dot(x,y,r,grad(x,y-r,x,y+r,...(light?['#fcf9f2','#b7b6b2']:['#54575a','#111213'])),light?'#595757':'#080809',1.8)
ln(x+.53*r*Math.cos(t),y+.53*r*Math.sin(t),x+r*Math.cos(t),y+r*Math.sin(t),light?'#292e31':color,3)
}

