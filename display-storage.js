/* global THREE */
window.populateKitchenDisplays = function (studio) {
  const { materials, box, module, routedRectPanel, glazedSlopingDoor } = studio;
  materials.displayCeramic = new THREE.MeshStandardMaterial({
    name: 'Warm ivory glazed crockery', color: 0xe9e0cc, roughness: 0.26, metalness: 0.04
  });
  materials.displayGlass = new THREE.MeshPhysicalMaterial({
    name: 'Clear drinking glass', color: 0xdce9e4, transparent: true, opacity: 0.34,
    roughness: 0.08, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false
  });
  materials.socketWhite = new THREE.MeshStandardMaterial({
    name: 'Ivory electrical accessory', color: 0xf3f0e8, roughness: 0.45
  });
  materials.basketWire = new THREE.MeshStandardMaterial({
    name: 'Brushed stainless vegetable baskets', color: 0x87908a, metalness: 0.75, roughness: 0.46
  });
  const produceModels = {};
  for (const [kind, model] of Object.entries(window.kitchenVegetableModels)) {
    const attribute = data => {
      const bytes = Uint8Array.from(atob(data.data), character => character.charCodeAt(0));
      const ArrayType = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[data.componentType];
      return new THREE.BufferAttribute(new ArrayType(bytes.buffer), data.itemSize);
    };
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) geometry.setAttribute(name, attribute(model[name]));
    geometry.setIndex(attribute(model.index));
    if (kind !== 'Onion') geometry.rotateZ(-Math.PI / 2);
    geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new THREE.Vector3());
    const scale = (kind === 'Onion' ? 75 : 100) / Math.max(size.x, size.y, size.z);
    geometry.scale(scale, scale, scale);
    geometry.computeBoundingBox();
    const center = geometry.boundingBox.getCenter(new THREE.Vector3());
    geometry.translate(-center.x, -geometry.boundingBox.min.y, -center.z);
    const image = document.createElement('img'), texture = new THREE.Texture(image);
    texture.encoding = THREE.sRGBEncoding;
    texture.flipY = false;
    texture.anisotropy = 4;
    image.onload = () => { texture.needsUpdate = true; studio.invalidateShadows(); };
    image.src = model.texture;
    // One skin texture leaves room for the scene's fourteen shadow samplers and environment.
    const material = new THREE.MeshStandardMaterial({
      name: 'Textured ' + kind + ' skin - CC0', map: texture, roughness: 0.92
    });
    materials['produce' + kind] = material;
    produceModels[kind] = { geometry, material, source: model.source };
  }
  const basketWires = (parent, name, bars) => {
    const unit = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    const p = unit.attributes.position, n = unit.attributes.normal, positions = [], normals = [];
    for (const [x, d, y, w, depth, h] of bars) {
      for (let i = 0; i < p.count; i++) {
        positions.push(x + (p.getX(i) + 0.5) * w, y + (p.getY(i) + 0.5) * h,
          -d + (p.getZ(i) - 0.5) * depth);
        normals.push(n.getX(i), n.getY(i), n.getZ(i));
      }
    }
    unit.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const mesh = new THREE.Mesh(geometry, materials.basketWire);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.exactClearance = true;
    parent.add(mesh);
    return mesh;
  };
  const lathe = (parent, name, profile, material, x = 0, y = 0, d = 0) => {
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(
      profile.map(([r, h]) => new THREE.Vector2(r, h)), 32), materials[material]);
    mesh.name = name;
    mesh.position.set(x, y, -d);
    mesh.castShadow = material !== 'displayGlass';
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const dish = (parent, kind, x, d, y, radius, count = 1) => {
    const group = new THREE.Group();
    group.name = 'Display ' + kind;
    group.position.set(x, y, -d);
    group.userData.crockery = true;
    parent.add(group);
    if (kind === 'plates') {
      for (let i = 0; i < count; i++) lathe(group, 'Ivory plate ' + (i + 1),
        [[0, 0], [radius * 0.72, 0], [radius, 4], [radius, 7], [radius * 0.88, 6], [radius * 0.6, 3], [0, 3]],
        'displayCeramic', 0, i * 7);
    } else if (kind === 'bowls') {
      for (let i = 0; i < count; i++) lathe(group, 'Ivory bowl ' + (i + 1),
        [[0, 0], [radius * 0.42, 0], [radius * 0.7, 12], [radius, 38],
          [radius - 3, 39], [radius * 0.65, 15], [radius * 0.38, 4], [0, 4]],
        'displayCeramic', 0, i * 10);
    } else if (kind === 'glass') {
      lathe(group, 'Hollow drinking glass',
        [[0, 0], [radius, 0], [radius, 104], [radius - 2, 104], [radius - 2, 5], [0, 5]], 'displayGlass');
    } else if (kind === 'cup') {
      lathe(group, 'Ivory cup',
        [[0, 0], [radius * 0.7, 0], [radius, 58], [radius - 3, 59], [radius * 0.65, 5], [0, 5]], 'displayCeramic');
      const handle = new THREE.Mesh(new THREE.TorusGeometry(17, 4, 8, 24), materials.displayCeramic);
      handle.name = 'Cup handle';
      handle.position.set(radius + 8, 32, 0);
      handle.castShadow = handle.receiveShadow = true;
      group.add(handle);
    } else if (kind === 'teapot') {
      lathe(group, 'Ivory teapot body',
        [[0, 0], [38, 0], [radius, 28], [radius, 56], [40, 82], [0, 82]], 'displayCeramic');
      lathe(group, 'Teapot lid', [[0, 0], [43, 0], [38, 8], [12, 14], [0, 14]], 'displayCeramic', 0, 82);
      lathe(group, 'Teapot lid knob', [[0, 0], [8, 0], [9, 8], [0, 10]], 'displayCeramic', 0, 96);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(30, 5, 8, 24), materials.displayCeramic);
      handle.name = 'Teapot handle';
      handle.position.set(58, 46, 0);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(8, 16, 55, 16), materials.displayCeramic);
      spout.name = 'Teapot spout';
      spout.position.set(-65, 55, 0);
      spout.rotation.z = Math.PI / 3;
      for (const mesh of [handle, spout]) {
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    return group;
  };
  studio.triangularCrockery = [];
  for (const [index, unit] of studio.triangularCabinets.entries()) {
    const place = (kind, offset, d, y, radius, count) => {
      const group = dish(unit.cabinet, kind, unit.left + offset, d, y, radius, count);
      studio.triangularCrockery.push({ group, cabinet: unit.cabinet, supportY: y });
    };
    place('plates', 150, 2324, 139.6, 96, index ? 5 : 6);
    if (!index) {
      place('bowls', 140, 2324, 262, 74, 3);
      place('cup', 205, 2480, 262, 28);
    } else {
      place('glass', 80, 2310, 262, 25);
      place('glass', 200, 2310, 262, 25);
      place('cup', 150, 2460, 262, 28);
      place('teapot', 170, 2330, 488, 58);
      place('bowls', 155, 2530, 488, 64, 2);
    }
  }
  const cabinets = [];
  const niche = { frontX: 2082.8, backX: 2336.8, startD: 939.8, endD: 1930.4 };
  const bodyEndD = 1885.1;
  for (const [index, height] of [1700, 2000].entries()) {
    const endD = bodyEndD - index * 450, startD = endD - 450;
    const name = 'Flush alcove glass cabinet ' + (index + 1);
    const cabinet = module(studio.design, {
      name, size: '450 mm width / 250 mm overall depth / ' + height + ' mm fitted height',
      note: 'Full-height black-framed glass door retained. Three shallow vegetable drawers have rectangular oak fronts with inset mesh, solid stainless sides and a ventilated base, below the 850 mm divider. Textured onions, sweet potatoes and ginger illustrate contents. Open the glass fully before extending a drawer; drawers retract before it closes. Provisional 200 mm runners are limited to 180 mm travel: confirm supplier fit, load, removal and ventilation behind glass. Flush with the unchanged 254 mm niche and stepped overhead structure; no microwave.',
      bounds: [1634, startD, 0, 698.8, 450, height], cabinet: true
    });
    cabinet.position.set(niche.frontX, 0, -endD);
    cabinet.rotation.y = -Math.PI / 2;
    cabinet.userData.glazedDisplay = true;
    box(cabinet, name + ' recessed plinth', 0, 40, 0, 450, 192, 150, 'black');
    box(cabinet, name + ' scribe plinth', index ? 450 : -45.3, 40, 0, 45.3, 192, 150, 'black');
    box(cabinet, name + ' left side', 0, 20, 150, 18, 230, height - 150, 'cabinetWood');
    box(cabinet, name + ' right side', 432, 20, 150, 18, 230, height - 150, 'cabinetWood');
    box(cabinet, name + ' back', 18, 232, 168, 414, 18, height - 186, 'cabinetInterior');
    box(cabinet, name + ' floor', 18, 20, 150, 414, 212, 18, 'cabinetInterior');
    box(cabinet, name + ' fitted side scribe', index ? 452 : -43.3, 20, 150,
      41.3, 18, height - 150, 'cabinetWood');
    const shelfHeights = index ? [850, 1200, 1550] : [850, 1200];
    let floorY = 168;
    for (const [level, y] of [...shelfHeights, height - 18].entries()) {
      cabinet.updateWorldMatrix(true, false);
      const target = cabinet.localToWorld(new THREE.Vector3(225, y === 850 ? 500 : floorY + 110, y === 850 ? -130 : -225));
      routedRectPanel(cabinet, name + ' illuminated shelf ' + (level + 1),
        { x: 18, d: 20, y, w: 414, depth: 212, h: 18 },
        { x: 38, d: 48, w: 374, depth: 12 },
        { intensity: y === 850 ? 2.6 : 2, emitterFractions: y === 850 ? [0.25, 0.75] : [0.5],
          castShadow: false, distance: y === 850 ? 1000 : 650, angle: 1.25, target });
      if (floorY >= 850) {
        dish(cabinet, level % 2 ? 'bowls' : 'plates', 225, 130, floorY, level % 2 ? 64 : 76, level % 2 ? 2 : 5);
        if (level % 2) dish(cabinet, 'glass', 105, 130, floorY, 24);
      }
      floorY = y + 18;
    }
    const door = new THREE.Group();
    door.name = name + ' hinge';
    door.position.x = index ? 0 : -43.3;
    cabinet.add(door);
    const leafName = name + ' black-framed door';
    glazedSlopingDoor(door, leafName, 493.3, 152, () => height - 2);
    door.getObjectByName(leafName + ' bronze pull').position.y = Math.min(1000, height / 2);
    studio.registerCabinetDoor(door, -Math.PI / 2);
    const frontHeight = (850 - 168 - 8) / 3;
    const baskets = [0, 1, 2].map(level => {
      const frontBottom = 170 + level * (frontHeight + 2), frontTop = frontBottom + frontHeight;
      const bottom = frontBottom + 18;
      const group = new THREE.Group(), basketName = name + ' vegetable basket ' + (level + 1);
      group.name = basketName;
      cabinet.add(group);
      const bars = [];
      for (let x = 58; x < 398; x += 12) bars.push([x, 26, frontBottom + 32, 1.4, 1.4, frontHeight - 64]);
      for (let y = frontBottom + 38; y < frontTop - 32; y += 12) bars.push([52, 26, y, 346, 1.4, 1.4]);
      for (let x = 46; x < 405; x += 14) {
        bars.push([x, 43, bottom + 6, 1.4, 174, 1.4]);
      }
      for (let d = 48; d < 215; d += 14) {
        bars.push([42, d, bottom + 6, 366, 1.4, 1.4]);
      }
      const mesh = basketWires(group, basketName + ' inset front mesh and ventilated base', bars);
      const frontFrame = new THREE.Group();
      frontFrame.name = basketName + ' rectangular oak front';
      group.add(frontFrame);
      box(frontFrame, basketName + ' oak left stile', 20, 20, frontBottom, 32, 12, frontHeight, 'cabinetWood');
      box(frontFrame, basketName + ' oak right stile', 398, 20, frontBottom, 32, 12, frontHeight, 'cabinetWood');
      box(frontFrame, basketName + ' oak bottom rail', 52, 20, frontBottom, 346, 12, 32, 'cabinetWood');
      const topRail = new THREE.Shape();
      topRail.moveTo(52, frontTop - 32);
      topRail.lineTo(398, frontTop - 32);
      topRail.lineTo(398, frontTop);
      topRail.lineTo(52, frontTop);
      topRail.closePath();
      const grip = new THREE.Path();
      grip.moveTo(171, frontTop - 26);
      grip.lineTo(279, frontTop - 26);
      grip.quadraticCurveTo(285, frontTop - 26, 285, frontTop - 20);
      grip.lineTo(285, frontTop - 14);
      grip.quadraticCurveTo(285, frontTop - 8, 279, frontTop - 8);
      grip.lineTo(171, frontTop - 8);
      grip.quadraticCurveTo(165, frontTop - 8, 165, frontTop - 14);
      grip.lineTo(165, frontTop - 20);
      grip.quadraticCurveTo(165, frontTop - 26, 171, frontTop - 26);
      topRail.holes.push(grip);
      const pullGeometry = new THREE.ExtrudeGeometry(topRail, { depth: 12, bevelEnabled: false, curveSegments: 6 });
      const uv = pullGeometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 400, uv.getY(i) / 1000);
      const pull = new THREE.Mesh(pullGeometry, materials.cabinetWood);
      pull.name = basketName + ' oak top rail';
      pull.position.z = -32;
      pull.castShadow = pull.receiveShadow = true;
      pull.userData.exactClearance = true;
      frontFrame.add(pull);
      for (const x of [40, 408]) box(group, basketName + ' solid stainless side', x, 40,
        bottom + 6, 2, 180, 140, 'basketWire');
      box(group, basketName + ' solid stainless back', 42, 218, bottom + 6, 366, 2, 140, 'basketWire');
      for (const y of [bottom, bottom + 140]) {
        for (const d of [40, 214]) box(group, basketName + ' rim', 40, d, y, 370, 6, 6, 'basketWire');
        for (const x of [40, 404]) box(group, basketName + ' side rim', x, 46, y, 6, 168, 6, 'basketWire');
      }
      for (const x of [70, 368]) box(group, basketName + ' front mounting angle', x, 30,
        bottom + 8, 12, 12, 12, 'basketWire');
      const runners = [];
      for (const x of [28, 417]) {
        runners.push(box(cabinet, basketName + ' fixed 200 mm runner', x, 32, bottom + 20, 5, 200, 26, 'metal'));
        box(group, basketName + ' moving runner', x + (x < 100 ? 6 : -6), 40, bottom + 22, 4, 180, 22, 'metal');
        for (const d of [60, 190]) {
          box(cabinet, basketName + ' runner mounting block', x < 100 ? 18 : 422, d,
            bottom + 20, 10, 20, 26, 'cabinetInterior');
          box(group, basketName + ' basket mounting tab', x < 100 ? 38 : 408, d,
            bottom + 24, x < 100 ? 6 : 7, 12, 12, 'basketWire');
        }
      }
      const kind = ['Onion', 'SweetPotato', 'Ginger'][level], model = produceModels[kind], produce = [];
      for (const x of [115, 225, 335]) for (const d of [88, 170]) {
        const vegetable = new THREE.Mesh(model.geometry, model.material);
        vegetable.name = basketName + ' textured ' + kind;
        vegetable.scale.setScalar(0.9 + ((x + d) % 13) / 100);
        vegetable.rotation.y = Math.sin(x + d) * 0.12;
        vegetable.position.set(x, bottom + 7.5, -d);
        vegetable.userData.vegetable = kind;
        vegetable.userData.source = model.source;
        vegetable.castShadow = vegetable.receiveShadow = true;
        group.add(vegetable);
        produce.push(vegetable);
      }
      studio.registerCabinetDrawer(group, 180, 1);
      const state = studio.cabinetDrawers.find(drawer => drawer.group === group);
      state.beforeOpen = immediate => studio.setCabinetDoor(door, true, immediate);
      return { group, mesh, frontFrame, pull, runners, produce, bottom,
        frontBottom, frontHeight, width: 370, frontWidth: 410, depth: 180, height: 180, travel: 180 };
    });
    const doorState = studio.cabinetDoors.find(item => item.pivot === door);
    doorState.beforeClose = immediate => Promise.all(baskets.map(basket =>
      studio.setCabinetDrawer(basket.group, false, immediate)));
    cabinets.push({ cabinet, door, height, width: 450, depth: 250, startD, endD, shelfHeights, baskets });
  }
  const service = cabinets[0].cabinet;
  const powerOutlet = box(service, 'Accessible spare power point - provisional', 48, 228, 960, 80, 4, 80, 'socketWhite');
  for (const [x, y] of [[85, 1010], [70, 986], [100, 986]]) {
    box(service, 'Power-point socket opening ' + x, x, 226, y, 6, 2, 9, 'black');
  }
  studio.alcoveDisplay = {
    cabinets, niche, width: 900, depth: 250, heights: [1700, 2000],
    appliance: null, applianceOmittedReason: 'Flush 254 mm niche is too shallow to specify a convection microwave safely',
    powerOutlet, electricalInstallationConfirmed: false,
    vegetableBasketCount: 6, vegetableRunnerInstallationConfirmed: false,
    vegetableVentilationConfirmed: false
  };
  if (new URLSearchParams(location.search).get('baskets') === 'open') {
    cabinets.forEach(unit => unit.baskets.forEach(basket => studio.setCabinetDrawer(basket.group, true, true)));
  }
  const upperLayout = [
    { left: 1805, width: 250 },
    { left: 1505, width: 300 },
    { left: 605, width: 300 },
    { left: 355, width: 250 }
  ];
  studio.upperCabinets = upperLayout.map(({ left, width }, index) => {
    const height = 300, role = 'Wall storage';
    const name = 'Upper cabinet ' + (index + 1) + ' - ' + role;
    const bottom = 2000 - height, depth = 400;
    const cabinet = module(studio.upperGroup, {
      name, size: width + ' x ' + height + ' x 400 mm opaque wall cabinet',
      note: 'Opaque hinged storage in a uniform 300 mm-high row, with centred recessed worktop lighting. All undersides have 760 mm clearance above the pan supports. No purifier or geyser is installed. Confirm the selected hob and hood installation clearances and nominal module availability before manufacture.',
      bounds: [left, 5, bottom, width, depth, height], cabinet: true
    });
    cabinet.position.set(left + width, 0, -405);
    cabinet.rotation.y = Math.PI;
    if (index >= 2) {
      window.addHoodDuctSide(studio, cabinet, name + ' left side', 0, bottom, height);
      window.addHoodDuctSide(studio, cabinet, name + ' right side', width - 18, bottom, height);
    } else {
      box(cabinet, name + ' left side', 0, 20, bottom, 18, 380, height, 'cabinetWood');
      box(cabinet, name + ' right side', width - 18, 20, bottom, 18, 380, height, 'cabinetWood');
    }
    box(cabinet, name + ' back', 18, 382, bottom + 18, width - 36, 18, height - 36, 'cabinetInterior');
    cabinet.updateWorldMatrix(true, false);
    routedRectPanel(cabinet, name + ' underside worktop LED',
      { x: 18, d: 20, y: bottom, w: width - 36, depth: 362, h: 18 },
      { x: 38, d: 195, w: width - 76, depth: 12 },
      { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 1100, angle: 1.15,
        target: new THREE.Vector3(left + width / 2, 930, -480), getOpen: () => true });
    const target = cabinet.localToWorld(new THREE.Vector3(width / 2, bottom + 108, -300));
    const ductRoofPocket = index === 2 && studio.cookingZone;
    routedRectPanel(cabinet, name + ' interior LED',
      { x: 18, d: 20, y: 1982, w: width - 36, depth: ductRoofPocket ? 90 : 362, h: 18 },
      { x: 38, d: 50, w: width - 76, depth: 12 },
      { intensity: 1.8, emitterFractions: [0.5], castShadow: false, distance: 750, angle: 1.25, target });
    if (ductRoofPocket) {
      box(cabinet, name + ' notched roof rear rail', 18, 280, 1982, width - 36, 102, 18, 'cabinetInterior');
      box(cabinet, name + ' notched roof end', 225, 110, 1982, width - 243, 170, 18, 'cabinetInterior');
    }
    dish(cabinet, 'plates', width / 2, 160, bottom + 18, 86, 5);
    const door = new THREE.Group();
    door.name = name + ' hinge';
    const rightHand = index === 1 || index === upperLayout.length - 1, offset = rightHand ? -width : 0;
    door.position.x = rightHand ? width : 0;
    cabinet.add(door);
    box(door, name + ' opaque oak door', offset + 2, 0, bottom + 2, width - 4, 18, height - 4, 'cabinetWood');
    box(door, name + ' bronze pull', offset + (rightHand ? 13 : width - 21), -10,
      bottom + height / 2 - 32, 8, 10, 64, 'cabinetHardware');
    studio.registerCabinetDoor(door, rightHand ? Math.PI / 2 : -Math.PI / 2);
    return { cabinet, door, left, width, height, depth, bottom, role,
      installationClearancesConfirmed: false };
  });
  const end = studio.upperCabinets[0];
  box(end.cabinet, 'Upper-run 22.8 mm wall fitting scribe', -22.8, 0, end.bottom, 22.8, 18, end.height, 'cabinetWood');
  window.buildSidewaysPurifierCabinet(studio);
  if (studio.cookingZone) {
    window.buildHoodDuct(studio);
    window.buildMicrowaveShelf(studio);
  }
};

