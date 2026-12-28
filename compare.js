'use strict';
const Diff = (() => {
  const chunk = 2 * 1024 * 1024;
  async function equal(a,b,check=()=>{}) {
    if(a.size!==b.size)return false;
    for(let pos=0;pos<a.size;pos+=chunk) {
      check();
      const [x,y]=await Promise.all([a,b].map(async file=>{
        const bytes=new Uint8Array(await file.slice(pos,pos+chunk).arrayBuffer());
        if(bytes.length!==Math.min(chunk,file.size-pos))throw Error('Incomplete read');
        return bytes;
      }));
      for(let k=0;k<x.length;k++)if(x[k]!==y[k])return false;
    }
    return true;
  }
  function index(files) {
    const map=new Map();
    for(const file of files){
      const full=file.webkitRelativePath;
      if(!full || !full.includes('/'))throw Error('Choose a folder using a browser that supports directory selection.');
      const path=full.slice(full.indexOf('/')+1);
      if(map.has(path))throw Error('Duplicate relative path in selection.');
      map.set(path,file);
    }
    return map;
  }
  function sizes(entries){
    const counts=new Map();
    for(const [path,file] of entries){
      counts.set(file.size,counts.has(file.size)?null:path);
    }
    return counts;
  }
  async function compare(left,right,{check=()=>{},progress=()=>{},moves=true}={}) {
    const missing=[...left].filter(([p])=>!right.has(p));
    const extra=new Map([...right].filter(([p])=>!left.has(p)));
    const oldSizes=sizes(missing),newSizes=sizes(extra);
    const rows=[];
    let done=0;
    for(const [path,file] of left) {
      check();
      const samePath=right.has(path);
      const target=samePath?path:moves && oldSizes.get(file.size)===path && newSizes.get(file.size);
      const other=target && right.get(target);
      let status='Missing', matched=samePath;
      if(other){
        try {
          const identical=await equal(file,other,check);
          if(samePath)status=identical?'Identical':'Changed';
          else if(identical){status='Moved';matched=true;extra.delete(target)}
        } catch(error){
          check();
          status='Unreadable';
          matched=true;
          extra.delete(target);
        }
      }
      rows.push({status,left:path,right:matched?target:'',before:file.size,after:matched?other.size:null});
      progress(++done,left.size);
      if(done%100===0)await new Promise(resolve=>setTimeout(resolve,0));
    }
    check();
    for(const [path,file] of extra)rows.push({status:'Extra',left:'',right:path,before:null,after:file.size});
    return rows;
  }
  function csv(rows){
    function quote(value){
      let s=String(value??'');
      if(/^\s*[=+@-]/.test(s)||/^[\r\n\t]/.test(s))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    }
    return ['Status,Source path,Destination path,Source bytes,Destination bytes',
      ...rows.map(r=>[r.status,r.left,r.right,r.before,r.after].map(quote).join(','))].join('\r\n');
  }
  return {equal,index,compare,csv};
})();
if(typeof module!=='undefined')module.exports=Diff;
