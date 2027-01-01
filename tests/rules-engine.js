/* Bộ kiểm tra quy tắc Firebase Realtime Database (rút gọn) để kiểm thử cục bộ.
   Mô phỏng đúng cách máy chủ xét quyền GHI: một lần ghi (set/update nhiều đường dẫn) được phép
   khi mỗi đường dẫn được ghi có ít nhất một .write đúng trên đường từ gốc tới nó, và mọi .validate
   của các nút bị thay đổi đều đúng. Biểu thức lỗi (gọi hàm trên null...) tính là false, như Firebase.
   Dùng được trong Node (require) và trình duyệt (window.RulesEngine). */
(function(g){
  const parts=p=>String(p||'').split('/').filter(Boolean);
  const clone=v=>v==null?null:JSON.parse(JSON.stringify(v));
  const getAt=(t,ps)=>{let n=t;for(const k of ps){if(n==null||typeof n!=='object')return null;n=n[k]}return n===undefined?null:n};
  const prune=o=>{if(o&&typeof o==='object'){for(const k of Object.keys(o)){o[k]=prune(o[k]);if(o[k]==null||(typeof o[k]==='object'&&!Object.keys(o[k]).length))delete o[k]}}return o};
  const setAt=(t,ps,v)=>{if(!ps.length)return clone(v);let n=t;for(const k of ps.slice(0,-1)){if(n[k]==null||typeof n[k]!=='object')n[k]={};n=n[k]}n[ps[ps.length-1]]=clone(v);return t};
  function Snap(tree,ps){
    const v=()=>getAt(tree,ps);
    return {val:()=>{const x=v();return x==null?null:clone(x)},exists:()=>v()!=null,
      child:p=>Snap(tree,ps.concat(parts(p))),parent:()=>Snap(tree,ps.slice(0,-1)),
      hasChild:p=>getAt(tree,ps.concat(parts(p)))!=null,
      hasChildren:a=>{const x=v();if(x==null||typeof x!=='object')return false;return a?a.every(k=>x[k]!=null):Object.keys(x).length>0},
      numChildren:()=>{const x=v();return x&&typeof x==='object'?Object.keys(x).length:0},
      isString:()=>typeof v()==='string',isNumber:()=>typeof v()==='number',isBoolean:()=>typeof v()==='boolean',
      getPriority:()=>null};
  }
  if(!String.prototype.matches)Object.defineProperty(String.prototype,'matches',{value:function(r){return r.test(String(this))},configurable:true});
  if(!String.prototype.beginsWith)Object.defineProperty(String.prototype,'beginsWith',{value:function(s){return String(this).startsWith(s)},configurable:true});
  if(!String.prototype.endsWith2)Object.defineProperty(String.prototype,'contains',{value:function(s){return String(this).includes(s)},configurable:true});
  function evalExpr(expr,env){
    const names=Object.keys(env);
    try{return new Function(...names,'return ('+expr+');')(...names.map(n=>env[n]))===true}catch(e){return false}
  }
  function make(rulesJson){
    const R=(rulesJson.rules||rulesJson);
    /* Tìm nút quy tắc cho một đường dẫn: trả về danh sách [{node, ps (đường dẫn tới nút), vars}] từ gốc */
    function chain(ps){
      const out=[{node:R,ps:[],vars:{}}];let node=R,vars={};
      for(let i=0;i<ps.length;i++){
        const k=ps[i];let next=node&&node[k];let nv=vars;
        if(!next&&node){const w=Object.keys(node).find(x=>x.startsWith('$'));if(w){next=node[w];nv={...vars,[w]:k}}}
        if(!next)break;node=next;vars=nv;out.push({node,ps:ps.slice(0,i+1),vars});
      }
      return out;
    }
    function env(oldT,newT,ps,vars,auth,now){return {auth,now,root:Snap(oldT,[]),data:Snap(oldT,ps),newData:Snap(newT,ps),...vars}}
    /* write: updates = {path: value} (đường dẫn tuyệt đối). auth = {uid} hoặc null. */
    function write(tree,updates,auth,now=Date.now()){
      const oldT=clone(tree)||{};let newT=clone(tree)||{};
      const sv=x=>{if(x&&typeof x==='object'){if(x['.sv']==='timestamp')return now;const o=Array.isArray(x)?[]:{};for(const k in x)o[k]=sv(x[k]);return o}return x};
      for(const [p,v] of Object.entries(updates))newT=setAt(newT,parts(p),sv(v));
      newT=prune(newT)||{};
      const denied=[];
      for(const p of Object.keys(updates)){
        const ps=parts(p),ch=chain(ps);
        const granted=ch.some(c=>c.node['.write']!=null&&(c.node['.write']===true||(typeof c.node['.write']==='string'&&evalExpr(c.node['.write'],env(oldT,newT,c.ps,c.vars,auth,now)))));
        if(!granted){denied.push({path:p,why:'.write'});continue}
        // .validate: các nút trên đường dẫn (đã bị đổi) và mọi nút con của giá trị mới
        const checkValidate=(node,nps,vars)=>{
          if(node&&typeof node['.validate']==='string'){const e=env(oldT,newT,nps,vars,auth,now);if(getAt(newT,nps)!=null&&!evalExpr(node['.validate'],e))denied.push({path:'/'+nps.join('/'),why:'.validate'})}
        };
        for(const c of ch)if(c.ps.length>0)checkValidate(c.node,c.ps,c.vars);
        const last=ch[ch.length-1];if(last.ps.length===ps.length){
          const walk=(node,nps,vars)=>{const v=getAt(newT,nps);if(v==null||typeof v!=='object')return;
            for(const k of Object.keys(v)){let nn=node&&node[k],nv=vars;if(!nn&&node){const w=Object.keys(node).find(x=>x.startsWith('$'));if(w){nn=node[w];nv={...vars,[w]:k}}}
              if(nn){checkValidate(nn,nps.concat(k),nv);walk(nn,nps.concat(k),nv)}}};
          walk(last.node,ps,last.vars);
        }
      }
      return {ok:!denied.length,denied,tree:newT};
    }
    return {write};
  }
  const api={make};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.RulesEngine=api;
})(typeof window!=='undefined'?window:globalThis);
