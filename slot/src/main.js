import './style.css';
import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';

const stageEl = document.getElementById('game-stage');
const balanceEl = document.getElementById('balance');
const betEl = document.getElementById('betValue');
const winEl = document.getElementById('winValue');
const spinBtn = document.getElementById('spinBtn');
const autoBtn = document.getElementById('autoBtn');
const toastEl = document.getElementById('toast');

const SYMBOLS = [
  { id:'gem', icon:'💎', name:'SAPPHIRE', pay:5, color:0x53d9f4 },
  { id:'crown', icon:'👑', name:'CROWN', pay:4, color:0xf4c85f },
  { id:'lion', icon:'🦁', name:'ROYAL LION', pay:4, color:0xf1a64d },
  { id:'urn', icon:'🏺', name:'RELIC', pay:3, color:0x78b8e8 },
  { id:'trident', icon:'🔱', name:'TRIDENT', pay:3, color:0xb69cff },
  { id:'coin', icon:'🪙', name:'GOLD COIN', pay:2, color:0xffd46b },
  { id:'eye', icon:'🧿', name:'AMULET', pay:2, color:0x65d6c8 },
  { id:'wild', icon:'W', name:'WILD', pay:8, color:0xffdf8b, special:true },
  { id:'scatter', icon:'✨', name:'SCATTER', pay:0, color:0xf0a9ff, special:true }
];

const app = new Application();
let reels = [];
let balance = 10000;
let bet = 20;
let spinning = false;
let auto = false;
let soundOn = true;
let toastTimer;
let lastWinCells = [];

const symbolById = Object.fromEntries(SYMBOLS.map(s => [s.id, s]));

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function updateHud() {
  balanceEl.textContent = balance.toLocaleString('en-US');
  betEl.textContent = bet;
}

function makeText(text, style) {
  return new Text({ text, style });
}

function drawCell(container, symbol, x, y, w, h, highlighted=false) {
  container.removeChildren();
  const outer = new Graphics()
    .roundRect(x, y, w, h, 12)
    .fill({ color: highlighted ? 0x5b3b60 : 0x211832, alpha: 0.98 })
    .stroke({ color: highlighted ? 0xffdf91 : 0x8f6a48, width: highlighted ? 2.4 : 1.1, alpha: highlighted ? 1 : 0.62 });
  container.addChild(outer);

  const inner = new Graphics()
    .roundRect(x+4, y+4, w-8, h-8, 9)
    .fill({ color: symbol.color, alpha: 0.075 });
  container.addChild(inner);

  const shine = new Graphics()
    .roundRect(x+7, y+7, w-14, Math.max(8,h*.18), 7)
    .fill({ color: 0xffffff, alpha: 0.045 });
  container.addChild(shine);

  if (symbol.special) {
    const halo = new Graphics().circle(x+w/2, y+h*.43, Math.min(w,h)*.31)
      .fill({ color: symbol.color, alpha: .12 })
      .stroke({ color: symbol.color, width: 1, alpha: .35 });
    container.addChild(halo);
  }

  const iconStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: Math.min(w*.48, h*.48),
    fontWeight: '700',
    fill: symbol.id === 'wild' ? 0xffe4a2 : 0xffffff,
    stroke: { color: 0x140d20, width: 3 },
    dropShadow: { color: 0x000000, alpha: .35, blur: 5, distance: 3 }
  });
  const icon = makeText(symbol.icon, iconStyle);
  icon.anchor.set(.5);
  icon.x = x+w/2;
  icon.y = y+h*.43;
  container.addChild(icon);

  const label = makeText(symbol.name, new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: Math.max(7, Math.min(9, w*.095)),
    fontWeight: '800',
    letterSpacing: 1.1,
    fill: highlighted ? 0xffe5a1 : 0xcab58d
  }));
  label.anchor.set(.5);
  label.x = x+w/2;
  label.y = y+h*.83;
  container.addChild(label);

  if (highlighted) {
    const sparkle = new Graphics().circle(x+w*.82,y+h*.18,3).fill({color:0xfff0bd});
    container.addChild(sparkle);
  }
}

function randomSymbol() {
  const roll = Math.random();
  if (roll < .035) return symbolById.wild;
  if (roll < .075) return symbolById.scatter;
  return SYMBOLS[Math.floor(Math.random() * 7)];
}

