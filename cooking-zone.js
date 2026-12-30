/* global THREE */
window.buildCookingZone = function (studio, {
  sinkFrontX, sinkSlabStartD, height, thickness, sinkFaceX = sinkFrontX - 10
}) {
  const { design, materials, box, cylinder, module, text, dimension } = studio;
  const back = 5, front = 625, end = 2077.8;
  const baseTop = height - thickness;
  const hob = { x: 905, d: 65, width: 600, depth: 510 };
  const cutout = { x: hob.x + 20, d: 80, width: 560, depth: 480 };
  const center = hob.x + hob.width / 2;
  const worktop = module(design, {
    name: 'Joined cooking counter / 600 mm gas hob',
    size: '900 mm finished height / 620 mm depth / 30 mm stone / 600 mm hob',
    note: 'Flush L-shaped joint to the existing sink slab, with matching oak corner infill below. Glen 6001 SS TS is shown in ducted mode at its published 600 W x 500 D x 140 H mm body size, 750 mm above the pan supports. Product detailing, outlet position/diameter, compact elbow, installation clearances and extraction performance remain provisional. The gas hob remains a planning placeholder; confirm its cutout, gas supply and combustion ventilation.',
    bounds: [5, back, 830, end - 5, front - back, 1195]
  });
  box(worktop, 'Cooking worktop corner bridge', 5, back, baseTop,
    sinkFrontX - 5, sinkSlabStartD - back, thickness, 'stone');
  box(worktop, 'Cooking worktop left of hob', sinkFrontX, back, baseTop,
    cutout.x - sinkFrontX, front - back, thickness, 'stone');
  box(worktop, 'Cooking worktop right of hob', cutout.x + cutout.width, back, baseTop,
    end - cutout.x - cutout.width, front - back, thickness, 'stone');
  box(worktop, 'Cooking worktop rear strip', cutout.x, back, baseTop,
    cutout.width, cutout.d - back, thickness, 'stone');
  box(worktop, 'Cooking worktop front strip', cutout.x, cutout.d + cutout.depth, baseTop,
    cutout.width, front - cutout.d - cutout.depth, thickness, 'stone');
  box(worktop, 'Corner rear support cleat', 5, back, 830, 600, 45, 40, 'cabinetInterior');
  box(worktop, 'Corner wall-side support cleat', 5, 50, 830,
    45, sinkSlabStartD - 50, 40, 'cabinetInterior');
  box(worktop, 'Cooking stone upstand', 5, back, height, end - 5, 15, 100, 'stone');
  materials.hobGlass = new THREE.MeshPhysicalMaterial({
    name: 'Black glass gas hob', color: 0x101918, metalness: 0.18,
    roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08
  });
  box(worktop, 'Gas hob glass deck', hob.x, hob.d, height, hob.width, hob.depth, 8, 'hobGlass');
  box(worktop, 'Gas hob recessed body', cutout.x + 1, cutout.d + 1, 842,
    cutout.width - 2, cutout.depth - 2, height - 842, 'black');
  [[center - 160, 200, 45], [center + 160, 200, 36],
    [center - 160, 435, 36], [center + 160, 435, 29]].forEach(([x, d, radius], i) => {
    cylinder(worktop, 'Gas burner ' + (i + 1) + ' stainless seat', x, d, height + 8, radius + 8, 5, 'metal');
    cylinder(worktop, 'Gas burner ' + (i + 1) + ' cap', x, d, height + 13, radius, 8, 'black');
    box(worktop, 'Pan support ' + (i + 1) + ' crossbar', x - 65, d - 4, height + 30, 130, 8, 10, 'black');
    box(worktop, 'Pan support ' + (i + 1) + ' longitudinal bar', x - 4, d - 65, height + 30, 8, 130, 10, 'black');
  });
  [center - 130, center - 45, center + 40, center + 125].forEach((x, i) => {
    cylinder(worktop, 'Gas hob control knob ' + (i + 1), x, 535, height + 8, 14, 12, 'metal');
    box(worktop, 'Gas hob knob index ' + (i + 1), x - 1, 527, height + 20, 2, 8, 0.8, 'black');
  });
  const hoodBottom = height + 40 + 750;
  const hoodTop = hoodBottom + 140, hoodGroup = new THREE.Group();
  hoodGroup.name = 'Glen 6001 SS TS - ducted - published body envelope';
  worktop.add(hoodGroup);
  box(hoodGroup, 'Glen 6001 SS TS stainless body', hob.x, back, hoodBottom + 5, 600, 500, 135, 'metal');
  box(hoodGroup, 'Hood filter underside', hob.x + 25, back + 25, hoodBottom, 550, 450, 5, 'black');
  for (let i = 0; i < 12; i++) {
    box(hoodGroup, 'Hood filter slat ' + i, hob.x + 40 + i * 44, back + 40, hoodBottom,
      24, 420, 2, 'metal');
  }
  box(hoodGroup, 'Glen black touch-control fascia', hob.x + 18, back + 497, hoodBottom + 28,
    564, 3, 66, 'hobGlass');
  for (let i = 0; i < 5; i++) {
    box(hoodGroup, 'Glen touch-control index ' + (i + 1), center - 56 + i * 26,
      back + 499.5, hoodBottom + 57, 8, 0.5, 2, 'metal');
  }
  materials.hoodLamp = new THREE.MeshStandardMaterial({
    name: 'Warm hood lamp lenses', color: 0xffe6bb, emissive: 0xffd69a, emissiveIntensity: 0.8
  });
  for (const x of [hob.x + 80, hob.x + 490]) {
    box(hoodGroup, 'Hood lamp lens', x, back + 455, hoodBottom, 30, 20, 2, 'hoodLamp');
  }
  const elbowRadius = 80, elbowAngle = Math.PI / 2;
  const elbowCenter = new THREE.Vector3(center - elbowRadius, hoodTop, -210);
  const elbowEnd = elbowCenter.clone().add(new THREE.Vector3(
    elbowRadius * Math.cos(elbowAngle), elbowRadius * Math.sin(elbowAngle), 0));
  const fallStart = new THREE.Vector3(850, 1910, -210), runEnd = new THREE.Vector3(260, 1890, -210);
  const third = (fallStart.x - runEnd.x) / 3, hoodDuctApproach = new THREE.CurvePath();
  // Keep the full bore above the hood until it clears the body, then fall gently.
  hoodDuctApproach.add(new THREE.LineCurve3(elbowEnd, fallStart));
  hoodDuctApproach.add(new THREE.CubicBezierCurve3(fallStart,
    fallStart.clone().add(new THREE.Vector3(-third, 0, 0)),
    runEnd.clone().add(new THREE.Vector3(third, 0, 0)), runEnd));

  const makeBase = (left, width, name, drawerBase = false, lighting = {}) => {
    const cabinet = module(design, {
      name, size: width + ' mm base / 580 mm carcass / 900 mm finished counter',
      note: drawerBase
        ? '600 mm drawer base: shallow divided cutlery drawer over two deep utensil drawers, with 400 mm runners and recessed sensor lights. A provisional 50 mm hob-body keep-out and rear service void are shown; the hob supplier must approve the separator, ventilation and drawer arrangement before manufacture.'
        : 'Matching oak cabinet with a hinged front and recessed warm LED.',
      bounds: [left, back, 0, width, 1050, baseTop],
      cabinet: true
    });
    box(cabinet, name + ' recessed plinth', left, back + 18, 0, width, 510, 150, 'black');
    box(cabinet, name + ' left side', left, back, 150, 18, 580, 720, 'cabinetWood');
    box(cabinet, name + ' right side', left + width - 18, back, 150, 18, 580, 720, 'cabinetWood');
    box(cabinet, name + ' back', left + 18, back, 168, width - 36, 18, 702, 'cabinetInterior');
    box(cabinet, name + ' floor', left + 18, back + 18, 150, width - 36, 562, 18, 'cabinetInterior');
    box(cabinet, name + ' rear support rail', left + 18, back + 18, 830, width - 36, 30, 40, 'cabinetInterior');
    if (drawerBase) {
      box(cabinet, name + ' front support rail', left + 18, 565, 830, width - 36, 20, 40, 'cabinetInterior');
      return cabinet;
    }
    studio.routedRectPanel(cabinet, name + ' front rail LED',
      { x: left + 18, d: 565, y: 830, w: width - 36, depth: 20, h: 40 },
      { x: left + 40, d: 570, w: width - 80, depth: 10 },
      { intensity: 2, emitterFractions: [0.28], ...lighting });
    const doorWidth = width;
    for (let i = 0; i < 1; i++) {
      const pivot = new THREE.Group();
      pivot.name = name + ' hinge ' + (i + 1);
      pivot.position.set(left + (i + 1) * doorWidth, 0, -606);
      cabinet.add(pivot);
      box(pivot, name + ' oak door ' + (i + 1), -doorWidth + 2, -20, 153,
        doorWidth - 4, 20, 714, 'cabinetWood');
      box(pivot, name + ' bronze pull ' + (i + 1), -doorWidth + 26, 0, 710,
        8, 8, 96, 'cabinetHardware');
      studio.registerCabinetDoor(pivot, -Math.PI / 2);
    }
    return cabinet;
  };
  const hobBase = makeBase(905, 600, '600 mm cooking base', true);
  const hobDrawers = [];
  const drawerSpecs = [
    { name: 'Cutlery drawer', frontY: 732, frontHeight: 136, nominalHeight: 140, floorY: 738, wallHeight: 44 },
    { name: 'Deep utensil drawer', frontY: 442, frontHeight: 286, nominalHeight: 290, floorY: 458, wallHeight: 210 },
    { name: 'Deep pan drawer', frontY: 152, frontHeight: 286, nominalHeight: 290, floorY: 178, wallHeight: 210 }
  ];
  // This is a planning allowance, not a substitute for the selected gas hob's installation instructions.
  box(hobBase, 'Provisional hob separator - supplier approval required', 924, 165, 810,
    562, 400, 3, 'metal');
  for (const x of [923, 1475]) {
    box(hobBase, 'Provisional separator mounting angle ' + x, x, 165, 813, 12, 400, 12, 'metal');
  }
  drawerSpecs.forEach((spec, i) => {
    const group = new THREE.Group();
    group.name = '600 mm cooking base ' + spec.name.toLowerCase();
    hobBase.add(group);
    const name = spec.name, floorTop = spec.floorY + 10, wallTop = floorTop + spec.wallHeight;
    const front = box(group, name + ' oak front', 907, 586, spec.frontY, 596, 20, spec.frontHeight, 'cabinetWood');
    box(group, name + ' horizontal bronze pull', 1065, 606, spec.frontY + spec.frontHeight - 24,
      280, 10, 8, 'cabinetHardware');
    box(group, name + ' floor', 936, 186, spec.floorY, 538, 400, 10, 'cabinetInterior');
    box(group, name + ' left side', 936, 186, floorTop, 12, 400, spec.wallHeight, 'cabinetInterior');
    box(group, name + ' right side', 1462, 186, floorTop, 12, 400, spec.wallHeight, 'cabinetInterior');
    box(group, name + ' back', 948, 186, floorTop, 514, 12, spec.wallHeight, 'cabinetInterior');
    box(group, name + ' inner front', 948, 574, floorTop, 514, 12, spec.wallHeight, 'cabinetInterior');
    for (const x of [925, 1480]) {
      box(hobBase, name + ' fixed 400 mm runner ' + x, x, 186, spec.floorY + 12, 5, 400, 24, 'metal');
    }
    for (const x of [931, 1475]) {
      box(group, name + ' moving runner ' + x, x, 186, spec.floorY + 12, 4, 400, 24, 'metal');
    }
    studio.routedRectPanel(group, name + ' recessed LED',
      { x: 948, d: 550, y: wallTop - 18, w: 514, depth: 24, h: 18 },
      { x: 965, d: 556, w: 480, depth: 10 },
      { intensity: i ? 1.5 : 1, emitterFractions: [0.5], castShadow: i === 0,
        distance: 650, angle: 1.4, target: new THREE.Vector3(1205, floorTop, -365) });
    if (i === 0) {
      box(group, 'Cutlery organizer base', 956, 210, floorTop, 498, 340, 3, 'cabinetWood');
      for (const x of [956, 1080, 1203, 1326, 1450]) {
        box(group, 'Cutlery organizer divider ' + x, x, 210, floorTop + 3, 4, 340, 10, 'cabinetWood');
      }
      for (const d of [210, 546]) {
        box(group, 'Cutlery organizer end ' + d, 960, d, floorTop + 3, 490, 4, 10, 'cabinetWood');
      }
      for (let n = 0; n < 4; n++) {
        const x = 978 + n * 23;
        box(group, 'Spoon handle ' + n, x - 1.5, 270, floorTop + 4, 3, 100, 2, 'metal');
        const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), materials.metal);
        bowl.name = 'Spoon bowl ' + n;
        bowl.scale.set(8, 2, 13);
        bowl.position.set(x, floorTop + 6, -382);
        bowl.castShadow = bowl.receiveShadow = true;
        group.add(bowl);
        box(group, 'Fork handle ' + n, x + 123 - 1.5, 270, floorTop + 4, 3, 100, 2, 'metal');
        box(group, 'Fork shoulder ' + n, x + 123 - 6, 368, floorTop + 4, 12, 5, 2, 'metal');
        for (let tine = 0; tine < 4; tine++) {
          box(group, 'Fork tine ' + n + '-' + tine, x + 117 + tine * 3.5, 373, floorTop + 4,
            1.5, 20, 2, 'metal');
        }
      }
      box(group, 'Protected knife-slot insert', 1340, 230, floorTop + 3, 96, 270, 14, 'cabinetWood');
      for (let slot = 0; slot < 4; slot++) {
        box(group, 'Knife storage slot ' + slot, 1351 + slot * 21, 242, floorTop + 17, 4, 230, 1, 'black');
      }
    } else {
      const x = i === 1 ? 1205 : 1105, radius = i === 1 ? 125 : 110, potHeight = i === 1 ? 170 : 150;
      const profile = [[0, 0], [radius, 0], [radius, potHeight], [radius - 3, potHeight],
        [radius - 3, 4], [0, 4]].map(([r, y]) => new THREE.Vector2(r, y));
      const pot = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), materials.metal);
      pot.name = name + ' illustrative cooking pot';
      pot.position.set(x, floorTop, -365);
      pot.castShadow = pot.receiveShadow = true;
      group.add(pot);
      for (const side of [-1, 1]) {
        box(group, name + ' pot handle ' + side, x + side * (radius + 14) - 13, 340,
          floorTop + potHeight - 35, 26, 50, 8, 'black');
      }
      if (i === 2) {
        cylinder(group, 'Stored pan lid', 1350, 365, floorTop, 80, 4, 'metal');
        box(group, 'Stored lid handle', 1335, 360, floorTop + 4, 30, 10, 12, 'black');
      }
    }
    studio.registerCabinetDrawer(group, 400);
    hobDrawers.push({ group, front, ...spec, travel: 400, boxTopMm: wallTop, boxDepthMm: 400 });
  });
  const prepBase = makeBase(1655, 400, '400 mm preparation base', false,
    { castShadow: false, distance: 800, intensity: 3.2, angle: 1.3,
      target: new THREE.Vector3(1855, 650, -400) });
  const prepDoorState = studio.cabinetDoors.find(door => door.pivot.parent === prepBase);
  const prepShelves = [380, 600].map((y, index) => {
    const shelf = new THREE.Group(), name = 'Preparation shelf ' + (index + 1);
    shelf.name = name;
    prepBase.add(shelf);
    studio.routedRectPanel(shelf, name + ' recessed LED',
      { x: 1675, d: 25, y, w: 360, depth: 530, h: 18 },
      { x: 1695, d: 530, w: 320, depth: 12 },
      { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 800, angle: 1.3,
        target: new THREE.Vector3(1855, index ? 418 : 188, -380), getOpen: () => prepDoorState.open });
    for (const x of [1673, 2025]) for (const d of [60, 510]) {
      box(prepBase, name + ' support ' + x + '-' + d, x, d, y - 6, 12, 20, 6, 'metal');
    }
    return { group: shelf, height: y, thickness: 18 };
  });
  if (new URLSearchParams(location.search).get('prep') === 'open') {
    studio.setCabinetDoor(prepDoorState.pivot, true, true);
  }
  const blindCorner = window.buildCookingCornerStorage(studio, { sinkFaceX, baseTop });
  const left = 1505, width = 150, centerX = left + width / 2, basketWidth = width - 60;
  const prepCubby = module(design, {
    name: '150 mm bottle-and-jar pull-out cabinet',
    size: '150 mm modular base / 500 mm extension / two 90 x 490 mm baskets',
    note: 'Slim two-tier pull-out on the left of the hob, beside a 400 mm hinged cabinet. Recessed opening-sensor lights. Basket hardware, load rating and flexible LED wiring need supplier confirmation.',
    bounds: [left, back, 0, width, 1130, 870], cabinet: true
  });
  box(prepCubby, 'Preparation cubby plinth', left, back + 18, 0, width, 510, 150, 'black');
  box(prepCubby, 'Preparation cubby left side', left, back, 150, 18, 580, 720, 'cabinetWood');
  box(prepCubby, 'Preparation cubby right side', left + width - 18, back, 150, 18, 580, 720, 'cabinetWood');
  box(prepCubby, 'Preparation cubby back', left + 18, back, 168, width - 36, 18, 702, 'cabinetInterior');
  box(prepCubby, 'Preparation cubby floor', left + 18, back + 18, 150, width - 36, 562, 18, 'cabinetInterior');
  studio.routedRectPanel(prepCubby, 'Preparation cubby recessed LED',
    { x: left + 18, d: 565, y: 830, w: width - 36, depth: 20, h: 40 },
    { x: left + 40, d: 570, w: width - 80, depth: 10 },
    { intensity: 1.8, emitterFractions: [0.5] });
  const pullout = new THREE.Group();
  pullout.name = '150 mm bottle-and-jar pull-out';
  prepCubby.add(pullout);
  box(pullout, 'Bottle pull-out oak front', left + 2, 586, 152, width - 4, 20, 716, 'cabinetWood');
  box(pullout, 'Bottle pull-out horizontal bronze pull', centerX - 45, 606, 844, 90, 10, 8, 'cabinetHardware');
  box(prepCubby, 'Bottle pull-out fixed 500 mm runner', centerX - 20, 85, 170, 40, 500, 8, 'metal');
  box(pullout, 'Bottle pull-out moving runner', centerX - 12, 85, 178, 24, 500, 10, 'metal');
  for (const x of [left + 38, left + width - 42]) {
    box(pullout, 'Bottle pull-out front frame ' + x, x, 571, 188, 4, 4, 536, 'metal');
    for (const y of [212, 528, 716]) {
      box(pullout, 'Bottle pull-out front fixing ' + x + '-' + y, x, 575, y, 4, 11, 6, 'metal');
    }
  }
  materials.pantryBottle = new THREE.MeshPhysicalMaterial({
    name: 'Olive-green storage bottle', color: 0x647344, roughness: 0.22, clearcoat: 1
  });
  materials.pantryJar = new THREE.MeshPhysicalMaterial({
    name: 'Clear spice jar', color: 0xe7eeeb, transparent: true, opacity: 0.23,
    roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false
  });
  materials.spiceLid = new THREE.MeshStandardMaterial({
    name: 'Ivory spice-jar lids', color: 0xf3eee3, roughness: 0.35
  });
  const spices = [
    { name: 'Turmeric', color: 0xd69b17, fill: 96 },
    { name: 'Red chilli', color: 0x9e3c22, fill: 82 },
    { name: 'Cumin', color: 0x8a6540, fill: 104 },
    { name: 'Coriander', color: 0x9b874b, fill: 75 },
    { name: 'Black pepper', color: 0x39362d, fill: 92 },
    { name: 'Salt', color: 0xe7ddd0, fill: 100 }
  ];
  spices.forEach((spice, index) => {
    materials['spice' + index] = new THREE.MeshStandardMaterial({
      name: spice.name, color: spice.color, roughness: 0.88
    });
  });
  const baskets = [188, 500].map((y, index) => {
    const name = index ? 'Upper jar basket' : 'Lower bottle basket', floorTop = y + 18;
    if (index) {
      studio.routedRectPanel(pullout, 'Pull-out lower basket recessed LED',
        { x: left + 34, d: 89, y, w: basketWidth - 8, depth: 482, h: 18 },
        { x: left + 50, d: 530, w: width - 100, depth: 12 },
        { intensity: 4, emitterFractions: [0.5], castShadow: false,
          distance: 450, angle: 1.3, target: new THREE.Vector3(centerX, 206, -350) });
    } else {
      box(pullout, name + ' oak base', left + 34, 89, y, basketWidth - 8, 482, 18, 'cabinetInterior');
    }
    for (const railY of [y + 12, floorTop + 70, floorTop + 142]) {
      for (const x of [left + 30, left + width - 34]) {
        box(pullout, name + ' side rail ' + x + '-' + railY, x, 85, railY, 4, 490, 4, 'metal');
      }
      for (const d of [85, 571]) {
        box(pullout, name + ' end rail ' + d + '-' + railY, left + 34, d, railY, basketWidth - 8, 4, 4, 'metal');
      }
    }
    for (const x of [left + 30, left + width - 34]) for (const d of [85, 247, 409, 571]) {
      box(pullout, name + ' upright ' + x + '-' + d, x, d, floorTop, 4, 4, 142, 'metal');
    }
    for (const [jarIndex, d] of (index ? [125, 205, 285, 365, 445, 525] : [170, 330, 490]).entries()) {
      const x = centerX;
      if (index) {
        const filling = cylinder(pullout, spices[jarIndex].name + ' spice filling',
          x, d, floorTop + 4, 26, spices[jarIndex].fill, 'spice' + jarIndex);
        filling.userData.spice = spices[jarIndex].name;
        const jar = cylinder(pullout, name + ' jar ' + x + '-' + d, x, d, floorTop, 29, 122, 'pantryJar');
        jar.castShadow = false;
        cylinder(pullout, name + ' jar lid ' + x + '-' + d, x, d, floorTop + 122, 30, 12, 'spiceLid');
        box(pullout, spices[jarIndex].name + ' jar label', x - 12, d + 28, floorTop + 45,
          24, 1, 24, 'spiceLid');
      } else {
        const profile = [[0, 0], [30, 0], [33, 8], [33, 170], [14, 194],
          [14, 244], [0, 244]].map(([r, h]) => new THREE.Vector2(r, h));
        const bottle = new THREE.Mesh(new THREE.LatheGeometry(profile, 20), materials.pantryBottle);
        bottle.name = name + ' bottle ' + x + '-' + d;
        bottle.position.set(x, floorTop, -d);
        bottle.castShadow = bottle.receiveShadow = true;
        pullout.add(bottle);
        cylinder(pullout, bottle.name + ' cap', x, d, floorTop + 244, 16, 14, 'cabinetHardware');
      }
    }
    return { name, floorY: y, floorTop, width: basketWidth, depth: 490 };
  });
  studio.registerCabinetDrawer(pullout, 500);
  if (new URLSearchParams(location.search).get('pullout') === 'open') {
    studio.setCabinetDrawer(pullout, true, true);
  }
  const bottlePullout = { cabinet: prepCubby, group: pullout, baskets, travel: 500, left, centerX,
    nominalWidthMm: width, clearCarcassWidthMm: width - 36, hardwareConfirmed: false,
    spiceJarNames: spices.map(spice => spice.name) };
  const { cornerReturn } = blindCorner;
  if (['open', 'extended'].includes(new URLSearchParams(location.search).get('corner'))) {
    studio.setCabinetDoor(blindCorner.door, true, true);
  }
  const endScribe = module(design, {
    name: 'Cooking run end scribe assembly',
    size: '22.8 mm wall fitting allowance',
    note: 'Only the narrow wall-fitting allowance remains; the former 100 mm tray slot is part of the 400 mm hinged cabinet.',
    bounds: [2055, 586, 150, end - 2055, 20, 720]
  });
  box(endScribe, 'Cooking run end scribe', 2055, 586, 150, end - 2055, 20, 720, 'cabinetWood');
  box(endScribe, 'Cooking run end scribe plinth', 2055, 23, 0, end - 2055, 510, 150, 'black');
  const wallSkirting = module(design, {
    name: 'Continuous skirting around the alcove pier',
    size: '150 mm height / fitted return to the recessed display plinth',
    note: 'Matching removable base trim continues around the existing wall into the shallow display recess without altering the architecture.',
    bounds: [2064.8, 533, 0, 58, 424.8, 150]
  });
  box(wallSkirting, 'Pier wall skirting', 2064.8, 533, 0, 18, 424.8, 150, 'black');
  box(wallSkirting, 'Alcove skirting return', 2082.8, 939.8, 0, 40, 18, 150, 'black');
  text('600 mm GAS HOB / JOINED STONE COUNTER', 1110, 350, 1450, 1000);
  dimension(426.8, front, end, front, 930, '900 mm finished height / continuous L counter');
  studio.cookingZone = {
    worktop, hobBase, prepBase, prepShelves, prepCubby, cornerReturn, endScribe, wallSkirting,
    hob, cutout, height, thickness, back, front, end,
    sinkFrontX, sinkSlabStartD, hoodBottom, panSupportTop: height + 40,
    hood: {
      group: hoodGroup, model: 'Glen 6001 SS TS', sku: 'CH6001SS60TSBFLTW',
      dimensionsMm: [600, 500, 140], mode: 'ducted', advertisedAirflowM3h: 1000,
      bottomMm: hoodBottom, topMm: hoodTop, ceilingHeadroomMm: 2032 - hoodTop,
      source: 'https://glenindia.com/products/glen-60cm-1000-m3-h-straight-line-toughened-glass-chimney-6001-ss-ts-touch-sensor-control-silver',
      outletPositionConfirmed: false, outletDiameterConfirmed: false, installationConfirmed: false
    },
    hoodOutlet: new THREE.Vector3(center, hoodTop, -210),
    hoodDuctApproach, hoodElbow: { center: elbowCenter, radiusMm: elbowRadius, endAngle: elbowAngle },
    hoodClearanceMm: 750, wallFittingGapMm: 5, hobDrawers, bottlePullout, blindCorner,
    hobDrawerGapMm: 842 - hobDrawers[0].boxTopMm, hobDrawerArrangementConfirmed: false,
    drawerRearServiceVoidMm: 186 - back - 18
  };
};
