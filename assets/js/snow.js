/* Hiệu ứng tuyết rơi mùa đông lạnh giá */
(function () {
  // ===== CẤU HÌNH =====
  const START = new Date(2027, 0, 4);   // bắt đầu 0h ngày 04/01/2027 (tháng tính từ 0)
  const END = new Date(2027, 0, 10);     // tắt từ 0h ngày 10/01/2027 (chạy hết ngày 31/01)
  const DURATION = 10;      // số giây tuyết rơi mỗi lần tải trang
  const DENSITY = 1;        // lượng tuyết: 0.5 = thưa, 2 = bão tuyết
  const WIND = 1;           // sức gió: 0 = lặng gió, 2 = gió mạnh
  const COLD = 0.65;        // độ âm u của trời đông: 0 đến 0.8
  const PINE = true;        // cành thông Noel ở 2 góc dưới
  const PINE_STAY = false;  // true = giữ băng và cành thông lại sau khi tuyết ngừng
  const FROST = true;       // đóng băng lan từ 2 góc dưới
  const FROST_TIME = 7;     // số giây để băng lan hết
  const FROST_SIZE = 260;   // phạm vi băng ở mỗi góc (px): nhỏ hơn = gọn hơn
  const TOUCH = true;       // chuột / ngón tay gạt được bông tuyết
  const TOP_OFFSET = 0;     // 0 = trời tối phủ toàn màn hình; đặt bằng chiều cao header nếu muốn chừa header
  const CHAT_BUTTON = true; // khoét chỗ ở góc phải dưới cho nút chat
  const PILE_HEIGHT = 38;   // độ dày tuyết đọng ở đáy (px), 0 = tắt

  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Bông tuyết tròn mềm; soft càng lớn thì càng nhòe (gần ống kính)
  function softFlake(soft) {
    const c = makeCanvas(64, 64), g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1 - soft, 'rgba(232,244,255,0.85)');
    grad.addColorStop(1, 'rgba(210,232,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  // Bông tuyết thật là cụm tinh thể dính nhau, không tròn đều
  function clump() {
    const c = makeCanvas(64, 64), g = c.getContext('2d');
    for (let i = 0; i < 9; i++) {
      const x = 32 + rand(-12, 12), y = 32 + rand(-12, 12), r = rand(7, 17);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.5, 'rgba(235,245,255,0.6)');
      grad.addColorStop(1, 'rgba(215,235,255,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return c;
  }

  // Tinh thể tuyết 6 cánh
  function crystal(type) {
    const c = makeCanvas(64, 64), g = c.getContext('2d');
    g.translate(32, 32);
    g.strokeStyle = 'rgba(240,249,255,0.95)';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.rotate(TAU / 6);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -29);
      for (const [y, len] of [[-11, 8], [-20, 6]]) {
        g.moveTo(-len, y - len * 0.6);
        g.lineTo(0, y);
        g.lineTo(len, y - len * 0.6);
      }
      g.stroke();
      if (type === 0) { // đầu cánh có đĩa băng
        g.beginPath();
        g.arc(0, -27, 3.5, 0, TAU);
        g.stroke();
      } else if (type === 1) { // lõi lục giác
        g.beginPath();
        g.moveTo(0, -12);
        g.lineTo(Math.sin(TAU / 6) * 12, -6);
        g.stroke();
      }
    }
    return c;
  }

  // Băng kết trên kính: gân chính mọc từ góc, nhánh phụ tỏa 60° như tinh thể thật.
  // Mỗi đoạn lưu quãng đường d tính từ gốc để vẽ dần thành hiệu ứng lan băng.
  function frostSegments(F) {
    const segs = [];
    function grow(x, y, angle, length, width, d, depth) {
      const step = Math.max(4, F / 70), bend = rand(-0.022, 0.022);
      for (let run = 0, i = 1; run < length; run += step, i++) {
        angle += bend + rand(-0.06, 0.06);
        const nx = x + Math.cos(angle) * step, ny = y + Math.sin(angle) * step;
        const left = 1 - run / length;
        segs.push({ x, y, nx, ny, d: d + run, width: Math.max(0.35, width * left), depth });
        x = nx;
        y = ny;
        if (depth < 2 && (depth === 0 || i % 2 === 0)) {
          for (const side of [-1, 1]) {
            if (Math.random() < 0.85) grow(x, y, angle + side * TAU / 7,
              length * (0.25 + 0.75 * left) * rand(0.14, 0.34), width * left * 0.55, d + run, depth + 1);
          }
        }
      }
    }
    // Gốc băng nằm ở góc và dọc 2 mép màn hình (tọa độ: góc dưới trái = 0, F)
    for (let i = 0; i < 9; i++) grow(0, F, -(i + rand(0.2, 0.8)) / 9 * TAU / 4, F * rand(0.28, 0.66), 2.2, 0, 0);
    for (let i = 1; i <= 4; i++) {
      const off = i * F * 0.17, len = F * (0.36 - i * 0.055);
      grow(0, F - off, rand(-0.7, -0.15), len, 1.8, off, 0);
      grow(off, F, rand(-1.4, -0.85), len, 1.8, off, 0);
    }
    return segs.sort((a, b) => a.d - b.d);
  }

  function start() {
    const now = new Date();
    if (now < START || now >= END) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const layer = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;';
    const sky = document.createElement('div');
    sky.style.cssText = layer + `top:${TOP_OFFSET}px;height:calc(100% - ${TOP_OFFSET}px);` +
      'z-index:99990;opacity:0;transition:opacity 4s;' +
      'background:linear-gradient(#07111f,#152c47 60%,#3f5a78)';
    const canvas = document.createElement('canvas');
    canvas.style.cssText = layer + 'z-index:99991';
    sky.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(sky, canvas);
    const ctx = canvas.getContext('2d');

    const sprites = {
      far: softFlake(0.55), blur: softFlake(0.9), crystal: crystal(),
      crystals: [crystal(), crystal(0), crystal(1)],
      clumps: [clump(), clump(), clump(), clump(), clump()]
    };
    let w, h, flakes, pile, pines, glints, frost = [];

    // z là độ sâu: 0 = rất xa, 1 = sát ống kính
    function makeFlake(anywhere, z = Math.pow(Math.random(), 2)) {
      const near = z > 0.9, far = z < 0.3;
      const isCrystal = !near && z > 0.55 && Math.random() < 0.14;
      const img = near ? sprites.blur : far ? sprites.far : isCrystal ? sprites.crystals[Math.floor(rand(0, 3))]
        : sprites.clumps[Math.floor(rand(0, 5))];
      const fall = (0.5 + z * 2.4) * rand(0.8, 1.2);
      return {
        z, img, isCrystal, fall,
        x: rand(-200, w + 50),
        y: anywhere ? rand(0, h) : rand(-60, -15),
        vx: 0, vy: fall,
        size: near ? rand(15, 36) : isCrystal ? rand(9, 18) : 1.8 + z * 9,
        alpha: near ? rand(0.2, 0.42) : Math.min(0.35 + z * 0.85, 0.96),
        response: rand(0.025, 0.065), // độ ì trước sức gió
        sway: rand(0.1, 0.9), freq: rand(0.015, 0.045),
        phase: rand(0, TAU), angle: rand(0, TAU), spin: rand(-0.025, 0.025)
      };
    }

    // Hai góc dưới dùng ảnh thật; LIGHTS_AT là vị trí các bóng đèn trong ảnh
    const LIGHTS_AT = [[[0.297, 0.709], [0.332, 0.74], [0.068, 0.613], [0.031, 0.847], [0.189, 0.506], [0.059, 0.414]], [[0.92, 0.873], [0.993, 0.839], [0.305, 0.887], [0.919, 0.283]]];
    const photos = ['/pine-left.webp', '/pine-right.webp'].map((src) => {
      const img = new Image();
      img.onload = () => (pines = PINE ? buildCorners() : []);
      img.src = src;
      return img;
    });

    function buildCorners() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const S = Math.round(Math.max(170, Math.min(Math.min(w, h) * 0.5, 520)));
      return photos.map((img, side) => {
        const c = makeCanvas(S * dpr, S * dpr), g = c.getContext('2d');
        if (img.complete && img.naturalWidth) g.drawImage(img, 0, 0, S * dpr, S * dpr);
        if (CHAT_BUTTON && side === 1) { // chừa chỗ cho nút chat
          g.globalCompositeOperation = 'destination-out';
          g.beginPath();
          g.arc((S - 60) * dpr, (S - 52) * dpr, 46 * dpr, 0, TAU);
          g.fill();
        }
        return { img: c, S, side, ready: img.complete && img.naturalWidth > 0 };
      });
    }

    const bulb = makeCanvas(32, 32), bg = bulb.getContext('2d');
    const halo = bg.createRadialGradient(16, 16, 0, 16, 16, 16);
    halo.addColorStop(0, 'rgba(255,240,200,0.95)');
    halo.addColorStop(0.2, 'rgba(255,190,70,0.6)');
    halo.addColorStop(1, 'rgba(255,170,40,0)');
    bg.fillStyle = halo;
    bg.fillRect(0, 0, 32, 32);

    function buildFrost() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const F = Math.round(Math.min(FROST_SIZE, Math.min(w, h) * 0.4));
      return [0, 1].map((side) => {
        const c = makeCanvas(F * dpr, F * dpr), g = c.getContext('2d');
        g.scale(dpr, dpr);
        g.lineCap = 'round';
        const segs = frostSegments(F);
        for (let i = 0; i < F * F / 190; i++) { // hạt sương muối li ti, dày ở góc
          const r = F * 0.6 * Math.pow(Math.random(), 1.7), a = rand(0, TAU / 4);
          g.fillStyle = `rgba(240,250,255,${rand(0.15, 0.7) * (1 - r / (F * 0.65))})`;
          g.beginPath();
          g.arc(Math.cos(a) * r, F - Math.sin(a) * r, rand(0.4, 1.7), 0, TAU);
          g.fill();
        }
        const sparks = Array.from({ length: 12 }, () => {
          const s = segs[Math.floor(rand(0, segs.length))];
          return { x: s.nx, y: s.ny, d: s.d, p: rand(0, TAU) };
        });
        return { c, g, F, side, segs, sparks, next: 0, max: segs[segs.length - 1].d };
      });
    }

    function drawFrost(t, alpha) {
      for (const f of frost) {
        const k = Math.min(t / FROST_TIME, 1);
        const reach = f.max * (1 - (1 - k) * (1 - k)); // lan nhanh rồi chậm dần
        const g = f.g, F = f.F;
        const first = f.next;
        for (; f.next < f.segs.length && f.segs[f.next].d <= reach; f.next++) {
          const s = f.segs[f.next];
          g.strokeStyle = s.depth ? 'rgba(205,232,255,0.6)' : 'rgba(240,250,255,0.9)';
          g.lineWidth = s.width;
          g.beginPath();
          g.moveTo(s.x, s.y);
          g.lineTo(s.nx, s.ny);
          g.stroke();
        }
        if (CHAT_BUTTON && f.side && f.next > first) { // chừa chỗ cho nút chat
          g.globalCompositeOperation = 'destination-out';
          g.beginPath();
          g.arc(60, F - 52, 46, 0, TAU);
          g.fill();
          g.globalCompositeOperation = 'source-over';
        }

        ctx.save();
        if (f.side) { ctx.translate(w, 0); ctx.scale(-1, 1); } // lật cho góc phải
        const r = F * (0.35 + 0.65 * k);
        const haze = ctx.createRadialGradient(0, h, 0, 0, h, r);
        haze.addColorStop(0, 'rgba(214,236,255,0.72)');
        haze.addColorStop(0.45, 'rgba(176,214,250,0.28)');
        haze.addColorStop(1, 'rgba(160,200,245,0)');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = haze;
        if (CHAT_BUTTON && f.side) {
          ctx.beginPath();
          ctx.rect(0, h - r, r, r);
          ctx.arc(60, h - 52, 46, 0, TAU);
          ctx.clip('evenodd');
        }
        ctx.fillRect(0, h - r, r, r);
        ctx.globalAlpha = alpha * Math.min(k * 1.6, 1);
        ctx.drawImage(f.c, 0, h - F, F, F);
        for (const s of f.sparks) { // băng lấp lánh
          if (s.d > reach) continue;
          if (CHAT_BUTTON && f.side && Math.hypot(s.x - 60, s.y - F + 52) < 56) continue;
          const a = Math.pow(Math.max(0, Math.sin(t * 2 + s.p)), 14);
          const size = 5 + a * 10;
          ctx.globalAlpha = a * alpha;
          ctx.drawImage(sprites.crystal, s.x - size / 2, h - F + s.y - size / 2, size, size);
        }
        ctx.restore();
      }
    }

    function drawCorners(t, alpha) {
      for (const p of pines) {
        if (!p.ready) continue;
        const x = p.side ? w - p.S : 0, y = h - p.S;
        ctx.globalAlpha = alpha;
        ctx.drawImage(p.img, x, y, p.S, p.S);
        LIGHTS_AT[p.side].forEach(([lx, ly], i) => {
          if (CHAT_BUTTON && p.side && Math.hypot((lx - 1) * p.S + 60, (ly - 1) * p.S + 52) < 56) return;
          const size = p.S * 0.07;
          ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.9)); // đèn nhấp nháy
          ctx.drawImage(bulb, x + lx * p.S - size / 2, y + ly * p.S - size / 2, size, size);
        });
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const widthChanged = w !== window.innerWidth;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pines = PINE ? buildCorners() : [];
      if (!widthChanged) return; // chỉ đổi chiều cao (thanh địa chỉ điện thoại): giữ nguyên tuyết
      frost = FROST ? buildFrost() : [];
      const count = Math.min(Math.round((w * h) / 3800 * DENSITY), 1200);
      flakes = Array.from({ length: count }, () => makeFlake(true)).sort((a, b) => a.z - b.z);
      pile = Array.from({ length: Math.ceil(w / 8) + 1 }, (_, i) =>
        PILE_HEIGHT * (0.22 + 0.08 * Math.sin(i * 0.07) + 0.05 * Math.sin(i * 0.23)));
      glints = Array.from({ length: 45 }, () => ({ x: rand(0, w), d: rand(1, 9), p: rand(0, TAU) }));
    }
    resize();
    let timer;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(resize, 200);
    };
    window.addEventListener('resize', onResize);
    const pointer = { x: -999, y: -999, vx: 0 };
    const onPointer = (e) => {
      pointer.vx = pointer.x < -900 ? 0 : Math.max(-30, Math.min(30, e.clientX - pointer.x));
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => { pointer.x = pointer.y = -999; };
    const leaveEvents = ['pointerup', 'pointercancel', 'blur'];
    if (TOUCH) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      leaveEvents.forEach((n) => window.addEventListener(n, onLeave));
      document.documentElement.addEventListener('pointerleave', onLeave);
    }
    requestAnimationFrame(() => (sky.style.opacity = COLD));

    let last = performance.now(), t = 0, gust = 0, gustTarget = 1.8, fade = 0;

    function drawPile() {
      const grad = ctx.createLinearGradient(0, h - PILE_HEIGHT, 0, h);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#dcebfa');
      grad.addColorStop(1, '#a9c2de');
      ctx.globalAlpha = 0.97 * fade;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - pile[0]);
      for (let i = 1; i < pile.length; i++) { // bề mặt cong mềm
        ctx.quadraticCurveTo((i - 1) * 8, h - pile[i - 1],
          (i - 0.5) * 8, h - (pile[i - 1] + pile[i]) / 2);
      }
      ctx.lineTo(w, h - pile[pile.length - 1]);
      ctx.lineTo(w, h);
      ctx.fill();
      for (const g of glints) { // tinh thể băng lóe sáng trên mặt tuyết
        const a = Math.pow(Math.max(0, Math.sin(t * 2.5 + g.p)), 12);
        const y = h - (pile[Math.round(g.x / 8)] || 0) + g.d;
        const size = 3 + a * 6;
        ctx.globalAlpha = a * fade;
        ctx.drawImage(sprites.crystal, g.x - size / 2, y - size / 2, size, size);
      }
    }

    function land(col) {
      for (let k = -3; k <= 3; k++) {
        const j = col + k;
        if (j < 0 || j >= pile.length) continue;
        const limit = PILE_HEIGHT * (0.8 + 0.2 * Math.sin(j * 0.09));
        pile[j] = Math.min(limit, pile[j] + 0.6 * (1 - Math.abs(k) / 4));
      }
    }

    function frame(time) {
      const dt = Math.max(0, Math.min((time - last) / 16.67, 3));
      last = time;
      t += dt / 60;
      const falling = t < DURATION;
      // Hiện dần lúc đầu, tan dần trong 4 giây sau khi hết giờ
      fade = falling ? Math.min(t / 1.2, 1) : Math.max(0, 1 - (t - DURATION) / 4);
      if (!falling) sky.style.opacity = 0;
      if (fade <= 0 && !falling && !PINE_STAY) {
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onPointer);
        leaveEvents.forEach((n) => window.removeEventListener(n, onLeave));
        document.documentElement.removeEventListener('pointerleave', onLeave);
        clearTimeout(timer);
        canvas.remove();
        setTimeout(() => sky.remove(), 500);
        return;
      }

      // Gió nền đổi nhẹ, thỉnh thoảng có cơn gió giật
      if (Math.random() < 0.006 * dt) gustTarget = rand(1.5, 4);
      gustTarget *= Math.pow(0.99, dt);
      gust += (gustTarget - gust) * 0.02 * dt;
      const base = 0.35 + Math.sin(t * 0.4) * 0.35;

      ctx.clearRect(0, 0, w, h);

      // Màn sương lạnh trôi sát mặt đất
      for (let i = 0; i < 6; i++) {
        const size = w * 0.45;
        const x = ((i * w * 0.23 + t * (18 + i * 6)) % (w + size)) - size;
        ctx.globalAlpha = (0.15 + gust * 0.015) * fade;
        ctx.drawImage(sprites.blur, x, h - size * 0.18, size, size * 0.32);
      }

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.phase += f.freq * dt;
        f.angle += f.spin * dt;

        // Gió xoáy theo vị trí + cơn giật quét ngang màn hình như một làn sóng
        const eddy = Math.sin(f.x * 0.006 + t * 0.9 + f.z * 5) * 0.6 +
          Math.sin(f.y * 0.009 - t * 0.7) * 0.5;
        const wave = gust * (0.65 + 0.45 * Math.sin(f.x * 0.004 - t * 2));
        const tx = ((base + wave) * (0.3 + f.z * 1.4) + eddy) * WIND + Math.sin(f.phase) * f.sway;
        const ty = f.fall + Math.cos(f.y * 0.008 + f.x * 0.004 + t * 1.2) * 0.45 * WIND;
        f.vx += (tx - f.vx) * f.response * dt;
        f.vy += (ty - f.vy) * f.response * dt;
        const dx = f.x - pointer.x, dy = f.y - pointer.y, dist = Math.hypot(dx, dy);
        if (dist < 110 && dist > 1) {
          const push = (1 - dist / 110) * (0.4 + f.z) * dt;
          f.vx += (dx / dist * 0.7 + pointer.vx * 0.04) * push;
          f.vy += dy / dist * 0.7 * push;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        const col = Math.round(f.x / 8);
        const landed = PILE_HEIGHT && f.z < 0.9 && col >= 0 && col < pile.length &&
          f.y >= h - pile[col];
        if (landed) land(col);
        if (landed || f.y > h + 40) {
          if (falling) flakes[i] = makeFlake(false, f.z);
          else flakes.splice(i, 1);
          continue;
        }
        if (f.x > w + 60) f.x -= w + 260;
        if (f.x < -210) f.x += w + 260;
      }

      for (const f of flakes) { // vẽ từ xa đến gần
        const speed = Math.hypot(f.vx, f.vy);
        ctx.globalAlpha = f.alpha * fade;
        ctx.save();
        ctx.translate(f.x, f.y);
        if (f.isCrystal) {
          ctx.rotate(f.angle);
          ctx.scale(0.25 + 0.75 * Math.abs(Math.cos(f.phase * 1.6)), 1); // lật trong không khí
          ctx.drawImage(f.img, -f.size / 2, -f.size / 2, f.size, f.size);
        } else {
          // Nhòe chuyển động: bay càng nhanh càng kéo dài theo hướng bay
          const long = f.size * (1 + (f.z > 0.6 ? Math.min(speed * 0.09, 0.9) : 0));
          ctx.rotate(Math.atan2(f.vy, f.vx));
          ctx.drawImage(f.img, -long / 2, -f.size / 2, long, f.size);
        }
        ctx.restore();
      }

      if (PILE_HEIGHT) {
        for (let i = 1; i < pile.length - 1; i++) { // tuyết tự lún, san đều
          pile[i] += ((pile[i - 1] + pile[i + 1]) / 2 - pile[i]) * 0.05 * dt;
        }
        drawPile();
      }
      const cornerAlpha = PINE_STAY ? Math.min(t / 1.2, 1) : fade;
      drawFrost(t, cornerAlpha); // băng nằm dưới, cành thông đè lên trên
      drawCorners(t, cornerAlpha);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
