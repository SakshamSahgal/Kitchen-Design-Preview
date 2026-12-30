/* global THREE */
window.createWorkstationSink = function (studio) {
  const { materials, box, cylinder, tube } = studio;
  const group = new THREE.Group();
  group.name = 'Workstation sink assembly';
  const body = new THREE.Group();
  body.name = 'Sink body - 762 x 457.2 x 228.6 mm';
  group.add(body);
  const fittings = new THREE.Group();
  fittings.name = 'Photo-approximated taps and removable accessories';
  group.add(fittings);
  const length = 30 * 25.4;
  const depth = 18 * 25.4;
  const height = 9 * 25.4;
  materials.sinkGunmetal = new THREE.MeshStandardMaterial({
    name: 'Brushed gunmetal sink', color: 0x273234, metalness: 0.62, roughness: 0.32,
    side: THREE.DoubleSide
  });
  materials.sinkChrome = new THREE.MeshStandardMaterial({
    name: 'Brushed stainless fittings', color: 0xaab5b7, metalness: 0.8, roughness: 0.28
  });
  materials.sinkRubber = new THREE.MeshStandardMaterial({
    name: 'Black silicone', color: 0x171e1d, roughness: 0.88
  });
  const wood = document.createElement('canvas');
  wood.width = 128;
  wood.height = 512;
  const woodContext = wood.getContext('2d');
  woodContext.fillStyle = '#ad7249';
  woodContext.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 80; i++) {
    woodContext.strokeStyle = i % 3 ? '#965f3a55' : '#d19a6566';
    woodContext.lineWidth = i % 5 === 0 ? 2 : 0.7;
    woodContext.beginPath();
    const wx = (i * 43.7) % 128;
    woodContext.moveTo(wx, 0);
    woodContext.bezierCurveTo(wx + 8, 160, wx - 7, 330, wx + 3, 512);
    woodContext.stroke();
  }
  const woodTexture = new THREE.CanvasTexture(wood);
  woodTexture.encoding = THREE.sRGBEncoding;
  woodTexture.wrapS = woodTexture.wrapT = THREE.RepeatWrapping;
  woodTexture.repeat.set(1 / 345, 1 / 218);
  materials.sinkBoard = new THREE.MeshStandardMaterial({
    name: 'Walnut cutting board', color: 0xffffff, map: woodTexture, roughness: 0.65
  });
  function rounded(x, d, w, l, r, path = new THREE.Shape()) {
    path.moveTo(x + r, d);
    path.lineTo(x + w - r, d);
    path.quadraticCurveTo(x + w, d, x + w, d + r);
    path.lineTo(x + w, d + l - r);
    path.quadraticCurveTo(x + w, d + l, x + w - r, d + l);
    path.lineTo(x + r, d + l);
    path.quadraticCurveTo(x, d + l, x, d + l - r);
    path.lineTo(x, d + r);
    path.quadraticCurveTo(x, d, x + r, d);
    path.closePath();
    return path;
  }
  function plate(parent, name, x, d, w, l, r, y, h, material, holes = []) {
    const shape = rounded(x, d, w, l, r);
    shape.holes.push(...holes);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 8 });
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, materials[material]);
    mesh.name = name;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const bowlHole = rounded(88, 12, depth - 100, length - 24, 18, new THREE.Path());
  plate(body, 'Gunmetal rim and integrated rear deck', 0, 0, depth, length, 12, -3, 3, 'sinkGunmetal', [bowlHole]);
  const drainHole = new THREE.Path();
  drainHole.absellipse(325, 410, 40, 40, 0, Math.PI * 2, false);
  plate(body, 'Deep basin floor', 100, 24, depth - 124, length - 48, 12, -height, 2, 'sinkGunmetal', [drainHole]);

  const top = rounded(88, 12, depth - 100, length - 24, 18).getPoints(8);
  const bottom = rounded(100, 24, depth - 124, length - 48, 12).getPoints(8);
  const outerTop = rounded(86, 10, depth - 96, length - 20, 20).getPoints(8);
  const outerBottom = rounded(98, 22, depth - 120, length - 44, 14).getPoints(8);
  const positions = [];
  function point(p, y) { return [p.x, y, -p.y]; }
  function quad(a, b, c, d) { positions.push(...a, ...b, ...c, ...a, ...c, ...d); }
  for (let i = 0; i < top.length - 1; i++) {
    const j = i + 1;
    quad(point(top[i], -3), point(top[j], -3), point(bottom[j], -height + 2), point(bottom[i], -height + 2));
    quad(point(outerTop[j], -3), point(outerTop[i], -3), point(outerBottom[i], -height), point(outerBottom[j], -height));
    quad(point(bottom[i], -height + 2), point(bottom[j], -height + 2), point(outerBottom[j], -height), point(outerBottom[i], -height));
    quad(point(top[j], -3), point(top[i], -3), point(outerTop[i], -3), point(outerTop[j], -3));
  }
  const wallsGeometry = new THREE.BufferGeometry();
  wallsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  wallsGeometry.computeVertexNormals();
  const walls = new THREE.Mesh(wallsGeometry, materials.sinkGunmetal);
  walls.name = 'Tapered rounded basin walls';
  walls.castShadow = walls.receiveShadow = true;
  body.add(walls);
  cylinder(fittings, 'Sink waste cap', 325, 410, -height + 3, 38, 4, 'sinkGunmetal');
  cylinder(fittings, 'Waste outlet - approximate', 325, 410, -height - 40, 22, 40, 'sinkChrome');
  box(fittings, 'Rear control strip', 8, 12, 0, 66, length - 24, 12, 'sinkGunmetal');
  [42, 477].forEach((d, index) => {
    box(fittings, 'Waterfall outlet ' + (index + 1), 81, d, -8, 8, 205, 5, 'sinkChrome');
    box(fittings, 'Waterfall outlet slot ' + (index + 1), 89, d + 5, -8, 1, 195, 2, 'black');
  });
  [95, 436].forEach((x, index) => {
    box(fittings, 'Accessory support rail ' + (index + 1), x, 20, -25, 4, length - 40, 13, 'sinkGunmetal');
  });

  cylinder(fittings, 'Pull-out mixer base', 35, 370, 12, 18, 18, 'sinkGunmetal');
  tube(fittings, 'High-arc pull-out mixer', [
    [35, 370, 30], [35, 370, 200], [60, 370, 325],
    [125, 370, 370], [190, 370, 340], [210, 370, 280]
  ], 10, 'sinkChrome');
  cylinder(fittings, 'Pull-out spray head', 210, 370, 240, 15, 48, 'sinkGunmetal');
  box(fittings, 'Spray head button', 224, 364, 256, 3, 12, 18, 'sinkRubber');
  cylinder(fittings, 'Drinking-water tap base', 35, 665, 12, 11, 24, 'sinkChrome');
  tube(fittings, 'Separate drinking-water tap', [
    [35, 665, 36], [35, 665, 140], [50, 665, 220],
    [110, 665, 235], [150, 665, 190]
  ], 4, 'sinkChrome');
  cylinder(fittings, 'Soap dispenser base', 35, 95, 12, 14, 8, 'sinkChrome');
  cylinder(fittings, 'Soap dispenser pump', 35, 95, 20, 8, 35, 'sinkChrome');
  tube(fittings, 'Soap dispenser spout', [[35, 95, 52], [75, 95, 52], [85, 95, 43]], 4, 'sinkChrome');
  [210, 550].forEach((d, index) => {
    cylinder(fittings, 'Control dial ' + (index + 1), 35, d, 12, 19, 25, 'sinkChrome');
    box(fittings, 'Dial index ' + (index + 1), 33.5, d - 16, 37, 3, 9, 0.7, 'black');
  });
  for (let i = 0; i < 5; i++) {
    box(fittings, 'Water selector key ' + (i + 1), 60, 235 + i * 36, 12, 16, 30, 4, 'sinkChrome');
  }
  const displayCanvas = document.createElement('canvas');
  displayCanvas.width = 256;
  displayCanvas.height = 80;
  const displayContext = displayCanvas.getContext('2d');
  displayContext.fillStyle = '#111e24';
  displayContext.fillRect(0, 0, 256, 80);
  displayContext.fillStyle = '#9bdeeb';
  displayContext.font = '32px monospace';
  displayContext.fillText('28 C  00:08', 10, 52);
  const displayTexture = new THREE.CanvasTexture(displayCanvas);
  displayTexture.encoding = THREE.sRGBEncoding;
  materials.sinkDisplay = new THREE.MeshBasicMaterial({ name: 'Illustrative temperature display', map: displayTexture });
  const display = new THREE.Mesh(new THREE.PlaneGeometry(90, 28), materials.sinkDisplay);
  display.name = 'Illustrative temperature display';
  display.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  display.position.set(33, 12.5, -458);
  fittings.add(display);

  const basketHoles = [];
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 8; j++) {
      const hole = new THREE.Path();
      hole.absellipse(135 + i * 23, 58 + j * 24, 3.2, 3.2, 0, Math.PI * 2, false);
      basketHoles.push(hole);
    }
  }
  plate(fittings, 'Perforated removable strainer floor', 122, 45, 290, 210, 10, -70, 1.5, 'sinkChrome', basketHoles);
  const basketOpening = rounded(122, 45, 290, 210, 10, new THREE.Path());
  plate(fittings, 'Strainer basket sides', 120, 43, 294, 214, 12, -70, 58, 'sinkChrome', [basketOpening]);
  plate(fittings, 'Strainer basket support rim', 92, 37, 350, 226, 14, -12, 3, 'sinkChrome', [
    rounded(122, 45, 290, 210, 10, new THREE.Path())
  ]);
  [98, 432].forEach((x, index) => {
    box(fittings, 'Roll-up rack silicone end ' + (index + 1), x - 4, 440, -13, 8, 298, 8, 'sinkRubber');
  });
  for (let i = 0; i < 25; i++) {
    const d = 445 + i * 12;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 334, 10), materials.sinkChrome);
    rod.name = 'Roll-up drying rack rod';
    rod.rotation.z = Math.PI / 2;
    rod.position.set(265, -8, -d);
    rod.castShadow = true;
    fittings.add(rod);
  }
  const boardHole = new THREE.Path();
  boardHole.absellipse(410, 710, 14, 14, 0, Math.PI * 2, false);
  plate(fittings, 'Removable walnut cutting board', 94, 520, 345, 218, 12, -4, 15, 'sinkBoard', [boardHole]);
  [103, 432].forEach(x => [535, 722].forEach(d => {
    cylinder(fittings, 'Board silicone foot', x, d, -12, 4, 8, 'sinkRubber');
  }));
  return {
    group, body, fittings,
    rejectDischargePoint: new THREE.Vector3(170, 50, -315),
    dimensions: { length, frontToBack: depth, bodyDepth: height },
    cutout: { length: length - 26, frontToBack: depth - 26, provisional: true }
  };
};
