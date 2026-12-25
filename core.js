'use strict';
const Gesture=(()=>{
  const csv=typeof module==='undefined'?CSV:require('./csv');
  const labels=['rest','positive','negative','control'];
  const signals=[0,1,-1,0];

  function parse(text,settings){
    const {separator,header,skipFirst}=settings;
    if(![',',';','\t'].includes(separator)||typeof header!=='boolean'||typeof skipFirst!=='boolean')
      throw Error('CSV 参数不合法');
    if(typeof text!=='string'||text.length>5000000)throw Error('数据须为 500 万字符以内的文本');
    let breaks=0;
    for(const ch of text)if((ch==='\r'||ch==='\n')&&++breaks>40002)throw Error('行数超出限制');
    const rows=csv.parse(text,separator);
    const width=rows[0].length;
    const names=header?rows.shift():Array.from({length:width},(_,i)=>'ch'+(i+1));
    if(width<=Number(skipFirst)||width>32||rows.length<6||rows.length>20000)
      throw Error('需要 6–20000 行数据，至多 32 列，至少一个待分析通道');
    if(new Set(names).size!==width||names.some(s=>!s||s.length>64))
      throw Error('列名须唯一，长度为 1–64 个字符');
    const columns=names.map(()=>new Float64Array(rows.length));
    rows.forEach((row,i)=>row.forEach((v,j)=>{
      const value=Number(v);
      if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v)||!Number.isFinite(value)||Math.abs(value)>1e30)
        throw Error('数据第 '+(i+1)+' 行，第 '+(j+1)+' 列需要有效数字，绝对值不超过 1e30');
      if(value===0&&/[1-9]/.test(v.split(/[eE]/,1)[0]))
        throw Error('数据第 '+(i+1)+' 行，第 '+(j+1)+' 列的非零数值太小，请先换算单位');
      columns[j][i]=value;
    }));
    return {names,columns,rows,skipFirst};
  }

  function validWindows(windows,n){
    if(!Array.isArray(windows)||windows.length>64)throw Error('标注不能超过 64 段');
    const ordered=windows.slice().sort((a,b)=>a.from-b.from);
    let last=0;
    for(const {from,to,label} of ordered){
      if(!labels.includes(label)||!Number.isInteger(from)||!Number.isInteger(to)||from<1||to>n||to-from<2)
        throw Error('标注范围超出数据或少于 3 行，类别须有效');
      if(from<=last)throw Error('标注区间不能重叠，请先移除旧标注');
      last=to;
    }
    return ordered;
  }

  // One unit of weight per marked window, regardless of its sample count.
  // All lag candidates see the same input template, including the tail.
  function rank(data,windows,maxLag){
    const n=data.rows.length;
    if(!Number.isInteger(maxLag)||maxLag<0||maxLag>20)throw Error('最大滞后须为 0–20 行整数');
    const marks=validWindows(windows,n);
    if(!marks.some(w=>w.label==='rest')||!marks.some(w=>['positive','negative'].includes(w.label)))
      throw Error('至少标一段静止和一段正向或反向动作');
    const cuts=marks.map(w=>({
      start:w.from-1,end:Math.min(w.to,n-maxLag),v:signals[labels.indexOf(w.label)]
    }));
    if(cuts.some(w=>w.end-w.start<3))throw Error('末段无法覆盖滞后范围。请缩小滞后或提前结束标注');
    const mean=cuts.reduce((s,w)=>s+w.v,0)/cuts.length;
    const energy=cuts.reduce((s,w)=>s+(w.v-mean)**2,0);
    const ranked=[];
    for(let j=+data.skipFirst;j<data.columns.length;j++){
      const col=data.columns[j];
      let best={j,r:0,score:0,lag:0,constant:true};
      for(let lag=0;lag<=maxLag;lag++){
        const anchor=col[cuts[0].start+lag];
        // Pearson correlation is scale invariant. Normalize *before* squaring;
        // an unmarked outlier must not shrink this lag's signal to zero.
        let scale=0;
        for(const w of cuts){
          for(let i=w.start;i<w.end;i++)scale=Math.max(scale,Math.abs(col[i+lag]-anchor));
        }
        if(scale===0)continue;
        let yMean=0;
        const offsets=[];
        for(const w of cuts){
          let s=0;
          for(let i=w.start;i<w.end;i++)s+=(col[i+lag]-anchor)/scale;
          const avg=s/(w.end-w.start);
          offsets.push(avg);yMean+=avg;
        }
        yMean/=cuts.length;
        let cov=0,variance=0;
        cuts.forEach((w,i)=>{
          cov+=(offsets[i]-yMean)*(w.v-mean);
          let sum=0;
          for(let k=w.start;k<w.end;k++)sum+=((col[k+lag]-anchor)/scale-yMean)**2;
          variance+=sum/(w.end-w.start);
        });
        if(variance===0)continue;
        const r=Math.max(-1,Math.min(1,cov/Math.sqrt(energy*variance)));
        if(best.constant||Math.abs(r)>best.score+1e-12)best={j,r,lag,score:Math.abs(r),constant:false};
      }
      ranked.push(best);
    }
    ranked.sort((a,b)=>b.score-a.score||a.j-b.j);
    const candidates=ranked.filter(r=>r.score>=0.80&&ranked[0].score-r.score<=0.025);
    return {ranked,candidates};
  }

  function renamed(data,aliases){
    if(!Array.isArray(aliases)||aliases.length!==data.names.length)throw Error('命名表与列数不匹配');
    const names=aliases.map((v,i)=>{
      if(typeof v!=='string'||v.length>48||v&&(!v.trim()||/^[\s=+@-]|[\r\n]/.test(v)))throw Error('新名字无效，请用 1–48 个字符并避开公式前缀');
      return v.trim()||data.names[i];
    });
    if(new Set(names.map(s=>/^[=+@-]/.test(s)?"'"+s:s)).size!==names.length)throw Error('重命名后列名重复');
    return names;
  }
  function exportCsv(data,aliases){
    const names=renamed(data,aliases);
    return csv.stringify([names])+'\r\n'+data.rows.map(r=>r.join(',')).join('\r\n');
  }
  function hasDraft(session,text,options){
    const {raw,settings}=session;
    if(['header','skipFirst','separator'].some(k=>settings[k]!==options[k]))return true;
    // Textarea values normalize CRLF/CR. Preserve the exact imported raw text for JSON.
    return text!==raw && text!==raw.replace(/\r\n?/g,'\n');
  }
  return {parse,rank,validWindows,renamed,exportCsv,labels,hasDraft};
})();
if(typeof module!=='undefined')module.exports=Gesture;
