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
      note: 'Black-framed glazed display with an oak carcass and recessed shelf lighting. Flush with the existing niche; the stepped height clears the unchanged overhead structure. No microwave: the 254 mm recess cannot be specified as a safe convection-microwave enclosure. Electrical accessory is a planning placeholder requiring an electrician.',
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
    const shelfHeights = index ? [500, 850, 1200, 1550] : [500, 850, 1200];
    let floorY = 168;
    for (const [level, y] of [...shelfHeights, height - 18].entries()) {
      cabinet.updateWorldMatrix(true, false);
      const target = cabinet.localToWorld(new THREE.Vector3(225, floorY + 110, -225));
      routedRectPanel(cabinet, name + ' illuminated shelf ' + (level + 1),
        { x: 18, d: 20, y, w: 414, depth: 212, h: 18 },
        { x: 38, d: 48, w: 374, depth: 12 },
        { intensity: 2, emitterFractions: [0.5], castShadow: false, distance: 650, angle: 1.25, target });
      dish(cabinet, level % 2 ? 'bowls' : 'plates', 225, 130, floorY, level % 2 ? 64 : 76, level % 2 ? 2 : 5);
      if (level % 2) dish(cabinet, 'glass', 105, 130, floorY, 24);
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
    cabinets.push({ cabinet, door, height, width: 450, depth: 250, startD, endD, shelfHeights });
  }
  const service = cabinets[0].cabinet;
  const powerOutlet = box(service, 'Accessible spare power point - provisional', 48, 228, 220, 80, 4, 80, 'socketWhite');
  for (const [x, y] of [[85, 270], [70, 246], [100, 246]]) {
    box(service, 'Power-point socket opening ' + x, x, 226, y, 6, 2, 9, 'black');
  }
  studio.alcoveDisplay = {
    cabinets, niche, width: 900, depth: 250, heights: [1700, 2000],
    appliance: null, applianceOmittedReason: 'Flush 254 mm niche is too shallow to specify a convection microwave safely',
    powerOutlet, electricalInstallationConfirmed: false
  };
  materials.serviceAppliance = new THREE.MeshStandardMaterial({ color: 0xf1f2ef, roughness: 0.35 });
  const upperLayout = [
    { left: 1805, width: 250, height: 600, role: 'Tall wall storage' },
    { left: 1505, width: 300, height: 300, role: 'Wall storage' },
    { left: 455, width: 450, height: 300, role: 'Wall storage' },
    { left: 5, width: 450, height: 600, role: 'Aquaguard enclosure', appliance: 'purifier' }
  ];
  studio.upperCabinets = upperLayout.map(({ left, width, height, role, appliance }, index) => {
    const name = 'Upper cabinet ' + (index + 1) + ' - ' + role;
    const bottom = 2000 - height, depth = 400;
    const cabinet = module(studio.upperGroup, {
      name, size: width + ' x ' + height + ' x 400 mm opaque wall cabinet',
      note: appliance
        ? 'Opaque hinged service cabinet, without fixed shelves. Purifier envelope follows the supplied 340 W x 220 D x 460 H mm dimensions; the product appearance is generic. Verify the selected model, connections, mounting and servicing clearances before manufacture. No geyser is installed.'
        : 'Opaque hinged storage with recessed worktop lighting. Inner cabinets have 760 mm clearance above the pan supports; the taller outer cabinet is 300 mm beyond the hob edge. Confirm the selected hob and hood installation clearances and nominal module availability before manufacture.',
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
    const shelfHeights = !appliance && height > 300 ? [1690] : [];
    let storageFloor = bottom + 18;
    for (const y of [...shelfHeights, 1982]) {
      const target = cabinet.localToWorld(new THREE.Vector3(width / 2, storageFloor + 90, -300));
      routedRectPanel(cabinet, name + (y === 1982 ? ' interior LED' : ' shelf LED'),
        { x: 18, d: 20, y, w: width - 36, depth: 362, h: 18 },
        { x: 38, d: 50, w: width - 76, depth: 12 },
        { intensity: 1.8, emitterFractions: [0.5], castShadow: false, distance: 750, angle: 1.25, target });
      if (!appliance) dish(cabinet, 'plates', width / 2, 160, storageFloor, 86, 5);
      storageFloor = y + 18;
    }
    let applianceEnvelope = null;
    if (appliance === 'purifier') {
      const x = (width - 340) / 2, d = 155, y = 1470;
      applianceEnvelope = box(cabinet, 'Water purifier - supplied 340 W x 220 D x 460 H mm envelope',
        x, d, y, 340, 220, 460, 'serviceAppliance');
      box(cabinet, 'Purifier front fascia', x + 20, d - 3, y + 80, 300, 3, 340, 'black');
      box(cabinet, 'Purifier dispensing recess', x + 135, d - 7, y + 20, 70, 4, 65, 'metal');
      box(cabinet, 'Purifier tap', x + 165, d - 21, y + 60, 10, 18, 12, 'metal');
      box(cabinet, 'Provisional purifier mounting bracket', (width - 250) / 2, 374, 1780, 250, 8, 50, 'metal');
    }
    const door = new THREE.Group();
    door.name = name + ' hinge';
    const rightHand = index === upperLayout.length - 1, offset = rightHand ? -width : 0;
    door.position.x = rightHand ? width : 0;
    cabinet.add(door);
    box(door, name + ' opaque oak door', offset + 2, 0, bottom + 2, width - 4, 18, height - 4, 'cabinetWood');
    box(door, name + ' bronze pull', offset + (rightHand ? 13 : width - 21), -10,
      bottom + height / 2 - 32, 8, 10, 64, 'cabinetHardware');
    studio.registerCabinetDoor(door, rightHand ? Math.PI / 2 : -Math.PI / 2);
    return { cabinet, door, left, width, height, depth, bottom, role, appliance, applianceEnvelope, shelfHeights,
      installationClearancesConfirmed: false };
  });
  const end = studio.upperCabinets[0];
  box(end.cabinet, 'Upper-run 22.8 mm wall fitting scribe', -22.8, 0, 1400, 22.8, 18, 600, 'cabinetWood');
};
