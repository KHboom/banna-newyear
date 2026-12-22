const places={'景洪市':[22.01,100.8],'勐海县':[21.96,100.45],'勐腊县':[21.48,101.56],'勐仑镇':[21.93,101.25],'北京市':[39.90,116.4]},options=['自动',...Object.keys(places)],cache=new Map()
function safe(s){try{let u=new URL(s);if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)return u.href}catch{}}
function links(x){return (x.links||[]).filter(o=>safe(o.url)).map(o=>'<br><a target="_blank" rel="noopener noreferrer" href="'+esc(safe(o.url))+'">'+esc(o.title||new URL(o.url).hostname)+'</a>').join('')}
function addLink(o={}){
let r=document.createElement('section')
r.innerHTML='<input aria-label="链接名称" placeholder="链接名称（如地图、购票）" value="'+esc(o.title)+'"><input aria-label="网址" placeholder="https://…" value="'+esc(o.url)+'"><button type=button class=plain onclick="this.parentElement.remove()">移除链接</button>'
form.querySelector('#urls').append(r)}
function locations(arr){
let loc=arr.filter(x=>['plan','spot','stay'].includes(x.k)&&places[x.place]).map(x=>x.place)
if(places[db.days[d].place])loc=[db.days[d].place]
if(!loc.length)loc=['景洪市']
if(!d)loc.unshift('北京市')
if(d==4)loc.push('北京市')
return [...new Set(loc)]}
function description(c){if(c==null)return '';return c===0?'晴':c<=2?'晴间多云':c===3?'阴':c<=48?'雾':c<=57?'毛毛雨':c<=67?'雨':c<=77?'雪':c<=82?'阵雨':c<=86?'阵雪':'雷雨'}
async function query(place){
let hit=cache.get(place)
if(hit&&Date.now()-hit.at<1800000)return hit
let [lat,lon]=places[place]
let r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&timezone=Asia%2FShanghai&forecast_days=16&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',{signal:AbortSignal.timeout(10000)})
if(!r.ok)throw Error()
let {daily}=await r.json()
if(!daily?.time)throw Error()
let v={daily,at:Date.now()};cache.set(place,v);return v}
function weather(arr){
let el=document.getElementById('wx'),date=['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02'][d]
el.innerHTML=''
for(let place of locations(arr)){
let line=document.createElement('p');el.append(line)
line.textContent=place+' · 正在查询…'
query(place).then(({daily:t,at})=>{
let i=t.time.indexOf(date),pr=t.precipitation_probability_max?.[i]
line.innerHTML='<b>'+place+'</b>　'+(i<0||t.temperature_2m_min?.[i]==null||t.temperature_2m_max?.[i]==null?'暂无该日预报':description(t.weather_code[i])+' '+Math.round(t.temperature_2m_min[i])+'～'+Math.round(t.temperature_2m_max[i])+'℃<br><small>'+(pr==null?'':'降水概率 '+Math.round(pr)+'% · ')+new Date(at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Shanghai'})+' 获取</small>')
}).catch(()=>line.textContent=place+' · 获取失败，可刷新或手动填写')
}}
const dates=['12月29日','12月30日','12月31日','1月1日','1月2日'],pages=['每日行程','交通对比','住宿','景点','预算','返程安排'],types=['飞机','高铁','其他'],state=['待定','已选','已预订'],labels={info:'行程设置',day:'天气与变更',plan:'每日安排',stay:'住宿',spot:'景点',cost:'其他费用',go:'去程',back:'返程',task:'返程准备'}
let db=JSON.parse(localStorage.getItem('trip27')||'null')||{info:{},days:dates.map(()=>({})),items:[]},d=0,p=0
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),money=n=>'¥ '+n.toLocaleString('zh-CN',{maximumFractionDigits:2}),chosen=x=>!x.status||x.status!='待定',sum=a=>a.filter(chosen).reduce((s,x)=>s+Number(x.price||0),0),list=k=>db.items.filter(x=>x.k==k),btn=(t,f,c='plain')=>'<button class="'+c+'" onclick="'+f+'">'+t+'</button>',add=(k,t='＋ 添加',c='primary')=>btn(t,"edit('"+k+"')",c)
function page(i){p=i;render()}
function row(x){return '<section class=item><div><b>'+esc([x.time,x.mode,x.name||labels[x.k]].filter(Boolean).join(' · '))+'</b><br><small>'+esc([x.date,places[x.place]&&x.place,x.end&&'至 '+x.end,x.duration,x.arrival&&'抵达 '+x.arrival,x.status,x.price&&money(+x.price),x.note].filter(Boolean).join('　'))+'</small>'+links(x)+'</div>'+btn('编辑',"edit('"+x.k+"',"+db.items.indexOf(x)+")")+'</section>'}
function render(){
let a=db.items,total=sum(a),info=db.info,y=db.days[d],k=d==0?'go':d==4?'back':'',route=k=='go'?'北京 → 西双版纳':'西双版纳 → 北京'
banner.innerHTML='北京　往返　西双版纳<h1>西双版纳跨年之旅</h1>2026.12.29 — 2027.01.02　 ·　5 天 4 晚'
tabs.innerHTML=pages.map((t,i)=>btn(t,'page('+i+')',p==i?'active':'')).join('')
let budget='<article><div class=row><h3>预计总支出</h3>'+btn('管理预算','page(4)')+'</div><div class=sum>'+money(total)+'</div><small>'+(info.limit?'预算余额 '+money(info.limit-total):'尚未设置预算上限')+' · '+a.filter(x=>chosen(x)&&!x.price&&x.k!='task').length+' 项待报价</small></article>'
let group=t=>'<article><div class=row><h2>'+labels[t]+'</h2>'+add(t)+'</div>'+list(t).map(row).join('')+(!list(t).length?'<p class=muted>尚未添加'+labels[t]+'</p>':'')+'</article>'
let travel=t=>'<article><h2>'+labels[t]+' · '+(t=='go'?dates[0]:dates[4])+'</h2><p class=muted>'+(t=='go'?'北京 → 西双版纳':'西双版纳 → 北京')+'</p>'+types.map(m=>'<section class=item><b>'+m+'</b>'+btn('＋ 方案',"edit('"+t+"',-1,'"+m+"')")+'</section>'+list(t).filter(x=>x.mode==m).map(row).join('')).join('')+'</article>'
if(!p){
let arr=a.filter(x=>chosen(x)&&(x.date==dates[d]||x.k==k||x.k=='stay'&&dates.indexOf(x.date)<d&&dates.indexOf(x.end)>d)).sort((x,y)=>(x.time||'99').localeCompare(y.time||'99'))
view.innerHTML='<div class=days>'+dates.map((t,i)=>btn('星期'+'二三四五六'[i]+'<b>'+t+'</b>','d='+i+';render()',d==i?'on':'')).join('')+'</div><div class=grid><article><div class=row><h2>'+dates[d]+(k?' · '+(d?'返程':'出发'):'')+'</h2>'+add('plan','＋ 添加安排')+'</div>'+(k&&!list(k).some(chosen)?'<section class=item><span class=icon>✈</span><div><b>'+route+'</b><br><small>交通方式与时间待定</small></div>'+btn('选择交通','page('+(d?5:1)+')')+'</section>':'')+arr.map(row).join('')+(!arr.some(x=>x.k=='plan')?'<section class=item><span class=icon>◷</span><div>自由安排<br><small>可添加活动、用餐或临时计划</small></div>'+add('plan','＋ 添加','plain')+'</section>':'')+(d<4&&!arr.some(x=>x.k=='stay')?'<section class=item><span class=icon>⌂</span><div>当晚住宿待定</div>'+btn('选择住宿','page(2)')+'</section>':'')+'</article><aside><article><div class=row><h3>天气与变更</h3>'+add('day','编辑','plain')+'</div><div id=wx></div><div class=row><a href="https://open-meteo.com/" rel="noreferrer" target="_blank">Open-Meteo</a><button class=plain onclick="cache.clear();render()">刷新预报</button></div><p class=muted>按行程地区查询，未指定时默认景洪市。'+esc(y.weather?' 手动记录：'+y.weather:'')+'</p><div class=muted style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc([y.event,y.note].filter(Boolean).join('\n')||'暂无活动信息或临时变更')+'</div></article><br>'+budget+'</aside></div>'+(info.note?'<p>'+esc(info.note)+'</p>':'')
weather(arr)
}else view.innerHTML=p==1?'<p>同方向仅保留一个已选或已预订方案。切换后，原方案转为待定。</p><div class=grid>'+travel('go')+travel('back')+'</div>':p==5?'<div class=grid>'+travel('back')+group('task')+'</div>':p==4?'<div class=grid><article><div class=row><h2>预算明细</h2>'+add('info','设置上限')+'</div>'+['go','back','stay','spot','plan','cost'].map(t=>'<section class=item>'+labels[t]+'<b>'+money(sum(list(t)))+'</b></section>').join('')+'<small>按整单金额统计，待定方案不计入，空价暂按零元计算。</small></article><aside>'+budget+'<br>'+group('cost')+'</aside></div>':'<p class=muted>选定后自动加入对应日期与预算。</p>'+group(p==2?'stay':'spot')
}
function edit(k,i=-1,m='飞机'){
let x=i>=0?db.items[i]:k=='day'?db.days[d]:k=='info'?db.info:{},trip=['go','back'].includes(k)
function field(n,l,t='text',v=''){let z=x[n]??v;return '<label>'+l+(Array.isArray(t)?'<select name='+n+'>'+t.map(o=>'<option '+(o==z?'selected':'')+'>'+o+'</option>').join('')+'</select>':t=='area'?'<textarea name='+n+'>'+esc(z)+'</textarea>':'<input name='+n+' value="'+esc(z)+'" type='+t+(t=='number'?' min=0 step=0.01':'')+'>')+'</label>'}
form.innerHTML='<div class=row><h2>'+labels[k]+'</h2><button type=button onclick="box.close()">关闭</button></div>'+(k=='info'?'<p>12 月 29 日出发，1 月 2 日返程</p>'+field('limit','总预算（元）','number'):k=='day'?field('place','当天预报地区（优先于行程地区）',options)+field('weather','手动天气记录')+field('event','活动信息与来源','area'):(trip?field('mode','交通方式',types,m):'')+field('name',trip?'班次 / 车站或机场':'名称')+(trip?'':field('date',k=='stay'?'入住日期':'日期',k=='stay'?dates.slice(0,4):dates,dates[k=='stay'?Math.min(d,3):k=='task'?4:d]))+(k=='stay'?field('end','退房日期',dates.slice(1),dates[Math.min(d+1,4)]):field('time',trip?'出发时间':'时间','time'))+(trip?field('arrival','抵达日期与时间')+field('duration','全程耗时（含接驳）'):'')+(trip||['stay','spot'].includes(k)?field('status','选择状态',state):k=='task'?field('status','完成情况',['待办','已完成']):'')+(k!='task'?field('price','预计总费用（元）','number'):''))+(['plan','spot','stay'].includes(k)?field('place','所在地区（用于天气预报）',options):'')+(['plan','spot'].includes(k)?'<div id=urls></div><button type=button onclick="addLink()">＋ 添加相关链接</button>':'')+field('note','备注','area')+'<div class=row>'+(i>=0?'<button type=button id=del>删除</button>':'<span></span>')+'<button class=primary>保存</button></div>'
if(form.querySelector('#urls'))(x.links||[]).forEach(addLink)
if(i>=0)form.querySelector('#del').onclick=()=>{if(confirm('删除这条记录？')){db.items.splice(i,1);save()}}
form.onsubmit=e=>{e.preventDefault();let v={k,...Object.fromEntries(new FormData(form))}
if(['plan','spot'].includes(k)){
v.links=[]
for(let r of form.querySelectorAll('#urls section')){
let [title,url]=Array.from(r.querySelectorAll('input'),e=>e.value.trim())
if(!title&&!url)continue
if(!safe(url))return alert('请输入完整的 http 或 https 网址')
v.links.push({title,url:safe(url)})}}
if(k=='stay'&&dates.indexOf(v.date)>=dates.indexOf(v.end))return alert('退房日期应晚于入住日期')
if(k=='info')db.info=v;else if(k=='day')db.days[d]=v;else{if(trip&&chosen(v))list(k).forEach(o=>o.status='待定');db.items[i<0?db.items.length:i]=v;if(!p&&v.date)d=dates.indexOf(v.date)}save()}
box.showModal();box.scrollTop=0}
function save(){try{localStorage.setItem('trip27',JSON.stringify(db))}catch{foot.textContent='浏览器无法保存，请勿关闭页面'}box.close();render()}
render()
