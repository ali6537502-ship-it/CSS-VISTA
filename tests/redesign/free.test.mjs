import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import path from 'node:path'
const result=await build({stdin:{contents:"export * from './src/data/customTestSeries.ts';export * from './src/data/notes.ts';export * from './src/data/consultations.ts'",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',alias:{'@':path.resolve('src')}})
const data=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))
test('every supported test count has a usable free plan and unquoted mentor fees',()=>{
 for(let count=1;count<=60;count++){
  const price=data.getTestSeriesPrice(count)
  assert.equal(price.unitPrice,null);assert.equal(price.totalFee,null);assert.equal(price.label,'Contact for fee')
  const schedule=data.buildTestSeriesSchedule({startDate:'2027-01-01',testCount:count,durationDays:60,gapDays:2,mode:'automatic',subjects:['English Essay']})
  assert.equal(schedule.length,count);assert.ok(schedule.every(row=>row.date&&row.syllabus))
 }
})
test('published note access does not depend on an offer date or payment',()=>{
 for(const item of data.noteProducts)for(const time of [0,Date.now(),Date.now()+864000000])assert.equal(data.getNoteDisplayPrice(item,time).price,0)
 assert.doesNotMatch(data.notesPurchaseActionLabel,/purchase|buy|pay/i)
})
test('consultations are paid and request fees and scheduling without an online payment handoff',()=>{
 assert.equal(data.consultationSettings.paid,true)
 for(const id of ['ali','sadia']){
  assert.equal(data.consultationFeeLabel(data.mentorConsultations[id]),'Contact for fee')
  const message=decodeURIComponent(data.consultationWhatsAppLink(id));assert.match(message,/session fee, booking procedure and available schedule/);assert.doesNotMatch(message,/free booking/i)
 }
})
