const test=require('node:test');
const assert=require('node:assert/strict');
const Diff=require('./compare.js');
const files=obj=>new Map(Object.entries(obj).map(([p,s])=>[p,new Blob([s])]));
test('same size change, missing, extra, zero and identical',async()=>{
  const rows=await Diff.compare(files({a:'hi',b:'',c:'ok',d:'123'}),files({a:'ho',b:'',c:'ok',e:'1'}));
  assert.deepEqual(rows.map(r=>r.status),['Changed','Identical','Identical','Missing','Extra']);
});
test('moves require unique size and byte equality',async()=>{
  const a=files({a:'hi',b:'a',c:'x',d:'123'});
  const b=files({e:'hi',f:'a',g:'124'});
  const rows=await Diff.compare(a,b);
  assert.deepEqual(rows.map(r=>r.status),['Moved','Missing','Missing','Missing','Extra','Extra']);
  assert.equal(rows[0].right,'e');
  assert.ok(!(await Diff.compare(a,b,{moves:false})).some(r=>r.status==='Moved'));
});
test('checks beyond first chunk',async()=>{
  const pad=new Uint8Array(2097152);
  assert.equal(await Diff.equal(new Blob([pad,'A']),new Blob([pad,'B'])),false);
});
test('cancellation is not a mismatch',async()=>{
  await assert.rejects(Diff.compare(files({a:'X'}),files({a:'X'}),{check(){throw Error('stop')}}),/stop/);
});
test('failed read',async()=>{
  const bad=new Map([['a',{size:1,slice(){throw Error('read')}}]]);
  assert.equal((await Diff.compare(bad,files({a:'b'})))[0].status,'Unreadable');
});
test('relative paths and CSV quoting',()=>{
  const file={webkitRelativePath:'archive/sub/one'};
  assert.equal(Diff.index([file]).get('sub/one'),file);
  assert.ok(Diff.csv([{status:'Extra',right:'=1,"test"'}]).includes("'=1,\"\"test\"\""));
});
