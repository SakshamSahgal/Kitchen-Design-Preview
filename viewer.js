/* global THREE */
(() => {
  const $ = id => document.getElementById(id);
  const parameters = new URLSearchParams(location.search);
  try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe9e7e1);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    document.body.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 5, 40000);
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 250;
    controls.maxDistance = 12000;
    controls.maxPolarAngle = Math.PI * 0.94;
    const ambient = new THREE.HemisphereLight(0xe4eeff, 0x736048, 0.28);
    scene.add(ambient);
    const sun = new THREE.SpotLight(0xfff1d8, 3.2, 5500, 1.05, 0.8, 1.5);
    sun.name = 'Window daylight emitter';
    sun.position.set(-150, 1650, -1016);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 5500;
    sun.shadow.bias = -0.0002;
    sun.shadow.normalBias = 1.5;
    sun.target.position.set(1000, 450, -1500);
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xe4efff, 0.1);
    fill.position.set(3000, 2200, 1500);
    scene.add(fill);
    const environmentCanvas = document.createElement('canvas');
    environmentCanvas.width = 512;
    environmentCanvas.height = 256;
    const environmentContext = environmentCanvas.getContext('2d');
    const sky = environmentContext.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#9baab8');
    sky.addColorStop(0.5, '#a7a49b');
    sky.addColorStop(1, '#3c3830');
    environmentContext.fillStyle = sky;
    environmentContext.fillRect(0, 0, 512, 256);
    environmentContext.fillStyle = '#fff8e9';
    environmentContext.fillRect(72, 54, 100, 103);
    environmentContext.fillStyle = '#d6e4ee';
    environmentContext.fillRect(344, 68, 42, 84);
    const environmentTexture = new THREE.CanvasTexture(environmentCanvas);
    environmentTexture.encoding = THREE.sRGBEncoding;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(environmentTexture).texture;
    environmentTexture.dispose();
    pmrem.dispose();
    const room = new THREE.Group();
    room.name = 'ORIGINAL_ROOM_UNCHANGED';
    const loaded = new THREE.ColladaLoader().parse(window.kitchenModel, '').scene;
    loaded.traverse(object => {
      if (!object.isMesh && !object.isLineSegments) return;
      const geometry = object.geometry.clone();
      const transform = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
      transform.premultiply(new THREE.Matrix4().makeScale(25.4, 25.4, 25.4));
      transform.premultiply(new THREE.Matrix4().makeTranslation(-41 * 25.4, 0, 28.11 * 25.4));
      geometry.applyMatrix4(transform);
      const positions = geometry.attributes.position, indices = geometry.index;
      const count = indices ? indices.count : positions.count, stride = object.isMesh ? 3 : 2;
      const parts = [[], []];
      for (let i = 0; i < count; i += stride) {
        const vertices = Array.from({ length: stride }, (_, j) => indices ? indices.getX(i + j) : i + j);
        const heights = vertices.map(index => positions.getY(index));
        const ceiling = Math.min(...heights) >= 2005 && Math.max(...heights) - Math.min(...heights) < 0.01;
        parts[Number(ceiling)].push(...vertices);
      }
      parts.forEach((part, ceiling) => {
        if (!part.length) return;
        const partGeometry = geometry.clone();
        partGeometry.clearGroups();
        partGeometry.setIndex(part);
        const mesh = object.isMesh ?
          new THREE.Mesh(partGeometry, new THREE.MeshStandardMaterial({ color: 0xe7e3da, roughness: 0.92, side: THREE.DoubleSide })) :
          new THREE.LineSegments(partGeometry, new THREE.LineBasicMaterial({ color: 0x858d83, transparent: true, opacity: 0.3 }));
        mesh.name = 'Existing ' + (object.name || 'room shell') + (ceiling ? ' - ceiling' : '');
        mesh.userData.ceiling = Boolean(ceiling);
        mesh.castShadow = object.isMesh;
        mesh.receiveShadow = true;
        room.add(mesh);
      });
    });
    scene.add(room);
    function updateCutaway() {
      room.traverse(object => {
        if (object.userData.ceiling) object.visible = !$('cutaway').checked;
      });
      renderer.shadowMap.needsUpdate = true;
    }
    updateCutaway();
    const design = new THREE.Group();
    design.name = 'NEW_MODULAR_INTERIOR';
    scene.add(design);
    const upperGroup = new THREE.Group();
    upperGroup.name = 'Upper storage and appliances';
    design.add(upperGroup);
    const labels = new THREE.Group();
    labels.name = 'Dimensions and labels - display only';
    scene.add(labels);
    const clearance = new THREE.Group();
    clearance.name = 'Clearance overlays - display only';
    scene.add(clearance);
    const proxies = [];
    const materials = {};
    function material(name, color, options = {}) {
      materials[name] = new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...options });
      materials[name].name = name;
      return materials[name];
    }
    material('sage', 0x81998b, { roughness: 0.78 });
    material('sageDark', 0x4f6b5b, { roughness: 0.8 });
    material('oak', 0xb48b5e, { roughness: 0.8 });
    material('interior', 0xe0d5bf);
    material('stone', 0xf0eee4, { roughness: 0.28 });
    material('metal', 0x9ca6a6, { metalness: 0.85, roughness: 0.28 });
    material('brass', 0xbbaa75, { metalness: 0.8, roughness: 0.35 });
    material('black', 0x172320, { roughness: 0.3, metalness: 0.2 });
    material('glass', 0x162c2e, { roughness: 0.1, metalness: 0.35 });
    material('white', 0xf4f3ed, { roughness: 0.45 });
    material('water', 0x648e94, { roughness: 0.2, metalness: 0.25 });
    function box(parent, name, x, d, y, width, depth, height, mat = 'sage') {
      if (Math.min(width, depth, height) <= 0) throw new Error('Invalid box: ' + name);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), materials[mat] || mat);
      mesh.position.set(x + width / 2, y + height / 2, -d - depth / 2);
      mesh.name = name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function cylinder(parent, name, x, d, y, radius, height, mat = 'metal') {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), materials[mat]);
      mesh.position.set(x, y + height / 2, -d);
      mesh.name = name;
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function tube(parent, name, points, radius = 8, mat = 'metal') {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, d, y]) => new THREE.Vector3(x, y, -d)));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 10, false), materials[mat]);
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function module(parent, info) {
      const group = new THREE.Group();
      group.name = info.name;
      group.userData.module = info;
      parent.add(group);
      if (info.bounds) proxies.push({ ...info, group });
      return group;
    }
    function text(textValue, x, d, y, width = 430, color = '#294f42') {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 192;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fffffff0';
      ctx.beginPath();
      ctx.roundRect(2, 2, 1020, 188, 24);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.font = '500 42px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(textValue, 512, 96, 970);
      const texture = new THREE.CanvasTexture(canvas);
      texture.encoding = THREE.sRGBEncoding;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }));
      sprite.position.set(x, y, -d);
      sprite.scale.set(width, width * 192 / 1024, 1);
      sprite.renderOrder = 20;
      labels.add(sprite);
      return sprite;
    }
    function line(points, color = 0x557c67, parent = labels, dashed = false) {
      const geometry = new THREE.BufferGeometry().setFromPoints(points.map(([x, d, y]) => new THREE.Vector3(x, y, -d)));
      const material = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 45, gapSize: 25 }) :
        new THREE.LineBasicMaterial({ color });
      const object = new THREE.Line(geometry, material);
      if (dashed) object.computeLineDistances();
      parent.add(object);
      return object;
    }
    function dimension(x1, d1, x2, d2, y, caption) {
      line([[x1, d1, y], [x2, d2, y]]);
      const dx = x2 - x1, dd = d2 - d1, length = Math.hypot(dx, dd);
      const nx = -dd / length * 35, nd = dx / length * 35;
      [[x1, d1], [x2, d2]].forEach(([x, d]) => line([[x - nx, d - nd, y], [x + nx, d + nd, y]]));
      text(caption, (x1 + x2) / 2, (d1 + d2) / 2, y + 50, Math.min(570, Math.max(330, length * 0.55)));
    }
    function setStatus(value) { $('status').textContent = value; }
    const invalidateShadows = () => { renderer.shadowMap.needsUpdate = true; };
    const studio = { THREE, scene, room, design, upperGroup, labels, clearance, proxies, materials, box, cylinder, tube, module, text, line, dimension, setStatus, invalidateShadows };
    window.prepareKitchenInteractions(studio);
    window.buildKitchen(studio);
    function setLightingMode(mode) {
      const evening = mode === 'evening';
      ambient.intensity = evening ? 0.09 : 0.28;
      sun.intensity = evening ? 0.025 : 3.2;
      fill.intensity = evening ? 0.025 : 0.1;
      renderer.toneMappingExposure = evening ? 1.15 : 1.08;
      scene.background.set(evening ? 0x252d35 : 0xe9e7e1);
      scene.traverse(object => {
        if (!object.isMesh) return;
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.forEach(material => { if (material.isMeshStandardMaterial) material.envMapIntensity = evening ? 0.13 : 0.55; });
      });
      $('lighting-mode').value = evening ? 'evening' : 'daylight';
      invalidateShadows();
    }
    $('lighting-mode').onchange = event => setLightingMode(event.target.value);
    setLightingMode(parameters.get('lighting') || 'evening');
    function pose(name) {
      if (name === 'pocket') studio.setInnerPocketDoor(true, true);
      if (name === 'services' || name === 'connections') studio.setCabinetDoor(studio.waterPurifierCabinet.door, true, true);
      if (name === 'connections' || name === 'duct') studio.setDuctCoversOpen(true);
      if (name === 'duct') {
        studio.upperCabinets.slice(2).forEach(unit => studio.setCabinetDoor(unit.door, true, true));
        studio.setCabinetDoor(studio.waterPurifierCabinet.door, true, true);
      }
      const poses = {
        overview: { eye: [4850, 4650, 4750], target: [950, 650, -1000] },
        plan: { eye: [1000, 6200, -1000], target: [1000, 0, -1001] },
        inside: { eye: [580, 1510, -2080], target: [1120, 1150, -360] },
        sink: { eye: [1300, 1730, -1550], target: [100, 950, -1016] },
        'window-light': { eye: [1450, 1450, -1280], target: [-15, 1370, -1003], fov: 56 },
        cooking: { eye: [1900, 1650, -1800], target: [980, 1030, -360], fov: 66 },
        bottles: { eye: [1250, 1100, -1550], target: [1000, 470, -400], fov: 66 },
        prep: { eye: [1300, 950, -1450], target: [1705, 480, -320], fov: 44 },
        return: { eye: [350, 1250, -1520], target: [1940, 1080, -1100], fov: 74 },
        microwave: { eye: [850, 1350, -1690], target: [2000, 1100, -1575], fov: 60 },
        'alcove-top': { eye: [1400, 2350, -1600], target: [2100, 1820, -1550], fov: 66 },
        'left-return': { eye: [850, 1100, -1510], target: [1990, 860, -2040], fov: 64 },
        alcove: { eye: [350, 1250, -1380], target: [2000, 1020, -1435], fov: 78 },
        'alcove-alignment': { eye: [1000, 1300, -1650], target: [1870, 800, -1000], fov: 76 },
        vegetables: { eye: [1000, 750, -1400], target: [1850, 350, -1435], fov: 60 },
        uppers: { eye: [1350, 1600, -1800], target: [1350, 1500, -250], fov: 75 },
        purifier: { eye: [450, 980, -550], target: [230, 1358, -285], fov: 70 },
        'purifier-front': { eye: [700, 1640, -1300], target: [230, 1640, -390], fov: 48 },
        services: { eye: [1000, 1570, -1450], target: [230, 1510, -235], fov: 66 },
        connections: { eye: [300, 1850, -1100], target: [175, 1735, -185], fov: 55 },
        duct: { eye: [650, 1740, -1600], target: [650, 1810, -210], fov: 67 },
        exhaust: { eye: [-1250, 2200, -700], target: [-254, 1760, -300], fov: 55 },
        corner: { eye: [1200, 1100, -1300], target: [520, 500, -620], fov: 48 },
        storage: { eye: [1300, 1250, -500], target: [1260, 600, -2430] },
        pocket: { eye: [1450, 675, -2430], target: [2030, 675, -2500], fov: 75 }
      };
      const p = poses[name] || poses.overview;
      camera.fov = p.fov || 42;
      camera.updateProjectionMatrix();
      camera.position.fromArray(p.eye);
      controls.target.fromArray(p.target);
      camera.up.set(0, 1, 0);
      controls.update();
    }
    document.querySelectorAll('[data-view]').forEach(button => {
      button.onclick = () => {
        pose(button.dataset.view);
        document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b === button));
      };
    });
    $('cutaway').onchange = updateCutaway;
    $('uppers').onchange = () => { upperGroup.visible = $('uppers').checked; };
    $('labels').onchange = () => { labels.visible = $('labels').checked; };
    $('clearance').onchange = () => { clearance.visible = $('clearance').checked; };
    pose(parameters.get('view') || 'overview');
    if (!parameters.has('view')) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('kitchen-camera'));
        if (saved) {
          camera.position.fromArray(saved.position);
          controls.target.fromArray(saved.target);
          controls.update();
        }
      } catch (_) { /* A fresh preview has no saved camera. */ }
    }
    $('labels').checked = parameters.get('labels') === '1';
    labels.visible = $('labels').checked;
    if (parameters.get('uppers') === '0') { $('uppers').checked = false; upperGroup.visible = false; }
    window.bindKitchenInteractions(studio, camera, renderer.domElement);
    const auditMeshCache = new WeakMap(), auditPairCache = new WeakMap();
    function audit() {
      scene.updateMatrixWorld(true);
      const originalTriangles = [];
      room.traverse(mesh => {
        if (!mesh.isMesh) return;
        const p = mesh.geometry.attributes.position, indices = mesh.geometry.index;
        const count = indices ? indices.count : p.count;
        for (let i = 0; i < count; i += 3) {
          const points = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(p, indices ? indices.getX(i + j) : i + j));
          const triangle = new THREE.Triangle(...points);
          if (triangle.getArea() > 0.01) originalTriangles.push(triangle);
        }
      });
      const failures = [];
      const approachSwings = new Set();
      const entry = new THREE.Box3(new THREE.Vector3(-254, 1, -2158), new THREE.Vector3(900, 1930, -1525));
      const worldTriangles = new Map();
      function meshTriangles(mesh) {
        if (worldTriangles.has(mesh)) return worldTriangles.get(mesh);
        const p = mesh.geometry.attributes.position, indices = mesh.geometry.index;
        const cached = auditMeshCache.get(mesh), matrix = mesh.matrixWorld.elements;
        if (cached && cached.geometry === mesh.geometry && cached.position === p && cached.index === indices &&
          cached.positionVersion === p.version && cached.indexVersion === indices?.version &&
          cached.matrix.every((value, i) => value === matrix[i])) {
          worldTriangles.set(mesh, cached.faces);
          return cached.faces;
        }
        const count = indices ? indices.count : p.count, faces = [];
        for (let i = 0; i < count; i += 3) {
          const vertices = [0, 1, 2].map(j =>
            new THREE.Vector3().fromBufferAttribute(p, indices ? indices.getX(i + j) : i + j).applyMatrix4(mesh.matrixWorld));
          const face = new THREE.Triangle(...vertices);
          if (face.getArea() > 0.001) faces.push(face);
        }
        worldTriangles.set(mesh, faces);
        auditMeshCache.set(mesh, { geometry: mesh.geometry, position: p, index: indices,
          positionVersion: p.version, indexVersion: indices?.version, matrix: matrix.slice(), faces });
        return faces;
      }
      function trianglesIntersect(a, b) {
        const av = [a.a, a.b, a.c], bv = [b.a, b.b, b.c];
        const edges = v => v.map((p, i) => new THREE.Vector3().subVectors(v[(i + 1) % 3], p));
        const ae = edges(av), be = edges(bv);
        const an = a.getNormal(new THREE.Vector3()), bn = b.getNormal(new THREE.Vector3());
        const axes = [an, bn];
        ae.forEach(e => {
          be.forEach(f => axes.push(new THREE.Vector3().crossVectors(e, f)));
          axes.push(new THREE.Vector3().crossVectors(an, e));
        });
        be.forEach(e => axes.push(new THREE.Vector3().crossVectors(bn, e)));
        return axes.every(axis => {
          if (axis.lengthSq() < 1e-12) return true;
          axis.normalize();
          const ap = av.map(p => p.dot(axis)), bp = bv.map(p => p.dot(axis));
          return Math.max(...ap) >= Math.min(...bp) - 0.001 &&
            Math.max(...bp) >= Math.min(...ap) - 0.001;
        });
      }
      function meshHitsArchitecture(mesh, part) {
        const candidates = originalTriangles.filter(triangle => part.intersectsTriangle(triangle));
        if (!candidates.length) return false;
        if (!mesh.userData.exactClearance) return true;
        return meshTriangles(mesh).some(face => candidates.some(other => trianglesIntersect(face, other)));
      }
      function partsIntersect(a, b) {
        if (!a.box.intersectsBox(b.box)) return false;
        const af = meshTriangles(a.mesh), bf = meshTriangles(b.mesh);
        let pairs = auditPairCache.get(a.mesh);
        if (!pairs) auditPairCache.set(a.mesh, pairs = new WeakMap());
        const cached = pairs.get(b.mesh);
        if (cached && cached.af === af && cached.bf === bf) return cached.result;
        const result = precisePartsIntersect(a, b, af, bf);
        pairs.set(b.mesh, { af, bf, result });
        return result;
      }
      function precisePartsIntersect(a, b, af, bf) {
        if (af.some(face => b.box.intersectsTriangle(face) &&
          bf.some(other => trianglesIntersect(face, other)))) return true;
        const inside = (point, faces) => {
          const ray = new THREE.Ray(point, new THREE.Vector3(1, 0.379, 0.173).normalize());
          const distances = new Set();
          faces.forEach(face => {
            const hit = ray.intersectTriangle(face.a, face.b, face.c, false, new THREE.Vector3());
            if (hit && hit.distanceTo(point) > 0.001) distances.add(Math.round(hit.distanceTo(point) * 1000));
          });
          return distances.size % 2 === 1;
        };
        return (a.box.containsBox(b.box) && bf.some(face => inside(face.getMidpoint(new THREE.Vector3()), af))) ||
          (b.box.containsBox(a.box) && af.some(face => inside(face.getMidpoint(new THREE.Vector3()), bf)));
      }
      const envelopes = proxies.map(info => {
        const [x, d, y, w, depth, h] = info.bounds;
        const box = new THREE.Box3(new THREE.Vector3(x + 1, y + 1, -d - depth + 1), new THREE.Vector3(x + w - 1, y + h - 1, -d - 1));
        const parts = [];
        const fixedEntryParts = [];
        let hitsArchitecture = false;
        info.group.traverse(mesh => {
          if (!mesh.isMesh) return;
          const part = new THREE.Box3().setFromObject(mesh).expandByScalar(-0.4);
          if (!part.isEmpty()) {
            parts.push({ box: part, mesh });
            let swing = mesh;
            while (swing && swing !== info.group && !swing.userData.approachSwing) swing = swing.parent;
            if (swing && swing.userData.approachSwing) {
              if (entry.intersectsBox(part)) approachSwings.add(swing.name);
            } else {
              fixedEntryParts.push(part);
            }
            if (meshHitsArchitecture(mesh, part)) hitsArchitecture = true;
          }
        });
        if (hitsArchitecture) {
          failures.push(info.name + ': intersects existing architecture');
        }
        return { name: info.name, box, parts, fixedEntryParts, info };
      });
      for (let i = 0; i < envelopes.length; i++) {
        for (let j = i + 1; j < envelopes.length; j++) {
          if (envelopes[i].box.intersectsBox(envelopes[j].box) &&
              envelopes[i].parts.some(a => envelopes[j].parts.some(b => partsIntersect(a, b)))) {
            failures.push(envelopes[i].name + ': overlaps ' + envelopes[j].name);
          }
        }
      }
      envelopes.forEach(e => {
        if (e.info.opening !== 'door' && e.fixedEntryParts.some(part => entry.intersectsBox(part))) {
          failures.push(e.name + ': obstructs entrance approach');
        }
      });
      const actualBounds = new THREE.Box3();
      design.traverse(object => {
        if (!object.isMesh) return;
        const b = new THREE.Box3().setFromObject(object);
        actualBounds.union(b);
        let owner = object;
        while (owner && !owner.userData.module) owner = owner.parent;
        const isDoor = owner && owner.userData.module.opening === 'door';
        const isWindow = owner && owner.userData.module.opening === 'window';
        const doorHardware = object.name === 'Door handle plate' || object.name === 'Door lever handle';
        // Door infill occupies the existing entrance reveal; only its handles project beyond it.
        const minX = isDoor ? -254.1 - (doorHardware ? 12 : 0) : isWindow ? -254.1 : -203.3;
        function insideEnvelope(p) {
          const inRoom = p.y >= -0.1 && p.y <= 2032.1 && p.x <= 2336.9 &&
            p.x >= minX && p.z <= 0.1 && p.z >= -2159.1;
          if (inRoom) return true;
          if (studio.hoodDuct?.exteriorOutlet?.containsPoint(object, p)) return true;
          if (!owner || owner.userData.module.zone !== 'understairs') return false;
          const roof = p.x <= 1778 ? 355.6 + 0.875 * (p.x - 762) : 1244.6;
          return p.y >= 101.5 && p.y <= roof + 0.1 && p.x >= 761.9 && p.x <= 2209.9 &&
            p.z <= -2158.9 && p.z >= -3048.1 && (p.x <= 1778.1 || p.z <= -2209.7);
        }
        const corners = [];
        if (object.userData.exactClearance) {
          const positions = object.geometry.attributes.position;
          for (let i = 0; i < positions.count; i++) {
            corners.push(new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld));
          }
        } else {
          for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) {
            for (const z of [b.min.z, b.max.z]) corners.push(new THREE.Vector3(x, y, z));
          }
        }
        if (!corners.every(insideEnvelope)) {
          failures.push(object.name + ': outside room envelope');
        }
      });
      return { passed: failures.length === 0, failures, temporaryApproachSwings: [...approachSwings],
        modules: proxies.map(({ group, ...info }) => info),
        architectureTriangles: originalTriangles.length, actualBounds: { min: actualBounds.min.toArray(), max: actualBounds.max.toArray() },
        ...studio.metrics };
    }
    function exportCollada(roots = [room, design]) {
      scene.updateMatrixWorld(true);
      roots.forEach(root => root.updateMatrixWorld(true));
      const xml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
      let geometryXML = '', nodes = '', materialsXML = '', effectsXML = '';
      let index = 0;
      const vector = new THREE.Vector3();
      roots.forEach(root => root.traverse(mesh => {
        if (!mesh.isMesh || mesh.userData.noExport) return;
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
        const p = g.attributes.position;
        const groups = g.groups.length ? g.groups : [{ start: 0, count: p.count, materialIndex: 0 }];
        groups.forEach(part => {
          const id = 'part' + index++;
          const positions = [], indices = [];
          for (let i = part.start; i < part.start + part.count; i++) {
            vector.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).multiplyScalar(0.001);
            positions.push(...vector.toArray().map(n => Number(n.toFixed(7))));
            indices.push(i - part.start);
          }
          const mat = Array.isArray(mesh.material) ? mesh.material[part.materialIndex] : mesh.material;
          const color = mat.color ? mat.color.clone().convertLinearToSRGB().toArray().join(' ') : '0.8 0.8 0.8';
          effectsXML += `<effect id="${id}-fx"><profile_COMMON><technique sid="common"><lambert><diffuse><color>${color} 1</color></diffuse></lambert></technique></profile_COMMON></effect>`;
          materialsXML += `<material id="${id}-mat" name="${xml(mat.name || mesh.name)}"><instance_effect url="#${id}-fx"/></material>`;
          geometryXML += `<geometry id="${id}-geo" name="${xml(mesh.name)}"><mesh><source id="${id}-pos"><float_array id="${id}-arr" count="${positions.length}">${positions.join(' ')}</float_array><technique_common><accessor source="#${id}-arr" count="${positions.length / 3}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source><vertices id="${id}-v"><input semantic="POSITION" source="#${id}-pos"/></vertices><triangles count="${indices.length / 3}" material="surface"><input semantic="VERTEX" source="#${id}-v" offset="0"/><p>${indices.join(' ')}</p></triangles></mesh></geometry>`;
          nodes += `<node id="${id}" name="${xml(mesh.name)}"><instance_geometry url="#${id}-geo"><bind_material><technique_common><instance_material symbol="surface" target="#${id}-mat"/></technique_common></bind_material></instance_geometry></node>`;
        });
        if (g !== mesh.geometry) g.dispose();
      }));
      return `<?xml version="1.0" encoding="utf-8"?><COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><contributor><authoring_tool>Kitchen Studio - modular concept</authoring_tool></contributor><created>2026-12-28T19:00:00Z</created><modified>${new Date().toISOString()}</modified><unit name="meter" meter="1"/><up_axis>Y_UP</up_axis></asset><library_effects>${effectsXML}</library_effects><library_materials>${materialsXML}</library_materials><library_geometries>${geometryXML}</library_geometries><library_visual_scenes><visual_scene id="Kitchen">${nodes}</visual_scene></library_visual_scenes><scene><instance_visual_scene url="#Kitchen"/></scene></COLLADA>`;
    }
    window.kitchen = { ...studio, camera, controls, renderer, audit, exportCollada, pose, setLightingMode };
    const report = audit();
    document.body.dataset.loaded = 'true';
    document.body.dataset.audit = report.passed ? 'passed' : 'failed';
    const auditNode = document.createElement('script');
    auditNode.id = 'audit-result';
    auditNode.type = 'application/json';
    auditNode.textContent = JSON.stringify(report);
    document.body.appendChild(auditNode);
    if (!report.passed) console.error('Layout validation:', report.failures);
    addEventListener('resize', () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
    });
    renderer.setAnimationLoop(() => {
      studio.updateAnimations(performance.now());
      if (studio.updateFaucet) studio.updateFaucet(performance.now());
      controls.update();
      renderer.render(scene, camera);
    });
    const localLivePreview = ['127.0.0.1', 'localhost'].includes(location.hostname) && location.port === '8765';
    $('live').textContent = localLivePreview ? 'Live local preview' : 'Static preview / interactive';
    if (localLivePreview && !parameters.has('test')) {
      let version;
      let polling = false;
      setInterval(async () => {
        if (polling) return;
        polling = true;
        try {
          const response = await fetch('/__version', { cache: 'no-store' });
          if (!response.ok) throw new Error('Live reload unavailable');
          const data = await response.json();
          $('live').textContent = 'Live local preview / auto-updating';
          if (version && version !== data.version) {
            sessionStorage.setItem('kitchen-camera', JSON.stringify({ position: camera.position.toArray(), target: controls.target.toArray() }));
            location.reload();
          }
          version = data.version;
        } catch (_) {
          $('live').textContent = 'Static preview / interactive';
        } finally { polling = false; }
      }, 1200);
    }
  } catch (error) {
    $('status').textContent = 'Preview error: ' + error.message;
    document.body.dataset.loaded = 'false';
    console.error(error);
  }
})();