window.buildMicrowaveShelf = function (studio) {
  const { box, module, materials, routedRectPanel } = studio;
  const left = 1555, bottom = 1260, shelfTop = 1278;
  const cabinet = module(studio.upperGroup, {
    name: '500 mm open microwave shelf / far-left end',
    size: '500 W x 450 D x 18 mm open shelf / generic compact 20 L solo microwave',
    note: 'User-approved spatial concept only, NOT an approved microwave installation. The generic 450 W x 370 D x 260 H mm envelope includes the handle and feet, not a selected product. Both sides and front are open; no enclosing back or door. Measured gaps are 162 mm above, 115 mm behind the body and about 58 mm to the side wall. Shelf and appliance are only 50 / 70 mm beyond the hob footprint; gas-hob heat separation is NOT approved. Some countertop microwave manuals explicitly prohibit cupboard installation and proximity to a cooker. Select an appliance and obtain supplier approval before fabrication, or omit the oven. Brackets, shelf strength, anchoring and earthed power supply also require approval.',
    bounds: [left, 5, 1110, 500, 850, 590]
  });
  routedRectPanel(cabinet, 'Microwave shelf underside task LED',
    { x: left, d: 25, y: bottom, w: 500, depth: 450, h: 18 },
    { x: left + 20, d: 244, w: 460, depth: 12 },
    { intensity: 2.5, emitterFractions: [0.5], castShadow: false,
      distance: 850, angle: 1.15, target: new THREE.Vector3(1805, 930, -480), getOpen: () => true });
  for (const x of [1605, 2005]) {
    box(cabinet, 'Provisional microwave bracket wall plate ' + x, x - 12, 5, 1110, 24, 20, 150, 'metal');
    box(cabinet, 'Provisional microwave bracket support arm ' + x, x - 9, 25, 1248, 18, 420, 12, 'metal');
    const a = new THREE.Vector3(x, 1130, -30), b = new THREE.Vector3(x, 1248, -415);
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, a.distanceTo(b), 12), materials.metal);
    brace.name = 'Provisional microwave bracket diagonal ' + x;
    brace.position.copy(a).add(b).multiplyScalar(0.5);
    brace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    brace.castShadow = brace.receiveShadow = true;
    brace.userData.exactClearance = true;
    cabinet.add(brace);
  }
  materials.microwaveSteel = new THREE.MeshStandardMaterial({
    name: 'Microwave brushed steel', color: 0xc3c6c1, metalness: 0.65, roughness: 0.34
  });
  materials.microwaveEnamel = new THREE.MeshStandardMaterial({
    name: 'Microwave cavity enamel', color: 0xe7e5dc, roughness: 0.42
  });
  materials.microwaveWindow = new THREE.MeshPhysicalMaterial({
    name: 'Microwave dark door window', color: 0x1d2b29, roughness: 0.2, metalness: 0.1, clearcoat: 1
  });
  materials.microwaveTray = new THREE.MeshPhysicalMaterial({
    name: 'Microwave turntable glass', color: 0xb7d2ca, roughness: 0.24, metalness: 0.05
  });
  const appliance = new THREE.Group();
  appliance.name = 'Generic compact 20 L solo microwave - not a product specification';
  cabinet.add(appliance);
  for (const x of [1595, 1985]) for (const d of [145, 429]) {
    box(appliance, 'Microwave retained support foot', x, d, shelfTop, 20, 20, 12, 'black');
  }
  box(appliance, 'Microwave outer bottom', 1575, 115, 1290, 450, 344, 10, 'microwaveSteel');
  box(appliance, 'Microwave outer roof', 1575, 115, 1530, 450, 344, 8, 'microwaveSteel');
  for (const x of [1575, 2017]) {
    box(appliance, 'Microwave outer side ' + x, x, 115, 1300, 8, 344, 230, 'microwaveSteel');
  }
  box(appliance, 'Microwave rear casing', 1583, 115, 1300, 434, 8, 230, 'microwaveSteel');
  box(appliance, 'Microwave control compartment', 1583, 123, 1300, 72, 336, 230, 'black');
  box(appliance, 'Microwave control fascia', 1575, 459, 1290, 80, 6, 248, 'microwaveSteel');
  for (const [y, radius] of [[1450, 17], [1365, 24]]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 8, 24), materials.black);
    knob.name = 'Microwave illustrative rotary control ' + y;
    knob.rotation.x = Math.PI / 2;
    knob.position.set(1615, y, -469);
    appliance.add(knob);
    box(appliance, 'Microwave control index ' + y, 1614, 473, y + 5, 2, 0.5, 9, 'metal');
  }
  box(appliance, 'Microwave cavity floor', 1679, 159, 1300, 325, 300, 8, 'microwaveEnamel');
  box(appliance, 'Microwave cavity ceiling', 1679, 159, 1513, 325, 300, 8, 'microwaveEnamel');
  box(appliance, 'Microwave cavity back', 1679, 151, 1308, 325, 8, 205, 'microwaveEnamel');
  for (const x of [1671, 2004]) {
    box(appliance, 'Microwave cavity side ' + x, x, 159, 1308, 8, 300, 205, 'microwaveEnamel');
  }
  box(appliance, 'Microwave front upper surround', 1655, 451, 1521, 370, 8, 17, 'microwaveSteel');
  box(appliance, 'Microwave front lower surround', 1655, 451, 1290, 370, 8, 18, 'microwaveSteel');
  box(appliance, 'Microwave front control-side surround', 1655, 451, 1308, 24, 8, 213, 'microwaveSteel');
  box(appliance, 'Microwave front hinge-side surround', 2004, 451, 1308, 21, 8, 213, 'microwaveSteel');
  studio.cylinder(appliance, 'Microwave 255 mm turntable', 1841.5, 309, 1308, 127.5, 4, 'microwaveTray');
  for (let i = 0; i < 9; i++) {
    box(appliance, 'Microwave illustrative rear vent ' + i, 1685 + i * 22, 115, 1435,
      12, 0.5, 44, 'black');
  }
  const door = new THREE.Group();
  door.name = 'Microwave appliance door hinge';
  door.position.set(2023, 0, -459);
  appliance.add(door);
  box(door, 'Microwave door top frame', -368, 0, 1511, 368, 6, 18, 'black');
  box(door, 'Microwave door bottom frame', -368, 0, 1299, 368, 6, 18, 'black');
  for (const x of [-368, -18]) box(door, 'Microwave door side frame ' + x, x, 0, 1317, 18, 6, 194, 'black');
  box(door, 'Microwave dark viewing pane', -350, 1, 1317, 332, 4, 194, 'microwaveWindow');
  box(door, 'Microwave vertical door handle', -354, 6, 1355, 10, 20, 115, 'metal');
  const socket = new THREE.Group();
  socket.name = 'Accessible microwave switched socket - provisional';
  cabinet.add(socket);
  box(socket, 'Microwave earthed switched socket faceplate', 1890, 5, 1120, 90, 8, 90, 'socketWhite');
  box(socket, 'Microwave socket switch', 1898, 13, 1170, 16, 3, 26, 'socketWhite');
  box(socket, 'Microwave inserted power plug', 1930, 13, 1150, 30, 24, 38, 'black');
  const cablePath = new THREE.CurvePath(), cablePoints = [
    [1985, 1315, -115], [1985, 1315, -15], [1945, 1315, -15],
    [1945, 1138, -15], [1945, 1138, -37], [1945, 1150, -37]
  ].map(p => new THREE.Vector3(...p));
  for (let i = 1; i < cablePoints.length; i++) cablePath.add(new THREE.LineCurve3(cablePoints[i - 1], cablePoints[i]));
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cablePath, 64, 2.5, 8, false), materials.black);
  cord.name = 'Microwave cord through open rear service gap - provisional';
  cord.castShadow = cord.receiveShadow = true;
  cord.userData.exactClearance = true;
  cabinet.add(cord);
  let open = false;
  const action = studio.registerAction(door, {
    id: 'microwave', label: 'Microwave door',
    note: 'Illustrative appliance only; installation and gas-hob separation are unapproved.',
    getOpen: () => open,
    setOpen: (value, immediate = false) => {
      open = value;
      studio.moveTo(door.rotation, 'y', open ? -Math.PI / 2 : 0, immediate);
    }
  });
  studio.microwaveShelf = {
    cabinet, appliance, door, action, socket, cord,
    left, width: 500, depth: 450, bottom, shelfTop,
    applianceDimensionsMm: [450, 370, 260], cavityDimensionsMm: [325, 300, 205],
    topGapMm: 1700 - 1538, rearGapMm: 115, sideWallGapMm: 2082.8 - 2025,
    shelfHobGapMm: left - 1505, applianceHobGapMm: 1575 - 1505,
    productSelected: false, installationConfirmed: false, ventilationConfirmed: false,
    hobSeparationConfirmed: false, bracketLoadRatingConfirmed: false, electricalInstallationConfirmed: false
  };
};

