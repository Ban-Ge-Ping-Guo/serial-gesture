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

test('tiny nonzero channels remain correlated at either polarity, even with an unmarked outlier',()=>{
  const windows=[{from:2,to:4,label:'rest'},{from:5,to:7,label:'positive'}];
  for(const signal of [1e-162,1e-200,-1e-200,Number.MIN_VALUE]){
    const raw=['x',1e30,0,0,0,signal,signal,signal].join('\n');
    const data=g.parse(raw,{...prefs,skipFirst:false});
    const {ranked,candidates}=g.rank(data,windows,0);
    assert.equal(ranked[0].constant,false);
    assert.equal(ranked[0].r,Math.sign(signal));
    assert.equal(candidates.length,1);
  }
});
test('reject decimal underflow without rejecting genuine zero',()=>{
  const raw='x\n0\n0\n0\n1\n1\n';
  assert.throws(()=>g.parse(raw+'1e-1000',{...prefs,skipFirst:false}));
  assert.equal(g.parse(raw+'-0.00e-1000',{...prefs,skipFirst:false}).columns[0][5],-0);
});
test('an edited text or any changed import option is a draft until applied or reverted',()=>{
  const raw='t,x\r\n0,3\r1,4\r\n';
  const normalized='t,x\n0,3\n1,4\n';
  const session={raw,settings:prefs};
  assert.equal(g.hasDraft(session,normalized,prefs),false);
  assert.equal(g.hasDraft(session,normalized+'2,5',prefs),true);
  for(const settings of [{separator:';'}, {header:false}, {skipFirst:false}]){
    assert.equal(g.hasDraft(session,normalized,{...prefs,...settings}),true);
  }
  assert.equal(g.hasDraft(session,raw,prefs),false);
});
