// Shared deterministic retrieval and prompt compiler. No I/O.
const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s，、。！!？?「」“”'’‘.\-_/]+/gu,'')
const apiVersion='1.2.1', vocabularyVersion='1.1'
// Only high-confidence problem / goal families. These rank suggestions, not mandates.
const problems=[
 [/(弹窗|面板|弹出|转场|窗口|菜单|出现|切换).*(硬|突兀|突然|僵|太冲|不自然|生涩|吓一跳)|硬邦邦.*弹/,[23,24,22],'试短缓出，让面板逐渐停稳。先确认没有加载卡顿。'],
 [/(动画|动效|转场|过渡|切换).*(拖|磨蹭|迟缓|慢吞吞|太慢|不(?:够|太)?(?:利落|干脆|爽快))/,[23,24],'先缩短过渡，确认等待耗时是否来自数据。'],
 [/(挤|透口气|喘口气|喘不过气|太密|没.*呼吸|塞得满)/,[86,87],'拉开组间距，在窄屏检查换行。'],
 [/(字|阅读|读起|看久).*(费劲|费力|吃力|累|辨认|模糊|发灰|不清|看不|太淡|难读)/,[89,87],'先检查实际背景上的文字对比，再看字号和行距。'],
 [/(按|点|触摸).*(没.*(感觉|反馈|反应|动静)|不像.*按|不明显)/,[40,26,85],'先让操作立即可见，再反馈真实结果。'],
 [/(滚|滑动|拖动).*(不.*跟手|迟钝|脱节|滞后|卡顿|延迟|慢半拍)/,[46,90],'先排查主线程阻塞、额外延迟和滚动劫持，不必增加动效。'],
 [/(背景|底图|壁纸).*(抢|显眼|喧宾|干扰|花|刺眼)/,[15,89],'先降低背景对比或简化底图，局部模糊仅为备选。'],
 [/(空间感|纵深|立体感|层次感)/,[13,14,86],'先以留白和轻投影建立层次。'],
 [/(廉价|粗糙|不够精致|塑料感|不高级|不够高级|不够细腻)/,[86,87,13],'先核对对齐、留白和字号层级，再决定是否需要材质。'],
 [/(别|不|避免|禁止).*(晃|抖动|摇摆|眩晕)/,[90,24],'取消往复位移，可选轻淡入。']
]
const routes=[
 [/^(?:用|保留|留下|继续用)玻璃(?:效果|质感)?$/,[2]],
 [/^(?:用|保留|留着|留下|加|想要|想加|要|增加|希望有)?(?:一点|一些)?(?:柔和|轻微|轻|浅)?阴影$/,[13,14]],
 [/滚.{0,20}(一帧|倒着|逐格|倒退)|一帧一帧.{0,8}(倒|滑|走)|逐帧.{0,10}滚/,[50,46],'需要逐帧定位时按滚动进度选帧，反向滚动应回到原帧。'],
 [/滚轮往回滑|滚动.{0,6}反向/,[46,50]],
 [/键盘tab|tab.{0,10}(切|位置|看不|找不)|焦点.{0,5}哪里/,[88]],
 [/弹窗.{0,10}(别弹|不要弹|不要回弹|不要反弹)|完全不回弹/,[23,22],'用缓出，或将弹簧阻尼比设为 1。'],
 [/按钮.{0,5}(点不准|误触|太小)|手指.{0,6}(点错|按错)/,[91,88]],
 [/导航.{0,5}(固定|不动|贴顶|吸顶)|顶栏.{0,4}(一直|固定)/,[67,47]],
 [/拉.{0,6}(尽头|到底|边缘).{0,5}弹/,[82]],
 [/踩空|离开.{0,4}(平台|悬崖|边缘).{0,8}跳/,[83]],
 [/间距.{0,5}(统一|太挤)|挤在一起|留点空/,[86,87]],
 [/弹簧.{0,4}(别弹|不回弹)/,[22]],
 [/苹果.{0,12}(质感|高级|细腻|风格|感觉)|高级.{0,10}(界面|苹果|设计)|apple.*(ui|design)/i,[86,87,13,23,2],'先统一间距、字号层级和对齐，用轻阴影区分层次。交互及时反馈，透明材质只用于少量浮层。'],
 [/弹性|弹簧|阻尼|弹(出来|窗).*弹|有点弹|轻弹|回弹.{0,4}(自然|克制)/,[22,30,23],'优先调整阻尼。需要完全不回弹时改用缓出。'],
 [/搜索框.{0,6}(停|等|别)|每(敲|输|打).{0,9}(搜|查|刷新|请求)|打完.{0,4}(搜|查)|输入.{0,6}(频繁|停止|停下|停顿)|别.{0,4}刷新/,[76,75],'区分输入法选字与提交。'],
 [/刚.{0,5}(边缘|平台|踩空)|走出.{0,5}跳|跳跃.{0,4}宽容/,[83]],
 [/击中|命中|打击感/,[31,32]],
 [/滚.{0,8}(视频|倒放|逐帧)|视频.{0,6}滚/,[50,46]],
 [/滚.{0,8}(出现|进场|显示)/,[44]],
 [/文字.{0,6}(跟|随).{0,4}(音乐|节拍)|字幕.{0,4}节奏/,[53]],
 [/不想.{0,5}(选项|设置)|藏.{0,5}高级|太多.{0,3}(按钮|选项)/,[78]],
 [/键盘.{0,6}(定位|在哪|焦点|选中)/,[88]],
 [/字.{0,4}看不清|文字对比度/,[89,61]],
 [/撤回|撤销|误删/,[79]],
 [/毛玻璃|磨砂/,[2,15]],
 [/搜索.{0,4}(提示|建议|候选)/,[75]],
 [/点赞.{0,8}(失败|先|马上|立刻)/,[84]],
 [/一张一张|依次出现|逐个出现/,[21]],
 [/不(要|想).{0,4}(晃|弹跳)|减少动画/,[90,23]]
]
function rank(db,query,category='',limit=5,strict=false){
 const q=normalize(query), items=db.filter(x=>!category||x.category===category)
 const route=[...routes,...problems].find(([re])=>re.test(q))
 const ranked=[]
 for(const x of items){
  const fields=[x.cn,x.en,...x.aliases].map(normalize)
  let score=!q?1:0
  if(q && (/^#?\d+$/.test(q)&&+q.replace('#','')===x.id||fields.includes(q)))score=1000
  else if(q){
   for(const f of fields){
    if(f.length>=2&&q.includes(f))score=Math.max(score,90+f.length)
    if(!strict&&f.includes(q))score=Math.max(score,60)
    if(!strict&&q.length>2&&f.length>=4){
     let hits=0;for(let j=0;j<f.length-1;j++)hits+=+q.includes(f.slice(j,j+2))
     if(hits>=2&&hits/(f.length-1)>=.45)score=Math.max(score,48+hits)
    }
   }
   if(normalize(x.category)===q)score=Math.max(score,45)
   if(!strict&&normalize([x.intro,x.use,x.definition,x.category].join(' ')).includes(q))score=Math.max(score,25)
   const n=route?.[1].indexOf(x.id)??-1
   if(n>=0)score=500-n*10
   if(strict&&score<45)score=0
  }
  if(score)ranked.push({x,score})
 }
 return {hint:route?.[2]||'',items:ranked.sort((a,b)=>b.score-a.score).slice(0,limit).map(r=>r.x)}
}


// Scope a restriction to a clause. Never build a request merely because a word matched.
const hardStop=/(?:不(?:要|用|再|想|需要|允许|可以|能|可|得|希望|必|许)?|别|禁止|避免|不能有|杜绝)(?:再|有|发生|出现|产生|让它|让|任何|明显的|一点|有任何|发生任何|再有|任何形式的|出现任何){0,3}(?:回弹|反弹|超调|过冲|越界|越过|冲过|超过终点|弹跳|来回弹|弹(?!簧|性|窗|出))|(?:零|无)(?:回弹|超调|过冲)|(?:no|without)overshoot|(?:回弹|反弹|超调|过冲)(?:先|也|给我)?(?:关了|关掉|关闭|停用)|(?:关了|关掉|关闭|停用)(?:弹簧(?:动画)?的)?(?:回弹|反弹|超调|过冲)/i
const soften=/(?:别|不用|不要|不需要|不必|不能|不想|避免|不宜)(?:做得|显得|表现得|弄得|加得|调得|有|那么|这么|过于|特别)*(?:太|过分|明显|夸张|强烈|浓重|刺眼|亮眼|过度)|弱一?点|轻一?些|轻一?点|淡一?点|低调|收敛|收一?点|克制|减弱|弱化|调低|减轻|太明显|太重|太浓|过强|轻微|降低强度|小一?点|少一?点/
const negative=/(?:停止(?:使用|采用|添加|显示|应用|启用|制作)|停止(?=播放)|去除|杜绝|舍掉|勿用|请勿|不要|没有|没用|没必要|免去|不含|不提供|未启用|未使用|不设|不准备|不打算|不再用|不安排|不再|不需要|无需|不用|不想|不希望|不喜欢|不加|不做|不采用|不使用|不启用|不保留|不允许|不可以|不能|不得|不准|不要用|去掉|取消|关闭|关了|关上|停掉|停了|关一下|移除|禁用|禁止|排除|拒绝|避免|舍弃|删掉|去除|撤掉|拿掉|弃用|停用|关掉|放弃|舍去|不考虑|不选|不支持|不显示|不应|不打算|(?<![差区特分个类级识辨判鉴性离告])别(?!名)|莫用|不带|无须|\bno\b|without\b|avoid\b|disable\b|remove\b|\bnot\b|don't\b|do not\b)/i
const askOnly=/(什么意思|是什么|什么是|有何区别|怎么理解|什么含义|有啥用|是啥|解释|含义|(?<!自)定义|原理|科普|介绍一下|和.{1,16}的区别|什么叫|了解一下|有什么用|有什么区别|what is|explain\b|meaning of)/i
const conceptGroups=[
 [/玻璃|glass/i,[2,15,20]],[/动效|动画|animations?$/i,[...Array.from({length:12},(_,i)=>21+i),40,44,46,50,53,54,55,57,58,59,60,62]],
 [/阴影|投影/,[12,13,14]],[/弹簧|弹性/,[22,30]],[/固定|吸顶|粘住/,[67,47]],[/渐变/,[6,7,17,42,56]],[/模糊/,[15,2]],[/回弹|反弹|越界|超调/,[22,30]]
]
function mentions(db,clause){
 const key=normalize(clause), found=[]
 for(const x of db){
  const names=[x.cn,x.en,...x.aliases].map(normalize)
  for(const name of names){
   const at=key.indexOf(name)
   if(at>=0)found.push({id:x.id,at,end:at+name.length})
  }
 }
 // Long labels own nested words, e.g. 文字对比度 and 颜色对比.
 return [...new Set(found.filter(a=>!found.some(b=>b.at<=a.at&&b.end>=a.end&&b.end-b.at>a.end-a.at)).sort((a,b)=>a.at-b.at).map(a=>a.id))]
}
// Resolve a refusal after its object before splitting a replacement into clauses.
const refusal=/(?:就|先|还是|干脆|也|都|可以|暂时|直接|给我)*(?:免了|免掉|免去|算了|作罢|省了|省掉|省去|略过|跳过|作废|撤了|删了|拿掉|去掉|关掉|关闭|关了|关上|关一下|关一关|(?<![开相有无])关|停掉|停了|停用|禁用|删掉|取消|舍弃|去除|撤掉|移除|不要了|不需要了|不用了|不必了|不想要了|不做了|不留了|不加了|不考虑了|不保留了)(?:吧|了|啊|哈|啦|哦)*$/u
// Determine speech act before interpreting verbs. A question about an action does not request it.
const compareQuestion=/(?:差别|区别|差异|异同|有(?:何|啥|什么)分别|差在哪|有何特别之处|一样不一样|不同之处|(?:有何|有什么|有啥|有什么地方|有多大|何处|哪里|哪儿|哪些地方|怎么)(?:不同|不一样)|(?:不同|不一样)在哪|(?:怎么|如何|怎样)(?:区分|选|分辨|比较)|哪(?:个|种)(?:更|好|适合)|(?:一样|相同|一回事)吗|比较一下|对比一下|\bvs\.?\s|difference between|compare\b)/i
const offVerb=/(?:关[了掉上]|关闭|关一下|关一关|停掉|停了|停用|禁用|取消|去掉|移除|撤掉|删掉|免了|算了|(?<![开相有无])关(?=吧|啦|啊|哦|$))/
function inquiry(raw){
 const q=raw.replace(/(?:不要|不用|别)(?:跟我|给我)?解释/g,'')
 return askOnly.test(q)||compareQuestion.test(q)||/(?:我想|想要|只想|只需|只要)了解|只问|只想知道|是干嘛的|开关在哪|如何使用|怎么用|^(?:请|帮我)?(?:识别|辨别|鉴别)/.test(q)||
  (offVerb.test(q)&&/怎么|如何|怎样|为什么|为啥|什么|哪[里个种儿]|何时|还能|会不会|能否恢复|是不是|[?]|[吗么呢]$|[了掉]没有$/.test(q))
}
// Do not treat a negated cancellation or a conditional as an instruction to disable.
function conflictingOff(part){
 if(/(?:别|不要|不用|不能|不必|禁止|不许|不想|不准)(?:再|把|将|给我|先|急着|轻易)*关(?!键|联|系)/.test(part))return true
 const action=offVerb.exec(part)
 if(!action)return false
 const prefix=part.slice(0,action.index)
 return negative.test(prefix)||/不(?:要|用|该|必|能|许|准|得)?(?:再|给我|把|将)?$|请勿|莫要/.test(prefix)||
  /如果|假如|一旦|之后|以后|就会|再打开|重新打开|打开后|是否|能不能|要不要|还是开|没关|还没|关不了|关不掉|(?:关闭|关掉).{1,12}(?:时|之后|期间)/.test(part)
}
const plainBase=/(?:纯色|实色|不透明)(?:背景|底色|底)?/
const glassSurfaces=[2,15,20]
const grouped=phrase=>conceptGroups.filter(([re])=>re.test(phrase)).flatMap(([,ids])=>ids)
// A request to leave existing state untouched is neither adoption nor removal.
// Do not infer the current value from the dictionary defaults. "不要动效" is an exclusion.
const keepVerb=/(?:别|勿|(?<!固定|纹丝|一动|静止|原地)不(?:要|用|必|能|许|需要|想|希望|允许)?|无需|禁止)(?:再|去|给我|随意|随便|擅自|对其)*(?:(?:把|将|对).{1,32}?)?(?:改|修改|更改|变更|调整|碰|动(?!画|效|态|作|感|力|线|图|词))/
const keepValue=/(?:保持|维持|保留|沿用)(?:现有|现在|当前|已有|原来|原有|原先|原本)|原样|原状|维持现状|保持现状|不变|照旧|维持原值|原封不动/
function preserveState(s){
 const compact=s.replace(/\s/g,'')
 return keepVerb.test(compact)||keepValue.test(compact)
}
function scope(db,text,forced){
 // Normalise direction before polarity. Numeric edits keep the named effect.
 // A term can end exactly where an imperative 别 begins (e.g. 主视觉区 + 别关).
 const raw=text.normalize('NFKC').trim()
  .replace(/[差区特分个类级识辨判鉴性离告](?=别(?:关|用|加|开|删|去|移|停|取消|太))/g,(c,i,s)=>
   db.some(t=>s.slice(0,i+1).endsWith(t.cn))?c+' ':c)
  .replace(/(?:不能|不可|不得|不能够)(?:没有|少了?|缺少|缺失|缺了?|缺)|不可或缺|少不了|不能不(?:用|要|加|保留)/g,'必须有')
 if(inquiry(raw)){
  const ids=mentions(db,raw)
  return {explain:true,positive:ids,named:ids,excluded:new Set(),limits:[]}
 }
 // Separate protected clauses before normalising negatives and replacements.
 // Only independent, unambiguous exclusions may survive in a mixed request.
 const clauses=raw.split(/[,。;!?\n]+|但是|不过|同时|然后|但(?!凡)/).map(s=>s.trim()).filter(Boolean)
 const protectedParts=clauses.filter(preserveState)
 if(protectedParts.length){
  const locked=new Set(),excluded=new Set(),limits=[...protectedParts]
  for(const part of protectedParts){
   const ids=mentions(db,part)
   for(const n of ids.length?ids:grouped(part))locked.add(n)
  }
  // Reuse the normal object rules only on independent, unprotected clauses.
  for(const part of clauses){
   if(preserveState(part))continue
   const other=scope(db,part)
   if(other.uncertain||other.explain||!other.excluded.size)continue
   if([...other.excluded].some(n=>locked.has(n)))continue
   for(const n of other.excluded)excluded.add(n)
   limits.push(...other.limits)
  }
  const ids=mentions(db,raw)
  if(forced)ids.unshift(forced)
  return {preserve:true,uncertain:true,positive:ids,named:[],excluded,limits}
 }
 let ambiguousSwap=false
 const words=raw
  // Split adjacent commands before deciding which side of the verb owns the effect.
  .replace(/(关了|关掉|关闭|停用|禁用|停掉)(?:吧|了)?\s*(?:再|然后)?(?=换用|换成|改用|改成|换为|替换为|只用|只要|只留|只保留|保留|留下|留着|改为|加上|启用|用(?!户))/g,'$1,')
  .replace(/(关了|关掉|关闭|停用|禁用|停掉)([^,。;!?\n]{1,32}?)(?=(?:只保留|保留|只留|留下|再用|改用|换用).)/g,'$1$2,')
  .replace(/(免了|算了|去掉|不要了|不用了)(?:吧)?(?=换成|改用|改成|换为|替换为|只用|只要|只保留|保留)/g,'$1,')
  .replace(/,\s*(?=(?:换成|换为|改用|改为|改成|替换成|替换为|换用)(?!\s*[-+.\d]))/g,(comma,index,source)=>{
   const left=source.slice(0,index).split(/[,。;!?\n]/).pop().trim()
   return negative.test(left)||refusal.test(left)?comma:''
  }).split(/[,。;；!?！？\n]+/).map(s=>{
  s=s.trim().replace(/^(?:请)?(?:不要|不用|别)(?:跟我|给我)?解释(?:了)?$/,'')
  // Keep the old object explicit even without punctuation before the new one.
  if(refusal.test(s))return s
  const swap=s.match(/^(.+?)(?:改用|换用|改成|换成|改为|换为|转为|替换成|替换为)(.+)$/)
  const reverse=s.match(/^(?:请)?(?:改用|采用|使用|用|拿)?(.+?)(?:替代|取代|代替|替换掉)(.+)$/)
  if(!swap&&!reverse)return s
  const [,a,b]=swap||reverse
  const [from,to]=swap?[a,b]:[b,a]
  if(negative.test(s)||/^(?:约|为)?\s*[-+.\d]/.test(to))return s
  if(swap&&/(?:强度|半径|时长|间距|频率|阻尼比|宽度|时间|参数|高度|值|大小|透明度|幅度)$/.test(from))return s
  if(/保留|继续用/.test(from))ambiguousSwap=true
  return '去掉'+from.replace(/^(?:请)?(?:把|将)/,'')+',改用'+to
 }).join(',')
 const parts=words.replace(/(不要|别用|不用|去掉|移除|取消)([^,;。!?]{2,24}?)(?:只要|只用|保留|想要|换用|改做|转用|加上|需要|要用|而要|而用|要(?!太|那么))/g,'$1$2,').split(/[,。;；!?！？\n]+|(?:但是|不过|而是|而要|而用|同时|但(?!(?:是|凡))|改成|改用|换成|换为|替换为|改为|然后|转而)/i).map(t=>t.trim()).filter(Boolean)
 const excluded=new Set(), positive=[], limits=[], named=new Set()
 let uncertain=/(不是不|不要取消|不要去掉|不要关掉|别去掉|别取消|不排除|不要禁用|并非不|不是不要|不一定|别把.*(?:去掉|删|取消)|不要.*(?:去掉|取消|关掉)|是否|要不要|能不能|还是用|可不可以)/.test(words)
 let bounce=false
 const swapMarker=/(?:改成|改用|换成|换为|替换为|改为|而是|转而|换用|替换成)(?!\s*[+\-.\d])/
 const swaps=words.split(swapMarker)
 const replace=swaps.length>1
 if(ambiguousSwap)uncertain=true
 for(const tail of swaps.slice(1)){
  const to=tail.split(',')[0].trim()
  if(!plainBase.test(to)&&!mentions(db,to).length&&!/^约?\s*[-+.\d]/.test(to))uncertain=true
 }
 const explicitSpring=forced===22||/弹簧|弹性|阻尼|spring/i.test(words)
 let fallback=false,adjust=false,context=forced
 const deny=ids=>ids.forEach(n=>excluded.add(n))
 const joiner=/(?<!柔)和|与|以及|还有|、/
 function completeList(object,ids){
  for(const segment of object.split(joiner)){
   if(mentions(db,segment).length)continue
   if(/边框|边线|描边/.test(segment))ids.push(17)
   else if(grouped(segment).length)ids.push(...grouped(segment))
   else uncertain=true
  }
 }
 for(let part of parts){
  // "关闭毛玻璃的阴影" has the same target as "毛玻璃的阴影关闭".
  const child=part.match(/^(?:请|请先|先|帮我)?(?:关闭|关掉|关了|去掉|移除|取消)(.+的(?:阴影|投影|边框|边线))$/)
  if(child&&!joiner.test(child[1]))part=child[1]+'关闭'
  part=part.replace(/^(请|帮我|先|直接|请先)?关(?!闭|掉|了|上|一下|一关|系|联|键|于|注)(?=.{2,})/,'$1关闭')
  const k=normalize(part)
  const m=mentions(db,part)
  const literal=db.find(x=>[x.cn,x.en,...x.aliases].some(f=>normalize(f)===k))
  if(literal){
   positive.push(literal.id);named.add(literal.id);context=literal.id
   continue
  }
  if(conflictingOff(part)||offVerb.test(part)&&/(?:留着|保留|留下|别动)$/.test(part)){uncertain=true;continue}
  const local=rank(db,part,'',4,true).items.map(x=>x.id)
  const decline=refusal.exec(part)
  if(decline&&explicitSpring&&!joiner.test(part)&&hardStop.test(k)&&/(?:回弹|反弹|超调|过冲)(?:先|也|给我)?(?:关了|关掉|关闭|停用)[吧啊哈啦哦]*$/.test(k)){
   bounce=true;deny([30]);positive.push(22);limits.push('不回弹，不越过终点');continue
  }
  if(decline){
   const object=part.slice(0,decline.index).trim()
   // A negated cancellation, a retained object or mixed owners need confirmation.
   if(negative.test(object)||/必须|保留|留下|继续用/.test(object)){
    uncertain=true;continue
   }
   const bareObject=object.replace(/^(?:请|把|将|这个|那个|它|这项|这种|效果|样式)+/,'')
   const ids=m.length?[...m]:grouped(object)
   const number=bareObject.match(/^(?:第|#|编号)?\s*(\d+)(?:号|项)?$/)
   if(number&&db.some(x=>x.id===+number[1]))ids.push(+number[1])
   // Coordinated objects are peers. A possessive suffix describes a child property.
   if(joiner.test(object)){
    completeList(object,ids)
   }else if(m.length&&/(边框|边线|阴影|投影)$/.test(object)&&!m.some(n=>[12,13,14,17].includes(n))){
    const suffix=object.match(/(边框|边线|阴影|投影)$/)[0]
    deny(/边/.test(suffix)?[17]:[12,13,14]);limits.push('排除'+suffix);positive.push(...m);continue
   }
   if(!ids.length&&/边框|边线|描边/.test(object))ids.push(17)
   if(!ids.length&&!bareObject&&context)ids.push(context)
   if(!ids.length&&local.length&&/磨砂|吸顶/.test(object))ids.push(local[0])
   if(!ids.length){uncertain=true;continue}
   deny(ids)
   limits.push('排除'+(bareObject?object.replace(/^(?:请|帮我|麻烦|把|将)+/,'').replace(/给我?$/,''):db.find(x=>x.id===ids[0])?.cn))
   continue
  }
  const isStop=hardStop.test(k)&&!/(回弹幅度|越界回落|越界效果)/.test(k)
  if(/免了|算了|作罢|省掉|免掉/.test(k)){uncertain=true;continue}
  const neg=negative.exec(part)
  const problem=problems.some(([r])=>r.test(k))
  // A bare negative character in a modifier does not govern the rest of a sentence.
  // Treat it as an exclusion only at a complete label boundary.
  if(!neg&&!isStop&&!problem&&m.length){
   const direct=m.filter(n=>{
    const term=db.find(x=>x.id===n)
    return [term.cn,term.en,...term.aliases].some(label=>{
     const name=normalize(label),idx=k.indexOf(name)
     return idx>0&&/[无勿非不]$/.test(k.slice(0,idx))&&/^(?:$|的|效果|样式|设计|了)/.test(k.slice(idx+name.length))
    })
   })
   if(direct.length){
    deny(direct);limits.push(part)
    positive.push(...m.filter(n=>!direct.includes(n)));continue
   }
   const firstTerm=db.find(x=>x.id===m[0])
   const index=Math.min(...[firstTerm.cn,firstTerm.en,...firstTerm.aliases].map(f=>k.indexOf(normalize(f))).filter(n=>n>=0))
   if(index>1&&/^(无|不|非)/.test(k)){
    const qualifier=k.slice(0,index).replace(/的$/,'')
    if(/^无(?:边框|描边|边线)/.test(qualifier))deny([17])
    limits.push(qualifier)
   }
  }
  const weakening=soften.test(k)
  const deniesTerm=neg&&mentions(db,part.slice(neg.index+neg[0].length)).includes(76)
  const isTrigger=!deniesTerm&&!k.includes('防抖')&&/每(敲|打|输)|打完.*查|停.*再搜|频繁.*(请求|刷新)/.test(k)&&local[0]===76
  const target=forced||m[0]||local[0]||context
  if(isStop&&!/不要弹簧|取消弹簧|别用弹簧|禁用弹簧/.test(part)){
   bounce=true;deny([30])
   if(explicitSpring)positive.push(22)
   else positive.push(23)
   limits.push('不回弹，不越过终点')
   continue
  }
  if(neg&&!isTrigger&&!(problem&&/没有(?:反应|感觉|反馈|重点)/.test(part))){
   const before=part.slice(0,neg.index),after=part.slice(neg.index+neg[0].length)
   const right=mentions(db,after),left=mentions(db,before)
   // In “不要遮住正文的…”, the action has its own object. Ask before rejecting the host.
   const modifier=after.indexOf('的')
   if(modifier>0&&right.length&&!mentions(db,after.slice(0,modifier)).length&&
      /[挡住影响占盖耗丢挤压破坏干扰]/.test(after.slice(0,modifier))){
    uncertain=true;positive.push(...right);continue
   }
   const byNumber=after.match(/^(?:第|#|编号)?\s*(\d+)(?:号|项|$)/)
   if(byNumber&&db.some(x=>x.id===+byNumber[1]))right.push(+byNumber[1])
   const restrictions=weakening&&/^(?:做得|表现得|显得|弄得|加得|那么|这么|过于|特别|有|调得)*(太|过分|明显|夸张|强烈|浓重|刺眼|过度)/.test(after)
   if(!restrictions){
    // With a closing verb between two effects the attachment is ambiguous.
    // Never infer that the object before it should be enabled.
    if(offVerb.test(neg[0])&&left.length&&after.trim()){
     const property=/^(?:阴影|投影|边框|边线|描边)$/.test(after.trim())
     if(!property||/把|将/.test(before)||neg[0]==='关了'){uncertain=true;continue}
    }
    let ids=[...right]
    if(joiner.test(after)&&offVerb.test(neg[0]))completeList(after,ids)
    if(!right.length&&/^(?:再|添加|有|加|用|显示|使用|保留)*(?:边框|描边|轮廓线|边线)$/.test(after)){
     deny([17]);limits.push('无边框');positive.push(...left);continue
    }
    const group=conceptGroups.find(([test])=>test.test(after))
    if(!ids.length&&group)ids=grouped(after)
    if(!ids.length&&/晃|摇摆|抖动/.test(after)){deny([22,30,34,62]);positive.push(90,24)}
    else if(!ids.length&&/花哨|太花|装饰|复杂/.test(after))limits.push('保持克制，避免多余装饰')
    else{
     if(!ids.length&&(!after||/^(了|它|这个|这种效果|这个效果|了吧|掉|使用|需要|保留)$/.test(after)))ids=left.length?left:local.slice(0,1)
     if(!ids.length&&local.length&&/^(?:再|让|用|继续|使用|采用|加上|设置|启用|出现|有)*.{0,5}(?:吸顶|固定|磨砂|虚化|模糊|动画|弹性|晃动)$/.test(after))ids=local.slice(0,1)
     if(/\d/.test(after)&&!byNumber&&!right.length)uncertain=true
     if(!ids.length&&target&&(!after||/^(了|这个|它|这种效果|这个效果|了吧)$/.test(after)))ids=[target]
     if(!ids.length){uncertain=true;positive.push(...left,...local)}
     deny(ids)
     if(right.length||group)for(const n of left)if(!excluded.has(n)){positive.push(n);named.add(n)}
    }
    limits.push(part)
    continue
   }
  }
  if(weakening&&/花哨|装饰/.test(part))limits.push('避免过度装饰')
  if(weakening||/太慢|快一点|慢一点|提速|拖泥带水|\d/.test(k))adjust=true
  if(plainBase.test(part)&&(replace||excluded.size>0||/只用|只要|仅用/.test(part))){fallback=true;limits.push('改用不透明实色底');continue}
  const ids=m.length?m:local
  if(ids.length){
   positive.push(...ids)
   m.forEach(n=>named.add(n))
   context=ids[0]
  }
 }
 if(forced&&replace&&/^(?:改用|改成|换成|换为|替换为|改为|换用|替换成)/.test(words)&&!positive.includes(forced)){
  deny([forced]);limits.push('排除'+db.find(x=>x.id===forced)?.cn)
 }
 if(fallback){
  if(positive.some(n=>glassSurfaces.includes(n))&&(!replace||/保留|继续用/.test(raw)))uncertain=true
  deny(glassSurfaces)
 }
 if(forced&&!excluded.has(forced))positive.unshift(forced)
 if(excluded.has(22)&&explicitSpring&&bounce)uncertain=true
 if(positive.includes(22)&&bounce&&/阻尼比[^0-9]{0,5}0?\.\d+/.test(raw))uncertain=true
 if(excluded.size&&positive.some(n=>excluded.has(n))&&!bounce&&(!fallback||/保留/.test(raw)))uncertain=true
 return {explain:false,uncertain,excluded,positive,named:[...named].filter(n=>!excluded.has(n)),limits,replace,fallback,adjust,bounce}
}


// Short dimensions belong to the active effect, not every number with the same unit.
const dimensionNames=[
 [/宽度$/,['宽度','宽']],
 [/高度$/,['高度','高']],
 [/字号$/,['字号','字体大小']],
 [/起始尺寸$/,['尺寸','大小','缩放','初始尺寸','起始大小','缩放比例']],
 [/边长$/,['边长','尺寸','大小']],
 [/直径$/,['直径','大小']],
 [/(倾角|角度|转角)$/,['倾角','倾斜角度','角度']]
]
function shortDimensions(params){
 const owners=new Map()
 for(const [i,p] of params.entries())for(const [suffix,labels] of dimensionNames){
  if(!suffix.test(p.name))continue
  for(const label of labels)owners.set(label,owners.has(label)?-1:i)
 }
 return owners
}
const hostNoun='(?:窗口|弹窗|容器|视口|屏幕|卡片|页面|按钮|图标|图片|设备|面板|顶栏|侧栏|底栏|导航栏|边栏|正文|标题|画布|文本框|输入框|浏览器|父元素|父容器)'
const hostSize='(?:宽度?|高度?|大小|尺寸|圆角|字号|字体大小|字体|字高|边长|直径|角度|边距)'
const externalSize=new RegExp(hostNoun+'的?'+hostSize+'$')
const prefixedSize=new RegExp('^的?(?:'+hostNoun+'|'+hostSize+'的?.{0,16}'+hostNoun+'|分辨率|布局|列|行)')
// Only the part after the last term name can name a separate host. For
// example, 侧边栏 itself is an alias, while 卡片 in 毛玻璃卡片宽度 is a host.
function dimensionOwner(owner,names){
 let end=0
 for(const name of names){
  const at=owner.lastIndexOf(name)
  if(at>=0)end=Math.max(end,at+name.length)
 }
 const tail=owner.slice(end).replace(/^(?:请|帮我|把|将|让|它|这个|的)+/,'')
 return {tail,hasTerm:end>0}
}
// Bind each explicit number once. Unrelated layout dimensions stay with their host.
// Unresolved targets never authorize a prompt built from the dictionary default.
function numericTargets(x,input){
 const text=input.normalize('NFKC').toLowerCase(),bound=new Map()
 const fail=reason=>({bound,error:'参数待确认。'+reason})
 if(/[零一二三四五六七八九十百千万两半](?:个)?(?:像素|毫秒|秒|px|ms|hz|赫兹)|百分之[零一二三四五六七八九十百]/.test(text))return fail('请使用阿拉伯数字和对应单位。')
 const units={毫秒:'ms',像素:'px',赫兹:'hz',度:'°',s:'秒',秒钟:'秒'}
 const names=[x.cn,x.en,...x.aliases].map(s=>s.toLowerCase().replace(/\s+/g,''))
 const shorts=shortDimensions(x.params)
 const fields=x.params.map(p=>{
  const label=p.name.replace(/^(模拟|总|实际)/,'')
  const aliases={'阻尼比':['阻尼'],'固有频率':['频率'],'模糊半径':['模糊','模糊度'],'白色覆层':['覆层'],'基准间距':['间距']}
  const list=[p.name.toLowerCase(),label.toLowerCase(),...(aliases[p.name]||[])]
  if(p.name==='模糊半径')list.push('毛玻璃半径')
  if(x.id===76)list.push('防抖时间','防抖时长','防抖延迟','等待时间','延迟时间','等待时长','延时','延迟','时间','时长')
  return list
 })
 const change=/(?:\s|的|(?:重新)?(?:调整|调节|设置|设定|指定|修改|改变|调高|调低|调小|调大|调短|调长|提高|降低|增大|减小|减至|增至|缩短|压缩|缩减|延长|减少|增加|控制|缩小|放大|改|调|设|定|降|升|减|加|改动|变|拉长|压|降为)(?:到|至|为|成|在)?|为|到|至|取|约|用|:|=)+$/u
 const independent=/(?:行距|行高|标题|正文|刷新率|下载)$/
 if(/^#?\d+$/.test(text)&&Number(text.replace('#',''))===x.id)return {bound}
 for(const match of text.matchAll(/([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(毫秒|秒钟|秒|像素|赫兹|度|°|%|帧|倍|个|条|[a-z]+)?/g)){
  const lead=text.slice(0,match.index).split(/[,。;!?、\n]/).pop().trim()
  const rest=text.slice(match.index+match[0].length).trim()
  if(match[2]==='d'&&match[1]==='3'&&/^tilt/.test(rest))continue
  if(!match[2]&&(/(?:#|编号|第)$/.test(lead)||/^(?:号|项)/.test(rest)))continue
  const owner=lead.replace(change,'').replace(/\s+/g,'')
  const named=fields.map((list,i)=>list.some(f=>{
   if(!owner.endsWith(f))return false
   if(x.id!==76||!['时间','时长','延迟','延时'].includes(f))return true
   return owner===f||/防抖的?(?:时间|时长|延迟|延时)$/.test(owner)
  })?i:-1).filter(i=>i>=0)
  const direct=names.some(f=>owner.endsWith(f))
  const u=units[match[2]]||match[2]
  if(!named.length&&!direct){
   const {tail,hasTerm}=dimensionOwner(owner,names)
   const index=shorts.get(tail)
   if(index===-1)return fail('该维度对应多个参数，请使用完整参数名。')
   if(index!==undefined)named.push(index)
   else if(externalSize.test(tail)||(!hasTerm&&independent.test(tail))||(!owner&&prefixedSize.test(rest)))continue
  }
  if(/(?:不超过|不低于|至多|至少|最多|最少|上限|下限|大于|小于|以内|不高于|不要|别|增加了|减少了)$/.test(owner)||/^(?:以内|以上|以下|之内|左右到)/.test(rest))return fail('请确认目标值，不能把范围当作定值。')
  const candidates=[]
  for(const [i,p] of x.params.entries()){
   const unit=p.unit.toLowerCase()
   if(named.length?!named.includes(i):!(direct||!owner))continue
   let amount=Number(match[1])
   if(u==='秒'&&unit==='ms')amount*=1000
   else if(u==='ms'&&unit==='秒')amount/=1000
   else if(u&&unit!==u)continue
   if(!u&&!named.length&&unit)continue
   candidates.push({i,amount})
  }
  if(candidates.length!==1)return fail('无法确认「'+match[0].trim()+'」对应的字段或单位，请给出参数名和单位。')
  const {i,amount}=candidates[0],p=x.params[i],steps=(amount-p.min)/p.step
  if(amount<p.min||amount>p.max||Math.abs(steps-Math.round(steps))>1e-7)
   return fail(p.name+'支持 '+p.min+'–'+p.max+p.unit+'，步长 '+p.step+p.unit+'。')
  if(bound.has(i)&&bound.get(i)!==amount)return fail(p.name+'出现多个目标值，请分对象指定。')
  bound.set(i,amount)
 }
 return {bound}
}

// Positional --values retain the existing quantisation and clamping contract.
function parameters(x,values=[],feedback='',targets=numericTargets(x,feedback)){
 const text=feedback.normalize('NFKC').toLowerCase()
 return x.params.map((p,i)=>{
  const specified=targets.bound.has(i)
  let v=specified?targets.bound.get(i):Number.isFinite(values[i])?values[i]:p.value
  const soft=soften.test(text)
  if(!specified&&x.id===22&&i===1){
   if(/慢一点|慢一些/.test(text))v*=.8
   if(/快一点|快一些/.test(text))v*=1.2
  }
  if(x.id===22&&i===0){
   if(!specified&&/不要太夸张|有一?点弹性|克制|轻微|别太弹|别太夸张/.test(text))v=.75
   if(!specified&&/太弹|弹得少|弹.{0,4}(太大|太高|太多|过头)|减弱|再轻|收一?点/.test(text))v+=.1
   if(!specified&&/更弹|弹性大/.test(text))v-=.1
   if(hardStop.test(normalize(text)))v=1
  }else if(!specified&&soft&&[2,3,5,8,11,12,13,15,17,19,20,30,33,34,36,37,42,43,61,62,66,82].includes(x.id)&&p.unit!=='ms'){
   v*=.6
  }
  if(!specified&&x.id===23&&i===0&&/硬|突兀|突然|拖|不(?:够|太)?(?:干脆|利落|爽快)|磨蹭/.test(text))v=240
  if(!specified&&['时长','扩散时长','每字间隔','一轮时长'].includes(p.name)&&/慢一?点|快一?点|太慢|太快|提速/.test(text))v*= /慢一?点|太快/.test(text)?1.25:.8
  return +Math.max(p.min,Math.min(p.max,p.min+Math.round((v-p.min)/p.step)*p.step)).toFixed(4)
 })
}
function acceptance(x,v=parameters(x)){
 if(x.id===83&&v[0]===0)return '离地 80ms 试跳应失败，离开平台后没有额外起跳宽限'
 if(x.id===23&&v[1]===1)return '按时间匀速前进，到达终点且不越界'
 if(x.id===30&&v[0]===0)return '到达终点后保持静止，不越界'
 if(x.id===31&&v[0]===0)return '撞击后立即分离，不额外停顿'
 if(x.id===43)return '近景移动 80px 时远景移动 '+ +(80*v[0]).toFixed(2)+'px'
 if(x.id===46)return '滚动一半转过 '+v[0]/2+'°，反向滚动能退回起点'
 if(x.id===50)return '首帧为第 1 帧，滚到末尾为第 '+v[0]+' 帧，回滚同一位置不跳帧'
 if(x.id===76)return '最后一次输入后等待 '+v[0]+'ms，只查询一次。回车立即提交，不重复查询，旧结果晚到时丢弃'
 if(x.id===79)return '归档后 '+v[0]+' 秒内可撤销，超时关闭快捷入口'
 if(x.id===80)return '持续按住 '+v[0]+'ms 才触发一次，提前松开应取消'
 if(x.id===84)return '立即更新，模拟 '+v[0]+'ms 后响应，失败时恢复旧值并提示，成功时保留'
 if(x.id===85)return '两项均等待 '+v[0]+'ms，其中一项先给出反馈'
 if(x.id===26&&v[0]===100)return '起止尺寸相同，中心不漂移'
 if(x.id===89&&v[0]<=118)return x.check+'。当前示例普通正文达到 AA'
 if(v[0]===0&&[2,5,8,11,12,15,19,20,33,34,36,61,62].includes(x.id))return '关闭'+x.params[0].name+'，检查基础状态与其他参数保持不变'
 if(x.id===22&&v[0]>.9&&v[0]<1)return '从静止入场，理论首次越界小于 0.1%，目视接近无越界'
 if(x.id===22)return v[0]===1?'从静止入场，单调趋近终点，不越界':'从静止入场，首次越界约 '+(Math.exp(-Math.PI*v[0]/Math.sqrt(1-v[0]**2))*100).toFixed(1)+'%，最后停稳'
 if(x.id===83)return '离地 80ms 试跳应'+(v[0]>=80?'成功':'失败')+'，超过宽限后不能起跳'
 if(x.id===89)return x.check+(v[0]>118?'。当前示例对比不足，仅用作反例，交付时加深文字':'')
 return x.check
}
function promptFor(x,values=[]){
 if(Object.hasOwn(x,"request")&&!values.length)return x.request
 const v=parameters(x,values)
 const spec=x.params.map((p,i)=>p.name+' '+v[i]+p.unit).join('，')
 return '采用'+x.cn+'（'+x.en+'）。'+x.definition+'。'+(spec?spec+'。':'')+x.implementation+'。'+acceptance(x,v)+'。'
}


// Returned terms are copies. The source DB and its defaults stay immutable.
function resolve(db,text='',options={}){
 const {id,category='',values=[],feedback='',limit=2,browse=false,exclude=[]}=options
 const input=[text,feedback].filter(Boolean).join('，').trim()
 const plan=scope(db,input,id)
 for(const n of exclude)plan.excluded.add(n)
 const scoped=db.filter(x=>!category||x.category===category)
 const byId=n=>scoped.find(x=>x.id===n)
 const ranked=rank(db,text||feedback,category,db.length,!browse)
 const exact=ranked.items.find(x=>[x.cn,x.en,...x.aliases].some(s=>normalize(s)===normalize(text)))
 const diagnostic=problems.find(([re])=>re.test(normalize(input)))
 const excluded=[...plan.excluded]
 const constrained=excluded.length||plan.limits.length||plan.replace
 let order=id&&!(plan.replace&&plan.excluded.has(id))?[id]:constrained?plan.positive:ranked.items.map(x=>x.id)
 if(plan.explain&&!id&&plan.positive.length)order=[...plan.positive,...order]
 if(exact&&!id&&!constrained)order.unshift(exact.id)
 if(plan.bounce&&!id&&!exact){const spring=/弹簧|阻尼|弹性|spring/i.test(input)&&!plan.excluded.has(22);order=[spring?22:23,...order.filter(n=>![22,23,30].includes(n))]}
 if(plan.fallback&&!id&&!plan.positive.length)order=[]
 if(!input&&!id&&!category)order=[]
 if(!id&&/^#?\d+$/.test(text.trim()))order=[Number(text.trim().replace('#',''))]
 const allowed=[...new Set(order)].filter(n=>byId(n)&&!plan.excluded.has(n))
 const targets=allowed.length&&!plan.explain&&!plan.preserve?numericTargets(byId(allowed[0]),input):undefined
 if(targets?.error)plan.uncertain=true
 if(plan.bounce&&allowed[0]===22&&targets?.bound.has(0)&&targets.bound.get(0)!==1)plan.uncertain=true
 // Recheck the selected effect after ranking and explicit overrides, not just the initial plan.
 if(!plan.explain&&allowed.length&&(
    (plan.excluded.has(15)&&!plan.excluded.has(2)&&(allowed[0]===2||plan.positive.includes(2)))||
    (plan.fallback&&glassSurfaces.includes(allowed[0]))||
    (plan.bounce&&allowed[0]===30)
 ))plan.uncertain=true
 const clauses=[...new Set(plan.limits)]
 const other=plan.named.filter(n=>n!==allowed[0]&&!plan.excluded.has(n)&&byId(n))
 if(other.length&&allowed.length&&constrained&&!plan.bounce&&!plan.explain&&!diagnostic)clauses.push('同时考虑'+other.map(n=>byId(n).cn).join('、'))
 if(exclude.length)clauses.push('排除'+exclude.map(n=>db.find(x=>x.id===n)?.cn).filter(Boolean).join('、'))
 const constraint=clauses.length?'设计限制「'+clauses.join('，')+'」。':''
 const status=plan.explain?'explain':plan.uncertain?'uncertain':!allowed.length?(constrained?'excluded':'no_match'):diagnostic?'advice':plan.replace?'replace':constrained?'constrained':plan.adjust||values.length||feedback?'adjust':'match'
 const blocked=['uncertain','explain','no_match','excluded'].includes(status)
 const refs=[...new Set([...plan.positive,...excluded,...ranked.items.slice(0,1).map(x=>x.id)])].filter(byId).slice(0,3)
 const hint=({uncertain:plan.preserve?'保持原有状态，不套用默认参数。请单独确认要修改的对象和范围。':targets?.error||'请按对象分别确认保留和排除的效果。'+(refs.length?'可参考编号 '+refs.join('、')+'。':''),explain:'仅解释术语，不生成执行要求。',excluded:'已记录排除条件，不会采用被排除的效果。',no_match:'没有可靠匹配，可换用效果名称或浏览分类。'})[status]||diagnostic?.[2]||(excluded.length?'请遵守排除条件，再确认候选。':ranked.hint)
 const items=(status==='uncertain'?[]:allowed).slice(0,limit).map((n,i)=>{
  const x=byId(n),local=i===0&&!plan.explain?input:''
  const v=parameters(x,i===0&&(!id||id===n)?values:[],local,i===0?targets:undefined)
  const suggest=status==='advice'||(!text&&!id)||(!id&&browse&&!rank(db,text,category,1,true).items.length)
  const executable=!blocked&&!suggest&&i===0
  const request=executable?constraint+promptFor(x,v):constraint+(plan.explain?'仅释义。':'候选参考，确认适用性后再选用。')+x.cn+'。'+x.definition+'。参考判据为'+acceptance(x,v)+'。'
  return {...x,executable,values:v,params:x.params.map((p,k)=>({...p,default:p.value,value:v[k]})),
   check:acceptance(x,v),request,pairs:x.pairs.filter(t=>!plan.excluded.has(t))}
 })
 return {apiVersion,vocabularyVersion,status,hint,excluded,constraints:clauses,...(status==='uncertain'?{references:refs}:{}),items,
  request:items[0]?.executable?items[0].request:(status==='excluded'&&constraint?constraint:null)}
}
function search(db,query,category='',limit=5,strict=false){
 if(!strict)return rank(db,query,category,limit,false)
 return resolve(db,query,{category,limit})
}
if(typeof module!=='undefined')module.exports={apiVersion,vocabularyVersion,search,resolve,parameters,promptFor,acceptance}
