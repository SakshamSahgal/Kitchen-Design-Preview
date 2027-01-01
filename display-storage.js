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
  const frontX = 1905, depth = niche.backX - 4 - frontX, basketDepth = 300;
  let endD = 1885.1;
  for (const [index, width] of [600, 300].entries()) {
    const height = index ? 2000 : 1723.2, startD = endD - width;
    const sidePositions = index ? [0, width + 25.3] : [-43.3, width - 18];
    const interiorStartX = sidePositions[0] + 18, interiorWidth = sidePositions[1] - interiorStartX;
    const name = 'Alcove cabinet ' + (index + 1);
    const cabinet = module(studio.design, {
      name, size: width + ' mm nominal / ' + (width + 43.3).toFixed(1) + ' mm fitted width / ' +
        depth.toFixed(1) + ' mm overall depth / ' + height + ' mm fitted height',
      note: 'Continuous fitted storage beside the cooking slab, reclaiming 43.3 mm of former end-panel void with widened floors, backs, shelves and roofs. Stepped tops follow the original architecture. The microwave bay has no redundant left divider or black bar between 870 and 1300 mm: the adjacent left glass cabinet retains its side. A 6 mm oak plate covers only the exposed wall farther back, with the socket on its face and no original wall cut. Lower and upper cupboard sides remain, with the microwave on its existing support top and no added ledge. Twin lower glass leaves coordinate with their neighbors; both equal upper glass fronts lift from top hinges. The narrow 300 mm cabinet has one continuous glass leaf from 152 to 1998 mm, five evenly spaced illuminated shelves and six equal-clear-height compartments aligned with the right shallow cabinet. Only the wide vegetable basket remains, with a 597.3 mm front, 5 mm side gaps, widened body and centered runners; depth and travel remain 300 mm. Compatible hardware or custom fabrication must be confirmed. Ventilation and electrical installation remain unapproved. Confirm manufacturer requirements, actual feet, panel loads, glass, fixings and hinges before manufacture.',
      bounds: [frontX - width - 45.3, startD - 45.3, 0, depth + width + 45.3, width + 90.6, height], cabinet: true
    });
    cabinet.position.set(frontX, 0, -endD);
    cabinet.rotation.y = -Math.PI / 2;
    cabinet.userData.glazedDisplay = true;
    box(cabinet, name + ' recessed plinth', 0, 40, 0, width, depth - 58, 150, 'black');
    box(cabinet, name + ' scribe plinth', index ? width : -43.3, 40, 0, index ? 45.3 : 43.3, depth - 58, 150, 'black');
    const upperDivider = (1300 + height) / 2;
    const sections = index ? [[150, height]] : [[150, 870], [1300, height]];
    for (const [side, x] of sidePositions.entries()) {
      const continuous = index && side === 1;
      for (const [section, [bottom, top]] of (continuous ? [[150, height]] : sections).entries()) {
        box(cabinet, name + (side ? ' right side' : ' left side') + (section ? ' upper' : ''),
          x, 20, bottom, 18, depth - 20, top - bottom, 'cabinetWood');
      }
    }
    for (const [section, [bottom, top]] of sections.entries()) {
      const suffix = section ? ' upper' : '';
      box(cabinet, name + ' back' + suffix, interiorStartX, depth - 18, bottom + 18, interiorWidth, 18, top - bottom - 36, 'cabinetInterior');
    }
    box(cabinet, name + ' floor', interiorStartX, 20, 150, interiorWidth, depth - 38, 18, 'cabinetInterior');
    const equalClearGap = (height - 150 - 7 * 18) / 6;
    const shelfHeights = index
      ? Array.from({ length: 5 }, (_, level) => 168 + (level + 1) * equalClearGap + level * 18)
      : [400, 626, 852, 1300, upperDivider];
    let floorY = 168;
    for (const [level, y] of [...shelfHeights, height - 18].entries()) {
      cabinet.updateWorldMatrix(true, false);
      const target = cabinet.localToWorld(new THREE.Vector3(interiorStartX + interiorWidth / 2, floorY + 110, -250));
      routedRectPanel(cabinet, name + ' illuminated shelf ' + (level + 1),
        { x: interiorStartX, d: 20, y, w: interiorWidth,
          depth: !index && [852, 1300].includes(y) ? niche.backX - frontX - 6 - 20 : depth - 38, h: 18 },
        { x: interiorStartX + 20, d: 48, w: interiorWidth - 40, depth: 12 },
        { intensity: y === 850 ? 2.6 : 2, emitterFractions: y === 850 ? [0.25, 0.75] : [0.5],
          castShadow: false, distance: y === 850 ? 1000 : 650, angle: 1.25, target });
      if (index || (floorY >= 418 && floorY !== 870)) {
        dish(cabinet, level % 2 ? 'bowls' : 'plates', interiorStartX + interiorWidth / 2, 220, floorY, level % 2 ? 54 : 66, level % 2 ? 2 : 5);
        if (index && level % 2) dish(cabinet, 'glass', 65, depth - 160, floorY, 24);
      }
      floorY = y + 18;
    }
    const door = new THREE.Group();
    door.name = name + ' hinge';
    door.position.x = index ? 0 : -43.3;
    cabinet.add(door);
    const leafName = name + ' black-framed door';
    const leafWidth = index ? width + 43.3 : (width + 43.3) / 2;
    const glassTop = index ? height - 2 : 838;
    glazedSlopingDoor(door, leafName, leafWidth, 152, () => glassTop);
    door.getObjectByName(leafName + ' bronze pull').position.y = 650;
    studio.registerCabinetDoor(door, -Math.PI / 2);
    let secondDoor, upperDoor, middleDoor;
    if (!index) {
      secondDoor = new THREE.Group();
      secondDoor.name = name + ' second glass hinge';
      secondDoor.position.x = width;
      cabinet.add(secondDoor);
      const leaf = new THREE.Group();
      leaf.position.x = -leafWidth;
      secondDoor.add(leaf);
      glazedSlopingDoor(leaf, name + ' second black-framed door', leafWidth, 152, () => glassTop);
      const pull = leaf.getObjectByName(name + ' second black-framed door bronze pull');
      pull.position.x = 13;
      pull.position.y = 650;
      studio.registerCabinetDoor(secondDoor, Math.PI / 2);
      box(cabinet, name + ' station support fascia', -43.3, 0, 840, width + 43.3, 18, 30, 'cabinetWood');
    }
    if (!index) {
      upperDoor = new THREE.Group();
      upperDoor.name = name + ' raised upper glass hinge';
      upperDoor.position.set(-43.3, height - 2, 0);
      cabinet.add(upperDoor);
      const upperLeaf = new THREE.Group();
      upperLeaf.position.set(0, -(height - 2), 0);
      upperDoor.add(upperLeaf);
      glazedSlopingDoor(upperLeaf, name + ' raised upper black-framed door', width + 43.3, upperDivider + 2, () => height - 2);
      const upperPull = upperLeaf.getObjectByName(name + ' raised upper black-framed door bronze pull');
      upperPull.position.set((width + 43.3) / 2, upperDivider + 35, upperPull.position.z);
      upperPull.rotation.z = Math.PI / 2;
      studio.registerCabinetDoor(upperDoor, -Math.PI / 2, 'x');
      middleDoor = new THREE.Group();
      middleDoor.name = name + ' middle glass hinge';
      middleDoor.position.set(-43.3, upperDivider - 2, 0);
      cabinet.add(middleDoor);
      const middleLeaf = new THREE.Group();
      middleLeaf.position.set(0, -(upperDivider - 2), 0);
      middleDoor.add(middleLeaf);
      glazedSlopingDoor(middleLeaf, name + ' middle black-framed door', width + 43.3, 1302, () => upperDivider - 2);
      const middlePull = middleLeaf.getObjectByName(name + ' middle black-framed door bronze pull');
      middlePull.position.set((width + 43.3) / 2, 1335, middlePull.position.z);
      middlePull.rotation.z = Math.PI / 2;
      studio.registerCabinetDoor(middleDoor, -Math.PI / 2, 'x');
    }
    const frontHeight = (850 - 168 - 8) / 3;
    const baskets = (index ? [] : [0]).map(level => {
      const width = interiorWidth + 36;
      const right = width - 52, center = width / 2;
      const frontBottom = 170 + level * (frontHeight + 2), frontTop = frontBottom + frontHeight;
      const bottom = frontBottom + 18;
      const group = new THREE.Group(), basketName = name + ' vegetable basket ' + (level + 1);
      group.name = basketName;
      const basketOffsetX = interiorStartX + interiorWidth / 2 - width / 2;
      group.position.x = basketOffsetX;
      cabinet.add(group);
      const bars = [];
      for (let x = 58; x < right; x += 12) bars.push([x, 26, frontBottom + 32, 1.4, 1.4, frontHeight - 64]);
      for (let y = frontBottom + 38; y < frontTop - 32; y += 12) bars.push([52, 26, y, width - 104, 1.4, 1.4]);
      for (let x = 46; x < width - 45; x += 14) {
        bars.push([x, 43, bottom + 6, 1.4, basketDepth - 6, 1.4]);
      }
      for (let d = 48; d < basketDepth + 35; d += 14) {
        bars.push([42, d, bottom + 6, width - 84, 1.4, 1.4]);
      }
      const mesh = basketWires(group, basketName + ' inset front mesh and ventilated base', bars);
      const frontFrame = new THREE.Group();
      frontFrame.name = basketName + ' rectangular oak front';
      group.add(frontFrame);
      box(frontFrame, basketName + ' oak left stile', 23, 20, frontBottom, 29, 12, frontHeight, 'cabinetWood');
      box(frontFrame, basketName + ' oak right stile', right, 20, frontBottom, 29, 12, frontHeight, 'cabinetWood');
      box(frontFrame, basketName + ' oak bottom rail', 52, 20, frontBottom, width - 104, 12, 32, 'cabinetWood');
      const topRail = new THREE.Shape();
      topRail.moveTo(52, frontTop - 32);
      topRail.lineTo(right, frontTop - 32);
      topRail.lineTo(right, frontTop);
      topRail.lineTo(52, frontTop);
      topRail.closePath();
      const grip = new THREE.Path();
      grip.moveTo(center - 54, frontTop - 26);
      grip.lineTo(center + 54, frontTop - 26);
      grip.quadraticCurveTo(center + 60, frontTop - 26, center + 60, frontTop - 20);
      grip.lineTo(center + 60, frontTop - 14);
      grip.quadraticCurveTo(center + 60, frontTop - 8, center + 54, frontTop - 8);
      grip.lineTo(center - 54, frontTop - 8);
      grip.quadraticCurveTo(center - 60, frontTop - 8, center - 60, frontTop - 14);
      grip.lineTo(center - 60, frontTop - 20);
      grip.quadraticCurveTo(center - 60, frontTop - 26, center - 54, frontTop - 26);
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
      for (const x of [40, width - 42]) box(group, basketName + ' solid stainless side', x, 40,
        bottom + 6, 2, basketDepth, 140, 'basketWire');
      box(group, basketName + ' solid stainless back', 42, basketDepth + 38, bottom + 6, width - 84, 2, 140, 'basketWire');
      for (const y of [bottom, bottom + 140]) {
        for (const d of [40, basketDepth + 34]) box(group, basketName + ' rim', 40, d, y, width - 80, 6, 6, 'basketWire');
        for (const x of [40, width - 46]) box(group, basketName + ' side rim', x, 46, y, 6, basketDepth - 12, 6, 'basketWire');
      }
      for (const x of [70, width - 82]) box(group, basketName + ' front mounting angle', x, 30,
        bottom + 8, 12, 12, 12, 'basketWire');
      const runners = [];
      for (const x of [28, width - 33]) {
        runners.push(box(cabinet, basketName + ' fixed ' + basketDepth + ' mm runner', x + basketOffsetX, 32, bottom + 20, 5, basketDepth, 26, 'metal'));
        box(group, basketName + ' moving runner', x + (x < 100 ? 6 : -6), 40, bottom + 22, 4, basketDepth, 22, 'metal');
        for (const d of [60, basketDepth + 10]) {
          const blockX = x < 100 ? interiorStartX : width - 28 + basketOffsetX;
          const blockWidth = x < 100 ? 28 + basketOffsetX - interiorStartX : sidePositions[1] - blockX;
          box(cabinet, basketName + ' runner mounting block', blockX, d,
            bottom + 20, blockWidth, 20, 26, 'cabinetInterior');
          box(group, basketName + ' basket mounting tab', x < 100 ? 38 : width - 42, d,
            bottom + 24, x < 100 ? 6 : 7, 12, 12, 'basketWire');
        }
      }
      const kind = ['Onion', 'SweetPotato', 'Ginger'][level], model = produceModels[kind], produce = [];
      for (const x of [width / 2 - 60, width / 2 + 60]) for (const d of [128, basketDepth - 80]) {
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
      studio.registerCabinetDrawer(group, basketDepth, 1);
      const state = studio.cabinetDrawers.find(drawer => drawer.group === group);
      state.beforeOpen = immediate => Promise.all([door, secondDoor].filter(Boolean)
        .map(pivot => studio.setCabinetDoor(pivot, true, immediate)));
      return { group, mesh, frontFrame, pull, runners, produce, bottom,
        frontBottom, frontHeight, width: width - 80, frontWidth: width - 46,
        frontSideGapMm: (interiorWidth - (width - 46)) / 2,
        depth: basketDepth, height: 180, travel: basketDepth };
    });
    for (const pivot of [door, secondDoor].filter(Boolean)) {
      const doorState = studio.cabinetDoors.find(item => item.pivot === pivot);
      doorState.beforeClose = immediate => Promise.all(baskets.map(basket =>
        studio.setCabinetDrawer(basket.group, false, immediate)));
    }
    cabinets.push({ cabinet, door, secondDoor, upperDoor, middleDoor, height, width, depth, startD, endD,
      interiorStartX, interiorWidth, fittedWidth: width + 43.3, shelfHeights, baskets });
    endD = startD;
  }
  const service = cabinets[1].cabinet;
  const powerOutlet = box(service, 'Accessible spare power point - provisional', 48, depth - 22, 1600, 80, 4, 80, 'socketWhite');
  for (const [x, y] of [[85, 1650], [70, 1626], [100, 1626]]) {
    box(service, 'Power-point socket opening ' + x, x, depth - 24, y, 6, 2, 9, 'black');
  }
  studio.alcoveDisplay = {
    cabinets, niche, width: 900, depth, frontX, heights: [1723.2, 2000],
    appliance: null, applianceInstallationConfirmed: false,
    powerOutlet, electricalInstallationConfirmed: false,
    vegetableBasketCount: cabinets.reduce((total, unit) => total + unit.baskets.length, 0), vegetableRunnerInstallationConfirmed: false,
    vegetableVentilationConfirmed: false
  };
  if (studio.cookingZone) studio.cookingZone.shallowReturn.sharedDivider =
    cabinets[1].cabinet.getObjectByName('Alcove cabinet 2 right side');
  studio.registerCabinetInterlock(cabinets[0].door, studio.pocketAccess.door);
  studio.registerCabinetInterlock(cabinets[0].secondDoor, cabinets[1].door);
  if (new URLSearchParams(location.search).get('baskets') === 'open') {
    cabinets.forEach(unit => unit.baskets.forEach(basket => studio.setCabinetDrawer(basket.group, true, true)));
  }
  const upperLayout = [
    { left: 1805, width: 250 },
    { left: 1555, width: 250 },
    { left: 705, width: 250 },
    { left: 455, width: 250 }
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
  window.buildFrontFacingPurifierCabinet(studio);
  if (studio.cookingZone) {
    window.buildHoodDuct(studio);
    window.buildAlcoveMicrowave(studio);
    window.buildAlcoveLeftReturn(studio);
    window.buildAlcoveUpperReturn(studio);
  }
};

window.buildAlcoveLeftReturn = function (studio) {
  const { box, module, glazedSlopingDoor, routedRectPanel } = studio;
  const width = 190.5, depth = 172.8, height = 1545.4;
  const cabinet = module(studio.design, {
    name: 'Shallow left glass cabinet / existing access pier',
    size: width + ' mm fitted width / ' + depth + ' mm depth / ' + height + ' mm fitted height',
    note: 'Shallow black-framed glass storage fitted only between the microwave cabinet and the raised wall. Its left boundary stops 2 mm before the raised wall face at D2120.9; height stops 4 mm below the original beam underside at 1549.4 mm. A fitted oak head closure fills the top reveal without entering the beam. Four illuminated shelves use 134.8 mm clear depth. Coordinated opening preserves the existing sloped access door. No original wall or opening is altered. Verify glass, anchors, hinges and loads before manufacture.',
    bounds: [1690, 1926.4, 0, 392.8, 192.5, 1548.9], cabinet: true
  });
  cabinet.position.set(1905, 0, -2118.9);
  cabinet.rotation.y = -Math.PI / 2;
  cabinet.userData.glazedDisplay = true;
  for (const x of [0, width - 18]) box(cabinet, 'Left return side ' + x, x, 20, 150, 18, depth - 20, height - 150, 'cabinetWood');
  box(cabinet, 'Left return back', 18, depth - 18, 168, width - 36, 18, height - 186, 'cabinetInterior');
  box(cabinet, 'Left return floor', 18, 20, 150, width - 36, depth - 38, 18, 'cabinetInterior');
  box(cabinet, 'Left return recessed plinth', 0, 40, 0, width, depth - 58, 150, 'black');
  box(cabinet, 'Left return fitted oak head closure', 0, 0, height, width, 18, 3.5, 'cabinetWood');
  const shelfHeights = [430, 730, 1030, 1330];
  let floorY = 168;
  for (const y of [...shelfHeights, height - 18]) {
    cabinet.updateWorldMatrix(true, false);
    const target = cabinet.localToWorld(new THREE.Vector3(width / 2, floorY + 80, -100));
    routedRectPanel(cabinet, 'Left return shelf ' + y,
      { x: 18, d: 20, y, w: width - 36, depth: depth - 38, h: 18 },
      { x: 38, d: 48, w: width - 76, depth: 12 },
      { intensity: 1.2, emitterFractions: [0.5], castShadow: false, distance: 650, angle: 1.15, target });
    floorY = y + 18;
  }
  const door = new THREE.Group();
  door.name = 'Left shallow glass cabinet door hinge';
  cabinet.add(door);
  glazedSlopingDoor(door, 'Left return black-framed glass door', width, 152, () => height - 2);
  door.getObjectByName('Left return black-framed glass door bronze pull').position.y = 950;
  studio.registerCabinetDoor(door, -Math.PI / 2);
  studio.registerCabinetInterlock(door, studio.pocketAccess.door);
  studio.alcoveLeftReturn = { cabinet, door, width, depth, height, usableDepth: depth - 38,
    shelfHeights, startD: 1928.4, endD: 2118.9, wallFittingGapMm: 5,
    raisedWallClearanceMm: 2, overheadClearanceMm: 0.5, installationConfirmed: false };
};

window.buildAlcoveMicrowave = function (studio) {
  const { box, materials, module } = studio;
  const { cabinet, depth, interiorStartX, interiorWidth } = studio.alcoveDisplay.cabinets[0];
  const shelfTop = 870;
  const supportSurface = cabinet.getObjectByName(cabinet.name + ' illuminated shelf 3 solid backing');
  const station = module(studio.design, {
    name: 'Panasonic 25 L on existing cabinet top / no added shelf',
    size: '472 W x 378 D x 280 H mm appliance / existing 870 mm-high cabinet top / no extra or projecting board',
    note: 'The redundant left divider and black bar remain removed. A 6 mm oak plate covers only the exposed side wall from 870 to 1300 mm, joining the oak rear backing; the switchboard sits on its face with a cutout in the wood only. No original wall is cut. The neighboring shallow glass cabinet retains its own side. The Panasonic stays centered on the original 870 mm-high cabinet top, with supported illustrative feet and no added ledge. Casing projection is 0.2 mm; handle projection 42.2 mm. Far-side cladding clearance is 81.65 mm (87.65 mm to the wall), near partition clearance 85.65 mm, rear wall clearance 96 mm and rear backing clearance 90 mm. Ventilation, electrical mounting and support loads require site and manufacturer confirmation before installation.',
    bounds: [1380, 939.8, 870, 956.8, 990.6, 630]
  });
  station.position.copy(cabinet.position);
  station.rotation.copy(cabinet.rotation);
  const backingThickness = 6;
  const backingFrontD = studio.alcoveDisplay.niche.backX - station.position.x - backingThickness;
  const supports = [];
  materials.microwaveSteel = new THREE.MeshStandardMaterial({
    name: 'Panasonic brushed silver door handle', color: 0xbfc4c6, metalness: 0.7, roughness: 0.32
  });
  materials.microwaveEnamel = new THREE.MeshStandardMaterial({
    name: 'Illustrative stainless microwave cavity', color: 0xb6b8b2, metalness: 0.65, roughness: 0.4
  });
  materials.microwaveWindow = new THREE.MeshPhysicalMaterial({
    name: 'Panasonic black viewing window', color: 0x101718, roughness: 0.17, metalness: 0.12, clearcoat: 1
  });
  materials.microwaveBody = new THREE.MeshStandardMaterial({
    name: 'Panasonic black enclosure and door frame', color: 0x242729, roughness: 0.35, metalness: 0.15
  });
  materials.microwaveControlMarks = new THREE.MeshStandardMaterial({
    name: 'Panasonic pale touch-control markings', color: 0xc5c8c9, roughness: 0.6
  });
  materials.microwaveTray = new THREE.MeshPhysicalMaterial({
    name: 'Microwave turntable glass', color: 0xb7d2ca, roughness: 0.24, metalness: 0.05
  });
  const appliance = new THREE.Group();
  appliance.name = 'Panasonic NN-ST310QBFG - 25 L black solo countertop microwave';
  appliance.position.set(interiorStartX + (interiorWidth - 472) / 2, shelfTop, 42.2);
  station.add(appliance);
  for (const x of [25, 427]) for (const d of [95, 334]) {
    box(appliance, 'Microwave illustrative support foot', x, d, 0, 20, 20, 12, 'black');
  }
  box(appliance, 'Microwave outer bottom', 0, 42, 12, 472, 336, 8, 'microwaveBody');
  box(appliance, 'Microwave outer roof', 0, 42, 272, 472, 336, 8, 'microwaveBody');
  for (const x of [0, 464]) box(appliance, 'Microwave outer side ' + x, x, 42, 20, 8, 336, 252, 'microwaveBody');
  box(appliance, 'Microwave rear casing', 8, 370, 20, 456, 8, 252, 'microwaveBody');
  box(appliance, 'Microwave control compartment', 384, 42, 20, 80, 328, 252, 'black');
  box(appliance, 'Microwave right touch-control fascia', 384, 26, 12, 88, 16, 268, 'microwaveBody');
  box(appliance, 'Microwave black touch-control panel', 390, 24, 24, 76, 2, 244, 'black');
  box(appliance, 'Microwave display', 401, 23, 225, 58, 1, 22, 'microwaveWindow');
  for (let row = 0; row < 7; row++) for (let col = 0; col < 2; col++) {
    box(appliance, 'Microwave illustrative keypad ' + row + '-' + col,
      407 + col * 33, 23, 45 + row * 23, 10, 1, 2, 'microwaveControlMarks');
  }
  box(appliance, 'Microwave cavity floor', 20, 55, 20, 348, 306, 8, 'microwaveEnamel');
  box(appliance, 'Microwave cavity ceiling', 20, 55, 258, 348, 306, 8, 'microwaveEnamel');
  box(appliance, 'Microwave cavity back', 20, 361, 28, 348, 8, 230, 'microwaveEnamel');
  for (const x of [12, 368]) box(appliance, 'Microwave cavity side ' + x, x, 55, 28, 8, 306, 230, 'microwaveEnamel');
  studio.cylinder(appliance, 'Microwave illustrative turntable', 194, 208, 28, 144, 4, 'microwaveTray');
  for (let i = 0; i < 10; i++) box(appliance, 'Microwave illustrative rear vent ' + i,
    70 + i * 25, 377.9, 165, 16, 0.1, 52, 'metal');
  const door = new THREE.Group();
  door.name = 'Microwave appliance door hinge';
  door.position.set(6, 0, -36);
  appliance.add(door);
  box(door, 'Microwave door top frame', 0, -10, 251, 378, 16, 29, 'microwaveBody');
  box(door, 'Microwave door bottom frame', 0, -10, 12, 378, 16, 21, 'microwaveBody');
  box(door, 'Microwave door hinge-side frame', 0, -10, 33, 42, 16, 218, 'microwaveBody');
  box(door, 'Microwave door handle-side frame', 312, -10, 33, 66, 16, 218, 'microwaveBody');
  box(door, 'Microwave dark viewing pane', 42, -9, 33, 270, 6, 218, 'microwaveWindow');
  box(door, 'Microwave vertical door handle', 344, -36, 24, 24, 26, 242, 'microwaveSteel');
  const socket = new THREE.Group();
  socket.name = 'Accessible microwave switched socket - provisional';
  const socketWallX = station.position.z * -1 - studio.alcoveDisplay.niche.endD;
  const sideCladdingThickness = 6;
  const sideCladdingShape = new THREE.Shape();
  const sideCladdingFrontD = studio.alcoveDisplay.niche.frontX - station.position.x;
  sideCladdingShape.moveTo(sideCladdingFrontD, shelfTop);
  sideCladdingShape.lineTo(backingFrontD, shelfTop);
  sideCladdingShape.lineTo(backingFrontD, 1300);
  sideCladdingShape.lineTo(sideCladdingFrontD, 1300);
  sideCladdingShape.closePath();
  const socketOpening = new THREE.Path();
  socketOpening.moveTo(226, 1026);
  socketOpening.lineTo(226, 1104);
  socketOpening.lineTo(294, 1104);
  socketOpening.lineTo(294, 1026);
  socketOpening.closePath();
  sideCladdingShape.holes.push(socketOpening);
  const sideCladdingGeometry = new THREE.ExtrudeGeometry(sideCladdingShape, {
    depth: sideCladdingThickness, bevelEnabled: false
  });
  const sideCladdingUv = sideCladdingGeometry.attributes.uv;
  for (let i = 0; i < sideCladdingUv.count; i++) sideCladdingUv.setXY(i,
    sideCladdingUv.getX(i) / 400, sideCladdingUv.getY(i) / 1000);
  sideCladdingGeometry.rotateY(Math.PI / 2);
  sideCladdingGeometry.translate(socketWallX, 0, 0);
  const sideCladding = new THREE.Mesh(sideCladdingGeometry, materials.cabinetWood);
  sideCladding.name = 'Microwave exposed side wall 6 mm oak cladding';
  sideCladding.castShadow = sideCladding.receiveShadow = true;
  sideCladding.userData.exactClearance = true;
  station.add(sideCladding);
  socket.position.set(socketWallX + sideCladdingThickness + 4, 1020, -220);
  socket.rotation.y = Math.PI / 2;
  station.add(socket);
  box(socket, 'Microwave earthed switched socket faceplate', 0, 0, 0, 80, 4, 90, 'socketWhite');
  box(socket, 'Microwave socket switch', 56, -4, 54, 16, 4, 26, 'socketWhite');
  box(socket, 'Microwave inserted power plug', 16, -20, 10, 30, 20, 38, 'black');
  const backingShape = new THREE.Shape();
  backingShape.moveTo(socketWallX + sideCladdingThickness, 870);
  backingShape.lineTo(600, 870);
  backingShape.lineTo(600, 1300);
  backingShape.lineTo(socketWallX + sideCladdingThickness, 1300);
  backingShape.closePath();
  const backingGeometry = new THREE.ExtrudeGeometry(backingShape, { depth: backingThickness, bevelEnabled: false });
  const backingUv = backingGeometry.attributes.uv;
  for (let i = 0; i < backingUv.count; i++) backingUv.setXY(i, backingUv.getX(i) / 400, backingUv.getY(i) / 1000);
  backingGeometry.translate(0, 0, -backingFrontD - backingThickness);
  const backing = new THREE.Mesh(backingGeometry, materials.cabinetWood);
  backing.name = 'Microwave bay continuous unbroken oak wall backing';
  backing.castShadow = backing.receiveShadow = true;
  backing.userData.exactClearance = true;
  station.add(backing);
  const cablePath = new THREE.CurvePath(), cablePoints = [
    [appliance.position.x + 187, 920, -335.8], [appliance.position.x + 187, 920, -(depth - 62)],
    [socketWallX + sideCladdingThickness + 38, 920, -(depth - 62)],
    [socketWallX + sideCladdingThickness + 38, 1045, -251],
    [socketWallX + sideCladdingThickness + 28, 1045, -251]
  ].map(p => new THREE.Vector3(...p));
  for (let i = 1; i < cablePoints.length; i++) cablePath.add(new THREE.LineCurve3(cablePoints[i - 1], cablePoints[i]));
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cablePath, 64, 2.5, 8, false), materials.black);
  cord.name = 'Microwave cord in accessible rear service space - provisional';
  cord.castShadow = cord.receiveShadow = true;
  cord.userData.exactClearance = true;
  station.add(cord);
  let open = false;
  const action = studio.registerAction(door, {
    id: 'microwave', label: 'Microwave door',
    note: 'Panasonic NN-ST310QBFG, 25 L black solo microwave with silver handle. The 472 x 378 x 280 mm envelope, 288 mm turntable and 11.4 kg mass follow Panasonic; controls, vents, cavity and feet are illustrative. The redundant left divider remains removed. The side switchboard mounts on a 6 mm oak wall-covering plate, not a projecting divider. Far-side cladding clearance is 81.65 mm, near-side clearance 85.65 mm, rear backing clearance 90 mm and overhead shelf clearance 150 mm. Rear and overhead gaps remain short of provisional planning reservations; no installation approval. Verify the manual, cladding/enclosure, electrical mounting, actual feet and support loads before manufacture.',
    getOpen: () => open,
    setOpen: (value, immediate = false) => {
      open = value;
      studio.moveTo(door.rotation, 'y', open ? -Math.PI / 2 : 0, immediate);
    }
  });
  studio.microwave = {
    cabinet, station, platform: null, supportSurface, supports, appliance, door, action, socket,
    socketMountingPanel: sideCladding, sideCladding, sideCladdingThicknessMm: sideCladdingThickness,
    socketWallD: studio.alcoveDisplay.niche.endD, cord, backing,
    backingThicknessMm: backingThickness, rearPlanningShortfallMm: backingThickness + 4,
    ventilationPlanningDeferred: true,
    width: interiorWidth, depth: backingFrontD - 20, bottom: 852, shelfTop, platformFrontX: 1905,
    applianceDimensionsMm: [472, 378, 280], illustrativeCavityDimensionsMm: [348, 306, 230],
    topGapMm: 1727.2 - shelfTop - 280, upperStorageGapMm: 1300 - shelfTop - 280,
    abovePlanningShortfallMm: 150, openShelfHeightMm: 1300, openShelfStorageClearHeightMm: 193.6,
    upperCupboardHeightMm: 211.6, upperCupboardDividerHeightMm: 1511.6,
    rearGapMm: 90, sideGapMm: appliance.position.x - socketWallX - sideCladdingThickness,
    sideWallGapMm: 87.65, openSideClearanceMm: 0,
    nearSideGapMm: 600 - appliance.position.x - 472, openSideAvailable: false,
    sidePlanningShortfallMm: Math.max(0, 75 - (appliance.position.x - socketWallX - sideCladdingThickness)),
    socketLocation: 'On 6 mm oak cladding against the existing side wall; no added divider',
    rearWallGapMm: 96,
    clearAisleMm: 1862.8 - 426.8, platformProjectionMm: 0,
    applianceProjectionMm: 42.2, casingProjectionMm: 0.2,
    location: 'Directly on the existing cabinet top, with no added or projecting shelf',
    model: 'Panasonic NN-ST310QBFG', capacityLitres: 25, applianceMassKg: 11.4,
    productUrl: 'https://store.in.panasonic.com/microwave-ovens/25l-solo-microwave-oven-nn-st310qbfg-black-85-auto-cook-menus.html',
    amazonUrl: 'https://www.amazon.in/dp/B0D7MFQLJR',
    manualUrl: null, manualClearancesMm: null, manufacturerManualVerified: false,
    planningClearancesMm: { rear: 100, sides: 75, above: 300, oneSideOpen: true },
    productSelected: true, freestanding: true, installationConfirmed: false, ventilationConfirmed: false,
    hobSeparationConfirmed: false, shelfLoadRatingConfirmed: false, electricalInstallationConfirmed: false
  };
  studio.alcoveDisplay.appliance = studio.microwave;
};

