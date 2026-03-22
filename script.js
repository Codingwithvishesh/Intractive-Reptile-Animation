// ========== ULTIMATE REPTILE INTERACTIVE CURSOR - PROPER REPTILE SHAPE ==========
// Fixed: Proper reptile body structure, no zigzag, realistic lizard shape

// ---------- GLOBAL ENHANCEMENTS ----------
let canvas, ctx;
let width, height;
let particles = [];
let cloudOffset = 0;
let lastTimestamp = 0;
let critter = null;
let globalFrame = 0;

// ---------- INPUT SYSTEM ----------
const Input = {
  keys: new Array(230).fill(false),
  mouse: { left: false, right: false, middle: false, x: 0, y: 0 }
};

// ---------- INITIALIZATION ----------
function initCanvas() {
  canvas = document.createElement("canvas");
  document.body.appendChild(canvas);
  canvas.style.position = "absolute";
  canvas.style.top = "0px";
  canvas.style.left = "0px";
  canvas.style.zIndex = "1";
  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";

  updateCanvasSize();

  window.addEventListener("resize", () => {
    updateCanvasSize();
    if (critter) {
      critter.x = Math.min(width - 100, Math.max(100, critter.x));
      critter.y = Math.min(height - 100, Math.max(100, critter.y));
    }
  });

  ctx = canvas.getContext("2d");
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

function updateCanvasSize() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
}

// ---------- INPUT EVENT LISTENERS ----------
document.addEventListener("keydown", (e) => { if (e.keyCode < 230) Input.keys[e.keyCode] = true; });
document.addEventListener("keyup", (e) => { if (e.keyCode < 230) Input.keys[e.keyCode] = false; });
document.addEventListener("mousedown", (e) => {
  if (e.button === 0) Input.mouse.left = true;
  if (e.button === 1) Input.mouse.middle = true;
  if (e.button === 2) Input.mouse.right = true;
});
document.addEventListener("mouseup", (e) => {
  if (e.button === 0) Input.mouse.left = false;
  if (e.button === 1) Input.mouse.middle = false;
  if (e.button === 2) Input.mouse.right = false;
});
document.addEventListener("mousemove", (e) => {
  Input.mouse.x = e.clientX;
  Input.mouse.y = e.clientY;

  const glow = document.getElementById("cursorGlow");
  if (glow) {
    glow.style.left = e.clientX + "px";
    glow.style.top = e.clientY + "px";
  }
});

// ---------- PARTICLE SYSTEM ----------
class Particle {
  constructor(x, y, vx, vy, life, color, size) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.color = color;
    this.size = size;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.03;
    this.life -= 1.5;
    return this.life > 0;
  }

  draw(ctx) {
    const alpha = Math.min(1, this.life / this.maxLife) * 0.7;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * (this.life / this.maxLife), 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 5;
    ctx.shadowColor = "#7effb0";
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function addParticles(x, y, count, baseColor, sizeRange = 2.5) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 1.5 + 0.5;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const life = 20 + Math.random() * 25;
    const size = 1.5 + Math.random() * sizeRange;
    particles.push(new Particle(x, y, vx, vy, life, baseColor, size));
  }
}

// ---------- DYNAMIC SKY-BLUE BACKGROUND ----------
function drawSkyBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#a8e6ff");
  grad.addColorStop(0.3, "#6ec8ff");
  grad.addColorStop(0.6, "#3aa8f0");
  grad.addColorStop(1, "#1a6fb0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Clouds
  cloudOffset = (cloudOffset + 0.2) % (width * 2);
  ctx.fillStyle = "rgba(255, 255, 250, 0.85)";
  for (let i = 0; i < 5; i++) {
    let cloudX = (cloudOffset + i * 320) % (width + 400) - 200;
    let cloudY = 50 + i * 80 + Math.sin(globalFrame * 0.002 + i) * 6;

    ctx.beginPath();
    ctx.ellipse(cloudX, cloudY, 70, 45, 0, 0, Math.PI * 2);
    ctx.ellipse(cloudX + 50, cloudY - 15, 60, 42, 0, 0, Math.PI * 2);
    ctx.ellipse(cloudX - 45, cloudY - 10, 55, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun
  const sunX = width * 0.88;
  const sunY = height * 0.18;
  ctx.shadowBlur = 35;
  ctx.shadowColor = "#ffdd88";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 55, 0, Math.PI * 2);
  ctx.fillStyle = "#fff3bf";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 45, 0, Math.PI * 2);
  ctx.fillStyle = "#ffea9e";
  ctx.fill();
}

