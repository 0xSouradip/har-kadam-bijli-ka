/**
 * HAR KADAM BIJLI KA - Scroll-Controlled 3D Sunrise Railway Station
 * Stylized low-poly Indian railway platform with bifacial solar roof,
 * kinetic footstep tiles, energy pulses to power hub, and arriving train.
 */
(() => {
    const container = document.getElementById('opening-3d');
    const canvas = document.getElementById('station3dCanvas');
    if (!container || !canvas || typeof THREE === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    // -------------------------------------------------------------------------
    // 1. Renderer, Scene & Camera
    // -------------------------------------------------------------------------
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isMobile,
        powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = !isMobile && !prefersReducedMotion;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xd89f8c, 0.0058);

    const camera = new THREE.PerspectiveCamera(
        isMobile ? 58 : 48,
        window.innerWidth / window.innerHeight,
        0.5,
        450
    );

    // -------------------------------------------------------------------------
    // 2. Sunrise Sky Dome & Low Sun Glow
    // -------------------------------------------------------------------------
    const skyGeo = new THREE.SphereGeometry(320, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
            uHorizonColor: { value: new THREE.Color(0xf7b078) }, // warm peach-gold
            uMidColor: { value: new THREE.Color(0xc58a99) },     // soft pink-grey
            uZenithColor: { value: new THREE.Color(0x1f2b42) },  // calm dawn slate
            uSunDir: { value: new THREE.Vector3(95, 16, -150).normalize() },
            uSunGlow: { value: new THREE.Color(0xffe19c) },
        },
        vertexShader: `
            varying vec3 vWorldPos;
            void main() {
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform vec3 uHorizonColor;
            uniform vec3 uMidColor;
            uniform vec3 uZenithColor;
            uniform vec3 uSunDir;
            uniform vec3 uSunGlow;
            varying vec3 vWorldPos;
            void main() {
                vec3 dir = normalize(vWorldPos);
                float h = clamp(dir.y, 0.0, 1.0);
                vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
                col = mix(col, uZenithColor, smoothstep(0.22, 0.85, h));
                float sunAmt = max(dot(dir, uSunDir), 0.0);
                col += uSunGlow * pow(sunAmt, 14.0) * 0.45;
                col += uSunGlow * pow(sunAmt, 120.0) * 0.7;
                gl_FragColor = vec4(col, 1.0);
            }
        `,
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Sun disc + procedural radial halo
    const sunPos = new THREE.Vector3(95, 16, -150);
    const sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(9, 24),
        new THREE.MeshBasicMaterial({ color: 0xfff0c2, fog: false })
    );
    sunDisc.position.copy(sunPos);
    sunDisc.lookAt(0, 0, 0);
    scene.add(sunDisc);

    function createRadialGlowTexture(inner, mid, outer) {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
        g.addColorStop(0, inner);
        g.addColorStop(0.4, mid);
        g.addColorStop(1, outer);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    }

    const sunHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createRadialGlowTexture('rgba(255,232,165,0.85)', 'rgba(247,168,100,0.32)', 'rgba(247,168,100,0)'),
            transparent: true,
            depthWrite: false,
            fog: false,
            blending: THREE.AdditiveBlending,
        })
    );
    sunHalo.position.copy(sunPos);
    sunHalo.scale.set(78, 78, 1);
    scene.add(sunHalo);

    // -------------------------------------------------------------------------
    // 3. Lighting (Warm Sunrise Key + Dawn Hemisphere)
    // -------------------------------------------------------------------------
    const hemiLight = new THREE.HemisphereLight(0xffd7b5, 0x243447, 0.78);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffc785, 1.55);
    sunLight.position.set(60, 28, -70);
    if (renderer.shadowMap.enabled) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 1024;
        sunLight.shadow.mapSize.height = 1024;
        sunLight.shadow.camera.near = 10;
        sunLight.shadow.camera.far = 180;
        sunLight.shadow.camera.left = -55;
        sunLight.shadow.camera.right = 55;
        sunLight.shadow.camera.top = 35;
        sunLight.shadow.camera.bottom = -35;
        sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    // Warm bounce fill from platform side
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.32);
    fillLight.position.set(-40, 20, 40);
    scene.add(fillLight);

    // -------------------------------------------------------------------------
    // 4. Ground, Ballast, Rails & Sleepers
    // -------------------------------------------------------------------------
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(420, 420),
        new THREE.MeshStandardMaterial({ color: 0x2b2c34, roughness: 0.96, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Distant low-poly horizon hills for depth
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b3847, roughness: 0.95, flatShading: true });
    [
        { x: -90, z: -130, r: 42, h: 16 },
        { x: -20, z: -145, r: 52, h: 20 },
        { x: 45, z: -160, r: 45, h: 13 },
        { x: 135, z: -140, r: 50, h: 18 },
    ].forEach(h => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(h.r, h.h, 6), hillMat);
        cone.position.set(h.x, h.h * 0.45, h.z);
        scene.add(cone);
    });

    // Gravel ballast bed
    const ballast = new THREE.Mesh(
        new THREE.BoxGeometry(240, 0.25, 11),
        new THREE.MeshStandardMaterial({ color: 0x3a373a, roughness: 0.98 })
    );
    ballast.position.set(0, 0.12, 9.2);
    ballast.receiveShadow = true;
    scene.add(ballast);

    // Twin tracks (Track 1 at z=6.6, Track 2 at z=11.6)
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa5b4, metalness: 0.8, roughness: 0.32 });
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4b433d, roughness: 0.9 });
    const sleeperCount = isMobile ? 75 : 130;
    const sleeperGeo = new THREE.BoxGeometry(0.42, 0.16, 2.5);

    [6.6, 11.6].forEach(trackZ => {
        [-0.78, 0.78].forEach(offset => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(240, 0.14, 0.1), railMat);
            rail.position.set(0, 0.36, trackZ + offset);
            scene.add(rail);
        });

        const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < sleeperCount; i++) {
            const x = -115 + (i / (sleeperCount - 1)) * 230;
            dummy.position.set(x, 0.25, trackZ);
            dummy.updateMatrix();
            sleepers.setMatrixAt(i, dummy.matrix);
        }
        sleepers.receiveShadow = true;
        scene.add(sleepers);
    });

    // -------------------------------------------------------------------------
    // 5. Railway Platform & Simple Station Building
    // -------------------------------------------------------------------------
    const stationGroup = new THREE.Group();
    scene.add(stationGroup);

    // Main concrete platform
    const platform = new THREE.Mesh(
        new THREE.BoxGeometry(108, 1.15, 10.4),
        new THREE.MeshStandardMaterial({ color: 0x515866, roughness: 0.88 })
    );
    platform.position.set(0, 0.575, -0.8);
    platform.receiveShadow = true;
    platform.castShadow = true;
    stationGroup.add(platform);

    // Yellow safety tactile strip along platform edge
    const safetyStrip = new THREE.Mesh(
        new THREE.BoxGeometry(108, 0.03, 0.32),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.6 })
    );
    safetyStrip.position.set(0, 1.16, 4.15);
    stationGroup.add(safetyStrip);

    // Entrance steps at back of platform
    for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(
            new THREE.BoxGeometry(14, 0.36, 0.8),
            new THREE.MeshStandardMaterial({ color: 0x5c6473, roughness: 0.85 })
        );
        step.position.set(-22, 0.2 + s * 0.34, -7.8 + s * 0.72);
        step.receiveShadow = true;
        stationGroup.add(step);
    }

    // Simple Indian Railway Station Building
    const buildingGroup = new THREE.Group();
    buildingGroup.position.set(-18, 0, -13.2);
    stationGroup.add(buildingGroup);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9c2a6, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x9b4d3c, roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({
        color: 0xffd28a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.25,
    });

    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(26, 6.4, 7.2), wallMat);
    mainHall.position.y = 3.2;
    mainHall.castShadow = true;
    mainHall.receiveShadow = true;
    buildingGroup.add(mainHall);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(26.8, 0.7, 7.8), trimMat);
    parapet.position.y = 6.7;
    buildingGroup.add(parapet);

    // Entrance portico
    const portico = new THREE.Mesh(new THREE.BoxGeometry(11, 0.45, 3.6), trimMat);
    portico.position.set(-4, 4.3, 4.8);
    portico.castShadow = true;
    buildingGroup.add(portico);

    [-8.5, 0.5].forEach(px => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.3, 0.45), wallMat);
        col.position.set(px, 2.15, 6.2);
        buildingGroup.add(col);
    });

    // Warm lit station windows
    for (let w = -9; w <= 9; w += 4.5) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 0.15), glassMat);
        win.position.set(w, 3.3, 3.62);
        buildingGroup.add(win);
    }

    // Classic yellow/amber Indian Railways station signboard
    const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 1.05, 0.2),
        new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.35,
            roughness: 0.4,
        })
    );
    signBoard.position.set(-4, 5.4, 3.7);
    buildingGroup.add(signBoard);

    // -------------------------------------------------------------------------
    // 6. Metal Shed Roof Covered in Bifacial Solar Panels
    // -------------------------------------------------------------------------
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.45 });
    const roofMetalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.55 });

    // Support pillars & trusses
    for (let x = -38; x <= 38; x += 12.6) {
        [-3.6, 2.2].forEach(z => {
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.1, 6), steelMat);
            pillar.position.set(x, 3.65, z);
            pillar.castShadow = true;
            stationGroup.add(pillar);
        });
        const truss = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 7.6), steelMat);
        truss.position.set(x, 6.1, -0.7);
        stationGroup.add(truss);
    }

    // Sloped metal shed canopy
    const canopyGroup = new THREE.Group();
    canopyGroup.position.set(0, 6.35, -0.7);
    canopyGroup.rotation.x = 0.08;
    stationGroup.add(canopyGroup);

    const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(86, 0.16, 8.8), roofMetalMat);
    shedRoof.castShadow = true;
    shedRoof.receiveShadow = true;
    canopyGroup.add(shedRoof);

    // Solar panels mounted on top of the metal shed
    const solarFrameGeo = new THREE.BoxGeometry(3.2, 0.08, 1.9);
    const solarCellMat = new THREE.MeshStandardMaterial({
        color: 0x0f2544,
        metalness: 0.72,
        roughness: 0.18,
        emissive: 0x071a33,
        emissiveIntensity: 0.35,
    });
    const solarCols = isMobile ? 16 : 23;
    const solarRows = 3;
    const solarInstanced = new THREE.InstancedMesh(solarFrameGeo, solarCellMat, solarCols * solarRows);
    const sDummy = new THREE.Object3D();
    let sIdx = 0;
    for (let r = 0; r < solarRows; r++) {
        for (let c = 0; c < solarCols; c++) {
            const px = -40 + (c / (solarCols - 1)) * 80;
            const pz = -2.6 + r * 2.55;
            sDummy.position.set(px, 0.15, pz);
            sDummy.rotation.x = 0.06;
            sDummy.updateMatrix();
            solarInstanced.setMatrixAt(sIdx++, sDummy.matrix);
        }
    }
    canopyGroup.add(solarInstanced);

    // Warm under-canopy strip lights
    for (let x = -32; x <= 32; x += 16) {
        const lamp = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 0.08, 0.25),
            new THREE.MeshBasicMaterial({ color: 0xffe4a0 })
        );
        lamp.position.set(x, -0.12, 0);
        canopyGroup.add(lamp);
    }

    // -------------------------------------------------------------------------
    // 7. Kinetic Floor Tiles & AI Microgrid Power Hub
    // -------------------------------------------------------------------------
    const powerHubPos = new THREE.Vector3(18, 1.15, -4.1);

    // Power Hub cabinet + glowing energy spire
    const hubGroup = new THREE.Group();
    hubGroup.position.copy(powerHubPos);
    stationGroup.add(hubGroup);

    const hubCabinet = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 2.5, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.35 })
    );
    hubCabinet.position.y = 1.25;
    hubCabinet.castShadow = true;
    hubGroup.add(hubCabinet);

    const hubCoreMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
        roughness: 0.2,
    });
    const hubCore = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.9, 1.16), hubCoreMat);
    hubCore.position.y = 1.25;
    hubGroup.add(hubCore);

    const hubGlowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createRadialGlowTexture('rgba(251,191,36,0.9)', 'rgba(245,158,11,0.35)', 'rgba(245,158,11,0)'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        })
    );
    hubGlowSprite.position.set(0, 1.5, 0.6);
    hubGlowSprite.scale.set(4.5, 4.5, 1);
    hubGroup.add(hubGlowSprite);

    // Conduit line from tile strip to Power Hub
    const conduit = new THREE.Mesh(
        new THREE.BoxGeometry(66, 0.025, 0.14),
        new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xd97706,
            emissiveIntensity: 0.55,
        })
    );
    conduit.position.set(-2, 1.16, -2.5);
    stationGroup.add(conduit);

    // Kinetic tiles array
    const tiles = [];
    const tileGeo = new THREE.BoxGeometry(1.35, 0.04, 1.35);
    const tileCols = isMobile ? 18 : 30;
    const tileRows = 2;

    for (let r = 0; r < tileRows; r++) {
        for (let c = 0; c < tileCols; c++) {
            const tx = -34 + (c / (tileCols - 1)) * 64;
            const tz = -1.1 + r * 1.85;
            const mat = new THREE.MeshStandardMaterial({
                color: 0x263142,
                emissive: 0xf59e0b,
                emissiveIntensity: 0.08,
                roughness: 0.4,
                metalness: 0.35,
            });
            const tile = new THREE.Mesh(tileGeo, mat);
            tile.position.set(tx, 1.16, tz);
            tile.receiveShadow = true;
            stationGroup.add(tile);
            tiles.push({
                mesh: tile,
                mat,
                x: tx,
                z: tz,
                energy: 0,
                cooldown: 0,
            });
        }
    }

    // Energy pulse pool (travels from stepped tile -> conduit -> Power Hub)
    const pulses = [];
    const pulseGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

    function spawnEnergyPulse(startX, startZ) {
        if (pulses.length > (isMobile ? 12 : 26)) return;
        const mesh = new THREE.Mesh(pulseGeo, pulseMat);
        mesh.position.set(startX, 1.24, startZ);
        stationGroup.add(mesh);
        pulses.push({
            mesh,
            startX,
            startZ,
            t: 0,
            speed: 0.9 + Math.random() * 0.4,
        });
    }

    // -------------------------------------------------------------------------
    // 8. Silhouette Commuters Walking Along Platform
    // -------------------------------------------------------------------------
    const commuters = [];
    const commuterMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const commuterCount = isMobile ? 8 : 18;

    for (let i = 0; i < commuterCount; i++) {
        const person = new THREE.Group();
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.22), commuterMat);
        torso.position.y = 1.02;
        torso.castShadow = true;
        person.add(torso);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), commuterMat);
        head.position.y = 1.54;
        head.castShadow = true;
        person.add(head);

        const legGeo = new THREE.BoxGeometry(0.12, 0.65, 0.14);
        const legL = new THREE.Mesh(legGeo, commuterMat);
        legL.position.set(-0.09, 0.33, 0);
        const legR = new THREE.Mesh(legGeo, commuterMat);
        legR.position.set(0.09, 0.33, 0);
        person.add(legL, legR);

        const dir = i % 2 === 0 ? 1 : -1;
        const startX = -32 + Math.random() * 62;
        const zLane = -1.1 + (i % 2) * 1.85 + (Math.random() - 0.5) * 0.35;
        person.position.set(startX, 1.15, zLane);
        if (dir < 0) person.rotation.y = Math.PI;
        stationGroup.add(person);

        commuters.push({
            group: person,
            legL,
            legR,
            dir,
            speed: 1.5 + Math.random() * 1.1,
            phase: Math.random() * Math.PI * 2,
        });
    }

    // -------------------------------------------------------------------------
    // 9. Stylized Low-Poly Train Slowly Arriving
    // -------------------------------------------------------------------------
    const trainGroup = new THREE.Group();
    trainGroup.position.set(-72, 0.42, 6.6);
    scene.add(trainGroup);

    const coachBodyMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.45, metalness: 0.25 });
    const coachStripeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const coachWinMat = new THREE.MeshStandardMaterial({
        color: 0xffe099,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
    });
    const locoMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.4, metalness: 0.35 });

    // Locomotive at front (+X end)
    const loco = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.05, 2.7), locoMat);
    loco.position.set(0, 1.7, 0);
    loco.castShadow = true;
    trainGroup.add(loco);

    const locoNose = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.1, 2.5), coachStripeMat);
    locoNose.position.set(7.2, 1.25, 0);
    trainGroup.add(locoNose);

    const headlight = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
    );
    headlight.position.set(8.25, 1.3, 0);
    trainGroup.add(headlight);

    // 4 passenger coaches trailing behind
    for (let c = 1; c <= 4; c++) {
        const cx = -c * 14.8;
        const coach = new THREE.Mesh(new THREE.BoxGeometry(13.8, 2.95, 2.68), coachBodyMat);
        coach.position.set(cx, 1.65, 0);
        coach.castShadow = true;
        trainGroup.add(coach);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(13.82, 0.32, 2.71), coachStripeMat);
        stripe.position.set(cx, 1.15, 0);
        trainGroup.add(stripe);

        const winStrip = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.72, 2.72), coachWinMat);
        winStrip.position.set(cx, 2.0, 0);
        trainGroup.add(winStrip);
    }

    // -------------------------------------------------------------------------
    // 10. Scroll-Controlled 5-Stage Camera Journey
    // -------------------------------------------------------------------------
    const camPosCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-42, 30, 40),    // Stage 1: High aerial view at sunrise
        new THREE.Vector3(-25, 7.2, -16),  // Stage 2: Descend toward platform entrance
        new THREE.Vector3(-12, 3.9, -0.6), // Stage 3: Glide along platform under solar roof
        new THREE.Vector3(5, 1.95, 1.85),  // Stage 4: Low camera close to glowing footstep tiles
        new THREE.Vector3(36, 9.5, 16),    // Stage 5: Lift out past platform edge toward sunrise
    ]);

    const lookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2, 2.2, -1),     // Stage 1 look
        new THREE.Vector3(-4, 3.2, -2),    // Stage 2 look
        new THREE.Vector3(16, 3.2, -0.4),  // Stage 3 look
        new THREE.Vector3(16, 1.6, -2.8),  // Stage 4 look (tiles + power hub)
        new THREE.Vector3(88, 13, -120),   // Stage 5 look (sunrise horizon)
    ]);

    const stageOverlays = Array.from(document.querySelectorAll('#opening-3d .stage-overlay'));
    const stageDots = Array.from(document.querySelectorAll('#stageProgressRail .stage-dot'));
    const scrollCue = document.getElementById('scrollCue');

    let targetProgress = 0;
    let currentProgress = 0;
    let activeStage = -1;

    function computeScrollProgress() {
        const rect = container.getBoundingClientRect();
        const scrollable = container.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return 0;
        return THREE.MathUtils.clamp(-rect.top / scrollable, 0, 1);
    }

    function updateOverlays(progress) {
        let stage = 0;
        if (progress >= 0.80) stage = 4;
        else if (progress >= 0.60) stage = 3;
        else if (progress >= 0.40) stage = 2;
        else if (progress >= 0.20) stage = 1;

        if (stage !== activeStage) {
            activeStage = stage;
            stageOverlays.forEach((el, idx) => {
                const isActive = idx === stage;
                el.classList.toggle('is-active', isActive);
                el.style.opacity = isActive ? '1' : '0';
                el.style.visibility = isActive ? 'visible' : 'hidden';
                el.style.transform = isActive ? 'translateY(0px)' : 'translateY(18px)';
            });
            stageDots.forEach((dot, idx) => {
                dot.classList.toggle('is-active', idx === stage);
            });
        }

        if (scrollCue) {
            scrollCue.style.opacity = progress > 0.04 ? '0' : '1';
        }
    }

    // Allow clicking stage dots to jump smoothly to a stage
    stageDots.forEach(dot => {
        dot.addEventListener('click', () => {
            const jump = parseFloat(dot.dataset.jump || '0');
            const scrollable = container.offsetHeight - window.innerHeight;
            const targetY = container.offsetTop + jump * scrollable;
            window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        });
    });

    window.addEventListener('scroll', () => {
        targetProgress = computeScrollProgress();
        if (prefersReducedMotion) {
            currentProgress = targetProgress;
            applyCamera(currentProgress);
            updateOverlays(currentProgress);
            renderer.render(scene, camera);
        }
    }, { passive: true });

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        if (prefersReducedMotion) renderer.render(scene, camera);
    });

    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();

    function applyCamera(p) {
        camPosCurve.getPointAt(p, tmpPos);
        lookCurve.getPointAt(p, tmpLook);
        camera.position.copy(tmpPos);
        camera.lookAt(tmpLook);
    }

    // -------------------------------------------------------------------------
    // 11. Animation Loop (Paused when scrolled past 3D section or reduced-motion)
    // -------------------------------------------------------------------------
    let isSectionVisible = true;
    const observer = new IntersectionObserver(entries => {
        isSectionVisible = entries[0].isIntersecting;
    }, { threshold: 0.01 });
    observer.observe(container);

    const clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);
        if (!isSectionVisible) return;

        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;

        // Keep scroll target synced every frame & apply smooth damping (forward and backward)
        targetProgress = computeScrollProgress();
        currentProgress += (targetProgress - currentProgress) * 0.1;
        applyCamera(currentProgress);
        updateOverlays(currentProgress);

        // Train slowly arrives into the station as scroll advances
        const trainTargetX = -56 + currentProgress * 74 + Math.sin(elapsed * 0.12) * 1.5;
        trainGroup.position.x += (trainTargetX - trainGroup.position.x) * 0.06;

        // Walk commuters & trigger kinetic tiles
        for (let i = 0; i < commuters.length; i++) {
            const c = commuters[i];
            c.group.position.x += c.dir * c.speed * dt;
            if (c.group.position.x > 34) c.group.position.x = -34;
            if (c.group.position.x < -34) c.group.position.x = 34;

            const stride = elapsed * c.speed * 4.2 + c.phase;
            c.legL.rotation.x = Math.sin(stride) * 0.45;
            c.legR.rotation.x = -Math.sin(stride) * 0.45;

            // Check nearby kinetic tile
            for (let t = 0; t < tiles.length; t++) {
                const tile = tiles[t];
                if (tile.cooldown <= 0 &&
                    Math.abs(c.group.position.x - tile.x) < 0.72 &&
                    Math.abs(c.group.position.z - tile.z) < 0.78) {
                    tile.energy = 1.0;
                    tile.cooldown = 0.65;
                    spawnEnergyPulse(tile.x, tile.z);
                }
            }
        }

        // Decay tile glow
        for (let t = 0; t < tiles.length; t++) {
            const tile = tiles[t];
            if (tile.cooldown > 0) tile.cooldown -= dt;
            if (tile.energy > 0) {
                tile.energy = Math.max(0, tile.energy - dt * 1.15);
            }
            tile.mat.emissiveIntensity = 0.08 + tile.energy * 1.65;
        }

        // Update travelling energy pulses toward Power Hub
        for (let p = pulses.length - 1; p >= 0; p--) {
            const pulse = pulses[p];
            pulse.t += dt * pulse.speed;
            if (pulse.t < 0.25) {
                // Move from tile to conduit
                const k = pulse.t / 0.25;
                pulse.mesh.position.z = THREE.MathUtils.lerp(pulse.startZ, -2.5, k);
            } else if (pulse.t < 1.0) {
                // Travel along conduit to Power Hub
                const k = (pulse.t - 0.25) / 0.75;
                pulse.mesh.position.x = THREE.MathUtils.lerp(pulse.startX, powerHubPos.x, k);
                pulse.mesh.position.z = THREE.MathUtils.lerp(-2.5, powerHubPos.z + 0.5, k);
            } else {
                stationGroup.remove(pulse.mesh);
                pulses.splice(p, 1);
            }
        }

        // Subtle pulse on Power Hub core
        hubCoreMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 3.0) * 0.3;

        renderer.render(scene, camera);
    }

    // Initial state
    targetProgress = computeScrollProgress();
    currentProgress = targetProgress;
    applyCamera(currentProgress);
    updateOverlays(currentProgress);

    if (prefersReducedMotion) {
        // Still frame with a few pre-lit kinetic tiles for visual clarity
        tiles.forEach((t, idx) => {
            if (idx % 5 === 0) t.mat.emissiveIntensity = 1.1;
        });
        trainGroup.position.x = -10;
        renderer.render(scene, camera);
    } else {
        animate();
    }
})();