window.buildAlcoveUpperReturn = function (studio) {
  const { box, module, glazedSlopingDoor, routedRectPanel } = studio;
  const wide = studio.alcoveDisplay.cabinets[0];
  const bottom = wide.height, height = 2000, depth = wide.depth, width = 450;
  const taper = 0.625, sideWidth = 18 * Math.hypot(1, taper);
  const leftAt = d => taper * (d - 20);
  const cabinet = module(studio.design, {
    name: 'Tapered glass cupboard above microwave storage',
    size: '450 mm front / tapered left side / 427.8 mm full depth / 276.8 mm fitted height',
    note: 'Additional full-depth glass cupboard above the microwave storage, with its top level at 2000 mm beside the tall glass cabinet. The 450 mm front narrows towards the back, following the original diagonal overhead wall without entering it. Its 427.8 mm depth reaches the rear wall with the same 4 mm fitting clearance as the cabinet below. It reuses that cabinet roof as its floor. One top-hinged black-framed glass door, 389.8 mm maximum usable depth, 258.8 mm clear height and recessed warm roof lighting. Verify tapered fabrication, fixings, support loads and lift hardware before manufacture.',
    bounds: [1450, 1283.1, bottom, 886.8, 454, height - bottom], cabinet: true
  });
  cabinet.position.set(wide.cabinet.position.x, 0, -(wide.startD + width));
  cabinet.rotation.copy(wide.cabinet.rotation);
  cabinet.userData.glazedDisplay = true;
  const planPanel = (name, points, y, h, material) => {
    const shape = new THREE.Shape();
    points.forEach(([x, d], i) => i ? shape.lineTo(x, d) : shape.moveTo(x, d));
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 400, uv.getY(i) / 1000);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, y, 0);
    const mesh = new THREE.Mesh(geometry, studio.materials[material]);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.exactClearance = true;
    cabinet.add(mesh);
    return mesh;
  };
  planPanel('Upper shallow cupboard tapered left side',
    [[0, 20], [sideWidth, 20], [leftAt(depth) + sideWidth, depth], [leftAt(depth), depth]],
    bottom, height - bottom, 'cabinetWood');
  box(cabinet, 'Upper shallow cupboard right side', width - 18, 20, bottom,
    18, depth - 20, height - bottom, 'cabinetWood');
  planPanel('Upper shallow cupboard tapered back',
    [[leftAt(depth - 18) + sideWidth, depth - 18], [width - 18, depth - 18],
      [width - 18, depth], [leftAt(depth) + sideWidth, depth]],
    bottom, height - 18 - bottom, 'cabinetInterior');
  const roofSplitX = leftAt(depth) + sideWidth + 10;
  planPanel('Upper shallow cupboard tapered roof',
    [[sideWidth, 20], [roofSplitX, 20], [roofSplitX, depth - 18], [leftAt(depth - 18) + sideWidth, depth - 18]],
    height - 18, 18, 'cabinetInterior');
  cabinet.updateWorldMatrix(true, false);
  const target = cabinet.localToWorld(new THREE.Vector3((roofSplitX + width - 18) / 2, bottom + 80, -100));
  routedRectPanel(cabinet, 'Upper shallow cupboard roof',
    { x: roofSplitX, d: 20, y: height - 18, w: width - 18 - roofSplitX, depth: depth - 38, h: 18 },
    { x: roofSplitX + 20, d: 48, w: width - 58 - roofSplitX, depth: 12 },
    { intensity: 1.2, emitterFractions: [0.5], castShadow: false, distance: 650, angle: 1.15, target });
  const door = new THREE.Group();
  door.name = 'Upper shallow cupboard top glass hinge';
  door.position.set(0, height - 2, 0);
  cabinet.add(door);
  const leaf = new THREE.Group();
  leaf.position.y = -(height - 2);
  door.add(leaf);
  glazedSlopingDoor(leaf, 'Upper shallow cupboard black-framed door', width, bottom + 2, () => height - 2);
  const pull = leaf.getObjectByName('Upper shallow cupboard black-framed door bronze pull');
  pull.position.set(width / 2, bottom + 35, pull.position.z);
  pull.rotation.z = Math.PI / 2;
  studio.registerCabinetDoor(door, -Math.PI / 2, 'x');
  studio.alcoveUpperReturn = { cabinet, door, bottom, top: height, height: height - bottom,
    width, depth, tapered: true, taper, backWidth: width - leftAt(depth),
    usableDepth: depth - 38, clearHeight: height - 18 - bottom,
    floor: wide.cabinet.getObjectByName(wide.cabinet.name + ' illuminated shelf 6 solid backing'),
    installationConfirmed: false };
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

