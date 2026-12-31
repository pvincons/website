/* Hiệu ứng pháo hoa nâng cấp (chỉ pháo hoa, không chữ) */
(function () {
  // ===== CẤU HÌNH =====
  const START = new Date(2026, 11, 31);      // 31/12/2026 (tháng tính từ 0)
  const END = new Date(2027, 0, 4);          // tự tắt từ 0h ngày 04/01/2027
  const DURATION = 20;                       // số giây bắn mỗi lần tải trang
  const MAX_SPARKS = 1600;                   // giới hạn số tia để luôn mượt trên điện thoại

  // Bảng màu lễ hội (đỏ, vàng kim, cam, hồng đào, xanh ngọc, lam sáng, tím, lục)
  const COLORS = [
    '#ff3d3d', '#ffb300', '#ffd54f', '#ff7043',
    '#ec407a', '#26c6da', '#42a5f5', '#ab47bc', '#66bb6a'
  ];
  const GOLD_COLORS = ['#fff5cc', '#ffd54f', '#ffb300', '#f58220'];

  function start() {
    const now = new Date();
    if (now < START || now >= END) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    // pointer-events:none để người dùng vẫn bấm được menu, nút, liên kết
    canvas.style.cssText =
      'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:99999';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');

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

    const rockets = [];
    const sparks = [];
    const flashes = [];
    const rings = [];
    const startTime = performance.now();
    let last = startTime;
    let nextLaunch = startTime;
    let opened = false;

    const rand = (min, max) => min + Math.random() * (max - min);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const pickOther = (color) => pick(COLORS.filter((c) => c !== color)) || '#ffd54f';

    function launch(isFinale, forcedX, forcedPattern) {
      const startX = forcedX !== undefined ? forcedX : w * rand(0.08, 0.92);
      const patternPool = [
        'chrysanthemum', 'peony', 'willow', 'ring', 'crossette', 'heart', 'palm'
      ];
      const pattern = forcedPattern || (isFinale
        ? pick(['chrysanthemum', 'peony', 'willow', 'crossette', 'palm'])
        : pick(patternPool));
      const color = (pattern === 'willow' || pattern === 'palm')
        ? pick(GOLD_COLORS)
        : (pattern === 'heart' ? pick(['#ff3d57', '#ec407a', '#ff7043']) : pick(COLORS));

      rockets.push({
        x: startX,
        y: h + 10,
        vx: rand(-1.35, 1.35),
        vy: -rand(h / 68, h / 50),
        targetY: h * rand(0.11, isFinale ? 0.5 : 0.42),
        color,
        pattern,
        trail: []
      });
    }

    function addSpark(opts) {
      if (sparks.length >= MAX_SPARKS) return;
      sparks.push({
        x: opts.x,
        y: opts.y,
        px: opts.x,
        py: opts.y,
        vx: opts.vx,
        vy: opts.vy,
        color: opts.color,
        tipColor: opts.tipColor || null,
        life: 1,
        decay: opts.decay,
        gravity: opts.gravity ?? 0.058,
        friction: opts.friction ?? 0.972,
        size: opts.size ?? 2.4,
        tailScale: opts.tailScale ?? 3.5,
        twinkle: opts.twinkle ?? false,
        core: opts.core ?? true,
        crackle: opts.crackle ?? false,
        splitAt: opts.splitAt ?? 0,
        hasSplit: false
      });
    }

    function explode(x, y, color, pattern) {
      const isMobile = w < 600;
      const secondary = pickOther(color);

      // Chớp sáng mềm tại tâm nổ
      flashes.push({
        x, y, color,
        radius: isMobile ? 52 : 90,
        life: 0.78
      });

      // Vòng sóng xung kích lan tỏa
      rings.push({
        x, y, color,
        radius: 6,
        maxRadius: isMobile ? 52 : 90,
        life: 0.68
      });

      if (pattern === 'chrysanthemum') {
        const count = isMobile ? 56 : 100;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + rand(-0.035, 0.035);
          const speed = rand(2.6, isMobile ? 5.9 : 8.4);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            tipColor: Math.random() < 0.45 ? secondary : null,
            decay: rand(0.01, 0.016),
            gravity: 0.052,
            friction: 0.976,
            size: rand(2.1, 3.3),
            tailScale: 4.2,
            twinkle: Math.random() < 0.38
          });
        }
      } else if (pattern === 'peony') {
        const outer = isMobile ? 48 : 88;
        const inner = isMobile ? 24 : 44;
        for (let i = 0; i < outer; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = rand(3.5, isMobile ? 6.2 : 8.2);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            decay: rand(0.012, 0.017),
            gravity: 0.058,
            friction: 0.969,
            size: rand(2.1, 3.1),
            twinkle: Math.random() < 0.32
          });
        }
        for (let i = 0; i < inner; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = rand(1.4, isMobile ? 3.2 : 4.5);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: secondary,
            decay: rand(0.014, 0.021),
            gravity: 0.048,
            friction: 0.965,
            size: rand(1.9, 2.7),
            twinkle: true
          });
        }
      } else if (pattern === 'willow') {
        const count = isMobile ? 46 : 84;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = rand(1.8, isMobile ? 4.8 : 6.8);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.9,
            color: pick(GOLD_COLORS),
            decay: rand(0.0065, 0.011),
            gravity: 0.092,
            friction: 0.982,
            size: rand(2.0, 3.0),
            tailScale: 5.0,
            twinkle: true,
            crackle: Math.random() < 0.14
          });
        }
      } else if (pattern === 'palm') {
        // Pháo hoa cây cọ: tia lớn vươn cong rồi rơi lấp lánh
        const branches = isMobile ? 10 : 14;
        for (let b = 0; b < branches; b++) {
          const angle = -Math.PI * 0.9 + (Math.PI * 0.8 * b) / (branches - 1) + rand(-0.08, 0.08);
          const speed = rand(isMobile ? 4.4 : 6.2, isMobile ? 6.0 : 8.5);
          for (let s = 0; s < 3; s++) {
            const factor = 0.72 + s * 0.14;
            addSpark({
              x, y,
              vx: Math.cos(angle) * speed * factor,
              vy: Math.sin(angle) * speed * factor,
              color: pick(GOLD_COLORS),
              decay: rand(0.0085, 0.013),
              gravity: 0.105,
              friction: 0.978,
              size: rand(2.6, 3.6) - s * 0.35,
              tailScale: 5.4,
              twinkle: true,
              crackle: s === 2 && Math.random() < 0.55
            });
          }
        }
      } else if (pattern === 'crossette') {
        const count = isMobile ? 14 : 22;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
          const speed = rand(3.6, isMobile ? 5.8 : 7.6);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            tipColor: secondary,
            decay: rand(0.015, 0.02),
            gravity: 0.055,
            friction: 0.974,
            size: 3.2,
            tailScale: 3.9,
            splitAt: rand(0.48, 0.62)
          });
        }
      } else if (pattern === 'heart') {
        const count = isMobile ? 38 : 64;
        const scale = isMobile ? 0.24 : 0.38;
        for (let i = 0; i < count; i++) {
          const t = (Math.PI * 2 * i) / count;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          addSpark({
            x, y,
            vx: hx * scale,
            vy: hy * scale,
            color,
            decay: rand(0.011, 0.015),
            gravity: 0.026,
            friction: 0.968,
            size: 2.8,
            tailScale: 2.9,
            twinkle: Math.random() < 0.42
          });
        }
      } else {
        // Vòng sao đôi (ring)
        const count = isMobile ? 36 : 62;
        const speedOuter = isMobile ? 4.8 : 7.0;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count;
          addSpark({
            x, y,
            vx: Math.cos(angle) * speedOuter,
            vy: Math.sin(angle) * speedOuter,
            color,
            decay: rand(0.012, 0.016),
            gravity: 0.042,
            friction: 0.972,
            size: 3.0,
            twinkle: false
          });
        }
        const coreCount = isMobile ? 16 : 28;
        for (let i = 0; i < coreCount; i++) {
          const angle = (Math.PI * 2 * i) / coreCount;
          addSpark({
            x, y,
            vx: Math.cos(angle) * (speedOuter * 0.46),
            vy: Math.sin(angle) * (speedOuter * 0.46),
            color: '#fff3c4',
            decay: rand(0.015, 0.021),
            gravity: 0.038,
            friction: 0.965,
            size: 2.4,
            twinkle: true
          });
        }
      }
    }

    function drawLine(x1, y1, x2, y2, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    function frame(time) {
      const dt = Math.min((time - last) / 16.67, 3); // tốc độ đều trên mọi màn hình
      last = time;
      const elapsed = time - startTime;
      const totalMs = DURATION * 1000;
      const launching = elapsed < totalMs;
      const isFinale = launching && elapsed > totalMs - 4000;

      // Loạt mở màn 3 quả cân đối khi vừa tải trang
      if (!opened && launching) {
        opened = true;
        launch(false, w * 0.22, 'peony');
        launch(false, w * 0.5, 'chrysanthemum');
        launch(false, w * 0.78, 'willow');
        nextLaunch = time + rand(520, 760);
      } else if (launching && time >= nextLaunch) {
        if (isFinale) {
          const salvo = Math.random() < 0.6 ? 3 : 2;
          for (let k = 0; k < salvo; k++) {
            const slotX = w * (0.1 + (k + Math.random() * 0.68) * (0.8 / salvo));
            launch(true, slotX);
          }
          nextLaunch = time + rand(260, 430);
        } else {
          const salvo = Math.random() < 0.42 ? 2 : 1;
          for (let k = 0; k < salvo; k++) launch(false);
          nextLaunch = time + rand(360, 680);
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';

      // Vẽ chớp sáng mềm tại tâm nổ
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= 0.055 * dt;
        if (f.life <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
        grad.addColorStop(0, `rgba(255, 250, 225, ${f.life * 0.65})`);
        grad.addColorStop(0.45, f.color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = f.life * 0.46;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vẽ vòng sóng xung kích
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.14 * dt;
        ring.life -= 0.045 * dt;
        if (ring.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = ring.life * 0.38;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Vẽ tên lửa bay lên kèm vệt sáng lấp lánh
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 8) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 0.042 * dt;

        for (let t = 1; t < r.trail.length; t++) {
          const ratio = t / r.trail.length;
          ctx.globalAlpha = ratio * 0.78;
          drawLine(
            r.trail[t - 1].x, r.trail[t - 1].y,
            r.trail[t].x, r.trail[t].y,
            '#ffd54f',
            1.1 + ratio * 2.1
          );
        }

        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.0, 0, Math.PI * 2);
        ctx.fill();

        if (Math.random() < 0.52) {
          addSpark({
            x: r.x + rand(-1.5, 1.5),
            y: r.y + rand(0, 4),
            vx: rand(-0.45, 0.45),
            vy: rand(0.3, 1.3),
            color: '#ffd54f',
            decay: rand(0.038, 0.068),
            gravity: 0.025,
            friction: 0.94,
            size: 1.4,
            tailScale: 2.0,
            core: false
          });
        }

        if (r.y <= r.targetY || r.vy >= -0.45) {
          explode(r.x, r.y, r.color, r.pattern);
          rockets.splice(i, 1);
        }
      }

      // Vẽ các tia pháo hoa
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.px = s.x;
        s.py = s.y;
        const drag = Math.pow(s.friction, dt);
        s.vx *= drag;
        s.vy = s.vy * drag + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;

        // Tách nhánh cho kiểu crossette
        if (s.splitAt && !s.hasSplit && s.life <= s.splitAt) {
          s.hasSplit = true;
          const subColor = s.tipColor || s.color;
          for (let k = 0; k < 4; k++) {
            const subAngle = Math.atan2(s.vy, s.vx) + (k - 1.5) * 0.85;
            const subSpeed = rand(1.8, 3.2);
            addSpark({
              x: s.x, y: s.y,
              vx: Math.cos(subAngle) * subSpeed,
              vy: Math.sin(subAngle) * subSpeed,
              color: subColor,
              decay: rand(0.024, 0.034),
              gravity: 0.06,
              friction: 0.96,
              size: 2.0,
              tailScale: 2.8,
              twinkle: true
            });
          }
          sparks.splice(i, 1);
          continue;
        }

        // Bụi lửa lách tách (crackle) ở cuối tia liễu rủ / cây cọ
        if (s.crackle && s.life < 0.34 && Math.random() < 0.18) {
          s.crackle = false;
          for (let k = 0; k < 3; k++) {
            const a = Math.random() * Math.PI * 2;
            addSpark({
              x: s.x, y: s.y,
              vx: Math.cos(a) * rand(0.8, 2.0),
              vy: Math.sin(a) * rand(0.8, 2.0),
              color: '#fff5cc',
              decay: rand(0.045, 0.07),
              gravity: 0.05,
              friction: 0.93,
              size: 1.5,
              tailScale: 1.8,
              core: false
            });
          }
        }

        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        let alpha = s.life;
        if (s.twinkle && s.life < 0.55) {
          alpha *= Math.random() < 0.35 ? 0.35 : 1;
        }

        const drawColor = s.tipColor && s.life < 0.45 ? s.tipColor : s.color;
        const tailX = s.x - (s.x - s.px) * s.tailScale;
        const tailY = s.y - (s.y - s.py) * s.tailScale;
        ctx.globalAlpha = alpha;
        drawLine(tailX, tailY, s.x, s.y, drawColor, s.size);

        // Lõi sáng giúp nổi bật trên cả nền sáng và nền tối
        if (s.core) {
          ctx.globalAlpha = alpha * 0.88;
          drawLine(
            s.x - (s.x - s.px) * 1.4,
            s.y - (s.y - s.py) * 1.4,
            s.x, s.y,
            '#fffdf2',
            Math.max(0.85, s.size * 0.45)
          );
        }
      }

      ctx.globalAlpha = 1;

      if (launching || rockets.length || sparks.length || flashes.length || rings.length) {
        requestAnimationFrame(frame);
      } else {
        window.removeEventListener('resize', resize);
        canvas.remove();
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