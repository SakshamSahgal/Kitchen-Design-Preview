/* global THREE */
window.buildCookingBottlePullout = function (studio) {
  const { box, cylinder, module, materials } = studio;
  const cabinet = module(studio.design, {
    name: '150 mm bottle-and-jar pull-out cabinet',
    size: '150 mm module / 580 mm carcass depth / 400 mm pull-out travel',
    note: 'Two-level narrow bottle and jar storage beside the hob, with a 150 mm front and 400 mm runners. Lower bottles and upper jars are illustrative. Standard 150 mm pull-out hardware, usable widths, full-load support and hob heat separation require supplier confirmation. The adjacent corner and preparation fronts are both 350 mm; the hob and aligned chimney move 50 mm right without changing the walls or counter length.',
    bounds: [805, 5, 0, 150, 1049, 870], cabinet: true
  });
  box(cabinet, 'Bottle pull-out left side', 805, 5, 150, 18, 580, 720, 'cabinetWood');
  box(cabinet, 'Bottle pull-out right side', 937, 5, 150, 18, 580, 720, 'cabinetWood');
  box(cabinet, 'Bottle pull-out back', 823, 5, 168, 114, 18, 684, 'cabinetInterior');
  box(cabinet, 'Bottle pull-out floor', 823, 23, 150, 114, 562, 18, 'cabinetInterior');
  box(cabinet, 'Bottle pull-out recessed plinth', 805, 23, 0, 150, 510, 150, 'black');
  studio.routedRectPanel(cabinet, 'Bottle pull-out roof LED',
    { x: 823, d: 23, y: 852, w: 114, depth: 562, h: 18 },
    { x: 843, d: 530, w: 74, depth: 12 },
    { intensity: 1, emitterFractions: [0.5], castShadow: false, distance: 650, angle: 1.25,
      target: new THREE.Vector3(880, 450, -370) });
  const group = new THREE.Group();
  group.name = '150 mm bottle-and-jar pull-out';
  cabinet.add(group);
  const front = box(group, 'Bottle pull-out oak front', 807, 586, 153, 146, 20, 714, 'cabinetWood');
  box(group, 'Bottle pull-out bronze pull', 876, 606, 710, 8, 8, 96, 'cabinetHardware');
  for (const y of [184, 486]) {
    box(group, 'Bottle pull-out tray base ' + y, 828, 186, y, 104, 400, 6, 'metal');
    for (const x of [828, 928]) box(group, 'Bottle pull-out tray side ' + x + '-' + y,
      x, 186, y + 6, 4, 400, 40, 'metal');
    for (const d of [186, 582]) box(group, 'Bottle pull-out tray end ' + d + '-' + y,
      832, d, y + 6, 96, 4, 40, 'metal');
    for (const [fixed, moving] of [[823, 825], [935, 932]]) {
      box(cabinet, 'Bottle pull-out fixed runner ' + fixed + '-' + y, fixed, 186, y + 2, 2, 400, 24, 'metal');
      box(group, 'Bottle pull-out moving runner ' + moving + '-' + y, moving, 186, y + 2, 3, 400, 24, 'metal');
    }
  }
  materials.bottleStorageGlass = new THREE.MeshPhysicalMaterial({
    name: 'Illustrative bottle and jar glass', color: 0xc7d2aa,
    transparent: true, opacity: 0.6, roughness: 0.1
  });
  for (const d of [240, 360, 480]) {
    cylinder(group, 'Stored bottle body ' + d, 880, d, 190, 25, 160, 'bottleStorageGlass');
    cylinder(group, 'Stored bottle neck ' + d, 880, d, 350, 12, 30, 'bottleStorageGlass');
    cylinder(group, 'Stored bottle cap ' + d, 880, d, 380, 14, 8, 'black');
    cylinder(group, 'Stored jar body ' + d, 880, d, 492, 30, 120, 'bottleStorageGlass');
    cylinder(group, 'Stored jar lid ' + d, 880, d, 612, 32, 8, 'black');
  }
  studio.registerCabinetDrawer(group, 400);
  if (new URLSearchParams(location.search).get('pullout') === 'open') {
    studio.setCabinetDrawer(group, true, true);
  }
  return { cabinet, group, front, width: 150, travel: 400, trayLevels: [184, 486],
    hardwareConfirmed: false, installationConfirmed: false };
};

