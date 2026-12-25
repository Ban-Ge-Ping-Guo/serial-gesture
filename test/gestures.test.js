const test=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core'),demo=require('../sample');
const prefs={header:true,skipFirst:true,separator:','};
const {initial,control,signal}=demo;
const data=g.parse(signal(),prefs);
test('keep two candidates and isolate the target with controls',()=>{
 const a=g.rank(data,initial,5),b=g.rank(data,[...initial,...control],5);
 assert.deepEqual(a.candidates.map(r=>r.j),[2,6]);
 assert.equal(a.candidates[0].lag,2);
 assert.deepEqual(b.candidates.map(r=>r.j),[2]);
 assert.ok(b.ranked.find(r=>r.j===4).constant);
});
test('a duplicate cannot be broken by unrelated controls',()=>{
 const result=g.rank(g.parse(signal(true),prefs),initial.concat(control),5);
 assert.deepEqual(result.candidates.map(r=>r.j),[2,7]);
});
test('inversion and scaling, headerless TSV',()=>{
 const alt=g.parse(data.rows.map(r=>[r[0],80-Number(r[2])*5].join('\t')).join('\n'),{header:false,skipFirst:true,separator:'\t'});
 assert.ok(g.rank(alt,initial,4).ranked[0].r<-.999);
});
test('reject missing values, inconsistent widths and invalid windows',()=>{
 for(const text of [signal().replace('2046',''),signal().replace('2046','NaN'),signal()+'\n1,2'])
  assert.throws(()=>g.parse(text,prefs));
 for(const marks of [[],[initial[0]],initial.concat(initial),[{from:0,to:9,label:'rest'}],initial.concat([{from:156,to:160,label:'control'}])])
  assert.throws(()=>g.rank(data,marks,5));
});
test('preserve numeric lexemes, check alias collisions and escape headers',()=>{
 const aliases=data.names.map(()=> '');
 aliases[1]='ch3';
 assert.throws(()=>g.exportCsv(data,aliases));
 aliases[1]='temperature,1';
 const out=g.exportCsv(data,aliases);
 assert.deepEqual(g.parse(out,prefs).rows,data.rows);
 assert.match(out,/"temperature,1"/);
 aliases[1]='=SUM()';assert.throws(()=>g.exportCsv(data,aliases));
});
test('no automatic nomination for constant data',()=>{
 const d=g.parse('a\n0\n0\n0\n0\n0\n0',{...prefs,skipFirst:false});
 assert.equal(g.rank(d,[{from:1,to:3,label:'rest'},{from:4,to:6,label:'positive'}],0).candidates.length,0);
});
test('flat marked windows with an unmarked offset stay constant',()=>{
 const d=g.parse('a\n7\n0.1\n0.1\n0.1\n0.1\n0.1\n0.1',{...prefs,skipFirst:false});
 const s=g.rank(d,[{from:2,to:4,label:'rest'},{from:5,to:7,label:'positive'}],0);
 assert.equal(s.ranked[0].constant,true);
});
test('normalizing formula-like column names cannot create a collision',()=>{
 const d=g.parse("=x,'=x\n1,2\n1,2\n1,2\n1,2\n1,2\n1,2",prefs);
 assert.throws(()=>g.exportCsv(d,['','']));
});
