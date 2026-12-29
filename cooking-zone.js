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
    note: 'Flush L-shaped joint to the existing sink slab, with matching oak corner infill below. Hob and hood are planning placeholders: manufacturer cutout, gas supply, combustion ventilation and extraction route require professional confirmation.',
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
  box(worktop, '600 mm hood canopy', hob.x, back, hoodBottom + 5, 600, 500, 65, 'metal');
  box(worktop, 'Hood filter underside', hob.x + 25, back + 25, hoodBottom, 550, 450, 5, 'black');
  for (let i = 0; i < 12; i++) {
    box(worktop, 'Hood filter slat ' + i, hob.x + 40 + i * 44, back + 40, hoodBottom,
      24, 420, 2, 'metal');
  }
  box(worktop, 'Hood flue placeholder - outlet unconfirmed', hob.x + 200, back + 5, hoodBottom + 70,
    200, 220, 2025 - hoodBottom - 70, 'metal');
  box(worktop, 'Hood front controls', hob.x + 210, back + 500, hoodBottom + 14, 180, 3, 10, 'black');

  const makeBase = (left, width, name, drawerBase = false) => {
    const cabinet = module(design, {
      name, size: width + ' mm base / 580 mm carcass / 900 mm finished counter',
      note: drawerBase
        ? '600 mm drawer base: shallow divided cutlery drawer over two deep utensil drawers, with 400 mm runners and recessed sensor lights. A provisional 50 mm hob-body keep-out and rear service void are shown; the hob supplier must approve the separator, ventilation and drawer arrangement before manufacture.'
        : 'Matching oak cabinet with an empty storage interior, hinged front and recessed warm LED.',
      bounds: [left, back, 0, width, 1050, baseTop],
      cabinet: true
    });
    box(cabinet, name + ' recessed plinth', left + 18, back + 18, 0, width - 36, 510, 150, 'black');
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
      { intensity: 2, emitterFractions: [0.28] });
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
  const prepBase = makeBase(1505, 450, '450 mm preparation base');
  const prepCubby = module(design, {
    name: '300 mm open preparation cubby',
    size: '300 mm open base / 580 mm carcass / recessed lighting',
    note: 'Open pan and tray storage provides a prep landing beside the hob without a door swinging into the sink fronts.',
    bounds: [605, back, 0, 300, 580, 870], cabinet: true
  });
  prepCubby.userData.openStorage = true;
  box(prepCubby, 'Preparation cubby plinth', 623, back + 18, 0, 264, 510, 150, 'black');
  box(prepCubby, 'Preparation cubby left side', 605, back, 150, 18, 580, 720, 'cabinetWood');
  box(prepCubby, 'Preparation cubby right side', 887, back, 150, 18, 580, 720, 'cabinetWood');
  box(prepCubby, 'Preparation cubby back', 623, back, 168, 264, 18, 702, 'cabinetInterior');
  box(prepCubby, 'Preparation cubby floor', 623, back + 18, 150, 264, 562, 18, 'cabinetInterior');
  studio.routedRectPanel(prepCubby, 'Preparation cubby recessed LED',
    { x: 623, d: 565, y: 830, w: 264, depth: 20, h: 40 },
    { x: 645, d: 570, w: 220, depth: 10 },
    { intensity: 1.8, emitterFractions: [0.5] });
  const cornerReturn = module(design, {
    name: 'Fitted oak corner return',
    size: '20 mm oak face / matching recessed plinth / removable service infill',
    note: 'Closes the gap beneath the joined slab without changing either carcass. The sink corner stile provides hinge clearance; the infill face can be removed for servicing.',
    bounds: [sinkFaceX - 60, 515, 0, 623 - sinkFaceX + 60, 91, baseTop]
  });
  box(cornerReturn, 'Corner return oak face', sinkFaceX, 586, 150,
    605 - sinkFaceX, 20, baseTop - 150, 'cabinetWood');
  box(cornerReturn, 'Corner return cubby edge cap', 605, 585, 150,
    18, 21, baseTop - 150, 'cabinetWood');
  box(cornerReturn, 'Corner return continuous plinth', sinkFaceX - 60, 515, 0,
    623 - sinkFaceX + 60, 18, 150, 'black');
  const traySlot = module(design, {
    name: 'Open baking-tray slot and end scribe',
    size: '100 mm tray slot / 22.8 mm wall fitting allowance',
    note: 'Narrow open tray storage uses the remaining end space; no extra hinged door in the corner.',
    bounds: [1955, back, 0, end - 1955, 601, 870]
  });
  box(traySlot, 'Tray slot plinth', 1955, back, 0, end - 1955, 528, 150, 'black');
  box(traySlot, 'Tray slot left side', 1955, back, 150, 18, 580, 720, 'cabinetWood');
  box(traySlot, 'Tray slot right side', 2037, back, 150, 18, 580, 720, 'cabinetWood');
  box(traySlot, 'Tray slot floor', 1973, back, 150, 64, 580, 18, 'cabinetInterior');
  box(traySlot, 'Tray slot back', 1973, back, 168, 64, 18, 702, 'cabinetInterior');
  box(traySlot, 'Cooking run end scribe', 2055, 586, 150, end - 2055, 20, 720, 'cabinetWood');
  text('600 mm GAS HOB / JOINED STONE COUNTER', 1110, 350, 1450, 1000);
  dimension(426.8, front, end, front, 930, '900 mm finished height / continuous L counter');
  studio.cookingZone = {
    worktop, hobBase, prepBase, prepCubby, cornerReturn, traySlot, hob, cutout, height, thickness, back, front, end,
    sinkFrontX, sinkSlabStartD, hoodBottom, panSupportTop: height + 40,
    hoodClearanceMm: 750, wallFittingGapMm: 5, hobDrawers,
    hobDrawerGapMm: 842 - hobDrawers[0].boxTopMm, hobDrawerArrangementConfirmed: false,
    drawerRearServiceVoidMm: 186 - back - 18
  };
};
