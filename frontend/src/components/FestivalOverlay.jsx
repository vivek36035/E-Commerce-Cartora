import { useEffect, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

const FESTIVAL_META = {
  christmas: {
    label: 'Christmas Special Deals',
    defaultTitle: 'Merry Christmas Mega Sale!',
    video: '/christmas-video-clean.webm?v=5',
    backdrop: '/christmas-hero.jpg',
    accent: '#ffd814',
  },
  diwali: {
    label: 'Diwali Festival of Lights',
    defaultTitle: 'Grand Diwali Mega Deals!',
    video: '/diwali-video-clean.webm?v=1',
    backdrop: null,
    accent: '#ff9900',
  },
  ganesh: {
    label: 'Ganesh Chaturthi Special',
    defaultTitle: 'Ganpati Bappa Morya Offers!',
    video: '/ganesh-video-clean.webm?v=1',
    backdrop: null,
    accent: '#fbbf24',
  },
  holi: {
    label: 'Holi Festival of Colors',
    defaultTitle: 'Colorful Holi Dhamaka Deals!',
    backdrop: null,
    accent: '#ec4899',
  },
};

const drawCrystalFlake = (ctx, x, y, size, rotation, alpha) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.lineWidth = Math.max(0.8, size * 0.14);
  ctx.lineCap = 'round';

  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -size * 0.58);
    ctx.lineTo(-size * 0.28, -size * 0.8);
    ctx.moveTo(0, -size * 0.58);
    ctx.lineTo(size * 0.28, -size * 0.8);
    ctx.stroke();

    ctx.rotate(Math.PI / 3);
  }
  ctx.restore();
};

const FESTIVAL_CACHE_KEY = 'cartora_festival_settings';

