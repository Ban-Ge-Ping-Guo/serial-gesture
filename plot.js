'use strict';
const markColors={rest:'#9daec7',positive:'#55d9aa',negative:'#ffad6d',control:'#c7a5ff'};
const headings={rest:'静止',positive:'正向保持',negative:'反向保持',control:'对照动作'};
function plot(canvas,data,marks,channels){
  const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const g=canvas.getContext('2d');
  g.scale(scale,scale);
  const n=data.rows.length,left=43,right=w-15,pitch=(right-left)/n;
  g.font='12px Consolas, monospace';
  for(const m of marks){
    const x=left+(m.from-1)*pitch,width=(m.to-m.from+1)*pitch;
    g.fillStyle=markColors[m.label]+'1c';
    g.fillRect(x,10,width,h-43);
    g.fillStyle=markColors[m.label];g.fillRect(x,10,width-0.3,3);
    if(width>28)g.fillText({rest:'0',positive:'+1',negative:'−1',control:'C'}[m.label],x+5,29);
  }
  const row=(h-65)/channels.length;
  channels.forEach((j,i)=>{
    const column=data.columns[j],center=36+row*(i+0.5);
    const min=Math.min(...column),max=Math.max(...column);
    g.fillStyle='#344767';g.fillRect(left,center,right-left,1);
    g.strokeStyle=g.fillStyle=['#68e3ba','#ffba79','#9fb7ff'][i];
    g.fillText('#'+(j+1),9,center+4);
    g.lineWidth=1.7;
    g.beginPath();
    column.forEach((v,k)=>{
      const rel=max===min?0:(v-min)/(max-min)-.5;
      const x=left+(k+.5)*pitch,y=center-rel*row*.70;
      if(k)g.lineTo(x,y);else g.moveTo(x,y);
    });
    g.stroke();
  });
  g.fillStyle='#b2c3db';
  const ticks=w>450?6:3;
  for(let i=0;i<=ticks;i++){
    const r=1+Math.round((n-1)*i/ticks);
    g.textAlign=i===ticks?'right':i?'center':'left';
    g.fillText(r,left+(r-.5)*pitch,h-11);
  }
}
function bindBrush(canvas,onSelect){
  const overlay=$('brush');
  let start=null;
  function x(event){return Math.max(43,Math.min(canvas.clientWidth-15,event.clientX-canvas.getBoundingClientRect().left))}
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);start=x(e);
    overlay.hidden=false;overlay.style.width='1px';overlay.style.left=start+'px';
  };
  canvas.onpointermove=e=>{
    if(start===null)return;
    overlay.style.left=Math.min(start,x(e))+'px';
    overlay.style.width=Math.abs(start-x(e))+'px';
  };
  canvas.onpointerup=e=>{
    if(start===null)return;
    const r=v=>(v-43)/(canvas.clientWidth-58);
    onSelect(r(Math.min(start,x(e))),r(Math.max(start,x(e))));
    start=null;overlay.hidden=true;
  };
  canvas.onpointercancel=()=>{start=null;overlay.hidden=true};
}
