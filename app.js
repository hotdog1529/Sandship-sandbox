/* app.js
   Simple sandbox interaction: place/remove simple blocks, spawn "people", and basic tool actions.
   No external libraries. Works on modern desktop & mobile browsers.
*/

const canvas = document.getElementById('pitCanvas');
const ctx = canvas.getContext('2d');
const toolbar = document.getElementById('toolbar');
const hud = document.getElementById('activeTool');
const yearSpan = document.getElementById('year');

yearSpan.textContent = new Date().getFullYear();

// layout
function fitCanvas() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  draw();
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// world state
const world = {
  blocks: [],   // placed rectangular blocks {x,y,w,h,color}
  entities: [], // people {x,y,vx,vy,color}
  gravity: 0.5
};

let activeTool = 'select';
document.getElementById('activeTool').textContent = 'Select';

// toolbar clicks
toolbar.addEventListener('click', (e) => {
  const t = e.target.closest('.tool');
  if (!t) return;
  const tool = t.dataset.tool;
  if (tool) {
    activeTool = tool;
    setActive(t);
    hud.textContent = capitalize(tool === undefined ? 'Select' : tool.charAt(0).toUpperCase()+tool.slice(1));
  } else if (t.id === 'clear') {
    world.blocks = [];
    world.entities = [];
    draw();
  }
});

function setActive(element) {
  Array.from(toolbar.querySelectorAll('.tool')).forEach(n => n.classList.remove('active'));
  element.classList.add('active');
}

// small helpers
function rand(min,max){ return Math.random()*(max-min)+min }
function capitalize(s){ return s.charAt(0).toUpperCase()+s.slice(1) }

// input handling: click to place/use
let pointer = {down:false,x:0,y:0,dragging:false,grab:null};
canvas.addEventListener('pointerdown', (ev) => {
  pointer.down = true;
  pointer.x = ev.offsetX; pointer.y = ev.offsetY;
  if (activeTool === 'builder') {
    // place a block where clicked
    const w = 60, h = 36;
    world.blocks.push({x: pointer.x - w/2, y: pointer.y - h/2, w, h, color:'#6fbdd6'});
    draw();
  } else if (activeTool === 'spawn') {
    // spawn a "person" entity
    world.entities.push({x: pointer.x, y: pointer.y, vx: rand(-1,1), vy: -2, color:'#f5c06b', size:12});
  } else if (activeTool === 'select') {
    // check for clicking blocks to drag
    const b = findBlockAt(pointer.x, pointer.y);
    if (b) { pointer.dragging = true; pointer.grab = {type:'block', ref:b, ox: pointer.x - b.x, oy: pointer.y - b.y}; }
    const e = findEntityAt(pointer.x,pointer.y);
    if (e) { pointer.dragging = true; pointer.grab = {type:'entity', ref:e, ox: pointer.x - e.x, oy: pointer.y - e.y}; }
  } else if (activeTool === 'drill') {
    drillAt(pointer.x, pointer.y);
  } else if (activeTool === 'cutter') {
    cutAt(pointer.x, pointer.y);
  } else if (activeTool === 'welder') {
    weldAt(pointer.x, pointer.y);
  }
});

canvas.addEventListener('pointermove', (ev) => {
  pointer.x = ev.offsetX; pointer.y = ev.offsetY;
  if (pointer.dragging && pointer.grab) {
    if (pointer.grab.type === 'block') {
      pointer.grab.ref.x = pointer.x - pointer.grab.ox;
      pointer.grab.ref.y = pointer.y - pointer.grab.oy;
      draw();
    } else if (pointer.grab.type === 'entity') {
      pointer.grab.ref.x = pointer.x - pointer.grab.ox;
      pointer.grab.ref.y = pointer.y - pointer.grab.oy;
      pointer.grab.ref.vx = 0; pointer.grab.ref.vy = 0;
      draw();
    }
  }
});

window.addEventListener('pointerup', () => {
  pointer.down = false;
  pointer.dragging = false;
  pointer.grab = null;
});

