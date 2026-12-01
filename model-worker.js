'use strict';
importScripts('lab-engine.js?v=20261201-6');
let generation=0,model=null,data=null,running=false,timer=null,history=[],limit=5000,lastPlot=-1;
function snapshot(){
 if(!model)return;
 const train=model.metrics(data.train),test=model.metrics(data.test);
 if(!history.length||history.at(-1).step!==model.step)history.push({step:model.step,loss:train.loss});
 if(history.length>180)history=history.filter((_,i)=>i%2===0);
 const resolution=64,grid=new Float32Array(resolution*resolution);
 for(let row=0;row<resolution;row++)for(let col=0;col<resolution;col++)grid[row*resolution+col]=model.predict(-1.15+2.3*col/(resolution-1),1.15-2.3*row/(resolution-1));
 self.postMessage({type:'snapshot',generation,step:model.step,running,completed:model.step>=limit,trainLoss:train.loss,testAccuracy:test.accuracy,train:data.train,test:data.test,kind:data.kind,history,resolution,grid:grid.buffer},[grid.buffer]);lastPlot=model.step;
}
function queue(){if(timer!==null)clearTimeout(timer);timer=setTimeout(loop,12);}
function loop(){timer=null;if(!running||!model)return;for(let i=0;i<32&&model.step<limit;i++)model.trainBatch(data.train);if(model.step>=limit)running=false;if(model.step-lastPlot>=64||!running)snapshot();if(running)queue();}
self.onmessage=event=>{
 const m=event.data;
 if(m.type==='init'){if(timer!==null)clearTimeout(timer);timer=null;running=false;generation=m.generation;data=PortfolioLabs.makeDataset(m.kind,42);model=new PortfolioLabs.NeuralField(9);history=[];limit=5000;lastPlot=-1;snapshot();}
 else if(!model||m.generation!==generation)return;
 else if(m.type==='train'){if(m.extend&&model.step>=limit)limit=model.step+2000;if(model.step>=limit){snapshot();return;}if(!running){running=true;snapshot();queue();}}
 else if(m.type==='pause'){running=false;if(timer!==null)clearTimeout(timer);timer=null;snapshot();}
 else if(m.type==='point'){if(data.train.length>=500)return;data.train.push({x:Math.max(-1.1,Math.min(1.1,m.x)),y:Math.max(-1.1,Math.min(1.1,m.y)),label:m.label===1?1:0});if(model.step>=limit)limit=model.step+1000;if(!running){running=true;queue();}snapshot();}
};