// ---------- IMPROVED SEGMENT CLASS (No Zigzag) ----------
let segmentCount = 0;

class Segment {
  constructor(parent, size, angle, range, stiffness, isSpine = false) {
    segmentCount++;
    this.isSegment = true;
    this.parent = parent;
    if (parent.children) parent.children.push(this);
    this.children = [];
    this.size = size;
    this.relAngle = angle;
    this.defAngle = angle;
    this.absAngle = parent.absAngle + angle;
    this.range = range;
    this.stiffness = stiffness;
    this.isSpine = isSpine;
    this.updateRelative(false, true);
  }

  updateRelative(iter, flex) {
    // Proper angle wrapping
    this.relAngle = this.relAngle - 2 * Math.PI *
      Math.floor((this.relAngle - this.defAngle) / (2 * Math.PI) + 0.5);

    if (flex && !this.isSpine) {
      // For limbs only - controlled movement
      this.relAngle = Math.min(this.defAngle + this.range / 2,
        Math.max(this.defAngle - this.range / 2,
          (this.relAngle - this.defAngle) / this.stiffness + this.defAngle));
    } else if (this.isSpine) {
      // Spine stays straight with minimal flex
      this.relAngle = this.defAngle + (this.relAngle - this.defAngle) * 0.3;
    }

    this.absAngle = this.parent.absAngle + this.relAngle;
    this.x = this.parent.x + Math.cos(this.absAngle) * this.size;
    this.y = this.parent.y + Math.sin(this.absAngle) * this.size;

    if (iter) {
      for (let child of this.children) {
        child.updateRelative(iter, flex);
      }
    }
  }

  draw(iter, lineWidth = 3) {
    ctx.beginPath();
    ctx.moveTo(this.parent.x, this.parent.y);
    ctx.lineTo(this.x, this.y);

    // Green to yellow gradient for reptile
    const gradient = ctx.createLinearGradient(this.parent.x, this.parent.y, this.x, this.y);
    gradient.addColorStop(0, "#6b8c42");
    gradient.addColorStop(1, "#8bb56a");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = lineWidth;
    ctx.shadowBlur = 3;
    ctx.shadowColor = "#5a8f3a";
    ctx.stroke();

    if (iter) {
      for (let child of this.children) {
        child.draw(true, lineWidth * 0.98);
      }
    }
  }

  follow(iter) {
    let x = this.parent.x, y = this.parent.y;
    let dist = Math.hypot(this.x - x, this.y - y);

    if (dist > 0.01 && this.size > 0) {
      this.x = x + this.size * (this.x - x) / dist;
      this.y = y + this.size * (this.y - y) / dist;
    }

    this.absAngle = Math.atan2(this.y - y, this.x - x);
    this.relAngle = this.absAngle - this.parent.absAngle;
    this.updateRelative(false, this.isSpine ? false : true);

    if (iter) {
      for (let child of this.children) {
        child.follow(true);
      }
    }
  }
}

class LimbSystem {
  constructor(end, length, speed, creature) {
    this.end = end;
    this.length = Math.max(1, length);
    this.creature = creature;
    this.speed = speed;
    creature.systems.push(this);
    this.nodes = [];

    let node = end;
    for (let i = 0; i < length; i++) {
      this.nodes.unshift(node);
      node = node.parent;
      if (!node.isSegment) {
        this.length = i + 1;
        break;
      }
    }
    this.hip = this.nodes[0].parent;
  }

