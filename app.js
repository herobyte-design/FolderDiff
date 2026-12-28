'use strict';
const $=id=>document.getElementById(id);
const sides=['a','b'],limit=100;
let source={},selecting,rows=[],filtered=[],page=0,filter='Differences',busy=false,stop=false;
const message=text=>$('status').textContent=text;
function bytes(n){
  if(n===null)return '—';
  const i=Math.min(4,Math.floor(Math.log(Math.max(1,n))/Math.log(1024)));
  return (n/1024**i).toFixed(i?2:0)+' '+['B','KiB','MiB','GiB','TiB'][i];
}
function refresh(){
  $('results').hidden=true;
  rows=[];filtered=[];$('body').replaceChildren();
  for(const id of sides){
    const folder=source[id];
    $(id).querySelector('b').textContent=folder?.name??(id==='a'?'Choose original folder':'Choose backup folder');
    $(id).querySelector('span').textContent=folder?folder.files.size+' files · '+bytes(folder.size)+' · Replace':'Select folder +';
  }
  $('start').disabled=!(source.a&&source.b);
  message($('start').disabled?'Choose the other folder to continue.':'Ready to compare. Only selected files will be read.');
}
function folder(name,files){
  return {name,files,size:[...files.values()].reduce((s,f)=>s+f.size,0)};
}
for(const id of sides)$(id).onclick=()=>{
  selecting=id;$('picker').value='';$('picker').click();
};
$('picker').onchange=e=>{
  const files=e.target.files;
  if(!files.length)return message('Select a folder with at least one file.');
  try {
    source[selecting]=folder(files[0].webkitRelativePath.split('/')[0],Diff.index(files));
    refresh();
  }catch(err){message(err.message)}
};
$('swap').onclick=()=>{[source.a,source.b]=[source.b,source.a];refresh()};
$('moves').onchange=refresh;
$('demo').onclick=()=>{
  const make=(name,items)=>folder(name,new Map(items.map(([path,data])=>[path,new Blob([data])])));
  source.a=make('Example · Original',[['docs/brief.txt','shoot on Monday'],['music/theme.wav','123456'],['photos/cover.jpg','1234'],['notes.txt','hello']]);
  source.b=make('Example · Backup',[['docs/brief.txt','shoot on Sunday'],['audio/theme.wav','123456'],['notes.txt','hello'],['draft.txt','xyz']]);
  refresh();return run();
};
async function run(){
  if(busy){stop=true;return}
  busy=true;stop=false;
  const inputs=[...sides,'swap','demo','moves'];
  inputs.forEach(id=>$(id).disabled=true);
  $('start').textContent='Cancel';
  $('results').hidden=true;
  $('progress').hidden=false;$('progress').value=0;
  message('Comparing…');
  try {
    rows=await Diff.compare(source.a.files,source.b.files,{
      moves:$('moves').checked,
      check(){if(stop)throw Error('Comparison cancelled.')},
      progress(n,total){if(n%20===0||n===total){
        $('progress').value=n/total;
        message('Checked '+n+' of '+total+' source files');
      }}
    });
    const diff=rows.filter(r=>r.status!=='Identical').length;
    const errors=rows.filter(r=>r.status==='Unreadable').length;
    message(errors?errors+' unreadable pairs. Re-select both folders and retry.':'Finished comparing the selected files.');
    $('summary').textContent=diff?diff+' paths to review':'All selected files match';
    $('results').hidden=false;
    $('query').value='';
    filter=diff?'Differences':'All';
    tabs();search();
  }catch(err){message(err.message)}
  finally{
    busy=false;$('progress').hidden=true;
    $('start').textContent='Compare folders →';
    inputs.forEach(id=>$(id).disabled=false);
  }
}
$('start').onclick=run;
function matches(r,key){
  return key==='All'||(key==='Differences'?r.status!=='Identical':r.status===key);
}
function tabs(){
  $('tabs').replaceChildren();
  for(const key of ['Differences','Missing','Changed','Moved','Extra','Unreadable','Identical','All']){
    const count=rows.filter(r=>matches(r,key)).length;
    if(!count)continue;
    const button=document.createElement('button');
    button.textContent=key+'  '+count;
    button.setAttribute('aria-pressed',String(filter===key));
    button.onclick=()=>{filter=key;tabs();search()};
    $('tabs').append(button);
  }
}
function search(){
  const term=$('query').value.trim().toLowerCase();
  filtered=rows.filter(r=>matches(r,filter)&&(r.left+'\n'+r.right).toLowerCase().includes(term));
  page=0;draw();
}
$('query').oninput=search;
function draw(){
  $('count').textContent=filtered.length+' of '+rows.length+' rows';
  $('export').disabled=!filtered.length;
  $('export').textContent='↓ Export '+filtered.length+' rows to CSV';
  $('body').replaceChildren();
  for(const r of filtered.slice(page*limit,(page+1)*limit)){
    const tr=document.createElement('tr');
    for(const text of [r.status,r.left||'—',r.right||'—',bytes(r.before),bytes(r.after)]){
      const td=document.createElement('td');td.textContent=text;tr.append(td);
    }
    tr.firstChild.className=r.status;
    $('body').append(tr);
  }
  $('page').textContent=filtered.length?'Page '+(page+1)+' of '+Math.ceil(filtered.length/limit):'No matches';
  $('prev').disabled=!page;$('next').disabled=(page+1)*limit>=filtered.length;
}
$('prev').onclick=()=>{page--;draw()};
$('next').onclick=()=>{page++;draw()};
$('export').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',Diff.csv(filtered)],{type:'text/csv;charset=utf-8'}));
  link.download='folder-diff.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