function layoutReels() {
  const width = stageEl.clientWidth;
  const height = stageEl.clientHeight;
  app.renderer.resize(width, height);
  app.stage.removeChildren();
  reels = [];

  const marginX = Math.max(8, width * .025);
  const gap = Math.max(5, width * .012);
  const gridW = width - marginX*2;
  const cellW = (gridW - gap*4) / 5;
  const cellH = (height - 22) / 3;
  const top = 11;

  const bg = new Graphics()
    .roundRect(0,0,width,height,10)
    .fill({ color:0x160f24 });
  app.stage.addChild(bg);

  const glow = new Graphics()
    .roundRect(marginX-4,top-4,gridW+8,height-14,12)
    .fill({ color:0x9d6b45, alpha:.08 })
    .stroke({ color:0xd8ad6a, width:1, alpha:.25 });
  app.stage.addChild(glow);

  for (let c=0;c<5;c++) {
    const reel = { cells:[], x:marginX+c*(cellW+gap), busy:false };
    for (let r=0;r<3;r++) {
      const cell = new Container();
      reel.cells.push({ container:cell, symbol:randomSymbol(), row:r });
      drawCell(cell, reel.cells[r].symbol, 0, 0, cellW, cellH);
      cell.x = reel.x;
      cell.y = top+r*(cellH+7);
      app.stage.addChild(cell);
    }
    reels.push(reel);
  }

  // Decorative reel rails
  for (let c=1;c<5;c++) {
    const x = marginX+c*cellW+(c-.5)*gap;
    app.stage.addChild(new Graphics().rect(x-0.5,top,1,height-22).fill({color:0xe5bd79,alpha:.13}));
  }
  app.__cellMetrics = { cellW, cellH, top, gap, marginX };
}

function playTone(freq=520, duration=.08, type='sine') {
  if (!soundOn) return;
  try {
    const ctx = playTone.ctx || (playTone.ctx = new (window.AudioContext || window.webkitAudioContext)());
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(.035,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime+duration);
  } catch {}
}

function checkWins(grid) {
  const wins = [];
  // Five simple horizontal demo paylines.
  for (let row=0; row<3; row++) {
    const line = grid.map(col => col[row]);
    const first = line[0].id === 'wild' ? line.find(s => s.id !== 'wild' && s.id !== 'scatter') || line[0] : line[0];
    let count = 0;
    for (const s of line) {
      if (s.id === 'scatter') break;
      if (s.id === first.id || s.id === 'wild') count++;
      else break;
    }
    if (count >= 3 && first.id !== 'scatter') {
      const multiplier = count === 3 ? 2 : count === 4 ? 5 : 12;
      wins.push({ row, count, amount: bet * multiplier, symbol:first });
    }
  }
  const scatters = grid.flat().filter(s => s.id === 'scatter').length;
  if (scatters >= 3) wins.push({ row:-1, count:scatters, amount:bet*5, symbol:symbolById.scatter, scatter:true });
  return wins;
}

function renderGrid(grid, highlighted=[]) {
  const {cellW,cellH,top} = app.__cellMetrics;
  for (let c=0;c<5;c++) {
    for (let r=0;r<3;r++) {
      const cell = reels[c].cells[r];
      cell.symbol = grid[c][r];
      const isWin = highlighted.some(w => w.scatter ? cell.symbol.id === 'scatter' : w.row === r && c < w.count);
      drawCell(cell.container, cell.symbol, 0, 0, cellW, cellH, isWin);
      cell.container.y = top+r*(cellH+7);
    }
  }
}

function createDemoResult() {
  const grid = Array.from({length:5},()=>Array.from({length:3},randomSymbol));
  // Occasionally create a visible horizontal line for demo presentation.
  if (Math.random() < .42) {
    const row = Math.floor(Math.random()*3);
    const symbol = SYMBOLS[Math.floor(Math.random()*6)];
    const count = 3 + Math.floor(Math.random()*3);
    for (let c=0;c<count;c++) grid[c][row] = symbol;
  }
  return grid;
}

function animateSpin() {
  if (spinning) return;
  if (balance < bet) {
    showToast('Not enough demo credits. Resetting demo balance.');
    balance = 10000;
    updateHud();
    return;
  }
  spinning = true;
  spinBtn.disabled = true;
  balance -= bet;
  updateHud();
  winEl.textContent = '0.00';
  lastWinCells = [];
  playTone(180,.12,'sawtooth');

  const result = createDemoResult();
  const start = performance.now();
  const durations = [900,1120,1340,1560,1780];
  const intervals = [55,61,67,73,79];
  let nextTick = [0,0,0,0,0];
  let stopped = [false,false,false,false,false];
  const ticker = () => {
    const elapsed = performance.now()-start;
    for (let c=0;c<5;c++) {
      if (stopped[c]) continue;
      if (elapsed >= durations[c]) {
        stopped[c] = true;
        playTone(330+c*65,.09,'triangle');
        continue;
      }
      if (elapsed >= nextTick[c]) {
        nextTick[c] = elapsed + intervals[c];
        for (let r=0;r<3;r++) {
          const cell = reels[c].cells[r];
          cell.symbol = randomSymbol();
          const {cellW,cellH,top} = app.__cellMetrics;
          drawCell(cell.container,cell.symbol,0,0,cellW,cellH);
          cell.container.y = top+r*(cellH+7) + Math.sin(elapsed*.035+c)*1.5;
        }
      }
    }
    if (stopped.every(Boolean)) {
      app.ticker.remove(ticker);
      finishSpin(result);
    }
  };
  app.ticker.add(ticker);
}