  moveTo(x, y) {
    this.nodes[0].updateRelative(true, true);
    let dist = Math.hypot(x - this.end.x, y - this.end.y);
    let len = Math.max(0, dist - this.speed);
    let cx = x, cy = y;

    for (let i = this.nodes.length - 1; i >= 0; i--) {
      let node = this.nodes[i];
      let ang = Math.atan2(node.y - cy, node.x - cx);
      node.x = cx + len * Math.cos(ang);
      node.y = cy + len * Math.sin(ang);
      cx = node.x;
      cy = node.y;
      len = node.size;
    }

    for (let node of this.nodes) {
      node.absAngle = Math.atan2(node.y - node.parent.y, node.x - node.parent.x);
      node.relAngle = node.absAngle - node.parent.absAngle;
      for (let child of node.children) {
        if (!this.nodes.includes(child)) {
          child.updateRelative(true, false);
        }
      }
    }
  }

  update() {
    this.moveTo(Input.mouse.x, Input.mouse.y);
  }
}

class LegSystem extends LimbSystem {
  constructor(end, length, speed, creature) {
    super(end, length, speed, creature);
    this.goalX = end.x;
    this.goalY = end.y;
    this.step = 0;
    this.forwardness = 0;
    this.reach = 0.85 * Math.hypot(this.end.x - this.hip.x, this.end.y - this.hip.y);

    let relAngle = this.creature.absAngle - Math.atan2(this.end.y - this.hip.y, this.end.x - this.hip.x);
    relAngle -= 2 * Math.PI * Math.floor(relAngle / (2 * Math.PI) + 0.5);
    this.swing = -relAngle + (2 * (relAngle < 0) - 1) * Math.PI / 2.5;
    this.swingOffset = this.creature.absAngle - this.hip.absAngle;
  }

  update(x, y) {
    this.moveTo(this.goalX, this.goalY);

    if (this.step === 0) {
      let dist = Math.hypot(this.end.x - this.goalX, this.end.y - this.goalY);
      if (dist > 3) {
        this.step = 1;
        this.goalX = this.hip.x + this.reach * Math.cos(this.swing + this.hip.absAngle + this.swingOffset);
        this.goalY = this.hip.y + this.reach * Math.sin(this.swing + this.hip.absAngle + this.swingOffset);
      }
    } else if (this.step === 1) {
      let theta = Math.atan2(this.end.y - this.hip.y, this.end.x - this.hip.x) - this.hip.absAngle;
      let distLeg = Math.hypot(this.end.x - this.hip.x, this.end.y - this.hip.y);
      let forwardness2 = distLeg * Math.cos(theta);
      let dF = this.forwardness - forwardness2;
      this.forwardness = forwardness2;

      if (dF * dF < 0.5) {
        this.step = 0;
        this.goalX = this.hip.x + (this.end.x - this.hip.x);
        this.goalY = this.hip.y + (this.end.y - this.hip.y);
      }
    }
  }
}

// ---------- IMPROVED CREATURE CLASS WITH PROPER REPTILE SHAPE ----------
class Creature {
  constructor(x, y, angle, fAccel, fFric, fRes, fThresh, rAccel, rFric, rRes, rThresh) {
    this.x = x;
    this.y = y;
    this.absAngle = angle;
    this.fSpeed = 0;
    this.fAccel = fAccel;
    this.fFric = fFric;
    this.fRes = fRes;
    this.fThresh = fThresh;
    this.rSpeed = 0;
    this.rAccel = rAccel;
    this.rFric = rFric;
    this.rRes = rRes;
    this.rThresh = rThresh;
    this.children = [];
    this.systems = [];
    this.bodySegments = [];
  }

