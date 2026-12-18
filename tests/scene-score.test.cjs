const {test}=require('node:test'),assert=require('node:assert/strict');
require('../public/ghost-bridge/scene-score.js');const {desired,credits}=globalThis.LingfoSceneScore;
test('only three districts have ambience; streets and preview are quiet',()=>{
 assert.deepEqual(desired({room:'street',enabled:true}),{});
 assert.deepEqual(desired({room:'lin_hall',enabled:true}),{'eastern-thought':.37});
 assert.deepEqual(desired({room:'lin_hall',enabled:false}),{});
 assert.deepEqual(desired({room:'lin_hall',enabled:true,quiet:true}),{});
 assert.ok(desired({room:'grave_mortuary',enabled:true,duck:true})['house-of-leaves']<.1);
 assert.equal(credits.length,3);
});
test('the alternate wedding cue requires both the bridge and the actual encounter',()=>{
 assert.deepEqual(desired({room:'bridge',enabled:true}),{});
 assert.deepEqual(desired({room:'bridge',enabled:true,bride:true,duck:true}),{'bride-cue':.4});
 assert.deepEqual(desired({room:'bridge',enabled:false,bride:true}),{});
 assert.deepEqual(desired({room:'street',enabled:true,bride:true}),{});
});
