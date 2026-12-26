
const bg='#09192a',ink='#e7f1f8',col='#ffbc58',col2='#5adfff',plate='#102940'
const labels={rest:'静止',positive:'正向',negative:'反向',control:'对照'},colors={positive:col,negative:'#79aeff',control:'#53dfc9',rest:'#9faebe'}
const kinds=Object.entries(labels),selectors=[['initial','摇杆样例'],['copy','同信号副本']]
const settings={separator:',',header:true,skipFirst:true}
let data,raw,aliases,selected,row,angle=.64,elev=.5,result,marks,lag=5,normalized,mode,brush=false,savedMark=-1,dragged=false,oldSettings=settings
root.innerHTML=`<header><h1>串口认列 <em>∿</em></h1><span class=hint id=info></span><div class="row push">${pick('examples',selectors)}${btn('reset','重置样例')}${btn('import','打开或粘贴日志')}</div></header>
<div class=flex><section class="stack grow"><div class=bar><div class=question><h2 id=q></h2><small id=tip></small></div>${btn('control','加入只动 Y 的对照','hot')}</div>
${box('terrain')}<div class="line under"><small>拖动旋转 · 各列单独归一化</small><span id=read class=mono></span></div>
<div class="bar cut"><b id=what>标注动作</b><small>在下图拖选行范围，点击片段可修改</small>${btn('list','全部片段')}</div>
${box('track','short')}<div class="row edit"><div class=row>第 ${num('from',101,1,160)} 到 ${num('to',120,1,160)} 行</div>${pick('type',kinds,3)}${btn('mark','添加片段')}${btn('cancel','取消')}${btn('remove','移除')}</div></section>
<aside class=rail><div><small>动作匹配结果</small><h2 id=result></h2></div><div class="line rule"><b>通道</b><small>滞后行数　　　匹配度 |r|</small></div><div id=scores></div>
<div class=line><label for=lag>最大滞后</label><span>${num('lag',5,0,20)} 行</span></div><small id=reason></small>
<div class="stack rule"><label for=alias id=name></label><div class=row><input id=alias placeholder="joystick_x" class=grow maxlength=48>${btn('confirm','确认命名')}</div>${btn('down','导出命名 CSV ↓','hot')}</div></aside></div>
<dialog id=load><div class=stack><div class=line><h2>打开串口日志</h2>${file('选取 CSV')}</div><textarea id=raw rows=11 spellcheck=false aria-label="日志" placeholder="每行一条采样记录"></textarea>
<div class=row>${pick('sep',[[',','逗号'],[';','分号'],['tab','制表符']])}<label><input type=checkbox id=head checked> 首行为列名</label><label><input type=checkbox id=skip checked> 首列为时间</label></div>
<small id=issue>6 至 20,000 行，最多 32 列。仅在本地分析。</small>
<div class=row>${btn('close','取消')}${btn('apply','载入并标注','hot push')}</div></div></dialog>
<dialog id=dlg><div class=stack><div class=line><h2>已标动作</h2>${btn('done','关闭')}</div><div id=all class=stack></div><small>各片段权重相同，静止和对照均按零输入计算。</small></div></dialog>`
const wins=j=>result.candidates.some(c=>c.j===j)
const name=j=>aliases[j]||data.names[j]
const count=()=>data.rows.length,N=()=>data.names.length,base=()=>Number(data.skipFirst)
function init(t,opts,which='custom'){
 const next=Gesture.parse(t,opts)
 data=next;raw=t;oldSettings=opts;mode=which;selected=mode==='custom'?base():2;row=mode==='custom'?0:29
 aliases=data.names.map(()=>'')
 normalized=data.columns.map(a=>{let l=Math.min(...a),h=Math.max(...a);return a.map(x=>h===l?.5:(x-l)/(h-l))})
 angle=.64;elev=.5;marks=mode==='custom'?[]:GesturesDemo.initial.map(m=>({...m}))
 lag=$('lag').value=mode==='custom'?0:5
 $('from').max=$('to').max=count()
 $('control').hidden=mode==='custom'
 out('info',`${count()} 行  /  ${N()-base()} 个通道${base()?'  /  首列为时间':''}`)
 out('q',mode==='custom'?'标出动作发生的区间':'哪一列是摇杆 X 轴？')
 $('examples').value=mode==='custom'?'':which
 clear();calc()
}
function clear(){
 savedMark=-1;$('remove').hidden=true;$('cancel').hidden=true
 $('from').value=mode==='custom'?1:101;$('to').value=mode==='custom'?Math.max(3,Math.floor(count()*.2)):120
 $('type').value=mode==='custom'?'rest':'control';out('mark','添加片段')
}
function edit(i){
 let m=marks[i];savedMark=i;$('remove').hidden=false;$('cancel').hidden=false
 $('from').value=m.from;$('to').value=m.to;$('type').value=m.label
 out('mark','更新片段');row=Math.round((m.to+m.from)/2)-1;draw()
}
function choose(j){
 selected=j;out('name',`为第 ${j+1} 列「${data.names[j]}」命名`);$('alias').value=aliases[j]
 scores();draw()
}
function calc(){
 let error=''
 try{result=Gesture.rank(data,marks,lag)}catch(e){
  error=e.message;result={ranked:data.names.map((_,j)=>({j})).slice(base()),candidates:[]}
 }
 const winners=result.candidates.map(c=>c.j+1)
 out('result',error?'等待标注':winners.length===0?'暂无候选':(winners.length===1?'第 ':'并列第 ')+winners.join('、')+' 列')
 const has=GesturesDemo.control.every(c=>marks.some(m=>m.from===c.from&&m.to===c.to&&m.label===c.label))
 out('control',has?'撤掉只动 Y 的对照':'加入只动 Y 的对照')
 out('tip',error|| (mode==='custom'?'标静止、正向或反向动作。对照只动其他轴，用来排除同时响应的列。':
  !has?'第 21–40 行向右推，61–80 行向左推。再看只动 Y 时，哪一列也跟着变了？':
  mode==='copy'?'第 8 列复制了第 3 列，无法靠这次动作区分。':'第 101–140 行只动 Y。第 7 列跟着变化，第 3 列始终在中位附近。'))
 out('reason',error||'匹配度至少 0.80，且距最高分不超过 0.025 才列为候选。点任一列查看原值。')
 if(!error&&winners.length&&!wins(selected))selected=winners[0]-1
 choose(selected)
}
function scores(){
 $('scores').replaceChildren()
 for(const {j,score,lag,constant} of result.ranked){
  let b=document.createElement('button')
  b.className=(wins(j)?'win ':'')+(selected===j?'lit':'')
  b.style.setProperty('--pct',100*(score||0)+'%')
  b.innerHTML=`<b>${String(j+1).padStart(2,'0')}</b><span></span><i>${lag==null?'—':'+'+lag}</i><strong>${constant?'常量':score==null?'—':score.toFixed(3)}</strong>`
  b.querySelector('span').textContent=name(j);b.title=`${name(j)}${score!=null?' · '+(result.ranked.find(r=>r.j===j).r<0?'反向响应':'正向响应'):''}`
  b.onclick=()=>choose(j);$('scores').append(b)
 }
}
const chColor=j=>wins(j)?col:j===selected?col2:'#5891b7'
function terrain(){
 const s=W<600,n=N()-base(),a=angle,dx=W*(s?.563:.62),dy=H*.462,ox=W*.515,oy=H*.56
 const p=(u,v,h)=>[ox+u*dx*(1.09-Math.abs(a)*.15)+v*W*.274*a,oy-u*H*.225*a+v*dy*(.58+elev)-h*H*.222]
 for(let i=0;i<=32;i++){
  let t=i/32-.5
  ln(...p(t,-.55,0),...p(t,.57,0),'#38617d7a')
  if(i%8===0)txt(Math.round(1+(count()-1)*i/32),...p(t,.62,0),12,ink)
 }
 for(let i=0;i<=15;i++)ln(...p(-.55,i/15-.5,0),...p(.55,i/15-.5,0),'#38617d7a')
 const span=Math.max(1,Math.ceil(count()/Math.min(1300,W*2)))
 for(let m of marks){
  let a=(m.from-1)/count()-.5,b=m.to/count()-.5
  path([p(a,-.52,0),p(a,.56,0),p(b,.56,0),p(b,-.52,0)],null,0,colors[m.label]+'19')
 }
 for(let j=base();j<N();j++){
  const v=n===1?0:(j-base())/(n-1)-.5,seq=normalized[j],c=chColor(j),f=[],low=[]
  for(let k=0;k<count();k+=span){
   let u=k/(count()-1)-.5;f.push(p(u,v,.08+seq[k]*.7));low.push(p(u,v,0))
  }
  let g=grad(0,p(0,v,.84)[1],0,p(0,v,0)[1],c+(j===selected?'ed':'ab'),c+'19')
  path([...f,...low.slice().reverse()],null,0,g)
  for(let k=0;k<f.length;k+=Math.max(1,Math.floor(f.length/180)))ln(...low[k],...f[k],c+(wins(j)?'66':'3c'))
  path(f,c,j===selected?3:1.4)
  if(n<10||j===selected||wins(j))txt(s?j+1:'CH '+(j+1),...p(-.535,v,.05),13,c,'right',mono,700)
  if(j===selected){let u=row/(count()-1)-.5
    ln(...p(u,v,0),...p(u,v,.08+seq[row]*.7),ink,1.4);dot(...p(u,v,.08+seq[row]*.7),5,ink,col2,2)}
 }
 txt('● 候选列',18,20,13,col,'left');txt('○ 选中行',100,20,13,ink,'left')
}


