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
  materials.ledWarm = new THREE.MeshStandardMaterial({
    name: '3000K cabinet LED diffuser', color: 0xffedc8, emissive: 0xffbd63,
    emissiveIntensity: 1.6, toneMapped: false
  });
  materials.ledOff = new THREE.MeshStandardMaterial({
    name: 'Cabinet LED diffuser - off', color: 0xe9e5d9, roughness: 0.55
  });
  studio.cabinetDoors = [];
  studio.cabinetLighting = [];
  const initiallyOpen = new URLSearchParams(location.search).get('cabinets') !== 'closed';
  studio.cabinetsOpen = initiallyOpen;
  studio.cabinetLightingEnabled = true;
  studio.syncCabinetLighting = () => {
    studio.invalidateShadows();
    studio.cabinetsOpen = studio.cabinetDoors.some(door => door.open);
    studio.cabinetLighting.forEach(({ parent, strip, lights }) => {
      const on = studio.cabinetLightingEnabled &&
        studio.cabinetDoors.some(door => door.pivot.parent === parent && door.open);
      lights.forEach(light => { light.intensity = on ? light.userData.onIntensity : 0; });
      strip.material = on ? materials.ledWarm : materials.ledOff;
    });
    const button = document.getElementById('cabinets-toggle');
    if (button) button.textContent = studio.cabinetsOpen ? 'Close cabinet doors' : 'Open cabinet doors';
    if (studio.metrics) studio.metrics.cabinetDoorsOpen = studio.cabinetsOpen;
  };
  studio.setCabinetDoor = (pivot, open, immediate = false) => {
    const door = studio.cabinetDoors.find(item => item.pivot === pivot);
    if (!door) return;
    if (!open && studio.pocketAccess && pivot === studio.pocketAccess.door) {
      studio.setInnerPocketDoor(false, immediate);
    }
    door.open = open;
    studio.moveTo(pivot.rotation, 'y', open ? door.angle : 0, immediate);
    studio.syncCabinetLighting();
  };
  studio.registerCabinetDoor = (pivot, angle) => {
    const door = { pivot, angle, open: initiallyOpen };
    studio.cabinetDoors.push(door);
    pivot.rotation.y = initiallyOpen ? angle : 0;
    studio.registerAction(pivot, {
      id: pivot.name, label: pivot.name.replace(' door hinge', ' door').replace(' hinge', ' door'),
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
  studio.registerRecessedLed = (parent, name, channel, strip, surface) => {
    strip.updateWorldMatrix(true, false);
    const bounds = new THREE.Box3().setFromObject(strip);
    const size = bounds.getSize(new THREE.Vector3());
    const middle = bounds.getCenter(new THREE.Vector3());
    const lights = [0.28, 0.72].map(fraction => {
      const x = size.x > size.z ? bounds.min.x + size.x * fraction : middle.x;
      const z = size.z > size.x ? bounds.min.z + size.z * fraction : middle.z;
      const y = surface.kind === 'horizontal' ? surface.y : surface.underside(x);
      const light = new THREE.SpotLight(0xffdfb5, 2.1, 2000, 1.05, 0.8, 1.5);
      light.name = name + ' shadowed interior emitter ' + fraction;
      light.position.set(x, y - 6, z);
      light.target.position.set(x + 25, Math.max(175, y - 850), z - 90);
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.camera.near = 8;
      light.shadow.camera.far = 2000;
      light.shadow.bias = -0.00015;
      light.shadow.normalBias = 0.6;
      light.userData.onIntensity = 2.1;
      parent.add(light, light.target);
      return light;
    });
    studio.cabinetLighting.push({ parent, channel, strip, light: lights[0], lights, surface, recessedDepthMm: 6 });
    studio.syncCabinetLighting();
  };
  studio.routedRectPanel = (parent, name, p, g) => {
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
    });
  };
  studio.profileBand = (parent, name, x1, x2, front, depth, low, high, material = 'cabinetWood') => {
    const xs = [x1, ...[1778].filter(x => x > x1 && x < x2), x2];
    return studio.profilePanel(parent, name, [
      ...xs.map(x => [x, low(x)]), ...xs.slice().reverse().map(x => [x, high(x)])
    ], front, depth, material);
  };
  studio.routedSlopingTop = (parent, name, x1, x2, front, depth, top) => {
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
    });
  };
  studio.setCabinetDoors = (open, immediate = false) => {
    studio.cabinetDoors.forEach(({ pivot }) => studio.setCabinetDoor(pivot, open, immediate));
  };
  const button = document.createElement('button');
  button.id = 'cabinets-toggle';
  button.textContent = studio.cabinetsOpen ? 'Close cabinet doors' : 'Open cabinet doors';
  button.style.cssText = 'width:100%;margin-bottom:8px';
  button.onclick = () => studio.setCabinetDoors(!studio.cabinetsOpen);
  document.querySelector('.views').after(button);
  document.getElementById('cabinet-lights').onchange = event => {
    studio.cabinetLightingEnabled = event.target.checked;
    studio.syncCabinetLighting();
  };
};

