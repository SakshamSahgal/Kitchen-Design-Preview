/* global THREE */
window.prepareCabinetStyle = function (studio) {
  const { materials, box } = studio;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#bf9c73';
  ctx.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 100; i++) {
    const x = i * 31.7 % 128;
    ctx.strokeStyle = i % 4 ? '#795b3825' : '#f2d5a840';
    ctx.lineWidth = i % 7 ? 0.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 5, 170, x - 6, 350, x + 2, 512);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  materials.cabinetWood = new THREE.MeshStandardMaterial({
    name: 'Natural light oak cabinetry', color: 0xffffff, map: texture, roughness: 0.72
  });
  materials.cabinetInterior = new THREE.MeshStandardMaterial({
    name: 'Oak cabinet interior', color: 0xf1e3cc, map: texture, roughness: 0.82
  });
  materials.cabinetGlass = new THREE.MeshPhysicalMaterial({
    name: 'Smoked charcoal cabinet glazing - 6 mm', color: 0x34383b, transparent: true,
    opacity: 0.42, roughness: 0.06, metalness: 0, clearcoat: 1,
    clearcoatRoughness: 0.08, envMapIntensity: 0.5, side: THREE.DoubleSide, depthWrite: false
  });
  materials.cabinetHardware = new THREE.MeshStandardMaterial({
    name: 'Brushed bronze cabinet pulls', color: 0x4c3b28, metalness: 0.75, roughness: 0.35
  });
  materials.cabinetFrame = new THREE.MeshStandardMaterial({
    name: 'Satin-black glazed-door frames', color: 0x151b1a, metalness: 0.6, roughness: 0.45
  });
  materials.ledWarm = new THREE.MeshStandardMaterial({
    name: '3000K cabinet LED diffuser', color: 0xffedc8, emissive: 0xffbd63,
    emissiveIntensity: 1.6, toneMapped: false
  });
  materials.ledOff = new THREE.MeshStandardMaterial({
    name: 'Cabinet LED diffuser - off', color: 0xe9e5d9, roughness: 0.55
  });
  studio.cabinetDoors = [];
  studio.cabinetDrawers = [];
  studio.cabinetInterlocks = [];
  studio.cabinetLighting = [];
  const initiallyOpen = new URLSearchParams(location.search).get('cabinets') === 'open';
  studio.cabinetsOpen = initiallyOpen;
  studio.cabinetLightingEnabled = true;
  studio.syncCabinetLighting = () => {
    studio.invalidateShadows();
    studio.cabinetsOpen = studio.cabinetDoors.some(door => door.open) ||
      studio.cabinetDrawers.some(drawer => drawer.open);
    studio.cabinetLighting.forEach(({ parent, strip, lights, getOpen, getLevel, onMaterial, emissiveIntensity }) => {
      const level = getLevel ? getLevel() : 1;
      const on = studio.cabinetLightingEnabled && level > 0 &&
        (getOpen ? getOpen() : parent.userData.glazedDisplay || parent.userData.openStorage || parent.userData.drawerOpen ||
          studio.cabinetDoors.some(door => door.pivot.parent === parent && door.open) ||
          studio.cabinetDrawers.some(drawer => drawer.group.parent === parent && drawer.open));
      lights.forEach(light => { light.intensity = on ? light.userData.onIntensity * level : 0; });
      if (getLevel) onMaterial.emissiveIntensity = emissiveIntensity * level;
      strip.material = on ? onMaterial : materials.ledOff;
    });
    const button = document.getElementById('cabinets-toggle');
    if (button) button.textContent = studio.cabinetsOpen ? 'Close cabinets / drawers' : 'Open cabinets / drawers';
    if (studio.metrics) studio.metrics.cabinetDoorsOpen = studio.cabinetsOpen;
  };
  const setFrontOpen = (front, open, immediate) => {
    if (!immediate && front.open === open && front.transition) return front.transition;
    const generation = front.generation = (front.generation || 0) + 1;
    front.open = open;
    if (front.group) front.group.userData.drawerOpen = open;
    const peers = open ? studio.cabinetInterlocks
      .filter(pair => pair.includes(front))
      .map(pair => pair.find(item => item !== front))
      .filter(peer => peer.open || Math.abs(peer.motion.object[peer.motion.property]) > 0.001) : [];
    const closures = peers.map(peer => peer.setOpen(false, immediate));
    if (open && front.beforeOpen) closures.push(front.beforeOpen(immediate));
    if (!open && front.beforeClose) closures.push(front.beforeClose(immediate));
    studio.syncCabinetLighting();
    const move = () => front.generation === generation
      ? studio.moveTo(front.motion.object, front.motion.property, open ? front.motion.value : 0, immediate)
      : false;
    const transition = closures.length && !immediate ? Promise.all(closures).then(move) : move();
    front.transition = transition;
    Promise.resolve(transition).then(() => {
      if (front.transition === transition) front.transition = null;
    });
    return transition;
  };
  studio.registerCabinetInterlock = (first, second) => {
    const fronts = [...studio.cabinetDoors, ...studio.cabinetDrawers];
    const pair = [first, second].map(object => fronts.find(front => front.pivot === object || front.group === object));
    if (pair.some(front => !front)) throw new Error('Corner coordination needs two registered cabinet fronts');
    studio.cabinetInterlocks.push(pair);
    if (pair[0].open) pair[1].setOpen(false, true);
  };
  studio.setCabinetDoor = (pivot, open, immediate = false) => {
    const door = studio.cabinetDoors.find(item => item.pivot === pivot);
    if (!door) return;
    if (!open && studio.pocketAccess && pivot === studio.pocketAccess.door) {
      studio.setInnerPocketDoor(false, immediate);
    }
    return setFrontOpen(door, open, immediate);
  };
  studio.registerCabinetDoor = (pivot, angle, axis = 'y') => {
    const door = { pivot, angle, open: initiallyOpen,
      motion: { object: pivot.rotation, property: axis, value: angle },
      setOpen: (open, immediate) => studio.setCabinetDoor(pivot, open, immediate) };
    studio.cabinetDoors.push(door);
    pivot.rotation[axis] = initiallyOpen ? angle : 0;
    studio.registerAction(pivot, {
      id: pivot.name, label: pivot.name.replace(/\bhinge\b/, 'door').replace(/\bdoor door\b/, 'door'),
      getOpen: () => door.open,
      setOpen: (open, immediate) => studio.setCabinetDoor(pivot, open, immediate)
    });
    const cabinet = pivot.parent;
    if (!cabinet.userData.interaction) {
      studio.registerAction(cabinet, {
        id: 'cabinet:' + cabinet.name, label: cabinet.name,
        getOpen: () => studio.cabinetDoors.some(item => item.pivot.parent === cabinet && item.open),
        setOpen: (open, immediate) => studio.cabinetDoors
          .filter(item => item.pivot.parent === cabinet)
          .forEach(item => studio.setCabinetDoor(item.pivot, open, immediate))
      });
    }
    studio.syncCabinetLighting();
  };
  studio.setCabinetDrawer = (group, open, immediate = false) => {
    const drawer = studio.cabinetDrawers.find(item => item.group === group);
    if (!drawer) return;
    return setFrontOpen(drawer, open, immediate);
  };
  studio.registerCabinetDrawer = (group, travel, direction = -1) => {
    const drawer = { group, travel, open: initiallyOpen,
      motion: { object: group.position, property: 'z', value: direction * travel },
      setOpen: (open, immediate) => studio.setCabinetDrawer(group, open, immediate) };
    studio.cabinetDrawers.push(drawer);
    group.position.z = initiallyOpen ? -travel : 0;
    group.userData.drawerOpen = initiallyOpen;
    studio.registerAction(group, {
      id: group.name, label: group.name,
      getOpen: () => drawer.open,
      setOpen: (open, immediate) => studio.setCabinetDrawer(group, open, immediate)
    });
    const cabinet = group.parent;
    if (!cabinet.userData.interaction) {
      studio.registerAction(cabinet, {
        id: 'cabinet:' + cabinet.name, label: cabinet.name,
        getOpen: () => studio.cabinetDrawers.some(item => item.group.parent === cabinet && item.open),
        setOpen: (open, immediate) => studio.cabinetDrawers
          .filter(item => item.group.parent === cabinet)
          .forEach(item => studio.setCabinetDrawer(item.group, open, immediate))
      });
    }
    studio.syncCabinetLighting();
  };
  studio.profilePanel = (parent, name, points, front, depth, material = 'cabinetWood') => {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => { if (i) shape.lineTo(x, y); else shape.moveTo(x, y); });
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 400, uv.getY(i) / 1000);
    const mesh = new THREE.Mesh(geometry, materials[material]);
    mesh.name = name;
    mesh.position.z = -front - depth;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.exactClearance = true;
    parent.add(mesh);
    return mesh;
  };
  studio.registerRecessedLed = (parent, name, channel, strip, surface, intensity = 2.1,
    emitterFractions = [0.28, 0.72], lighting = {}) => {
    strip.updateWorldMatrix(true, false);
    const bounds = new THREE.Box3().setFromObject(strip);
    const size = bounds.getSize(new THREE.Vector3());
    const middle = bounds.getCenter(new THREE.Vector3());
    const lights = emitterFractions.map(fraction => {
      const x = size.x > size.z ? bounds.min.x + size.x * fraction : middle.x;
      const z = size.z > size.x ? bounds.min.z + size.z * fraction : middle.z;
      const y = surface.kind === 'horizontal' ? surface.y : surface.underside(x);
      const light = new THREE.SpotLight(0xffdfb5, intensity, lighting.distance || 2000,
        lighting.angle || 1.05, 0.8, 1.5);
      light.name = name + ' interior emitter ' + fraction;
      light.position.copy(parent.worldToLocal(new THREE.Vector3(x, y - 6, z)));
      const target = lighting.target || new THREE.Vector3(x + 25, Math.max(175, y - 850), z - 90);
      light.target.position.copy(parent.worldToLocal(target.clone()));
      light.castShadow = lighting.castShadow !== false;
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.camera.near = 8;
      light.shadow.camera.far = 2000;
      light.shadow.bias = -0.00015;
      light.shadow.normalBias = 0.6;
      light.userData.onIntensity = intensity;
      parent.add(light, light.target);
      return light;
    });
    studio.cabinetLighting.push({ parent, channel, strip, light: lights[0], lights, surface,
      getOpen: lighting.getOpen, getLevel: lighting.getLevel,
      onMaterial: strip.material, emissiveIntensity: strip.material.emissiveIntensity,
      recessedDepthMm: lighting.recessedDepthMm ?? 6 });
    studio.syncCabinetLighting();
  };
  studio.routedRectPanel = (parent, name, p, g, lighting = {}) => {
    const wood = (suffix, x, d, y, w, depth, h) => {
      if (Math.min(w, depth, h) > 0) box(parent, name + suffix, x, d, y, w, depth, h, 'cabinetInterior');
    };
    wood(' solid backing', p.x, p.d, p.y + 6, p.w, p.depth, p.h - 6);
    wood(' routed left cheek', p.x, p.d, p.y, g.x - p.x, p.depth, 6);
    wood(' routed right cheek', g.x + g.w, p.d, p.y, p.x + p.w - g.x - g.w, p.depth, 6);
    wood(' routed end 1', g.x, p.d, p.y, g.w, g.d - p.d, 6);
    wood(' routed end 2', g.x, g.d + g.depth, p.y, g.w, p.d + p.depth - g.d - g.depth, 6);
    const channel = box(parent, name + ' recessed aluminium', g.x + 0.2, g.d + 0.2, p.y + 4, g.w - 0.4, g.depth - 0.4, 2, 'metal');
    const strip = box(parent, name + ' flush diffuser', g.x + 0.5, g.d + 0.5, p.y, g.w - 1, g.depth - 1, 2, 'ledWarm');
    studio.registerRecessedLed(parent, name, channel, strip, {
      kind: 'horizontal', y: p.y, timberThicknessMm: p.h, remainingTimberMm: p.h - 6
    }, lighting.intensity, lighting.emitterFractions, lighting);
  };
  studio.profileBand = (parent, name, x1, x2, front, depth, low, high, material = 'cabinetWood') => {
    const xs = [x1, ...[1778].filter(x => x > x1 && x < x2), x2];
    return studio.profilePanel(parent, name, [
      ...xs.map(x => [x, low(x)]), ...xs.slice().reverse().map(x => [x, high(x)])
    ], front, depth, material);
  };
  studio.glazedSlopingDoor = (parent, name, width, bottom, upper) => {
    const frame = new THREE.Group();
    frame.name = name;
    parent.add(frame);
    const x1 = 2, x2 = width - 2, rail = 20;
    const inset = rail * Math.hypot(1, (upper(x2) - upper(x1)) / (x2 - x1));
    const band = (suffix, a, b, low, high) =>
      studio.profileBand(frame, name + suffix, a, b, 0, 18, low, high, 'cabinetFrame');
    band(' hinge stile', x1, x1 + rail, () => bottom, upper);
    band(' handle stile', x2 - rail, x2, () => bottom, upper);
    band(' bottom rail', x1 + rail, x2 - rail, () => bottom, () => bottom + rail);
    band(' sloping top rail', x1 + rail, x2 - rail, x => upper(x) - inset, upper);
    const pane = studio.profileBand(frame, name + ' glass pane',
      x1 + rail + 0.5, x2 - rail - 0.5, 6, 6,
      () => bottom + rail + 0.5, x => upper(x) - inset - 0.5, 'cabinetGlass');
    pane.castShadow = pane.receiveShadow = false;
    box(parent, name + ' bronze pull', width - 21, -10,
      Math.min(680, upper(width - 17) - 100), 8, 10, 64, 'cabinetHardware');
    return frame;
  };
  studio.routedSlopingTop = (parent, name, x1, x2, front, depth, top, intensity = 2.1,
    emitterFractions) => {
    const bottom = x => top(x) - 18;
    const gx1 = x1 + 20, gx2 = x2 - 20, gd = front + 40;
    const band = (suffix, a, b, d, length, low, high, mat) =>
      studio.profileBand(parent, name + suffix, a, b, d, length, low, high, mat);
    band(' front timber', x1, x2, front, 40, bottom, top);
    band(' back timber', x1, x2, gd + 12, depth - 52, bottom, top);
    band(' groove end 1', x1, gx1, gd, 12, bottom, top);
    band(' groove end 2', gx2, x2, gd, 12, bottom, top);
    band(' remaining 12 mm timber', gx1, gx2, gd, 12, x => bottom(x) + 6, top);
    const channel = band(' recessed aluminium', gx1 + 0.2, gx2 - 0.2, gd + 0.2, 11.6,
      x => bottom(x) + 4, x => bottom(x) + 6, 'metal');
    const strip = band(' flush diffuser', gx1 + 0.5, gx2 - 0.5, gd + 0.5, 11,
      bottom, x => bottom(x) + 2, 'ledWarm');
    studio.registerRecessedLed(parent, name, channel, strip, {
      kind: 'sloping', underside: bottom, timberThicknessMm: 18, remainingTimberMm: 12
    }, intensity, emitterFractions);
  };
  studio.setCabinetDoors = (open, immediate = false) => {
    if (studio.setDuctCoversOpen) studio.setDuctCoversOpen(open);
    studio.cabinetDoors.forEach(({ pivot }) => studio.setCabinetDoor(pivot, open, immediate));
    studio.cabinetDrawers.forEach(({ group }) => studio.setCabinetDrawer(group, open, immediate));
  };
  const button = document.createElement('button');
  button.id = 'cabinets-toggle';
  button.textContent = studio.cabinetsOpen ? 'Close cabinets / drawers' : 'Open cabinets / drawers';
  button.style.cssText = 'width:100%;margin-bottom:8px';
  button.onclick = () => studio.setCabinetDoors(!studio.cabinetsOpen);
  document.querySelector('.views').after(button);
  document.getElementById('cabinet-lights').onchange = event => {
    studio.cabinetLightingEnabled = event.target.checked;
    studio.syncCabinetLighting();
  };
};

