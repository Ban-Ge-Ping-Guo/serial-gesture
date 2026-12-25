'use strict';
const GesturesDemo=(()=>{
  function signal(duplicate=false){
    const rows=[['ms','ch2','ch3','ch4','ch5','ch6','ch7']];
    if(duplicate)rows[0].push('copy');
    for(let i=0;i<160;i++){
      const k=i-2;
      const x=k>=20&&k<40?1:k>=60&&k<80?-1:0;
      const y=k>=100&&k<120?1:k>=120&&k<140?-1:0;
      const noise=(i*7)%5-2;
      const raw=2048+720*x+noise;
      const line=[i*10,200+i%14,raw,404+noise,1000,1500+700*y,raw+720*y];
      if(duplicate)line.push(raw);
      rows.push(line);
    }
    return rows.map(r=>r.join(',')).join('\n');
  }
  const initial=[
    {from:1,to:20,label:'rest'},{from:21,to:40,label:'positive'},
    {from:41,to:60,label:'rest'},{from:61,to:80,label:'negative'},
    {from:81,to:100,label:'rest'}
  ];
  const control=[{from:101,to:120,label:'control'},{from:121,to:140,label:'control'}];
  return {signal,initial,control};
})();
if(typeof module!=='undefined')module.exports=GesturesDemo;
