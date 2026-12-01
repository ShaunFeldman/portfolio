/* Fixed-membership replicated-log simulation and a small neural-network engine. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.PortfolioLabs=factory();})(globalThis,function(){
'use strict';
function randomSource(seed){let state=seed>>>0;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return(state+.5)/4294967296;};}
class ReplicatedLog{
 constructor(options={}){
  this.config=Object.assign({latencyMin:180,latencyMax:360,heartbeat:500,electionMin:1900,electionMax:4800,autoEvery:2100},options);
  this.random=randomSource(options.seed||73);this.now=0;this.messages=[];this.events=[];this.sequence=0;this.requestSequence=0;this.partition=null;
  this.committed=new Map();this.latencies=[];this.nextAuto=this.config.autoEvery;
  this.nodes=Array.from({length:5},(_,id)=>({id,up:true,role:'follower',term:0,votedFor:null,log:[{term:0,clientId:null}],commit:0,next:[],match:[],votes:new Set(),deadline:0,heartbeatAt:0}));
  this.nodes.forEach(n=>this.resetDeadline(n));this.nodes[0].deadline=Math.min(650,this.config.electionMin*.4);this.event('Cluster ready. Electing a leader.');
 }
 event(text,type='system'){this.events.push({time:this.now,text,type});if(this.events.length>100)this.events.shift();}
 resetDeadline(n){n.deadline=this.now+this.config.electionMin+this.random()*(this.config.electionMax-this.config.electionMin);}
 connected(a,b){return this.nodes[a].up&&this.nodes[b].up&&(!this.partition||this.partition[a]===this.partition[b]);}
 send(from,to,type,payload){if(!this.connected(from,to))return;const latency=this.config.latencyMin+this.random()*(this.config.latencyMax-this.config.latencyMin);this.messages.push(Object.assign({id:++this.sequence,from,to,type,sentAt:this.now,deliverAt:this.now+latency},payload));}
 follow(n,term){if(term>n.term){n.term=term;n.votedFor=null;}n.role='follower';n.votes.clear();this.resetDeadline(n);}
 elect(n){n.role='candidate';n.term++;n.votedFor=n.id;n.votes=new Set([n.id]);this.resetDeadline(n);const last=n.log.length-1;this.event(String.fromCharCode(65+n.id)+' requests votes · term '+n.term,'election');for(const peer of this.nodes)if(peer.id!==n.id)this.send(n.id,peer.id,'vote',{term:n.term,lastIndex:last,lastTerm:n.log[last].term});}
 lead(n){n.role='leader';n.next=Array(5).fill(n.log.length);n.match=Array(5).fill(0);n.log.push({term:n.term,clientId:null,createdAt:this.now});n.match[n.id]=n.log.length-1;n.next[n.id]=n.log.length;this.event(String.fromCharCode(65+n.id)+' elected leader · term '+n.term,'leader');this.broadcast(n);n.heartbeatAt=this.now+this.config.heartbeat;}
 appendTo(n,peer){if(peer===n.id)return;const next=Math.max(1,Math.min(n.next[peer]||1,n.log.length)),prev=next-1,entries=n.log.slice(next,next+8).map(e=>Object.assign({},e));this.send(n.id,peer,'append',{term:n.term,prevIndex:prev,prevTerm:n.log[prev].term,entries,leaderCommit:n.commit});}
 broadcast(n){for(const peer of this.nodes)if(peer.id!==n.id)this.appendTo(n,peer.id);}
 observe(n){for(let i=1;i<=n.commit;i++){const e=n.log[i];if(e.clientId&&!this.committed.has(e.clientId)){this.committed.set(e.clientId,{index:i,term:e.term,value:e.value});this.latencies.push(this.now-e.createdAt);if(this.latencies.length>300)this.latencies.shift();this.event('Write '+e.clientId+' committed at log '+i,'commit');}}}
 advanceCommit(n){for(let index=n.log.length-1;index>n.commit;index--){if(n.log[index].term!==n.term)continue;let replicas=0;for(let peer=0;peer<5;peer++)if(n.match[peer]>=index)replicas++;if(replicas>=3){n.commit=index;this.observe(n);this.broadcast(n);break;}}}
 receive(m){
  const n=this.nodes[m.to];if(!this.connected(m.from,m.to))return;if(m.term>n.term)this.follow(n,m.term);
  if(m.type==='vote'){
   const last=n.log.length-1,current=m.lastTerm>n.log[last].term||(m.lastTerm===n.log[last].term&&m.lastIndex>=last),granted=m.term===n.term&&current&&(n.votedFor===null||n.votedFor===m.from);
   if(granted){n.votedFor=m.from;this.resetDeadline(n);}this.send(n.id,m.from,'voteReply',{term:n.term,granted});return;
  }
  if(m.type==='voteReply'){if(n.role==='candidate'&&m.term===n.term&&m.granted){n.votes.add(m.from);if(n.votes.size>=3)this.lead(n);}return;}
  if(m.type==='append'){
   if(m.term<n.term){this.send(n.id,m.from,'appendReply',{term:n.term,ok:false,requestPrev:m.prevIndex,hint:n.log.length-1});return;}
   n.role='follower';this.resetDeadline(n);
   if(m.prevIndex>=n.log.length||n.log[m.prevIndex].term!==m.prevTerm){this.send(n.id,m.from,'appendReply',{term:n.term,ok:false,requestPrev:m.prevIndex,hint:Math.min(m.prevIndex-1,n.log.length-1)});return;}
   let position=m.prevIndex+1;
   for(const e of m.entries){if(n.log[position]&&n.log[position].term!==e.term){if(position<=n.commit)throw new Error('Committed log conflict');n.log.length=position;}if(!n.log[position])n.log.push(Object.assign({},e));position++;}
   const matched=m.prevIndex+m.entries.length,nextCommit=Math.min(m.leaderCommit,matched);if(nextCommit>n.commit){n.commit=nextCommit;this.observe(n);}
   this.send(n.id,m.from,'appendReply',{term:n.term,ok:true,match:matched,requestPrev:m.prevIndex});return;
  }
  if(m.type==='appendReply'&&n.role==='leader'&&m.term===n.term){const peer=m.from;if(m.ok){n.match[peer]=Math.max(n.match[peer]||0,m.match);n.next[peer]=n.match[peer]+1;this.advanceCommit(n);if(n.next[peer]<n.log.length)this.appendTo(n,peer);}else if(m.requestPrev>=(n.match[peer]||0)){n.next[peer]=Math.max(1,Math.min((n.next[peer]||1)-1,m.hint+1));this.appendTo(n,peer);}}
 }
 leader(){return this.nodes.filter(n=>n.up&&n.role==='leader').sort((a,b)=>b.term-a.term||a.id-b.id)[0]||null;}
 write(){const n=this.leader();if(!n)return false;const id=String(++this.requestSequence).padStart(3,'0');n.log.push({term:n.term,clientId:id,value:'value-'+id,createdAt:this.now});n.match[n.id]=n.log.length-1;n.next[n.id]=n.log.length;this.broadcast(n);return id;}
 setNode(id,up){const n=this.nodes[id];if(n.up===up)return;n.up=up;n.role='follower';n.votes.clear();this.resetDeadline(n);this.messages=this.messages.filter(m=>m.from!==id&&m.to!==id);this.event('Node '+String.fromCharCode(65+id)+(up?' restored':' offline'),'fault');}
 split(){if(this.partition){this.partition=null;this.event('Network healed. Logs can reconcile.','fault');return;}const leader=this.leader(),first=leader?leader.id:0,second=(first+1)%5;this.partition=this.nodes.map(n=>(n.id===first||n.id===second)?0:1);this.event('Network partitioned: two nodes / three nodes.','fault');}
 restore(){this.partition=null;this.nodes.forEach(n=>{if(!n.up)this.setNode(n.id,true);});this.event('All nodes online. Network restored.','fault');}
 tick(delta,auto=true){this.now+=delta;const due=this.messages.filter(m=>m.deliverAt<=this.now).sort((a,b)=>a.deliverAt-b.deliverAt||a.id-b.id);this.messages=this.messages.filter(m=>m.deliverAt>this.now);for(const m of due)this.receive(m);for(const n of this.nodes){if(!n.up)continue;if(n.role!=='leader'&&this.now>=n.deadline)this.elect(n);if(n.role==='leader'&&this.now>=n.heartbeatAt){this.broadcast(n);n.heartbeatAt=this.now+this.config.heartbeat;}}if(auto&&this.now>=this.nextAuto){if(this.requestSequence<300)this.write();this.nextAuto=this.now+this.config.autoEvery;}}
 p95(){if(!this.latencies.length)return null;const values=[...this.latencies].sort((a,b)=>a-b);return values[Math.ceil(values.length*.95)-1];}
 assertSafety(){for(let a=0;a<5;a++)for(let b=a+1;b<5;b++){const x=this.nodes[a],y=this.nodes[b];for(let i=1;i<=Math.min(x.commit,y.commit);i++)if(x.log[i].term!==y.log[i].term||x.log[i].clientId!==y.log[i].clientId)throw new Error('Committed prefixes diverged');}return true;}
}
function makeDataset(kind='spirals',seed=42){const random=randomSource(seed),train=[],test=[];for(let label=0;label<2;label++)for(let i=0;i<120;i++){let x,y;const noise=()=>((random()+random()+random())/3-.5);if(kind==='rings'){const angle=random()*Math.PI*2,r=(label?.76:.32)+noise()*.2;x=r*Math.cos(angle);y=r*Math.sin(angle);}else if(kind==='moons'){const angle=random()*Math.PI;x=label?.55-Math.cos(angle)*.7:Math.cos(angle)*.7-.35;y=label?.2-Math.sin(angle)*.65:Math.sin(angle)*.65-.2;x+=noise()*.17;y+=noise()*.17;}else{const t=.08+random()*.88,angle=t*Math.PI*3+label*Math.PI+noise()*.3;x=t*Math.cos(angle)+noise()*.06;y=t*Math.sin(angle)+noise()*.06;}const p={x,y,label};(i<80?train:test).push(p);}return{train,test,kind};}
class NeuralField{
 constructor(seed=9){this.random=randomSource(seed);this.sizes=[2,24,24,1];this.step=0;this.layers=this.sizes.slice(1).map((size,l)=>{const input=this.sizes[l],limit=Math.sqrt(6/(input+size)),w=Float64Array.from({length:input*size},()=>((this.random()*2)-1)*limit);return{input,size,w,b:new Float64Array(size),gw:new Float64Array(w.length),gb:new Float64Array(size),mw:new Float64Array(w.length),vw:new Float64Array(w.length),mb:new Float64Array(size),vb:new Float64Array(size)};});}
 forward(x,y){const a=[new Float64Array([x,y])];for(let l=0;l<this.layers.length;l++){const layer=this.layers[l],prev=a[l],next=new Float64Array(layer.size);for(let j=0;j<layer.size;j++){let sum=layer.b[j];for(let i=0;i<layer.input;i++)sum+=layer.w[j*layer.input+i]*prev[i];next[j]=l===this.layers.length-1?1/(1+Math.exp(-Math.max(-40,Math.min(40,sum)))):Math.tanh(sum);}a.push(next);}return a;}
 predict(x,y){return this.forward(x,y)[3][0];}
 trainBatch(points,batchSize=32,rate=.008){
  this.layers.forEach(l=>{l.gw.fill(0);l.gb.fill(0);});
  for(let sample=0;sample<batchSize;sample++){
   const p=points[Math.floor(this.random()*points.length)],a=this.forward(p.x,p.y);let delta=new Float64Array([a[3][0]-p.label]);
   for(let l=2;l>=0;l--){const layer=this.layers[l],prev=a[l];for(let j=0;j<layer.size;j++){layer.gb[j]+=delta[j];for(let i=0;i<layer.input;i++)layer.gw[j*layer.input+i]+=delta[j]*prev[i];}if(l>0){const next=new Float64Array(layer.input);for(let i=0;i<layer.input;i++){let sum=0;for(let j=0;j<layer.size;j++)sum+=layer.w[j*layer.input+i]*delta[j];next[i]=sum*(1-prev[i]*prev[i]);}delta=next;}}
  }
  this.step++;const c1=1-Math.pow(.9,this.step),c2=1-Math.pow(.999,this.step);
  for(const layer of this.layers)for(const [values,grad,m,v] of [[layer.w,layer.gw,layer.mw,layer.vw],[layer.b,layer.gb,layer.mb,layer.vb]])for(let i=0;i<values.length;i++){const g=grad[i]/batchSize;m[i]=.9*m[i]+.1*g;v[i]=.999*v[i]+.001*g*g;values[i]-=rate*(m[i]/c1)/(Math.sqrt(v[i]/c2)+1e-8);}
 }
 metrics(points){let loss=0,correct=0;for(const p of points){const q=Math.max(1e-9,Math.min(1-1e-9,this.predict(p.x,p.y)));loss-=p.label*Math.log(q)+(1-p.label)*Math.log(1-q);if((q>=.5?1:0)===p.label)correct++;}return{loss:loss/points.length,accuracy:correct/points.length};}
}
return{ReplicatedLog,NeuralField,makeDataset,randomSource};
});