window.buildCookingZone = function (studio, {
  sinkFrontX, sinkSlabStartD, height, thickness, sinkFaceX = sinkFrontX - 10
}) {
  const { design, materials, box, cylinder, module, text, dimension } = studio;
  const back = 5, front = 625, end = 2077.8;
  const baseTop = height - thickness;
  const hob = { x: 955, d: 65, width: 600, depth: 510 };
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

  const makeBase = (left, width, name, drawerBase = false, lighting = {}, hingeAtLeft = false) => {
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
      pivot.position.set(left + (hingeAtLeft ? 0 : (i + 1) * doorWidth), 0, -606);
      cabinet.add(pivot);
      box(pivot, name + ' oak door ' + (i + 1), hingeAtLeft ? 2 : -doorWidth + 2, -20, 153,
        doorWidth - 4, 20, 714, 'cabinetWood');
      box(pivot, name + ' bronze pull ' + (i + 1), hingeAtLeft ? doorWidth - 34 : -doorWidth + 26, 0, 710,
        8, 8, 96, 'cabinetHardware');
      studio.registerCabinetDoor(pivot, hingeAtLeft ? 86 * Math.PI / 180 : -Math.PI / 2);
    }
    return cabinet;
  };
  const hobBase = makeBase(955, 600, '600 mm cooking base', true);
  const hobDrawers = [];
  const drawerSpecs = [
    { name: 'Cutlery drawer', frontY: 732, frontHeight: 136, nominalHeight: 140, floorY: 738, wallHeight: 44 },
    { name: 'Deep utensil drawer', frontY: 442, frontHeight: 286, nominalHeight: 290, floorY: 458, wallHeight: 210 },
    { name: 'Deep pan drawer', frontY: 152, frontHeight: 286, nominalHeight: 290, floorY: 178, wallHeight: 210 }
  ];
  // This is a planning allowance, not a substitute for the selected gas hob's installation instructions.
  box(hobBase, 'Provisional hob separator - supplier approval required', 974, 165, 810,
    562, 400, 3, 'metal');
  for (const x of [973, 1525]) {
    box(hobBase, 'Provisional separator mounting angle ' + x, x, 165, 813, 12, 400, 12, 'metal');
  }
  drawerSpecs.forEach((spec, i) => {
    const group = new THREE.Group();
    group.name = '600 mm cooking base ' + spec.name.toLowerCase();
    group.position.x = 50;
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
      box(hobBase, name + ' fixed 400 mm runner ' + x, x + 50, 186, spec.floorY + 12, 5, 400, 24, 'metal');
    }
    for (const x of [931, 1475]) {
      box(group, name + ' moving runner ' + x, x, 186, spec.floorY + 12, 4, 400, 24, 'metal');
    }
    studio.routedRectPanel(group, name + ' recessed LED',
      { x: 948, d: 550, y: wallTop - 18, w: 514, depth: 24, h: 18 },
      { x: 965, d: 556, w: 480, depth: 10 },
      { intensity: i ? 1.5 : 1, emitterFractions: [0.5], castShadow: i === 0,
        distance: 650, angle: 1.4, target: new THREE.Vector3(center, floorTop, -365) });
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
  const prepBase = makeBase(1555, 350, '350 mm preparation base', false,
    { castShadow: false, distance: 800, intensity: 3.2, angle: 1.3,
      target: new THREE.Vector3(1730, 650, -400) }, true);
  const prepDoorState = studio.cabinetDoors.find(door => door.pivot.parent === prepBase);
  const prepShelves = [380, 600].map((y, index) => {
    const shelf = new THREE.Group(), name = 'Preparation shelf ' + (index + 1);
    shelf.name = name;
    prepBase.add(shelf);
    studio.routedRectPanel(shelf, name + ' recessed LED',
      { x: 1575, d: 25, y, w: 310, depth: 530, h: 18 },
      { x: 1595, d: 530, w: 270, depth: 12 },
      { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 800, angle: 1.3,
        target: new THREE.Vector3(1730, index ? 418 : 188, -380), getOpen: () => prepDoorState.open });
    for (const x of [1573, 1875]) for (const d of [60, 510]) {
      box(prepBase, name + ' support ' + x + '-' + d, x, d, y - 6, 12, 20, 6, 'metal');
    }
    return { group: shelf, height: y, thickness: 18 };
  });
  if (new URLSearchParams(location.search).get('prep') === 'open') {
    studio.setCabinetDoor(prepDoorState.pivot, true, true);
  }
  const blindCorner = window.buildCookingCornerStorage(studio, { sinkFaceX, baseTop });
  const bottlePullout = window.buildCookingBottlePullout(studio);
  const { cornerReturn } = blindCorner;
  if (['open', 'extended'].includes(new URLSearchParams(location.search).get('corner'))) {
    studio.setCabinetDoor(blindCorner.door, true, true);
  }
  const endScribe = module(design, {
    name: 'Cooking run end scribe assembly',
    size: '172.8 mm fitted end return',
    note: 'Fixed end closure beneath the retained worktop landing. A 150 mm bottle pull-out and matching 350 mm side doors fit beside the 600 mm drawer base, with hob and chimney shifted 50 mm right. The original wall pier and counter length remain unchanged.',
    bounds: [1905, 586, 150, end - 1905, 20, 720]
  });
  box(endScribe, 'Cooking run end scribe', 1905, 586, 150, end - 1905, 20, 720, 'cabinetWood');
  box(endScribe, 'Cooking run end scribe plinth', 1905, 23, 0, end - 1905, 510, 150, 'black');
  const wallSkirting = module(design, {
    name: 'Continuous skirting around the alcove pier',
    size: '150 mm height / fitted return to the recessed display plinth',
    note: 'Matching removable base trim continues around the existing wall into the shallow display recess without altering the architecture.',
    bounds: [2064.8, 533, 0, 18, 406.8, 150]
  });
  box(wallSkirting, 'Pier wall skirting', 2064.8, 533, 0, 18, 406.8, 150, 'black');
  const shallowReturn = module(design, {
    name: '300 mm shallow oak return / fixed pier',
    size: '300 mm nominal / 309.4 mm fitted front / 172.8 mm depth / 2000 mm height',
    note: 'Continuous glass cabinet set with one shared 18 mm divider at the junction with the neighboring tall cabinet. The redundant shallow-cabinet side and fitting gap are removed; shelves and back extend to the shared divider, and the fitted glass leaf retains a normal 4 mm operating reveal. Six recessed 3000K strips and aligned shelves retain 134.8 mm usable depth, without altering the slab or wall pier. The same hinge, bronze pull and preparation-door coordination remain. Verify wiring, glass, fixings, hinges and shelf loads before manufacture.',
    bounds: [1580, 533, 0, 502.8, 408.8, 2000], cabinet: true
  });
  const returnBody = new THREE.Group();
  returnBody.name = 'Shallow oak return carcass';
  returnBody.position.set(1905, 0, -932.4);
  returnBody.rotation.y = -Math.PI / 2;
  returnBody.userData.glazedDisplay = true;
  shallowReturn.add(returnBody);
  const returnInteriorX = -9.4, returnInteriorWidth = 291.4, returnFrontWidth = 309.4;
  box(returnBody, 'Shallow return side 282', 282, 20, 150, 18, 152.8, 1850, 'cabinetWood');
  box(returnBody, 'Shallow return back', returnInteriorX, 154.8, 168, returnInteriorWidth, 18, 1814, 'cabinetInterior');
  const returnClearGap = (2000 - 150 - 7 * 18) / 6;
  const returnShelves = Array.from({ length: 5 }, (_, level) =>
    168 + (level + 1) * returnClearGap + level * 18);
  box(returnBody, 'Shallow return shelf 150', returnInteriorX, 20, 150, returnInteriorWidth, 134.8, 18, 'cabinetInterior');
  let returnFloorY = 168;
  for (const y of [...returnShelves, 1982]) {
    returnBody.updateWorldMatrix(true, false);
    const target = returnBody.localToWorld(new THREE.Vector3(150, returnFloorY + 80, -100));
    studio.routedRectPanel(returnBody, 'Shallow return shelf ' + y,
      { x: returnInteriorX, d: 20, y, w: returnInteriorWidth, depth: 134.8, h: 18 },
      { x: returnInteriorX + 20, d: 48, w: returnInteriorWidth - 40, depth: 12 },
      { intensity: 1.2, emitterFractions: [0.5], castShadow: false, distance: 650, angle: 1.15, target });
    returnFloorY = y + 18;
  }
  for (const x of [300]) box(returnBody, 'Shallow return fitted side filler ' + x,
    x, 0, 153, 7.4, 18, 1847, 'cabinetWood');
  const returnDoor = new THREE.Group();
  returnDoor.name = 'Shallow oak return door hinge';
  returnDoor.position.x = 300;
  returnBody.add(returnDoor);
  const returnLeaf = new THREE.Group();
  returnLeaf.position.x = -returnFrontWidth;
  returnDoor.add(returnLeaf);
  studio.glazedSlopingDoor(returnLeaf, 'Shallow return black-framed glass door', returnFrontWidth, 153, () => 1998);
  const returnPull = returnLeaf.getObjectByName('Shallow return black-framed glass door bronze pull');
  returnPull.name = 'Shallow return bronze pull';
  returnPull.position.set(22, 1146, 5);
  returnPull.scale.y = 3;
  studio.registerCabinetDoor(returnDoor, Math.PI / 2);
  studio.registerCabinetInterlock(returnDoor, prepDoorState.pivot);
  box(shallowReturn, 'Shallow return recessed plinth', 1945, 533, 0, 119.8, 406.8, 150, 'black');
  const returnStorage = {
    cabinet: shallowReturn, carcass: returnBody, door: returnDoor,
    width: returnFrontWidth, nominalWidth: 300, interiorStartX: returnInteriorX, interiorWidth: returnInteriorWidth,
    depth: 172.8, height: 2000, usableDepth: 134.8, shelfHeights: returnShelves,
    frontX: 1905, startD: 625, endD: 941.8, wallFittingGapMm: 5
  };
  text('600 mm GAS HOB / JOINED STONE COUNTER', 1110, 350, 1450, 1000);
  dimension(426.8, front, end, front, 930, '900 mm finished height / continuous L counter');
  studio.cookingZone = {
    worktop, hobBase, prepBase, prepShelves, cornerReturn, endScribe, wallSkirting, shallowReturn: returnStorage,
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
    hoodClearanceMm: 750, wallFittingGapMm: 5, hobDrawers, blindCorner, bottlePullout,
    preparationBaseLeftMm: 1555, bottlePulloutRemoved: false,
    hobDrawerGapMm: 842 - hobDrawers[0].boxTopMm, hobDrawerArrangementConfirmed: false,
    drawerRearServiceVoidMm: 186 - back - 18
  };
};
