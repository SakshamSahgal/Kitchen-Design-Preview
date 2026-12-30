/* global THREE */
window.prepareKitchenInteractions = function (studio) {
  const motions = new Map();
  const actions = [];
  studio.actions = actions;
  studio.moveTo = (object, property, value, immediate = false) => {
    studio.invalidateShadows();
    let properties = motions.get(object);
    if (!properties) motions.set(object, properties = new Map());
    const previous = properties.get(property);
    if (previous) previous.resolve(false);
    if (immediate || Math.abs(object[property] - value) < 0.000001) {
      properties.delete(property);
      object[property] = value;
      return Promise.resolve(true);
    } else {
      return new Promise(resolve => properties.set(property, {
        start: object[property], end: value, time: performance.now(), resolve
      }));
    }
  };
  studio.updateAnimations = now => {
    if (motions.size) studio.invalidateShadows();
    motions.forEach((properties, object) => {
      properties.forEach((motion, property) => {
        const t = Math.min(1, (now - motion.time) / 420);
        object[property] = THREE.MathUtils.lerp(motion.start, motion.end, t * t * (3 - 2 * t));
        if (t === 1) {
          properties.delete(property);
          motion.resolve(true);
        }
      });
      if (!properties.size) motions.delete(object);
    });
  };
  studio.registerAction = (roots, action) => {
    action.roots = Array.isArray(roots) ? roots : [roots];
    action.roots.forEach(root => { root.userData.interaction = action; });
    action.toggle = () => action.setOpen(!action.getOpen());
    actions.push(action);
    return action;
  };
};

window.bindKitchenInteractions = function (studio, camera, canvas) {
  const raycaster = new THREE.Raycaster();
  let down;
  let hovered;
  let highlighted = [];
  const hint = document.getElementById('interaction-hint');
  function visibleHit(hit) {
    if (!hit.object.isMesh) return false;
    for (let object = hit.object; object; object = object.parent) {
      if (!object.visible || object.userData.pickThrough) return false;
    }
    const material = Array.isArray(hit.object.material) ?
      hit.object.material[hit.face.materialIndex] : hit.object.material;
    return !material.clippingPlanes || material.clippingPlanes.every(p => p.distanceToPoint(hit.point) >= 0);
  }
  function pick(x, y) {
    studio.scene.updateMatrixWorld(true);
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(
      (x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1
    ), camera);
    return raycaster.intersectObjects([studio.design, studio.room], true).find(visibleHit);
  }
  function actionFor(hit) {
    for (let object = hit && hit.object; object; object = object.parent) {
      if (object.userData.interaction) return object.userData.interaction;
    }
    return null;
  }
  function clearHighlight() {
    highlighted.forEach(({ mesh, original, copies }) => {
      if (mesh.material === copies) mesh.material = original;
      (Array.isArray(copies) ? copies : [copies]).forEach(material => material.dispose());
    });
    highlighted = [];
  }
  function hover(action) {
    if (action === hovered) return;
    clearHighlight();
    hovered = action;
    canvas.style.cursor = action ? 'pointer' : '';
    hint.hidden = !action;
    if (!action) return;
    hint.textContent = action.label + ' - click to ' + (action.getOpen() ? 'close / turn off' : 'open / turn on');
    const meshes = new Set();
    action.roots.forEach(root => root.traverse(mesh => { if (mesh.isMesh && mesh.visible) meshes.add(mesh); }));
    meshes.forEach(mesh => {
      const original = mesh.material;
      const tint = material => {
        const copy = material.clone();
        if (copy.emissive) {
          copy.emissive.lerp(new THREE.Color(0x43b9a2), 0.3);
          copy.emissiveIntensity = Math.max(0.55, copy.emissiveIntensity);
        }
        return copy;
      };
      const copies = Array.isArray(original) ? original.map(tint) : tint(original);
      highlighted.push({ mesh, original, copies });
      mesh.material = copies;
    });
  }
  function activate(action) {
    hover(null);
    action.toggle();
    document.getElementById('selection').textContent =
      action.label + ': ' + (action.getOpen() ? 'open / on' : 'closed / off') + '. ' + (action.note || '');
  }
  canvas.addEventListener('pointermove', event => {
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) {
      down.dragged = true;
      hover(null);
      return;
    }
    hover(actionFor(pick(event.clientX, event.clientY)));
  });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    down = { x: event.clientX, y: event.clientY, id: event.pointerId,
      action: actionFor(pick(event.clientX, event.clientY)), dragged: false };
  });
  canvas.addEventListener('pointerup', event => {
    const press = down;
    down = null;
    if (!press || event.button !== 0 || event.pointerId !== press.id || press.dragged ||
        Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) return;
    const hit = pick(event.clientX, event.clientY);
    const action = actionFor(hit);
    if (action && action === press.action) return activate(action);
    for (let object = hit && hit.object; object; object = object.parent) {
      if (!object.userData.module) continue;
      const info = object.userData.module;
      document.getElementById('selection').textContent = info.name + ' | ' + info.size + '. ' + info.note;
      break;
    }
  });
  canvas.addEventListener('pointerleave', () => hover(null));
  canvas.addEventListener('pointercancel', () => { down = null; hover(null); });
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Interactive kitchen. Hover and click fittings to operate; drag to orbit.');
  canvas.addEventListener('keydown', event => {
    if (hovered && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      activate(hovered);
    }
    if (event.key === 'Escape') hover(null);
  });
  studio.interactionAt = (x, y) => actionFor(pick(x, y));
  studio.clearHover = () => hover(null);
};