function draw(){
 if(!data)return
 out('read',`第 ${row+1} 行　/　第 ${selected+1} 列　${+data.columns[selected][row].toPrecision(7)}`)
 if(begin('terrain'))terrain()
 if(!begin('track',plate))return
 const X=t=>18+t/count()*(W-36),Y=t=>H-15-t*(H-56),f=[]
 for(let m of marks){
  let a=X(m.from-1),b=X(m.to),c=colors[m.label],w=b-a
  rect(a,7,w-1,H-14,c+'1c');rect(a,6,w-1,3,c)
  if(w>22)txt(labels[m.label]+(w>97?` ${m.from}–${m.to}`:''),(a+b)/2,22,12,c)
 }
 for(let i=0;i<=12;i++)ln(X(i*count()/12),34,X(i*count()/12),H-10,ink+'1a')
 for(let j=0;j<count();j++)f.push([X(j+.5),Y(normalized[selected][j])])
 path(f,col2,1.7)
 let a=+$('from').value,b=+$('to').value
 if(brush||savedMark!==-1){rect(X(a-1),4,X(b)-X(a-1),H-8,'#f2ffff23');ctx.strokeStyle=ink;ctx.strokeRect(X(a-1),4,X(b)-X(a-1),H-8)}
 ln(f[row][0],33,f[row][0],H-10,ink);dot(...f[row],4,ink,plate)
}
drag('terrain',(x,y,w,h,st,start)=>{if(start){st.a=angle;st.e=elev}angle=lim(st.a+(x-st.x)/w*2,-.84,.84);elev=lim(st.e+(y-st.y)/h*.78,.08,.63);draw()})
drag('track',(x,y,w,h,st,start)=>{
 row=Math.floor(lim((x-18)/(w-36),0,.999999)*count())
 if(start){st.row=row;dragged=false}
 if(Math.abs(x-st.x)>3||dragged){
  if(!dragged&&savedMark===-1)$('cancel').hidden=false
  dragged=brush=true;$('from').value=Math.min(row,st.row)+1;$('to').value=Math.max(row,st.row)+1
 }
 draw()
},false,()=>{
 if(!dragged){
  let i=marks.findIndex(m=>row+1>=m.from&&row+1<=m.to)
  brush=false;if(i!==-1)edit(i);else{clear();draw()}
 }
})
function update(next){
 try{marks=Gesture.validWindows(next,count());clear();brush=false;calc()}catch(e){note(e.message)}
}
click('mark',()=>update([...marks.filter((_,i)=>i!==savedMark),{from:+$('from').value,to:+$('to').value,label:$('type').value}]))
click('remove',()=>update(marks.filter((_,i)=>i!==savedMark)))
click('cancel',()=>{clear();brush=false;draw()})
for(let k of ['from','to'])input(k,()=>{brush=true;$('cancel').hidden=false;draw()})
click('list',()=>{
 $('all').replaceChildren()
 if(!marks.length)out('all','暂无片段')
 marks.forEach((m,i)=>{
  let b=document.createElement('button');b.textContent=`第 ${m.from}–${m.to} 行 · ${labels[m.label]}　编辑`;b.onclick=()=>{$('dlg').close();edit(i)};$('all').append(b)
 })
 $('dlg').showModal()
})
click('done',()=>$('dlg').close())
click('control',()=>{
 let rest=marks.filter(m=>!GesturesDemo.control.some(c=>c.from===m.from&&c.to===m.to&&c.label===m.label))
 update(rest.length+2===marks.length?rest:[...rest,...GesturesDemo.control]);row=110;draw()
})
$('lag').onchange=()=>{
 if(!Number.isInteger(+$('lag').value)||+$('lag').value<0||+$('lag').value>20){$('lag').value=lag;return note('最大滞后须为 0 至 20 行整数')}
 lag=+$('lag').value;calc()
}
click('confirm',()=>{
 const a=aliases.slice();a[selected]=$('alias').value.trim()
 try{Gesture.renamed(data,a);aliases=a;scores();note(`第 ${selected+1} 列已命名为 ${name(selected)}`)}catch(e){note(e.message)}
})
$('alias').onkeydown=e=>{if(e.key==='Enter')$('confirm').click()}
click('down',()=>{if($('alias').value.trim()!==aliases[selected])return note('请先确认新名称');save('named.csv',Gesture.exportCsv(data,aliases))})
function demo(){let which=$('examples').value||'initial';brush=false;init(GesturesDemo.signal(which==='copy'),settings,which)}
$('examples').onchange=demo;click('reset',demo)
click('import',()=>{
 $('raw').value=raw;$('head').checked=oldSettings.header;$('skip').checked=oldSettings.skipFirst;$('sep').value=oldSettings.separator==='\t'?'tab':oldSettings.separator
 $('load').showModal();$('raw').select()
})
$('open').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 if(f.size>20000000)return out('issue','文件过大，请缩减采样行数。')
 $('raw').value=await f.text();e.target.value=''
}
click('close',()=>$('load').close())
click('apply',()=>{
 try{brush=false;init($('raw').value,{separator:$('sep').value==='tab'?'\t':$('sep').value,header:$('head').checked,skipFirst:$('skip').checked});$('load').close()}
 catch(e){out('issue',e.message)}
})
demo();watch(draw)