function finishSpin(grid) {
  renderGrid(grid);
  const wins = checkWins(grid);
  const total = wins.reduce((sum,w)=>sum+w.amount,0);
  if (total > 0) {
    balance += total;
    winEl.textContent = total.toFixed(2);
    const rows = wins.filter(w=>!w.scatter);
    if (rows.length) renderGrid(grid, rows);
    showToast(wins.some(w=>w.scatter) ? 'SCATTER BONUS! Demo celebration!' : 'NICE WIN! Your symbols connected.');
    playTone(660,.18,'sine');
    setTimeout(()=>playTone(880,.2,'sine'),130);
    if (total >= bet*10) bigWin(total);
  } else {
    winEl.textContent = '0.00';
  }
  updateHud();
  spinning = false;
  spinBtn.disabled = false;
  if (auto) setTimeout(()=>{ if(auto) animateSpin(); },500);
}

function bigWin(amount) {
  showToast(`BIG WIN • +${amount.toFixed(2)} DEMO CREDITS`);
  const overlay = new Graphics().rect(0,0,app.renderer.width,app.renderer.height).fill({color:0x10091e,alpha:.56});
  const title = new Text({text:'BIG WIN!',style:new TextStyle({fontFamily:'Georgia,serif',fontSize:Math.min(58,app.renderer.width*.12),fontWeight:'bold',fill:0xffdf8b,stroke:{color:0x6b3b19,width:5},dropShadow:{color:0x000000,alpha:.65,blur:10,distance:5}})});
  title.anchor.set(.5); title.x=app.renderer.width/2; title.y=app.renderer.height/2-8;
  const amountText = new Text({text:`+${amount.toFixed(2)}`,style:new TextStyle({fontFamily:'Arial',fontSize:18,fontWeight:'bold',fill:0xffffff,letterSpacing:2})});
  amountText.anchor.set(.5); amountText.x=app.renderer.width/2; amountText.y=app.renderer.height/2+40;
  app.stage.addChild(overlay,title,amountText);
  let age=0;
  const pulse=()=>{age++;title.scale.set(1+Math.sin(age*.18)*.035);if(age>75){app.ticker.remove(pulse);overlay.destroy();title.destroy();amountText.destroy();}};
  app.ticker.add(pulse);
}

document.getElementById('betDown').addEventListener('click',()=>{ if(!spinning){bet=Math.max(10,bet-10);updateHud();playTone(420,.04);} });
document.getElementById('betUp').addEventListener('click',()=>{ if(!spinning){bet=Math.min(500,bet+10);updateHud();playTone(520,.04);} });
document.getElementById('maxBetBtn').addEventListener('click',()=>{ if(!spinning){bet=500;updateHud();showToast('Maximum demo bet selected.');} });
spinBtn.addEventListener('click',animateSpin);
autoBtn.addEventListener('click',()=>{
  auto=!auto;
  autoBtn.classList.toggle('active',auto);
  autoBtn.innerHTML=`AUTO <span>${auto?'ON':'OFF'}</span>`;
  if(auto&&!spinning) animateSpin();
  if(!auto) showToast('Auto play stopped.');
});
document.getElementById('soundBtn').addEventListener('click',e=>{
  soundOn=!soundOn;e.currentTarget.textContent=soundOn?'♫':'♪';showToast(soundOn?'Sound on':'Sound off');
});
document.getElementById('helpBtn').addEventListener('click',()=>document.getElementById('modal').classList.add('open'));
document.getElementById('closeModal').addEventListener('click',()=>document.getElementById('modal').classList.remove('open'));
document.getElementById('modal').addEventListener('click',e=>{if(e.target.id==='modal')e.currentTarget.classList.remove('open');});

async function boot() {
  await app.init({
    background: 0x160f24,
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2)
  });
  stageEl.appendChild(app.canvas);
  layoutReels();
  window.addEventListener('resize',()=>layoutReels());
  updateHud();
}
boot().catch(err=>{
  console.error(err);
  stageEl.innerHTML='<div style="padding:30px;color:#ffe3a0;text-align:center">Unable to initialize game renderer. Please refresh or use a modern browser.</div>';
});