window.buildFrontFacingPurifierCabinet = function (studio) {
  const { box, module, materials, routedRectPanel } = studio;
  const name = '450 mm front-facing Aquaguard enclosure';
  const cabinet = module(studio.upperGroup, {
    name, size: '450 x 720 x 400 mm / separate overhead chimney duct chase',
    note: '720 mm enclosure with the supplied upright, front-facing 340 W x 220 D x 460 H mm appliance lowered 120 mm. The real 110 x 160 mm underside opening is centred under its spout. Rear mounting supports and rear service connections follow the new orientation; the accessible inlet valve is on the right-side wall. One full-height opaque service door gives access to the purifier and duct without a horizontal seam. The wall-side hinge has a proposed 86-degree opening restrictor to clear the wall and adjacent upper door. A divider separates the purifier from the duct, with a dry side gap for the power cable. Verify hinge hardware, appliance servicing, heat separation, fixings, full-water load and all installation requirements before manufacture.',
    bounds: [5, 5, 1280, 450, 400, 720], cabinet: true
  });
  cabinet.position.set(355, 0, -405);
  cabinet.rotation.y = Math.PI;
  window.addHoodDuctSide(studio, cabinet, name + ' right side', 332, 1280, 720);
  box(cabinet, name + ' back', -82, 382, 1298, 414, 18, 684, 'cabinetInterior');
  window.addHoodDuctSide(studio, cabinet, name + ' left side', -100, 1280, 720);

  const door = new THREE.Group();
  door.name = 'Aquaguard front service door hinge';
  door.position.x = 350;
  cabinet.add(door);
  box(door, 'Aquaguard opaque front service door', -448, 0, 1282, 446, 18, 716, 'cabinetWood');
  box(door, 'Aquaguard front service door pull', -437, -10, 1548, 8, 10, 64, 'cabinetHardware');
  studio.registerCabinetDoor(door, 86 * Math.PI / 180);

  materials.purifierBody = new THREE.MeshStandardMaterial({ color: 0xf1f2ef, roughness: 0.35 });
  const appliance = new THREE.Group();
  appliance.name = 'Aquaguard - upright front-facing orientation';
  appliance.position.set(125, -172, -216.5);
  cabinet.add(appliance);
  box(appliance, 'Purifier upper body within supplied overall envelope', -170, -80, 1555, 340, 190, 375, 'purifierBody');
  box(appliance, 'Purifier lower rear body', -170, -10, 1470, 340, 120, 85, 'purifierBody');
  box(appliance, 'Purifier dispensing recess left cheek', -170, -80, 1470, 125, 70, 85, 'purifierBody');
  box(appliance, 'Purifier dispensing recess right cheek', 45, -80, 1470, 125, 70, 85, 'purifierBody');
  box(appliance, 'Purifier front fascia', -150, -83, 1555, 300, 3, 335, 'black');
  box(appliance, 'Purifier dispensing recess back', -45, -11, 1470, 90, 1, 85, 'black');
  box(appliance, 'Purifier dispensing neck', -5, -90, 1542, 10, 10, 13, 'metal');
  const spout = box(appliance, 'Purifier dispensing spout', -5, -110, 1530, 10, 27, 12, 'metal');
  box(cabinet, 'Provisional purifier rear mounting plate', -15, 374, 1640, 280, 8, 80, 'metal');
  for (const x of [-5, 235]) {
    box(cabinet, 'Provisional purifier rear stand-off ' + x, x, 326.5, 1680, 20, 47.5, 20, 'metal');
  }
  cabinet.updateWorldMatrix(true, true);
  box(cabinet, 'Purifier bottom front rail', -82, 20, 1280, 414, 20, 18, 'cabinetInterior');
  box(cabinet, 'Purifier bottom left of dispensing opening', -82, 40, 1280, 152, 160, 18, 'cabinetInterior');
  const rearFloor = new THREE.Shape();
  rearFloor.moveTo(-82, 200);
  rearFloor.lineTo(332, 200);
  rearFloor.lineTo(332, 382);
  rearFloor.lineTo(-82, 382);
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
    { x: 180, d: 40, y: 1280, w: 152, depth: 160, h: 18 },
    { x: 250, d: 80, w: 12, depth: 80 },
    { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 1100, angle: 1.15,
      target: new THREE.Vector3(180, 930, -480), getOpen: () => true });
  const target = cabinet.localToWorld(new THREE.Vector3(125, 1330, -120));
  routedRectPanel(cabinet, name + ' underside opening LED',
    { x: 80, d: 80, y: 1344, w: 24, depth: 100, h: 18 },
    { x: 86, d: 100, w: 12, depth: 60 },
    { intensity: 1.4, emitterFractions: [0.5], castShadow: false, distance: 500, angle: 1.1, target,
      getOpen: () => true });
  routedRectPanel(cabinet, name + ' interior LED',
    { x: -82, d: 20, y: 1775, w: 378, depth: 362, h: 18 },
    { x: -62, d: 50, w: 338, depth: 12 },
    { intensity: 1.8, emitterFractions: [0.5], castShadow: false, distance: 750, angle: 1.25, target,
      getOpen: () => studio.cabinetDoors.some(d => d.pivot === door && d.open) });
  box(cabinet, 'Aquaguard duct-chase roof', -82, 20, 1982, 414, 362, 18, 'cabinetInterior');
  studio.waterPurifierCabinet = {
    cabinet, door, appliance, spout, left: 5, width: 450, height: 720, depth: 400,
    applianceDropMm: 120,
    applianceDimensionsMm: [340, 220, 460], installedFootprintMm: [340, 220],
    orientation: 'upright, front-facing',
    dispensingOpening: { x: 70, d: 40, width: 110, depth: 160, bottom: 1280, top: 1298 },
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
    [200, 1590, -331.5], 5, 10, 'z', 'black');
  const cord = tube(cabinet, 'Aquaguard power cord in dry side service gap', [
    [250, 1916, -362], [250, 1900, -362], [310, 1888, -360],
    [310, 1600, -360], [200, 1600, -350], [200, 1590, -336.5]
  ], 2.5, 'black');

  const inlet = new THREE.Group();
  inlet.name = 'Aquaguard cold-water inlet and accessible isolation valve - provisional';
  cabinet.add(inlet);
  connector(inlet, 'Aquaguard inlet wall escutcheon', [330.5, 1610, -70], 15, 3, 'x', 'metal');
  connector(inlet, 'Aquaguard inlet stub', [321, 1610, -70], 5.5, 16, 'x', 'metal');
  box(inlet, 'Aquaguard cold-water isolation valve body', 300, 60, 1600, 13, 20, 20, 'metal');
  connector(inlet, 'Aquaguard isolation-valve spindle', [306, 1624, -70], 5, 8, 'y', 'metal');
  box(inlet, 'Aquaguard blue isolation-valve lever', 303, 56, 1628, 6, 28, 5, 'purifierFeed');
  connector(inlet, 'Aquaguard feed take-off', [306, 1610, -86.5], 4.5, 13, 'z', 'purifierFeed');
  const feedConnector = connector(cabinet, 'Aquaguard appliance feed connection - provisional',
    [285, 1510, -331.5], 5, 10, 'z', 'purifierFeed');
  const feed = tube(cabinet, 'Aquaguard blue inlet tube behind appliance', [
    [306, 1610, -93], [310, 1610, -93], [310, 1510, -350],
    [285, 1510, -350], [285, 1510, -336.5]
  ], 3.2, 'purifierFeed');
  const rejectConnector = connector(cabinet, 'Aquaguard appliance reject-water connection - provisional',
    [250, 1450, -331.5], 5, 10, 'z', 'purifierWaste');
  const exitLocal = new THREE.Vector3(310, 1280, -350);
  const rejectInternal = tube(cabinet, 'Aquaguard reject-water tube to underside grommet', [
    [250, 1450, -336.5], [250, 1450, -350], [310, 1310, -350], exitLocal.toArray()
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
    bounds: [5, 125, 1810, cooking.hoodOutlet.x + 72, 170, 190]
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
  for (const x of [600, 525, 300]) {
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
    bounds: [cooking.hob.x, 5, 1830, 600, 400, 170]
  });
  bridge.position.set(cooking.hob.x + cooking.hob.width, 0, -405);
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
