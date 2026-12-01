'use strict';
document.documentElement.classList.add('js-enabled');

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.getElementById('navigation');
function closeMenu() {
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded','false');
  menuButton.setAttribute('aria-label','Open menu');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  navigation.classList.toggle('open',open);
  menuButton.setAttribute('aria-expanded',String(open));
  menuButton.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click',closeMenu));
document.addEventListener('keydown',event => {
  if(event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {closeMenu();menuButton.focus();}
});
document.addEventListener('click',event => {if(!event.target.closest('.site-header'))closeMenu();});
window.matchMedia('(min-width: 601px)').addEventListener('change',closeMenu);

const demoTabs = [...document.querySelectorAll('[data-demo]')];
function activateDemo(tab, focus = false) {
  demoTabs.forEach(item => {
    const selected = item === tab;
    item.setAttribute('aria-selected',String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
  if(focus)tab.focus();
}
demoTabs.forEach((tab,index) => {
  tab.addEventListener('click',()=>activateDemo(tab));
  tab.addEventListener('keydown',event => {
    let next;
    if(event.key==='ArrowRight')next=(index+1)%demoTabs.length;
    if(event.key==='ArrowLeft')next=(index-1+demoTabs.length)%demoTabs.length;
    if(event.key==='Home')next=0;
    if(event.key==='End')next=demoTabs.length-1;
    if(next!==undefined){event.preventDefault();activateDemo(demoTabs[next],true);}
  });
});

// Unweighted breadth-first search: each orthogonal move has the same cost.
function shortestPath(columns, rows, walls, start, end) {
  if(walls.has(start)||walls.has(end))return {path:[],visited:[]};
  const queue=[start],seen=new Set([start]),parents=new Map();
  let head=0;
  while(head<queue.length){
    const current=queue[head++];
    if(current===end)break;
    const row=Math.floor(current/columns),column=current%columns;
    for(const [dr,dc] of [[-1,0],[0,1],[1,0],[0,-1]]){
      const nr=row+dr,nc=column+dc;
      if(nr<0||nr>=rows||nc<0||nc>=columns)continue;
      const next=nr*columns+nc;
      if(seen.has(next)||walls.has(next))continue;
      seen.add(next);parents.set(next,current);queue.push(next);
    }
  }
  if(!seen.has(end))return {path:[],visited:[...seen]};
  const path=[];
  for(let current=end;current!==undefined;current=parents.get(current))path.push(current);
  return {path:path.reverse(),visited:[...seen]};
}
const mazeColumns=8,mazeRows=6,mazeStart=16,mazeEnd=31;
const mazeWalls=new Set([10,18,26,34,5,13,21,29,38]);
const mazeGrid=document.getElementById('maze-grid');
const mazeStatus=document.getElementById('maze-status');
let mazePath=new Set(),mazeVisited=new Set();
const mazeCells=[];
function updateMaze(){
  mazeCells.forEach((cell,index)=>{
    const special=index===mazeStart?'start':index===mazeEnd?'end':null;
    cell.className='maze-cell'+(mazeWalls.has(index)?' wall':'')+(mazeVisited.has(index)?' visited':'')+(mazePath.has(index)?' path':'')+(special?' '+special:'');
    cell.textContent=index===mazeStart?'S':index===mazeEnd?'E':'';
    const state=special?special:mazeWalls.has(index)?'wall':mazePath.has(index)?'route':'open';
    cell.setAttribute('aria-label',`Row ${Math.floor(index/mazeColumns)+1}, column ${index%mazeColumns+1}: ${state}`);
    if(!special)cell.setAttribute('aria-pressed',String(mazeWalls.has(index)));
  });
}
for(let index=0;index<mazeColumns*mazeRows;index++){
  const cell=document.createElement('button');cell.type='button';cell.tabIndex=index===mazeStart?0:-1;
  cell.addEventListener('click',()=>{
    mazeCells.forEach(item=>item.tabIndex=item===cell?0:-1);
    if(index===mazeStart||index===mazeEnd)return;
    if(mazeWalls.has(index))mazeWalls.delete(index);else mazeWalls.add(index);
    mazePath.clear();mazeVisited.clear();updateMaze();mazeStatus.textContent='Grid changed. Find a new path.';
  });
  cell.addEventListener('keydown',event=>{
    let row=Math.floor(index/mazeColumns),column=index%mazeColumns;
    if(event.key==='ArrowUp')row=Math.max(0,row-1);
    else if(event.key==='ArrowDown')row=Math.min(mazeRows-1,row+1);
    else if(event.key==='ArrowLeft')column=Math.max(0,column-1);
    else if(event.key==='ArrowRight')column=Math.min(mazeColumns-1,column+1);
    else if(event.key==='Home')column=0;
    else if(event.key==='End')column=mazeColumns-1;
    else return;
    event.preventDefault();const target=mazeCells[row*mazeColumns+column];
    mazeCells.forEach(item=>item.tabIndex=item===target?0:-1);target.focus();
  });
  mazeGrid.appendChild(cell);mazeCells.push(cell);
}
updateMaze();
document.getElementById('find-path').addEventListener('click',()=>{
  const result=shortestPath(mazeColumns,mazeRows,mazeWalls,mazeStart,mazeEnd);
  mazePath=new Set(result.path);mazeVisited=new Set(result.visited);updateMaze();
  mazeStatus.textContent=result.path.length?`Shortest route found: ${result.path.length-1} moves.`:'No route available. Remove a wall and try again.';
});
document.getElementById('clear-walls').addEventListener('click',()=>{
  mazeWalls.clear();mazePath.clear();mazeVisited.clear();updateMaze();mazeStatus.textContent='Walls cleared. Try a direct route, or build your own puzzle.';
});
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return (state + 0.5) / 4294967296; };
}
function simulatePaths(volatility, seed = 42, count = 24, steps = 60) {
  const random = seededRandom(seed);
  const dt = 1 / steps;
  return Array.from({length:count}, () => {
    const path = [100];
    for (let step = 0; step < steps; step++) {
      const normal = Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
      path.push(path[path.length - 1] * Math.exp(-0.5 * volatility * volatility * dt + volatility * Math.sqrt(dt) * normal));
    }
    return path;
  });
}
function quantile(sorted, p) {
  const index = (sorted.length - 1) * p;
  const low = Math.floor(index);
  return sorted[low] + (sorted[Math.ceil(index)] - sorted[low]) * (index - low);
}
const svgNamespace = 'http://www.w3.org/2000/svg';
function svgElement(tag, attributes, text) {
  const element = document.createElementNS(svgNamespace, tag);
  Object.entries(attributes).forEach(([key,value]) => element.setAttribute(key, String(value)));
  if (text !== undefined) element.textContent = text;
  return element;
}
function updateSimulation(announce = false) {
  const slider = document.getElementById('volatility');
  const percentage = Number(slider.value);
  document.getElementById('volatility-value').textContent = `${percentage}%`;
  slider.setAttribute('aria-valuetext', `${percentage} percent annualized volatility`);
  const paths = simulatePaths(percentage / 100);
  const ends = paths.map(path => path[path.length - 1]).sort((a,b) => a-b);
  const low = quantile(ends, 0.1), median = quantile(ends, 0.5), high = quantile(ends, 0.9);
  document.getElementById('simulation-low').textContent = low.toFixed(1);
  document.getElementById('simulation-median').textContent = median.toFixed(1);
  document.getElementById('simulation-high').textContent = high.toFixed(1);
  const chart = document.getElementById('simulation-chart');
  chart.querySelectorAll('[data-generated]').forEach(node => node.remove());
  const group = svgElement('g', {'data-generated':'true','aria-hidden':'true'});
  const left = 42, top = 20, width = 458, height = 220;
  const maxValue = Math.max(...paths.flat());
  const yMax = Math.max(250, Math.ceil(maxValue / 50) * 50);
  const x = step => left + step / 60 * width;
  const y = value => top + height - value / yMax * height;
  for (let i = 0; i <= 5; i++) {
    const value = yMax * i / 5;
    group.appendChild(svgElement('line',{x1:left,x2:left+width,y1:y(value),y2:y(value),stroke:'#e1e8f6','stroke-width':1}));
    group.appendChild(svgElement('text',{x:left-8,y:y(value)+4,'text-anchor':'end',fill:'#65758e','font-size':12,'font-family':'sans-serif'},String(Math.round(value))));
  }
  group.appendChild(svgElement('line',{x1:left,x2:left+width,y1:y(100),y2:y(100),stroke:'#b0c1e6','stroke-dasharray':'4 4'}));
  paths.forEach((path,index) => {
    const points = path.map((value,step)=>`${x(step).toFixed(2)},${y(value).toFixed(2)}`).join(' ');
    group.appendChild(svgElement('polyline',{points,fill:'none',stroke:index%3===0?'#2354f4':index%3===1?'#38a78b':'#9b7bd5','stroke-width':1.4,opacity:0.48}));
  });
  group.appendChild(svgElement('text',{x:left,y:264,fill:'#65758e','font-size':12,'font-family':'sans-serif'},'Start · 100'));
  group.appendChild(svgElement('text',{x:left+width,y:264,'text-anchor':'end',fill:'#65758e','font-size':12,'font-family':'sans-serif'},'One year · 60 steps'));
  chart.appendChild(group);
  const summary = `24 simulated paths at ${percentage}% annualized volatility, starting at 100. Final sample 10th percentile ${low.toFixed(1)}, median ${median.toFixed(1)}, 90th percentile ${high.toFixed(1)}. Vertical axis 0 to ${yMax}.`;
  document.getElementById('simulation-description').textContent = summary;
  if (announce) document.getElementById('simulation-status').textContent = summary;
}
document.getElementById('volatility').addEventListener('input', () => updateSimulation());
document.getElementById('volatility').addEventListener('change', () => updateSimulation(true));
updateSimulation();


// The data demo fits a line to fixed synthetic observations.
function fitLine(points){
  const count=points.length;
  const meanX=points.reduce((sum,p)=>sum+p.x,0)/count;
  const meanY=points.reduce((sum,p)=>sum+p.y,0)/count;
  const xx=points.reduce((sum,p)=>sum+(p.x-meanX)**2,0);
  const xy=points.reduce((sum,p)=>sum+(p.x-meanX)*(p.y-meanY),0);
  const slope=xx===0?0:xy/xx;
  return {slope,intercept:meanY-slope*meanX};
}
const originalPoints=[{x:1,y:4.4},{x:2,y:7.8},{x:3,y:8.5},{x:4,y:11.7},{x:5,y:12.1},{x:6,y:15.9},{x:7,y:16.5},{x:8,y:20.1},{x:9,y:20.4},{x:10,y:23.5}];
const outlierPoint={x:9,y:45};
const originalFit=fitLine(originalPoints);
let includeOutlier=false;
function updateData(){
  const points=includeOutlier?[...originalPoints,outlierPoint]:originalPoints;
  const fit=fitLine(points),chart=document.getElementById('data-chart');
  chart.querySelectorAll('[data-generated]').forEach(node=>node.remove());
  const group=svgElement('g',{'data-generated':'true','aria-hidden':'true'});
  const left=42,top=20,width=458,height=230,x=v=>left+v/11*width,y=v=>top+height-v/50*height;
  for(let value=0;value<=50;value+=10){
    group.appendChild(svgElement('line',{x1:left,x2:left+width,y1:y(value),y2:y(value),stroke:'#e1e8f6'}));
    group.appendChild(svgElement('text',{x:left-8,y:y(value)+4,'text-anchor':'end',fill:'#65758e','font-size':12,'font-family':'sans-serif'},String(value)));
  }
  group.appendChild(svgElement('line',{x1:x(0),y1:y(fit.intercept),x2:x(11),y2:y(fit.intercept+fit.slope*11),stroke:'#2855ed','stroke-width':2.5}));
  originalPoints.forEach(p=>group.appendChild(svgElement('circle',{cx:x(p.x),cy:y(p.y),r:5.5,fill:'#469f87',stroke:'white','stroke-width':1.5})));
  if(includeOutlier){
    group.appendChild(svgElement('circle',{cx:x(outlierPoint.x),cy:y(outlierPoint.y),r:7,fill:'#d77d43',stroke:'white','stroke-width':2}));
    group.appendChild(svgElement('text',{x:x(outlierPoint.x)-12,y:y(outlierPoint.y)-13,'text-anchor':'end',fill:'#a75e33','font-size':13,'font-family':'sans-serif'},'outlier'));
  }
  group.appendChild(svgElement('text',{x:left,y:278,fill:'#65758e','font-size':12,'font-family':'sans-serif'},'Input'));
  group.appendChild(svgElement('text',{x:left+width,y:278,'text-anchor':'end',fill:'#65758e','font-size':12,'font-family':'sans-serif'},'Synthetic observations'));
  chart.appendChild(group);
  document.getElementById('data-slope').textContent=`+${fit.slope.toFixed(2)}`;
  const difference=Math.round((fit.slope/originalFit.slope-1)*100);
  const summary=includeOutlier?`One point makes the trend look ${difference}% steeper.`:'The line follows the original points.';
  document.getElementById('data-status').textContent=summary;
  document.getElementById('data-chart-description').textContent=`${points.length} synthetic observations. Fitted rise ${fit.slope.toFixed(2)} per input step. ${summary}`;
  const button=document.getElementById('toggle-outlier');
  button.textContent=includeOutlier?'Remove outlier':'Add an outlier';button.setAttribute('aria-pressed',String(includeOutlier));
}
document.getElementById('toggle-outlier').addEventListener('click',()=>{includeOutlier=!includeOutlier;updateData();});
updateData();

const copyButton=document.getElementById('copy-email'),copyStatus=document.getElementById('copy-status');
copyButton.addEventListener('click',async()=>{
  copyStatus.textContent='';
  try{
    if(!navigator.clipboard||!window.isSecureContext)throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText('shaun.feldman@mail.utoronto.ca');copyStatus.textContent='Email copied.';
  }catch{copyStatus.textContent='Select the email to copy it, or click it to open your email app.';}
});
document.getElementById('year').textContent=new Date().getFullYear();
function openLinkedDetails(){
  const id=window.location.hash.slice(1);
  if(!['aws-experience','rbc-experience','brookfield-experience','cibc-experience','skills'].includes(id))return;
  document.getElementById(id).open=true;
}
window.addEventListener('hashchange',openLinkedDetails);openLinkedDetails();