window.hoodDuctHeightAt = function (studio, x) {
  const curve = studio.cookingZone?.hoodDuctApproach.curves[1];
  if (!curve) return 1890;
  return curve.getPoint(THREE.MathUtils.clamp((curve.v0.x - x) / (curve.v0.x - curve.v3.x), 0, 1)).y;
};

window.addHoodDuctSide = function (studio, parent, name, x, bottom, height) {
  const shape = new THREE.Shape();
  parent.updateWorldMatrix(true, false);
  const centerY = window.hoodDuctHeightAt(studio, parent.localToWorld(new THREE.Vector3(x + 9, 0, 0)).x);
  shape.moveTo(20, bottom);
  if (centerY - 80 <= bottom + 1) {
    shape.lineTo(115, bottom); shape.lineTo(115, centerY);
    shape.absarc(195, centerY, 80, Math.PI, 0, true);
    shape.lineTo(275, bottom);
  }
  shape.lineTo(400, bottom);
  shape.lineTo(400, bottom + height);
  shape.lineTo(20, bottom + height);
  shape.closePath();
  if (centerY - 80 > bottom + 1) {
    const hole = new THREE.Path();
    hole.absarc(195, centerY, 80, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 18, bevelEnabled: false, curveSegments: 24 });
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 400, uv.getY(i) / 400);
  geometry.rotateY(Math.PI / 2);
  const panel = new THREE.Mesh(geometry, studio.materials.cabinetWood);
  panel.name = name;
  panel.position.x = x;
  panel.castShadow = panel.receiveShadow = true;
  panel.userData.exactClearance = true;
  panel.userData.ductOpeningDiameterMm = 160;
  panel.userData.ductOpeningCenterYmm = centerY;
  parent.add(panel);
  return panel;
};

