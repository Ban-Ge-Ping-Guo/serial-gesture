'use strict';
let data,session,selected,channels;
function prefs(){
  return {separator:$('sep').value==='tab'?'\t':$('sep').value,header:$('header').checked,skipFirst:$('skip').checked};
}
function updateDraft(){
  const dirty=Gesture.hasDraft(session,$('raw').value,prefs());
  $('draft').hidden=!dirty;
  for(const id of ['save','scores','session'])$(id).disabled=dirty;
}
function restoreInputs(){
  const {raw,settings}=session;
  $('header').checked=settings.header;
  $('skip').checked=settings.skipFirst;
  $('sep').value=settings.separator==='\t'?'tab':settings.separator;
  $('raw').value=raw;
  updateDraft();
}
function install(input){
  if(input?.format!=='gesture/v1')throw Error('需要 gesture/v1 会话');
  const {raw,settings,lag}=input;
  const parsed=Gesture.parse(raw,settings);
  const marks=Gesture.validWindows(input.marks,parsed.rows.length);
  const aliases=input.aliases??parsed.names.map(()=>'');
  Gesture.renamed(parsed,aliases);
  if(!Number.isInteger(lag)||lag<0||lag>20)throw Error('滞后范围为 0 至 20');
  data=parsed;
  session={format:'gesture/v1',raw,settings,lag,marks,aliases};
  restoreInputs();
  $('lag').value=lag;
  $('info').textContent=data.rows.length+' 行 · '+data.names.length+' 列';
  $('format').textContent=(settings.header?'首行为列名':'无表头')+' · '+(settings.skipFirst?'首列不参与匹配':'全部列参与匹配')+' · '+(settings.separator==='\t'?'Tab':settings.separator===';'?'分号':'逗号')+' 分隔';
  $('control').hidden=raw!==GesturesDemo.signal()&&raw!==GesturesDemo.signal(true);
  selected=null;
  $('options').hidden=true;
  $('label').value=marks.length?'control':'rest';
  nextRange();
  update();
}
function nextRange(){
  const n=data.rows.length;
  const start=Math.min(n,(session.marks.at(-1)?.to||0)+1);
  $('from').value=start;$('to').value=Math.min(n,start+19);
}
function mark(windows){
  const marks=Gesture.validWindows(windows,data.rows.length);
  session.marks=marks;
  nextRange();update();
}
function draw(){
  plot($('signals'),data,session.marks,channels);
}
function showMarks(){
  $('marks').replaceChildren();
  session.marks.forEach(({label,from,to},i)=>{
    const row=el('div','');
    row.style.setProperty('--dot',markColors[label]);
    const button=el('button','×');
    button.setAttribute('aria-label','移除第 '+(i+1)+' 段');
    button.onclick=()=>run(()=>mark(session.marks.filter((_,k)=>k!==i)));
    row.append(el('span',headings[label]),el('code',from+'–'+to),button);
    $('marks').append(row);
  });
  $('control').disabled=session.marks.some(w=>w.to>=101);
}
function update(){
  showMarks();
  let result=null;
  try{
    result=Gesture.rank(data,session.marks,session.lag);
  }catch(e){
    $('verdict').textContent='等待完整标注';
    $('badge').textContent='暂未匹配';
    $('advice').textContent=e.message;
  }
  if(result){
    const list=result.candidates;
    $('verdict').textContent=list.length?'候选列 '+list.map(r=>'#'+(r.j+1)).slice(0,5).join('、')+(list.length>5?'…':''):'没有足够强的匹配';
    $('badge').textContent=list.length>1?'仍有歧义':list.length?'需人工确认':'低相关';
    $('advice').textContent=list.length>1?
      (session.marks.some(w=>w.label==='control')?'对照后仍有相近信号。保留候选，检查镜像输出或同步通道。':'多个通道同步变化。保持目标轴静止，只移动另一个轴，再添加对照动作。'):
      list.length?'当前标注下只有一个强候选。复核方向和滞后后再赋予名称。':'请检查动作范围、静止段和延迟设置，不自动命名。';
  }
  const ranked=result?.ranked??data.names.map((_,j)=>({j})).slice(+data.skipFirst);
  if(selected===null)selected=ranked[0].j;
  channels=[...new Set([selected,...ranked.map(r=>r.j)])].slice(0,3);
  $('rows').replaceChildren();
  for(const r of ranked){
    const j=r.j;
    const tr=el('tr','',selected===j?'active':'');
    const b=el('button','#'+(j+1)+' '+data.names[j]);
    b.onclick=()=>{selected=j;update()};
    const title=el('td','');title.append(b);
    const cell=el('td','');
    const score=el('div','','score');
    const bar=el('i','');
    bar.style.setProperty('--tone',result?.candidates.includes(r)?'#23846a':'#96b0dc');
    bar.style.setProperty('--score',(r.score||0)*100+'%');
    score.append(bar,el('span',result?r.constant?'恒定':r.score.toFixed(3):'—'));
    cell.append(score);
    const valid=result&&!r.constant;
    tr.append(title,cell,el('td',valid?r.r>0?'正向':r.r<0?'反向':'—':'—'),
      el('td',valid?r.lag+' 行':'—'),el('td',session.aliases[j]||'—'));
    $('rows').append(tr);
  }
  $('chosen').textContent='#'+(selected+1)+' '+data.names[selected];
  $('name').value=session.aliases[selected];
  $('forget').disabled=!session.aliases[selected];
  draw();
}
function demo(duplicate){
  install({format:'gesture/v1',raw:GesturesDemo.signal(duplicate),settings:{header:true,skipFirst:true,separator:','},
    lag:5,marks:[...GesturesDemo.initial,...(duplicate?GesturesDemo.control:[])]});
}
function loadText(raw,settings){
  install({format:'gesture/v1',raw,settings,lag:0,marks:[]});
}
function rename(value){
  const aliases=session.aliases.slice();
  aliases[selected]=value;
  Gesture.renamed(data,aliases);
  session.aliases=aliases;
  update();
}
$('demo').onclick=()=>run(()=>demo(false));
$('duplicate').onclick=()=>run(()=>demo(true));
$('control').onclick=()=>run(()=>mark(session.marks.concat(GesturesDemo.control)));
$('lag').onchange=()=>run(()=>{
  const v=$('lag').valueAsNumber;
  if(!Number.isInteger(v)||v<0||v>20){
    $('lag').value=session.lag;
    throw Error('请输入 0 到 20 的整数');
  }
  session.lag=v;update();
});
$('add').onclick=()=>run(()=>mark([...session.marks,{from:$('from').valueAsNumber,to:$('to').valueAsNumber,label:$('label').value}]));
$('clear').onclick=()=>run(()=>{mark([]);$('label').value='rest'});
$('confirm').onclick=()=>run(()=>{
  const value=$('name').value.trim();
  if(!value)throw Error('请输入名称');
  rename(value);
});
$('forget').onclick=()=>run(()=>rename(''));
$('raw').oninput=updateDraft;
for(const id of ['sep','header','skip'])$(id).onchange=updateDraft;
$('discard').onclick=()=>run(restoreInputs);
$('paste').onclick=()=>$('options').hidden=!$('options').hidden;
$('apply').onclick=()=>run(()=>loadText($('raw').value,prefs()));
$('open').onclick=()=>$('file').click();
$('openSession').onclick=()=>$('resume').click();
onFile('file',5000000,raw=>{
  const settings=prefs();
  if(raw.split(/\r?\n/,1)[0].includes('\t'))settings.separator='\t';
  loadText(raw,settings);
});
onFile('resume',14000000,raw=>install(JSON.parse(raw)));
$('save').onclick=()=>run(()=>save('channels.csv','\uFEFF'+Gesture.exportCsv(data,session.aliases)));
$('scores').onclick=()=>run(()=>{
  const {ranked,candidates}=Gesture.rank(data,session.marks,session.lag);
  const rows=[['column','field','alias','abs_r','signed_r','lag_rows','candidate','constant']];
  for(const r of ranked)rows.push([r.j+1,data.names[r.j],session.aliases[r.j],r.score,r.constant?'':r.r,r.constant?'':r.lag,+candidates.includes(r),+r.constant]);
  save('scores.csv','\uFEFF'+CSV.stringify(rows));
});
$('session').onclick=()=>save('gesture.json',JSON.stringify(session,null,2));
bindBrush($('signals'),(a,b)=>{
  const row=x=>Math.min(data.rows.length,Math.floor(x*data.rows.length)+1);
  $('from').value=row(a);$('to').value=row(b);
});
demo(false);
new ResizeObserver(draw).observe($('chart'));