window.buildAccessiblePocket = function (studio) {
  const { box, module, text, profileBand, profilePanel, routedSlopingTop } = studio;
  const left = 1358;
  const front = 2179;
  const bottom = 121.6;
  const roof = x => x <= 1778 ? 355.6 + 0.875 * (x - 762) : 1244.6;
  const top = x => roof(x) - 15;
  const right = left + 400;
  const pocketEnd = 2194.8;
  const pocketFront = 2230;
  const pocketDepth = 580;
  const cabinet = module(studio.design, {
    name: 'Slope-fitted cabinet with internal pocket door',
    size: '400 mm width / 600 mm depth / roof-following height / unpartitioned return',
    note: 'No shelves or internal dividers. Trapezoidal outer door follows the existing triangle. One inner side door opens into the unpartitioned blind pocket. Recessed LEDs are flush with routed timber.',
    bounds: [1335, 1740, 101.6, 859.8, 1070, 1128],
    cabinet: true,
    zone: 'understairs'
  });
  profileBand(cabinet, 'Access cabinet left side', left, left + 18, front, 600, () => bottom, top);
  box(cabinet, 'Access cabinet bottom', left + 18, front, bottom, 382, 600, 18, 'cabinetInterior');
  routedSlopingTop(cabinet, 'Access sloping top LED', left + 18, right, front, 600, top);
  profileBand(cabinet, 'Access cabinet sloping back', left + 18, right, front + 582, 18,
    () => bottom + 18, x => top(x) - 18, 'cabinetInterior');
  profileBand(cabinet, 'Internal doorway front stile', right - 18, right, front, 50,
    () => bottom + 18, x => top(x) - 18);
  profileBand(cabinet, 'Internal doorway rear jamb', right - 18, right, 2632, front + 582 - 2632,
    () => bottom + 18, x => top(x) - 18);
  box(cabinet, 'Blind-pocket outer support', pocketEnd - 18, pocketFront, bottom, 18, pocketDepth,
    top(pocketEnd) - bottom, 'cabinetWood');
  profileBand(cabinet, 'Blind-pocket back', right, pocketEnd - 18, pocketFront + pocketDepth - 18, 18,
    () => bottom, top, 'cabinetInterior');
  box(cabinet, 'Blind-pocket floor', right, pocketFront, bottom, pocketEnd - right - 18, pocketDepth - 18, 18, 'cabinetInterior');
  routedSlopingTop(cabinet, 'Blind-pocket top LED', right, pocketEnd - 18, pocketFront, pocketDepth - 18, top);
  profileBand(cabinet, 'Scribed sloping ceiling closure', left, right, front, 600, top, x => roof(x) - 0.5);
  profileBand(cabinet, 'Scribed blind-pocket ceiling closure', right, pocketEnd, pocketFront, pocketDepth,
    top, x => roof(x) - 0.5);
  profileBand(cabinet, 'Continuous sloping front fascia', left, 1777.5, 2161, 18,
    x => roof(x) - 40, x => roof(x) - 0.5);
  profileBand(cabinet, 'Scribed right front infill', right, 1777.5, 2161, 18,
    () => bottom, x => roof(x) - 40);
  box(cabinet, 'Scribed plinth closure', left, 2161, 102.1, 1777.5 - left, 18, bottom - 102.1, 'cabinetWood');
  [[left + 24, front + 30], [right - 55, front + 550], [pocketEnd - 55, pocketFront + 30], [pocketEnd - 55, pocketFront + 520]].forEach(([x, d]) => {
    box(cabinet, 'Levelling foot on existing raised base', x, d, 101.6, 30, 30, 20, 'black');
  });
  const door = new THREE.Group();
  door.name = 'Access cabinet door hinge';
  door.position.set(left, 0, -2159);
  cabinet.add(door);
  profilePanel(door, 'Trapezoidal oak access door', [
    [2, bottom + 2], [398, bottom + 2], [398, top(left + 398) - 3], [2, top(left + 2) - 3]
  ], -18, 18);
  box(door, 'Access door recessed finger pull', 345, -20, 710, 36, 2, 5, 'black');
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
  studio.pocketAccess = { cabinet, door, innerDoor, openingWidth: 364, sideOpeningDepth: 400, roof, top };
  const innerAction = studio.registerAction(innerDoor, {
    id: 'inner-pocket', label: 'Internal pocket door',
    getOpen: () => innerOpen, setOpen: studio.setInnerPocketDoor
  });
  access.onclick = innerAction.toggle;
  document.getElementById('cabinets-toggle').after(access);
  text('ONE INNER DOOR / NO SHELVES', 1740, 2410, 1300, 750);
  text('SLOPE-FITTED OAK FRONT', 1545, 2115, 1310, 650);
  return cabinet;
};
