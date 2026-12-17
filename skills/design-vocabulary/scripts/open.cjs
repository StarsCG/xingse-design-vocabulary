#!/usr/bin/env node
'use strict'
// Resolve only the bundled page and known terms. Never pass free text to a launcher.
const {parseArgs}=require('node:util')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {spawnSync}=require('node:child_process')
const {existsSync}=require('node:fs')
const viewer=resolve(__dirname,'../viewer/形色设计词典.html')
const normalize=s=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,'')
function entry(text,explicit){
 const q=normalize(text).replace(/^[请]?帮我/,'').replace(/^请/,'')
  .replace(/^(?:打开|查看|预览|让我看看|给我看看|看看|展示)/,'').replace(/[。！!]$/,'')
 if(!explicit&&/^(?:形色(?:设计词典)?|设计词典|词典)$/.test(q))return
 const db=require('../references/terms.json')
 const literal=db.find(t=>[t.cn,t.en].some(s=>normalize(s)===q))
 if(!explicit&&literal)return literal.id
 const m=q.match(/^(?:第|#)?(\d+)(?:项|条)?(.*)$/)
 const name=m?m[2]:q
 const id=m?Number(m[1]):undefined
 if(explicit&&!/^\d+$/.test(text))throw Error('--id 只接受数字编号')
 const byId=db.filter(t=>id===undefined||t.id===id)
 const exact=(key,alias)=>byId.filter(t=>(alias?t.aliases:[t.cn,t.en]).some(s=>normalize(s)===key))
 if(m&&!name&&byId.length===1)return id
 for(const key of new Set([name,name.replace(/(?:的)?(?:效果|演示|示例)$/,'')])){
  if(!key)continue
  for(const alias of [false,true]){
   const rows=exact(key,alias)
   if(rows.length===1)return rows[0].id
   if(rows.length>1)throw Error('名称有多个候选，请指定编号 '+rows.map(t=>t.id+' '+t.cn).join('、'))
  }
 }
 throw Error('未能唯一定位，请核对词条名称及编号，或先用 query.cjs 检索。')
}
function address(args){
 const {values,positionals}=parseArgs({args,allowPositionals:true,options:{print:{type:'boolean'},id:{type:'string'}}})
 if(values.id!==undefined&&positionals.length)throw Error('请只传编号或名称')
 if(!existsSync(viewer))throw Error('找不到 viewer/形色设计词典.html，请完整解压安装包。')
 const url=pathToFileURL(viewer)
 if(values.id!==undefined||positionals.length){
  const id=entry(values.id??positionals.join(' '),values.id!==undefined)
  if(id!==undefined)url.hash=String(id).padStart(2,'0')
 }
 return {url:url.href,print:!!values.print}
}
function launch(url,platform=process.platform,run=spawnSync){
 const opts={windowsHide:true,encoding:'utf8',timeout:10000}
 let result
 if(platform==='win32'){
  const exe=resolve(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe')
  // ShellExecute can treat a file URL with #22 as a physical file name, and
  // Start-Process children can be terminated when a host closes its Job Object.
  // Resolve the registered browser executable and launch via Win32_Process.Create
  // so the browser survives command exit while preserving #hash deep links.
  const script=String.raw`
$ErrorActionPreference='Stop'
$key='HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.html\UserChoice'
$prog=Get-ItemPropertyValue -LiteralPath $key -Name ProgId -ErrorAction SilentlyContinue
if (!$prog) { $prog=(Get-Item 'Registry::HKEY_CLASSES_ROOT\.html').GetValue('') }
$browser=$null
if ($prog -match '^[\w.-]+$') {
 $command=(Get-Item -LiteralPath ('Registry::HKEY_CLASSES_ROOT\'+$prog+'\shell\open\command') -ErrorAction SilentlyContinue).GetValue('')
 if ($command -match '^\s*"([A-Z]:\\[^"]+\\(?:msedge|chrome|firefox|brave|vivaldi|opera|launcher|browser|chromium)\.exe)"') {
  $browser=$Matches[1]
 }
}
if ($browser -and $env:XINGSE_VIEWER -notmatch '"') {
 try {
  $r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine=('"'+$browser+'" "'+$env:XINGSE_VIEWER+'"') }
  if ($r.ReturnValue -eq 0) { exit 0 }
 } catch {}
 Start-Process -FilePath $browser -ArgumentList $env:XINGSE_VIEWER
 exit 0
}
if (!$env:XINGSE_TERM) {
 Start-Process -FilePath $env:XINGSE_PAGE
 exit 0
}
exit 3
`
  result=run(exe,['-NoProfile','-NonInteractive','-Command',script],
   {...opts,env:{...process.env,XINGSE_VIEWER:url,XINGSE_PAGE:viewer,XINGSE_TERM:new URL(url).hash}})
 }else if(platform==='darwin'||platform==='linux'){
  result=run(platform==='darwin'?'open':'xdg-open',[url],opts)
 }else throw Error('当前系统请手动打开上面的地址。')
 if(result.error||result.status!==0)throw Error('未能确认浏览器启动，请手动打开上面的地址。')
}
if(require.main===module){
 try{
  const {url,print}=address(process.argv.slice(2))
  console.log(url)
  if(!print)launch(url)
 }catch(e){console.error(e.message);process.exitCode=2}
}
module.exports={address,launch}
