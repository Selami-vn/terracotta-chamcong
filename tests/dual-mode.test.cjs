const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/init\(\)\.catch\(e=>\{console\.error\(e\);\$\('#app'\).*?\}\);/,'');
const elems={};
const mockElem=()=>({innerHTML:'',style:{},dataset:{},textContent:'',value:'',checked:false,hidden:false,classList:{toggle(){},add(){},remove(){}},addEventListener(){},querySelectorAll(){return[]},querySelector(k){return elems[k]||(elems[k]=mockElem())},appendChild(){},remove(){},click(){}});
const ctx=vm.createContext({firebase:{database:{ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}},console,Date,Math,JSON,Object,Array,Set,Number,String,Promise,Intl,URL,setTimeout:()=>{},clearTimeout:()=>{},setInterval:()=>{},clearInterval:()=>{},alert:m=>{throw Error(m)},document:{querySelector(k){return elems[k]||(elems[k]=mockElem())},addEventListener(){},createElement(){return mockElem()},body:mockElem()},window:{addEventListener(){}},navigator:{},location:{protocol:'file:'}});
vm.runInContext(js,ctx);
const r=vm.runInContext(`
(async()=>{
const legacy={id:'x',name:'Sinh viên thử',phone:'0900000001',role:'staff',active:true,type:'TV',dept:'Nhà hàng',rate:40000};
const legacyRoom={id:'y',name:'Khoán cũ',phone:'0900000002',role:'staff',active:true,type:'KH',dept:'Buồng phòng',rate:100000};
const dual={...legacy,workModes:{hour:{type:'TV',dept:'Nhà hàng',rate:40000},room:{dept:'Buồng phòng',rate:45000}}};
const admin={id:'admin',name:'Admin',role:'admin',active:true,dept:'Kế toán'};
const users=[dual,legacyRoom,admin],shifts=[],writes=[];
let current=new Date(today()+'T07:00:00').getTime();
DB.all=async k=>k==='users'?users:k==='shifts'?shifts:[];
DB.mine=async k=>k==='shifts'?shifts.filter(x=>x.userId===ME.id):[];
DB.get=async(k,id)=>k==='users'?users.find(x=>x.id===id):shifts.find(x=>x.id===id);
DB.put=async(k,s)=>{const i=shifts.findIndex(x=>x.id===s.id);if(i>=0)shifts[i]=s;writes.push({k,s})};
function patch(up){for(const [path,v] of Object.entries(up)){const [k,id,f]=path.split('/');if(k!=='shifts')continue;const conv=q=>q&&q['.sv']==='timestamp'?current:q;if(!f){const obj=Object.fromEntries(Object.entries(v).map(([key,val])=>[key,conv(val)]));shifts.push(fromShift(id,obj))}else{const row=shifts.find(s=>s.id===id);row[f]=f==='outAt'?isoT(conv(v)):v}}}
fbDb={ref(path){return {push(){return {key:'s'+(shifts.length+1)}},update:async up=>patch(up),set:async v=>patch({[path]:v}),get:async()=>({val:()=>{if(path?.startsWith('shifts/')){const s=shifts.find(s=>s.id===path.split('/')[1]);return s?toShift(s):null}return null}})}}};

ME=dual;applyShifts();applyDepts();S.geoOn=false;
const home=staffHome([],[]),legacyMode=workModes(legacy),oldRoomMode=workModes(legacyRoom);
const h=await fbCheckIn('test',null,'7-14',false);
let locked=false;try{await fbCheckIn('test',null,null,true)}catch(e){locked=e.message.includes('đang trong ca')}
const during=staffHome(shifts,[]);
current=new Date(today()+'T12:00:00').getTime();const hOut=await fbCheckOut(h,'test',null,null);
current=new Date(today()+'T12:01:00').getTime();const k=await fbCheckIn('test',null,null,true);
current=new Date(today()+'T15:00:00').getTime();const kOut=await fbCheckOut(k,'test',null,['3001','3002']);
STAB='pay';const pending=staffPay(shifts,[]);
ME=admin;shifts[1].khOk={by:'QA',at:new Date().toISOString()};await recalcKhDay(today());
ME=dual;const confirmed=staffPay(shifts,[]);
const kh=computeKhoan(shifts,Object.fromEntries(users.map(u=>[u.id,u])),today(),today());
const beforeRateChange=shiftMoney(shifts[0])+kh.money;dual.workModes.room.rate=100000;dual.workModes.hour.rate=50000;
const afterRateChange=shiftMoney(shifts[0])+computeKhoan(shifts,Object.fromEntries(users.map(u=>[u.id,u])),today(),today()).money;
ME=legacyRoom;const oldHome=staffHome([],[]);
ME=legacy;const oldHourHome=staffHome([],[]);
ME=admin;await tabCombinedPay();const combined=$('#tabBody').innerHTML;
return {home,during,pending,confirmed,combined,locked,shifts,khMoney:kh.money,beforeRateChange,afterRateChange,active:activeCount(users),legacyMode,oldRoomMode,oldHome,oldHourHome}
})()
`,ctx);


r.then(x=>{
 assert(x.home.includes('data-mode="hour"'));assert(x.home.includes('data-mode="room"'));
 assert(x.during.includes('data-act="checkout"'));assert(!x.during.includes('data-mode="room"'));
 assert(x.locked); assert(x.pending.includes('200.000đ'));assert(x.pending.includes('2 phòng chờ xác nhận'));
 assert(x.confirmed.includes('290.000đ'));assert(x.confirmed.includes('90.000đ'));assert(x.confirmed.includes('200.000đ'));
 assert.equal(x.shifts.length,2);assert.equal(x.shifts[0].userId,x.shifts[1].userId);assert.equal(x.shifts[0].rate,40000);assert.equal(x.shifts[1].rate,45000);
 assert.equal(x.khMoney,90000);assert.equal(x.beforeRateChange,290000);assert.equal(x.afterRateChange,290000);
 assert(x.combined.includes('290.000'));assert.equal(x.active,3);
 assert(x.legacyMode.hour&&!x.legacyMode.room);assert(x.oldRoomMode.room&&!x.oldRoomMode.hour);
 assert(!x.oldHome.includes('data-mode=')&&!x.oldHourHome.includes('data-mode='));
 console.log('PASS: 2 modes, both rates, same ID, checkout required, unconfirmed rooms excluded, 5 hours × 40,000 + 2 rooms × 45,000 = 290,000, historical rate retained, combined payroll, legacy single-mode, unique account count.');
}).catch(e=>{console.error(e);process.exit(1)})