window.buildAccessiblePocket = function (studio) {
  const { box, module, text, profileBand, routedSlopingTop, glazedSlopingDoor } = studio;
  const left = 1363;
  const front = 2179;
  const depth = 850;
  const bottom = 121.6;
  const roof = x => x <= 1778 ? 355.6 + 0.875 * (x - 762) : 1244.6;
  const top = x => roof(x) - 15;
  const right = left + 400;
  const pocketEnd = 2194.8;
  const pocketFront = 2230;
  const pocketDepth = 800;
  const cabinet = module(studio.design, {
    name: 'Slope-fitted cabinet with internal pocket door',
    size: '400 mm width / 850 mm fitted depth / roof-following height / 800 mm deep return',
    note: 'Black-framed clear glass outer door with an oak carcass. No shelves or internal dividers: the inner side door and blind-pocket access remain unobstructed. Recessed display lighting remains on behind the glass.',
    bounds: [1335, 1740, 101.6, 859.8, 1308, 1128],
    cabinet: true,
    zone: 'understairs'
  });
  cabinet.userData.glazedDisplay = true;
  profileBand(cabinet, 'Access cabinet left side', left, left + 18, front, depth, () => bottom, top);
  box(cabinet, 'Access cabinet bottom', left + 18, front, bottom, 382, depth, 18, 'cabinetInterior');
  routedSlopingTop(cabinet, 'Access sloping top LED', left + 18, right, front, depth, top);
  profileBand(cabinet, 'Access cabinet sloping back', left + 18, right, front + depth - 18, 18,
    () => bottom + 18, x => top(x) - 18, 'cabinetInterior');
  profileBand(cabinet, 'Internal doorway front stile', right - 18, right, front, 50,
    () => bottom + 18, x => top(x) - 18);
  profileBand(cabinet, 'Internal doorway rear jamb', right - 18, right, 2632, front + depth - 18 - 2632,
    () => bottom + 18, x => top(x) - 18);
  box(cabinet, 'Blind-pocket outer support', pocketEnd - 18, pocketFront, bottom, 18, pocketDepth,
    top(pocketEnd) - bottom, 'cabinetWood');
  profileBand(cabinet, 'Blind-pocket back', right, pocketEnd - 18, pocketFront + pocketDepth - 18, 18,
    () => bottom, top, 'cabinetInterior');
  box(cabinet, 'Blind-pocket floor', right, pocketFront, bottom, pocketEnd - right - 18, pocketDepth - 18, 18, 'cabinetInterior');
  routedSlopingTop(cabinet, 'Blind-pocket top LED', right, pocketEnd - 18, pocketFront, pocketDepth - 18, top,
    4, [0.5]);
  profileBand(cabinet, 'Scribed sloping ceiling closure', left, right, front + 19, depth - 19, top, x => roof(x) - 0.5);
  profileBand(cabinet, 'Scribed blind-pocket ceiling closure', right, pocketEnd, pocketFront, pocketDepth,
    top, x => roof(x) - 0.5);
  profileBand(cabinet, 'Access cabinet rear fitting closure', left, right, front + depth,
    3047.5 - front - depth, () => bottom, x => roof(x) - 0.5);
  profileBand(cabinet, 'Blind-pocket rear fitting closure', right, pocketEnd, pocketFront + pocketDepth,
    3047.5 - pocketFront - pocketDepth, () => bottom, x => roof(x) - 0.5);
  profileBand(cabinet, 'Continuous sloping front fascia', left, 1777.5, 2180, 18,
    top, x => roof(x) - 0.5);
  profileBand(cabinet, 'Scribed right front infill', right, 1777.5, 2180, 18,
    () => bottom, top);
  box(cabinet, 'Scribed plinth closure', left, 2180, 102.1, 1777.5 - left, 18, bottom - 102.1, 'cabinetWood');
  [[left + 24, front + 30], [left + 24, front + depth - 50],
    [right - 55, front + 30], [right - 55, front + depth - 50],
    [pocketEnd - 55, pocketFront + 30], [pocketEnd - 55, pocketFront + pocketDepth - 55]].forEach(([x, d]) => {
    box(cabinet, 'Levelling foot on existing raised base', x, d, 101.6, 30, 30, 20, 'black');
  });
  const door = new THREE.Group();
  door.name = 'Access cabinet door hinge';
  door.position.set(left, 0, -2160);
  cabinet.add(door);
  glazedSlopingDoor(door, 'Black-framed glass access door', 1777.5 - left, 104.1, x => roof(left + x) - 2.5);
  studio.registerCabinetDoor(door, -Math.PI / 2);
  const innerDoor = new THREE.Group();
  innerDoor.name = 'Internal blind-pocket door hinge';
  innerDoor.position.set(right, 0, -2232);
  cabinet.add(innerDoor);
  box(innerDoor, 'Internal blind-pocket door', 0, 2, bottom + 20, 18, 396,
    top(right) - 18 - bottom - 24, 'cabinetWood');
  box(innerDoor, 'Inner door finger recess', -2, 350, 710, 2, 36, 5, 'black');
  const access = document.createElement('button');
  access.id = 'inner-door-toggle';
  access.textContent = 'Open internal pocket door';
  access.style.cssText = 'width:100%;margin-bottom:8px';
  let innerOpen = false;
  studio.setInnerPocketDoor = (open, immediate = false) => {
    if (open) studio.setCabinetDoor(door, true, immediate);
    innerOpen = open;
    studio.moveTo(innerDoor.rotation, 'y', open ? -Math.PI / 2 : 0, immediate);
    access.textContent = open ? 'Close internal pocket door' : 'Open internal pocket door';
    if (studio.metrics) studio.metrics.internalPocketDoorOpen = open;
  };
  studio.pocketAccess = { cabinet, door, innerDoor, openingWidth: 364, sideOpeningDepth: 400,
    depth, pocketDepth, roof, top };
  const innerAction = studio.registerAction(innerDoor, {
    id: 'inner-pocket', label: 'Internal pocket door',
    getOpen: () => innerOpen, setOpen: studio.setInnerPocketDoor
  });
  access.onclick = innerAction.toggle;
  document.getElementById('cabinets-toggle').after(access);
  text('ONE INNER DOOR / NO SHELVES', 1740, 2410, 1300, 750);
  text('BLACK-FRAMED GLASS / OAK INTERIOR', 1545, 2115, 1310, 650);
  return cabinet;
};

