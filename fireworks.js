/* Hiệu ứng pháo hoa nâng cấp & Chữ "CHÚC MỪNG NĂM MỚI" bằng hạt pháo hoa */
(function () {
  // ===== CẤU HÌNH =====
  const START = new Date(2026, 11, 31);      // 31/12/2026 (tháng tính từ 0)
  const END = new Date(2027, 0, 4);          // tự tắt từ 0h ngày 04/01/2027
  const DURATION = 20;                       // số giây bắn mỗi lần tải trang
  const TEXT_MESSAGE = 'CHÚC MỪNG NĂM MỚI';  // chữ tạo bằng hiệu ứng pháo hoa
  const TEXT_TIMES = [1.8, 12.2];            // thời điểm (giây) bắn quả pháo chữ
  const MAX_SPARKS = 1400;                   // giới hạn số tia pháo thường để luôn mượt

  // Bảng màu lễ hội (đỏ, vàng kim, cam, hồng đào, xanh ngọc, lam sáng, tím)
  const COLORS = [
    '#ff3d3d', '#ffb300', '#ffd54f', '#ff7043',
    '#ec407a', '#26c6da', '#42a5f5', '#ab47bc', '#66bb6a'
  ];
  const GOLD_COLORS = ['#fff5cc', '#ffd54f', '#ffb300', '#f58220'];
  const TEXT_COLORS = ['#ffd54f', '#ffb300', '#ff5252', '#ffe082', '#ff8a65'];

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
    const textSparks = [];
    const flashes = [];
    const rings = [];
    const textFired = TEXT_TIMES.map(() => false);
    const startTime = performance.now();
    let last = startTime;
    let nextLaunch = startTime;

    const rand = (min, max) => min + Math.random() * (max - min);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const pickOther = (color) => pick(COLORS.filter((c) => c !== color)) || '#ffd54f';

    // Lấy mẫu pixel từ văn bản để biến chữ thành các điểm pháo hoa
    function sampleTextPoints(text, centerX, centerY) {
      const isMobile = w < 700;
      const lines = isMobile && text.split(' ').length > 2
        ? ['CHÚC MỪNG', 'NĂM MỚI']
        : [text];

      const off = document.createElement('canvas');
      const octx = off.getContext('2d');
      const maxWidth = w * (isMobile ? 0.9 : 0.82);

      let fontSize = isMobile ? Math.min(w * 0.11, 48) : Math.min(w * 0.068, 76);
      octx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`;

      const widest = Math.max(...lines.map((line) => octx.measureText(line).width));
      if (widest > maxWidth && widest > 0) {
        fontSize = Math.floor(fontSize * (maxWidth / widest));
      }

      const lineHeight = fontSize * 1.24;
      const pad = 20;
      off.width = Math.ceil(Math.max(w * 0.92, 240));
      off.height = Math.ceil(lines.length * lineHeight + pad * 2);

      octx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#ffffff';

      lines.forEach((line, idx) => {
        const ly = pad + lineHeight * (idx + 0.5);
        octx.fillText(line, off.width / 2, ly);
      });

      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = isMobile ? 4 : Math.max(4, Math.round(fontSize / 13));
      const pts = [];

      for (let py = 0; py < off.height; py += step) {
        for (let px = 0; px < off.width; px += step) {
          if (img[(py * off.width + px) * 4 + 3] > 140) {
            pts.push({
              x: centerX + (px - off.width / 2),
              y: centerY + (py - off.height / 2)
            });
          }
        }
      }

      // Giới hạn số hạt chữ để mượt trên mọi thiết bị mà vẫn sắc nét
      const maxPts = isMobile ? 520 : 900;
      if (pts.length > maxPts) {
        const stride = pts.length / maxPts;
        const sampled = [];
        for (let i = 0; i < maxPts; i++) {
          sampled.push(pts[Math.floor(i * stride)]);
        }
        return sampled;
      }
      return pts;
    }

    function explodeText(x, y) {
      const pts = sampleTextPoints(TEXT_MESSAGE, x, y);
      const isMobile = w < 700;

      // Chớp sáng vàng ấm lớn tại tâm nổ chữ
      flashes.push({
        x, y,
        color: '#ffd54f',
        radius: isMobile ? 90 : 150,
        life: 0.85
      });
      rings.push({
        x, y,
        color: '#ffd54f',
        radius: 10,
        maxRadius: isMobile ? 95 : 170,
        life: 0.72
      });

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const angle = Math.atan2(p.y - y, p.x - x) + rand(-0.25, 0.25);
        const burst = rand(1.5, 4.2);
        const color = pick(TEXT_COLORS);

        textSparks.push({
          x,
          y,
          vx: Math.cos(angle) * burst,
          vy: Math.sin(angle) * burst,
          tx: p.x,
          ty: p.y,
          color,
          phase: 'gather',    // gather -> hold -> fall
          timer: 0,
          holdTime: rand(2.9, 3.6) * 1000,
          life: 1,
          size: isMobile ? rand(1.8, 2.5) : rand(2.1, 3.0),
          decay: rand(0.008, 0.014),
          gravity: rand(0.03, 0.065),
          twinkleOffset: Math.random() * Math.PI * 2
        });
      }
    }

    function launchTextRocket() {
      rockets.push({
        x: w * 0.5,
        y: h + 12,
        vx: 0,
        vy: -h / 50,
        targetY: h * (w < 700 ? 0.28 : 0.29),
        color: '#ffd54f',
        pattern: 'text',
        trail: []
      });
    }

    function launch(isFinale, forcedX) {
      const startX = forcedX !== undefined ? forcedX : w * rand(0.08, 0.92);
      const patternPool = [
        'chrysanthemum', 'peony', 'willow', 'ring', 'crossette', 'heart'
      ];
      const pattern = isFinale
        ? pick(['chrysanthemum', 'peony', 'willow', 'crossette'])
        : pick(patternPool);
      const color = pattern === 'willow'
        ? pick(GOLD_COLORS)
        : (pattern === 'heart' ? pick(['#ff3d57', '#ec407a', '#ff7043']) : pick(COLORS));

      rockets.push({
        x: startX,
        y: h + 10,
        vx: rand(-1.3, 1.3),
        vy: -rand(h / 70, h / 52),
        targetY: h * rand(0.11, isFinale ? 0.5 : 0.43),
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
        tailScale: opts.tailScale ?? 3.4,
        twinkle: opts.twinkle ?? false,
        core: opts.core ?? true,
        splitAt: opts.splitAt ?? 0,
        hasSplit: false
      });
    }

    function explode(x, y, color, pattern) {
      if (pattern === 'text') {
        explodeText(x, y);
        return;
      }

      const isMobile = w < 600;
      const secondary = pickOther(color);

      // Chớp sáng mềm tại tâm nổ
      flashes.push({
        x, y, color,
        radius: isMobile ? 48 : 82,
        life: 0.72
      });

      // Vòng sóng xung kích lan tỏa
      rings.push({
        x, y, color,
        radius: 6,
        maxRadius: isMobile ? 48 : 84,
        life: 0.65
      });

      if (pattern === 'chrysanthemum') {
        const count = isMobile ? 54 : 96;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + rand(-0.035, 0.035);
          const speed = rand(2.6, isMobile ? 5.8 : 8.2);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            tipColor: Math.random() < 0.45 ? secondary : null,
            decay: rand(0.011, 0.016),
            gravity: 0.052,
            friction: 0.976,
            size: rand(2.0, 3.2),
            tailScale: 4.0,
            twinkle: Math.random() < 0.35
          });
        }
      } else if (pattern === 'peony') {
        const outer = isMobile ? 46 : 84;
        const inner = isMobile ? 24 : 42;
        for (let i = 0; i < outer; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = rand(3.5, isMobile ? 6.0 : 8.0);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            decay: rand(0.012, 0.017),
            gravity: 0.058,
            friction: 0.969,
            size: rand(2.1, 3.1),
            twinkle: Math.random() < 0.3
          });
        }
        for (let i = 0; i < inner; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = rand(1.4, isMobile ? 3.2 : 4.4);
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
        const count = isMobile ? 44 : 78;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = rand(1.8, isMobile ? 4.6 : 6.6);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.9,
            color: pick(GOLD_COLORS),
            decay: rand(0.0068, 0.011),
            gravity: 0.09,
            friction: 0.982,
            size: rand(1.9, 2.9),
            tailScale: 4.8,
            twinkle: true
          });
        }
      } else if (pattern === 'crossette') {
        const count = isMobile ? 14 : 22;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
          const speed = rand(3.6, isMobile ? 5.6 : 7.4);
          addSpark({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            tipColor: secondary,
            decay: rand(0.015, 0.02),
            gravity: 0.055,
            friction: 0.974,
            size: 3.1,
            tailScale: 3.8,
            splitAt: rand(0.48, 0.62)
          });
        }
      } else if (pattern === 'heart') {
        const count = isMobile ? 38 : 60;
        const scale = isMobile ? 0.24 : 0.36;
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
            gravity: 0.028,
            friction: 0.968,
            size: 2.7,
            tailScale: 2.8,
            twinkle: Math.random() < 0.4
          });
        }
      } else {
        // Vòng sao đôi (ring)
        const count = isMobile ? 36 : 60;
        const speedOuter = isMobile ? 4.8 : 6.8;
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
            size: 2.9,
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
            size: 2.3,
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
      const ms = Math.min(time - last, 50);
      const dt = Math.min(ms / 16.67, 3); // tốc độ đều trên mọi màn hình
      last = time;
      const elapsed = time - startTime;
      const totalMs = DURATION * 1000;
      const launching = elapsed < totalMs;
      const isFinale = launching && elapsed > totalMs - 4000;

      // Bắn quả pháo tạo chữ "CHÚC MỪNG NĂM MỚI" đúng thời điểm
      TEXT_TIMES.forEach((sec, idx) => {
        if (!textFired[idx] && elapsed >= sec * 1000 && sec < DURATION - 1) {
          textFired[idx] = true;
          launchTextRocket();
        }
      });

      if (launching && time >= nextLaunch) {
        if (isFinale) {
          const salvo = Math.random() < 0.55 ? 3 : 2;
          for (let k = 0; k < salvo; k++) {
            const slotX = w * (0.12 + (k + Math.random() * 0.65) * (0.76 / salvo));
            launch(true, slotX);
          }
          nextLaunch = time + rand(280, 460);
        } else {
          const salvo = Math.random() < 0.38 ? 2 : 1;
          for (let k = 0; k < salvo; k++) launch(false);
          nextLaunch = time + rand(380, 720);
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
        ctx.globalAlpha = f.life * 0.45;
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

        const isTextRocket = r.pattern === 'text';
        for (let t = 1; t < r.trail.length; t++) {
          const ratio = t / r.trail.length;
          ctx.globalAlpha = ratio * (isTextRocket ? 0.9 : 0.75);
          drawLine(
            r.trail[t - 1].x, r.trail[t - 1].y,
            r.trail[t].x, r.trail[t].y,
            '#ffd54f',
            (isTextRocket ? 1.8 : 1.1) + ratio * (isTextRocket ? 2.6 : 2.0)
          );
        }

        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath();
        ctx.arc(r.x, r.y, isTextRocket ? 3.8 : 2.9, 0, Math.PI * 2);
        ctx.fill();

        if (Math.random() < (isTextRocket ? 0.8 : 0.5)) {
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

      // Vẽ các tia pháo hoa thường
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

      // Vẽ các hạt pháo hoa ghép thành chữ "CHÚC MỪNG NĂM MỚI"
      for (let i = textSparks.length - 1; i >= 0; i--) {
        const p = textSparks[i];
        p.timer += ms;

        if (p.phase === 'gather') {
          const dx = p.tx - p.x;
          const dy = p.ty - p.y;
          p.vx = p.vx * Math.pow(0.84, dt) + dx * 0.085 * dt;
          p.vy = p.vy * Math.pow(0.84, dt) + dy * 0.085 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (Math.hypot(dx, dy) < 1.8 && Math.hypot(p.vx, p.vy) < 0.8) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
            p.phase = 'hold';
            p.timer = 0;
          }
        } else if (p.phase === 'hold') {
          // Rung nhẹ và lấp lánh như tia pháo đang cháy
          p.x = p.tx + Math.sin(time * 0.008 + p.twinkleOffset) * 0.45;
          p.y = p.ty + Math.cos(time * 0.009 + p.twinkleOffset) * 0.45;

          // Rơi vài bụi lửa nhỏ từ nét chữ
          if (Math.random() < 0.0035) {
            addSpark({
              x: p.x, y: p.y,
              vx: rand(-0.25, 0.25),
              vy: rand(0.2, 0.8),
              color: p.color,
              decay: rand(0.03, 0.055),
              gravity: 0.035,
              friction: 0.96,
              size: 1.2,
              tailScale: 2.0,
              core: false
            });
          }

          if (p.timer >= p.holdTime) {
            p.phase = 'fall';
            p.vx = rand(-0.65, 0.65);
            p.vy = rand(-0.4, 0.5);
          }
        } else {
          p.vx *= Math.pow(0.97, dt);
          p.vy = p.vy * Math.pow(0.97, dt) + p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= p.decay * dt;
          if (p.life <= 0) {
            textSparks.splice(i, 1);
            continue;
          }
        }

        const pulse = p.phase === 'hold'
          ? 0.78 + 0.22 * Math.sin(time * 0.015 + p.twinkleOffset)
          : 1;
        const alpha = p.life * pulse;

        // Vòng viền đậm nhẹ giúp hạt chữ rõ trên cả nền sáng và nền tối
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = '#4a0c0c';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Hào quang màu pháo hoa
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        // Lõi sáng trắng vàng
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = '#fffdf0';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.7, p.size * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (
        launching ||
        rockets.length ||
        sparks.length ||
        textSparks.length ||
        flashes.length ||
        rings.length
      ) {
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