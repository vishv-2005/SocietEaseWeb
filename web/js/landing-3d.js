(() => {
    const canvas = document.getElementById('societyScene');
    const context = canvas.getContext('2d');
    const model = document.getElementById('society-model');
    const description = document.getElementById('model-description');
    if (!context) {
        model.classList.add('model-unavailable');
        description.textContent = 'The model is unavailable in this browser';
        return;
    }

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const lighting = document.getElementById('lighting');
    const zoomButton = document.getElementById('model-zoom');
    const instruction = description.textContent;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const mix = (from, to, progress) => from + (to - from) * progress;
    const pitch = 0.54;
    const sinPitch = Math.sin(pitch);
    const cosPitch = Math.cos(pitch);
    const night = {
        base: ['#302050', '#7760ab'], stone: ['#b69ce7', '#68508f'],
        terrace: ['#7662aa', '#302c58'], towers: ['#a483df', '#c49df0', '#8678c5'],
        roofs: ['#c7b3f6', '#f2c8ff', '#b1a8e9'], glass: ['#403260', '#4c3a6a', '#5b4780'],
        lit: ['#ffc0a6', '#f9dda3', '#ede3ff'], green: ['#9e9beb', '#565390'],
        stroke: '#e5cfff64', orbit: '#cda9ff', particle: '#ffe5ff', shadow: '#150d2a88'
    };
    const day = {
        base: ['#7e69ae', '#ae95d7'], stone: ['#e7d5ef', '#a788b7'],
        terrace: ['#c6aad8', '#a18bb7'], towers: ['#b393c1', '#d6a9c0', '#9d9acb'],
        roofs: ['#f2e1fa', '#ffe4e8', '#e0ddff'], glass: ['#735f9f', '#8472ae', '#9787bc'],
        lit: ['#ae9ed3', '#c2aad7', '#d8cceb'], green: ['#89ac91', '#6a9377'],
        stroke: '#fff0ff9c', orbit: '#72539d', particle: '#69468c', shadow: '#50396a52'
    };

    let width = 0;
    let height = 0;
    let yaw = 0.56;
    let targetYaw = yaw;
    let hoverTilt = 0;
    let drag = null;
    let daylight = true;
    let visible = true;
    let frame = 0;
    let scrollOffset = 0;
    let reveal = 0;
    let approach = null;
    let cameraView;
    let hitFaces = [];
    let room = null;
    let roomProgress = 0;
    let roomOpen = false;

    function path(points) {
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (const point of points.slice(1)) context.lineTo(point.x, point.y);
        context.closePath();
    }

    function fill(points, color, outline) {
        path(points);
        context.fillStyle = color;
        context.fill();
        if (outline) {
            context.strokeStyle = outline;
            context.lineWidth = 0.65;
            context.stroke();
        }
    }

    function drawRoom(points, variant, time) {
        const [bottomLeft, , topRight, topLeft] = points;
        context.save();
        path(points);
        context.clip();
        context.transform(
            (topRight.x - topLeft.x) / 160, (topRight.y - topLeft.y) / 160,
            (bottomLeft.x - topLeft.x) / 110, (bottomLeft.y - topLeft.y) / 110,
            topLeft.x, topLeft.y
        );
        const rect = (x, y, w, h, color) => {
            context.fillStyle = color;
            context.fillRect(x, y, w, h);
        };
        const circle = (x, y, radius, color) => {
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fillStyle = color;
            context.fill();
        };
        const wall = context.createLinearGradient(0, 0, 150, 105);
        wall.addColorStop(0, daylight ? '#ffead8' : '#efad9e');
        wall.addColorStop(1, daylight ? '#c6aadf' : '#76609a');
        rect(0, 0, 160, 110, wall);
        rect(0, 81, 160, 29, daylight ? '#a486bc' : '#694776');
        rect(13, 18, 29, 24, '#73538b');
        rect(16, 21, 23, 18, '#ffe4c0');
        circle(30, 29, 5, '#e68c84');
        rect(134, 69, 16, 26, '#b46c84');
        circle(142, 62, 12, '#697967');
        circle(136, 69, 7, '#879989');

        const personX = [79, 103, 74, 101][variant];
        const personY = [52, 54, 39, 55][variant];
        const motionOffset = motion.matches ? 0 : Math.sin(time * 0.003) * 2.5;
        const shirt = ['#735caa', '#db7e73', '#624874', '#8273b3'][variant];
        circle(personX, personY, 9, '#9c5e59');
        circle(personX - 2, personY - 4, 8, '#37233c');
        rect(personX - 10, personY + 8, 20, 24, shirt);
        rect(personX + 5, personY + 12, 15 + motionOffset, 5, '#bd7e69');

        if (variant === 0 || variant === 3) {
            rect(32, 78, 95, 8, '#62456f');
            rect(39, 86, 4, 20, '#4a355a');
            rect(114, 86, 4, 20, '#4a355a');
            if (variant === 0) {
                rect(93, 61, 23, 16, '#443659');
                rect(95, 63, 19, 12, '#d7bfff');
            } else {
                rect(63, 72, 25, 6, '#fbe1be');
                rect(101, 68, 7, 10, '#f9cab3');
            }
        } else if (variant === 1) {
            rect(48, 72, 80, 24, '#72559a');
            rect(48, 69, 12, 24, '#9474b8');
            rect(116, 69, 12, 24, '#9474b8');
            rect(105, 66, 19, 13, '#f8dcaa');
            rect(114, 67, 1, 10, '#a38398');
        } else {
            rect(42, 69, 87, 27, '#6e507a');
            rect(42, 67, 87, 5, '#fae1d3');
            rect(87, 60, 22, 8, '#523d65');
            rect(94, 59 + motionOffset, 3, 3, '#ffdcaa');
        }
        rect(0, 0, 160, 4, '#5b3c70');
        rect(0, 106, 160, 4, '#5b3c70');
        rect(0, 0, 4, 110, '#5b3c70');
        rect(156, 0, 4, 110, '#5b3c70');
        context.restore();
    }

    function render(time) {
        if (!width || !height) return;

        const palette = daylight ? day : night;
        const motionAllowed = !motion.matches;
        let angle = yaw + (motionAllowed ? scrollOffset + hoverTilt + Math.sin(time * 0.00042) * 0.09 : 0);
        const baseScale = Math.min(width / 12.3, height / 10.35);
        let scale = baseScale * (motionAllowed ? mix(0.79, 1, reveal) : 1);
        let centerX = width * 0.5;
        const restY = 0.67 + (motionAllowed ? (1 - reveal) * 0.08 : 0);
        let centerY = height * restY;
        if (room) {
            const start = room.view;
            const magnification = mix(start.magnification, room.magnification, roomProgress);
            const ratio = magnification / start.magnification;
            angle = start.angle;
            scale = baseScale * magnification;
            centerX = width * (mix(room.x, 0.5, roomProgress) + (start.x - room.x) * ratio);
            centerY = height * (mix(room.y, 0.5, roomProgress) + (start.y - room.y) * ratio);
        }
        if (approach) {
            const progress = clamp((time - approach.started) / 920, 0, 1);
            const turn = 1 - Math.pow(1 - clamp(progress / 0.68, 0, 1), 3);
            const advance = progress * progress;
            const start = approach.view;
            angle = mix(start.angle, start.angle - Math.atan2(Math.sin(start.angle), Math.cos(start.angle)), turn);
            scale = baseScale * mix(start.magnification, 3.45, advance);
            centerX = width * mix(start.x, 0.5, advance);
            centerY = mix(height * start.y, height * 0.53 - (2.53 * sinPitch - 0.58 * cosPitch) * scale, advance);
            if (progress === 1 && !approach.navigated) {
                approach.navigated = true;
                location.assign(approach.url);
            }
        }
        const cosYaw = Math.cos(angle);
        const sinYaw = Math.sin(angle);
        cameraView = { angle, magnification: scale / baseScale, x: centerX / width, y: centerY / height };
        const faces = [];
        let groundLayer = true;
        let selectedWindow;

        function project(x, y, z) {
            const distance = x * sinYaw + z * cosYaw;
            return {
                x: centerX + (x * cosYaw - z * sinYaw) * scale,
                y: centerY + (distance * sinPitch - y * cosPitch) * scale,
                depth: distance * cosPitch + y * sinPitch
            };
        }

        function orbit(radius, opacity, offset) {
            context.beginPath();
            for (let i = 0; i <= 90; i += 1) {
                const a = (i / 90) * Math.PI * 2;
                const p = project(Math.cos(a) * radius, -0.55 + offset, Math.sin(a) * radius);
                if (i === 0) context.moveTo(p.x, p.y);
                else context.lineTo(p.x, p.y);
            }
            context.globalAlpha = opacity;
            context.strokeStyle = palette.orbit;
            context.lineWidth = 0.85;
            context.stroke();
            context.globalAlpha = 1;
        }

        function addFace(corners, color, detail) {
            const points = corners.map((point) => project(...point));
            const [a, b, c] = points;
            const normal = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
            if (normal >= -0.01) return;
            faces.push({
                points, color, detail, windows: [], groundLayer,
                depth: points.reduce((sum, point) => sum + point.depth, 0) / points.length
            });
        }

        function box(x, y, z, w, h, d, sides, top, facade) {
            const a = x - w / 2;
            const b = x + w / 2;
            const c = z - d / 2;
            const e = z + d / 2;
            const t = y + h;
            addFace([[a,t,e], [b,t,e], [b,t,c], [a,t,c]], top);
            const walls = [[[a,e], [b,e]], [[b,e], [b,c]], [[b,c], [a,c]], [[a,c], [a,e]]];
            walls.forEach(([[x1,z1], [x2,z2]], index) => {
                const corners = [[x1,y,z1], [x2,y,z2], [x2,t,z2], [x1,t,z1]];
                const draw = facade && ((face) => facade((u, v) =>
                    project(x1 + (x2 - x1) * u, y + v * h, z1 + (z2 - z1) * u), index, face));
                addFace(corners, sides[index % sides.length], draw);
            });
        }

        function tower(x, z, w, d, floors, tone) {
            const foundation = 0.02;
            const level = 0.61;
            const h = floors * level;
            const color = palette.towers[tone];
            const side = palette.towers[(tone + 2) % 3];
            const roof = palette.roofs[tone];
            box(x, foundation, z, w, h, d, [color, side], roof, (point, wall, face) => {
                const panel = (u, v, du, dv, shade, stroke) =>
                    fill([point(u,v), point(u+du,v), point(u+du,v+dv), point(u,v+dv)], shade, stroke);

                const columns = wall % 2 === 0 ? 4 : 3;
                for (let floor = 0; floor < floors; floor += 1) {
                    const v = floor / floors;
                    panel(0.035, v + 0.13 / floors, 0.93, 0.75 / floors, palette.glass[(tone + wall) % 3]);
                    for (let col = 0; col < columns; col += 1) {
                        const u = 0.075 + col * (0.87 / columns);
                        const lit = (floor * 13 + col * 7 + tone * 5 + wall * 3) % 11 < 5;
                        const glass = lit ? palette.lit[(floor + col + tone) % 3] : palette.glass[(floor + col + tone) % 3];
                        const lower = v + 0.25 / floors;
                        const upper = lower + 0.49 / floors;
                        const right = u + 0.69 / columns;
                        const points = [point(u, lower), point(right, lower), point(right, upper), point(u, upper)];
                        const id = `${tone}-${wall}-${floor}-${col}`;
                        const variant = (tone * 17 + wall * 19 + floor * 11 + col * 7) % 4;
                        face.windows.push({ id, points, variant, floor, tone });
                        fill(points, glass, palette.stroke);
                        if (room?.id === id && roomProgress > 0.31 && !approach) {
                            selectedWindow = { points, variant };
                        } else {
                            panel(u, v + 0.30 / floors, 0.69 / columns, 0.035 / floors, roof);
                        }
                    }
                    panel(0, v + 0.05 / floors, 1, 0.085 / floors, roof);
                }
                panel(0.025, 0, 0.023, 1, roof);
                panel(0.95, 0, 0.023, 1, roof);
            });
            box(x, h + foundation, z, w + 0.07, 0.14, d + 0.07, [color, side], roof);
            box(x - 0.14, h + 0.16, z - 0.12, w * 0.48, 0.28, d * 0.53, [side, color], roof);
        }

        context.clearRect(0, 0, width, height);
        const shadow = context.createRadialGradient(centerX, centerY + scale * 0.75, 0, centerX, centerY + scale * 0.75, scale * 5.8);
        shadow.addColorStop(0, palette.shadow);
        shadow.addColorStop(1, '#00000000');
        context.save();
        context.translate(centerX, centerY + scale * 0.75);
        context.scale(1, 0.43);
        context.translate(-centerX, -centerY - scale * 0.75);
        context.fillStyle = shadow;
        context.fillRect(0, 0, width, height * 2);
        context.restore();

        orbit(5.35, 0.46, 0);
        orbit(5.73, 0.23, -0.1);
        for (let i = 0; i < 20; i += 1) {
            const progress = i * 2.399 + (motion.matches ? 0 : time * 0.00012);
            const radius = 4.8 + (i % 4) * 0.27;
            const p = project(Math.cos(progress) * radius, (i % 5) * 0.72, Math.sin(progress) * radius);
            context.beginPath();
            context.arc(p.x, p.y, i % 4 === 0 ? 2.05 : 1.1, 0, Math.PI * 2);
            context.fillStyle = palette.particle;
            context.globalAlpha = 0.25 + (i % 4) * 0.15;
            context.fill();
        }
        context.globalAlpha = 1;

        box(0, -0.59, 0, 8.6, 0.22, 6.5, palette.base, palette.stone[0]);
        box(0, -0.37, 0, 8.38, 0.31, 6.28, palette.stone, palette.terrace[0]);
        box(0, -0.06, 2.15, 7.95, 0.062, 0.53, palette.stone, palette.stone[0]);
        box(0.53, -0.06, 0.47, 0.47, 0.063, 3.1, palette.stone, palette.stone[0]);
        groundLayer = false;
        tower(-2.54, -0.51, 1.71, 1.85, 7, 0);
        tower(0.03, -1.19, 2.12, 2.05, 9, 1);
        tower(2.58, -0.16, 1.71, 1.79, 6, 2);

        // Frame the entrance at the front edge of the plaza.
        const gateWalls = [palette.towers[1], palette.stone[1]];
        for (const x of [-0.78, 0.78]) {
            box(x, 0.01, 2.53, 0.24, 1.34, 0.35, gateWalls, palette.roofs[1]);
            box(x, 0.79, 2.73, 0.12, 0.23, 0.07, palette.lit, palette.roofs[1]);
        }
        box(0, 1.20, 2.53, 1.85, 0.23, 0.40, gateWalls, palette.roofs[1]);
        box(0, 1.23, 2.75, 1.05, 0.045, 0.04, palette.lit, palette.roofs[1]);

        [[-3.52,1.21],[-2.8,1.22],[-1.89,1.18],[-3.51,-1.8],[3.47,1.23],[2.76,1.25],[1.99,1.26],[-2.24,2.73],[2.56,2.73]].forEach(([x,z], i) => {
            const size = 0.29 + (i % 3) * 0.065;
            box(x, 0.01, z, 0.16, 0.21, 0.16, palette.stone, palette.green[1]);
            box(x, 0.18, z, size, 0.45 + size * 0.25, size, [palette.green[1], palette.green[0]], palette.green[0]);
        });
        faces.sort((a, b) => Number(b.groundLayer) - Number(a.groundLayer) || a.depth - b.depth);
        hitFaces = faces;
        for (const face of faces) {
            fill(face.points, face.color, palette.stroke);
            if (face.detail) face.detail(face);
        }
        if (selectedWindow) {
            context.globalAlpha = clamp((roomProgress - 0.31) / 0.35, 0, 1);
            drawRoom(selectedWindow.points, selectedWindow.variant, time);
            context.globalAlpha = 1;
        }
    }

    function update(time) {
        frame = 0;
        if (!motion.matches && visible && !approach) {
            const bounds = model.getBoundingClientRect();
            const viewport = window.innerHeight;
            const visibleHeight = Math.max(0, Math.min(bounds.bottom, viewport) - Math.max(bounds.top, 0));
            const exposure = clamp(visibleHeight / (Math.min(bounds.height, viewport) * 0.75), 0, 1);
            reveal = mix(reveal, exposure, 0.095);
            const progress = clamp((viewport * 0.5 - bounds.top - bounds.height * 0.5) / viewport, -0.65, 0.65);
            scrollOffset = mix(scrollOffset, progress * 1.35, 0.075);
        }
        yaw = motion.matches ? targetYaw : yaw + (targetYaw - yaw) * 0.14;
        roomProgress = motion.matches ? Number(roomOpen) : mix(roomProgress, Number(roomOpen), 0.11);
        if (!roomOpen && roomProgress < 0.025) room = null;
        render(time);
        if ((approach && !approach.navigated) || (visible && !motion.matches)) requestRender();
    }

    function requestRender() {
        if (!frame) frame = requestAnimationFrame(update);
    }

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        requestRender();
    }

    function rotate(amount) {
        if (approach) return;
        if (roomOpen) closeRoom();
        targetYaw += amount;
        requestRender();
    }

    function updateRoomControl() {
        zoomButton.textContent = roomOpen ? '\u2212' : '+';
        zoomButton.setAttribute('aria-pressed', String(roomOpen));
        zoomButton.setAttribute('aria-label', roomOpen ? 'Return to the society model' : 'Look through a window');
        requestRender();
    }

    function closeRoom() {
        roomOpen = false;
        description.textContent = instruction;
        updateRoomControl();
    }

    function windowCenter(window) {
        const [a, , c] = window.points;
        return { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
    }

    function openRoom(window) {
        if (approach || !cameraView || !window) return;
        const center = windowCenter(window);
        const paneWidth = Math.abs(window.points[1].x - window.points[0].x);
        const paneHeight = Math.abs(window.points[3].y - window.points[0].y);
        const factor = Math.min(width * 0.66 / paneWidth, height * 0.61 / paneHeight, 20);
        room = {
            id: window.id, x: center.x / width, y: center.y / height,
            view: cameraView, magnification: clamp(cameraView.magnification * factor, 5, 22)
        };
        roomProgress = 0;
        roomOpen = true;
        const activities = ['Working at a laptop', 'Reading in the living room', 'Cooking in the kitchen', 'Writing at the table'];
        description.textContent = `Floor ${window.floor + 1} · ${activities[window.variant]}`;
        updateRoomControl();
    }

    function contains(points, x, y) {
        return points.every((a, index) => {
            const b = points[(index + 1) % points.length];
            return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) <= 0;
        });
    }

    function nearestWindow(windows, x, y) {
        let nearest;
        let distance = Infinity;
        for (const window of windows) {
            const center = windowCenter(window);
            const candidate = Math.hypot(center.x - x, center.y - y);
            if (candidate < distance) {
                distance = candidate;
                nearest = window;
            }
        }
        return nearest;
    }

    function clickedWindow(x, y) {
        for (let i = hitFaces.length - 1; i >= 0; i -= 1) {
            const { points, windows } = hitFaces[i];
            if (contains(points, x, y)) {
                return windows.find((window) => contains(window.points, x, y)) || nearestWindow(windows, x, y);
            }
        }
    }

    canvas.addEventListener('pointerdown', (event) => {
        if (approach || !event.isPrimary || event.button !== 0) return;
        drag = { id: event.pointerId, x: event.clientX, startX: event.clientX, startY: event.clientY, moved: false };
        canvas.setPointerCapture(event.pointerId);
        hoverTilt = 0;
    });
    canvas.addEventListener('pointermove', (event) => {
        if (drag?.id === event.pointerId) {
            if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
            drag.moved = true;
            canvas.classList.add('is-dragging');
            rotate((event.clientX - drag.x) * 0.012);
            drag.x = event.clientX;
        } else if (!drag && !motion.matches && event.pointerType === 'mouse') {
            const window = clickedWindow(event.offsetX, event.offsetY);
            canvas.classList.toggle('over-window', Boolean(window) || roomOpen);
            hoverTilt = window || roomOpen ? 0 : (event.offsetX / width - 0.5) * 0.14;
        }
    });
    canvas.addEventListener('pointerup', (event) => {
        if (drag?.id !== event.pointerId || drag.moved) return;
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        if (roomOpen) closeRoom();
        else openRoom(clickedWindow(x, y));
    });
    canvas.addEventListener('lostpointercapture', () => {
        drag = null;
        canvas.classList.remove('is-dragging');
    });
    canvas.addEventListener('pointerleave', () => {
        hoverTilt = 0;
        canvas.classList.remove('over-window');
    });

    document.getElementById('rotate-left').addEventListener('click', () => rotate(-Math.PI / 6));
    document.getElementById('rotate-right').addEventListener('click', () => rotate(Math.PI / 6));
    zoomButton.addEventListener('click', () => {
        if (approach) return;
        if (roomOpen) closeRoom();
        else openRoom(nearestWindow(hitFaces.flatMap((face) => face.windows), width * 0.5, height * 0.44));
    });
    model.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && roomOpen && !approach) closeRoom();
    });
    lighting.addEventListener('click', () => {
        if (approach) return;
        setDaylight(!daylight);
    });

    function setDaylight(isDay) {
        daylight = isDay;
        lighting.textContent = daylight ? 'Nightlight' : 'Daylight';
        document.documentElement.classList.toggle('is-night', !daylight);
        model.classList.toggle('is-day', daylight);
        document.getElementById('model-label').textContent = daylight ? 'In daylight' : 'After dark';
        try { sessionStorage.setItem('societease-theme', daylight ? 'day' : 'night'); } catch (error) { /* Storage can be unavailable. */ }
        requestRender();
    }

    function restoreTheme() {
        try {
            const saved = sessionStorage.getItem('societease-theme');
            if (saved) setDaylight(saved === 'day');
        } catch (error) { /* Keep the current theme if storage is unavailable. */ }
    }
    restoreTheme();

    document.querySelectorAll('a[href="register.jsp"]').forEach((link) => {
        link.addEventListener('click', (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
                event.shiftKey || event.altKey || motion.matches || !cameraView) return;
            event.preventDefault();
            if (approach) return;
            approach = { url: link.href, started: performance.now(), view: cameraView, navigated: false };
            model.scrollIntoView({ behavior: 'smooth', block: 'center' });
            model.classList.add('is-approaching');
            description.textContent = 'Approaching the gate. Opening registration.';
            requestRender();
        });
    });
    window.addEventListener('pageshow', (event) => {
        if (!event.persisted) return;
        restoreTheme();
        if (!approach) return;
        approach = null;
        model.classList.remove('is-approaching');
        closeRoom();
        requestRender();
    });

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) requestRender();
        else reveal = 0;
    }).observe(model);
    motion.addEventListener('change', () => {
        hoverTilt = 0;
        requestRender();
    });
    resize();
})();