window.buildSidewaysPurifierCabinet = function (studio) {
  const { box, module, materials, routedRectPanel } = studio;
  const name = '350 mm sideways Aquaguard enclosure';
  const cabinet = module(studio.upperGroup, {
    name, size: '350 x 720 x 400 mm / separate overhead chimney duct chase',
    note: '720 mm enclosure with the supplied upright, sideways 340 W x 220 D x 460 H mm appliance lowered 120 mm. One full-height opaque service door gives access to the purifier and duct without a horizontal seam. The wall-side hinge has a proposed 86-degree opening restrictor to clear the wall and adjacent upper door. A divider separates the purifier from the duct, with a dry side gap for the power cable. Drinking-water access remains only through the 110 x 160 mm underside opening. Verify hinge hardware, appliance servicing, heat separation, fixings, full-water load and all installation requirements before manufacture.',
    bounds: [5, 5, 1280, 350, 400, 720], cabinet: true
  });
  cabinet.position.set(355, 0, -405);
  cabinet.rotation.y = Math.PI;
  window.addHoodDuctSide(studio, cabinet, name + ' right side', 332, 1280, 720);
  box(cabinet, name + ' back', 18, 382, 1298, 314, 18, 684, 'cabinetInterior');
  window.addHoodDuctSide(studio, cabinet, name + ' left side', 0, 1280, 720);

  const door = new THREE.Group();
  door.name = 'Aquaguard front service door hinge';
  door.position.x = 350;
  cabinet.add(door);
  box(door, 'Aquaguard opaque front service door', -348, 0, 1282, 346, 18, 716, 'cabinetWood');
  box(door, 'Aquaguard front service door pull', -337, -10, 1548, 8, 10, 64, 'cabinetHardware');
  studio.registerCabinetDoor(door, 86 * Math.PI / 180);

  materials.purifierBody = new THREE.MeshStandardMaterial({ color: 0xf1f2ef, roughness: 0.35 });
  const appliance = new THREE.Group();
  appliance.name = 'Aquaguard - upright 90 degree plan rotation';
  appliance.position.set(175, -172, -201);
  appliance.rotation.y = -Math.PI / 2;
  cabinet.add(appliance);
  box(appliance, 'Purifier upper body within supplied overall envelope', -170, -80, 1555, 340, 190, 375, 'purifierBody');
  box(appliance, 'Purifier lower rear body', -170, -10, 1470, 340, 120, 85, 'purifierBody');
  box(appliance, 'Purifier dispensing recess left cheek', -170, -80, 1470, 125, 70, 85, 'purifierBody');
  box(appliance, 'Purifier dispensing recess right cheek', 45, -80, 1470, 125, 70, 85, 'purifierBody');
  box(appliance, 'Purifier front fascia', -150, -83, 1555, 300, 3, 335, 'black');
  box(appliance, 'Purifier dispensing recess back', -45, -11, 1470, 90, 1, 85, 'black');
  box(appliance, 'Purifier dispensing neck', -5, -90, 1542, 10, 10, 13, 'metal');
  const spout = box(appliance, 'Purifier dispensing spout', -5, -110, 1530, 10, 27, 12, 'metal');
  box(cabinet, 'Provisional purifier mounting plate', 324, 60, 1640, 8, 280, 80, 'metal');
  for (const d of [90, 312]) {
    box(cabinet, 'Provisional purifier stand-off ' + d, 285, d, 1680, 47, 20, 20, 'metal');
  }
  cabinet.updateWorldMatrix(true, true);
  box(cabinet, 'Purifier bottom front rail', 18, 20, 1280, 314, 101, 18, 'cabinetInterior');
  const rearFloor = new THREE.Shape();
  rearFloor.moveTo(18, 281);
  rearFloor.lineTo(332, 281);
  rearFloor.lineTo(332, 382);
  rearFloor.lineTo(18, 382);
  rearFloor.closePath();
  const pipeHole = new THREE.Path();
  pipeHole.absarc(310, 350, 6.5, 0, Math.PI * 2, true);
  rearFloor.holes.push(pipeHole);
  const rearGeometry = new THREE.ExtrudeGeometry(rearFloor, { depth: 18, bevelEnabled: false, curveSegments: 16 });
  const rearUv = rearGeometry.attributes.uv;
  for (let i = 0; i < rearUv.count; i++) rearUv.setXY(i, rearUv.getX(i) / 400, rearUv.getY(i) / 400);
  rearGeometry.rotateX(-Math.PI / 2);
  const rearPanel = new THREE.Mesh(rearGeometry, materials.cabinetInterior);
  rearPanel.name = 'Purifier bottom rear rail';
  rearPanel.position.y = 1280;
  rearPanel.castShadow = rearPanel.receiveShadow = true;
  rearPanel.userData.exactClearance = true;
  cabinet.add(rearPanel);
  routedRectPanel(cabinet, name + ' underside worktop LED',
    { x: 128, d: 121, y: 1280, w: 204, depth: 160, h: 18 },
    { x: 169, d: 161, w: 12, depth: 80 },
    { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 1100, angle: 1.15,
      target: new THREE.Vector3(180, 930, -480), getOpen: () => true });
  const target = cabinet.localToWorld(new THREE.Vector3(65, 1330, -201));
  routedRectPanel(cabinet, name + ' underside opening LED',
    { x: 18, d: 101, y: 1400, w: 24, depth: 200, h: 18 },
    { x: 24, d: 121, w: 12, depth: 160 },
    { intensity: 1.4, emitterFractions: [0.5], castShadow: false, distance: 500, angle: 1.1, target,
      getOpen: () => true });
  routedRectPanel(cabinet, name + ' interior LED',
    { x: 18, d: 20, y: 1775, w: 278, depth: 362, h: 18 },
    { x: 38, d: 50, w: 238, depth: 12 },
    { intensity: 1.8, emitterFractions: [0.5], castShadow: false, distance: 750, angle: 1.25, target,
      getOpen: () => studio.cabinetDoors.some(d => d.pivot === door && d.open) });
  box(cabinet, 'Aquaguard duct-chase roof', 18, 20, 1982, 314, 362, 18, 'cabinetInterior');
  studio.waterPurifierCabinet = {
    cabinet, door, appliance, spout, left: 5, width: 350, height: 720, depth: 400,
    applianceDropMm: 120,
    applianceDimensionsMm: [340, 220, 460], installedFootprintMm: [220, 340],
    orientation: 'upright, quarter-turn in plan',
    dispensingOpening: { x: 18, d: 121, width: 110, depth: 160, bottom: 1280, top: 1298 },
    installationConfirmed: false
  };
  window.buildPurifierServices(studio);
};

