'use strict';
(() => {
 const panel=document.querySelector('#family'), api='/family-api', storageKey='kaifan.family.session.v1', previousKey='kaifan.family.recent.v1';
 let room=null,data=null,join=null,openCreate=false,busy=false,timer=null,buyOpen=false,confirmClose=false,requestId=0,wxAuth={available:false,signedIn:false},wxNotice='';
 const idPat=/^[\w-]{16}$/, invitePat=/^[\w-]{32}$/;
 const action=(name,body,more='')=>'<button type="button" class="family-action '+(name==='open-create'?'primary':'')+'" data-family="'+name+'" '+more+'>'+body+'</button>';
 const authBar=()=>'<div class="family-auth">'+(wxAuth.signedIn?'<span>微信已登录</span>'+action('wx-logout','退出微信'):
   wxAuth.available?'<a class="family-action" href="/auth/wechat/start">微信扫码登录</a>':
   action('wx-waiting','微信登录 · 待开通'))+'</div>';
 const err=m=>{const el=panel.querySelector('.family-msg');if(el)el.textContent=m;};
 const status='<div class="family-msg" role="status" aria-live="polite"></div>';
 const readHash=()=>{const p=new URLSearchParams(location.hash.slice(1)), id=p.get('table'), invite=p.get('invite');return idPat.test(id||'')&&invitePat.test(invite||'')?{id,invite}:null;};
 const takeSession=()=>{try{const s=JSON.parse(localStorage.getItem(storageKey));return s&&idPat.test(s.id)&&invitePat.test(s.secret)?s:null}catch{return null}};
 const storeSession=(s)=>{room={id:s.id,secret:s.secret};try{localStorage.setItem(storageKey,JSON.stringify(room))}catch{}};
 const forget=()=>{if(room)try{localStorage.setItem(previousKey,JSON.stringify(room))}catch{} requestId++;room=null;data=null;join=null;history.replaceState(null,'',location.pathname+location.search);try{localStorage.removeItem(storageKey)}catch{}};
 const savedName=()=>{try{return localStorage.getItem('kaifan.nickname')||''}catch{return ''}};
 const previous=()=>{try{const s=JSON.parse(localStorage.getItem(previousKey));return s&&idPat.test(s.id)&&invitePat.test(s.secret)?s:null}catch{return null}};
 const link=(id,invite)=>location.origin+location.pathname+'#table='+id+'&invite='+invite;
 const SB='https://hnfdkoifvdtsgbouonyj.supabase.co/rest/v1';
 const SBK='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhuZmRrb2lmdmR0c2dib3VvbnlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MjkwMTcsImV4cCI6MjExMzAwNTAxN30.kt0Pk46egQwKNwY9st9aRnmoNiAg2Hp4OCddF5Ib6JI';
 async function sb(path,method='GET',body=null,prefer=''){
   const res=await fetch(SB+path,{method,cache:'no-store',headers:{apikey:SBK,authorization:'Bearer '+SBK,'content-type':'application/json',...(prefer?{prefer}:{})},body:body===null?undefined:JSON.stringify(body)});
   if(!res.ok)throw new Error('暂时连不上餐桌。');
   const t=await res.text();return t?JSON.parse(t):null;
 }
 const rid=n=>{const c='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';return [...crypto.getRandomValues(new Uint8Array(n))].map(x=>c[x%64]).join('');};
 async function me(tableId,secret){
   const rows=await sb('/kaifan_members?table_id=eq.'+tableId+'&secret=eq.'+encodeURIComponent(secret)+'&select=*');
   if(!rows.length){const e=new Error('餐桌不存在或已失效。');e.status=401;throw e;}
   return rows[0];
 }
 async function call(route,body=null,session=room){
   if(route==='/create'){
     const id=rid(16),invite=rid(32),secret=rid(32);
     await sb('/kaifan_tables','POST',{id,title:String(body.title||'今晚吃什么').slice(0,30),invite});
     await sb('/kaifan_members','POST',{table_id:id,name:String(body.name||'家人').slice(0,18),secret,is_owner:true});
     return {id,secret};
   }
   const m=route.match(/^\/([\w-]{16})\/(join|state|pick|cheer|close)$/);
   if(!m)throw new Error('微信登录还没启用。');
   const [,id,act]=m;
   if(act==='join'){
     const t=await sb('/kaifan_tables?id=eq.'+id+'&select=*');
     if(!t.length||t[0].invite!==body.invite)throw new Error('邀请链接不正确。');
     const secret=rid(32);
     await sb('/kaifan_members','POST',{table_id:id,name:String(body.name||'家人').slice(0,18),secret,is_owner:false});
     return {id,secret};
   }
   const you=await me(id,session.secret);
   if(act==='state'){
     const [t,members,choices,cheers]=await Promise.all([
       sb('/kaifan_tables?id=eq.'+id+'&select=*'),
       sb('/kaifan_members?table_id=eq.'+id+'&select=id,name&order=id.asc'),
       sb('/kaifan_choices?table_id=eq.'+id+'&select=dish,member,qty'),
       sb('/kaifan_cheers?table_id=eq.'+id+'&select=dish,member')]);
     if(!t.length){const e=new Error('餐桌不存在。');e.status=404;throw e;}
     return {title:t[0].title,closed:t[0].closed,you:{id:you.id,name:you.name},members,choices,cheers,canClose:!!you.is_owner,invite:t[0].invite,linked:false};
   }
   if(act==='pick'){
     if(body.qty<=0)await sb('/kaifan_choices?table_id=eq.'+id+'&member=eq.'+you.id+'&dish=eq.'+body.dish,'DELETE');
     else await sb('/kaifan_choices?on_conflict=table_id,member,dish','POST',{table_id:id,member:you.id,dish:body.dish,qty:body.qty},'resolution=merge-duplicates');
     return {};
   }
   if(act==='cheer'){
     if(body.on)await sb('/kaifan_cheers?on_conflict=table_id,member,dish','POST',{table_id:id,member:you.id,dish:body.dish},'resolution=merge-duplicates');
     else await sb('/kaifan_cheers?table_id=eq.'+id+'&member=eq.'+you.id+'&dish=eq.'+body.dish,'DELETE');
     return {};
   }
   if(act==='close'){
     if(!you.is_owner)throw new Error('只有开桌的人能截止点菜。');
     await sb('/kaifan_tables?id=eq.'+id,'PATCH',{closed:true});
     return {};
   }
 }
 const ownQty=(i)=>data?.choices.find(x=>x.dish===i&&x.member===data.you.id)?.qty||0;
 const total=()=>{
  const all=new Map();
  for(const choice of data?.choices||[])all.set(choice.dish,(all.get(choice.dish)||0)+choice.qty);
  return all;
 };
 function setCards(){
   document.body.classList.toggle('family-active',!!data&&!data.closed);
   for(const b of document.querySelectorAll('#food button[data-do="put"]')){
    const i=Number(b.dataset.id);
    const qty=ownQty(i);
    if(data&&!data.closed){
      b.textContent=qty||'＋';b.classList.toggle('added',!!qty);
      b.setAttribute('aria-label',(qty?'增加一份 ':'点一份 ')+recipes[i].n);
      b.setAttribute('aria-pressed',String(!!qty));
    }
   }
 }
 new MutationObserver(setCards).observe(document.getElementById('food'),{childList:true,subtree:false});
 function drawPanel(){
  if(!data){
   if(join)panel.innerHTML='<h2>加入家庭餐桌</h2><p>填个昵称，大家就能看到是谁点的菜。</p><form data-flow="join"><label>你的昵称 <input name="name" required maxlength="18" autocomplete="nickname" placeholder="例如：妈妈" value="'+esc(savedName())+'"></label><button class="family-action primary">加入餐桌</button></form>'+status;
   else if(openCreate)panel.innerHTML='<h2>开一桌</h2><p>开桌后，把专属邀请链接发给家人。</p><form data-flow="create"><label>餐桌名称 <input name="title" required maxlength="30" value="今晚吃什么"></label><label>你的昵称 <input name="name" required maxlength="18" autocomplete="nickname" value="'+esc(savedName())+'"></label><button class="family-action primary">创建餐桌</button>'+action('cancel-create','返回')+'</form>'+status;
   else panel.innerHTML='<h2>家庭餐桌</h2><p>填昵称就能开桌。发邀请链接给家人，一起点菜和汇总食材。</p><div class="family-actions">'+action('open-create','开一桌')+(previous()?action('restore','回到上次的餐桌'):'')+(wxAuth.signedIn?action('wx-mine','恢复微信餐桌'):'')+'</div>'+authBar()+status;
   if(wxNotice){err(wxNotice);wxNotice='';}
   setCards();return;
  }
  const oldMsg=panel.querySelector('.family-msg')?.textContent||'';
  const active=document.activeElement?.closest('#family [data-focus]')?.dataset.focus;
  const group=total(), who=new Map(data.members.map(x=>[x.id,x.name]));
  const rows=[...group].map(([dish,qty])=>{
   const picks=data.choices.filter(x=>x.dish===dish),likes=data.cheers.filter(x=>x.dish===dish),mine=ownQty(dish),cheered=likes.some(x=>x.member===data.you.id);
   const extra='data-dish="'+dish+'" ';
   return '<div class="family-row"><div>'+action('recipe',pic(dish,'thumb')+esc(recipes[dish].n)+' · '+qty+' 份',extra+'data-focus="r'+dish+'"')+'<small>'+picks.map(x=>esc(who.get(x.member)||'家人')+' '+x.qty+' 份').join('、')+'</small></div><div class="family-actions">'+(data.closed?(likes.length?'👍 '+likes.length:''):action('cheer',(cheered?'已赞':'点赞')+' '+likes.length,extra+'data-focus="l'+dish+'" aria-pressed="'+cheered+'"')+(mine?action('minus','−',extra+'data-focus="m'+dish+'" aria-label="少点一份'+esc(recipes[dish].n)+'"'):'')+action('plus','＋',extra+'data-focus="p'+dish+'" aria-label="多点一份'+esc(recipes[dish].n)+'"'))+'</div></div>';
  }).join('');
  const ingredients=buyOpen?shop(group).map(x=>'<div class="family-row"><span>'+esc(x.name)+'</span><span>'+esc(x.label)+'</span></div>').join(''):'';
  const people=data.members.map(m=>{const mine=data.choices.filter(x=>x.member===m.id);return '<div class="family-row"><span>'+(m.id===data.you.id?'🟢 我（':'👤 ')+esc(m.name)+(m.id===data.you.id?'）':'')+'</span><span>'+(mine.length?mine.map(x=>esc(recipes[x.dish].n)+'×'+x.qty).join('、'):'还没点菜')+'</span></div>';}).join('');
  panel.innerHTML='<h2>'+esc(data.title)+'</h2><p class="family-sub">'+(data.closed?'已截止点菜':'正在点菜')+' · 我是 '+esc(data.you.name)+' · '+data.members.length+' 人 · '+group.size+' 道菜</p><div class="family-actions">'+(!data.closed&&data.invite?action('invite','复制邀请链接发微信','data-focus="invite"'):'')+action('refresh','刷新','data-focus="refresh"')+(data.canClose&&!data.closed?action('end','截止点菜','data-focus="end"'):'')+action('leave','返回菜谱','data-focus="leave"')+(!data.closed&&data.canClose&&!data.linked&&wxAuth.signedIn?action('wx-bind','用微信绑定这桌'):'')+'</div>'+authBar()+(confirmClose&&!data.closed?'<div class="family-actions"><span>截止后，这桌的菜单仍可查看，但不能再点菜或点赞。</span>'+action('confirm-end','确认截止')+action('cancel-end','取消')+'</div>':'')+'<h3>同桌的人点了什么</h3>'+people+'<h3>全桌菜单</h3>'+(rows||'<p>还没人点菜。点下方菜谱卡片的「＋」试试。</p>')+(group.size?'<details '+(buyOpen?'open':'')+'><summary>全桌买菜清单</summary><div>'+ingredients+'</div></details>':'')+status;
  panel.querySelector('details')?.addEventListener('toggle',e=>{if(buyOpen!==e.target.open){buyOpen=e.target.open;drawPanel();}});
  if(active)panel.querySelector('[data-focus="'+active+'"]')?.focus({preventScroll:true});
  if(wxNotice){err(wxNotice);wxNotice='';}else if(oldMsg)err(oldMsg);
  setCards();
 }
 async function refresh(force=false){
  const mine=++requestId, session=room;if(!session)return;
  const next=await call('/'+session.id+'/state',null,session);
  if(mine!==requestId||room?.id!==session.id||room?.secret!==session.secret)return;
  const changed=JSON.stringify(data)!==JSON.stringify(next);
  data=next;join=null;
  if(force||changed)drawPanel();
 }
 async function perform(fn){
  if(busy)return;busy=true;
  try{err('');await fn();}catch(e){err(e.message==='Failed to fetch'?'网络中断，请重试。':e.message);if(dialog.open)toast(e.message);}finally{busy=false;}
 }
 async function pick(i,inc){if(!data||data.closed)return;const qty=ownQty(i)+inc;if(qty<0||qty>30){toast('每道菜最多点 30 份');return;}
  await call('/'+room.id+'/pick',{dish:i,qty});await refresh(true);toast(inc>0?recipes[i].n+' · 已点 '+qty+' 份':(qty?'已减至 '+qty+' 份':'已取消 '+recipes[i].n));}
 panel.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target, v=Object.fromEntries(new FormData(f));
  try{localStorage.setItem('kaifan.nickname',String(v.name||'').slice(0,18))}catch{} perform(async()=>{const s=f.dataset.flow==='join'?await call('/'+join.id+'/join',{invite:join.invite,name:v.name},null):await call('/create',v,null);storeSession(s);if(!join)history.replaceState(null,'',location.pathname+location.search);openCreate=false;await refresh(true);});
 });
 panel.addEventListener('click',e=>{
  const b=e.target.closest('[data-family]');if(!b)return;
  const a=b.dataset.family,i=Number(b.dataset.dish);
  if(a==='open-create'||a==='cancel-create'){openCreate=a==='open-create';drawPanel();return;}
  if(a==='leave'){forget();buyOpen=false;confirmClose=false;drawPanel();render();return;}
  if(a==='recipe'){from='';detail(i);return;}
  if(a==='end'||a==='cancel-end'){confirmClose=a==='end';drawPanel();return;}
  perform(async()=>{
   if(a==='restore'){const s=previous();if(s){storeSession(s);await refresh(true);}}
   if(a==='wx-waiting')err('网页微信登录还没启用。现在可直接开桌，家人凭邀请链接加入。');
   if(a==='wx-logout'){const result=await fetch('/auth/wechat/logout',{method:'POST',cache:'no-store'});if(!result.ok)throw Error('暂时无法退出，请重试。');wxAuth.signedIn=false;drawPanel();}
   if(a==='wx-mine'){const s=await call('/mine',{},null);storeSession(s);await refresh(true);}
   if(a==='wx-bind'){await call('/'+room.id+'/bind',{});await refresh(true);err('已绑定微信。换设备登录后可以恢复这桌。');}
   if(a==='refresh')await refresh(true);
   if(a==='invite'){
    const url=link(room.id,data.invite);
    try{await navigator.clipboard.writeText(url);err('邀请链接已复制。发到微信，对方点开填昵称就和你同一桌，能实时看到彼此点的菜。');}catch{err('请复制邀请链接：'+url);}
   }
   if(a==='confirm-end'){await call('/'+room.id+'/close',{});confirmClose=false;await refresh(true);}
   if(a==='cheer'){const on=!data.cheers.some(x=>x.member===data.you.id&&x.dish===i);await call('/'+room.id+'/cheer',{dish:i,on});await refresh(true);}
   if(a==='plus'||a==='minus')await pick(i,a==='plus'?1:-1);
  });
 });
 document.addEventListener('click',e=>{
  if(!data||data.closed)return;
  const b=e.target.closest('button[data-do]');
  if(!b||!['put','addDetail'].includes(b.dataset.do))return;
  e.preventDefault();e.stopImmediatePropagation();perform(()=>pick(Number(b.dataset.id),1));
 },true);
 function decorateDetail(){if(!data||data.closed)return;const b=dialog.querySelector('[data-do="addDetail"]');if(b&&b.textContent!=='点一份到家庭餐桌')b.textContent='点一份到家庭餐桌';}
 new MutationObserver(decorateDetail).observe(dialog,{childList:true,subtree:false});
 async function start(){
  join=readHash();const old=takeSession();
  if(old&&(!join||join.id===old.id))room=old;
  const params=new URLSearchParams(location.search), result=params.get('wx');
  if(result){
   wxNotice={ok:'已登录微信。开桌时会绑定此微信；已有餐桌也可以手动绑定。',retry:'微信没有完成授权，请重新扫码。',waiting:'微信网站应用还未启用，目前可以免登录点菜。'}[result]||'';
   params.delete('wx');history.replaceState(null,'',location.pathname+(params.toString()?'?'+params:'')+location.hash);
  }
  drawPanel();
  
  if(room)try{await refresh(true);}catch(e){if(e.status===401||e.status===404){room=null;data=null;drawPanel();}err(e.message);}
  if(join)panel.scrollIntoView({block:'start'});
  timer=setInterval(()=>{if(room&&data&&!document.hidden&&!busy)refresh().catch(()=>{});},2000);
 }
 start();
})();
