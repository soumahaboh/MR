// js/hubMenu.js — Hub central à 4 catégories (grille 2x2 sci-fi biseautée) + bouton Quitter + Slider Passthrough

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
function drawChamferedRect(ctx, x, y, w, h, cut = 18) {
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

    const FRAME_X = 24;
    const FRAME_Y = 24;
    const FRAME_W = CANVAS_W - FRAME_X * 2;
    const FRAME_H = CANVAS_H - FRAME_Y * 2;

    // Zone du titre en haut
    const HEADER_H = 92;

    // Grille 2x2 centrée avec espacement sci-fi
    const COLS = 2;
    const ROWS = 2;
    const GAP_X = 48;
    const GAP_Y = 36;

    const GRID_X = FRAME_X + 110;
    const GRID_Y = FRAME_Y + HEADER_H + 14;
    const GRID_W = FRAME_W - 220;
    const GRID_H = 696;

    const cardW = (GRID_W - GAP_X) / COLS;
    const cardH = (GRID_H - GAP_Y) / ROWS;

    // Barre du bas (intacte : QUITTER + PASSTHROUGH)
    const BOTTOM_LINE_Y = GRID_Y + GRID_H + 34;
    const EXIT_BTN = {
        x: FRAME_X + 20,
        y: BOTTOM_LINE_Y + 18,
        w: 210,
        h: 56
    };

    const SLIDER_RECT = {
        x: EXIT_BTN.x + EXIT_BTN.w + 48,
        y: EXIT_BTN.y,
        w: 420,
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

    // Les 4 catégories par défaut (tu pourras les charger depuis un JSON à l'étape suivante)
    let items = [
        { id: 'tech', title: 'TECH', subtitle: 'F1, ingénierie & machines', thumb: '' },
        { id: 'cosmos', title: 'COSMOS', subtitle: 'Planètes, étoiles & espace', thumb: '' },
        { id: 'animal', title: 'ANIMAL', subtitle: 'Biologie, ADN & protéines', thumb: '' },
        { id: 'historique', title: 'HISTORIQUE', subtitle: 'Patrimoine & monuments', thumb: '' }
    ];
    const loadedImages = {};
    let hoveredIndex = -1;
    let exitHovered = false;
    let hitZones = [];
    let isOpen = true;
    let activeModuleItem = null;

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
        items.slice(0, 4).forEach((item, index) => {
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

        // Hitbox du bouton QUITTER (intact)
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

        // Hitboxes du Slider PASSTHROUGH (intact)
        const step = 0.1;
        createHitPlane(
            SLIDER_RECT.x, SLIDER_RECT.y, 50, SLIDER_RECT.h,
            () => { sliderHovered = true; render(); },
            () => { sliderHovered = false; render(); },
            () => {
                dimLevel = applyPassthroughLevel(dimLevel - step);
                render();
            }
        );
        createHitPlane(
            SLIDER_RECT.x + SLIDER_RECT.w - 50, SLIDER_RECT.y, 50, SLIDER_RECT.h,
            () => { sliderHovered = true; render(); },
            () => { sliderHovered = false; render(); },
            () => {
                dimLevel = applyPassthroughLevel(dimLevel + step);
                render();
            }
        );

        refreshRaycasters();
    }

    function drawExitButton() {
        const { x, y, w, h } = EXIT_BTN;

        ctx.save();
        drawChamferedRect(ctx, x, y, w, h, 10);
        ctx.fillStyle = exitHovered ? UI_THEME.ultraLight : UI_THEME.bgDark;
        ctx.fill();

        if (exitHovered) {
            ctx.shadowColor = UI_THEME.baseColor;
            ctx.shadowBlur = 12;
        }
        ctx.strokeStyle = exitHovered ? UI_THEME.baseColor : UI_THEME.light;
        ctx.lineWidth = 2;
        ctx.stroke();

        drawChamferedRect(ctx, x + 4, y + 4, w - 8, h - 8, 8);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = UI_THEME.ultraLight;
        ctx.lineWidth = 1;
        ctx.stroke();

        const arrowX = x + 30;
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

        ctx.font = `600 22px ${UI_FONT}`;
        ctx.fillStyle = UI_THEME.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('QUITTER', x + w / 2 + 16, y + h / 2 + 1);
        ctx.restore();
    }

    function drawCategoryCard(item, x, y, w, h, isHovered) {
        const cut = 22;

        ctx.save();
        drawChamferedRect(ctx, x, y, w, h, cut);

        // Clip intérieur pour l'image ou le fond teinté transparent
        ctx.save();
        ctx.clip();
        const img = item.thumb ? loadedImages[item.thumb] : null;
        if (img) {
            drawImageCover(ctx, img, x, y, w, h);
            // Légère teinte sombre pour faire ressortir le titre
            ctx.fillStyle = isHovered ? 'rgba(5, 12, 20, 0.25)' : 'rgba(5, 12, 20, 0.45)';
            ctx.fillRect(x, y, w, h);
        } else {
            ctx.fillStyle = isHovered ? UI_THEME.ultraLight : UI_THEME.bgDark;
            ctx.fillRect(x, y, w, h);
        }
        ctx.restore();

        // Bordure sci-fi externe biseautée
        drawChamferedRect(ctx, x, y, w, h, cut);
        if (isHovered) {
            ctx.shadowColor = UI_THEME.baseColor;
            ctx.shadowBlur = 18;
        }
        ctx.strokeStyle = isHovered ? UI_THEME.baseColor : UI_THEME.light;
        ctx.lineWidth = isHovered ? 3.5 : 2.5;
        ctx.stroke();

        // Double liseré interne biseauté
        ctx.shadowBlur = 0;
        drawChamferedRect(ctx, x + 7, y + 7, w - 14, h - 14, cut - 4);
        ctx.strokeStyle = UI_THEME.ultraLight;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Titre de la catégorie centré
        ctx.font = `700 38px ${UI_FONT}`;
        ctx.fillStyle = UI_THEME.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.title, x + w / 2, y + h / 2 - (item.subtitle ? 14 : 0));

        // Sous-titre discret
        if (item.subtitle) {
            ctx.font = `500 20px ${UI_FONT}`;
            ctx.fillStyle = UI_THEME.baseColor;
            ctx.fillText(item.subtitle, x + w / 2, y + h / 2 + 28);
        }

        ctx.restore();
    }

    function render() {
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // 1. Double cadre sci-fi décalé
        ctx.save();
        ctx.strokeStyle = UI_THEME.light;
        ctx.lineWidth = 2;
        ctx.strokeRect(FRAME_X + 10, FRAME_Y - 10, FRAME_W, FRAME_H);

        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);

        const corner = 26;
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(FRAME_X, FRAME_Y + corner); ctx.lineTo(FRAME_X, FRAME_Y); ctx.lineTo(FRAME_X + corner, FRAME_Y);
        ctx.moveTo(FRAME_X + FRAME_W - corner, FRAME_Y); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y + corner);
        ctx.moveTo(FRAME_X, FRAME_Y + FRAME_H - corner); ctx.lineTo(FRAME_X, FRAME_Y + FRAME_H); ctx.lineTo(FRAME_X + corner, FRAME_Y + FRAME_H);
        ctx.moveTo(FRAME_X + FRAME_W - corner, FRAME_Y + FRAME_H); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y + FRAME_H); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y + FRAME_H - corner);
        ctx.stroke();
        ctx.restore();

        // 2. Titre principal en haut
        ctx.save();
        ctx.font = `700 36px ${UI_FONT}`;
        ctx.fillStyle = UI_THEME.baseColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = UI_THEME.baseColor;
        ctx.shadowBlur = 10;
        ctx.fillText('CHOISIR UNE CATÉGORIE', CANVAS_W / 2, FRAME_Y + HEADER_H / 2 + 6);
        ctx.restore();

        // 3. Les 4 cartes biseautées (2x2)
        items.slice(0, 4).forEach((item, index) => {
            const col = index % COLS;
            const row = Math.floor(index / COLS);
            const x = GRID_X + col * (cardW + GAP_X);
            const y = GRID_Y + row * (cardH + GAP_Y);
            drawCategoryCard(item, x, y, cardW, cardH, hoveredIndex === index);
        });

        // 4. Ligne de séparation + barre du bas (intacte)
        ctx.save();
        ctx.strokeStyle = UI_THEME.light;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(FRAME_X + 20, BOTTOM_LINE_Y);
        ctx.lineTo(FRAME_X + FRAME_W - 20, BOTTOM_LINE_Y);
        ctx.stroke();
        ctx.restore();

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