(() => {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const scoreEl = document.getElementById('score');
    const hiEl = document.getElementById('hi');
    const overlay = document.getElementById('overlay');
    const startHint = document.getElementById('start-hint');
    const btnJump = document.getElementById('btn-jump');
    const btnDuck = document.getElementById('btn-duck');

    const W = canvas.width;
    const H = canvas.height;
    const GROUND_Y = H - 24;
    const GRAVITY = 0.7;
    const JUMP_V = -13;
    const JUMP_V_HOLD = -15.5;
    const START_SPEED = 6;
    const MAX_SPEED = 14;
    const SPEED_GAIN = 0.0015;

    const STATE = { READY: 0, RUN: 1, OVER: 2 };

    let state = STATE.READY;
    let speed = START_SPEED;
    let score = 0;
    let hi = parseInt(localStorage.getItem('dino_hi') || '0', 10);
    let groundOffset = 0;
    let frame = 0;
    let nightMode = false;
    let nextNightAt = 700;

    const dino = {
        x: 50,
        y: GROUND_Y,
        w: 44,
        h: 47,
        vy: 0,
        ducking: false,
        jumping: false,
        legFrame: 0,
        reset() {
            this.y = GROUND_Y;
            this.vy = 0;
            this.ducking = false;
            this.jumping = false;
            this.legFrame = 0;
        }
    };

    const obstacles = [];
    const clouds = [];
    const ground = [];

    for (let i = 0; i < 40; i++) {
        ground.push({
            x: i * 30 + Math.random() * 20,
            y: GROUND_Y + 4 + Math.random() * 8,
            w: 1 + Math.random() * 3
        });
    }
    for (let i = 0; i < 4; i++) {
        clouds.push({
            x: Math.random() * W,
            y: 30 + Math.random() * 60,
            speed: 0.4 + Math.random() * 0.4
        });
    }

    let nextObstacleIn = 60;

    function spawnObstacle() {
        const r = Math.random();
        if (score > 250 && r < 0.25) {
            const heights = [GROUND_Y - 50, GROUND_Y - 25, GROUND_Y - 70];
            obstacles.push({
                type: 'bird',
                x: W + 20,
                y: heights[Math.floor(Math.random() * heights.length)],
                w: 42,
                h: 30,
                wingFrame: 0
            });
        } else {
            const variant = Math.floor(Math.random() * 3);
            const sizes = [
                { w: 17, h: 35, count: 1 },
                { w: 17, h: 35, count: 2 },
                { w: 25, h: 50, count: 1 }
            ];
            const s = sizes[variant];
            obstacles.push({
                type: 'cactus',
                x: W + 20,
                y: GROUND_Y - s.h,
                w: s.w * s.count + (s.count - 1) * 2,
                h: s.h,
                count: s.count,
                small: variant !== 2
            });
        }
        const minGap = Math.max(50, 110 - speed * 4);
        nextObstacleIn = minGap + Math.floor(Math.random() * 80);
    }

    function rectsHit(a, b) {
        const pad = 4;
        return a.x + pad < b.x + b.w &&
               a.x + a.w - pad > b.x &&
               a.y + pad < b.y + b.h &&
               a.y + a.h - pad > b.y;
    }

    function start() {
        state = STATE.RUN;
        speed = START_SPEED;
        score = 0;
        obstacles.length = 0;
        nextObstacleIn = 60;
        nextNightAt = 700;
        nightMode = false;
        document.body.classList.remove('night');
        dino.reset();
        overlay.classList.add('hidden');
        startHint.style.opacity = '0';
    }

    function gameOver() {
        state = STATE.OVER;
        if (Math.floor(score) > hi) {
            hi = Math.floor(score);
            localStorage.setItem('dino_hi', String(hi));
        }
        overlay.classList.remove('hidden');
    }

    function jump() {
        if (state === STATE.READY) { start(); return; }
        if (state === STATE.OVER) { start(); return; }
        if (dino.y >= GROUND_Y && !dino.jumping) {
            dino.vy = JUMP_V;
            dino.jumping = true;
            dino.ducking = false;
        }
    }

    function setDuck(on) {
        if (state !== STATE.RUN) return;
        if (on && dino.jumping) {
            dino.vy = Math.max(dino.vy, 4);
        }
        dino.ducking = on && !dino.jumping;
    }

    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
            e.preventDefault();
            jump();
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
            e.preventDefault();
            setDuck(true);
        }
    });
    document.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowDown' || e.code === 'KeyS') setDuck(false);
    });

    const tapJump = (e) => { e.preventDefault(); jump(); };
    btnJump.addEventListener('touchstart', tapJump, { passive: false });
    btnJump.addEventListener('mousedown', tapJump);

    const duckOn = (e) => { e.preventDefault(); setDuck(true); };
    const duckOff = (e) => { e.preventDefault(); setDuck(false); };
    btnDuck.addEventListener('touchstart', duckOn, { passive: false });
    btnDuck.addEventListener('touchend', duckOff, { passive: false });
    btnDuck.addEventListener('touchcancel', duckOff, { passive: false });
    btnDuck.addEventListener('mousedown', duckOn);
    btnDuck.addEventListener('mouseup', duckOff);
    btnDuck.addEventListener('mouseleave', duckOff);

    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const t = e.changedTouches[0];
        const yRel = (t.clientY - rect.top) / rect.height;
        if (yRel > 0.65) {
            setDuck(true);
        } else {
            jump();
        }
    }, { passive: false });
    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        setDuck(false);
    }, { passive: false });
    canvas.addEventListener('mousedown', (e) => {
        e.preventDefault();
        jump();
    });

    function update() {
        if (state !== STATE.RUN) return;

        frame++;
        score += speed * 0.05;
        speed = Math.min(MAX_SPEED, speed + SPEED_GAIN);

        if (Math.floor(score) >= nextNightAt) {
            nightMode = !nightMode;
            document.body.classList.toggle('night', nightMode);
            nextNightAt += 700;
        }

        if (dino.jumping) {
            dino.vy += GRAVITY;
            dino.y += dino.vy;
            if (dino.y >= GROUND_Y) {
                dino.y = GROUND_Y;
                dino.vy = 0;
                dino.jumping = false;
            }
        }
        if (frame % 6 === 0) dino.legFrame = (dino.legFrame + 1) % 2;

        groundOffset = (groundOffset - speed) % 30;
        for (const c of clouds) {
            c.x -= c.speed;
            if (c.x < -60) { c.x = W + 30; c.y = 20 + Math.random() * 80; }
        }

        nextObstacleIn--;
        if (nextObstacleIn <= 0) spawnObstacle();

        for (let i = obstacles.length - 1; i >= 0; i--) {
            const o = obstacles[i];
            o.x -= speed;
            if (o.type === 'bird' && frame % 8 === 0) o.wingFrame = (o.wingFrame + 1) % 2;
            if (o.x + o.w < 0) obstacles.splice(i, 1);
        }

        const dinoBox = {
            x: dino.x,
            y: dino.ducking ? GROUND_Y - 28 : dino.y - dino.h,
            w: dino.ducking ? 60 : dino.w,
            h: dino.ducking ? 28 : dino.h
        };
        for (const o of obstacles) {
            const ob = { x: o.x, y: o.y, w: o.w, h: o.h };
            if (rectsHit(dinoBox, ob)) { gameOver(); break; }
        }
    }

    function color(light, dark) { return nightMode ? dark : light; }

    function drawBg() {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = nightMode ? '#0f0f17' : '#f7f7f7';
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = color('#c8c8c8', '#3a3a4a');
        for (const c of clouds) {
            ctx.fillRect(c.x, c.y, 30, 4);
            ctx.fillRect(c.x + 4, c.y - 4, 22, 4);
            ctx.fillRect(c.x + 8, c.y - 8, 14, 4);
            ctx.fillRect(c.x + 4, c.y + 4, 22, 4);
        }

        ctx.fillStyle = color('#535353', '#d8d8e0');
        ctx.fillRect(0, GROUND_Y, W, 2);
        for (const g of ground) {
            const x = ((g.x + groundOffset) % (W + 30) + W + 30) % (W + 30) - 15;
            ctx.fillRect(x, g.y, g.w, 2);
        }
    }

    function drawDino() {
        const c = color('#535353', '#d8d8e0');
        ctx.fillStyle = c;
        const x = dino.x;
        const baseY = dino.y;

        if (dino.ducking) {
            const top = GROUND_Y - 28;
            ctx.fillRect(x + 30, top, 28, 16);
            ctx.fillRect(x + 50, top + 4, 8, 4);
            ctx.fillStyle = nightMode ? '#0f0f17' : '#f7f7f7';
            ctx.fillRect(x + 52, top + 6, 3, 3);
            ctx.fillStyle = c;
            ctx.fillRect(x, top + 14, 50, 10);
            if (dino.legFrame === 0) {
                ctx.fillRect(x + 8, top + 24, 6, 4);
                ctx.fillRect(x + 28, top + 24, 6, 4);
            } else {
                ctx.fillRect(x + 14, top + 24, 6, 4);
                ctx.fillRect(x + 34, top + 24, 6, 4);
            }
            return;
        }

        const top = baseY - dino.h;
        ctx.fillRect(x + 16, top, 28, 22);
        ctx.fillRect(x + 38, top + 6, 6, 4);
        ctx.fillStyle = nightMode ? '#0f0f17' : '#f7f7f7';
        ctx.fillRect(x + 38, top + 8, 3, 3);
        ctx.fillStyle = c;

        ctx.fillRect(x + 4, top + 16, 26, 18);
        ctx.fillRect(x + 8, top + 30, 18, 10);
        ctx.fillRect(x, top + 22, 6, 6);
        ctx.fillRect(x + 26, top + 34, 4, 4);

        if (dino.jumping) {
            ctx.fillRect(x + 8, top + 38, 6, 9);
            ctx.fillRect(x + 22, top + 38, 6, 9);
            ctx.fillRect(x + 6, top + 45, 8, 2);
            ctx.fillRect(x + 22, top + 45, 8, 2);
        } else if (dino.legFrame === 0) {
            ctx.fillRect(x + 8, top + 38, 6, 9);
            ctx.fillRect(x + 6, top + 45, 8, 2);
            ctx.fillRect(x + 22, top + 38, 4, 6);
        } else {
            ctx.fillRect(x + 8, top + 38, 4, 6);
            ctx.fillRect(x + 22, top + 38, 6, 9);
            ctx.fillRect(x + 20, top + 45, 8, 2);
        }
    }

    function drawCactus(o) {
        const c = color('#535353', '#d8d8e0');
        ctx.fillStyle = c;
        if (o.small) {
            for (let i = 0; i < o.count; i++) {
                const cx = o.x + i * 19;
                ctx.fillRect(cx + 6, o.y, 5, o.h);
                ctx.fillRect(cx + 2, o.y + 8, 4, 10);
                ctx.fillRect(cx + 11, o.y + 6, 4, 12);
                ctx.fillRect(cx, o.y + 12, 17, 4);
            }
        } else {
            ctx.fillRect(o.x + 9, o.y, 7, o.h);
            ctx.fillRect(o.x + 3, o.y + 10, 6, 14);
            ctx.fillRect(o.x + 16, o.y + 8, 6, 16);
            ctx.fillRect(o.x, o.y + 18, 25, 5);
        }
    }

    function drawBird(o) {
        const c = color('#535353', '#d8d8e0');
        ctx.fillStyle = c;
        ctx.fillRect(o.x + 12, o.y + 12, 24, 8);
        ctx.fillRect(o.x + 30, o.y + 8, 10, 6);
        ctx.fillRect(o.x + 38, o.y + 12, 4, 3);
        if (o.wingFrame === 0) {
            ctx.fillRect(o.x + 14, o.y, 16, 12);
            ctx.fillRect(o.x + 18, o.y - 4, 8, 4);
        } else {
            ctx.fillRect(o.x + 14, o.y + 18, 16, 10);
            ctx.fillRect(o.x + 18, o.y + 26, 8, 4);
        }
    }

    function drawObstacles() {
        for (const o of obstacles) {
            if (o.type === 'cactus') drawCactus(o);
            else drawBird(o);
        }
    }

    function pad5(n) { return n.toString().padStart(5, '0'); }

    function render() {
        drawBg();
        drawObstacles();
        drawDino();
        scoreEl.textContent = pad5(Math.floor(score));
        hiEl.textContent = 'HI ' + pad5(hi);
    }

    function loop() {
        update();
        render();
        requestAnimationFrame(loop);
    }

    function fitCanvas() {
        const dpr = window.devicePixelRatio || 1;
        const cssW = canvas.clientWidth;
        const cssH = canvas.clientHeight;
        if (!cssW || !cssH) return;
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
            ctx.setTransform(targetW / W, 0, 0, targetH / H, 0, 0);
            ctx.imageSmoothingEnabled = false;
        }
    }
    window.addEventListener('resize', fitCanvas);
    fitCanvas();

    loop();
})();