const readCachedFestival = () => {
  try {
    const raw = localStorage.getItem(FESTIVAL_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const FestivalOverlay = ({ onThemeChange }) => {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const { storeSettings } = useCart();
  const { showToast } = useToast();
  const cached = readCachedFestival();
  const [loaded, setLoaded] = useState(Boolean(cached));
  const [config, setConfig] = useState(() => ({
    theme: cached?.theme || 'none',
    title: cached?.title || '',
    coupon: cached?.coupon || '',
    discountPercent: Number(cached?.discountPercent) || 0,
    customFestivals: Array.isArray(cached?.customFestivals) ? cached.customFestivals : [],
  }));
  const [showDealBox, setShowDealBox] = useState(false);

  // Reuse single shared /api/settings fetch from CartContext (zero duplicate request!)
  useEffect(() => {
    if (!storeSettings) return;
    const nextConfig = {
      theme: storeSettings.festivalTheme || 'none',
      title: storeSettings.festivalTitle || '',
      coupon: storeSettings.festivalCoupon || '',
      discountPercent: Number(storeSettings.festivalDiscountPercent) || 0,
      customFestivals: Array.isArray(storeSettings.customFestivals)
        ? storeSettings.customFestivals
        : [],
    };
    setConfig(nextConfig);
    try {
      localStorage.setItem(FESTIVAL_CACHE_KEY, JSON.stringify(nextConfig));
    } catch {
      // ignore storage quota errors
    }
    onThemeChange?.(nextConfig.theme);
    setLoaded(true);
  }, [storeSettings, onThemeChange]);

  const activeTheme = config.theme;
  const customMatch = (config.customFestivals || []).find((f) => f.key === activeTheme);
  const isVideoUrl = (url = '') => /\.(mp4|webm|mov)(\?.*)?$/i.test(url);
  const meta = loaded
    ? FESTIVAL_META[activeTheme] ||
      (customMatch
        ? {
            label: `${customMatch.name} Special`,
            defaultTitle: `Happy ${customMatch.name}!`,
            video: isVideoUrl(customMatch.mediaUrl) ? customMatch.mediaUrl : null,
            backdrop:
              customMatch.mediaUrl && !isVideoUrl(customMatch.mediaUrl)
                ? customMatch.mediaUrl
                : null,
            accent: '#ffd814',
          }
        : null)
    : null;
  const isSimple = loaded && !meta;

  // Keep Hot Deal box synced directly to video.currentTime (never drifts or opens early!)
  useEffect(() => {
    if (!meta?.video) {
      setShowDealBox(Boolean(meta));
      return;
    }
    setShowDealBox(false);
    const video = videoRef.current;
    if (!video) return;

    const syncBoxWithVideo = () => {
      const t = video.currentTime || 0;
      if (t >= 10) {
        video.currentTime = 0;
        setShowDealBox(false);
        return;
      }
      // On Ganesh Chaturthi & Diwali show nicely in open space early; on Christmas wait for Santa's box at 5.7s
      const startTime = activeTheme === 'christmas' ? 5.7 : 1.2;
      const shouldShow = t >= startTime && t < 9.7;
      setShowDealBox((prev) => (prev !== shouldShow ? shouldShow : prev));
    };

    const handleEnded = () => setShowDealBox(false);

    video.addEventListener('timeupdate', syncBoxWithVideo);
    video.addEventListener('seeked', syncBoxWithVideo);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('timeupdate', syncBoxWithVideo);
      video.removeEventListener('seeked', syncBoxWithVideo);
      video.removeEventListener('ended', handleEnded);
    };
  }, [meta?.video, activeTheme]);

  useEffect(() => {
    if (!loaded || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || 420);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || 420;
    };
    window.addEventListener('resize', handleResize);

    let time = 0;

    // ─── SIMPLE (NO FESTIVAL): Modern luxury constellation network + glowing aurora orbs ───
    const nodes = Array.from({ length: 58 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 2.2 + 1.1,
      phase: Math.random() * Math.PI * 2,
      color: ['#38bdf8', '#ffd814', '#93c5fd', '#fbbf24'][Math.floor(Math.random() * 4)],
    }));

    const orbs = Array.from({ length: 5 }, (_, i) => ({
      x: (i + 0.5) * (width / 5),
      y: height * (0.25 + (i % 2) * 0.45),
      r: Math.random() * 110 + 120,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.16,
      phase: Math.random() * Math.PI * 2,
      color: i % 2 === 0 ? '56, 189, 248' : '245, 158, 11',
    }));

    // ─── CHRISTMAS: 3D snow depth + crystalline flakes + twinkling fairy lights + tree sparkles ───
    const snowFlakes = Array.from({ length: 115 }, (_, i) => {
      const layer = i % 3;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        layer,
        r:
          layer === 2
            ? Math.random() * 4.5 + 4.5
            : layer === 1
            ? Math.random() * 2.8 + 1.8
            : Math.random() * 1.5 + 0.7,
        vy:
          layer === 2
            ? Math.random() * 1.15 + 0.75
            : layer === 1
            ? Math.random() * 0.75 + 0.4
            : Math.random() * 0.45 + 0.2,
        vx: (Math.random() - 0.5) * 0.6,
        alpha:
          layer === 2
            ? Math.random() * 0.45 + 0.5
            : layer === 1
            ? Math.random() * 0.4 + 0.35
            : Math.random() * 0.3 + 0.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.015,
        phase: Math.random() * Math.PI * 2,
      };
    });

    // Subtle twinkling golden lights over the Christmas tree region on the right
    const treeSparkles = Array.from({ length: 28 }, () => ({
      rx: 0.68 + Math.random() * 0.24,
      ry: 0.14 + Math.random() * 0.68,
      r: Math.random() * 2.5 + 1.5,
      phase: Math.random() * Math.PI * 2,
      speed: 2 + Math.random() * 3.5,
      color: ['#fde68a', '#ffd814', '#fca5a5', '#fffbeb'][Math.floor(Math.random() * 4)],
    }));

    const fairyPalette = ['#fde68a', '#f87171', '#4ade80', '#7dd3fc', '#fbbf24'];
    const bulbCount = Math.max(14, Math.floor(width / 68));
    const bulbs = Array.from({ length: bulbCount }, (_, i) => ({
      t: i / Math.max(1, bulbCount - 1),
      color: fairyPalette[i % fairyPalette.length],
      phase: Math.random() * Math.PI * 2,
    }));

    // ─── DIWALI: real bursting fireworks + warm rising diya embers ───
    const fireworks = [];
    const embers = Array.from({ length: 55 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.5 + 0.8,
      vy: -(Math.random() * 1.1 + 0.4),
      vx: (Math.random() - 0.5) * 0.5,
      alpha: Math.random() * 0.6 + 0.3,
      phase: Math.random() * Math.PI * 2,
      hue: 35 + Math.random() * 22,
    }));
    let nextBurst = 0.6;

    const spawnFirework = () => {
      const cx = width * (0.15 + Math.random() * 0.7);
      const cy = height * (0.16 + Math.random() * 0.42);
      const palette = ['#ffd814', '#ff9900', '#ff4d6d', '#38bdf8', '#fde047'];
      const color = palette[Math.floor(Math.random() * palette.length)];
      const sparkCount = 34;
      for (let i = 0; i < sparkCount; i++) {
        const angle = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.15;
        const speed = Math.random() * 2.6 + 1.1;
        fireworks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: Math.random() * 0.015 + 0.012,
          r: Math.random() * 2 + 1.2,
          color,
        });
      }
    };

    // ─── GANESH CHATURTHI: drifting saffron/marigold/rose petals ───
    const petals = Array.from({ length: 48 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 6 + 5,
      vy: Math.random() * 0.9 + 0.45,
      vx: (Math.random() - 0.5) * 0.7,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.04,
      phase: Math.random() * Math.PI * 2,
      color: ['#f97316', '#fbbf24', '#fb923c', '#f43f5e', '#facc15'][
        Math.floor(Math.random() * 5)
      ],
      alpha: Math.random() * 0.45 + 0.45,
    }));

    // ─── HOLI: blooming translucent gulal powder clouds ───
    const clouds = Array.from({ length: 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 55 + 32,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.25,
      phase: Math.random() * Math.PI * 2,
      color: ['236,72,153', '56,189,248', '250,204,21', '74,222,128', '249,115,22'][
        Math.floor(Math.random() * 5)
      ],
    }));

    // ─── CUSTOM FESTIVALS: floating glowing sky lanterns + golden confetti + toran lights ───
    const lanterns = Array.from({ length: 11 }, (_, i) => ({
      x: (i + 0.5) * (width / 11) + (Math.random() - 0.5) * 60,
      y: Math.random() * height,
      scale: 0.55 + Math.random() * 0.65,
      vy: -(0.38 + Math.random() * 0.42),
      sway: 0.4 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      hue: [28, 36, 44, 18][i % 4],
    }));

    const confetti = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      w: Math.random() * 6 + 4,
      h: Math.random() * 3 + 2,
      vy: 0.55 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.06,
      flip: Math.random() * Math.PI * 2,
      vflip: 0.04 + Math.random() * 0.05,
      color: ['#ffd814', '#f97316', '#f43f5e', '#fde68a', '#fb923c', '#34d399'][
        Math.floor(Math.random() * 6)
      ],
    }));

    const toranPalette = ['#ffd814', '#fb923c', '#f43f5e', '#4ade80', '#fde047'];
    const toranCount = Math.max(12, Math.floor(width / 82));
    const toranBulbs = Array.from({ length: toranCount }, (_, i) => ({
      t: i / Math.max(1, toranCount - 1),
      color: toranPalette[i % toranPalette.length],
      phase: Math.random() * Math.PI * 2,
    }));

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      if (isSimple) {
        // Drifting luxury aurora glow orbs
        for (const o of orbs) {
          o.x += o.vx + Math.sin(time * 0.4 + o.phase) * 0.2;
          o.y += o.vy + Math.cos(time * 0.35 + o.phase) * 0.15;
          if (o.x < -o.r) o.x = width + o.r;
          if (o.x > width + o.r) o.x = -o.r;
          if (o.y < -o.r) o.y = height + o.r;
          if (o.y > height + o.r) o.y = -o.r;
          const pulse = 0.88 + 0.12 * Math.sin(time * 0.8 + o.phase);
          const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * pulse);
          grad.addColorStop(0, `rgba(${o.color}, 0.16)`);
          grad.addColorStop(1, `rgba(${o.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r * pulse, 0, Math.PI * 2);
          ctx.fill();
        }

        // Update nodes
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }

        // Connecting constellation lines
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const dx = nodes[i].x - nodes[j].x;
            const dy = nodes[i].y - nodes[j].y;
            const dist = Math.hypot(dx, dy);
            if (dist < 135) {
              const alpha = (1 - dist / 135) * 0.28;
              ctx.strokeStyle = `rgba(147, 197, 253, ${alpha})`;
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(nodes[i].x, nodes[i].y);
              ctx.lineTo(nodes[j].x, nodes[j].y);
              ctx.stroke();
            }
          }
        }

        // Glowing particle dots
        for (const n of nodes) {
          const glow = 0.6 + 0.4 * Math.sin(time * 2.4 + n.phase);
          const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 4.5);
          halo.addColorStop(0, n.color);
          halo.addColorStop(0.35, n.color + '55');
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = glow;
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (activeTheme === 'christmas') {
        // Twinkling fairy string lights along top edge
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.2;
        bulbs.forEach((b, idx) => {
          const bx = b.t * width;
          const sag = Math.sin(b.t * Math.PI * 4) * 10 + 16;
          if (idx === 0) ctx.moveTo(bx, sag);
          else ctx.lineTo(bx, sag);
        });
        ctx.stroke();

        bulbs.forEach((b) => {
          const bx = b.t * width;
          const by = Math.sin(b.t * Math.PI * 4) * 10 + 16;
          const glow = 0.55 + 0.45 * Math.sin(time * 2.6 + b.phase);
          const halo = ctx.createRadialGradient(bx, by, 0, bx, by, 14);
          halo.addColorStop(0, b.color);
          halo.addColorStop(0.35, b.color + '88');
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = glow;
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(bx, by, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        // Living twinkle sparkles on the Christmas tree lights
        for (const s of treeSparkles) {
          const sx = s.rx * width;
          const sy = s.ry * height;
          const pulse = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(time * s.speed + s.phase), 2);
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 5);
          grad.addColorStop(0, s.color);
          grad.addColorStop(0.4, s.color + '66');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = pulse;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 3D depth snowfall + rotating 6-pointed ice crystals
        for (const f of snowFlakes) {
          f.x += f.vx + Math.sin(time * 0.9 + f.phase) * (f.layer === 2 ? 0.6 : 0.25);
          f.y += f.vy;
          f.rot += f.vrot;

          if (f.y > height + 12) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x < -12) f.x = width + 12;
          if (f.x > width + 12) f.x = -12;

          if (f.layer === 2) {
            drawCrystalFlake(ctx, f.x, f.y, f.r, f.rot, f.alpha);
          } else {
            const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
            grad.addColorStop(0, `rgba(255,255,255,${f.alpha})`);
            grad.addColorStop(0.5, `rgba(219,234,254,${f.alpha * 0.45})`);
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (activeTheme === 'diwali') {
        nextBurst -= 0.016;
        if (nextBurst <= 0) {
          spawnFirework();
          nextBurst = 0.9 + Math.random() * 1.1;
        }

        for (let i = fireworks.length - 1; i >= 0; i--) {
          const s = fireworks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.025;
          s.vx *= 0.985;
          s.life -= s.decay;
          if (s.life <= 0) {
            fireworks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = s.life;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (const p of embers) {
          p.x += p.vx + Math.sin(time + p.phase) * 0.3;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          const twinkle = 0.7 + 0.3 * Math.sin(time * 4 + p.phase);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
          grad.addColorStop(0, `hsla(${p.hue}, 100%, 75%, ${p.alpha * twinkle})`);
          grad.addColorStop(1, 'rgba(255,160,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (activeTheme === 'ganesh') {
        for (const p of petals) {
          p.x += p.vx + Math.sin(time + p.phase) * 0.55;
          p.y += p.vy;
          p.rot += p.vrot;
          if (p.y > height + 15) {
            p.y = -15;
            p.x = Math.random() * width;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (activeTheme === 'holi') {
        for (const c of clouds) {
          c.x += c.vx + Math.sin(time * 0.5 + c.phase) * 0.25;
          c.y += c.vy;
          if (c.x < -c.r) c.x = width + c.r;
          if (c.x > width + c.r) c.x = -c.r;
          if (c.y < -c.r) c.y = height + c.r;
          if (c.y > height + c.r) c.y = -c.r;
          const pulse = 0.85 + 0.15 * Math.sin(time + c.phase);
          const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * pulse);
          grad.addColorStop(0, `rgba(${c.color}, 0.24)`);
          grad.addColorStop(1, `rgba(${c.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (customMatch) {
        // 1. Graceful diagonal golden shimmer wave sweeping slowly across the banner
        const sweepX = ((time * 0.14) % 1.8 - 0.4) * width;
        const sheen = ctx.createLinearGradient(sweepX - 180, 0, sweepX + 180, height * 0.7);
        sheen.addColorStop(0, 'rgba(255, 216, 20, 0)');
        sheen.addColorStop(0.5, 'rgba(255, 224, 130, 0.12)');
        sheen.addColorStop(1, 'rgba(255, 216, 20, 0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, width, height);

        // 2. Floating glowing sky lanterns (Akash Diya / Kandeel) rising with soft sway
        for (const l of lanterns) {
          l.y += l.vy;
          l.x += Math.sin(time * l.sway + l.phase) * 0.45;
          if (l.y < -70) {
            l.y = height + 50;
            l.x = Math.random() * width;
          }
          const lw = 20 * l.scale;
          const lh = 28 * l.scale;
          const flicker = 0.85 + 0.15 * Math.sin(time * 5.2 + l.phase);

          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.rotate(Math.sin(time * l.sway + l.phase) * 0.08);

          // Soft ambient lantern halo
          const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, lh * 1.9);
          halo.addColorStop(0, `hsla(${l.hue}, 100%, 72%, ${0.34 * flicker})`);
          halo.addColorStop(1, 'rgba(255, 160, 0, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, lh * 1.9, 0, Math.PI * 2);
          ctx.fill();

          // Glowing paper lantern body
          const body = ctx.createLinearGradient(0, -lh / 2, 0, lh / 2);
          body.addColorStop(0, `hsla(${l.hue + 14}, 100%, 62%, 0.78)`);
          body.addColorStop(0.55, `hsla(${l.hue}, 100%, 54%, 0.85)`);
          body.addColorStop(1, `hsla(${l.hue + 22}, 100%, 84%, ${0.95 * flicker})`);
          ctx.fillStyle = body;
          ctx.beginPath();
          ctx.moveTo(-lw * 0.38, -lh / 2);
          ctx.quadraticCurveTo(-lw * 0.65, 0, -lw * 0.32, lh / 2);
          ctx.lineTo(lw * 0.32, lh / 2);
          ctx.quadraticCurveTo(lw * 0.65, 0, lw * 0.38, -lh / 2);
          ctx.closePath();
          ctx.fill();

          // Bright inner flame core
          ctx.fillStyle = `rgba(255, 251, 235, ${0.9 * flicker})`;
          ctx.beginPath();
          ctx.arc(0, lh * 0.16, lw * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 3. Drifting saffron, marigold & rose petals
        for (const p of petals) {
          p.x += p.vx + Math.sin(time * 0.9 + p.phase) * 0.55;
          p.y += p.vy * 0.78;
          p.rot += p.vrot;
          if (p.y > height + 15) {
            p.y = -15;
            p.x = Math.random() * width;
          }
          if (p.x < -15) p.x = width + 15;
          if (p.x > width + 15) p.x = -15;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha * 0.9;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 4. Fluttering 3D-tumbling metallic festive confetti
        for (const c of confetti) {
          c.x += c.vx + Math.sin(time * 1.3 + c.flip) * 0.35;
          c.y += c.vy;
          c.rot += c.vrot;
          c.flip += c.vflip;
          if (c.y > height + 12) {
            c.y = -12;
            c.x = Math.random() * width;
          }
          const scaleY = Math.cos(c.flip);
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.scale(1, Math.max(0.18, Math.abs(scaleY)));
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }

        // 5. Rising warm golden bokeh fairy dust
        for (const e of embers) {
          e.x += e.vx * 0.6 + Math.sin(time * 0.8 + e.phase) * 0.35;
          e.y += e.vy * 0.65;
          if (e.y < -12) {
            e.y = height + 12;
            e.x = Math.random() * width;
          }
          const twinkle = 0.55 + 0.45 * Math.sin(time * 3 + e.phase);
          const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 3.6);
          grad.addColorStop(0, `hsla(${e.hue}, 100%, 80%, ${e.alpha * twinkle * 0.85})`);
          grad.addColorStop(1, 'rgba(255,190,40,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 3.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // 6. Draped top festive string lights / glowing toran garland
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 216, 120, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const t = i / 48;
          const x = t * width;
          const swag = Math.sin(t * Math.PI * 4);
          const y = 8 + Math.abs(swag) * 20;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        for (const b of toranBulbs) {
          const x = b.t * width;
          const y = 8 + Math.abs(Math.sin(b.t * Math.PI * 4)) * 20;
          const glow = 0.6 + 0.4 * Math.sin(time * 3.4 + b.phase);
          const g = ctx.createRadialGradient(x, y, 0, x, y, 13 * glow);
          g.addColorStop(0, b.color);
          g.addColorStop(1, 'rgba(255, 216, 20, 0)');
          ctx.globalAlpha = 0.85 * glow;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, 13 * glow, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    // Auto-pause animation when scrolled off-screen or tab is hidden (0% CPU/GPU lag while scrolling!)
    let isVisible = true;
    let isRunning = false;

    const startLoop = () => {
      if (!isRunning && isVisible && !document.hidden) {
        isRunning = true;
        draw();
      }
    };

    const stopLoop = () => {
      isRunning = false;
      cancelAnimationFrame(rafId);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          startLoop();
          videoRef.current?.play().catch(() => {});
        } else {
          stopLoop();
          videoRef.current?.pause();
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const handleVisibility = () => {
      if (document.hidden) {
        stopLoop();
        videoRef.current?.pause();
      } else if (isVisible) {
        startLoop();
        videoRef.current?.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    startLoop();

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', handleResize);
    };
  }, [activeTheme, meta, isSimple]);

  const handleCopyCoupon = () => {
    if (!config.coupon) return;
    navigator.clipboard?.writeText(config.coupon);
    showToast(`Coupon "${config.coupon}" copied!`);
  };

  if (!loaded) {
    return null;
  }

  if (!meta) {
    return (
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
        aria-hidden="true"
      />
    );
  }

  return (
    <>
      {/* Single seamless edge-to-edge watermark-free video — ZERO space on left or right */}
      {meta.video ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-[1] bg-[#070b14]">
          <video
            ref={videoRef}
            src={meta.video}
            poster={meta.backdrop || undefined}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover object-center"
          />
          <div
            className={`absolute inset-0 ${
              activeTheme === 'ganesh'
                ? 'bg-gradient-to-l from-[#070b14]/40 via-transparent to-transparent'
                : 'bg-gradient-to-r from-[#070b14]/55 via-transparent to-transparent'
            }`}
          />
        </div>
      ) : meta.backdrop ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-[1] bg-[#070b14]">
          <img
            src={meta.backdrop}
            alt={meta.label}
            className="w-full h-full object-cover object-center animate-banner-kenburns"
          />
          <div
            className={`absolute inset-0 ${
              activeTheme === 'ganesh'
                ? 'bg-gradient-to-l from-[#070b14]/40 via-transparent to-transparent'
                : 'bg-gradient-to-r from-[#070b14]/55 via-transparent to-transparent'
            }`}
          />
        </div>
      ) : null}

      {/* Living GPU particle & twinkling lights canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
        aria-hidden="true"
      />

      {/* Ganesh Chaturthi upper-right Cartora wishes badge (sits cleanly above the video's golden text) */}
      {activeTheme === 'ganesh' && (
        <div className="hidden md:flex pointer-events-none absolute top-7 lg:top-10 right-8 lg:right-16 xl:right-24 z-20 flex-col items-end gap-2 animate-float">
          <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-[#070b14]/82 border border-[#febd69]/75 shadow-[0_0_24px_rgba(254,189,105,0.3)] text-xs font-extrabold uppercase tracking-widest text-[#febd69]">
            From Cartora · Warm Festive Wishes
          </span>
          <span className="px-3.5 py-1 rounded-full bg-[#070b14]/70 border border-white/15 text-[11px] font-medium text-[#fef3c7] shadow">
            May Bappa bless you with joy, peace &amp; prosperity
          </span>
        </div>
      )}

      {/* Hot Deal & Coupon Spotlight — placed in open video space per festival */}
      {showDealBox && (
        <div
          className={`pointer-events-none hidden md:flex absolute inset-0 z-20 px-4 ${
            activeTheme === 'ganesh'
              ? 'items-end justify-end pb-6 lg:pb-8 lg:pr-14 xl:pr-20'
              : activeTheme === 'diwali'
              ? 'items-start justify-center pt-12 lg:pt-16 lg:pr-56 xl:pr-64'
              : activeTheme === 'christmas'
              ? 'items-start justify-center pt-12 lg:pt-16'
              : 'items-start justify-center pt-12 lg:pt-16 lg:pr-52 xl:pr-64'
          }`}
        >
          <div
            key={`${activeTheme}-${config.title}-${config.coupon}-${config.discountPercent}-open`}
            className={`animate-deal-zoom pointer-events-auto text-center rounded-3xl bg-[#070b14]/90 border-2 border-[#ffd814] shadow-[0_0_50px_rgba(255,216,20,0.45)] w-full ${
              activeTheme === 'ganesh' ? 'max-w-xs px-5 py-3' : 'max-w-sm px-6 py-4'
            }`}
          >
            <div className="inline-flex items-center text-[11px] font-bold uppercase tracking-widest text-[#febd69] mb-1.5">
              {meta.label}
            </div>
            {config.discountPercent > 0 && (
              <div className="my-1.5">
                <span className="inline-block px-4 py-1 rounded-full bg-red-600 text-white text-sm font-black tracking-wider shadow-lg uppercase">
                  Up to {config.discountPercent}% OFF
                </span>
              </div>
            )}
            <h2 className="text-2xl font-extrabold tracking-tight text-white leading-snug drop-shadow mt-1">
              {config.title || meta.defaultTitle}
            </h2>
            {config.coupon && (
              <button
                type="button"
                onClick={handleCopyCoupon}
                title="Click to copy coupon code"
                className="animate-coupon-glow mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#131921] text-xs font-extrabold tracking-wider uppercase"
              >
                <span>Use Code: {config.coupon}</span>
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Compact badge for mobile screens — anchored cleanly at bottom-right so it never covers hero text */}
      <div className="md:hidden absolute bottom-3 right-3 z-20 flex flex-col items-end gap-1 max-w-[65%]">
        {config.discountPercent > 0 && (
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black tracking-wide uppercase shadow">
            Up to {config.discountPercent}% OFF
          </span>
        )}
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#070b14]/88 border border-[#ffd814]/60 text-[10px] font-bold uppercase tracking-wide text-[#febd69] truncate max-w-full">
          <span className="truncate">{config.title || meta.defaultTitle}</span>
        </span>
        {config.coupon && (
          <button
            type="button"
            onClick={handleCopyCoupon}
            className="animate-coupon-glow inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ffd814] text-[#131921] text-[10px] font-extrabold tracking-wider uppercase"
          >
            CODE: {config.coupon}
            <Copy className="h-2.5 w-2.5" />
          </button>
        )}
      </div>
    </>
  );
};

export default FestivalOverlay;
