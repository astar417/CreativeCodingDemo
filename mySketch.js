// p5.js 文字藝術海報產生器（花圈預設版）
// 主題只保留：水墨 / 花園；滑桿：字體大小、字距；UI 在下方；無提示字
// 預設排版：花圈（放射環形）

let ui, txtInput, btnReflow;
let btnInk, btnGarden;
let sFont, sGap;

let glyphs = [];
let theme = '花園'; // 預設主題
let margin = 60;

const themes = {
  '水墨': {
    palette: ['#0b0b0b','#2b2b2b','#6f6f6f','#a8a8a8','#f7f7f7'],
    bg: '#f2f2f2',
    ornaments: ['ink']
  },
  '花園': {
    palette: ['#124f2e','#1f8a70','#a3d977','#f2e8cf','#f25f5c'],
    bg: '#f7fff2',
    ornaments: ['leaf','circle']
  }
};

// 預設文字（單行也可多行）
const defaultText = '陽光下慎重地開滿了花 朵朵都是我前世的盼望';

function setup(){
  createCanvas(windowWidth, windowHeight);
  textFont('Noto Sans TC, Microsoft JhengHei, sans-serif');
  colorMode(HSB,360,100,100,100);
  noStroke();

  buildUI();
  reflow();
}

function buildUI(){
  ui = createDiv()
    .style('position','fixed')
    .style('left','50%')
    .style('bottom','12px')
    .style('transform','translateX(-50%)')
    .style('padding','10px 12px')
    .style('background','rgba(0,0,0,0.45)')
    .style('backdrop-filter','blur(6px)')
    .style('border','1px solid rgba(255,255,255,0.15)')
    .style('border-radius','12px')
    .style('color','#fff')
    .style('font','12px/1.2 system-ui')
    .style('display','flex')
    .style('gap','10px')
    .style('align-items','center')
    .style('z-index','10');

  // 主題按鈕（只保留 水墨 / 花園）
  const themeRow = createDiv().parent(ui).style('display','flex').style('gap','6px');
  btnInk = createButton('水墨').parent(themeRow).mousePressed(()=>{ theme='水墨'; reflow(); });
  btnGarden = createButton('花園').parent(themeRow).mousePressed(()=>{ theme='花園'; reflow(); });

  // 文本輸入
  txtInput = createElement('textarea', defaultText).parent(ui)
    .style('width','420px')
    .style('height','50px')
    .style('resize','vertical')
    .style('border-radius','8px');

  // 滑桿區（字體大小、字距）
  const sliders = createDiv().parent(ui)
    .style('display','flex').style('gap','10px').style('align-items','center');

  sFont = labeledSlider(sliders, '字體', 28, 200, 84, ()=>reflow());
  sGap  = labeledSlider(sliders, '字距', -10, 30, 6,  ()=>reflow());

  // 重排按鈕
  btnReflow = createButton('重排').parent(ui).mousePressed(()=>reflow());
}

function labeledSlider(parent, label, min, max, val, onInput){
  const wrap = createDiv().parent(parent).style('display','flex').style('gap','6px').style('align-items','center');
  createSpan(label).parent(wrap);
  const slider = createSlider(min,max,val,(max-min)/200).parent(wrap).style('width','160px');
  const valueSpan = createSpan(' '+val).parent(wrap);
  slider.input(()=>{ valueSpan.elt.textContent = ' ' + nf(slider.value(),1,2); if(onInput) onInput(); });
  return slider;
}

function reflow(){
  glyphs = [];
  textSize(sFont.value());

  // 以「花圈（環形）」排字，必要時自動分多圈
  const lines = txtInput.value().replace(/\r/g,'').split('\n').filter(l=>l.length>0);
  const allChars = lines.join(''); // 連成一串繞圈
  const gap = sGap.value();

  const center = createVector(width/2, height/2);
  const baseR = min(width, height) * 0.22;   // 內圈半徑
  const ringGap = sFont.value()*1.05;        // 圈距
  let radius = baseR;
  let idx = 0;

  // 計算單字平均寬度，用來估算每圈可放字數
  const avgW = max(8, textWidth('字') + max(0,gap));

  while(idx < allChars.length && radius < min(width, height)*0.5 - margin){
    const circumference = TWO_PI * radius;
    const count = max(8, floor(circumference / avgW)); // 每圈字數
    for(let i=0;i<count && idx<allChars.length;i++){
      const ch = allChars[idx++];
      const a = map(i,0,count, 0,TWO_PI);
      const x = center.x + cos(a)*radius;
      const y = center.y + sin(a)*radius;
      const g = new Glyph(ch, x, y);
      g.angleHome = a + HALF_PI; // 使文字沿切線直立向外
      glyphs.push(g);
    }
    radius += ringGap;
  }
}

