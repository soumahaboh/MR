// js/homeCentral.js — Hub central à 4 catégories (design maquette sci-fi + images assets/)

import { getPassthroughLevel, applyPassthroughLevel, drawSciFiSlider } from '../../share/passthroughSlider.js?v=1';
import { UI_FONT, onFontReady } from '../../share/fonts.js';
import { UI_THEME } from '../../share/uiTheme.js';

function drawImageCover(ctx, img, x, y, w, h) {
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;

    if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) / 2;
    } else {
        sh = img.width / boxRatio;
        sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// Forme sci-fi à coins biseautés (chamfered)
function drawChamferedRect(ctx, x, y, w, h, cut = 22) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w - cut, y);
    ctx.lineTo(x + w, y + cut);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x + cut, y + h);
    ctx.lineTo(x, y + h - cut);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
}

export function initHomeMenu({ sceneEl, onSelectItem, onExit }) {
    if (!sceneEl) return null;

    const CANVAS_W = 1480;
    const CANVAS_H = 980;
    const PLANE_W = 1.84;
    const PLANE_H = 1.22;

    const FRAME_X = 28;
    const FRAME_Y = 28;
    const FRAME_W = CANVAS_W - FRAME_X * 2;
    const FRAME_H = CANVAS_H - FRAME_Y * 2;

    // Zone du titre en haut
    const HEADER_Y = FRAME_Y + 62;

    // Grille 2x2 centrée avec espacement
    const COLS = 2;
    const GAP_X = 52;
    const GAP_Y = 38;

    const GRID_X = FRAME_X + 100;
    const GRID_Y = FRAME_Y + 132;
    const GRID_W = FRAME_W - 200;
    const GRID_H = 636;

    const cardW = (GRID_W - GAP_X) / COLS;
    const cardH = (GRID_H - GAP_Y) / 2;

    // Barre du bas (QUITTER + PASSTHROUGH)
    const BOTTOM_LINE_Y = GRID_Y + GRID_H + 34;
    const EXIT_BTN = {
        x: GRID_X,
        y: BOTTOM_LINE_Y + 22,
        w: 230,
        h: 62
    };

    const SLIDER_RECT = {
        x: GRID_X + GRID_W - 440,
        y: EXIT_BTN.y,
        w: 440,
        h: EXIT_BTN.h
    };
    let dimLevel = getPassthroughLevel(0.95);
    let sliderHovered = false;
    applyPassthroughLevel(dimLevel);

    const menuEntity = document.createElement('a-entity');
    menuEntity.setAttribute('id', 'home-menu');
    menuEntity.setAttribute('position', '0 1.28 -1.65');
    sceneEl.appendChild(menuEntity);

    let moduleContainer = document.getElementById('module-container');
    if (!moduleContainer) {
        moduleContainer = document.createElement('a-entity');
        moduleContainer.setAttribute('id', 'module-container');
        moduleContainer.setAttribute('visible', 'false');
        sceneEl.appendChild(moduleContainer);
    }

    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const geo = new THREE.PlaneGeometry(PLANE_W, PLANE_H);
    const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false
    });
    menuEntity.setObject3D('mesh', new THREE.Mesh(geo, mat));

    // Les 4 catégories pointant directement vers home/assets/*.png
    const items = [
        { id: 'tech', title: 'TECH', subtitle: 'F1, ingénierie & machines', thumb: 'assets/tech.png' },
        { id: 'cosmos', title: 'COSMOS', subtitle: 'Planètes, étoiles & espace', thumb: 'assets/space.png' },
        { id: 'animal', title: 'ANIMAL', subtitle: 'Biologie, ADN & protéines', thumb: 'assets/animal.png' },
        { id: 'historique', title: 'HISTORIQUE', subtitle: 'Patrimoine & monuments', thumb: 'assets/history.png' }
    ];

    const loadedImages = {};
    let hoveredIndex = -1;
    let exitHovered = false;
    let hitZones = [];
    let isOpen = true;
    let activeModuleItem = null;

    // Préchargement des 4 miniatures
    items.forEach((item) => {
        if (item.thumb && !loadedImages[item.thumb]) {
            const img = new Image();
            img.onload = () => {
                loadedImages[item.thumb] = img;
                render();
            };
            img.src = item.thumb;
        }
    });

    function refreshRaycasters() {
        ['hand-right', 'hand-left', 'hand-right-tracking', 'hand-left-tracking'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    function setHitZonesActive(active) {
        hitZones.forEach((hz) => {
            if (active) hz.classList.add('cliquable');
            else hz.classList.remove('cliquable');
        });
        refreshRaycasters();
    }

    function createHitPlane(x, y, w, h, onEnter, onLeave, onClick) {
        const btn = document.createElement('a-plane');
        const worldW = (w / CANVAS_W) * PLANE_W;
        const worldH = (h / CANVAS_H) * PLANE_H;
        const worldX = ((x + w / 2) / CANVAS_W - 0.5) * PLANE_W;
        const worldY = (0.5 - (y + h / 2) / CANVAS_H) * PLANE_H;

        btn.setAttribute('width', worldW);
        btn.setAttribute('height', worldH);
        btn.setAttribute('position', `${worldX} ${worldY} 0.008`);
        btn.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
        if (isOpen) btn.classList.add('cliquable');

        btn.addEventListener('mouseenter', onEnter);
        btn.addEventListener('mouseleave', onLeave);
        btn.addEventListener('click', onClick);

        menuEntity.appendChild(btn);
        hitZones.push(btn);
    }

    function openModule(item) {
        activeModuleItem = item;
        close();
        moduleContainer.setAttribute('visible', 'true');

        if (typeof onSelectItem === 'function') {
            onSelectItem(item, moduleContainer);
        }
        window.dispatchEvent(new CustomEvent('hub:open-module', {
            detail: { item, container: moduleContainer }
        }));
    }

    function returnHome() {
        activeModuleItem = null;
        moduleContainer.setAttribute('visible', 'false');
        dimLevel = getPassthroughLevel(dimLevel);
        applyPassthroughLevel(dimLevel);
        open();
    }

    function updateHitZones() {
        hitZones.forEach((hz) => hz.remove());
        hitZones = [];

        // Hitboxes des 4 cartes biseautées
        items.forEach((item, index) => {
            const col = index % COLS;
            const row = Math.floor(index / COLS);
            const x = GRID_X + col * (cardW + GAP_X);
            const y = GRID_Y + row * (cardH + GAP_Y);

            createHitPlane(
                x, y, cardW, cardH,
                () => { hoveredIndex = index; render(); },
                () => { if (hoveredIndex === index) { hoveredIndex = -1; render(); } },
                () => { openModule(item); }
            );
        });

        // Hitbox du bouton QUITTER
        createHitPlane(
            EXIT_BTN.x, EXIT_BTN.y, EXIT_BTN.w, EXIT_BTN.h,
            () => { exitHovered = true; render(); },
            () => { exitHovered = false; render(); },
            () => {
                if (typeof onExit === 'function') {
                    onExit();
                } else if (sceneEl && typeof sceneEl.exitVR === 'function') {
                    sceneEl.exitVR();
                }
            }
        );

        // Hitboxes du Slider PASSTHROUGH
        const step = 0.1;
        createHitPlane(
            SLIDER_RECT.x, SLIDER_RECT.y, 56, SLIDER_RECT.h,
            () => { sliderHovered = true; render(); },
            () => { sliderHovered = false; render(); },
            () => {
                dimLevel = applyPassthroughLevel(dimLevel - step);
                render();
            }
        );
        createHitPlane(
            SLIDER_RECT.x + SLIDER_RECT.w - 56, SLIDER_RECT.y, 56, SLIDER_RECT.h,
            () => { sliderHovered = true; render(); },
            () => { sliderHovered = false; render(); },
            () => {
                dimLevel = applyPassthroughLevel(dimLevel + step);
                render();
            }
        );

        refreshRaycasters();
    }

    function drawMainFrame() {
        const cut = 46;

        ctx.save();
        // Fond verre sombre semi-transparent
        drawChamferedRect(ctx, FRAME_X, FRAME_Y, FRAME_W, FRAME_H, cut);
        ctx.fillStyle = UI_THEME.bgDark;
        ctx.fill();

        // Bordure externe principale avec lueur
        ctx.shadowColor = UI_THEME.baseColor;
        ctx.shadowBlur = 20;
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 4;
        ctx.stroke();

        // Liseré interne fin
        ctx.shadowBlur = 0;
        drawChamferedRect(ctx, FRAME_X + 12, FRAME_Y + 12, FRAME_W - 24, FRAME_H - 24, cut - 8);
        ctx.strokeStyle = UI_THEME.light;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Barres lumineuses de renfort en haut et en bas (look maquette)
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(FRAME_X + 180, FRAME_Y + 4);
        ctx.lineTo(FRAME_X + 430, FRAME_Y + 4);
        ctx.moveTo(FRAME_X + FRAME_W - 430, FRAME_Y + 4);
        ctx.lineTo(FRAME_X + FRAME_W - 180, FRAME_Y + 4);
        ctx.moveTo(FRAME_X + 260, FRAME_Y + FRAME_H - 4);
        ctx.lineTo(FRAME_X + FRAME_W - 260, FRAME_Y + FRAME_H - 4);
        ctx.stroke();
        ctx.restore();
    }

    function drawHeader() {
        const title = 'CHOISIR UNE CATÉGORIE';
        ctx.save();
        ctx.font = `700 40px ${UI_FONT}`;
        const textW = ctx.measureText(title).width;
        const padX = 36;
        const boxH = 68;
        const boxX = (CANVAS_W - textW) / 2 - padX;
        const boxY = HEADER_Y - boxH / 2;
        const boxW = textW + padX * 2;
        const bracket = 18;

        // Lignes latérales qui partent des crochets vers le cadre
        ctx.strokeStyle = UI_THEME.light;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(FRAME_X + 100, HEADER_Y);
        ctx.lineTo(boxX - 18, HEADER_Y);
        ctx.moveTo(boxX + boxW + 18, HEADER_Y);
        ctx.lineTo(FRAME_X + FRAME_W - 100, HEADER_Y);
        ctx.stroke();

        // Crochets sci-fi [  ]
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = UI_THEME.baseColor;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        // Crochet gauche
        ctx.moveTo(boxX + bracket, boxY);
        ctx.lineTo(boxX, boxY + 12);
        ctx.lineTo(boxX, boxY + boxH - 12);
        ctx.lineTo(boxX + bracket, boxY + boxH);
        // Crochet droit
        ctx.moveTo(boxX + boxW - bracket, boxY);
        ctx.lineTo(boxX + boxW, boxY + 12);
        ctx.lineTo(boxX + boxW, boxY + boxH - 12);
        ctx.lineTo(boxX + boxW - bracket, boxY + boxH);
        ctx.stroke();

        // Texte du titre
        ctx.fillStyle = UI_THEME.baseColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, CANVAS_W / 2, HEADER_Y + 2);
        ctx.restore();
    }

    function drawCategoryCard(item, x, y, w, h, isHovered) {
        const cut = 24;

        ctx.save();
        drawChamferedRect(ctx, x, y, w, h, cut);

        // Clip intérieur
        ctx.save();
        ctx.clip();

        // 1. Fond dégradé radial lumineux (effet écran holographique)
        const cx = x + w / 2;
        const cy = y + (h - 76) / 2;
        const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.55);
        grad.addColorStop(0, isHovered ? UI_THEME.light : UI_THEME.ultraLight);
        grad.addColorStop(1, UI_THEME.bgDark);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        // 2. Icône centrée et entière (sans la couper ni l'assombrir)
        const img = loadedImages[item.thumb];
        if (img) {
            const pad = 18;
            const imgRatio = img.width / img.height;
            const boxW = w - pad * 2;
            const boxH = h - pad * 2 - 64;
            const boxRatio = boxW / boxH;

            let dw = boxW, dh = boxH;
            if (imgRatio > boxRatio) {
                dh = boxW / imgRatio;
            } else {
                dw = boxH * imgRatio;
            }
            const dx = x + (w - dw) / 2;
            const dy = y + pad + (boxH - dh) / 2;
            ctx.drawImage(img, dx, dy, dw, dh);
        }

        // 3. Bandeau discret en bas pour le titre
        ctx.fillStyle = 'rgba(5, 12, 20, 0.78)';
        ctx.fillRect(x, y + h - 76, w, 76);

        ctx.restore();

        // 4. Double cadre sci-fi biseauté
        drawChamferedRect(ctx, x, y, w, h, cut);
        ctx.shadowColor = UI_THEME.baseColor;
        ctx.shadowBlur = isHovered ? 22 : 10;
        ctx.strokeStyle = isHovered ? UI_THEME.baseColor : UI_THEME.light;
        ctx.lineWidth = isHovered ? 4 : 2.8;
        ctx.stroke();

        ctx.shadowBlur = 0;
        drawChamferedRect(ctx, x + 7, y + 7, w - 14, h - 14, cut - 5);
        ctx.strokeStyle = UI_THEME.ultraLight;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 5. Titre & sous-titre en bas dans le bandeau
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 8;
        ctx.font = `700 30px ${UI_FONT}`;
        ctx.fillStyle = UI_THEME.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.title, x + w / 2, y + h - 50);

        ctx.font = `500 18px ${UI_FONT}`;
        ctx.fillStyle = UI_THEME.baseColor;
        ctx.fillText(item.subtitle, x + w / 2, y + h - 22);

        ctx.restore();
    }

    function drawExitButton() {
        const { x, y, w, h } = EXIT_BTN;

        ctx.save();
        drawChamferedRect(ctx, x, y, w, h, 14);
        ctx.fillStyle = exitHovered ? UI_THEME.ultraLight : UI_THEME.bgDark;
        ctx.fill();

        if (exitHovered) {
            ctx.shadowColor = UI_THEME.baseColor;
            ctx.shadowBlur = 14;
        }
        ctx.strokeStyle = exitHovered ? UI_THEME.baseColor : UI_THEME.light;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        drawChamferedRect(ctx, x + 5, y + 5, w - 10, h - 10, 10);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = UI_THEME.ultraLight;
        ctx.lineWidth = 1;
        ctx.stroke();

        const arrowX = x + 36;
        const arrowY = y + h / 2;
        ctx.fillStyle = UI_THEME.text;
        ctx.beginPath();
        ctx.moveTo(arrowX - 10, arrowY);
        ctx.lineTo(arrowX + 2, arrowY - 8);
        ctx.lineTo(arrowX + 2, arrowY - 3);
        ctx.lineTo(arrowX + 14, arrowY - 3);
        ctx.lineTo(arrowX + 14, arrowY + 3);
        ctx.lineTo(arrowX + 2, arrowY + 3);
        ctx.lineTo(arrowX + 2, arrowY + 8);
        ctx.closePath();
        ctx.fill();

        ctx.font = `600 24px ${UI_FONT}`;
        ctx.fillStyle = UI_THEME.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('QUITTER', x + w / 2 + 16, y + h / 2 + 1);
        ctx.restore();
    }

    function render() {
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        drawMainFrame();
        drawHeader();

        items.forEach((item, index) => {
            const col = index % COLS;
            const row = Math.floor(index / COLS);
            const x = GRID_X + col * (cardW + GAP_X);
            const y = GRID_Y + row * (cardH + GAP_Y);
            drawCategoryCard(item, x, y, cardW, cardH, hoveredIndex === index);
        });

        drawExitButton();
        drawSciFiSlider(ctx, SLIDER_RECT, dimLevel, {
            label: 'PASSTHROUGH',
            hovered: sliderHovered
        });

        texture.needsUpdate = true;
    }

    function open() {
        isOpen = true;
        menuEntity.setAttribute('visible', 'true');
        render();
        setHitZonesActive(true);
    }

    function close() {
        isOpen = false;
        hoveredIndex = -1;
        exitHovered = false;
        sliderHovered = false;
        menuEntity.setAttribute('visible', 'false');
        setHitZonesActive(false);
    }

    window.addEventListener('hub:return-home', returnHome);

    render();
    updateHitZones();
    onFontReady(() => render());

    return {
        el: menuEntity,
        moduleContainer,
        open,
        close,
        openModule,
        returnHome,
        getActiveModule: () => activeModuleItem
    };
}