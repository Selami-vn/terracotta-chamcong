/* Kiểm thử quy tắc chấm công: chạy `node tests/checkout-rules.test.cjs [đường dẫn rules.json]` */
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {make}=require('./rules-engine.js');
const rulesPath=process.argv[2]||path.join(__dirname,'../firebase/database.rules.json');
const E=make(JSON.parse(fs.readFileSync(rulesPath,'utf8')));
const NOW=Date.UTC(2027,0,1,8,0,0),H=3600e3;
const base=()=>({
  uids:{UA:'sA',UB:'sB',UQ:'sQ',UK:'sK'},
  staff:{
    sA:{name:'NV A',role:'staff',active:true,type:'TV',dept:'Nhà hàng',rate:40000},
    sB:{name:'NV B',role:'staff',active:true,type:'TV',dept:'Nhà hàng',rate:40000},
    sK:{name:'NV khoá',role:'staff',active:false,type:'TV',dept:'Nhà hàng',rate:40000},
    sQ:{name:'QL Vy',role:'hr',active:true,dept:'Nhân sự'}},
  perms:{hr:{att_v:true,att_e:true,att_a:true,rqs_e:true}},
  shifts:{
    s1:{userId:'sA',inAt:NOW-6*H,rate:40000,dept:'Nhà hàng',workType:'TV',payVersion:2,pin:true,sk:'6-14'}},
});
const out=(id)=>({['shifts/'+id+'/outAt']:{'.sv':'timestamp'},['shifts/'+id+'/pout']:true,['shiftPhoto/'+id+'/out']:'data:img'});
const res=[];const T=(name,r,expect)=>{const ok=r.ok===expect;res.push([ok?'✓':'✗',name,r.ok?'CHO PHÉP':'TỪ CHỐI '+JSON.stringify(r.denied)]);if(!ok)process.exitCode=1};
const uidOf={A:{uid:'UA'},B:{uid:'UB'},Q:{uid:'UQ'},K:{uid:'UK'}};
// 1. check out bình thường
T('NV check out ca của mình',E.write(base(),out('s1'),uidOf.A,NOW),true);
T('NV khác check out hộ',E.write(base(),out('s1'),uidOf.B,NOW),false);
T('NV đã khoá check out',E.write({...base(),shifts:{s1:{...base().shifts.s1,userId:'sK'}}},out('s1'),uidOf.K,NOW),false);
// 2. quản lý sửa ca đang làm (đổi tiền công) rồi NV check out — lỗi ngày 01/01/2027
const edited={...base().shifts.s1,rate:60000,editedBy:'QL Vy',editedAt:NOW-2*H,editNote:'Làm ngày lễ',allowOver:false,pout:false,hist:[{by:'QL Vy',at:NOW-2*H,note:'Làm ngày lễ'}]};
T('QL sửa ca đang làm (đổi tiền công)',E.write(base(),{'shifts/s1':{...edited,pout:undefined}},uidOf.Q,NOW-2*H),true);
T('NV check out sau khi QL sửa (dữ liệu cũ pout=false)',E.write({...base(),shifts:{s1:edited}},out('s1'),uidOf.A,NOW),true);
const editedNew={...edited};delete editedNew.pout;
T('NV check out sau khi QL sửa (bản mới không ghi pout)',E.write({...base(),shifts:{s1:editedNew}},out('s1'),uidOf.A,NOW),true);
T('NV sửa lại ảnh/giờ ra lần 2',E.write({...base(),shifts:{s1:{...editedNew,outAt:NOW-H,pout:true}}},out('s1'),uidOf.A,NOW),false);
T('NV tự đặt giờ ra tuỳ ý (không phải giờ máy chủ)',E.write(base(),{...out('s1'),'shifts/s1/outAt':NOW-5*H},uidOf.A,NOW),false);
T('NV tự đổi tiền công',E.write(base(),{'shifts/s1/rate':99999},uidOf.A,NOW),false);
// 3. báo lỗi kèm bằng chứng
const rq=(extra={})=>({userId:'sA',type:'shift',support:true,category:'Check out',note:'x',status:'pending',createdAt:'2027-01-01T08:00:00Z',evid:{kind:'out',at:{'.sv':'timestamp'},shiftId:'s1',geo:{lat:1,lng:2}},...extra});
T('NV gửi báo lỗi kèm ảnh + giờ máy chủ',E.write(base(),{'requests/r1':rq(),'requestPhoto/r1':'data:img'},uidOf.A,NOW),true);
T('NV gửi báo lỗi tự điền giờ (không phải giờ máy chủ)',E.write(base(),{'requests/r1':rq({evid:{kind:'out',at:NOW-3*H,shiftId:'s1'}}),'requestPhoto/r1':'data:img'},uidOf.A,NOW),false);
T('NV gửi ảnh vào báo lỗi của người khác',E.write({...base(),requests:{r9:{...rq(),userId:'sB',evid:{kind:'out',at:NOW-H}}}},{'requestPhoto/r9':'data:img'},uidOf.A,NOW),false);
const withReq={...base(),requests:{r1:{...rq(),evid:{kind:'out',at:NOW-H,shiftId:'s1'}}},requestPhoto:{r1:'data:img'}};
T('NV thay ảnh báo lỗi đã gửi',E.write(withReq,{'requestPhoto/r1':'data:khac'},uidOf.A,NOW),false);
T('QL xử lý báo lỗi (giữ nguyên giờ máy chủ)',E.write(withReq,{'requests/r1':{...withReq.requests.r1,status:'approved',decidedBy:'QL Vy'}},uidOf.Q,NOW),true);
T('QL sửa giờ máy chủ của bằng chứng',E.write(withReq,{'requests/r1/evid/at':NOW-5*H},uidOf.Q,NOW),false);
T('QL ghi giờ ra theo bằng chứng (ảnh thành ảnh check out)',E.write(withReq,{'shifts/s1':{...base().shifts.s1,outAt:NOW-H,pout:true,outGeo:{lat:1,lng:2}},'shiftPhoto/s1/out':'data:img'},uidOf.Q,NOW),true);
T('NV gửi báo lỗi thường (không bằng chứng)',E.write(base(),{'requests/r2':{userId:'sA',type:'shift',support:true,category:'Khác',note:'x',status:'pending',createdAt:'x'}},uidOf.A,NOW),true);
T('NV gửi báo lỗi Check out không ảnh, không người xác nhận (app cũ)',E.write(base(),{'requests/r3':{userId:'sA',type:'shift',support:true,category:'Check out',note:'Tôi chưa lưu được Check out.',status:'pending',createdAt:'x'}},uidOf.A,NOW),false);
T('NV gửi báo lỗi Check out khai giờ + người xác nhận',E.write(base(),{'requests/r3':{userId:'sA',type:'shift',support:true,category:'Check out',note:'x',status:'pending',createdAt:'x',shiftId:'s1',confirm:{why:'late',real:'2027-01-01T05:00:00Z',who:'Chị Vy'}}},uidOf.A,NOW),true);
T('NV gửi báo lỗi Check out với tên xác nhận trống',E.write(base(),{'requests/r3':{userId:'sA',type:'shift',support:true,category:'Check out',note:'x',status:'pending',createdAt:'x',confirm:{why:'late',real:'2027-01-01T05:00:00Z',who:''}}},uidOf.A,NOW),false);
const legacy={...base(),requests:{r4:{userId:'sA',type:'shift',support:true,category:'Check out',note:'x',status:'pending',createdAt:'x'}}};
T('QL yêu cầu bổ sung cho báo lỗi cũ không ảnh',E.write(legacy,{'requests/r4':{...legacy.requests.r4,status:'rejected',askMore:true,decidedBy:'QL Vy'}},uidOf.Q,NOW),true);
T('NV huỷ báo lỗi đang chờ + xoá ảnh',E.write(withReq,{'requests/r1':null,'requestPhoto/r1':null},uidOf.A,NOW),true);
// 4. giờ về thực tế khi QL đã chốt giờ ra
const closed={...base(),shifts:{s1:{...editedNew,outAt:NOW-2*H}}};
const real=()=>({'shifts/s1/realOut':{at:{'.sv':'timestamp'},geo:{lat:1,lng:2}},'shiftPhoto/s1/real':'data:img'});
T('NV ghi giờ về thực tế sau khi QL chốt giờ ra',E.write(closed,real(),uidOf.A,NOW),true);
T('NV ghi giờ về thực tế lần 2',E.write({...closed,shifts:{s1:{...closed.shifts.s1,realOut:{at:NOW-H}}},shiftPhoto:{s1:{real:'x'}}},real(),uidOf.A,NOW),false);
T('NV ghi giờ về thực tế khi ca chưa có giờ ra',E.write(base(),real(),uidOf.A,NOW),false);
T('NV ghi giờ về thực tế khi đã tự check out',E.write({...base(),shifts:{s1:{...base().shifts.s1,outAt:NOW-H,pout:true}}},real(),uidOf.A,NOW),false);
T('NV ghi giờ về thực tế sau 16 giờ',E.write({...closed,shifts:{s1:{...closed.shifts.s1,inAt:NOW-17*H}}},real(),uidOf.A,NOW),false);
T('NV tự điền giờ về thực tế',E.write(closed,{...real(),'shifts/s1/realOut':{at:NOW-5*H}},uidOf.A,NOW),false);
T('NV khác ghi giờ về thực tế hộ',E.write(closed,real(),uidOf.B,NOW),false);
T('NV ghi giờ về thực tế không giúp đổi giờ ra',E.write(closed,{...real(),'shifts/s1/outAt':NOW},uidOf.A,NOW),false);
T('QL sửa ca có giờ về thực tế (giữ nguyên)',E.write({...closed,shifts:{s1:{...closed.shifts.s1,realOut:{at:NOW-H}}}},{'shifts/s1':{...closed.shifts.s1,realOut:{at:NOW-H},outAt:NOW-90*60e3}},uidOf.Q,NOW),true);
for(const [a,b,c] of res)console.log(a,b,'→',c);
console.log(process.exitCode?'CÓ LỖI':'TẤT CẢ ĐÚNG ('+res.length+' trường hợp) · '+path.basename(rulesPath));