window.buildLowerTriangularCabinets = function (studio) {
  const { box, module, profileBand, routedSlopingTop, routedRectPanel, glazedSlopingDoor } = studio;
  const roof = studio.pocketAccess.roof;
  const top = x => roof(x) - 15;
  const front = 2179, bottom = 121.6, depth = 850, width = 300;
  studio.triangularCabinets = [763, 1063].map((left, index) => {
    const right = left + width;
    const name = 'Triangular hinged cabinet ' + (index + 1);
    const cabinet = module(studio.design, {
      name, size: '300 mm width / 850 mm fitted depth / custom sloping top',
      note: 'Black-framed clear glass front with an oak carcass, shelves and recessed warm lighting above each storage level. Custom full-depth carcass and fitted closures. Close the lowest door before using the approach.',
      bounds: [left, 1835, 101.6, width, 1213, roof(right) - 101.6],
      cabinet: true, zone: 'understairs'
    });
    cabinet.userData.glazedDisplay = true;
    profileBand(cabinet, name + ' left side', left, left + 18, front, depth, () => bottom, top);
    profileBand(cabinet, name + ' right side', right - 18, right, front, depth, () => bottom, top);
    box(cabinet, name + ' floor', left + 18, front, bottom, width - 36, depth, 18, 'cabinetInterior');
    profileBand(cabinet, name + ' back', left + 18, right - 18, front + depth - 18, 18,
      () => bottom + 18, x => top(x) - 18, 'cabinetInterior');
    routedSlopingTop(cabinet, name + ' recessed LED', left + 18, right - 18, front, depth, top,
      index ? 2.1 : 1.7, [0.5]);
    const shelfHeights = index ? [244, 470] : [244];
    shelfHeights.forEach((y, shelfIndex) => {
      const p = { x: left + 19, d: front + 24, y, w: width - 38, depth: 780, h: 18 };
      routedRectPanel(cabinet, name + ' shelf ' + (shelfIndex + 1), p,
        { x: p.x + 18, d: p.d + 22, w: p.w - 36, depth: 12 },
        { intensity: index ? 1 : 0.8, emitterFractions: [0.5] });
    });
    profileBand(cabinet, name + ' roof closure', left, right, front + 19, depth - 19, top, x => roof(x) - 0.5);
    profileBand(cabinet, name + ' rear fitting closure', left, right, front + depth,
      3047.5 - front - depth, () => bottom, x => roof(x) - 0.5);
    profileBand(cabinet, name + ' sloping fascia', left, right, 2180, 18, top, x => roof(x) - 0.5);
    box(cabinet, name + ' plinth closure', left, 2180, 102.1, width, 18, bottom - 102.1, 'cabinetWood');
    for (const x of [left + 24, right - 54]) for (const d of [front + 30, front + depth - 60]) {
      box(cabinet, name + ' levelling foot', x, d, 101.6, 30, 30, 20, 'black');
    }
    const door = new THREE.Group();
    door.name = name + ' hinge';
    door.position.set(left, 0, -2160);
    door.userData.approachSwing = index === 0;
    cabinet.add(door);
    const leaf = glazedSlopingDoor(door, name + ' glazed door', width, 104.1, x => roof(left + x) - 2.5);
    studio.registerCabinetDoor(door, -Math.PI / 2);
    return { cabinet, door, leaf, left, right, width, depth, shelfHeights };
  });
};
