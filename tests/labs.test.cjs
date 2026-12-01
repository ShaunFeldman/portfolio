'use strict';
const{test}=require('node:test'),assert=require('node:assert/strict');
const{ReplicatedLog,NeuralField,makeDataset}=require('../lab-engine.js');
const fast={latencyMin:15,latencyMax:35,heartbeat:60,electionMin:180,electionMax:330,autoEvery:200};
function advance(sim,steps){for(let i=0;i<steps;i++){sim.tick(10);assert.equal(sim.assertSafety(),true);}}
test('majority replication, failover, partition, recovery, and unavailable quorum',()=>{
 const sim=new ReplicatedLog(fast);advance(sim,300);assert.ok(sim.committed.size>5);
 const original=sim.leader().id,before=sim.committed.size;sim.setNode(original,false);advance(sim,400);assert.notEqual(sim.leader().id,original);assert.ok(sim.committed.size>before);
 sim.restore();advance(sim,300);sim.split();const split=sim.committed.size;advance(sim,500);assert.ok(sim.committed.size>split);sim.restore();advance(sim,500);
 sim.setNode(0,false);sim.setNode(1,false);sim.setNode(2,false);advance(sim,200);const frozen=sim.committed.size;advance(sim,400);assert.equal(sim.committed.size,frozen);sim.restore();advance(sim,400);assert.ok(sim.committed.size>frozen);
});
test('committed prefixes survive repeated failures and reordered messages',()=>{
 const sim=new ReplicatedLog(fast),leaders=new Map();
 for(let round=0;round<40;round++){if(round%7===0)sim.split();sim.setNode(round%5,false);for(let i=0;i<100;i++){if(i===40)sim.setNode(round%5,true);sim.tick(10);sim.assertSafety();for(const n of sim.nodes.filter(n=>n.up&&n.role==='leader')){if(leaders.has(n.term))assert.equal(leaders.get(n.term),n.id);leaders.set(n.term,n.id);}}if(round%7===3)sim.restore();}
 sim.restore();advance(sim,500);assert.ok(sim.committed.size>10);
});
test('backpropagation matches a finite difference',()=>{
 const model=new NeuralField(),p={x:.28,y:-.17,label:1};model.trainBatch([p],1,0);const l=model.layers[0],i=7,w=l.w[i],eps=1e-5,analytic=l.gw[i];l.w[i]=w+eps;const high=model.metrics([p]).loss;l.w[i]=w-eps;const low=model.metrics([p]).loss;l.w[i]=w;assert.ok(Math.abs(analytic-(high-low)/(2*eps))<1e-6);
});
test('balanced deterministic held-out splits; nonlinear patterns learn',()=>{
 for(const kind of ['moons','rings']){const data=makeDataset(kind),model=new NeuralField();assert.equal(data.train.length,160);assert.equal(data.test.length,80);assert.equal(data.train.filter(p=>p.label===1).length,80);assert.equal(data.test.filter(p=>p.label===1).length,40);assert.deepEqual(makeDataset(kind),data);const initial=model.metrics(data.test).loss;for(let i=0;i<600;i++)model.trainBatch(data.train);const m=model.metrics(data.test);assert.ok(m.loss<initial*.1);assert.ok(m.accuracy>=.95);}
});
test('the network learns a spiral decision boundary',()=>{const data=makeDataset('spirals'),model=new NeuralField();for(let i=0;i<4000;i++)model.trainBatch(data.train);assert.ok(model.metrics(data.test).accuracy>=.9);});
test('the UI timing preset recovers from leader failure with delivery jitter',()=>{
 for(let seed=1;seed<=20;seed++){
  const s=new ReplicatedLog({seed});for(let i=0;i<110;i++)s.tick([96,112,104][i%3]);
  assert.ok(s.leader());s.setNode(s.leader().id,false);const start=s.now;
  for(let i=0;i<150&&!s.leader();i++){s.tick([96,112,104][i%3]);s.assertSafety();}
  assert.ok(s.leader());assert.ok(s.now-start<10000);
 }
});
