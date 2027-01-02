import asyncio, json, time
from playwright.async_api import async_playwright
BASE='http://localhost:8799/app.html'
IMG=open('/tmp/ui/t_ev.py').read().split("IMG='")[1].split("'")[0]
now=int(time.time()*1000);H=3600*1000
def email(sid):return sid.lower()+'.v1@tc-chamcong.app'
SEED={
 'meta':{'initialized':True},
 'settings':{'geoOn':True,'geoMode':'warn','lat':11.8943,'lng':108.4386,'radius':300,'capOn':True},
 'perms':{'hr':{'att_v':True,'att_e':True,'att_a':True,'rqs_e':True,'pay_v':True,'staff_v':True}},
 'uids':{'UA':'sA','UQ':'sQ'},
 'staff':{
  'sA':{'name':'Nguyễn Hồ Minh Anh','role':'staff','active':True,'type':'TV','dept':'Nhà hàng','rate':40000,'phone':'0900000001','uid':'UA','authV':1},
  'sQ':{'name':'Võ Thị Kim Vy','role':'hr','active':True,'dept':'Nhân sự','phone':'0900000009','uid':'UQ','authV':1,'username':'vy'}},
 'shifts':{'shO':{'userId':'sA','inAt':now-2*H,'rate':40000,'dept':'Nhà hàng','workType':'TV','payVersion':2,'pin':True,'sk':'14-18'}},
 'requests':{}}
