(function(){
'use strict';
if(!window.PortfolioLabs)return;
const Labs=window.PortfolioLabs,byId=id=>document.getElementById(id);
function svg(tag,attributes,text){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attributes||{}).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!==undefined)n.textContent=text;return n;}
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let selected=document.querySelector('[data-demo][aria-selected="true"]').dataset.demo,inView=false,clusterPaused=false,lastTick=0;
const cluster=new Labs.ReplicatedLog(),positions=[[300,60],[490,155],[415,310],[185,310],[110,155]],letters=['A','B','C','D','E'];
const nodeButtons=[...document.querySelectorAll('[data-node]')],links=[],packets=new Map();
let logSignature='',eventSignature='';
for(let a=0;a<5;a++)for(let b=a+1;b<5;b++){const line=svg('line',{x1:positions[a][0],y1:positions[a][1],x2:positions[b][0],y2:positions[b][1],class:'cluster-link'});byId('cluster-links').appendChild(line);links.push({a,b,line});}
function duration(v){return v===null?'—':v>=1000?(v/1000).toFixed(1)+'s':Math.round(v)+'ms';}
function renderCluster(){
 const leader=cluster.leader(),online=cluster.nodes.filter(n=>n.up).length;
 byId('cluster-leader').textContent=leader?letters[leader.id]:'Electing…';byId('cluster-term').textContent=leader?'term '+leader.term:'waiting for votes';
 byId('cluster-online').textContent=online+' / 5';byId('cluster-committed').textContent=String(cluster.committed.size);byId('cluster-latency').textContent=duration(cluster.p95());byId('cluster-clock').textContent=(cluster.now/1000).toFixed(1)+'s';
 byId('cluster-stop').disabled=!leader;byId('cluster-write').disabled=!leader;byId('cluster-partition').textContent=cluster.partition?'Heal network':'Split network';byId('cluster-pause').textContent=clusterPaused?'Resume':'Pause';byId('cluster-pause').setAttribute('aria-pressed',String(clusterPaused));
 byId('cluster-feedback').textContent=clusterPaused?'Simulation paused.':online<3?'No majority: new writes cannot commit.':!leader?'An election is in progress.':cluster.partition?'Network split. Only a reachable majority can commit.':'Majority available. Click a server to test recovery.';
 nodeButtons.forEach((button,id)=>{const n=cluster.nodes[id];button.className='replica-node '+(n.up?n.role:'offline');button.querySelector('.replica-role').textContent=n.up?n.role:'offline';button.querySelector('.replica-meta').textContent='t'+n.term+' · #'+(n.log.length-1);button.setAttribute('aria-label','Node '+letters[id]+', '+(n.up?n.role:'offline')+', term '+n.term+', log '+(n.log.length-1)+'. Click to '+(n.up?'stop':'restore')+'.');button.setAttribute('aria-pressed',String(!n.up));});
 for(const link of links)link.line.setAttribute('class','cluster-link'+(!cluster.connected(link.a,link.b)?' link-cut':''));
 const signature=cluster.nodes.map(n=>[n.up,n.commit,n.log.length,n.log.slice(-9).map(e=>e.term).join('.')].join(':')).join('|');
 if(signature!==logSignature){logSignature=signature;const rows=byId('cluster-log-rows');rows.replaceChildren();for(const n of cluster.nodes){
  const row=document.createElement('div');row.className='replica-log-row'+(!n.up?' offline':'');const label=document.createElement('span');label.className='log-node-label';label.textContent=letters[n.id];row.appendChild(label);
  const strip=document.createElement('div');strip.className='replica-log-strip';const start=Math.max(1,n.log.length-10);
  if(n.log.length===1){const empty=document.createElement('span');empty.className='log-empty';empty.textContent='Awaiting replication';strip.appendChild(empty);}
  for(let index=start;index<n.log.length;index++){const e=n.log[index],block=document.createElement('span');block.className='log-block '+(index<=n.commit?'committed':'uncommitted');block.textContent=String(e.term);block.title='Index '+index+' · term '+e.term+' · '+(e.clientId?'write '+e.clientId:'leader no-op')+' · '+(index<=n.commit?'committed':'uncommitted');strip.appendChild(block);}
  row.appendChild(strip);const offset=document.createElement('span');offset.className='log-offset';offset.textContent=String(n.log.length-1);row.appendChild(offset);rows.appendChild(row);
 }}
 const signatureEvent=cluster.events.length+':'+cluster.events.at(-1)?.time+':'+cluster.events.at(-1)?.text;
 if(signatureEvent!==eventSignature){eventSignature=signatureEvent;const list=byId('cluster-events');list.replaceChildren();for(const e of cluster.events.slice(-6).reverse()){const item=document.createElement('li');item.className='event-'+e.type;const time=document.createElement('time');time.textContent=(e.time/1000).toFixed(1)+'s';const text=document.createElement('span');text.textContent=e.text;item.append(time,text);list.appendChild(item);}}
 byId('cluster-network-description').textContent=online+' of five nodes online. '+(leader?'Observed leader '+letters[leader.id]+', term '+leader.term+'. ':'Electing a leader. ')+cluster.committed.size+' writes committed. '+(cluster.partition?'The network is partitioned.':'The network is connected.');
}
function drawPackets(){
 const visible=new Set();
 if(!reduced.matches&&!clusterPaused&&selected==='software'&&inView&&!document.hidden){for(const m of cluster.messages.slice(-150)){if(!cluster.connected(m.from,m.to))continue;visible.add(m.id);let dot=packets.get(m.id);if(!dot){dot=svg('circle',{r:m.type==='append'?4:3.2,class:'rpc-packet '+(m.type.includes('vote')?'rpc-vote':m.type==='append'?'rpc-append':'rpc-ack')});byId('cluster-packets').appendChild(dot);packets.set(m.id,dot);}const p=Math.max(0,Math.min(1,(cluster.now-m.sentAt)/(m.deliverAt-m.sentAt))),a=positions[m.from],b=positions[m.to];dot.setAttribute('cx',a[0]+(b[0]-a[0])*p);dot.setAttribute('cy',a[1]+(b[1]-a[1])*p);}}
 for(const [id,dot]of packets)if(!visible.has(id)){dot.remove();packets.delete(id);}
}
function resumeCluster(){clusterPaused=false;lastTick=0;renderCluster();}
nodeButtons.forEach((button,id)=>button.addEventListener('click',()=>{cluster.setNode(id,!cluster.nodes[id].up);resumeCluster();}));
byId('cluster-stop').addEventListener('click',()=>{const leader=cluster.leader();if(leader)cluster.setNode(leader.id,false);resumeCluster();});
byId('cluster-partition').addEventListener('click',()=>{cluster.split();resumeCluster();});byId('cluster-restore').addEventListener('click',()=>{cluster.restore();resumeCluster();});byId('cluster-write').addEventListener('click',()=>{cluster.write();resumeCluster();});byId('cluster-pause').addEventListener('click',()=>{clusterPaused=!clusterPaused;lastTick=0;renderCluster();drawPackets();});renderCluster();