window.buildPurifierServices = function (studio) {
  const { materials, box, module } = studio;
  const purifier = studio.waterPurifierCabinet, cabinet = purifier.cabinet;
  materials.purifierFeed = new THREE.MeshStandardMaterial({ name: 'Purifier cold-water feed tube', color: 0x508bb2, roughness: 0.6 });
  materials.purifierWaste = new THREE.MeshStandardMaterial({ name: 'Purifier reject-water tube', color: 0xeee9da, roughness: 0.62 });
  materials.purifierSocket = new THREE.MeshStandardMaterial({ name: 'Purifier switched socket and plug', color: 0xf2f0e9, roughness: 0.52 });
  const tube = (parent, name, coordinates, radius, material, segmented = false) => {
    const points = coordinates.map(point => new THREE.Vector3(...point)), path = new THREE.CurvePath();
    let previous = points[0];
    for (let i = 1; i < points.length - 1; i++) {
      const corner = points[i];
      const trim = Math.min(12, corner.distanceTo(points[i - 1]) / 2, corner.distanceTo(points[i + 1]) / 2);
      const entry = corner.clone().addScaledVector(points[i - 1].clone().sub(corner).normalize(), trim);
      const exit = corner.clone().addScaledVector(points[i + 1].clone().sub(corner).normalize(), trim);
      path.add(new THREE.LineCurve3(previous, entry));
      path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
      previous = exit;
    }
    path.add(new THREE.LineCurve3(previous, points.at(-1)));
    const makeMesh = (curve, segments, partName) => {
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 12, false), materials[material]);
      mesh.name = partName;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.exactClearance = true;
      return mesh;
    };
    if (!segmented) {
      const mesh = makeMesh(path, points.length * 32, name);
      parent.add(mesh);
      return mesh;
    }
    // Narrow per-run bounds avoid treating the empty space around the wall recess as pipework.
    const group = new THREE.Group();
    group.name = name;
    group.userData.path = path;
    path.curves.forEach((curve, index) => {
      group.add(makeMesh(curve, curve.isLineCurve3 ? 1 : 12, name + ' run ' + (index + 1)));
    });
    parent.add(group);
    return group;
  };
  const connector = (parent, name, position, radius, length, axis, material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 20), materials[material]);
    mesh.name = name;
    mesh.position.set(...position);
    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const socket = new THREE.Group();
  socket.name = 'Aquaguard high-level switched socket and inserted plug - provisional';
  cabinet.add(socket);
  box(socket, 'Aquaguard switched socket faceplate', 170, 374, 1900, 120, 8, 70, 'purifierSocket');
  box(socket, 'Aquaguard socket switch', 181, 372, 1920, 18, 2, 32, 'purifierSocket');
  box(socket, 'Aquaguard socket switch indicator', 187, 371.5, 1944, 6, 0.5, 3, 'purifierFeed');
  for (const [x, y] of [[247, 1952], [238, 1934], [256, 1934]]) {
    box(socket, 'Aquaguard socket pin recess', x, 372, y, 5, 2, 7, 'black');
  }
  const plug = box(socket, 'Aquaguard inserted power plug', 234, 350, 1916, 32, 24, 38, 'purifierSocket');
  const powerConnector = connector(cabinet, 'Aquaguard appliance power connection - provisional',
    [290, 1590, -340], 5, 10, 'x', 'black');
  const cord = tube(cabinet, 'Aquaguard power cord in dry side service gap', [
    [250, 1916, -362], [250, 1900, -362], [310, 1888, -360],
    [310, 1600, -360], [310, 1590, -340], [295, 1590, -340]
  ], 2.5, 'black');

  const inlet = new THREE.Group();
  inlet.name = 'Aquaguard cold-water inlet and accessible isolation valve - provisional';
  cabinet.add(inlet);
  connector(inlet, 'Aquaguard inlet wall escutcheon', [55, 1610, -380.5], 15, 3, 'z', 'metal');
  connector(inlet, 'Aquaguard inlet stub', [55, 1610, -371], 5.5, 16, 'z', 'metal');
  box(inlet, 'Aquaguard cold-water isolation valve body', 45, 350, 1600, 20, 13, 20, 'metal');
  connector(inlet, 'Aquaguard isolation-valve spindle', [55, 1624, -356], 5, 8, 'y', 'metal');
  box(inlet, 'Aquaguard blue isolation-valve lever', 41, 353, 1628, 28, 6, 5, 'purifierFeed');
  connector(inlet, 'Aquaguard feed take-off', [71.5, 1610, -356], 4.5, 13, 'x', 'purifierFeed');
  const feedConnector = connector(cabinet, 'Aquaguard appliance feed connection - provisional',
    [290, 1510, -95], 5, 10, 'x', 'purifierFeed');
  const feed = tube(cabinet, 'Aquaguard blue inlet tube behind appliance', [
    [78, 1610, -356], [85, 1610, -356], [85, 1660, -377],
    [300, 1660, -377], [300, 1510, -95], [295, 1510, -95]
  ], 3.2, 'purifierFeed');
  const rejectConnector = connector(cabinet, 'Aquaguard appliance reject-water connection - provisional',
    [290, 1450, -120], 5, 10, 'x', 'purifierWaste');
  const exitLocal = new THREE.Vector3(310, 1280, -350);
  const rejectInternal = tube(cabinet, 'Aquaguard reject-water tube to underside grommet', [
    [295, 1450, -120], [310, 1450, -120], [310, 1310, -350], exitLocal.toArray()
  ], 3.2, 'purifierWaste');
  const grommet = new THREE.Mesh(new THREE.TorusGeometry(5.5, 1.5, 8, 24), materials.black);
  grommet.name = 'Aquaguard waste-tube underside grommet';
  grommet.rotation.x = Math.PI / 2;
  grommet.position.set(310, 1298, -350);
  cabinet.add(grommet);

  cabinet.updateWorldMatrix(true, false);
  studio.sinkFixture.group.updateWorldMatrix(true, false);
  const exitWorld = cabinet.localToWorld(exitLocal.clone());
  const discharge = studio.sinkFixture.group.localToWorld(studio.sinkFixture.rejectDischargePoint.clone());
  const floodRimY = studio.sinkFixture.group.localToWorld(new THREE.Vector3()).y;
  const route = module(studio.upperGroup, {
    name: 'Aquaguard reject-water route to sink',
    size: 'Provisional 6.4 mm outside-diameter tube / 50 mm visible air gap',
    note: 'Assumes an RO model with a reject-water outlet. Separate from drinking water; the tube ends above the open sink bowl, not in standing water or directly in the drain. Confirm appliance connections, discharge requirements, clips and electrical/water separation with the manufacturer, plumber and electrician.',
    bounds: [-196, 45, 900, 276, 920, 380]
  });
  const rejectExternal = tube(route, 'Aquaguard small reject-water tube along wall to sink', [
    exitWorld.toArray(), [12, 1240, -55], [12, 975, -55], [12, 975, -530],
    [-190, 975, -530], [-190, 975, discharge.z],
    [discharge.x, 975, discharge.z], discharge.toArray()
  ], 3.2, 'purifierWaste', true);
  for (const [x, y, z] of [[12, 1150, -55], [12, 1050, -55], [12, 975, -300], [-190, 975, -700], [-190, 975, -880]]) {
    const clip = new THREE.Mesh(new THREE.TorusGeometry(4.5, 1, 8, 16), materials.purifierSocket);
    clip.name = 'Aquaguard reject-water tube clip';
    if (y !== 975) clip.rotation.x = Math.PI / 2;
    clip.position.set(x, y, z);
    route.add(clip);
  }
  connector(route, 'Aquaguard discharge-tube support foot - provisional', [-140, 901.5, discharge.z],
    8, 3, 'y', 'metal');
  connector(route, 'Aquaguard discharge-tube support stem', [-140, 939, discharge.z],
    2, 72, 'y', 'metal');
  const dischargeClip = new THREE.Mesh(new THREE.TorusGeometry(4.5, 1, 8, 16), materials.purifierSocket);
  dischargeClip.name = 'Aquaguard supported open discharge above sink';
  dischargeClip.rotation.y = Math.PI / 2;
  dischargeClip.position.set(-140, 975, discharge.z);
  route.add(dischargeClip);
  purifier.services = {
    socket, plug, cord, powerConnector, inlet, feed, feedConnector, rejectConnector,
    rejectInternal, rejectExternal, route, grommet,
    exitLocal, exitWorld, discharge, floodRimY, airGapMm: discharge.y - floodRimY,
    tubeOutsideDiameterMm: 6.4, connectionPositionsConfirmed: false,
    electricalInstallationConfirmed: false, waterInstallationConfirmed: false,
    rejectOutletAssumed: true
  };
};