  follow(tx, ty) {
    let dist = Math.hypot(this.x - tx, this.y - ty);
    let angleTo = Math.atan2(ty - this.y, tx - this.x);

    // Movement with leg coordination
    let activeLimbs = this.systems.filter(s => s.step === 0).length;
    let accelFactor = this.fAccel * (activeLimbs / Math.max(1, this.systems.length));
    this.fSpeed += accelFactor * (dist > this.fThresh ? 1 : 0);
    this.fSpeed *= (1 - this.fRes);
    this.fSpeed = Math.max(0, this.fSpeed - this.fFric);

    // Rotation with smoothness
    let dif = this.absAngle - angleTo;
    dif -= 2 * Math.PI * Math.floor(dif / (2 * Math.PI) + 0.5);
    if (Math.abs(dif) > this.rThresh && dist > this.fThresh) {
      this.rSpeed -= this.rAccel * (2 * (dif > 0) - 1);
    }
    this.rSpeed *= (1 - this.rRes);
    if (Math.abs(this.rSpeed) > this.rFric) {
      this.rSpeed -= this.rFric * (2 * (this.rSpeed > 0) - 1);
    } else {
      this.rSpeed = 0;
    }

    // Update position
    this.absAngle += this.rSpeed;
    this.absAngle -= 2 * Math.PI * Math.floor(this.absAngle / (2 * Math.PI) + 0.5);
    this.x += this.fSpeed * Math.cos(this.absAngle);
    this.y += this.fSpeed * Math.sin(this.absAngle);

    // Boundaries
    this.x = Math.min(width - 80, Math.max(80, this.x));
    this.y = Math.min(height - 80, Math.max(80, this.y));

    // Update all segments
    this.absAngle += Math.PI;
    for (let child of this.children) {
      child.follow(true);
    }
    for (let sys of this.systems) {
      sys.update(tx, ty);
    }
    this.absAngle -= Math.PI;

    // Movement particles
    if (this.fSpeed > 1 && Math.random() < 0.3) {
      addParticles(this.x, this.y, 1, "#8bc34a", 2);
    }

    // Update UI
    const legCountElem = document.getElementById("legCount");
    const limbActiveElem = document.getElementById("limbActive");
    const speedStatElem = document.getElementById("speedStat");

    if (legCountElem) legCountElem.innerText = this.systems.length;
    if (limbActiveElem) limbActiveElem.innerText = activeLimbs;
    if (speedStatElem) speedStatElem.innerText = Math.floor(this.fSpeed * 10) / 10;

    this.draw(true);
  }

  draw(iter) {
    ctx.save();
    ctx.shadowBlur = 4;
    ctx.shadowColor = "#6a9e3a";

    // Draw reptile body (elongated oval)
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, 12, 8, this.absAngle, 0, Math.PI * 2);
    ctx.fillStyle = "#5d8233";
    ctx.fill();
    ctx.strokeStyle = "#4a6828";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw head (triangular shape for lizard)
    const headX = this.x + Math.cos(this.absAngle) * 14;
    const headY = this.y + Math.sin(this.absAngle) * 14;
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    ctx.lineTo(headX + Math.cos(this.absAngle - 0.8) * 10, headY + Math.sin(this.absAngle - 0.8) * 6);
    ctx.lineTo(headX + Math.cos(this.absAngle + 0.8) * 10, headY + Math.sin(this.absAngle + 0.8) * 6);
    ctx.fillStyle = "#6e9440";
    ctx.fill();

    // Eyes
    const eyeX = headX + Math.cos(this.absAngle) * 5;
    const eyeY = headY + Math.sin(this.absAngle) * 3;
    ctx.beginPath();
    ctx.arc(eyeX - 3, eyeY - 2, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX + 3, eyeY - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX - 3.5, eyeY - 2.5, 0.8, 0, Math.PI * 2);
    ctx.fillStyle = "#000000";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX + 2.5, eyeY - 2.5, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Draw spine pattern (scales)
    for (let i = -2; i <= 2; i++) {
      const spineX = this.x + Math.cos(this.absAngle) * (i * 4);
      const spineY = this.y + Math.sin(this.absAngle) * (i * 4) - 3;
      ctx.beginPath();
      ctx.arc(spineX, spineY, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = "#4a6a2a";
      ctx.fill();
    }

    if (iter) {
      for (let child of this.children) {
        child.draw(true);
      }
    }
    ctx.restore();
  }
}

