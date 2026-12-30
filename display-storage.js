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
    box(cabinet, name + ' left side', 0, 20, bottom, 18, 380, height, 'cabinetWood');
    box(cabinet, name + ' right side', width - 18, 20, bottom, 18, 380, height, 'cabinetWood');
    box(cabinet, name + ' back', 18, 382, bottom + 18, width - 36, 18, height - 36, 'cabinetInterior');
    cabinet.updateWorldMatrix(true, false);
    routedRectPanel(cabinet, name + ' underside worktop LED',
      { x: 18, d: 20, y: bottom, w: width - 36, depth: 362, h: 18 },
      { x: 38, d: 195, w: width - 76, depth: 12 },
      { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 1100, angle: 1.15,
        target: new THREE.Vector3(left + width / 2, 930, -480), getOpen: () => true });
    const target = cabinet.localToWorld(new THREE.Vector3(width / 2, bottom + 108, -300));
    routedRectPanel(cabinet, name + ' interior LED',
      { x: 18, d: 20, y: 1982, w: width - 36, depth: 362, h: 18 },
      { x: 38, d: 50, w: width - 76, depth: 12 },
      { intensity: 1.8, emitterFractions: [0.5], castShadow: false, distance: 750, angle: 1.25, target });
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
};

window.buildSidewaysPurifierCabinet = function (studio) {
  const { box, module, materials, routedRectPanel } = studio;
  const name = '350 mm sideways Aquaguard enclosure';
  const cabinet = module(studio.upperGroup, {
    name, size: '350 x 600 x 400 mm / upright purifier rotated 90 degrees in plan',
    note: 'Uses the supplied 340 W x 220 D x 460 H mm overall appliance envelope, upright and turned sideways. The full-height front shutter and both side panels stay closed; a 110 x 160 mm rectangular opening through the horizontal underside gives access directly beneath the tap. Product shape and dispensing recess are generic planning geometry: confirm the selected purifier, tap position, full-water load, structural fixings, connections and filter-removal clearances before manufacture.',
    bounds: [5, 5, 1400, 350, 400, 600], cabinet: true
  });
  cabinet.position.set(355, 0, -405);
  cabinet.rotation.y = Math.PI;
  box(cabinet, name + ' right side', 332, 20, 1400, 18, 380, 600, 'cabinetWood');
  box(cabinet, name + ' back', 18, 382, 1418, 314, 18, 564, 'cabinetInterior');
  box(cabinet, name + ' left side', 0, 20, 1400, 18, 380, 600, 'cabinetWood');

  const door = new THREE.Group();
  door.name = 'Aquaguard front service door hinge';
  door.position.x = 350;
  cabinet.add(door);
  box(door, 'Aquaguard opaque front service door', -348, 0, 1402, 346, 18, 596, 'cabinetWood');
  box(door, 'Aquaguard front service door pull', -337, -10, 1818, 8, 10, 64, 'cabinetHardware');
  studio.registerCabinetDoor(door, Math.PI / 2);

  materials.purifierBody = new THREE.MeshStandardMaterial({ color: 0xf1f2ef, roughness: 0.35 });
  const appliance = new THREE.Group();
  appliance.name = 'Aquaguard - upright 90 degree plan rotation';
  appliance.position.set(175, -52, -201);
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
  box(cabinet, 'Provisional purifier mounting plate', 324, 60, 1760, 8, 280, 80, 'metal');
  for (const d of [90, 312]) {
    box(cabinet, 'Provisional purifier stand-off ' + d, 285, d, 1800, 47, 20, 20, 'metal');
  }
  cabinet.updateWorldMatrix(true, true);
  box(cabinet, 'Purifier bottom front rail', 18, 20, 1400, 314, 101, 18, 'cabinetInterior');
  box(cabinet, 'Purifier bottom rear rail', 18, 281, 1400, 314, 101, 18, 'cabinetInterior');
  routedRectPanel(cabinet, name + ' underside worktop LED',
    { x: 128, d: 121, y: 1400, w: 204, depth: 160, h: 18 },
    { x: 169, d: 161, w: 12, depth: 80 },
    { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 1100, angle: 1.15,
      target: new THREE.Vector3(180, 930, -480), getOpen: () => true });
  const target = cabinet.localToWorld(new THREE.Vector3(65, 1450, -201));
  routedRectPanel(cabinet, name + ' underside opening LED',
    { x: 18, d: 101, y: 1520, w: 24, depth: 200, h: 18 },
    { x: 24, d: 121, w: 12, depth: 160 },
    { intensity: 1.4, emitterFractions: [0.5], castShadow: false, distance: 500, angle: 1.1, target,
      getOpen: () => true });
  routedRectPanel(cabinet, name + ' interior LED',
    { x: 18, d: 20, y: 1982, w: 314, depth: 362, h: 18 },
    { x: 38, d: 50, w: 274, depth: 12 },
    { intensity: 1.8, emitterFractions: [0.5], castShadow: false, distance: 750, angle: 1.25, target,
      getOpen: () => studio.cabinetDoors.some(d => d.pivot === door && d.open) });
  studio.waterPurifierCabinet = {
    cabinet, door, appliance, spout, left: 5, width: 350, height: 600, depth: 400,
    applianceDimensionsMm: [340, 220, 460], installedFootprintMm: [220, 340],
    orientation: 'upright, quarter-turn in plan',
    dispensingOpening: { x: 18, d: 121, width: 110, depth: 160, bottom: 1400, top: 1418 },
    installationConfirmed: false
  };
};
