/* global THREE */
window.buildCookingCornerStorage = function (studio, { sinkFaceX, baseTop }) {
  const { design, box, cylinder, module, materials } = studio;
  const cabinet = module(design, {
    name: '800 mm blind-corner cabinet / 350 mm door',
    size: '800 mm body / 350 mm hinged front / fixed corner shelf',
    note: 'Simple reach-in storage: the floor and fixed shelf continue into the blind corner, without sliding parts or a dividing wall. Keep infrequently used items in the deep corner. Use the door one at a time with the adjacent sink door; shelf reinforcement, load rating and reach must be confirmed before manufacture.',
    bounds: [5, 5, 0, 800, 949, baseTop], cabinet: true
  });
  box(cabinet, 'Blind corner left side', 5, 5, 150, 18, 507, 680, 'cabinetWood');
  box(cabinet, 'Blind corner right side', 787, 5, 150, 18, 580, 720, 'cabinetWood');
  box(cabinet, 'Blind corner back', 23, 5, 168, 764, 6, 662, 'cabinetInterior');
  box(cabinet, 'Blind corner main floor', 23, 11, 150, 764, 501, 18, 'cabinetInterior');
  box(cabinet, 'Blind corner stepped floor', sinkFaceX + 1, 512, 150,
    787 - sinkFaceX - 1, 73, 18, 'cabinetInterior');
  box(cabinet, 'Blind corner rear support', 605, 23, 830, 182, 30, 40, 'cabinetInterior');
  box(cabinet, 'Blind corner hinge mounting stile', 455, 565, 168, 18, 20, 662, 'cabinetWood');
  box(cabinet, 'Blind corner recessed plinth', 473, 515, 0, 332, 18, 150, 'black');
  box(cabinet, 'Blind corner concealed plinth', 23, 475, 0, sinkFaceX - 23, 18, 150, 'black');
  studio.routedRectPanel(cabinet, 'Blind corner fixed top LED',
    { x: 473, d: 565, y: 830, w: 314, depth: 20, h: 40 },
    { x: 495, d: 570, w: 270, depth: 10 },
    { intensity: 3, emitterFractions: [0.5], target: new THREE.Vector3(680, 650, -300) });
  const door = new THREE.Group();
  door.name = '350 mm blind-corner door hinge';
  door.position.set(455, 0, -606);
  cabinet.add(door);
  box(door, 'Blind corner oak door', 2, -20, 153, 346, 20, 714, 'cabinetWood');
  box(door, 'Blind corner bronze pull', 316, 0, 710, 8, 8, 96, 'cabinetHardware');
  studio.registerCabinetDoor(door, Math.PI / 2);
  const doorState = studio.cabinetDoors.find(item => item.pivot === door);
  const sinkDoor = studio.cabinetDoors.find(item => item.pivot.name === 'Sink cabinet hinge 1');
  if (sinkDoor) studio.registerCabinetInterlock(door, sinkDoor.pivot);
  studio.routedRectPanel(cabinet, 'Blind corner hidden top LED',
    { x: 51, d: 460, y: 830, w: 404, depth: 20, h: 40 },
    { x: 70, d: 465, w: 365, depth: 10 },
    { intensity: 2.5, emitterFractions: [0.5], castShadow: false, distance: 900,
      target: new THREE.Vector3(240, 650, -220) });
  const shelf = new THREE.Group();
  shelf.name = 'Blind corner fixed shelf';
  cabinet.add(shelf);
  studio.routedRectPanel(shelf, 'Blind corner shelf recessed LED',
    { x: 25, d: 13, y: 480, w: 760, depth: 497, h: 18 },
    { x: 45, d: 465, w: 720, depth: 12 },
    { intensity: 3, emitterFractions: [0.25, 0.75], castShadow: false, distance: 900,
      angle: 1.3, target: new THREE.Vector3(450, 180, -220), getOpen: () => doorState.open });
  box(shelf, 'Blind corner shelf front return', sinkFaceX + 1, 510, 480,
    785 - sinkFaceX - 1, 53, 18, 'cabinetInterior');
  box(shelf, 'Blind corner shelf front lip', 475, 563, 480, 310, 19, 18, 'cabinetInterior');
  box(cabinet, 'Blind corner shelf left support', 23, 30, 460, 18, 445, 20, 'cabinetInterior');
  box(cabinet, 'Blind corner shelf right support', 769, 30, 460, 18, 525, 20, 'cabinetInterior');
  box(cabinet, 'Blind corner shelf front reinforcement', 41, 490, 460, 728, 18, 20, 'metal');
  for (const [level, y] of [['lower', 168], ['upper', 498]]) {
    cylinder(cabinet, 'Blind corner ' + level + ' stored pot', 690, 280, y, 80, 130, 'metal');
    cylinder(cabinet, 'Blind corner ' + level + ' stored lid', 690, 440, y, 60, 4, 'metal');
    box(cabinet, 'Blind corner ' + level + ' lid grip', 675, 435, y + 4, 30, 10, 12, 'black');
    cylinder(cabinet, 'Blind corner ' + level + ' deep stored pot', 240, 240, y, 70, 120, 'metal');
  }
  const cornerReturn = module(design, {
    name: 'Fitted oak corner return',
    size: '38.2 mm fitted corner face / removable service infill',
    note: 'Retained corner infill beside the sink. The corner front is 350 mm, matching the preparation door, with a separate 150 mm bottle pull-out beside the hob.',
    bounds: [sinkFaceX - 60, 515, 0, 473 - sinkFaceX + 60, 91, baseTop]
  });
  box(cornerReturn, 'Corner return oak face', sinkFaceX, 586, 150, 455 - sinkFaceX, 20, baseTop - 150, 'cabinetWood');
  box(cornerReturn, 'Corner return continuous plinth', sinkFaceX - 60, 515, 0,
    473 - sinkFaceX + 60, 18, 150, 'black');
  const interiorMm = { width: 764, depth: 501, height: 662 };
  return { cabinet, door, shelves: [{ group: shelf, height: 480, thickness: 18 }], cornerReturn,
    frontWidthMm: 350, bodyWidthMm: 800, interiorMm, storageType: 'fixed-shelf reach-in',
    shelfLoadRatingConfirmed: false };
};