// ---------- BUILD PROPER REPTILE (STRAIGHT BODY, NO ZIGZAG) ----------
function buildProperReptile() {
  const scale = 7;
  const legPairs = 4; // 4 pairs of legs = 8 legs total

  critter = new Creature(
    width / 2, height / 2, 0,
    13, 1.2, 0.45, 20,
    0.65, 0.09, 0.45, 0.35
  );

  let spinal = critter;
  const bodySegments = [];

  // Build STRAIGHT spine - no zigzag, just a clean line
  for (let i = 0; i < 12; i++) {
    // All spine segments have angle 0 (straight)
    spinal = new Segment(spinal, scale * 3.2, 0, 0.3, 1.8, true);
    bodySegments.push(spinal);
  }

  // Add legs at specific positions along the body
  const legPositions = [1, 3, 5, 7]; // Positions for leg pairs

  for (let posIndex = 0; posIndex < legPositions.length; posIndex++) {
    const bodyPart = bodySegments[legPositions[posIndex]];
    if (bodyPart) {
      // Left leg
      let leftHip = new Segment(bodyPart, scale * 6, -0.9, 1.8, 1.5);
      let leftUpper = new Segment(leftHip, scale * 7, -0.5, 2.2, 1.3);
      let leftLower = new Segment(leftUpper, scale * 6.5, 0.8, 2.5, 1.2);
      for (let toe = 0; toe < 3; toe++) {
        new Segment(leftLower, scale * 2.5, (toe / 2 - 0.5) * 0.8, 0.3, 2);
      }
      new LegSystem(leftLower, 3, scale * 12, critter);

      // Right leg
      let rightHip = new Segment(bodyPart, scale * 6, 0.9, 1.8, 1.5);
      let rightUpper = new Segment(rightHip, scale * 7, 0.5, 2.2, 1.3);
      let rightLower = new Segment(rightUpper, scale * 6.5, -0.8, 2.5, 1.2);
      for (let toe = 0; toe < 3; toe++) {
        new Segment(rightLower, scale * 2.5, (toe / 2 - 0.5) * 0.8, 0.3, 2);
      }
      new LegSystem(rightLower, 3, scale * 12, critter);
    }
  }

  // Add tail - straight and tapering
  let tailNode = bodySegments[bodySegments.length - 1];
  for (let t = 0; t < 8; t++) {
    const tailSize = scale * 2.8 * (1 - t / 12);
    tailNode = new Segment(tailNode, tailSize, 0, 0.4, 1.5, true);
  }

  // Add small front legs near head
  const neckSegment = bodySegments[0];
  if (neckSegment) {
    let frontLeft = new Segment(neckSegment, scale * 5.5, -0.85, 1.5, 1.4);
    let frontLeftLower = new Segment(frontLeft, scale * 6, -0.4, 2, 1.3);
    new LegSystem(frontLeftLower, 2, scale * 11, critter);

    let frontRight = new Segment(neckSegment, scale * 5.5, 0.85, 1.5, 1.4);
    let frontRightLower = new Segment(frontRight, scale * 6, 0.4, 2, 1.3);
    new LegSystem(frontRightLower, 2, scale * 11, critter);
  }
}

// ---------- ANIMATION LOOP ----------
function animate() {
  globalFrame++;

  drawSkyBackground();

  if (critter) {
    critter.follow(Input.mouse.x, Input.mouse.y);
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    if (!particles[i].update()) {
      particles.splice(i, 1);
    } else {
      particles[i].draw(ctx);
    }
  }

  // Cursor effects
  if (Math.random() < 0.2) {
    addParticles(Input.mouse.x, Input.mouse.y, 1, "#aaffaa", 1.8);
  }

  ctx.beginPath();
  ctx.arc(Input.mouse.x, Input.mouse.y, 12, 0, Math.PI * 2);
  ctx.strokeStyle = "#88dd66";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  requestAnimationFrame(animate);
}

// ---------- START APPLICATION ----------
function start() {
  initCanvas();
  buildProperReptile();
  animate();

  const glowDiv = document.createElement("div");
  glowDiv.id = "cursorGlow";
  glowDiv.style.position = "fixed";
  glowDiv.style.width = "32px";
  glowDiv.style.height = "32px";
  glowDiv.style.borderRadius = "50%";
  glowDiv.style.background = "radial-gradient(circle, rgba(100,200,80,0.5) 0%, rgba(0,150,80,0) 80%)";
  glowDiv.style.pointerEvents = "none";
  glowDiv.style.zIndex = "100";
  glowDiv.style.transform = "translate(-50%, -50%)";
  glowDiv.style.filter = "blur(2px)";
  document.body.appendChild(glowDiv);
}

window.addEventListener("load", start);