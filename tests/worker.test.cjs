'use strict';
const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Labs=require('../lab-engine.js');
test('worker trains, pauses, adds training-only points, and fences old generations',()=>{
 let nextId=0;const queue=new Map(),messages=[];
 const self={postMessage:m=>messages.push(structuredClone(m))};
 vm.runInNewContext(fs.readFileSync(require.resolve('../model-worker.js'),'utf8'),{PortfolioLabs:Labs,self,importScripts:()=>{},setTimeout:fn=>{const id=++nextId;queue.set(id,fn);return id;},clearTimeout:id=>queue.delete(id)});
 const send=data=>self.onmessage({data});
 send({type:'init',generation:1,kind:'rings'});assert.equal(messages.at(-1).step,0);assert.equal(new Float32Array(messages.at(-1).grid).length,4096);
 send({type:'train',generation:1});for(let i=0;i<12;i++){const task=queue.entries().next().value;if(task){queue.delete(task[0]);task[1]();}}
 send({type:'pause',generation:1});assert.equal(queue.size,0);assert.equal(messages.at(-1).running,false);assert.ok(messages.at(-1).testAccuracy>=.95);
 send({type:'point',generation:1,x:.5,y:.5,label:1});assert.equal(messages.at(-1).train.length,161);assert.equal(messages.at(-1).test.length,80);
 send({type:'init',generation:2,kind:'moons'});send({type:'train',generation:1});assert.equal(messages.at(-1).generation,2);assert.equal(messages.at(-1).step,0);assert.equal(queue.size,0);
});