let fieldWorker=null,generation=0,kind='spirals',desired=true,ready=false,lastAction='',snapshot=null,paintClass=0;
let cursor={x:0,y:0},keyboardCursor=false,drawing=false,lastPaint=0;
const canvas=byId('neural-canvas'),ctx=canvas.getContext('2d'),buffer=document.createElement('canvas'),bufferCtx=buffer.getContext('2d'),patterns=[...document.querySelectorAll('[data-pattern]')];
function activeField(){return inView&&selected==='data'&&!document.hidden;}
function syncField(extend=false){if(!fieldWorker||!ready)return;const action=activeField()&&desired?'train':'pause',key=generation+':'+action;if(lastAction===key&&!extend)return;lastAction=key;fieldWorker.postMessage({type:action,generation,extend});}
function initField(pattern){
 kind=pattern;generation++;ready=false;desired=true;lastAction='';snapshot=null;byId('field-train').disabled=true;byId('field-status').textContent='Preparing the model…';patterns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pattern===kind)));
 if(!fieldWorker){
  if(!('Worker'in window)){byId('field-status').textContent='This browser does not support model training workers.';return;}
  fieldWorker=new Worker('model-worker.js?v=20261201-6');
  fieldWorker.onmessage=event=>{
   const m=event.data;if(m.type!=='snapshot'||m.generation!==generation)return;const wasReady=ready;ready=true;snapshot=m;snapshot.probabilities=new Float32Array(m.grid);if(m.completed)desired=false;
   byId('field-train').disabled=false;byId('field-train').textContent=m.running?'Pause training':m.step?'Continue training':'Train model';byId('field-accuracy').textContent=(m.testAccuracy*100).toFixed(1)+'%';byId('field-loss').textContent=m.trainLoss<.001?'<0.001':m.trainLoss.toFixed(3);byId('field-step').textContent=m.step.toLocaleString();byId('field-test-count').textContent=m.test.length+' held-out points · '+m.train.length+' training points';
   const status=m.completed?'Training paused after '+m.step.toLocaleString()+' updates. Continue or add a point.':m.running?'Learning in your browser…':m.step?'Training paused.':'Ready to train.';if(byId('field-status').textContent!==status)byId('field-status').textContent=status;
   drawField();drawLoss();if(!wasReady)syncField();
  };
  fieldWorker.onerror=()=>{byId('field-status').textContent='Model training could not start. Reload the page to retry.';byId('field-train').disabled=true;desired=false;ready=false;fieldWorker.terminate();fieldWorker=null;};
 }
 fieldWorker.postMessage({type:'init',kind,generation});
}
function drawField(){
 if(!snapshot||!ctx||!bufferCtx)return;const n=snapshot.resolution,probs=snapshot.probabilities,rect=canvas.getBoundingClientRect(),size=Math.max(320,Math.min(1200,Math.round((rect.width||600)*(window.devicePixelRatio||1))));
 if(canvas.width!==size){canvas.width=size;canvas.height=size;}buffer.width=n;buffer.height=n;const pixels=bufferCtx.createImageData(n,n);
 for(let i=0;i<probs.length;i++){const p=probs[i],k=i*4;pixels.data[k]=Math.round(219+36*p);pixels.data[k+1]=Math.round(231-8*p);pixels.data[k+2]=Math.round(255-58*p);pixels.data[k+3]=255;}bufferCtx.putImageData(pixels,0,0);
 ctx.clearRect(0,0,size,size);ctx.imageSmoothingEnabled=true;ctx.drawImage(buffer,0,0,size,size);ctx.strokeStyle='#ffffffc9';ctx.lineWidth=Math.max(1,size/500);ctx.beginPath();
 const edge=(ax,ay,bx,by,a,b)=>{const t=(.5-a)/(b-a);return[(ax+(bx-ax)*t)/(n-1)*size,(ay+(by-ay)*t)/(n-1)*size];};
 for(let row=0;row<n-1;row++)for(let col=0;col<n-1;col++){const corners=[[col,row],[col+1,row],[col+1,row+1],[col,row+1]],values=[probs[row*n+col],probs[row*n+col+1],probs[(row+1)*n+col+1],probs[(row+1)*n+col]],crossings=[];for(let e=0;e<4;e++){const next=(e+1)%4;if((values[e]>=.5)!==(values[next]>=.5))crossings.push(edge(...corners[e],...corners[next],values[e],values[next]));}for(let i=0;i+1<crossings.length;i+=2){ctx.moveTo(...crossings[i]);ctx.lineTo(...crossings[i+1]);}}ctx.stroke();
 const px=x=>(x+1.15)/2.3*size,py=y=>(1.15-y)/2.3*size;
 for(const [points,heldOut]of[[snapshot.train,false],[snapshot.test,true]])for(const p of points){ctx.beginPath();ctx.arc(px(p.x),py(p.y),size*(heldOut?.0048:.0055),0,Math.PI*2);ctx.fillStyle=heldOut?'#ffffffd9':p.label?'#d77c40':'#2855ed';ctx.strokeStyle=heldOut?(p.label?'#c77845':'#426be2'):'#ffffffdf';ctx.lineWidth=Math.max(1,size/600);ctx.fill();ctx.stroke();}
 if(keyboardCursor){const x=px(cursor.x),y=py(cursor.y),r=size*.018;ctx.strokeStyle='#24334e';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.stroke();}
 canvas.setAttribute('aria-label','Neural-network probability field. '+snapshot.train.length+' training points and '+snapshot.test.length+' held-out test points. Test accuracy '+(snapshot.testAccuracy*100).toFixed(1)+'%. Arrow keys move the cursor; Enter adds a class '+(paintClass?'B':'A')+' point.');
}
function drawLoss(){if(!snapshot||!snapshot.history.length)return;const h=snapshot.history,maxStep=Math.max(1,h.at(-1).step),maxLoss=Math.max(.8,...h.map(p=>p.loss));byId('field-loss-path').setAttribute('d',h.map((p,i)=>(i?'L':'M')+(8+p.step/maxStep*264).toFixed(2)+','+(100-p.loss/maxLoss*88).toFixed(2)).join(' '));byId('field-loss-chart').setAttribute('aria-label','Training cross-entropy changed from '+h[0].loss.toFixed(3)+' to '+h.at(-1).loss.toFixed(3)+'.');}
function addPoint(x,y){if(!fieldWorker||!ready)return;desired=true;lastAction='';fieldWorker.postMessage({type:'point',generation,x,y,label:paintClass});syncField();}
patterns.forEach(b=>b.addEventListener('click',()=>initField(b.dataset.pattern)));byId('field-reset').addEventListener('click',()=>initField(kind));byId('field-train').addEventListener('click',()=>{desired=!(snapshot&&snapshot.running);lastAction='';syncField(desired);});
document.querySelectorAll('[data-paint]').forEach(b=>b.addEventListener('click',()=>{paintClass=Number(b.dataset.paint);document.querySelectorAll('[data-paint]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));drawField();}));
function paintAt(e){const r=canvas.getBoundingClientRect();addPoint((e.clientX-r.left)/r.width*2.3-1.15,1.15-(e.clientY-r.top)/r.height*2.3);}
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drawing=true;keyboardCursor=false;lastPaint=performance.now();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);paintAt(e);});canvas.addEventListener('pointermove',e=>{if(drawing&&performance.now()-lastPaint>120){lastPaint=performance.now();paintAt(e);}});canvas.addEventListener('pointerup',()=>drawing=false);canvas.addEventListener('pointercancel',()=>drawing=false);
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')cursor.x=Math.max(-1.1,cursor.x-.08);else if(e.key==='ArrowRight')cursor.x=Math.min(1.1,cursor.x+.08);else if(e.key==='ArrowUp')cursor.y=Math.min(1.1,cursor.y+.08);else if(e.key==='ArrowDown')cursor.y=Math.max(-1.1,cursor.y-.08);else if(e.key==='Enter'||e.key===' '){e.preventDefault();addPoint(cursor.x,cursor.y);return;}else return;e.preventDefault();keyboardCursor=true;drawField();});canvas.addEventListener('blur',()=>{keyboardCursor=false;drawField();});
function syncActivity(){lastTick=0;if(selected==='data'&&!fieldWorker)initField(kind);syncField();}
document.addEventListener('portfolio-demo-change',e=>{selected=e.detail.demo;syncActivity();});document.addEventListener('visibilitychange',syncActivity);
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;syncActivity();},{threshold:.05});observer.observe(byId('playground'));}else{inView=true;syncActivity();}
window.addEventListener('resize',drawField);
function frame(time){if(inView&&selected==='software'&&!document.hidden&&!clusterPaused){if(!lastTick)lastTick=time;if(time-lastTick>=60){cluster.tick(Math.min(150,time-lastTick)*1.6);lastTick=time;renderCluster();}}else lastTick=0;drawPackets();requestAnimationFrame(frame);}requestAnimationFrame(frame);
})();
