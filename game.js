(() => {
  const area = document.querySelector('#playArea');
  const scene = document.querySelector('#orangeScene');
  const startButton = document.querySelector('#startButton');
  const buttonLabel = document.querySelector('#buttonLabel');
  const statusText = document.querySelector('#statusText');
  const lengthValue = document.querySelector('#lengthValue');
  const meterFill = document.querySelector('#meterFill');
  const meterCaption = document.querySelector('#meterCaption');
  const bestValue = document.querySelector('#bestValue');
  const shareButton = document.querySelector('#shareButton');
  const gestureHint = document.querySelector('#gestureHint');
  const guidePath = document.querySelector('#guidePath');
  const peelStrip = document.querySelector('#peelStrip');
  const peelHighlight = document.querySelector('#peelHighlight');
  const pathStart = document.querySelector('#pathStart');
  const routeDot = document.querySelector('#routeDot');
  const exposedArea = document.querySelector('#exposedArea');
  const tearMark = document.querySelector('#tearMark');
  const soundToggle = document.querySelector('#soundToggle');
  const toast = document.querySelector('#toast');

  const routeHeight = 238;
  let state = 'idle';
  let progress = 0;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let previousX = 0;
  let routeBaseX = 180;
  let routeBaseY = 86;
  let travelRequired = 0;
  let routeKnots = [];
  let orangeLength = 55;
  let maxSpeed = 1.15;
  let previousY = 0;
  let previousTime = 0;
  let soundOn = false;
  let toastTimer;
  let audioContext;
  let longest = Number(localStorage.getItem('orange-peel-best') || 0);
  bestValue.textContent = longest ? `${longest} cm` : '—';

  function setState(next, message) {
    state = next;
    area.dataset.state = next;
    if (message) statusText.textContent = message;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function renderRoute(anchorX = routeBaseX, anchorY = routeBaseY) {
    routeBaseX = anchorX;
    routeBaseY = anchorY;
    const points = routeKnots.map(knot => ({
      x: routeBaseX + knot.offset,
      y: routeBaseY + routeHeight * knot.p
    }));
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      const dy = b.y - a.y;
      d += ` C ${a.x} ${a.y + dy / 3}, ${b.x} ${b.y - dy / 3}, ${b.x} ${b.y}`;
    }
    guidePath.setAttribute('d', d);
    peelStrip.setAttribute('d', d);
    peelHighlight.setAttribute('d', d);
    pathStart.setAttribute('cx', String(routeBaseX));
    pathStart.setAttribute('cy', String(routeBaseY));
    updateRouteDot(0);
  }

  function createRoute() {
    const amplitude = 31 + Math.min(17, longest * .24);
    const stops = [0, .16, .34, .52, .7, .86, 1];
    let direction = Math.random() < .5 ? -1 : 1;
    routeKnots = stops.map((p, index) => {
      let offset = 0;
      if (index > 0 && index < stops.length - 1) {
        offset = direction * randomBetween(amplitude * .64, amplitude);
        direction *= -1;
      }
      return { p, offset };
    });
    renderRoute(180, 86);
  }

  function routeOffsetAt(value) {
    const p = Math.max(0, Math.min(1, value));
    let i = 0;
    while (i < routeKnots.length - 2 && p > routeKnots[i + 1].p) i += 1;
    const a = routeKnots[i];
    const b = routeKnots[i + 1];
    const t = (p - a.p) / (b.p - a.p);
    const eased = t * t * (3 - 2 * t);
    return a.offset + (b.offset - a.offset) * eased;
  }

  function updateRouteDot(value) {
    const p = Math.max(0, Math.min(1, value));
    routeDot.setAttribute('cx', String(routeBaseX + routeOffsetAt(p)));
    routeDot.setAttribute('cy', String(routeBaseY + routeHeight * p));
    routeDot.setAttribute('opacity', state === 'active' ? '1' : '0');
  }

  function updateScore() {
    const percent = Math.min(100, Math.round(progress * 100));
    const centimeters = Math.round(progress * orangeLength);
    lengthValue.innerHTML = `${centimeters}<span> cm</span>`;
    meterFill.style.width = `${percent}%`;
    meterCaption.textContent = `完整度 ${percent}%`;
    const stripLength = peelStrip.getTotalLength();
    peelStrip.style.strokeDasharray = `${stripLength} ${stripLength}`;
    peelHighlight.style.strokeDasharray = `${stripLength} ${stripLength}`;
    peelStrip.style.strokeDashoffset = `${stripLength * (1 - progress)}`;
    peelHighlight.style.strokeDashoffset = `${stripLength * (1 - progress)}`;
    const bottom = 95 + progress * 178;
    exposedArea.setAttribute('d', `M166 88 Q180 77 194 88 C190 120 190 ${bottom - 18} 195 ${bottom} Q180 ${bottom + 12} 165 ${bottom} C170 ${bottom - 18} 170 120 166 88Z`);
    updateRouteDot(progress);
    tearMark.setAttribute('transform', `translate(${routeBaseX + routeOffsetAt(progress) - 180} ${routeBaseY + routeHeight * progress - 181})`);
  }

  function startRun() {
    progress = 0;
    pointerId = null;
    orangeLength = Math.round(randomBetween(46, 69));
    maxSpeed = randomBetween(1.0, 1.38);
    createRoute();
    updateScore();
    shareButton.hidden = true;
    tearMark.setAttribute('opacity', '0');
    gestureHint.textContent = '从顶部亮点起手，沿虚线左右跟随';
    buttonLabel.textContent = '沿线开始剥';
    setState('armed', '这颗橘子的路线已经生成');
  }

  function failRun(reason) {
    if (state !== 'active') return;
    pointerId = null;
    const score = Math.round(progress * orangeLength);
    if (score > longest) {
      longest = score;
      localStorage.setItem('orange-peel-best', String(longest));
      bestValue.textContent = `${longest} cm`;
    }
    tearMark.setAttribute('opacity', '1');
    setState('broken', reason);
    gestureHint.textContent = '松开手指，看看这次剥了多长';
    buttonLabel.textContent = '再剥一次';
    shareButton.hidden = false;
    routeDot.setAttribute('opacity', '0');
    playTone(145, .12, 'sawtooth');
  }

  function finishRun() {
    progress = 1;
    updateScore();
    pointerId = null;
    const score = orangeLength;
    const isRecord = score > longest;
    if (isRecord) {
      longest = score;
      localStorage.setItem('orange-peel-best', String(longest));
      bestValue.textContent = `${longest} cm`;
    }
    setState('complete', isRecord ? '漂亮！刷新个人纪录' : '漂亮！完整剥下来啦');
    gestureHint.textContent = '这一整条，舍不得断';
    buttonLabel.textContent = '再来一颗';
    shareButton.hidden = false;
    routeDot.setAttribute('opacity', '0');
    playTone(660, .11, 'sine');
    setTimeout(() => playTone(880, .16, 'sine'), 100);
  }

  function playTone(frequency, duration, type) {
    if (!soundOn) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.09, audioContext.currentTime + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration + .02);
    } catch { /* Audio is optional; the game works without it. */ }
  }

  function onPointerDown(event) {
    if (state !== 'armed' || !event.target.closest('#orangeScene')) return;
    event.preventDefault();
    const rect = scene.getBoundingClientRect();
    const localX = (event.clientX - rect.left) / rect.width * 360;
    const localY = (event.clientY - rect.top) / rect.height * 390;
    if (Math.hypot(localX - 180, localY - 86) > 38) {
      showToast('从橘子顶部的小亮点开始');
      return;
    }
    renderRoute(localX, localY);
    travelRequired = rect.height * routeHeight / 390;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    previousY = event.clientY;
    previousX = event.clientX;
    previousTime = performance.now();
    scene.setPointerCapture(pointerId);
    gestureHint.textContent = '跟住虚线，控制好方向和速度';
    setState('active', '转向跟紧路线…');
    updateRouteDot(0);
  }

  function onPointerMove(event) {
    if (state !== 'active' || event.pointerId !== pointerId) return;
    event.preventDefault();
    const now = performance.now();
    const dy = event.clientY - previousY;
    const elapsed = Math.max(1, now - previousTime);
    const dx = event.clientX - previousX;
    const speed = Math.hypot(dx, dy) / elapsed;
    const candidate = Math.max(0, Math.min(1, (event.clientY - startY) / travelRequired));
    if (candidate < progress - .025) return failRun('不能往回拉，橘皮会断');
    const rect = scene.getBoundingClientRect();
    const targetX = startX + routeOffsetAt(candidate) * rect.width / 360;
    const tolerance = Math.max(10, (20 - Math.min(8, longest * .13)) * (1 - .18 * candidate));
    if (Math.abs(event.clientX - targetX) > tolerance) return failRun('转弯没跟上，橘皮断开了');
    if (speed > maxSpeed) return failRun('拉得太急了，转弯时放慢一点');
    if (candidate > progress) {
      progress = candidate;
      updateScore();
      if (progress >= 1) return finishRun();
    }
    previousY = event.clientY;
    previousX = event.clientX;
    previousTime = now;
  }

  function onPointerUp(event) {
    if (state !== 'active' || event.pointerId !== pointerId) return;
    if (scene.hasPointerCapture(pointerId)) scene.releasePointerCapture(pointerId);
    failRun('中途松手啦，橘皮断开了');
  }

  function makeShareCard(score) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    const background = ctx.createLinearGradient(0, 0, 0, 1350);
    background.addColorStop(0, '#fffaf0');
    background.addColorStop(1, '#fff0d7');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.roundRect(80, 80, 920, 1190, 48);
    ctx.fill();
    ctx.fillStyle = '#c07b31';
    ctx.font = '600 34px sans-serif';
    ctx.fillText('一口气剥橘子挑战', 140, 170);
    ctx.fillStyle = '#fff0cc';
    ctx.beginPath();
    ctx.arc(540, 490, 215, 0, Math.PI * 2);
    ctx.fill();
    const fruitGradient = ctx.createRadialGradient(470, 400, 20, 540, 490, 170);
    fruitGradient.addColorStop(0, '#ffc85e');
    fruitGradient.addColorStop(.62, '#ff982b');
    fruitGradient.addColorStop(1, '#e96818');
    ctx.fillStyle = fruitGradient;
    ctx.beginPath();
    ctx.ellipse(540, 490, 155, 160, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2a13b';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(540, 344);
    ctx.bezierCurveTo(410, 380, 390, 515, 500, 590);
    ctx.bezierCurveTo(600, 662, 705, 590, 665, 500);
    ctx.stroke();
    ctx.fillStyle = '#352819';
    ctx.textAlign = 'center';
    ctx.font = '800 104px sans-serif';
    ctx.fillText(`${score} cm`, 540, 850);
    ctx.fillStyle = '#d98227';
    ctx.font = '700 40px sans-serif';
    ctx.fillText(`完整度 ${Math.round(progress * 100)}%`, 540, 925);
    ctx.fillStyle = '#92816a';
    ctx.font = '400 30px sans-serif';
    ctx.fillText('你能剥得比我更长吗？', 540, 1040);
    ctx.fillStyle = '#d9c8ab';
    ctx.font = '500 24px sans-serif';
    ctx.fillText('ORANGE PEEL · 一根手指，一口气', 540, 1190);
    ctx.textAlign = 'left';
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  async function shareScore() {
    const score = Math.round(progress * orangeLength);
    const scoreText = `我一口气剥出了 ${score} 厘米橘子皮！你能剥得比我更长吗？`;
    try {
      const blob = await makeShareCard(score);
      const file = blob && new File([blob], '橘皮不断-成绩.png', { type: 'image/png' });
      if (file && navigator.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ title: '橘皮不断', text: scoreText, files: [file] });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: '橘皮不断', text: scoreText, url: location.href });
        return;
      }
      if (blob) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = '橘皮不断-成绩.png';
        link.click();
        URL.revokeObjectURL(link.href);
        showToast('成绩图已保存，快发给朋友挑战吧');
        return;
      }
      await navigator.clipboard.writeText(`${scoreText} ${location.href}`);
      showToast('成绩已复制，快发给朋友挑战吧');
    } catch (error) {
      if (error.name !== 'AbortError') showToast('分享没成功，再试一次吧');
    }
  }

  startButton.addEventListener('click', () => {
    if (state === 'idle' || state === 'broken' || state === 'complete') startRun();
  });
  scene.addEventListener('pointerdown', onPointerDown);
  scene.addEventListener('pointermove', onPointerMove);
  scene.addEventListener('pointerup', onPointerUp);
  scene.addEventListener('pointercancel', onPointerUp);
  shareButton.addEventListener('click', shareScore);
  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    soundToggle.setAttribute('aria-pressed', String(soundOn));
    soundToggle.setAttribute('aria-label', soundOn ? '关闭声音' : '开启声音');
    soundToggle.querySelector('span').textContent = soundOn ? '声音开' : '声音';
    if (soundOn) playTone(520, .08, 'sine');
  });

  createRoute();
  updateScore();
})();
