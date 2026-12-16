'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], dialog=$('#modal'), q=$('#q');
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const key='kaifan.home.menu.v1';
let saved={},persistent=true;
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{persistent=false}
const valid=i=>Number.isInteger(+i)&&!!recipes[+i];
let cart=new Map((saved.cart||[]).filter(([i,k])=>valid(i)&&Number.isInteger(k)&&k>0&&k<=99)), stars=new Set((saved.stars||[]).filter(valid)), checked=new Set(saved.checked||[]);
let note=saved.note||'',done=!!saved.done,mode=saved.mode==='list'?'list':'grid',category='全部',onlyFav=false,filters={r:'',m:'',f:''},draft={},limit=40,screen='',tab=0,from='',current=0,step=0,picks=[],toastTimer,bagScroll=0,keepA=false;
function save(){try{localStorage.setItem(key,JSON.stringify({cart:[...cart],stars:[...stars],checked:[...checked],note,done,mode}));persistent=true}catch{persistent=false}}
function toast(s){
  const el=$('#toast');(dialog.open?dialog:document.body).append(el);el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1800)
}
function pic(id,kind=''){
  const d=recipes[id],asset=dishPictures[d.n],p=asset?asset[1]:d.p,grid=asset?.[2]||4;
  if(p==null){const di=dishImg[d.n];
    if(di)return '<span class="photo '+kind+'" role="img" aria-label="'+esc(d.n)+'成品示意图" style="background-image:url(images/sheet'+di[0]+'.webp);background-size:800% 800%;background-position:'+(di[1]%8*100/7)+'% '+(Math.floor(di[1]/8)*100/7)+'%"></span>';
    return '<span class="photo '+kind+'" role="img" aria-label="'+esc(d.n)+'成品示意图" style="background-image:url(images/c'+coverOf(d)+'.webp);background-size:cover;background-position:center"></span>';}
  return '<span class="photo '+kind+(asset?' sheet-'+asset[0]:'')+'" role="img" aria-label="'+esc(d.n)+'成品示意图" style="--x:'+p%grid*100/(grid-1)+'%;--y:'+Math.floor(p/grid)*100/(grid-1)+'%"></span>'
}
const names={全部:'全部',荤菜:'荤菜',蔬菜:'蔬菜',水产:'鱼虾',蛋豆:'蛋豆',汤羹:'汤羹',主食:'主食',凉菜:'凉菜',甜点:'甜点'};
const alias={'金汤板栗鸡':'板栗鸡汤 栗子鸡汤 南瓜板栗炖鸡 金汤栗子鸡','肉末玉米粒':'玉米肉末 肉末炒玉米粒 玉米炒肉末','凉拌虾仁':'凉拌鲜虾 酸辣凉拌虾 蒜香凉拌虾','香辣红烧鸡爪':'香辣鸡爪 红烧鸡爪 家常鸡脚 香辣凤爪','黄瓜炒鸡蛋':'黄瓜炒蛋 青瓜炒蛋 青瓜炒鸡蛋','干锅千叶豆腐':'干锅千页豆腐 干锅千叶豆腐 干锅千叶 豆腐','蒜蓉粉丝虾':'蒜蓉粉丝蒸虾','番茄炒蛋':'西红柿炒鸡蛋 番茄炒鸡蛋 西红柿炒蛋 蛋炒番茄 鸡蛋炒西红柿','凉拌黄瓜':'拍黄瓜 蒜泥黄瓜','辣椒炒肉':'小炒肉 农家小炒肉 青椒炒肉','西红柿鸡蛋汤':'番茄蛋汤 番茄蛋花汤','清蒸鲈鱼':'清蒸鱼','清炒油麦菜':'炒青菜','宫保鸡丁':'宫爆鸡丁','红烧牛肉面':'牛肉面','鱼香肉丝':'鱼香里脊丝','蛋炒饭':'鸡蛋炒饭','白菜炖豆腐':'白菜豆腐','鸡蛋羹':'蒸蛋 水蒸蛋 蒸鸡蛋'};
function norm(s){return s.toLowerCase().replace(/西红柿/g,'番茄').replace(/马铃薯|洋芋/g,'土豆').replace(/圆白菜|卷心菜|莲花白/g,'包菜').replace(/西兰花菜|青花菜/g,'西兰花').replace(/西蓝花/g,'西兰花').replace(/花椰菜/g,'花菜').replace(/胡罗卜/g,'胡萝卜').replace(/香葱/g,'小葱').replace(/明虾|基围虾/g,'大虾').replace(/炒鸡蛋/g,'炒蛋').replace(/地瓜/g,'红薯')}
const index=recipes.map((d,i)=>{
  const a=norm(d.a.join(' ')),n=norm(d.n),b=norm(alias[d.n]||'');
  return {i,n,b,full:[n,b,a,d.r,...d.c,...d.m,...d.f,/五花肉|猪里脊|猪肋排|猪后腿/.test(a)?'猪肉':'',/鸡胸|鸡腿|鸡丁|鸡翅|鸡块|土鸡/.test(n+a)?'鸡肉':'',/牛腱|牛腩|肥牛|牛排/.test(a)?'牛肉':''].join(' ')}
});
function selectFood(f=filters,cat=category){
 const terms=norm(q.value.trim()).split(/[\s,，、+]+/).filter(Boolean);
 function score(o){return terms.reduce((a,x)=>a+(o.n===x?0:o.n.includes(x)?1:o.b.includes(x)?2:3),0)}
 let items=index.filter(o=>{
   const d=recipes[o.i];
   return (!onlyFav||stars.has(o.i))&&(cat==='全部'||d.c.includes(cat))&&(!f.r||d.r===f.r)&&(!f.m||d.m.includes(f.m))&&(!f.f||d.f.includes(f.f))&&terms.every(x=>o.full.includes(x))
 });
 if(terms.length) items.sort((a,b)=>score(a)-score(b)||familyPriority(a.i)-familyPriority(b.i));
 else items.sort((a,b)=>familyPriority(a.i)-familyPriority(b.i)||Number(hasPhoto(recipes[b.i]))-Number(hasPhoto(recipes[a.i])));
 return items.map(o=>o.i)
}
function btn(act,body,cl='',id='',label='',extra=''){return '<button data-do="'+act+'" class="'+cl+'" data-id="'+esc(id)+'" '+(label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':'')+' '+extra+'>'+body+'</button>'}
function heart(i,cl='heart'){return btn('star',icon('heart'),cl+(stars.has(i)?' hearted':''),i,(stars.has(i)?'取消收藏':'收藏')+recipes[i].n,'aria-pressed="'+stars.has(i)+'"')}
function dishCard(i,full){
 const d=recipes[i],k=cart.get(i),mid='<em></em>',m=full?(d.t?icon('clock')+d.t+' 分钟'+mid:'')+'<span>'+esc(d.f[0]||'家常')+'</span>':esc([d.r,d.f[0],d.m[0]].filter(Boolean).join(' · '));
 const content=pic(i,full?'':'thumb')+'<span class="info"><strong class="name">'+esc(d.n)+'</strong><span class="meta">'+m+'</span></span>';
 return '<article class="card'+(k?' opened':'')+'">'+btn('detail',content,'openfood',i,'查看'+d.n+'的做法')+heart(i)+btn('put',k>1?k:icon(k?'check':'plus'),'put'+(k?' added':''),i,(k>1?'调整份数，':k?'移出菜单，':'加入菜单，')+d.n,'aria-pressed="'+!!k+'"')+'</article>'
}
function empty(title,body,action='home',label='去点菜'){return '<div class="empty">'+draw('主食')+'<h3>'+title+'</h3><p class="muted">'+body+'</p>'+btn(action,label,'outline')+'</div>'}
function render(reset=false){
 if(reset){limit=40;window.scrollTo(0,0)}
 $('#count').textContent=cart.size;
 $('#bag').setAttribute('aria-label','今日菜单，已点 '+cart.size+' 道菜');
 $('#favorites').classList.toggle('on',onlyFav);$('#favorites').setAttribute('aria-pressed',onlyFav);
 $('#title').textContent=onlyFav?'我的收藏':'今天吃什么？';
 $('#q').placeholder=onlyFav?'在收藏里搜菜名或食材':'搜菜名或食材，试试「土豆」';
 $('.search kbd').hidden=!!q.value;$('.search button').hidden=!q.value;
 $$('#cats button').forEach(b=>{b.classList.toggle('on',b.dataset.id===category);b.setAttribute('aria-pressed',b.dataset.id===category)});
 $$('.viewbox button').forEach(b=>{b.classList.toggle('on',b.dataset.do===mode);b.setAttribute('aria-pressed',b.dataset.do===mode)});
 const selected=Object.values(filters).filter(Boolean),items=selectFood(),slice=items.slice(0,limit),photos=slice.filter(i=>mode==='grid'&&hasPhoto(recipes[i])),rest=slice.filter(i=>mode==='list'||!hasPhoto(recipes[i]));
 $('#filters').classList.toggle('on',!!selected.length);$('#nf').hidden=!selected.length;$('#nf').textContent=selected.length;
 const narrowed=selected.length||category!=='全部'||q.value.trim();
 const title=q.value.trim()?'搜索结果':onlyFav?'已收藏':category==='全部'?'全部菜谱':names[category];
 $('#summary').innerHTML='<strong>'+title+'</strong><span>'+items.length.toLocaleString('en-US')+' 道 · '+items.filter(i=>hasPhoto(recipes[i])).length+' 道有图</span>'+(narrowed?btn('clear','清除条件'):'');
 $('#food').innerHTML=(photos.length?'<div class="cards">'+photos.map(i=>dishCard(i,true)).join('')+'</div>':'')+(rest.length?'<div class="compact">'+rest.map(i=>dishCard(i,false)).join('')+'</div>':'');
 if(!slice.length)$('#food').innerHTML=onlyFav&&!stars.size?empty('还没有收藏','看到喜欢的菜，点一下爱心就能保存。'):empty('没找到符合条件的菜','试试换个食材，或减少筛选条件。','clear','清除条件');
 $('#more').innerHTML=items.length>limit?btn('more','再看 '+Math.min(items.length-limit,40)+' 道菜','ghost')+(limit>40?'<span>已看 '+limit+' / '+items.length+'</span>':''):items.length?'已显示全部 '+items.length+' 道菜':'';
}
function clearAll(back=false){if(back)onlyFav=false;category='全部';q.value='';filters={r:'',m:'',f:''};$('#cats').scrollLeft=0;render(true)}
function change(i,num){
 if(num>99)return toast('最多可点 99 份');
 const was=shop();if(num<=0)cart.delete(i);else cart.set(i,num);
 checked=new Set(shop().filter(x=>was.some(w=>w.name===x.name&&w.label===x.label)&&checked.has(x.name)).map(x=>x.name));
 done=false;if(!cart.size)note='';save();render()
}
function modal(title,body,actions='',rhs='',scroll=0){
 if($('#toast').parentElement===dialog)document.body.append($('#toast'));
 dialog.innerHTML='<div class="mhead"><h2 id="mtitle">'+esc(title)+'</h2><div class="rhs">'+rhs+btn('close',icon('x'),'close','','关闭')+'</div></div><div class="scroller">'+body+'</div>'+(actions?'<div class="actions">'+actions+'</div>':'');
 dialog.setAttribute('aria-labelledby','mtitle');
 if(!dialog.open)dialog.showModal();
 $('.scroller').scrollTop=scroll
}
function close(){if(dialog.open)dialog.close();screen='';from='';$('#toast').classList.remove('show')}
function returnPage(){if(from==='bag'){from='';bag(bagScroll)}else if(from==='match'){from='';match()}else close()}
function splitItem(x){let at=x.indexOf(' ');return at<0?[x,'适量']:[x.slice(0,at),x.slice(at+1).trim()]}
function ingredients(i){return '<div class="ingredients">'+recipes[i].a.map(x=>{let [n,u]=splitItem(x);return '<div class="line"><span>'+esc(n)+'</span><span>'+esc(u)+'</span></div>'}).join('')+'</div>'}
function detail(i,scroll=0){
 screen='detail';current=i;const d=recipes[i],k=cart.get(i);
 const desc=(hasPhoto(d)?pic(i,'hero')+'<p class="photo-note">成品示意图</p>':'<p class="photo-note">这道菜暂无成品配图</p>')+'<div class="tags">'+(d.t?'<span>'+icon('clock')+'约 '+d.t+' 分钟</span>':'')+[d.r,...d.f,...d.m].map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>';
 const a='<div class="line"><h3>所需食材</h3><span class="muted">'+esc(d.amountNote||'每份用量')+'</span></div>'+ingredients(i);
 const s='<h3>做法步骤</h3>'+d.s.map((x,j)=>'<div class="step"><b>'+(j+1)+'</b><p>'+esc(x)+'</p></div>').join('');
 modal(d.n,desc+a+s+'<p class="muted">用量和时间供参考，可按口味调整，烹饪时请确认食材熟透。</p>',btn('cook',icon('cook')+'跟着做','ghost')+btn('addDetail',icon(k?'bag':'plus')+(k?from==='bag'?'返回菜单':'查看菜单':'加入菜单'),'mainbtn',i),heart(i,'solo'),scroll)
}
function cooking(){
 screen='cook';const d=recipes[current],last=step===d.s.length-1;
 modal(d.n,'<div class="line"><strong>第 '+(step+1)+' / '+d.s.length+' 步</strong>'+btn('showRecipe','完整菜谱','link')+'</div><progress max="'+d.s.length+'" value="'+(step+1)+'"></progress><p class="focusline">'+esc(d.s[step])+'</p><details '+(keepA?'open':'')+'><summary>查看食材用量</summary>'+ingredients(current)+'</details>',btn('prev','上一步','ghost','','',step===0?'disabled':'')+btn(last?'finishCook':'next',last?'完成':'下一步','mainbtn'))
}
function filterPanel(scroll=0){
 screen='filter';
 let html='<h3>分类</h3><div class="chips">'+Object.keys(names).map(k=>btn('selCat',names[k],k===draftCat?'on':'',k)).join('')+'</div>';
 for(const [key,title] of [['r','菜系'],['f','口味'],['m','做法']]){
 const opts=['',...new Set(recipes.flatMap(d=>d[key]))];
 html+='<h3>'+title+'</h3><div class="chips">'+opts.map(x=>btn('sel',esc(x||'不限'),x===draft[key]?'on':'',x,'','data-field="'+key+'" aria-pressed="'+(x===draft[key])+'"')).join('')+'</div>'
 }
 let n=selectFood(draft,draftCat).length;modal('筛选菜谱',html,btn('clearFilters','重置','ghost')+btn('apply','查看 '+n+' 道菜','mainbtn'))
 $('.scroller').scrollTop=scroll
}
const plans=[['荤菜','蔬菜','汤羹'],['荤菜','水产','蔬菜','汤羹'],['荤菜','蔬菜'],['主食','蔬菜']];
let plan=0,draftCat='全部';
function randomPick(c,exclude){
 let pool=recipes.map((d,i)=>i).filter(i=>{let d=recipes[i];return d.c.includes(c)&&i<370&&(c!=='汤羹'||!d.f.includes('甜'))&&!exclude.includes(i)&&!cart.has(i)&&!d.c.includes('甜点')&&!d.c.includes('凉菜')});
 if(!pool.length)pool=recipes.map((d,i)=>i).filter(i=>recipes[i].c.includes(c)&&!exclude.includes(i)&&!cart.has(i));
 if(!pool.length)return -1;
 return pool[Math.floor(Math.random()*pool.length)]
}
function reshuffle(){const prev=picks.slice();picks=plans[plan].map(c=>randomPick(c,prev));match()}
function mini(i,desc){return btn('detail',pic(i,'thumb')+'<span><strong>'+esc(recipes[i].n)+'</strong><small class="muted">'+esc(desc)+'</small></span>','',i)}
function match(){
 screen='match';
 const head='<div class="chips">'+['两菜一汤','三菜一汤','一荤一素','饭菜搭配'].map((label,j)=>btn('plan',label,plan===j?'on':'',j)).join('')+'</div>';
 const items=picks.map((i,j)=>i<0?'<div class="itemrow">该分类可选菜品已全部加入菜单</div>':'<div class="itemrow">'+mini(i,plans[plan][j]+' · '+recipes[i].f.join('、'))+btn('replace',icon('swap')+'换一道','link',j)+'</div>').join('');
 modal('帮我配一桌',head+items,btn('shuffle',icon('dice')+'换一桌','ghost')+btn('addSet','加入菜单','mainbtn','','',picks.some(i=>i>=0)?'':'disabled'))
}
function shop(items=cart){
 const all=new Map();
 for(const [i,k] of items)for(const a of recipes[i].a){
   let [name,u]=splitItem(a);
   if(name==='西红柿')name='番茄';
   if(!all.has(name))all.set(name,{name,units:new Map(),other:new Set()});
   const item=all.get(name);
   const m=u.replace(/（约\s*[0-9.]+\s*克）/g,'').trim().match(/^(半|\d+(?:\.\d+)?)\s*(千克|克|毫升|升|小勺|大勺|勺|小把|把|个|只|颗|根|段|块|条|片|瓣|张|枚|袋|斤|碗|朵|粒|棵|头|支|串|杯|对|盒|罐|包|小块|小碗|瓶)$/);
   if(m)item.units.set(m[2],(item.units.get(m[2])||0)+(m[1]==='半'?.5:Number(m[1]))*k);
   else item.other.add(u+(k>1&&!/^(适量|少许|几滴|若干|少量)$/.test(u)?' × '+k:''))
 }
 return [...all.values()].map(({name,units,other})=>({name,label:[...[...units].map(([u,v])=>(v===.5?'半':Number(v.toFixed(3)))+' '+u),...other].join(' + '),condiment:/盐|油$|生抽|老抽|胡椒|淀粉|辣椒粉|蚝油|料酒|香叶|八角|蒜末|花椒|酱$|冰糖|白糖|砂糖|鸡精|味精|五香粉|醋$|桂皮|糖色|调料|豉油|香粉/.test(name)}))
}
function shoppingRows(arr){
 return arr.map(x=>'<label class="buy"><input type="checkbox" data-buy="'+esc(x.name)+'" '+(checked.has(x.name)?'checked':'')+'><span>'+esc(x.name)+'</span><span>'+esc(x.label)+'</span></label>').join('')
}
function bag(scroll=0){
 screen='bag';from='';
 if(!cart.size){tab=0;modal('今日菜单',empty('还没点菜','点菜名看做法，点「＋」加入菜单。','close','去点菜'));return}
 let body='<div class="tabs">'+btn('tab','已点 '+cart.size+' 道菜',!tab?'on':'',0)+btn('tab','买菜清单',tab?'on':'',1)+'</div>';
 let bar='';
 if(!tab){
  if(done)body+='<div class="done">菜单已确认，可以照着做菜了</div>';
  body+=[...cart].map(([i,v])=>'<div class="itemrow">'+mini(i,'查看做法')+'<div class="stepper">'+btn('less',icon(v===1?'trash':'minus'),'',i,(v===1?'移除':'减少一份')+recipes[i].n)+'<b>'+v+'</b>'+btn('moreOne',icon('plus'),'',i,'增加一份'+recipes[i].n)+'</div></div>').join('');
  body+='<textarea maxlength="300" class="note" id="note" aria-label="口味备注" placeholder="口味备注，例如少辣、不放香菜">'+esc(note)+'</textarea><div class="line">'+btn('reset',icon('trash')+'清空菜单','danger')+'<span class="muted">'+(persistent?'仅保存在本机浏览器':'当前仅临时保存')+'</span></div>';
  bar=btn('copy',icon('copy')+'复制菜单','ghost')+btn(done?'goShopping':'confirm',done?'查看买菜清单':'确认菜单','mainbtn')
 }else{
  const items=shop(),normal=items.filter(x=>!x.condiment),spices=items.filter(x=>x.condiment);
  body+='<div class="line"><strong id="progress">已备 '+checked.size+' / '+items.length+' 项</strong>'+btn('uncheck','重置勾选','danger')+'</div><p class="muted">已按份数汇总同名同单位的用料，不同单位分开列出。</p>';
  if(normal.length)body+='<h3>食材</h3>'+shoppingRows(normal);
  if(spices.length)body+='<h3>调味与辅料</h3>'+shoppingRows(spices);
  bar=btn('copy',icon('copy')+'复制清单','ghost')+btn('backBag','返回菜单','mainbtn')
 }
 modal('今日菜单',body,bar,'',scroll)
}
function menuText(){
 if(!tab)return '今日菜单 · '+cart.size+' 道菜\n'+[...cart].map(([i,v],j)=>(j+1)+'. '+recipes[i].n+' × '+v+' 份').join('\n')+(note.trim()?'\n备注：'+note.trim():'');
 return '买菜清单\n'+shop().sort((a,b)=>Number(a.condiment)-Number(b.condiment)).map(x=>(checked.has(x.name)?'☑ ':'□ ')+x.name+' '+x.label).join('\n')
}
async function copyText(){
 const value=menuText();
 try{await navigator.clipboard.writeText(value);toast(tab?'已复制买菜清单':'已复制菜单，可以发给家人了')}
 catch{
 if(!dialog.open)return;
 const a=document.createElement('textarea');a.value=value;a.style.cssText='position:absolute;left:0;top:0;width:1px;height:1px;opacity:0';dialog.append(a);a.select();
 let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();
 if(ok)return toast('已复制');
 screen='manual';modal('复制到剪贴板','<p class="muted">浏览器限制了自动复制，请长按选中的文字复制。</p><textarea class="note tall" readonly id="out">'+esc(value)+'</textarea>',btn('backCopy','返回','mainbtn'));$('#out').select()
 }
}
function about(){
 screen='about';
 modal('菜谱来源与说明','<div class="about"><p>家常点菜单收录 '+recipes.length.toLocaleString('en-US')+' 道菜，含用户提供的家常做法；其余菜谱主要选编自 <a href="https://github.com/Jiayu-zheng1/EveryDay_Food" target="_blank" rel="noopener noreferrer">每日食光 · EveryDay_Food</a> 的开源数据。对部分用量、步骤和分类做了调整。首页 16 道推荐菜使用生成的示意配图，时间为估计值。</p><p>点击菜名查看每份用料和做法。买菜清单按菜谱列出的食材汇总，部分步骤里的水、油、盐等可能需要另备。</p><p>菜单、勾选和收藏保存在当前浏览器。确认菜单后可以复制文字分享，不会自动发给其他人。</p><details><summary>开源许可与署名</summary><pre>'+esc(notice)+'</pre></details></div>',btn('close','知道了','mainbtn'))
}
function dispatch(b){
 const a=b.dataset.do,id=b.dataset.id,i=Number(id),y=$('.scroller')?.scrollTop||0;
 switch(a){
 case 'home':close();clearAll(true);break;
 case 'clear':clearAll();break;
 case 'favs':onlyFav=!onlyFav;clearAll();break;
 case 'qclear':q.value='';q.focus();render(true);break;
 case 'category':category=id;b.scrollIntoView({behavior:'instant',block:'nearest',inline:'nearest'});render(true);break;
 case 'filter':draftCat=category;draft={...filters};filterPanel();break;
 case 'selCat':draftCat=id;filterPanel(y);break;
 case 'apply':category=draftCat;filters={...draft};close();render(true);$('#cats .on').scrollIntoView({block:'nearest',inline:'nearest'});break;
 case 'sel':draft[b.dataset.field]=id;filterPanel(y);break;
 case 'clearFilters':draftCat='全部';draft={r:'',m:'',f:''};filterPanel();break;
 case 'grid':case 'list':mode=a;save();render();break;
 case 'more':limit+=40;render();break;
 case 'star':
  if(stars.has(i))stars.delete(i);else stars.add(i);save();render();
  if(screen==='detail')b.outerHTML=heart(i,'solo');
  toast(stars.has(i)?'已收藏「'+recipes[i].n+'」':'已取消收藏');break;
 case 'put':if((cart.get(i)||0)>1){tab=0;bag();break}change(i,cart.has(i)?0:1);toast(recipes[i].n+(cart.has(i)?' 已加入菜单':' 已移出菜单'));break;
 case 'detail':from=screen==='match'||screen==='bag'?screen:'';if(from==='bag')bagScroll=y;detail(i);break;
 case 'addDetail':
  if(cart.has(i)){tab=0;bag(from==='bag'?bagScroll:0)}
  else{change(i,1);if(from==='match')match();else close();toast('已加入「'+recipes[i].n+'」')}
  break;
 case 'close':if(['detail','cook'].includes(screen)&&from)returnPage();else close();break;
 case 'cook':step=0;keepA=false;cooking();break;
 case 'prev':case 'next':keepA=$('details').open;step+=a==='next'?1:-1;cooking();break;
 case 'finishCook':returnPage();toast('这道菜做好啦');break;
 case 'showRecipe':detail(current);break;
 case 'match':plan=0;picks=[];reshuffle();break;
 case 'plan':plan=i;reshuffle();break;
 case 'replace':{
  const x=randomPick(plans[plan][i],picks);if(x>=0){picks[i]=x;match()}else toast('这个分类暂时没有其他菜了');break}
 case 'shuffle':reshuffle();break;
 case 'addSet':for(const v of picks)if(v>=0&&!cart.has(v))change(v,1);tab=0;bag();break;
 case 'bag':tab=0;bag();break;
 case 'less':case 'moreOne':change(i,cart.get(i)+(a==='less'?-1:1));bag(y);break;
 case 'confirm':done=true;save();bag();break;
 case 'tab':tab=i;bag();break;
 case 'backBag':tab=0;bag();break;
 case 'backCopy':bag();break;
 case 'goShopping':tab=1;bag();break;
 case 'uncheck':checked.clear();save();bag();break;
 case 'copy':copyText();break;
 case 'reset':screen='reset';modal('清空今日菜单？','<p>将清空已点的 '+cart.size+' 道菜、备注和买菜清单。收藏会保留。</p>',btn('backBag','取消','ghost')+btn('yesReset','清空菜单','mainbtn'));break;
 case 'yesReset':cart.clear();note='';done=false;checked.clear();close();save();render();toast('已清空菜单');break;
 case 'top':window.scrollTo(0,0);break;
 case 'about':about();break;
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(b&&!b.disabled){e.preventDefault();dispatch(b)}});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
dialog.addEventListener('cancel',e=>{e.preventDefault();if(screen==='cook')detail(current);else if(screen==='detail')returnPage();else if(screen==='manual'||screen==='reset')bag();else close()});
document.addEventListener('change',e=>{if(e.target.hasAttribute('data-buy')){const n=e.target.dataset.buy;if(e.target.checked)checked.add(n);else checked.delete(n);save();$('#progress').textContent='已备 '+checked.size+' / '+shop().length+' 项'}});
document.addEventListener('input',e=>{if(e.target===q)render(true);if(e.target.id==='note'){note=e.target.value;save()}});
document.addEventListener('keydown',e=>{if(dialog.open)return;if(e.key==='/'&&document.activeElement!==q&&!e.ctrlKey&&!e.metaKey){e.preventDefault();q.focus()}else if(e.key==='Enter'&&document.activeElement===q){q.blur()}else if(e.key==='Escape'&&document.activeElement===q){q.value='';q.blur();render(true)}});
window.addEventListener('scroll',()=>{$('#top').hidden=window.scrollY<700},{passive:true});
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
$('#cats').innerHTML=Object.keys(names).map(k=>btn('category',draw(k)+names[k],'',k)).join('');
render();

const notice="本工具的菜谱数据取自 Jiayu Zheng 发布的《每日食光》EveryDay_Food，经过筛选、归类和文字整理。\nhttps://github.com/Jiayu-zheng1/EveryDay_Food\npublic/data/meals.json · Git blob 99d69103cd95c34c90f5485346a8b90317b0aba3\n其中部分菜谱由该项目整理自 Anduin2017/HowToCook（Unlicense）\nhttps://github.com/Anduin2017/HowToCook\n\nMIT License\n\nCopyright (c) 2026 Jiayu Zheng\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n\n";