window.buildHoodDuct = function (studio) {
  const { box, module, materials } = studio;
  const path = new THREE.CurvePath();
  class DuctArc extends THREE.Curve {
    constructor(center, a, b, start, end) {
      super();
      this.center = new THREE.Vector3(...center);
      this.a = new THREE.Vector3(...a);
      this.b = new THREE.Vector3(...b);
      this.start = start;
      this.end = end;
    }
    getPoint(t, target = new THREE.Vector3()) {
      const angle = THREE.MathUtils.lerp(this.start, this.end, t);
      return target.copy(this.center).addScaledVector(this.a, Math.cos(angle))
        .addScaledVector(this.b, Math.sin(angle));
    }
  }
  const arc = (center, a, b, start = 0, end = Math.PI / 2) =>
    path.add(new DuctArc(center, a, b, start, end));
  const straight = (a, b) => path.add(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)));
  const cooking = studio.cookingZone, elbow = cooking.hoodElbow;
  arc(elbow.center.toArray(), [elbow.radiusMm, 0, 0], [0, elbow.radiusMm, 0], 0, elbow.endAngle);
  path.add(cooking.hoodDuctApproach);
  straight([260, 1890, -210], [5, 1890, -210]);

  const route = module(studio.upperGroup, {
    name: '150 mm chimney exhaust / cabinet route to proposed side-wall outlet',
    size: '150 mm round ribbed aluminium / 160 mm cabinet pass-throughs',
    note: 'Glen 6001 SS TS ducted planning route: retains the cabinet run, then continues straight through both purifier cabinet sides towards the side wall at 1890 mm centre height and 210 mm from the cooking wall. No window bends or exposed window-side pipe remain. Solid pipe stops 5 mm before the existing wall; an orange dashed guide shows the proposed wall penetration, not a cut or working outlet. The full 150 mm bore and provisional 80 mm centreline-radius hood elbow remain. Confirm the exact outlet, compact elbow, heat/cleaning clearances, core/sleeve size, external discharge permission, hidden services and wall structure before any drilling. Original architecture and window are unchanged.',
    bounds: [5, 125, 1810, 1277, 170, 190]
  });
  const pixels = new Uint8Array(64 * 4 * 4);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 64; x++) {
    const i = (y * 64 + x) * 4, shade = Math.round(128 + 110 * Math.cos(x * Math.PI / 32));
    pixels[i] = pixels[i + 1] = pixels[i + 2] = shade;
    pixels[i + 3] = 255;
  }
  const ribs = new THREE.DataTexture(pixels, 64, 4, THREE.RGBAFormat);
  ribs.wrapS = ribs.wrapT = THREE.RepeatWrapping;
  ribs.magFilter = ribs.minFilter = THREE.LinearFilter;
  let distance = 0;
  const pipeMeshes = path.curves.map((curve, index) => {
    const length = curve.getLength(), texture = ribs.clone();
    texture.repeat.set(length / 8, 1);
    texture.offset.x = distance / 8 % 1;
    texture.needsUpdate = true;
    const material = new THREE.MeshStandardMaterial({
      name: 'Ribbed aluminium exhaust duct', color: 0xb9bec1, metalness: 0.8,
      roughness: 0.32, bumpMap: texture, bumpScale: 1.4
    });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, curve.isLineCurve3 ? 1 : 32, 75, 32, false), material);
    mesh.name = 'Chimney ribbed 150 mm duct run ' + (index + 1);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.exactClearance = true;
    route.add(mesh);
    distance += length;
    return mesh;
  });
  for (const x of [600, 450, 300]) {
    const y = window.hoodDuctHeightAt(studio, x);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(77, 1.2, 6, 40), materials.metal);
    strap.name = 'Chimney duct support strap ' + x;
    strap.rotation.y = Math.PI / 2;
    strap.position.set(x, y, -210);
    strap.userData.exactClearance = true;
    route.add(strap);
    box(route, 'Chimney duct roof fixing ' + x, x - 8, 207, y + 77, 16, 6, 1982 - y - 77, 'metal');
  }

  const bridge = module(studio.upperGroup, {
    name: '600 mm hood bridge / removable duct-access front',
    size: '600 x 170 x 400 mm service chase / not storage',
    note: 'Shortened bridge above the 140 mm Glen body retains the 2000 mm front line. Real roof notches in the bridge and first adjoining cabinet accommodate the compact elbow and run beneath the unchanged 2032 mm ceiling. Front/rear mounting rails leave the exhaust sweep open. Lift-off front gives access; no stored contents. The compact elbow, supports, timber/heat clearances and attachment to the hood require supplier approval.',
    bounds: [905, 5, 1830, 600, 400, 170]
  });
  bridge.position.set(1505, 0, -405);
  bridge.rotation.y = Math.PI;
  box(bridge, 'Hood bridge left side', 0, 20, 1830, 18, 380, 170, 'cabinetWood');
  window.addHoodDuctSide(studio, bridge, 'Hood bridge duct exit side', 582, 1830, 170);
  const roof = new THREE.Shape();
  roof.moveTo(18, 20); roof.lineTo(582, 20); roof.lineTo(582, 110); roof.lineTo(205, 110);
  roof.lineTo(205, 280); roof.lineTo(582, 280); roof.lineTo(582, 382); roof.lineTo(18, 382);
  roof.closePath();
  const roofGeometry = new THREE.ExtrudeGeometry(roof, { depth: 18, bevelEnabled: false });
  const roofUv = roofGeometry.attributes.uv;
  for (let i = 0; i < roofUv.count; i++) roofUv.setXY(i, roofUv.getX(i) / 400, roofUv.getY(i) / 400);
  roofGeometry.rotateX(-Math.PI / 2);
  const roofMesh = new THREE.Mesh(roofGeometry, materials.cabinetInterior);
  roofMesh.name = 'Hood bridge roof with real elbow clearance pocket';
  roofMesh.position.y = 1982;
  roofMesh.castShadow = roofMesh.receiveShadow = true;
  roofMesh.userData.exactClearance = true;
  bridge.add(roofMesh);
  box(bridge, 'Hood bridge back', 18, 382, 1848, 564, 18, 134, 'cabinetInterior');
  box(bridge, 'Hood bridge front mounting rail', 18, 20, 1830, 564, 70, 18, 'cabinetInterior');
  box(bridge, 'Hood bridge rear mounting rail', 18, 330, 1830, 564, 52, 18, 'cabinetInterior');
  const hoodCover = new THREE.Group();
  hoodCover.name = 'Lift-off hood duct cover';
  bridge.add(hoodCover);
  box(hoodCover, 'Hood bridge opaque oak front', 2, 0, 1832, 596, 18, 166, 'cabinetWood');

  for (const x of [12, 588]) for (const y of [1844, 1986]) {
    box(hoodCover, 'Removable duct-cover fixing', x - 2, -1, y - 2, 4, 1, 4, 'cabinetHardware');
  }
  const markerPoints = Array.from({ length: 64 }, (_, i) => {
    const a = i * Math.PI / 32;
    return new THREE.Vector3(4, 1890 + 80 * Math.cos(a), -210 + 80 * Math.sin(a));
  });
  const marker = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(markerPoints),
    new THREE.LineBasicMaterial({ color: 0xe9a64a }));
  marker.name = 'PROPOSED side-wall core only - existing wall not cut';
  route.add(marker);
  const wallOpening = new THREE.Vector3(0, 1890, -210), wallExit = new THREE.Vector3(-254, 1890, -210);
  const guidePoints = [wallOpening, wallExit];
  for (let i = 0; i < 4; i++) {
    const offset = new THREE.Vector3(0, 80 * Math.cos(i * Math.PI / 2), 80 * Math.sin(i * Math.PI / 2));
    guidePoints.push(wallOpening.clone().add(offset), wallExit.clone().add(offset));
  }
  const wallGuide = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(guidePoints),
    new THREE.LineDashedMaterial({ color: 0xe9a64a, dashSize: 10, gapSize: 6,
      transparent: true, opacity: 0.65, depthTest: false }));
  wallGuide.name = 'PROPOSED straight wall penetration guide - not installed geometry';
  wallGuide.computeLineDistances();
  wallGuide.visible = false;
  wallGuide.userData.proposalOnly = true;
  route.add(wallGuide);
  const exteriorGroup = module(studio.upperGroup, {
    name: 'PROPOSED exterior chimney outlet / side-wall end',
    size: '150 mm diameter / 100 mm projection beyond the exterior wall face',
    note: 'Requested exterior outlet visualization, not an installed or approved vent. The straight cabinet route aligns with this hollow metal stub, projecting 100 mm beyond the wall at X = -254 mm. The concealed wall penetration remains a dashed proposal; the original wall mesh is not drilled. Verify that this face is outdoors, structural and service clearances, distance from the window and property boundaries, weather protection, backdraft control and discharge approval before installation.',
    bounds: [-354, 130, 1810, 100, 160, 160]
  });
  const stubGeometry = new THREE.LatheGeometry([
    new THREE.Vector2(75, 0), new THREE.Vector2(75, 100),
    new THREE.Vector2(73, 100), new THREE.Vector2(73, 0)
  ], 48);
  stubGeometry.rotateZ(Math.PI / 2);
  const stubMaterial = new THREE.MeshStandardMaterial({
    name: 'Proposed smooth metal exhaust outlet', color: 0xb9bec1,
    metalness: 0.8, roughness: 0.32, side: THREE.DoubleSide
  });
  const exteriorStub = new THREE.Mesh(stubGeometry, stubMaterial);
  exteriorStub.name = 'PROPOSED hollow 150 mm exhaust stub - 100 mm outside wall';
  exteriorStub.position.copy(wallExit);
  exteriorStub.castShadow = exteriorStub.receiveShadow = true;
  exteriorStub.userData.exactClearance = true;
  exteriorStub.userData.proposalOnly = true;
  exteriorGroup.add(exteriorStub);
  const exteriorOutlet = {
    group: exteriorGroup, mesh: exteriorStub, wallFace: wallExit.clone(),
    end: wallExit.clone().add(new THREE.Vector3(-100, 0, 0)),
    diameterMm: 150, projectionMm: 100,
    installationConfirmed: false, weatherTerminalConfirmed: false, dischargeClearancesConfirmed: false
  };
  // Only this explicitly requested stub may occupy its tightly bounded exterior cylinder.
  exteriorOutlet.containsPoint = (mesh, point) => mesh === exteriorStub &&
    point.x >= exteriorOutlet.end.x - 0.1 && point.x <= exteriorOutlet.wallFace.x + 0.1 &&
    Math.hypot(point.y - wallExit.y, point.z - wallExit.z) <= 75.1;
  const proposedFullPath = new THREE.CurvePath();
  path.curves.forEach(curve => proposedFullPath.add(curve));
  proposedFullPath.add(new THREE.LineCurve3(path.getPoint(1), exteriorOutlet.end));
  studio.text('PROPOSED SIDE-WALL CORE / 150 mm DUCT', 80, 210, 1730, 600);
  studio.hoodDuct = {
    route, path, pipeMeshes, bridge, hoodCover, marker, wallGuide,
    exteriorOutlet, proposedFullPath, proposedFullLengthMm: proposedFullPath.getLength(),
    nominalDiameterMm: 150, partitionOpeningMm: 160, lengthMm: distance,
    firstElbowRadiusMm: elbow.radiusMm, compactElbowConfirmed: false,
    outlet: new THREE.Vector3(5, 1890, -210),
    proposedWallOpening: wallOpening, proposedWallExit: wallExit,
    wallPenetrationProposed: true, wallAltered: false,
    windowAltered: false, installationConfirmed: false, coversOpen: false
  };
  studio.setDuctCoversOpen = open => {
    studio.hoodDuct.coversOpen = open;
    hoodCover.visible = !open;
    wallGuide.visible = open;
    const button = document.getElementById('duct-covers-toggle');
    button.textContent = open ? 'Refit hood duct cover' : 'Remove hood duct cover';
    button.setAttribute?.('aria-pressed', String(open));
    studio.invalidateShadows();
  };
  document.getElementById('duct-covers-toggle').onclick = () => studio.setDuctCoversOpen(!studio.hoodDuct.coversOpen);
};