window.addKitchenFaucetInteraction = function (studio, fixture) {
  const names = ['Pull-out mixer base', 'High-arc pull-out mixer', 'Pull-out spray head',
    'Spray head button', 'Control dial 1', 'Dial index 1'];
  const roots = names.map(name => fixture.fittings.getObjectByName(name));
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 32;
  textureCanvas.height = 128;
  const context = textureCanvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 32, 0);
  gradient.addColorStop(0, '#659caf');
  gradient.addColorStop(0.35, '#e8ffff');
  gradient.addColorStop(0.6, '#93d2df');
  gradient.addColorStop(1, '#e4faff');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 32, 128);
  context.fillStyle = '#ffffff88';
  for (let i = 0; i < 8; i++) context.fillRect(i * 19 % 32, i * 31 % 128, 2, 20);
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.wrapT = THREE.RepeatWrapping;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 428, 16),
    new THREE.MeshPhysicalMaterial({
      name: 'Running tap water', color: 0xb8e6ef, transparent: true, opacity: 0.55,
      map: texture, roughness: 0.08, metalness: 0, clearcoat: 1, depthWrite: false
    }));
  water.name = 'Illustrative running mixer water';
  water.position.set(210, 26, -370);
  water.visible = false;
  water.userData.pickThrough = true;
  water.userData.noExport = true;
  fixture.group.add(water);
  const lever = studio.box(fixture.fittings, 'Mixer control lever', 31, 205, 38, 8, 35, 5, 'sinkChrome');
  const pivot = new THREE.Group();
  pivot.position.set(35, 38, -210);
  fixture.fittings.add(pivot);
  pivot.attach(lever);
  roots.push(pivot);
  let running = false;
  const button = document.getElementById('faucet-toggle');
  const action = studio.registerAction(roots, {
    id: 'mixer', label: 'Mixer faucet', note: 'Illustrative water flow; not a plumbing simulation.',
    getOpen: () => running,
    setOpen: (open, immediate = false) => {
      running = open;
      water.visible = open;
      studio.moveTo(pivot.rotation, 'y', open ? Math.PI / 3 : 0, immediate);
      button.textContent = open ? 'Turn faucet off' : 'Turn faucet on';
      button.setAttribute('aria-pressed', String(open));
    }
  });
  button.onclick = action.toggle;
  studio.faucet = { action, water, lever: pivot };
  studio.updateFaucet = now => { if (running) texture.offset.y = -(now % 2000) / 250; };
};
