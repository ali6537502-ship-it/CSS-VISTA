import test from 'node:test'
import assert from 'node:assert/strict'
import {emptyJourney,firstLesson,mergeJourneys,nextLearning,normalizeJourney,safeLearningPath,savedLearning} from '../../src/features/learning-journey/model.ts'
const entry={...firstLesson,visitedAt:10}
test('new accounts have a real starter and no fabricated progress',()=>{assert.equal(nextLearning(emptyJourney('a')),null);assert.equal(safeLearningPath(firstLesson.path),true);assert.equal(savedLearning(emptyJourney('a')).length,0)})
test('resume keeps query and fragment and falls back to valid older history',()=>{
 const path='/grammar-course?day=3&section=punctuation#practice'
 assert.equal(nextLearning(emptyJourney('a'),[{path,label:'Punctuation',ts:20}])?.path,path)
 const state={...emptyJourney('a'),recent:[{...entry,visitedAt:30}]}
 assert.equal(nextLearning(state,[{path,label:'Older lesson',ts:20}])?.path,entry.path)
 assert.equal(nextLearning(emptyJourney('a'),[{path:'/account/settings',label:'Settings',ts:99}]),null)
})
test('restored links cannot target scripts, external sites, settings, or admin tools',()=>{
 for(const path of ['javascript:alert(1)','//evil.test','/\\evil.test','/account/settings','/sadiaali','/account?returnTo=/sadiaali','/account/current-affairs/\nsecret']) assert.equal(safeLearningPath(path),false,path)
})
test('malformed and other-account histories are isolated',()=>{
 const other={...emptyJourney('b'),recent:[entry],revision:{[entry.path]:{...entry,saved:true,changedAt:10}}}
 assert.deepEqual(normalizeJourney(other,'a'),emptyJourney('a'))
 assert.deepEqual(normalizeJourney({version:1,ownerId:'a',recent:[null,{}, {...entry,visitedAt:NaN}],revision:[]},'a'),emptyJourney('a'))
 assert.deepEqual(mergeJourneys(other,undefined,'a'),emptyJourney('a'))
})
test('saved items survive synchronization, while removal wins over stale copies',()=>{
 const old={...emptyJourney('a'),revision:{[entry.path]:{...entry,saved:true,changedAt:10}}}
 const removed={...emptyJourney('a'),revision:{[entry.path]:{...entry,saved:false,changedAt:20}}}
 assert.equal(savedLearning(mergeJourneys(old,emptyJourney('a'),'a')).length,1)
 assert.equal(savedLearning(mergeJourneys(old,removed,'a')).length,0)
 assert.equal(savedLearning(mergeJourneys(removed,old,'a')).length,0)
 const resaved={...emptyJourney('a'),revision:{[entry.path]:{...entry,saved:true,changedAt:30}}}
 assert.equal(savedLearning(mergeJourneys(removed,resaved,'a')).length,1)
})
test('equal timestamps prefer removal and last activity is merged by time',()=>{
 const a={...emptyJourney('a'),recent:[entry],revision:{[entry.path]:{...entry,saved:true,changedAt:20}}}
 const b={...emptyJourney('a'),recent:[{...entry,visitedAt:30}],revision:{[entry.path]:{...entry,saved:false,changedAt:20}}}
 for(const state of [mergeJourneys(a,b,'a'),mergeJourneys(b,a,'a')]){assert.equal(savedLearning(state).length,0);assert.equal(state.recent.length,1);assert.equal(nextLearning(state)?.visitedAt,30)}
})
