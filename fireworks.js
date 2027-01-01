/* Hiệu ứng pháo hoa chân thực (chỉ pháo hoa, không chữ) */
(function () {
  // ===== CẤU HÌNH =====
  const START = new Date(2026, 11, 31);   // 31/12/2026 (tháng tính từ 0)
  const END = new Date(2027, 0, 4);       // tự tắt từ 0h ngày 04/01/2027
  const DURATION = 20;                    // số giây bắn mỗi lần tải trang
  const SKY = 0.72;                       // độ tối nền trời: 0 = không tối, 1 = đen đặc
  const MAX_STARS = 2600;                 // giới hạn số tia để luôn mượt

  const COLORS = ['255,70,70', '255,150,40', '80,255,140', '60,200,255',
    '120,130,255', '215,100,255', '255,90,170'];
  const GOLD = '255,190,80';
  const SILVER = '225,235,255';
  const WHITE = '255,250,235';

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
    requestAnimationFrame(() => (sky.style.opacity = SKY));

    let w, h;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const rockets = [], stars = [], flashes = [];
    let elapsed = 0, nextLaunch = 0.4, last = performance.now();

    function addStar(x, y, vx, vy, color, opt) {
      if (stars.length >= MAX_STARS) return;
      stars.push(Object.assign({
        x, y, px: x, py: y, vx, vy, color, age: 0,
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

    function explode(x, y, type) {
      const k = w < 600 ? 0.55 : 1;
      const n = (v) => Math.round(v * k);
      const R = Math.min(w, h) * rand(0.25, 0.37);
      const a = pick(COLORS);
      const b = pick(COLORS.filter((c) => c !== a));
      let main = a;

      if (type === 'peony') {          // cầu hoa đổi màu, có nhụy
        sphere(x, y, n(130), R, a, { color2: b });
        sphere(x, y, n(50), R * 0.45, WHITE, { ttl: 60, size: 1.8 });
      } else if (type === 'chrys') {   // cúc đại đóa, để lại bụi lửa
        sphere(x, y, n(120), R, a, { ttl: 90, dust: 0.22 });
      } else if (type === 'willow') {  // liễu rủ vàng kim
        main = GOLD;
        sphere(x, y, n(110), R, GOLD,
          { ttl: 165, drag: 0.945, gravity: 0.04, dust: 0.3, size: 1.6 });
      } else if (type === 'crackle') { // nổ lách tách ở cuối
        main = GOLD;
        sphere(x, y, n(90), R * 0.9, GOLD, { ttl: 65, crackle: true });
      } else if (type === 'strobe') {  // sao bạc nhấp nháy
        sphere(x, y, n(100), R, a, { color2: SILVER, ttl: 110, strobe: true });
      } else {                         // vòng nhẫn nghiêng
        const roll = rand(0, Math.PI), squash = rand(0.3, 0.65);
        const speed = R * 0.045;
        for (let i = 0; i < n(72); i++) {
          const t = (i / n(72)) * Math.PI * 2;
          const ex = Math.cos(t) * speed, ey = Math.sin(t) * speed * squash;
          addStar(x, y,
            ex * Math.cos(roll) - ey * Math.sin(roll),
            ex * Math.sin(roll) + ey * Math.cos(roll), a, { size: 2.8 });
        }
        sphere(x, y, n(45), R * 0.35, b, { ttl: 60 });
      }
      flashes.push({ x, y, color: main, size: R * 2.6, life: 1 });
    }

    function launch(x, type) {
      const y = h + 10;
      const top = h * rand(0.15, 0.45);
      rockets.push({
        x, y, px: x, py: y,
        vx: rand(-0.8, 0.8),
        vy: -Math.sqrt(2 * 0.14 * (y - top)),
        type: type || pick(['peony', 'peony', 'chrys', 'chrys', 'willow',
          'crackle', 'strobe', 'ring'])
      });
    }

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

      // Bắn: thưa dần đầu, dồn dập ở 4 giây cuối
      if (elapsed < DURATION && elapsed >= nextLaunch) {
        const finale = elapsed > DURATION - 4;
        const salvo = finale ? 3 : (Math.random() < 0.3 ? 2 : 1);
        for (let i = 0; i < salvo; i++) {
          launch(w * (0.1 + (0.8 * (i + Math.random())) / salvo),
            finale && Math.random() < 0.5 ? 'willow' : undefined);
        }
        nextLaunch = elapsed + (finale ? rand(0.4, 0.6) : rand(0.55, 1.1));
      }

      // Làm mờ dần khung hình cũ để tạo vệt sáng lưu lại
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.78, dt)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter'; // các tia chồng nhau sẽ rực lên
      ctx.lineCap = 'round';

      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        drawGlow(f.x, f.y, f.color, f.size, f.life * 0.35);
        if ((f.life -= 0.09 * dt) <= 0) flashes.splice(i, 1);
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
        addStar(r.x, r.y, rand(-0.5, 0.5), rand(0.4, 1.8), GOLD,
          { ttl: rand(14, 30), size: 1, halo: 0, gravity: 0.03 });
        if (r.vy >= -1) {
          explode(r.x, r.y, r.type);
          rockets.splice(i, 1);
        }
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.age += dt;
        const p = s.age / s.ttl;
        if (p >= 1) {
          if (s.crackle) {
            for (let j = 0; j < 3; j++) {
              addStar(s.x + rand(-14, 14), s.y + rand(-14, 14), 0, 0, WHITE,
                { ttl: rand(6, 26), size: 2, halo: 12, strobe: true });
            }
          }
          stars.splice(i, 1);
          continue;
        }
        const drag = Math.pow(s.drag, dt);
        s.px = s.x;
        s.py = s.y;
        s.vx *= drag;
        s.vy = s.vy * drag + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        let alpha = p < 0.6 ? 1 : (1 - p) / 0.4;
        if (s.strobe && p > 0.4 && Math.random() < 0.55) alpha *= 0.1;
        const color = p < 0.08 ? WHITE : (s.color2 && p > 0.55 ? s.color2 : s.color);
        drawLine(s, color, s.size, alpha);
        if (s.halo) drawGlow(s.x, s.y, color, s.halo, alpha * 0.6);

        if (s.dust && Math.random() < s.dust * dt) {
          addStar(s.x, s.y, rand(-0.2, 0.2), rand(-0.1, 0.4), GOLD,
            { ttl: rand(18, 45), size: 1, halo: 0, gravity: 0.015, strobe: true });
        }
      }

      if (elapsed < DURATION || rockets.length || stars.length || flashes.length) {
        requestAnimationFrame(frame);
      } else {
        window.removeEventListener('resize', resize);
        canvas.remove();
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