// simple tools
function findBlockAt(x,y){
  for (let i = world.blocks.length - 1; i >= 0; i--) {
    const b = world.blocks[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}
function findEntityAt(x,y){
  for (let i = world.entities.length - 1; i >= 0; i--) {
    const e = world.entities[i];
    const s = e.size || 10;
    if (Math.hypot(e.x-x, e.y-y) <= s+4) return e;
  }
  return null;
}

function drillAt(x,y){
  // remove small pieces of blocks overlapping click
  world.blocks = world.blocks.flatMap(b => {
    if (!(x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)) return [b];
    // split block into up to 4 pieces around the hole
    const hole = {x:x-8, y:y-8, w:16, h:16};
    const parts = [];
    // left
    if (hole.x > b.x) parts.push({x:b.x, y:b.y, w: Math.max(0, hole.x - b.x), h: b.h, color:b.color});
    // right
    if (hole.x + hole.w < b.x + b.w) parts.push({x: hole.x + hole.w, y: b.y, w: (b.x + b.w) - (hole.x + hole.w), h: b.h, color:b.color});
    // top
    if (hole.y > b.y) parts.push({x: Math.max(b.x, hole.x), y: b.y, w: Math.min(b.w, hole.w), h: hole.y - b.y, color:b.color});
    // bottom
    if (hole.y + hole.h < b.y + b.h) parts.push({x: Math.max(b.x, hole.x), y: hole.y + hole.h, w: Math.min(b.w, hole.w), h: (b.y+b.h) - (hole.y + hole.h), color:b.color});
    return parts;
  });
  draw();
}

function cutAt(x,y){
  // simple: any block intersecting vertical line at x is cut into left and right
  world.blocks = world.blocks.flatMap(b => {
    if (x <= b.x || x >= b.x + b.w) return [b];
    const left = {x:b.x, y:b.y, w: x - b.x, h:b.h, color:b.color};
    const right = {x:x, y:b.y, w: (b.x + b.w) - x, h:b.h, color:b.color};
    return [left, right].filter(p => p.w > 6 && p.h > 6);
  });
  draw();
}

function weldAt(x,y){
  // join blocks that are close together (simple merge of overlapping boxes)
  for (let i = 0; i < world.blocks.length; i++) {
    for (let j = i+1; j < world.blocks.length; j++) {
      const a = world.blocks[i], b = world.blocks[j];
      if (Math.abs((a.x+a.w/2) - (b.x+b.w/2)) < (a.w/2 + b.w/2 + 12) && Math.abs((a.y+a.h/2)-(b.y+b.h/2)) < (a.h/2 + b.h/2 + 12)) {
        // merge into new rect
        const nx = Math.min(a.x,b.x), ny = Math.min(a.y,b.y);
        const nw = Math.max(a.x+a.w, b.x+b.w) - nx;
        const nh = Math.max(a.y+a.h, b.y+b.h) - ny;
        world.blocks.splice(j,1); world.blocks.splice(i,1);
        world.blocks.push({x:nx,y:ny,w:nw,h:nh,color:'#6fbdd6'});
        draw();
        return;
      }
    }
  }
}

function simplePhysicsStep(){
  // entities fall and collide with blocks
  for (const e of world.entities) {
    e.vy += world.gravity;
    e.x += e.vx; e.y += e.vy;

    // ground collision (canvas bottom)
    if (e.y > canvas.height - (e.size||10)) {
      e.y = canvas.height - (e.size||10);
      e.vy *= -0.2; // small bounce
      e.vx *= 0.9;
      if (Math.abs(e.vy) < 0.5) e.vy = 0;
    }

    // collide with blocks (very simple AABB)
    for (const b of world.blocks) {
      if (e.x > b.x && e.x < b.x + b.w && e.y + (e.size||10) > b.y && e.y < b.y + b.h) {
        e.y = b.y - (e.size||10);
        e.vy = 0;
        e.vx *= 0.8;
      }
    }
  }
}

// render
function draw() {
  ctx.clearRect(0,0,canvas.width,canvas.height);

  // background grid / sand textures
  const gSize = 32;
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#ffffff';
  for (let x=0;x<canvas.width;x+=gSize) {
    ctx.fillRect(x, canvas.height-80, 1, 80);
  }
  ctx.restore();

  // blocks
  for (const b of world.blocks) {
    ctx.fillStyle = b.color;
    roundRect(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    // subtle top highlight
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(b.x, b.y, b.w, Math.max(3, b.h*0.12));
  }

  // entities
  for (const e of world.entities) {
    ctx.beginPath();
    ctx.fillStyle = e.color;
    ctx.arc(e.x, e.y, e.size||10, 0, Math.PI*2);
    ctx.fill();
    // eye
    ctx.fillStyle = '#111';
    ctx.fillRect(e.x-2, e.y-2, 4, 2);
  }

  // tool cursor
  ctx.fillStyle = 'rgba(245,192,107,0.14)';
  if (activeTool === 'drill') {
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 14, 0, Math.PI*2); ctx.fill();
  } else if (activeTool === 'cutter') {
    ctx.fillRect(pointer.x-1, 0, 2, canvas.height);
  } else if (activeTool === 'welder') {
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 8, 0, Math.PI*2); ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
}

// animation loop
function loop(){
  simplePhysicsStep();
  draw();
  requestAnimationFrame(loop);
}
loop();