UNIT=r"""(()=>{
const D=(d,h,m,s=0)=>{const x=new Date();x.setDate(x.getDate()+d);x.setHours(h,m,s,0);return x.toISOString()};
const base={id:'x',userId:'sA',dept:'Nhà hàng',workType:'TV',rate:40000,payVersion:2};
const out=[];const run=(name,s,r,expect)=>{const P=reqPlan(r,{...base,...s}),t=P.shift,res={ch:P.ch.length,kept:P.kept.length,warn:P.warn.length,bad:P.bad.length,out:t.outAt?hm(t.outAt):null,sk:t.sk,gio:t.outAt?fmtHM(shiftMinutes(t)):null,tien:t.outAt?shiftMoney(t):null};
  const ok=Object.entries(expect).every(([k,v])=>res[k]===v);out.push((ok?'✓ ':'✗ ')+name+' → '+JSON.stringify(res)+(ok?'':'  MONG ĐỢI '+JSON.stringify(expect)))};
const mk=(cur,pro,extra={})=>({type:'shift',status:'pending',createdAt:D(-1,6,1),current:cur,proposed:pro,note:'x',...extra});
// U1 đúng ca của Minh Anh: gửi lúc ca đang mở, ô giờ ra tự điền 06:01, không đổi ô ca; sau đó tự check out 14:04
run('U1 Minh Anh (đề nghị ra 06:01 lúc đang làm, sau đó check out 14:04)',{inAt:D(-1,6,0),outAt:D(-1,14,4,11),sk:'7-14'},mk({inAt:D(-1,6,0),outAt:null,sk:'7-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,6,1),sk:'7-14',ov:false}),{ch:0,kept:1,out:'14:04',gio:'7h00'});
run('U2 như U1 nhưng có chọn ca đúng 6h–14h',{inAt:D(-1,6,0),outAt:D(-1,14,4,11),sk:'7-14'},mk({inAt:D(-1,6,0),outAt:null,sk:'7-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,6,1),sk:'6-14',ov:false}),{ch:1,kept:1,out:'14:04',sk:'6-14',gio:'8h00',tien:320000});
run('U3 form mới: đang làm, chỉ đổi ca, duyệt khi ca còn mở',{inAt:D(0,-2,0),sk:'7-14'},mk({inAt:D(0,-2,0),outAt:null,sk:'7-14',ov:false},{inAt:D(0,-2,0),sk:'6-14',ov:false}),{ch:1,kept:0,out:null,sk:'6-14'});
run('U4 đã check out 14:00, xin làm thêm tới 16:00',{inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14'},mk({inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,16,0),sk:'6-14',ov:true}),{ch:2,kept:0,out:'16:00',gio:'10h00',tien:400000});
run('U5 giờ ra đã được đổi sau khi gửi (báo lỗi đã xử lý) → giữ',{inAt:D(-1,6,0),outAt:D(-1,14,30),sk:'6-14'},mk({inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,13,0),sk:'6-14',ov:false}),{ch:0,kept:1,out:'14:30'});
run('U6 đề nghị giờ ra trước giờ vào',{inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14'},mk({inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,5,0),sk:'6-14',ov:false}),{bad:1});
run('U7 đề nghị giờ ra ở tương lai',{inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14'},mk({inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14',ov:false},{inAt:D(-1,6,0),outAt:D(2,14,0),sk:'6-14',ov:false}),{bad:1});
run('U8 yêu cầu kiểu rất cũ (không lưu lúc gửi) → áp dụng đề nghị',{inAt:D(-1,6,0),outAt:D(-1,12,0),sk:'6-14'},{type:'shift',status:'pending',createdAt:D(-1,13,0),proposed:{inAt:D(-1,6,0),outAt:D(-1,14,0)},note:'x'},{ch:1,out:'14:00',gio:'8h00'});
run('U9 kết quả dưới 1 giờ công → cảnh báo',{inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14'},mk({inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,6,20),sk:'6-14',ov:false}),{ch:1,warn:1,gio:'0h20'});
run('U10 yêu cầu thứ 2 chỉ đổi ca, yêu cầu 1 đã đổi giờ ra',{inAt:D(-1,6,0),outAt:D(-1,15,0),sk:'7-14'},mk({inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'7-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14',ov:false}),{ch:1,kept:0,out:'15:00',sk:'6-14'});
const T=h=>new Date(Date.now()+h*3600e3).toISOString();
run('U11 yêu cầu cũ có giờ ra, ca vẫn đang mở lúc duyệt → đổi + cảnh báo chốt ca',{inAt:T(-4),sk:null},mk({inAt:T(-4),outAt:null,sk:null,ov:false},{inAt:T(-4),outAt:T(-1),ov:false}),{ch:1,warn:1,gio:'3h00'});
run('U12 đang làm, chỉ sửa giờ vào',{inAt:D(0,-2,0),sk:'14-18'},mk({inAt:D(0,-2,0),outAt:null,sk:'14-18',ov:false},{inAt:D(0,-2,-30),sk:'14-18',ov:false}),{ch:1,out:null});
run('U13 ca đã bị đổi sau khi gửi (QL sửa tay không ghi lịch sử) → giữ ca',{inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-14'},mk({inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'7-14',ov:false},{inAt:D(-1,6,0),outAt:D(-1,14,0),sk:'6-12',ov:false}),{ch:0,kept:1,sk:'6-14'});
return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':1280,'height':900},timezone_id='Asia/Ho_Chi_Minh')
    errs=[]
    st=await ctx.new_page();st.on('pageerror',lambda e:errs.append('staff:'+str(e)))
    await st.set_viewport_size({'width':420,'height':900});await st.goto(BASE)
    await st.evaluate("""([tree,acc])=>{localStorage.clear();localStorage.setItem('mock_db',JSON.stringify(tree));localStorage.setItem('mock_accounts',JSON.stringify(acc));localStorage.setItem('mock_cur_[DEFAULT]',JSON.stringify('sa.v1@tc-chamcong.app'))}""",
      [SEED,{email('sA'):{'uid':'UA','pw':'123456'},email('sQ'):{'uid':'UQ','pw':'123456'}}])
    await st.reload();await st.wait_for_timeout(2500)
    stub="""window.openCamera=async()=>({img:'%s'});window.checkLocation=async()=>({ok:true,geo:{lat:11.8944,lng:108.4387,acc:12}});window.getPos=async()=>({lat:11.8944,lng:108.4387,acc:12});window.__CF=[];window.confirm=m=>{window.__CF.push(m);return window.__CFans!==false};"""%IMG
    await st.evaluate(stub)
    mg=await ctx.new_page();mg.on('pageerror',lambda e:errs.append('mgr:'+str(e)))
    await mg.goto(BASE+'#pv-mgr');await mg.evaluate("localStorage.setItem('mock_cur_[DEFAULT]mgr',JSON.stringify('sq.v1@tc-chamcong.app'))")
    await mg.reload();await mg.wait_for_timeout(2500);await mg.evaluate(stub)
    print('== Giả lập logic duyệt báo sai giờ ==')
    for l in await mg.evaluate(UNIT):print(l)
    print('== Thao tác thật trên app ==')
    async def openForm():
      await st.reload();await st.wait_for_timeout(1500);await st.evaluate(stub)
      await st.evaluate("reqShift('shO')");await st.wait_for_timeout(500)
    # E2 ca đang mở: ô giờ ra tự điền = bây giờ (như iPhone) → chặn
    await openForm()
    print('E0 ca đang mở: ô giờ ra trống:',await st.input_value('#ro')=='','| có hướng dẫn để trống:',await st.locator('.mbox .hint').count()>0)
    nowin=await st.evaluate("toInput(new Date().toISOString())")
    await st.fill('#ro',nowin);await st.select_option('#rsk','14-22');await st.fill('#rn','Chọn nhầm ca 14-18, ca đúng 14-22');await st.click('#rgo');await st.wait_for_timeout(300)
    print('E1 ô giờ ra bị điền = giờ hiện tại →',(await st.inner_text('#rerr'))[:90])
    # E3 ghi ca trong lý do nhưng không đổi ô ca → hỏi lại (trả lời Huỷ)
    await st.fill('#ro','');await st.select_option('#rsk','14-18');await st.fill('#ri',await st.evaluate("toInput(new Date(Date.now()-2*3600e3-10*60e3).toISOString())"));await st.evaluate("window.__CFans=false;window.__CF=[]");await st.click('#rgo');await st.wait_for_timeout(300)
    n=await st.evaluate("Object.keys(window.__tree().requests||{}).length");q=await st.evaluate("window.__CF[0]||''")
    print('E2 lý do có nhắc ca nhưng chưa đổi ô ca → hỏi lại:',q[:70].replace('\n',' '),'| chưa gửi:',n==0)
    # E4 gửi đúng: đổi ca, để trống giờ ra
    await st.evaluate("window.__CFans=true");await st.fill('#ri',await st.evaluate("toInput(window.__tree().shifts.shO.inAt)"));await st.select_option('#rsk','14-22');await st.click('#rgo');await st.wait_for_timeout(800)
    rq=await st.evaluate("(()=>{const t=window.__tree().requests,k=Object.keys(t)[0];return {k,proposed:t[k].proposed,current:t[k].current}})()")
    print('E3 gửi đổi ca, để trống giờ ra → lưu:',{'giờ ra đề nghị':rq['proposed'].get('outAt'),'ca':rq['proposed'].get('sk')})
    # E5 QL duyệt khi ca còn mở
    await mg.reload();await mg.wait_for_timeout(1800);await mg.evaluate(stub+"window.prompt=()=>'';TAB='req';renderAdmin()");await mg.wait_for_timeout(1200)
    card=mg.locator(f'#tabBody .card:has([data-id="{rq["k"]}"])');await card.screenshot(path='/tmp/ui/L1.png')
    await mg.click(f'[data-act="reqApprove"][data-id="{rq["k"]}"]');await mg.wait_for_timeout(1000)
    sh=await mg.evaluate("(()=>{const s=window.__tree().shifts.shO;return {sk:s.sk,outAt:s.outAt||null}})()");cf=await mg.evaluate("window.__CF.slice(-1)[0]||''")
    print('E4 QL duyệt lúc ca còn mở →',sh,'| hộp xác nhận:',cf.replace('\n',' / ')[:200])
    # E6 NV check out sau đó
    await st.reload();await st.wait_for_timeout(1800);await st.evaluate(stub)
    await st.click('[data-act="checkout"]');await st.wait_for_timeout(1000)
    sh=await st.evaluate("(()=>{const s=window.__tree().shifts.shO;return {outAt:!!s.outAt,outPhoto:!!(window.__tree().shiftPhoto||{}).shO,tuChoi:window.__DENIED.length}})()")
    print('E5 NV check out sau khi duyệt →',sh)
    # E7 tái hiện Minh Anh: yêu cầu kiểu cũ có giờ ra 06:01, NV check out, QL duyệt
    tree=await st.evaluate("window.__tree()")
    D=lambda h,m:time.strftime('%Y-%m-%dT%H:%M:00.000Z',time.gmtime(time.mktime(time.strptime(time.strftime('%Y-%m-%d'),'%Y-%m-%d'))+ (h*60+m)*60 - 7*3600 + time.timezone*0 ))
    tree['shifts']['shM']={'userId':'sA','inAt':now-30*H,'outAt':now-22*H,'rate':40000,'dept':'Nhà hàng','workType':'TV','payVersion':2,'pin':True,'pout':True,'sk':'7-14'}
    inIso=time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime((now-30*H)/1000));o1=time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime((now-30*H+60000)/1000))
    tree['requests']['rMA']={'userId':'sA','type':'shift','shiftId':'shM','shiftDate':inIso,'current':{'inAt':inIso,'outAt':None,'sk':'7-14','ov':False},'proposed':{'inAt':inIso,'outAt':o1,'sk':'7-14','ov':False},'note':'chọn nhầm ca 7-14h, ca đúng 6h-14g','status':'pending','createdAt':o1}
    await st.evaluate("t=>{localStorage.setItem('mock_db',JSON.stringify(t))}",tree)
    await mg.reload();await mg.wait_for_timeout(1800);await mg.evaluate(stub+"window.prompt=()=>'';TAB='req';renderAdmin()");await mg.wait_for_timeout(1200)
    card=mg.locator('#tabBody .card:has([data-id="rMA"])');await card.screenshot(path='/tmp/ui/L2.png')
    print('E6 thẻ QL thấy:',(await card.inner_text()).replace('\n',' | ')[:420])
    await mg.click('[data-act="reqApprove"][data-id="rMA"]');await mg.wait_for_timeout(1000)
    sh=await mg.evaluate("(()=>{const s=window.__tree().shifts.shM,r=window.__tree().requests.rMA;return {giờ_ra_còn_đúng:s.outAt===%d,ca:s.sk,yeu_cau:r.status,ghi_chu:(r.decisionNote||'').slice(0,80)}})()"%(now-22*H))
    print('E7 QL bấm Duyệt →',sh,'| hộp xác nhận:',(await mg.evaluate("window.__CF.slice(-1)[0]||''")).replace('\n',' / ')[:260])
    print('Bị quy tắc từ chối:',await st.evaluate("window.__DENIED"),await mg.evaluate("window.__DENIED"))
    print('LỖI JS:',errs)
    await b.close()
asyncio.run(main())
