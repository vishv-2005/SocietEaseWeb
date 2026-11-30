(() => {
    const tour = document.getElementById('registration-tour');
    const canvas = document.getElementById('tour-canvas');
    const ctx = canvas.getContext('2d');
    const theme = document.getElementById('tour-theme');
    const lightLabel = document.getElementById('tour-light');
    const place = document.getElementById('tour-place');
    const caption = document.getElementById('tour-caption');
    const form = document.getElementById('registerForm');
    const opening = document.getElementById('tour-opening');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const field = (id) => document.getElementById(id);
    const number = (id) => {
        const input = field(id);
        return Math.min(Number(input.max), Math.max(1, Number(input.value) || 1));
    };
    const chapter = [
        ['Arrival courtyard', 'Your society name will appear at the entrance.'],
        ['Site plan', 'The model changes as you configure your society.'],
        ['Management office', 'Set up the account that will manage the society.'],
        ['Opening day', 'Your registered society is ready.']
    ];
    // Yaw, pitch, zoom, and the point the camera looks toward.
    const views = [
        [0, .18, 2.8, 0, .72, 3.6],
        [-.28, .34, 1.10, 0, .91, 1.25],
        [.52, .72, .98, 0, 1.28, 0],
        [-.37, .27, 1.78, 2.08, .78, 2.56],
        [.46, .58, 1.02, 0, 1.17, .2]
    ];
    const palettes = {
        day: {
            ground: ['#b5a1d0', '#816d9e', '#685583'],
            stone: ['#fff1e4', '#e2c5da', '#b599c4'],
            tower: ['#f7e4ec', '#dec4e1', '#a991c8'],
            trim: ['#f9e5ee', '#b68dbb', '#886fa9'],
            paving: ['#e4cde4', '#b698c5', '#a588b8'],
            garden: ['#9ba79e', '#788a89', '#647989'],
            foliage: ['#c8cfaa', '#a0b697', '#829d92', '#658579', '#557167', '#859e85'],
            glass: '#60507f', lit: '#a994bb', reflection: '#e5c9ee',
            frame: '#9676aa', gleam: '#fff2e8', seam: '#a185b073',
            plaque: '#412c54', lettering: '#ffe8c7', metal: '#ecaa91', shade: '#48315e68'
        },
        night: {
            ground: ['#624e82', '#382a55', '#2b2044'],
            stone: ['#cbb1ed', '#a485c8', '#72599d'],
            tower: ['#b398dc', '#9674bc', '#675491'],
            trim: ['#c3a3e5', '#8663ad', '#5a4386'],
            paving: ['#8670a9', '#674f8a', '#534079'],
            garden: ['#645b8c', '#484370', '#3b345e'],
            foliage: ['#a4a9d5', '#8490bc', '#6b77a1', '#55658e', '#454f75', '#737cab'],
            glass: '#342447', lit: '#ffca98', reflection: '#a082bf',
            frame: '#563e76', gleam: '#e2c8ff', seam: '#bda1e653',
            plaque: '#2c1d42', lettering: '#ffe0ad', metal: '#efaa8e', shade: '#1a102e88'
        }
    };
    let night = false;
    let step = Number(tour.dataset.step);
    let camera = views[step === 4 ? 3 : 0].slice();
    let layout;
    let previousLayout;
    let buildStarted = 0;
    let frame = 0;
    let width = 0;
    let height = 0;
    let lastTime = performance.now();

    function setTheme(isNight, save) {
        night = isNight;
        document.body.classList.toggle('tour-night', night);
        theme.textContent = night ? 'Daylight' : 'Nightlight';
        lightLabel.textContent = night ? 'After dark' : 'Daylight';
        if (save) {
            try { sessionStorage.setItem('societease-theme', night ? 'night' : 'day'); } catch (error) { /* Storage is optional. */ }
        }
        requestRender();
    }

    function readLayout() {
        const previous = layout;
        let name;
        let type;
        let towers;
        let floors;
        let perFloor;
        let grouped = false;
        let labels = [];
        if (opening) {
            ({ type } = opening.dataset);
            name = field('tour-society-name').textContent;
            towers = Number(opening.dataset.towers);
            floors = Number(opening.dataset.floors);
            perFloor = Number(opening.dataset.perFloor);
            grouped = type === 'INDIVIDUAL' && towers > 1;
        } else {
            name = field('societyName').value.trim();
            type = field('societyType').value;
            grouped = type === 'INDIVIDUAL' && field('hasBlocks').checked;
            towers = type === 'APARTMENT' ? number('totalTowers') : grouped ? number('totalBlocks') : 1;
            floors = type === 'APARTMENT' ? number('floorsPerTower') : 1;
            perFloor = type === 'APARTMENT' ? number('unitsPerFloor') : number(grouped ? 'unitsPerBlock' : 'totalUnits');
            labels = field('preview-labels').textContent.replace(/^\s*Labels:\s*/, '').split(/,| \.\.\. /).slice(0, 3).map(label => label.trim());
        }
        layout = { name, type, towers, floors, perFloor, grouped, labels };
        if (!previous || ['type', 'towers', 'floors', 'perFloor', 'grouped'].some(key => previous[key] !== layout[key])) {
            previousLayout = previous?.type === type ? previous : null;
            buildStarted = performance.now();
        }
        updateCaption();
        requestRender();
    }

    function updateCaption() {
        const detail = chapter[step - 1][1];
        caption.textContent = step === 2 && layout?.labels.length
            ? detail + ' Sample labels: ' + layout.labels.join(', ') + '.'
            : detail;
    }

    function syncChapter(focus) {
        step = Number(tour.dataset.step);
        lastTime = performance.now();
        place.textContent = chapter[step - 1][0];
        updateCaption();
        if (form) {
            const heading = field('tour-title');
            heading.textContent = ['Welcome to your society.', 'Shape your society.', 'Set up your account.'][step - 1];
            field('tour-intro').textContent = [
                'Give your society a name and tell us where it is.',
                'Choose how your buildings and homes are organized.',
                'Create the account for your society’s responsible person.'
            ][step - 1];
            if (focus) {
                heading.focus({ preventScroll: true });
                tour.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
            }
        }
        requestRender();
    }

    function polygon(points, fill, edge) {
        ctx.beginPath();
        points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (edge) {
            ctx.strokeStyle = edge;
            ctx.lineWidth = .7;
            ctx.stroke();
        }
    }

    function draw(time) {
        const [angle, pitch, magnification, tx, ty, tz] = camera;
        const scale = Math.min(width / 13.1, height / 10.5) * magnification;
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        const lift = Math.sin(pitch);
        const vertical = Math.cos(pitch);
        const palette = palettes[night ? 'night' : 'day'];
        const visibleBuildings = step === 1 ? Math.min(layout.towers, 3) : layout.towers;
        const buildAge = motion.matches ? 1 : Math.max(0, Math.min(1, (time - buildStarted) / 540));
        const faces = [];
        const shadows = [];
        let layer = 0;

        function project(x, y, z) {
            const depth = (x - tx) * sin + (z - tz) * cos;
            return [width / 2 + ((x - tx) * cos - (z - tz) * sin) * scale,
                height * .53 + (depth * lift - (y - ty) * vertical) * scale,
                depth * vertical + y * lift];
        }

        function face(points, color, detail, edge) {
            const [p, q, r] = points;
            const winding = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]);
            if (winding >= 0) return;
            const depth = points.reduce((total, point) => total + point[2], 0) / points.length;
            faces.push({ points, color, detail, depth, layer, edge });
        }

        function surface(point, left, bottom, right, top, color, edge) {
            polygon([point(left, bottom), point(right, bottom), point(right, top), point(left, top)], color, edge);
        }

        function box(x, y, z, w, h, d, colors, decorate) {
            const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h;
            const walls = [[[a,e],[b,e]], [[b,e],[b,c]], [[b,c],[a,c]], [[a,c],[a,e]]];
            const cap = (u, v) => project(a + w * u, t, e - d * v);
            face([cap(0,0), cap(1,0), cap(1,1), cap(0,1)], colors[0],
                decorate && (() => decorate(cap, 'roof')), palette.seam);
            walls.forEach(([[x1,z1],[x2,z2]], wall) => {
                const point = (u, v) => project(x1 + (x2 - x1) * u, y + v * h, z1 + (z2 - z1) * u);
                face([point(0,0), point(1,0), point(1,1), point(0,1)], colors[wall % 2 + 1],
                    decorate && (() => decorate(point, wall)), palette.seam);
            });
        }

        function facade(floors, columns, buildingIndex, office = false) {
            return (point, wall) => {
                if (wall === 'roof') return;
                const detailed = Math.abs(point(1,0)[0] - point(0,0)[0]) / columns > 7 &&
                    Math.abs(point(0,1)[1] - point(0,0)[1]) / floors > 7;
                surface(point, .025, 0, .055, 1, palette.stone[0]);
                surface(point, .945, 0, .975, 1, palette.stone[0]);
                for (let floor = 0; floor < floors; floor++) {
                    const lower = (floor + .15) / floors;
                    const upper = (floor + .83) / floors;
                    if (floors > 1) {
                        surface(point, 0, floor / floors, 1, (floor + .11) / floors, palette.trim[1]);
                        surface(point, 0, (floor + .085) / floors, 1, (floor + .12) / floors, palette.stone[0]);
                    }
                    for (let col = 0; col < columns; col++) {
                        const left = (col + .15) / columns;
                        const right = (col + .85) / columns;
                        const door = office && wall === 0 && col === 1;
                        const bottom = door ? 0 : lower;
                        const lit = (floor * 7 + col * 3 + wall + buildingIndex) % 7 < 3;
                        const wave = (floor + col + buildingIndex % 5) / (floors + columns + 4);
                        let glass = lit ? palette.lit : palette.glass;
                        if (step === 4) {
                            if (night && buildAge < wave) glass = palette.glass;
                            if (!night && !motion.matches && buildAge < 1 && Math.abs(buildAge - wave) < .13) glass = '#ffe6c1';
                        }
                        if (detailed) {
                            surface(point, left - .03 / columns, bottom, right + .03 / columns, upper + .035 / floors, palette.frame);
                        }
                        surface(point, left, bottom, right, upper, glass);
                        if (!detailed) continue;
                        const middle = (left + right) / 2;
                        const interior = (upper - bottom) * .18;
                        polygon([point(left, upper), point(right, upper), point(right, upper - interior * 1.7), point(left, upper - interior)],
                            night && lit ? '#ffe3ba' : palette.reflection);
                        surface(point, middle - .018 / columns, bottom, middle + .018 / columns, upper, palette.frame);
                        surface(point, left, bottom, right, bottom + .035 / floors, palette.gleam);
                    }
                }
            };
        }

        function roofDetail(point, wall) {
            if (wall !== 'roof') return;
            surface(point, .065, .10, .935, .90, palette.trim[0], palette.seam);
            surface(point, .13, .16, .87, .84, palette.stone[1]);
            surface(point, .31, .42, .65, .73, palette.frame);
            surface(point, .31, .45, .65, .75, palette.gleam);
        }

        function plaque(text, w, h) {
            return (point, wall) => {
                if (wall !== 0) return;
                const topLeft = point(.045, .86);
                const topRight = point(.955, .86);
                const bottomLeft = point(.045, .14);
                const signWidth = w * 100;
                const signHeight = h * 100;
                // Draw in the plane of the front face so the baseline and trim follow the lintel.
                ctx.save();
                ctx.transform((topRight[0] - topLeft[0]) / signWidth, (topRight[1] - topLeft[1]) / signWidth,
                    (bottomLeft[0] - topLeft[0]) / signHeight, (bottomLeft[1] - topLeft[1]) / signHeight,
                    topLeft[0], topLeft[1]);
                ctx.fillStyle = palette.plaque;
                ctx.fillRect(0, 0, signWidth, signHeight);
                ctx.strokeStyle = palette.metal;
                ctx.lineWidth = 1;
                ctx.strokeRect(2, 2, signWidth - 4, signHeight - 4);

                const characters = Array.from(text);
                const limit = Math.min(characters.length, 90);
                let size = signHeight * .72;
                const setFont = () => { ctx.font = size + 'px Georgia, "Times New Roman", serif'; };
                const title = (length) => characters.slice(0, length).join('') + (length < characters.length ? '\u2026' : '');
                const available = signWidth - 15;
                setFont();
                size = Math.max(signHeight * .49, Math.min(size, size * available / ctx.measureText(title(limit)).width));
                setFont();
                let length = limit;
                while (length > 1 && ctx.measureText(title(length)).width > available) length--;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = palette.lettering;
                ctx.fillText(title(length), signWidth / 2, signHeight * .52);
                ctx.restore();
            };
        }

        function pavement(point, wall, across, along) {
            if (wall !== 'roof') return;
            ctx.strokeStyle = palette.seam;
            ctx.lineWidth = .65;
            ctx.beginPath();
            for (let col = 1; col < across; col++) {
                ctx.moveTo(...point(col / across, 0).slice(0, 2));
                ctx.lineTo(...point(col / across, 1).slice(0, 2));
            }
            for (let row = 1; row < along; row++) {
                ctx.moveTo(...point(0, row / along).slice(0, 2));
                ctx.lineTo(...point(1, row / along).slice(0, 2));
            }
            ctx.stroke();
        }

        function shadow(x, z, w, d) {
            shadows.push(() => {
                const [cx, cy] = project(x, .014, z);
                const [rightX, rightY] = project(x + w, .014, z);
                const [downX, downY] = project(x, .014, z + d);
                ctx.save();
                ctx.transform(rightX - cx, rightY - cy, downX - cx, downY - cy, cx, cy);
                const penumbra = ctx.createRadialGradient(0, 0, .12, 0, 0, 1);
                penumbra.addColorStop(0, palette.shade);
                penumbra.addColorStop(1, '#00000000');
                ctx.fillStyle = penumbra;
                ctx.fillRect(-1, -1, 2, 2);
                ctx.restore();
            });
        }

        function tree(x, z, height) {
            shadow(x + .14, z - .10, .42, .34);
            box(x, .03, z, .095, height * .51, .095, palette.trim);
            const radius = height * .30;
            const points = Array.from({ length: 6 }, (_, index) => {
                const angle = Math.PI * index / 3;
                return project(x + Math.cos(angle) * radius, height * .61, z + Math.sin(angle) * radius);
            });
            const top = project(x - radius * .12, height, z - radius * .10);
            const bottom = project(x, height * .39, z);
            for (let i = 0; i < points.length; i++) {
                const next = (i + 1) % points.length;
                face([top, points[next], points[i]], palette.foliage[i]);
                face([bottom, points[i], points[next]], palette.foliage[(i + 1) % points.length]);
            }
        }

        ctx.clearRect(0, 0, width, height);
        if (night) {
            ctx.fillStyle = '#e8d6ff';
            for (let i = 0; i < 25; i++) {
                ctx.globalAlpha = .25 + i % 4 * .14;
                ctx.fillRect((i * 137.51) % width, (i * 37.17) % (height * .69), 1.4, 1.4);
            }
            ctx.globalAlpha = 1;
        }
        box(0, -.53, 0, 9.95, .14, 8.25, palette.trim);
        box(0, -.39, 0, 9.82, .32, 8.12, palette.ground);
        layer = 1;
        box(0, -.067, 0, 9.62, .048, 7.92, palette.paving,
            (point, wall) => pavement(point, wall, 16, 13));
        layer = 2;
        box(-2.37, -.014, -.71, 4.10, .05, 4.90, palette.garden);
        box(2.37, -.014, -.71, 4.10, .05, 4.90, palette.garden);
        box(0, -.014, -.71, .60, .032, 4.90, palette.stone,
            (point, wall) => pavement(point, wall, 2, 12));
        box(0, -.014, 2.88, 9.22, .036, .82, palette.stone,
            (point, wall) => pavement(point, wall, 19, 3));
        box(0, -.014, 3.66, 2.02, .044, .71, palette.stone,
            (point, wall) => pavement(point, wall, 5, 3));
        layer = 3;
        for (const x of [-1.54, 1.54]) {
            box(x, -.01, 3.62, .48, .14, .86, palette.stone);
            box(x, .13, 3.62, .40, .05, .77, palette.garden);
        }
        const buildingLayer = 4;
        layer = buildingLayer;
        if (layout.type === 'APARTMENT') {
            const columns = Math.ceil(Math.sqrt(visibleBuildings * 1.3));
            const rows = Math.ceil(visibleBuildings / columns);
            const spacing = Math.min(2.6, 7.7 / columns, 4.3 / rows);
            const floors = Math.min(layout.floors, 12);
            const windows = Math.min(layout.perFloor, 6);
            for (let i = 0; i < visibleBuildings; i++) {
                const x = (i % columns - (Math.min(columns, visibleBuildings) - 1) / 2) * spacing;
                const z = (Math.floor(i / columns) - (rows - 1) / 2) * spacing - .65;
                const finalHeight = .57 + Math.min(4.4, layout.floors * .37);
                const oldHeight = i < (previousLayout?.towers || 0)
                    ? .57 + Math.min(4.4, previousLayout.floors * .37)
                    : finalHeight * .2;
                const h = oldHeight + (finalHeight - oldHeight) * (1 - Math.pow(1 - buildAge, 3));
                const w = spacing * .77;
                const d = spacing * .68;
                shadow(x + .25, z - .10, w * .86, d * .78);
                box(x, 0, z, w + .09, .09, d + .09, palette.trim);
                box(x, .08, z, w, h, d, palette.tower, facade(floors, windows, i));
                box(x, h + .08, z, w + .10, .13, d + .10, palette.stone, roofDetail);
            }
        } else {
            const groups = layout.grouped ? Math.min(layout.towers, 26) : 1;
            const perGroup = Math.min(layout.perFloor, Math.max(1, Math.floor(42 / groups)));
            const groupColumns = groups === 1 ? 1 : Math.ceil(Math.sqrt(groups * 1.4));
            const groupRows = Math.ceil(groups / groupColumns);
            for (let group = 0; group < groups; group++) {
                const cols = Math.ceil(Math.sqrt(perGroup * 1.5));
                const rows = Math.ceil(perGroup / cols);
                const blockWidth = 8.2 / groupColumns;
                const blockDepth = 4.7 / groupRows;
                const size = Math.min(.98, blockWidth / cols, blockDepth / rows);
                for (let unit = 0; unit < perGroup; unit++) {
                    const x = -4.1 + (group % groupColumns + .5) * blockWidth + (unit % cols - (cols - 1) / 2) * size;
                    const z = -3.3 + (Math.floor(group / groupColumns) + .5) * blockDepth + (Math.floor(unit / cols) - (rows - 1) / 2) * size;
                    const existed = group < (previousLayout?.towers || 0) && unit < previousLayout.perFloor;
                    const h = size * (existed ? .68 : .22 + buildAge * .46);
                    shadow(x + size * .11, z - size * .10, size * .61, size * .56);
                    box(x, 0, z, size * .71, h, size * .73, palette.tower, facade(1, 2, group + unit));
                    box(x, h, z, size * .79, .08, size * .81, palette.stone, roofDetail);
                }
            }
        }
        // The gate and office are landmarks in every camera view.
        for (const x of [-.99, .99]) {
            shadow(x + .12, 3.40, .48, .45);
            box(x, 0, 3.52, .43, .10, .62, palette.trim);
            box(x, .10, 3.52, .32, 1.08, .50, palette.stone, (point, wall) => {
                if (wall === 'roof') return;
                surface(point, .18, .15, .82, .89, palette.trim[1]);
                surface(point, .40, .27, .60, .77, night ? '#ffcd9c' : palette.gleam);
            });
        }
        box(0, 1.18, 3.52, 2.49, .40, .59, palette.stone,
            plaque(layout.name || 'Your society', 2.49, .40));
        box(0, 1.58, 3.52, 2.58, .075, .66, palette.trim);
        shadow(2.81, 2.31, 1.25, .78);
        box(2.65, 0, 2.45, 2.01, .11, 1.44, palette.trim);
        box(2.65, .11, 2.45, 1.78, 1.02, 1.10, palette.tower, facade(1, 3, 0, true));
        box(2.65, 1.10, 2.45, 1.95, .29, 1.21, palette.stone, plaque('Management office', 1.95, .29));
        box(2.65, 1.39, 2.45, 2.02, .075, 1.28, palette.trim, roofDetail);
        [[-3.53, 2.38, .90], [-2.82, 3.42, 1.06], [-1.54, 3.62, .66], [1.54, 3.62, .67],
            [3.85, 3.00, .87], [-4.1, -2.40, .85], [4.1, -2.37, .94]].forEach(([x, z, h]) => tree(x, z, h));

        faces.sort((a, b) => a.layer - b.layer || a.depth - b.depth);
        function paint(entry) {
            polygon(entry.points, entry.color, entry.edge);
            if (entry.detail) entry.detail();
        }
        faces.filter(entry => entry.layer < buildingLayer).forEach(paint);
        shadows.forEach(paintShadow => paintShadow());
        faces.filter(entry => entry.layer === buildingLayer).forEach(paint);
    }

    function render(time) {
        frame = 0;
        if (!ctx || !width || !height || !layout) return;
        const target = views[step];
        const interval = Math.max(0, Math.min(48, time - lastTime));
        const ease = motion.matches ? 1 : 1 - Math.exp(-interval / 205);
        lastTime = time;
        camera = camera.map((value, index) => value + (target[index] - value) * ease);
        draw(time);
        if (!motion.matches && (camera.some((value, index) => Math.abs(value - target[index]) > .003) || time - buildStarted < 540)) requestRender();
    }

    function requestRender() {
        if (ctx && !frame) frame = requestAnimationFrame(render);
    }

    function resize() {
        if (!ctx) return;
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const ratio = Math.min(devicePixelRatio || 1, 3);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        requestRender();
    }

    theme.addEventListener('click', () => setTheme(!night, true));
    try { setTheme(sessionStorage.getItem('societease-theme') === 'night', false); } catch (error) { setTheme(false, false); }
    document.addEventListener('tour-step', () => syncChapter(true));
    document.addEventListener('tour-layout', readLayout);
    form?.addEventListener('input', (event) => {
        if (event.target.id === 'societyName') readLayout();
        if (event.target.closest('#panel-2')) updatePreview();
    });
    motion.addEventListener('change', requestRender);
    new ResizeObserver(resize).observe(canvas);
    readLayout();
    syncChapter(false);
    resize();
})();
