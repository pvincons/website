/* Hiệu ứng pháo hoa chân thực (chỉ pháo hoa, không chữ) */
(function () {
  // ===== CẤU HÌNH =====
  const START = new Date(2026, 11, 31);   // 31/12/2026 (tháng tính từ 0)
  const END = new Date(2027, 0, 4);       // tự tắt từ 0h ngày 04/01/2027
  const DURATION = 10;                    // số giây bắn mỗi lần tải trang
  const SKY = 0.75;                       // độ tối nền trời: 0 = không tối, 1 = đen đặc
  const MAX_STARS = 4500;                 // giới hạn số tia để luôn mượt
  const BLOOM = true;                     // quầng sáng rực (tắt nếu máy yếu bị giật)

  const COLORS = ['255,70,70', '255,150,40', '80,255,140', '60,200,255',
    '120,130,255', '215,100,255', '255,90,170'];
  const GOLD = '255,190,80';
  const SILVER = '225,235,255';
  const WHITE = '255,250,235';
  const EMBER = '255,105,40';              // màu than hồng khi tia sắp tắt

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // Vẽ sẵn quầng sáng cho từng màu (nhanh hơn nhiều so với shadowBlur)
  const sprites = {};
  function glow(color) {
    if (sprites[color]) return sprites[color];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${color},1)`);
    grad.addColorStop(0.2, `rgba(${color},0.45)`);
    grad.addColorStop(0.5, `rgba(${color},0.1)`);
    grad.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return (sprites[color] = c);
  }

  function start() {
    const now = new Date();
    if (now < START || now >= END) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const layer = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;';
    const sky = document.createElement('div');
    sky.style.cssText = layer + 'z-index:99998;opacity:0;transition:opacity 1.5s;' +
      'background:linear-gradient(#020414,#0a1030 65%,#1b1a3a)';
    const canvas = document.createElement('canvas');
    canvas.style.cssText = layer + 'z-index:99999';
    sky.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(sky, canvas);
    const ctx = canvas.getContext('2d');
    // Bản sao thu nhỏ rồi làm nhoè, chồng lên trên để ánh sáng toả như ảnh chụp thật
    const bloom = document.createElement('canvas');
    bloom.style.cssText = layer + 'z-index:99999;filter:blur(8px) brightness(1.4);' +
      'mix-blend-mode:screen;opacity:.85';
    bloom.setAttribute('aria-hidden', 'true');
    if (BLOOM) document.body.append(bloom);
    const bctx = bloom.getContext('2d');
    requestAnimationFrame(() => (sky.style.opacity = SKY));

    let w, h;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bloom.width = Math.ceil(w / 4);
      bloom.height = Math.ceil(h / 4);
    }
    resize();
    window.addEventListener('resize', resize);

    const rockets = [], stars = [], flashes = [];
    const timers = [], falls = [], smoke = [];
    const later = (delay, fn) => timers.push({ at: elapsed + delay, fn });
    let elapsed = 0, nextLaunch = 0.4, last = performance.now();

    function addStar(x, y, vx, vy, color, opt) {
      if (stars.length >= MAX_STARS) return;
      stars.push(Object.assign({
        x, y, px: x, py: y, vx, vy, color, age: 0, phase: rand(0, 6.28),
        ttl: rand(70, 95), drag: 0.955, gravity: 0.045, size: 2.2, halo: 16
      }, opt));
    }

    // Phân bố tia trên mặt cầu 3D rồi chiếu xuống màn hình, giống pháo thật
    function sphere(x, y, count, radius, color, opt) {
      const tilt = rand(0, Math.PI * 2), turn = rand(0, Math.PI * 2);
      const drag = opt.drag || 0.955;
      for (let i = 0; i < count; i++) {
        const u = 1 - (2 * (i + 0.5)) / count;
        const r = Math.sqrt(1 - u * u);
        const phi = i * 2.39996 + turn;
        const z = r * Math.sin(phi);
        const speed = radius * (1 - drag) * rand(0.9, 1.08);
        addStar(x, y,
          r * Math.cos(phi) * speed,
          (u * Math.cos(tilt) - z * Math.sin(tilt)) * speed,
          color, { ...opt, ttl: (opt.ttl || 80) * rand(0.85, 1.15) });
      }
    }

    const G = 0.14;
    const flash = (x, y, color, size, power = 0.35, decay = 0.09) =>
      flashes.push({ x, y, color, size, power, decay, life: 1 });
    const burstOf = (x, y, n, speed, color, opt) => {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), v = speed * rand(0.3, 1);
        addStar(x, y, Math.cos(a) * v, Math.sin(a) * v, color, { ...opt });
      }
    };

    // Trứng rồng: từng chùm nổ lách tách trễ nhịp
    function dragonPop(s) {
      for (let i = 0; i < 3; i++) {
        later(rand(0, 1.1), () => {
          const x = s.x + rand(-22, 22), y = s.y + rand(-16, 30);
          flash(x, y, GOLD, rand(25, 45));
          burstOf(x, y, 6, 2.6, WHITE,
            { ttl: rand(8, 18), size: 1.2, halo: 0, drag: 0.9 });
        });
      }
    }

    // Crossette: sao chổi vỡ thành hình chữ thập
    function crossSplit(s) {
      const base = Math.atan2(s.vy, s.vx);
      flash(s.x, s.y, s.color, 50);
      for (let i = 0; i < 4; i++) {
        const a = base + Math.PI / 4 + (i * Math.PI) / 2;
        addStar(s.x, s.y, Math.cos(a) * 4.2, Math.sin(a) * 4.2, s.color,
          { ttl: 42, size: 2.2, tail: 3, dust: 0.15 });
      }
    }

    // Sao chổi bay lên từ mặt đất theo hình quạt rồi tách 3 nhánh
    function cometFan(x) {
      for (let i = -2; i <= 2; i++) {
        later((i + 2) * 0.09, () => {
          const v = Math.sqrt(2 * G * h * rand(0.55, 0.72)), a = i * 0.15;
          addStar(x, h + 5, Math.sin(a) * v, -Math.cos(a) * v, GOLD, {
            ttl: v / G, drag: 1, gravity: G, size: 3.6, halo: 30, tail: 5, dust: 0.8,
            end: (s) => {
              for (let j = -1; j <= 1; j++) {
                addStar(s.x, s.y, j * 2.2, rand(-2, -0.5), SILVER,
                  { ttl: 50, size: 2, tail: 4, dust: 0.25 });
              }
            }
          });
        });
      }
    }

    // Ngọc trai: các quả cầu màu bắn lần lượt, bùng cháy ở đỉnh quỹ đạo
    function pearls(x) {
      for (let i = 0; i < 8; i++) {
        later(i * 0.24, () => {
          const v = Math.sqrt(2 * 0.09 * h * rand(0.45, 0.7));
          addStar(x, h + 5, rand(-1.6, 1.6), -v, COLORS[i % COLORS.length], {
            ttl: v / 0.09, drag: 1, gravity: 0.09, size: 6, halo: 38, wave: 0.9,
            end: (s) => {
              flash(s.x, s.y, s.color, 130);
              burstOf(s.x, s.y, 24, 3.2, s.color, { ttl: 34, size: 1.8 });
            }
          });
        });
      }
    }

    function explode(x, y, type) {
      const k = w < 600 ? 0.55 : 1;
      const n = (v) => Math.round(v * k);
      const R = Math.min(w, h) * rand(0.27, 0.38);
      const a = pick(COLORS);
      const b = pick(COLORS.filter((c) => c !== a));
      let main = a;

      if (type === 'peony') {        // cầu tròn, màu đậm, không đuôi, tan nhanh
        // đổi màu giữa chừng như pháo thật
        const o = { ttl: 68, size: 3.2, halo: 22, tail: 2,
          color2: pick(COLORS.filter((c) => c !== a)) };
        sphere(x, y, n(190), R, a, o);
        sphere(x, y, n(60), R * 0.5, b, o);
      } else if (type === 'chrys') { // dày đặc, đuôi sáng kéo dài
        sphere(x, y, n(170), R * 1.08, a, { ttl: 100, tail: 7, dust: 0.16, size: 1.8 });
        sphere(x, y, n(60), R * 0.55, GOLD, { ttl: 80, tail: 5, dust: 0.1 });
      } else if (type === 'willow') { // vàng hoặc bạc, cháy chậm, rủ dài
        main = pick([GOLD, GOLD, SILVER]);
        sphere(x, y, n(130), R, main,
          { ttl: 210, drag: 0.94, gravity: 0.045, tail: 6, dust: 0.22, size: 1.5, halo: 9 });
      } else if (type === 'kamuro') { // vương miện vàng lấp lánh, rủ xuống
        main = GOLD;
        sphere(x, y, n(200), R * 1.15, GOLD, { ttl: 170, drag: 0.935, gravity: 0.04,
          tail: 5, dust: 0.2, size: 1.6, halo: 8, glitter: true });
      } else if (type === 'multi') {  // bom mẹ nổ ra nhiều bom con
        sphere(x, y, n(9), R * 1.1, WHITE, { ttl: 36, size: 2.6, tail: 4, dust: 0.3,
          end: (s) => {
            const c = pick(COLORS);
            flash(s.x, s.y, c, R * 0.9);
            sphere(s.x, s.y, n(40), R * 0.32, c, { ttl: 48, size: 2.2, tail: 2 });
          } });
      } else if (type === 'crossette') {
        sphere(x, y, n(18), R, a,
          { ttl: 34, size: 3.4, tail: 4, dust: 0.5, end: crossSplit });
      } else if (type === 'dragon') {
        main = GOLD;
        sphere(x, y, n(42), R * 0.8, GOLD, { ttl: 55, size: 2.4, end: dragonPop });
      } else if (type === 'fish') {  // tia tự đẩy, ngoe nguẩy
        burstOf(x, y, n(55), 4, SILVER,
          { ttl: 140, size: 2.8, fish: true, gravity: 0, drag: 1, tail: 3, color2: a });
      } else if (type === 'palm') {  // tán cọ / chiếc ô
        main = GOLD;
        const leaves = 11;
        for (let i = 0; i < leaves; i++) {
          const t = (i / leaves) * Math.PI * 2 + rand(-0.15, 0.15);
          const v = R * 0.05 * rand(0.85, 1.1);
          for (let j = 0; j < n(5); j++) {
            const f = 1 - j * 0.045;
            addStar(x, y, Math.cos(t) * v * f, (Math.sin(t) * v * 0.7 - 2.4) * f, GOLD,
              { ttl: 120 - j * 7, gravity: 0.065, size: 4.5 - j * 0.6, tail: 5, dust: 0.35 });
          }
        }
      } else if (type === 'strobe') {
        sphere(x, y, n(100), R, a, { color2: SILVER, ttl: 110, strobe: true });
      } else {                       // vòng nhẫn nghiêng
        const roll = rand(0, Math.PI), squash = rand(0.3, 0.65), v = R * 0.045;
        for (let i = 0; i < n(72); i++) {
          const t = (i / n(72)) * Math.PI * 2;
          const ex = Math.cos(t) * v, ey = Math.sin(t) * v * squash;
          addStar(x, y, ex * Math.cos(roll) - ey * Math.sin(roll),
            ex * Math.sin(roll) + ey * Math.cos(roll), a, { size: 2.8 });
        }
        sphere(x, y, n(45), R * 0.35, b, { ttl: 60 });
      }
      flash(x, y, main, R * 2.6);
      flash(x, y, WHITE, R * 0.8, 0.8, 0.12);  // lõi chớp trắng lúc nổ
      flash(x, y, main, R * 6, 0.07, 0.022);   // ánh pháo hắt sáng cả bầu trời
      for (let i = 0; i < 5; i++) {  // khói được ánh pháo hắt sáng
        smoke.push({ x: x + rand(-R, R) * 0.5, y: y + rand(-R, R) * 0.4,
          r: R * rand(0.6, 1), color: main, life: 1 });
      }
    }

    const queue = ['peony', 'chrys', 'willow', 'comet', 'crossette', 'pearl',
      'palm', 'dragon', 'fish', 'strobe', 'ring', 'multi', 'kamuro'];
    const types = queue.slice();

    function launch(x, type) {
      if (type === 'comet') return cometFan(x);
      if (type === 'pearl') return pearls(x);
      const y = h + 10;
      const top = h * rand(0.17, 0.42);
      rockets.push({ x, y, px: x, py: y, vx: rand(-0.8, 0.8),
        vy: -Math.sqrt(2 * G * (y - top)), type });
    }

    // Thác pháo hoa: dải than hồng rơi chậm từ một đường ngang
    function waterfall(height, seconds) {
      falls.push({ y: h * height, until: elapsed + seconds });
    }
    let showers = 0, crowned = false;

    function drawLine(o, color, width, alpha) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = `rgb(${color})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(o.px, o.py);
      ctx.lineTo(o.x, o.y);
      ctx.stroke();
    }

    function drawGlow(x, y, color, size, alpha) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(glow(color), x - size / 2, y - size / 2, size, size);
    }

    function frame(time) {
      const dt = Math.min((time - last) / 16.67, 3);
      last = time;
      elapsed += dt / 60;

      if (elapsed < DURATION && elapsed >= nextLaunch) {
        const finale = elapsed > DURATION - 4;
        const salvo = finale ? 3 : 1;
        for (let i = 0; i < salvo; i++) {
          launch(w * (salvo === 1 ? rand(0.18, 0.82) : 0.12 + (0.76 * (i + Math.random())) / salvo),
            queue.shift() || pick(types));
        }
        nextLaunch = elapsed + (finale ? rand(0.5, 0.7) : rand(0.8, 1.2));
      }
      if (!crowned && elapsed > DURATION - 1) { // màn kết: ba vương miện vàng
        crowned = true;
        [0.22, 0.5, 0.78].forEach((p) => launch(w * p, 'kamuro'));
      }
      if (showers === 0 && elapsed > DURATION * 0.4) { showers = 1; waterfall(0.22, 4); }
      if (showers === 1 && elapsed > DURATION - 6) { // thác đôi lúc cao trào
        showers = 2;
        waterfall(0.14, 5);
        waterfall(0.48, 5);
      }
      for (let i = timers.length - 1; i >= 0; i--) {
        if (elapsed >= timers[i].at) timers.splice(i, 1)[0].fn();
      }
      for (let i = falls.length - 1; i >= 0; i--) {
        const f = falls[i];
        for (let j = Math.round((w < 600 ? 4 : 9) * dt); j > 0; j--) {
          addStar(w * rand(0.1, 0.9), f.y + rand(-2, 2), rand(-0.25, 0.25), rand(0.4, 2),
            pick([GOLD, SILVER, WHITE, '255,130,50']),
            { ttl: rand(70, 150), drag: 0.985, gravity: 0.045, size: 1.3,
              halo: Math.random() < 0.15 ? 12 : 0, tail: 3 });
        }
        if (elapsed > f.until) falls.splice(i, 1);
      }

      // Làm mờ dần khung hình cũ để tạo vệt sáng lưu lại
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.74, dt)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter'; // các tia chồng nhau sẽ rực lên
      ctx.lineCap = 'round';

      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        drawGlow(f.x, f.y, f.color, f.size, f.life * f.power);
        if ((f.life -= f.decay * dt) <= 0) flashes.splice(i, 1);
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.px = r.x;
        r.py = r.y;
        r.vy += 0.14 * dt;
        r.x += (r.vx + Math.sin(r.y / 18) * 0.35) * dt;
        r.y += r.vy * dt;
        drawLine(r, GOLD, 2.2, 0.9);
        drawGlow(r.x, r.y, GOLD, 18, 0.9);
        if (Math.random() < dt) addStar(r.x, r.y, rand(-0.5, 0.5), rand(0.4, 1.8), GOLD,
          { ttl: rand(14, 30), size: 1, halo: 0, gravity: 0.03 });
        if (r.vy >= -1) {
          explode(r.x, r.y, r.type);
          rockets.splice(i, 1);
        }
      }

      for (let i = smoke.length - 1; i >= 0; i--) {
        const m = smoke[i];
        m.x += 0.25 * dt;
        m.r += 0.4 * dt;
        drawGlow(m.x, m.y, m.color, m.r * 2, 0.022 * m.life);
        if ((m.life -= 0.007 * dt) <= 0) smoke.splice(i, 1);
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.age += dt;
        const p = s.age / s.ttl;
        if (p >= 1) {
          stars.splice(i, 1);
          if (s.end) s.end(s);
          continue;
        }
        const drag = Math.pow(s.drag, dt);
        s.px = s.x;
        s.py = s.y;
        if (s.fish) {
          const angle = Math.atan2(s.vy, s.vx) + Math.sin(s.age * 0.28 + s.phase) * 0.22 * dt;
          const v = Math.hypot(s.vx, s.vy);
          s.vx = Math.cos(angle) * v;
          s.vy = Math.sin(angle) * v;
        }
        s.vx *= drag;
        s.vy = s.vy * drag + s.gravity * dt;
        s.x += (s.vx + (s.wave ? Math.sin(s.age * 0.2) * s.wave : 0)) * dt;
        s.y += s.vy * dt;

        let alpha = p < 0.65 ? 1 : (1 - p) / 0.35;
        if (s.strobe && p > 0.4 && Math.random() < 0.55) alpha *= 0.1;
        let color = p < 0.07 ? WHITE : (s.color2 && p > 0.5 ? s.color2 : s.color);
        if (p > 0.8) { // cháy tàn: ngả màu than hồng và nhấp nháy
          color = EMBER;
          alpha *= rand(0.45, 1);
        }
        if (s.tail) { // đuôi mờ kéo dài phía sau
          drawLine({ x: s.x, y: s.y, px: s.x - (s.x - s.px) * s.tail,
            py: s.y - (s.y - s.py) * s.tail }, color, s.size * 0.6, alpha * 0.35);
        }
        drawLine(s, color, s.size, alpha);
        if (s.halo) drawGlow(s.x, s.y, color, s.halo, alpha * 0.55);

        if (s.dust && Math.random() < s.dust * dt) {
          addStar(s.x, s.y, rand(-0.2, 0.2), rand(-0.1, 0.4),
            s.glitter && Math.random() < 0.3 ? WHITE : s.color,
            { ttl: rand(16, 42), size: 1, halo: 0, gravity: 0.015, strobe: true });
        }
      }

      if (BLOOM) {
        bctx.clearRect(0, 0, bloom.width, bloom.height);
        bctx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
      }

      if (elapsed < DURATION || rockets.length || stars.length || flashes.length || timers.length || falls.length) {
        requestAnimationFrame(frame);
      } else {
        window.removeEventListener('resize', resize);
        canvas.remove();
        bloom.remove();
        sky.style.opacity = 0;
        setTimeout(() => sky.remove(), 1600);
      }
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
