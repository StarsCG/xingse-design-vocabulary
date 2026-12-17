#!/usr/bin/env node
'use strict'
// Explicit intent gate before loading any dictionary code or data.
const argv=process.argv.slice(2)
function main(){
 const mode=argv.shift()
 if(mode!=='design'||!argv.length)return {loaded:false,items:[]}
 const {parseArgs}=require('node:util')
 const {values:opt,positionals}=parseArgs({args:argv,allowPositionals:true,options:{
  category:{type:'string'},limit:{type:'string'},id:{type:'string'},detail:{type:'boolean'},
  values:{type:'string'},exclude:{type:'string'},feedback:{type:'string'},browse:{type:'boolean'},categories:{type:'boolean'}
 }})
 const text=positionals.join(' ').trim()
 if(!text&&!opt.id&&!opt.category&&!opt.categories)return {loaded:false,items:[]}
 if(opt.id!==undefined&&(!/^\d+$/.test(opt.id)||+opt.id<1))throw Error('编号须为正整数')
 const limit=Number(opt.limit??2)
 if(!Number.isInteger(limit)||limit<1||limit>8)throw Error('limit 范围 1–8')
 const db=require('../references/terms.json')
 const engine=require('./engine.cjs')
 const cats=[...new Set(db.map(x=>x.category))]
 if(opt.categories)return {loaded:true,apiVersion:engine.apiVersion,vocabularyVersion:engine.vocabularyVersion,categories:cats}
 if(opt.category&&!cats.includes(opt.category))throw Error('请先用 --categories 查看分类')
 const row=db.find(x=>x.id===+opt.id)
 const values=opt.values===undefined?[]:opt.values.split(',').map(x=>x.trim()?Number(x):NaN)
 if(values.length&&(!row||values.length>row.params.length||!values.every(Number.isFinite)))throw Error('--values 需指定 --id，并按参数顺序给出有限数字')
 const exclude=opt.exclude===undefined?[]:opt.exclude.split(',').map(Number)
 if(exclude.some(n=>!db.some(x=>x.id===n)))throw Error('--exclude 需要有效编号')
 const result=engine.resolve(db,text,{id:opt.id?+opt.id:undefined,values,exclude,category:opt.category,limit,browse:opt.browse,feedback:opt.feedback})
 const names=ids=>ids.map(id=>id+' '+db.find(x=>x.id===id).cn)
 const {items,request,...meta}=result
 return {loaded:true,...meta,...(request&&!items.length?{request}:{}),items:items.map(x=>{
  const {id,cn,en,use,avoid,values,request,check,executable}=x
  return {...(opt.detail?x:{id,cn,en,use,avoid,values,request,check,executable}),recommend:names(x.pairs),avoidTogether:names(x.conflicts)}
 })}
}
try{console.log(JSON.stringify(main()))}catch(e){console.error(e.message);process.exitCode=2}
