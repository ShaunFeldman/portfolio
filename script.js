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
  document.dispatchEvent(new CustomEvent("portfolio-demo-change",{detail:{demo:tab.dataset.demo}}));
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