class Glyph{
  constructor(ch, x, y){
    this.ch = ch;
    this.home = createVector(x, y);
    this.pos = createVector(x + random(-1.5,1.5), y + random(-1.5,1.5));
    this.vel = p5.Vector.random2D().mult(0.35);
    this.hueJit = random(-12,12);
    this.angleHome = 0; // 供環形旋轉用
  }
  update(){
    // 輕微流動與回彈，帶滑鼠擾動
    const n = noise(this.pos.x*0.005, this.pos.y*0.005, frameCount*0.01);
    const ang = n*TWO_PI*2.0;
    const flow = createVector(cos(ang), sin(ang)).mult(0.9);
    const spring = p5.Vector.sub(this.home, this.pos).mult(0.07);

    const d = dist(mouseX, mouseY, this.pos.x, this.pos.y);
    const bump = d<120 ? p5.Vector.sub(this.pos, createVector(mouseX,mouseY)).setMag(map(d,0,120,2.0,0)) : createVector(0,0);

    this.vel.add(flow).add(spring).add(bump);
    this.vel.mult(0.90);
    this.pos.add(this.vel);
  }
  draw(){
    push();
    fill(pickColor(this.pos.x, this.pos.y, this.hueJit));
    textSize(sFont.value());
    translate(this.pos.x, this.pos.y);
    rotate(this.angleHome);
    // 置中：讓文字沿圓周更自然
    text(this.ch, -textWidth(this.ch)/2, 0);
    pop();
  }
}

function draw(){
  drawBackground();
  drawOrnaments();
  for (let g of glyphs){ g.update(); g.draw(); }
}

function drawBackground(){
  const bg = themes[theme].bg;
  push();
  noStroke();
  for(let y=0;y<height;y++){
    const t = y/(height-1);
    const c = lerpColor(color(bg), color(0,0,100,2), 0.02+0.02*sin((t+frameCount*0.002)*PI));
    fill(c);
    rect(0,y,width,1);
  }
  pop();
}

function drawOrnaments(){
  const kinds = themes[theme].ornaments;
  randomSeed(42);
  const count = (theme==='水墨') ? 60 : 120;
  for(let i=0;i<count;i++){
    const k = random(kinds);
    if (k==='leaf') ornamentLeaf();
    else if (k==='circle') ornamentCircle();
    else ornamentInk();
  }
}

function ornamentCircle(){
  push();
  const r = random(8, 140);
  const x = random(margin, width-margin);
  const y = random(margin, height-margin);
  noFill();
  stroke(pickColor(x,y), random(30,55));
  strokeWeight(random(1,4));
  circle(x,y,r);
  pop();
}

function ornamentLeaf(){
  push();
  const x = random(margin, width-margin);
  const y = random(margin, height-margin);
  const a = random(TWO_PI);
  const len = random(20,100);
  translate(x,y); rotate(a);
  fill(pickColor(x,y), 55);
  noStroke();
  ellipse(0,0,len, len*0.42);
  pop();
}

function ornamentInk(){
  push();
  const x = random(margin, width-margin);
  const y = random(margin, height-margin);
  noStroke();
  const layers = floor(random(2,4));
  for(let i=0;i<layers;i++){
    fill(0,0,0, random(8,14));
    const r = random(30,160);
    circle(x+random(-6,6), y+random(-6,6), r);
  }
  pop();
}

function pickColor(x,y, hueJit=0){
  const palette = themes[theme].palette;
  const idx = floor(abs(sin((x+y)*0.001 + frameCount*0.001))*palette.length) % palette.length;
  let c = color(palette[idx]);
  colorMode(RGB,255);
  colorMode(HSB,360,100,100,100);
  const hc = hue(c), sc = saturation(c), bc = brightness(c);
  return color((hc + (hueJit||0) + 360)%360, sc, bc, 95);
}

function windowResized(){
  resizeCanvas(windowWidth, windowHeight);
  reflow();
}
