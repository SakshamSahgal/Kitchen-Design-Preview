import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import THREE from '../three.min.js';

const source = await readFile(new URL('../cabinet-system.js', import.meta.url), 'utf8');
const cookingSource = await readFile(new URL('../cooking-zone.js', import.meta.url), 'utf8');
const interactionsSource = await readFile(new URL('../interactions.js', import.meta.url), 'utf8');
const cornerSource = await readFile(new URL('../corner-storage.js', import.meta.url), 'utf8');
const displaySource = await readFile(new URL('../display-storage.js', import.meta.url), 'utf8');
const vegetableSource = await readFile(new URL('../vegetable-models.js', import.meta.url), 'utf8');
const sinkSource = await readFile(new URL('../workstation-sink.js', import.meta.url), 'utf8');

function fixture(cooking = false, search = '?cabinets=closed', windowLight = false) {
  const element = () => ({ style: {}, after() {}, getContext: () => ({
    fillRect() {}, beginPath() {}, moveTo() {}, bezierCurveTo() {}, stroke() {}
  }) });
  const api = {};
  let time = 0;
  vm.runInNewContext(vegetableSource + '\n' + interactionsSource + '\n' + source + '\n' + cornerSource + '\n' + cookingSource + '\n' + displaySource + '\n' + sinkSource, {
    window: api, THREE, URLSearchParams, atob, location: { search },
    performance: { now: () => time },
    document: { createElement: element, getElementById: element, querySelector: element }
  });
  const studio = {
    design: new THREE.Group(),
    upperGroup: new THREE.Group(),
    materials: { metal: new THREE.MeshStandardMaterial(), black: new THREE.MeshStandardMaterial(),
      stone: new THREE.MeshStandardMaterial() },
    invalidateShadows() {}, text() {}, dimension() {},
    module(parent, info) {
      const group = new THREE.Group();
      group.name = info.name;
      group.userData.module = info;
      parent.add(group);
      return group;
    },
    box(parent, name, x, d, y, width, depth, height, material) {
      assert.ok(Math.min(width, depth, height) > 0, name);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), studio.materials[material] || material);
      mesh.name = name;
      mesh.position.set(x + width / 2, y + height / 2, -d - depth / 2);
      parent.add(mesh);
      return mesh;
    },
    cylinder(parent, name, x, d, y, radius, height, material) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), studio.materials[material]);
      mesh.name = name;
      mesh.position.set(x, y + height / 2, -d);
      parent.add(mesh);
      return mesh;
    }
  };
  studio.design.add(studio.upperGroup);
  const sinkReference = new THREE.Group();
  sinkReference.position.set(-111.8, 903, -635);
  studio.design.add(sinkReference);
  studio.sinkFixture = { group: sinkReference, rejectDischargePoint: new THREE.Vector3(170, 50, -315) };
  api.prepareKitchenInteractions(studio);
  studio.advanceAnimations = now => { time = now; studio.updateAnimations(now); };
  api.prepareCabinetStyle(studio);
  api.buildAccessiblePocket(studio);
  api.buildLowerTriangularCabinets(studio);
  if (cooking) {
    const sink = new THREE.Group(), door = new THREE.Group();
    door.name = 'Sink cabinet hinge 1';
    studio.design.add(sink);
    sink.add(door);
    studio.registerCabinetDoor(door, -70 * Math.PI / 180);
    api.buildCookingZone(studio, {
      sinkFrontX: 426.8, sinkSlabStartD: 513, height: 900, thickness: 30
    });
  }
  api.populateKitchenDisplays(studio);
  if (windowLight) {
    const head = studio.box(studio.design, 'Window head reference', -254, 538, 1900.4, 40, 930.6, 30, 'metal');
    studio.slidingWindow = { head };
    api.buildWindowHeadLight(studio);
  }
  studio.design.updateMatrixWorld(true);
  return studio;
}

test('window-head light stays below the structure, clear of the frame and shielded from standing eye level', () => {
  const k = fixture(true, '', true), w = k.windowHeadLight;
  const bounds = new THREE.Box3().setFromObject(w.group);
  assert.ok(bounds.max.y <= 1930.4 && bounds.min.y >= 1900.4);
  assert.ok(Math.abs(w.frameSeparationMm - 139) < 0.001);
  const center = new THREE.Box3().setFromObject(w.diffuser).getCenter(new THREE.Vector3());
  const eye = new THREE.Vector3(1000, 1650, center.z);
  const ray = new THREE.Raycaster(eye, center.clone().sub(eye).normalize());
  assert.equal(ray.intersectObjects(w.group.children)[0]?.object, w.baffle,
    'The room-side lip must hide the diffuser at standing eye level');
  const sinkRay = new THREE.Raycaster(new THREE.Vector3(200, 903, center.z),
    center.clone().sub(new THREE.Vector3(200, 903, center.z)).normalize());
  assert.equal(sinkRay.intersectObjects(w.group.children)[0]?.object, w.diffuser,
    'The channel must remain open towards the sink');
});

test('window dimming is independent of cabinet sensors, follows the master and leaves other diffuser materials unchanged', () => {
  const k = fixture(true, '', true), w = k.windowHeadLight;
  const other = k.cabinetLighting.find(entry => entry.strip !== w.diffuser && entry.getOpen?.());
  const original = k.materials.ledWarm.emissiveIntensity;
  k.setWindowHeadLightLevel(100);
  const full = w.lights.map(light => light.intensity);
  k.setWindowHeadLightLevel(25);
  assert.ok(w.lights.every((light, i) => Math.abs(light.intensity - full[i] / 4) < 0.0001));
  assert.equal(k.materials.ledWarm.emissiveIntensity, original);
  assert.equal(other.strip.material, k.materials.ledWarm);
  k.setCabinetDoors(true, true);
  k.setCabinetDoors(false, true);
  assert.ok(w.lights.every((light, i) => Math.abs(light.intensity - full[i] / 4) < 0.0001));
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(w.lights.every(light => light.intensity === 0));
  k.cabinetLightingEnabled = true;
  k.syncCabinetLighting();
  assert.ok(w.lights.every((light, i) => Math.abs(light.intensity - full[i] / 4) < 0.0001));
  k.setWindowHeadLightLevel(0);
  assert.ok(w.lights.every(light => light.intensity === 0));
  assert.equal(w.diffuser.material, k.materials.ledOff);
});

test('every glazed door has a genuinely open black frame and a clear 6 mm pane', () => {
  const k = fixture();
  for (const pivot of [...k.triangularCabinets.map(c => c.door), k.pocketAccess.door,
    ...k.alcoveDisplay.cabinets.map(c => c.door)]) {
    const panes = [];
    pivot.traverse(mesh => { if (mesh.material === k.materials.cabinetGlass) panes.push(mesh); });
    assert.equal(panes.length, 1);
    const pane = panes[0], bounds = new THREE.Box3().setFromObject(pane);
    const size = bounds.getSize(new THREE.Vector3());
    assert.ok(Math.abs(Math.min(size.x, size.z) - 6) < 0.001);
    assert.ok(pane.material.transparent && pane.material.opacity < 0.3);
    assert.equal(pane.castShadow, false);
    const center = bounds.getCenter(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(pivot.getWorldQuaternion(new THREE.Quaternion()));
    const hits = new THREE.Raycaster(center.clone().addScaledVector(normal, 100),
      normal.clone().negate()).intersectObjects(pivot.children, true);
    assert.ok(hits.length > 0);
    assert.ok(hits.every(hit => hit.object === pane), 'An opaque panel blocks the glass opening');
    let blackFrameParts = 0;
    pivot.traverse(mesh => {
      if (!mesh.isMesh || mesh === pane || mesh.material === k.materials.cabinetHardware) return;
      assert.equal(mesh.material, k.materials.cabinetFrame, 'A glazed door retains an opaque wood border');
      blackFrameParts++;
    });
    assert.equal(blackFrameParts, 4);
  }
});

test('full-overlay black glass doors cover the oak perimeter without painting the carcass', () => {
  const k = fixture();
  const samples = [];
  for (const unit of k.triangularCabinets) {
    samples.push([unit.cabinet, [unit.left + 150, k.pocketAccess.top(unit.left + 150) + 5, -2161]],
      [unit.cabinet, [unit.left + 150, 112, -2161]],
      [unit.cabinet, [unit.left + 4, 200, -2179]]);
  }
  samples.push([k.pocketAccess.cabinet, [1550, k.pocketAccess.top(1550) + 5, -2161]],
    [k.pocketAccess.cabinet, [1770, 500, -2161]], [k.pocketAccess.cabinet, [1550, 112, -2161]]);
  for (const unit of k.alcoveDisplay.cabinets) {
    samples.push([unit.cabinet, [unit.door.position.x + 4, 400, -20]], [unit.cabinet, [225, 156, -20]],
      [unit.cabinet, [225, unit.height - 10, -20]]);
  }
  for (const [cabinet, point] of samples) {
    const target = cabinet.localToWorld(new THREE.Vector3(...point));
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(cabinet.getWorldQuaternion(new THREE.Quaternion()));
    const hit = new THREE.Raycaster(target.clone().addScaledVector(normal, 100), normal.negate())
      .intersectObjects(cabinet.children, true)[0];
    assert.ok(hit, cabinet.name + ' has an open outer border');
    const material = Array.isArray(hit.object.material) ? hit.object.material[hit.face.materialIndex] : hit.object.material;
    assert.equal(material, k.materials.cabinetFrame, hit.object.name + ' exposes wood outside the glass frame');
  }
  const side = k.triangularCabinets[0].cabinet.getObjectByName('Triangular hinged cabinet 1 left side');
  assert.equal(side.material, k.materials.cabinetWood);
  for (const unit of [...k.triangularCabinets, k.pocketAccess]) {
    const fascia = unit.cabinet.children.find(mesh => /sloping fascia|Continuous sloping front fascia/.test(mesh.name));
    assert.equal(fascia.material, k.materials.cabinetWood);
    const front = new THREE.Box3().setFromObject(unit.door);
    const backing = new THREE.Box3().setFromObject(fascia);
    assert.ok(Math.abs(front.min.z - backing.max.z - 2) < 0.001, 'Overlay shutter must clear the carcass front');
  }
});

test('all cabinet fronts start closed unless explicitly opened', () => {
  const k = fixture(true, '');
  assert.ok(k.cabinetDoors.every(door => !door.open && door.pivot.rotation.y === 0));
  assert.ok(k.cabinetDrawers.every(drawer => !drawer.open && drawer.group.position.z === 0));
  const opened = fixture(true, '?cabinets=open');
  assert.ok(opened.cabinetDoors.some(door => door.open));
});

test('triangular crockery rests on existing floors and shelves without entering the sloping roof or access cabinet', () => {
  const k = fixture();
  assert.ok(k.triangularCrockery.length >= 8);
  for (const item of k.triangularCrockery) {
    const unit = k.triangularCabinets.find(cabinet => cabinet.cabinet === item.cabinet);
    assert.ok(unit, 'Do not populate the shelf-free blind-access cabinet');
    const bounds = new THREE.Box3().setFromObject(item.group);
    assert.ok(Math.abs(bounds.min.y - item.supportY) < 0.01);
    assert.ok(bounds.min.x > unit.left + 18 && bounds.max.x < unit.right - 18);
    assert.ok(bounds.min.z > -3011 && bounds.max.z < -2179);
    item.group.traverse(mesh => {
      if (!mesh.isMesh) return;
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        assert.ok(v.y < k.pocketAccess.top(v.x) - 18, item.group.name + ' enters the sloping top');
      }
    });
    const nextShelf = unit.shelfHeights.find(height => height > item.supportY);
    if (nextShelf) assert.ok(bounds.max.y < nextShelf, item.group.name + ' enters the shelf above');
  }
});

test('alcove display stays inside the shallow niche and below its existing stepped overhead structure', () => {
  const k = fixture(), a = k.alcoveDisplay;
  assert.equal(a.appliance, null);
  assert.ok(a.applianceOmittedReason.includes('254 mm'));
  assert.equal(a.electricalInstallationConfirmed, false);
  assert.ok(a.powerOutlet);
  for (const unit of a.cabinets) {
    const solids = [];
    unit.cabinet.traverse(mesh => {
      if (mesh.isMesh && !mesh.name.includes('bronze pull')) solids.push(mesh);
    });
    for (const mesh of solids) {
      const b = new THREE.Box3().setFromObject(mesh);
      assert.ok(b.min.x >= a.niche.frontX - 0.01 && b.max.x < a.niche.backX);
      assert.ok(-b.min.z <= a.niche.endD + 0.01 && -b.max.z >= a.niche.startD - 0.01);
      assert.ok(b.max.y <= unit.height + 0.01);
    }
    assert.ok(unit.height === 1700 ? unit.height < 1727.2 : unit.height < 2032 && unit.endD < 1492.3);
    const lights = k.cabinetLighting.filter(light => light.parent === unit.cabinet);
    assert.equal(lights.length, unit.shelfHeights.length + 1);
    assert.ok(lights.every(light => light.light.intensity > 0 && !light.light.castShadow &&
      light.recessedDepthMm === 6));
  }
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(k.cabinetLighting.every(light => light.light.intensity === 0));
});

test('six shallow vegetable drawers have oak-framed mesh inserts, textured vegetables and retained glass doors', () => {
  const k = fixture(), a = k.alcoveDisplay;
  assert.equal(a.vegetableBasketCount, 6);
  for (const unit of a.cabinets) {
    assert.equal(unit.baskets.length, 3);
    assert.equal(unit.shelfHeights[0], 850);
    const panes = [];
    unit.door.traverse(o => { if (o.material === k.materials.cabinetGlass) panes.push(o); });
    assert.equal(panes.length, 1);
    const glass = new THREE.Box3().setFromObject(panes[0]);
    assert.ok(glass.min.y < 180 && glass.max.y > unit.height - 30);
    const fronts = unit.baskets.map(b => new THREE.Box3().setFromObject(b.frontFrame));
    assert.ok(Math.abs(fronts[0].min.y - 170) < 0.001 && Math.abs(fronts[2].max.y - 848) < 0.001);
    for (let i = 0; i < fronts.length; i++) {
      assert.ok(Math.abs(fronts[i].getSize(new THREE.Vector3()).z - 410) < 0.001);
      if (i) assert.ok(Math.abs(fronts[i].min.y - fronts[i - 1].max.y - 2) < 0.001,
        'Drawer fronts must form a continuous stack with only 2 mm operating reveals');
    }
    for (const basket of unit.baskets) {
      const bounds = new THREE.Box3().setFromObject(basket.group);
      assert.ok(bounds.min.y > 168 && bounds.max.y < 850);
      assert.ok(bounds.min.x > a.niche.frontX + 18 && bounds.max.x < a.niche.backX - 18);
      const ray = (x, y) => new THREE.Raycaster(
        unit.cabinet.localToWorld(new THREE.Vector3(x, y, 0)),
        new THREE.Vector3(0, 0, -1).transformDirection(unit.cabinet.matrixWorld));
      assert.equal(ray(207, basket.bottom + 50).intersectObject(basket.mesh).length, 0,
        'The mesh must have real holes');
      assert.ok(ray(202.7, basket.bottom + 50).intersectObject(basket.mesh).length > 0);
      assert.equal(ray(207, basket.bottom + 50).intersectObject(basket.frontFrame, true).length, 0,
        'The wooden rectangle must not have a solid panel across its mesh insert');
      const stile = ray(50, basket.bottom + 90).intersectObject(basket.frontFrame, true)[0];
      assert.equal(stile.object.material, k.materials.cabinetWood);
      assert.equal(basket.frontFrame.children.length, 4);
      assert.equal(ray(225, basket.frontBottom + basket.frontHeight - 17)
        .intersectObject(basket.pull).length, 0, 'Finger grip must be a real opening without projecting into the glass');
      assert.equal(basket.produce.length, 6);
      for (const vegetable of basket.produce) {
        assert.ok(vegetable.geometry.index.count > 6000, 'Use the detailed vegetable model, not a sphere');
        assert.ok(vegetable.material.map.image.src.startsWith('data:image/'));
        const bounds = new THREE.Box3().setFromObject(vegetable);
        assert.ok(bounds.min.y > basket.bottom + 7.4 && bounds.max.y < basket.bottom + 140);
      }
    }
    unit.cabinet.traverse(o => {
      if (o.userData.crockery) assert.ok(new THREE.Box3().setFromObject(o).min.y >= 868);
    });
  }
  assert.ok(new THREE.Box3().setFromObject(a.powerOutlet).min.y > 850);
});

test('vegetable baskets clear the open glass, carcass, shelves and neighboring baskets throughout travel', () => {
  const k = fixture(), meshes = root => {
    const list = [];
    root.traverse(o => { if (o.isMesh) list.push(o); });
    return list;
  };
  for (const unit of k.alcoveDisplay.cabinets) {
    k.setCabinetDoor(unit.door, true, true);
    k.design.updateMatrixWorld(true);
    for (const basket of unit.baskets) {
      const moving = meshes(basket.group), movingSet = new Set(moving);
      const fixed = meshes(unit.cabinet).filter(o => !movingSet.has(o))
        .map(mesh => ({ mesh, box: new THREE.Box3().setFromObject(mesh).expandByScalar(-0.15) }));
      for (let travel = 0; travel <= basket.travel; travel += 15) {
        basket.group.position.z = travel;
        k.design.updateMatrixWorld(true);
        for (const part of moving) {
          const box = new THREE.Box3().setFromObject(part).expandByScalar(-0.15);
          for (const obstacle of fixed) assert.ok(!box.intersectsBox(obstacle.box),
            `${part.name} intersects ${obstacle.mesh.name} at ${travel} mm`);
        }
      }
      basket.group.position.z = 0;
      k.design.updateMatrixWorld(true);
    }
  }
});

test('glass opens before baskets extend and waits for every basket to retract, including rapid reversals', async () => {
  const k = fixture(), settle = () => new Promise(resolve => setImmediate(resolve));
  const unit = k.alcoveDisplay.cabinets[0];
  k.setCabinetDoors(true);
  k.advanceAnimations(210);
  assert.ok(unit.door.rotation.y < 0);
  assert.ok(unit.baskets.every(b => b.group.position.z === 0));
  k.advanceAnimations(420);
  await settle();
  k.advanceAnimations(840);
  await settle();
  assert.ok(k.alcoveDisplay.cabinets.every(c => c.baskets.every(b => b.group.position.z === 180)));
  k.setCabinetDoors(false);
  k.advanceAnimations(1050);
  assert.ok(unit.baskets.every(b => b.group.position.z === 90));
  assert.equal(unit.door.rotation.y, -Math.PI / 2);
  k.advanceAnimations(1260);
  await settle();
  assert.ok(unit.baskets.every(b => b.group.position.z === 0));
  assert.equal(unit.door.rotation.y, -Math.PI / 2);
  k.advanceAnimations(1680);
  await settle();
  assert.equal(unit.door.rotation.y, 0);
  const cancelled = k.setCabinetDrawer(unit.baskets[0].group, true);
  k.advanceAnimations(1890);
  k.setCabinetDoor(unit.door, false, true);
  await settle();
  k.advanceAnimations(2310);
  await settle();
  assert.equal(await cancelled, false);
  assert.equal(unit.door.rotation.y, 0);
  assert.ok(unit.baskets.every(b => b.group.position.z === 0));
});

test('only the first two cabinets have shelves, fitted below the slope and clear of the backs', () => {
  const k = fixture();
  assert.deepEqual(Array.from(k.triangularCabinets, c => Array.from(c.shelfHeights)), [[244], [244, 470]]);
  for (const unit of k.triangularCabinets) {
    const shelves = [];
    unit.cabinet.traverse(mesh => { if (/shelf \d+ solid backing$/.test(mesh.name)) shelves.push(mesh); });
    assert.equal(shelves.length, unit.shelfHeights.length);
    for (const shelf of shelves) {
      const b = new THREE.Box3().setFromObject(shelf);
      assert.ok(b.min.x > unit.left + 18 && b.max.x < unit.right - 18);
      assert.ok(b.max.y < k.pocketAccess.top(b.min.x) - 18);
      assert.ok(b.min.z > -3011 && b.max.z < -2179);
    }
  }
  const obstructions = [];
  k.pocketAccess.cabinet.traverse(mesh => {
    if (/shelf|basket|divider/i.test(mesh.name)) obstructions.push(mesh.name);
  });
  assert.deepEqual(obstructions, []);
});

test('four opaque uppers share level 300 mm-high fronts and contain no purifier or geyser', () => {
  const k = fixture(true), c = k.cookingZone;
  assert.deepEqual(Array.from(k.upperCabinets, u => u.width), [250, 300, 300, 250]);
  assert.deepEqual(Array.from(k.upperCabinets, u => u.left), [1805, 1505, 605, 355]);
  const removedAppliances = [];
  for (const unit of k.upperCabinets) unit.cabinet.traverse(object => {
    if (/geyser|purifier|aquaguard|isolation valve/i.test(object.name)) removedAppliances.push(object.name);
  });
  assert.deepEqual(removedAppliances, []);
  assert.equal(k.upperCabinets[1].left, c.hob.x + c.hob.width);
  assert.equal(k.upperCabinets[2].left + k.upperCabinets[2].width, c.hob.x);
  for (const unit of k.upperCabinets) {
    assert.equal(unit.cabinet.parent, k.upperGroup);
    assert.equal(unit.height, 300);
    assert.equal(unit.bottom, 1700);
    assert.equal(unit.depth, 400);
    assert.equal(unit.installationClearancesConfirmed, false);
    const body = new THREE.Box3().setFromObject(unit.cabinet);
    assert.ok(body.min.y >= 1700 && body.max.y <= 2000, 'No side panel or filler may hang below the level row');
    assert.ok(!unit.cabinet.userData.glazedDisplay);
    unit.door.traverse(mesh => { if (mesh.isMesh) assert.ok(!mesh.material.transparent); });
    const door = new THREE.Box3().setFromObject(unit.door);
    assert.equal(door.min.y, 1702);
    assert.equal(door.max.y, 1998);
    const center = door.getCenter(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(unit.door.getWorldQuaternion(new THREE.Quaternion()));
    const hit = new THREE.Raycaster(center.clone().addScaledVector(normal, 100), normal.negate())
      .intersectObjects(unit.cabinet.children, true)[0];
    assert.ok(hit.object.name.includes('opaque oak door'));
    assert.equal(unit.bottom - 940, 760);
    const lights = k.cabinetLighting.filter(l => l.parent === unit.cabinet);
    assert.equal(lights.length, 2);
    assert.ok(lights.every(l => l.recessedDepthMm === 6 && !l.light.castShadow));
    const task = lights.find(l => l.strip.name.includes('underside worktop LED'));
    const inside = lights.filter(l => l !== task);
    const panelCenter = new THREE.Box3().setFromObject(
      unit.cabinet.getObjectByName(unit.cabinet.name + ' underside worktop LED solid backing')
    ).getCenter(new THREE.Vector3());
    for (const component of [task.strip, task.channel, ...task.lights]) {
      const position = component.getWorldPosition(new THREE.Vector3());
      assert.ok(Math.abs(position.x - panelCenter.x) < 0.001, 'Underlight must be centred across its panel');
      assert.ok(Math.abs(position.z - panelCenter.z) < 0.001, 'Underlight must be centred front to back');
    }
    assert.equal(task.surface.y, unit.bottom);
    assert.ok(task.light.intensity > 0 && inside.every(l => l.light.intensity === 0));
    k.setCabinetDoor(unit.door, true, true);
    assert.ok(task.light.intensity > 0 && inside.every(l => l.light.intensity > 0));
    k.setCabinetDoor(unit.door, false, true);
    assert.equal(task.light.target.getWorldPosition(new THREE.Vector3()).y, 930);
  }
});

test('upright sideways purifier fits the 350 mm end bay beside mirrored short cabinet pairs', () => {
  const k = fixture(true), p = k.waterPurifierCabinet;
  assert.equal(p.left + p.width, k.upperCabinets[3].left);
  assert.equal(k.upperCabinets[0].width, k.upperCabinets[3].width);
  assert.equal(k.upperCabinets[1].width, k.upperCabinets[2].width);
  const b = new THREE.Box3().setFromObject(p.appliance), size = b.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.x - 220) < 0.001 && Math.abs(size.z - 340) < 0.001);
  assert.equal(size.y, 460);
  assert.ok(b.min.x > 23 && b.max.x < 337);
  assert.ok(b.min.y >= 1298 - 0.001 && b.max.y <= 1758);
  assert.ok(b.min.z > -385 && b.max.z < -23);
  assert.deepEqual(p.appliance.up.toArray(), [0, 1, 0]);
  assert.equal(p.appliance.rotation.x, 0);
  assert.equal(p.appliance.rotation.z, 0);
  assert.equal(p.installationConfirmed, false);
  const forbidden = [];
  p.cabinet.traverse(o => { if (/geyser/i.test(o.name)) forbidden.push(o.name); });
  assert.deepEqual(forbidden, []);
});

test('purifier services fit inside the cabinet and reject water reaches the sink through a real underside opening', () => {
  const k = fixture(), p = k.waterPurifierCabinet, s = p.services;
  const localBounds = root => {
    const bounds = new THREE.Box3();
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) bounds.expandByPoint(
        p.cabinet.worldToLocal(new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld)));
    });
    return bounds;
  };
  const socket = localBounds(s.socket), inlet = localBounds(s.inlet);
  assert.ok(socket.min.y > inlet.max.y + 200 && socket.min.y > 1878);
  for (const root of [s.socket, s.inlet, s.feed, s.cord, s.rejectInternal]) {
    const bounds = localBounds(root);
    assert.ok(bounds.min.x > 18 && bounds.max.x < 332);
    assert.ok(bounds.min.z >= -382.001 && bounds.max.z <= -20);
    assert.ok(bounds.min.y >= 1280 && bounds.max.y < 1982);
  }
  const bodies = [];
  p.appliance.traverse(mesh => {
    if (mesh.isMesh) bodies.push(new THREE.Box3().setFromObject(mesh).expandByScalar(-0.001));
  });
  for (const mesh of [s.feed, s.cord, s.rejectInternal]) {
    const positions = mesh.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const point = new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      assert.ok(bodies.every(body => !body.containsPoint(point)), mesh.name + ' crosses the appliance');
    }
  }
  const up = new THREE.Vector3(0, 1, 0).transformDirection(p.cabinet.matrixWorld);
  const hole = p.cabinet.localToWorld(new THREE.Vector3(310, 1180, -350));
  const floor = p.cabinet.getObjectByName('Purifier bottom rear rail');
  assert.equal(new THREE.Raycaster(hole, up).intersectObject(floor).length, 0);
  const besideHole = p.cabinet.localToWorld(new THREE.Vector3(290, 1180, -350));
  assert.ok(new THREE.Raycaster(besideHole, up).intersectObject(floor).length > 0);
  const internalEnd = p.cabinet.localToWorld(s.rejectInternal.geometry.parameters.path.getPoint(1));
  assert.ok(internalEnd.distanceTo(s.rejectExternal.userData.path.getPoint(0)) < 0.001);
  assert.ok(s.rejectExternal.userData.path.getPoint(1).distanceTo(s.discharge) < 0.001);
  assert.equal(s.airGapMm, 50);
  assert.equal(s.discharge.y - s.floodRimY, 50);
  assert.equal(s.tubeOutsideDiameterMm, 6.4);
  assert.equal(s.electricalInstallationConfirmed, false);
  assert.equal(s.waterInstallationConfirmed, false);
  assert.equal(s.connectionPositionsConfirmed, false);
  assert.notEqual(s.feed.material, s.rejectInternal.material);
});

test('upper cabinet handles meet in pairs at the shared edges and align in height', () => {
  const k = fixture();
  for (const [a, b] of [[k.upperCabinets[0], k.upperCabinets[1]], [k.upperCabinets[2], k.upperCabinets[3]]]) {
    const first = a.door.getObjectByName(a.cabinet.name + ' bronze pull').getWorldPosition(new THREE.Vector3());
    const second = b.door.getObjectByName(b.cabinet.name + ' bronze pull').getWorldPosition(new THREE.Vector3());
    assert.ok(Math.abs((first.x + second.x) / 2 - a.left) < 0.001);
    assert.ok(Math.abs(Math.abs(first.x - second.x) - 34) < 0.001);
    assert.equal(first.y, second.y);
    assert.equal(first.y, 1850);
  }
});

test('underside cutout reaches the lowered tap while the opaque appliance front stays closed', () => {
  const k = fixture(true), p = k.waterPurifierCabinet;
  const eye = p.cabinet.localToWorld(new THREE.Vector3(70, 1180, -201));
  const direction = new THREE.Vector3(0, 1, 0).transformDirection(p.cabinet.matrixWorld);
  const hit = () => new THREE.Raycaster(eye, direction).intersectObjects(p.cabinet.children, true)[0]?.object;
  const lights = k.cabinetLighting.filter(l => l.parent === p.cabinet);
  const inside = lights.find(l => l.strip.name.includes('interior LED'));
  const bay = lights.find(l => l.strip.name.includes('underside opening LED'));
  const task = lights.find(l => l.strip.name.includes('underside worktop LED'));
  const taskSize = new THREE.Box3().setFromObject(task.strip).getSize(new THREE.Vector3());
  const taskCenter = task.strip.getWorldPosition(new THREE.Vector3());
  assert.ok(taskSize.z > taskSize.x, 'Aquaguard underlight must run front-to-back');
  assert.ok(Math.abs(taskCenter.x - 180) < 0.001 && Math.abs(taskCenter.z + 204) < 0.001);
  assert.equal(hit(), p.spout, 'There must be a real opening through the horizontal bottom panel');
  const frontEye = p.cabinet.localToWorld(new THREE.Vector3(70, 1364, 100));
  const frontDirection = new THREE.Vector3(0, 0, -1).transformDirection(p.cabinet.matrixWorld);
  assert.equal(new THREE.Raycaster(frontEye, frontDirection).intersectObjects(p.cabinet.children, true)[0]?.object.name,
    'Aquaguard opaque front service door');
  const sideEye = p.cabinet.localToWorld(new THREE.Vector3(-100, 1364, -201));
  const sideDirection = new THREE.Vector3(1, 0, 0).transformDirection(p.cabinet.matrixWorld);
  assert.equal(new THREE.Raycaster(sideEye, sideDirection).intersectObjects(p.cabinet.children, true)[0]?.object.name,
    p.cabinet.name + ' left side');
  assert.equal(p.dispensingOpening.width, 110);
  assert.equal(p.dispensingOpening.depth, 160);
  const cup = new THREE.Box3(new THREE.Vector3(30, 1250, -236), new THREE.Vector3(100, 1340, -166))
    .applyMatrix4(p.cabinet.matrixWorld);
  p.cabinet.traverse(mesh => {
    if (mesh.isMesh) assert.ok(!cup.intersectsBox(new THREE.Box3().setFromObject(mesh)),
      'A 70 mm-wide, 90 mm-high cup intersects ' + mesh.name);
  });
  assert.ok(inside.light.intensity === 0 && task.light.intensity > 0 && bay.light.intensity > 0);
  assert.equal(p.door.rotation.y, 0);
  assert.equal(new THREE.Box3().setFromObject(p.door).min.y, 1282);
  assert.equal(p.hatch, undefined);
  k.setCabinetDoor(p.door, true, true);
  assert.ok(inside.light.intensity > 0);
  k.setCabinetDoors(false, true);
  assert.ok(inside.light.intensity === 0 && task.light.intensity > 0 && bay.light.intensity > 0);
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(lights.every(l => l.light.intensity === 0));
});

test('closed glass displays remain illuminated, without changing opaque-door sensors or the master switch', () => {
  const k = fixture();
  k.setCabinetDoors(false, true);
  assert.ok(k.cabinetLighting.filter(l => l.parent.userData.glazedDisplay)
    .every(l => l.lights.every(s => s.intensity > 0)));
  const opaque = new THREE.Group(), door = new THREE.Group();
  k.design.add(opaque);
  opaque.add(door);
  k.registerCabinetDoor(door, -Math.PI / 2);
  k.routedRectPanel(opaque, 'Opaque sensor fixture',
    { x: 0, d: 0, y: 800, w: 300, depth: 300, h: 18 },
    { x: 20, d: 20, w: 260, depth: 12 });
  const sensor = k.cabinetLighting.at(-1);
  assert.ok(sensor.lights.every(s => s.intensity === 0));
  k.setCabinetDoor(door, true, true);
  assert.ok(sensor.lights.every(s => s.intensity > 0));
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(k.cabinetLighting.every(l => l.lights.every(s => s.intensity === 0)));
});

test('cooking stone meets both sink-slab edges flush at the same finished height', () => {
  const { cookingZone: c } = fixture(true);
  const bridge = new THREE.Box3().setFromObject(c.worktop.getObjectByName('Cooking worktop corner bridge'));
  const main = new THREE.Box3().setFromObject(c.worktop.getObjectByName('Cooking worktop left of hob'));
  assert.ok(Math.abs(bridge.max.x - c.sinkFrontX) < 0.001);
  assert.ok(Math.abs(-bridge.min.z - c.sinkSlabStartD) < 0.001);
  assert.ok(Math.abs(main.min.x - c.sinkFrontX) < 0.001);
  for (const b of [bridge, main]) {
    assert.equal(b.min.y, 870);
    assert.equal(b.max.y, 900);
  }
});

test('open microwave shelf supports a compact envelope outside the hob and leaves measured air gaps', () => {
  const k = fixture(true), m = k.microwaveShelf;
  const body = new THREE.Box3().setFromObject(m.appliance);
  assert.deepEqual(body.getSize(new THREE.Vector3()).toArray(), [450, 260, 370]);
  assert.equal(body.min.y, m.shelfTop);
  assert.equal(1700 - body.max.y, 162);
  assert.equal(-body.max.z, 115);
  assert.ok(2082.8 - body.max.x > 50);
  assert.equal(body.min.x - (k.cookingZone.hob.x + k.cookingZone.hob.width), 70);
  const feet = m.appliance.children.filter(mesh => mesh.name === 'Microwave retained support foot');
  assert.equal(feet.length, 4);
  for (const foot of feet) {
    const b = new THREE.Box3().setFromObject(foot);
    assert.equal(b.min.y, m.shelfTop);
    assert.ok(b.min.x >= m.left && b.max.x <= m.left + m.width);
    assert.ok(b.min.z >= -475 && b.max.z <= -25);
  }
  const structure = m.cabinet.children.filter(part => part !== m.appliance);
  for (const [origin, direction] of [
    [[1574, 1450, -300], [-1, 0, 0]], [[2026, 1450, -300], [1, 0, 0]],
    [[1805, 1450, -114], [0, 0, 1]]
  ]) {
    assert.equal(new THREE.Raycaster(new THREE.Vector3(...origin), new THREE.Vector3(...direction))
      .intersectObjects(structure, true).length, 0, 'A cabinet panel encloses the appliance air gap');
  }
  assert.equal(m.productSelected, false);
  assert.equal(m.ventilationConfirmed, false);
  assert.equal(m.hobSeparationConfirmed, false);
  assert.equal(m.installationConfirmed, false);
});

test('microwave door clears the room and hob during opening and its task light follows the master switch', () => {
  const k = fixture(true), m = k.microwaveShelf;
  for (let angle = 0; angle <= 90; angle += 5) {
    m.door.rotation.y = -angle * Math.PI / 180;
    k.design.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(m.door);
    assert.ok(bounds.max.x < 2082.8 && bounds.min.x > 1505);
    assert.ok(bounds.min.z > -957 && bounds.min.y > 900);
  }
  m.action.setOpen(true, true);
  assert.equal(m.door.rotation.y, -Math.PI / 2);
  m.action.setOpen(false, true);
  assert.equal(m.door.rotation.y, 0);
  const lighting = k.cabinetLighting.filter(l => l.parent === m.cabinet);
  assert.equal(lighting.length, 1);
  assert.ok(lighting[0].lights.every(l => l.intensity > 0 && !l.castShadow));
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(lighting[0].lights.every(l => l.intensity === 0));
});

test('hob has a real stone cutout and the hood clears the actual pan supports', () => {
  const { cookingZone: c } = fixture(true);
  const sections = c.worktop.children.filter(o => o.name.startsWith('Cooking worktop'));
  const ray = new THREE.Raycaster(new THREE.Vector3(1055, 1100, -320), new THREE.Vector3(0, -1, 0));
  assert.equal(ray.intersectObjects(sections, true).length, 0, 'Stone closes the hob cutout');
  const canopy = new THREE.Box3().setFromObject(c.worktop.getObjectByName('Hood filter underside'));
  const supports = new THREE.Box3().setFromObject(c.worktop.getObjectByName('Pan support 1 crossbar'));
  assert.equal(canopy.min.y - supports.max.y, 750);
  assert.equal(c.hoodOutlet.y, 1830);
});

test('selected Glen body retains gas clearance and its revised duct clears the real bridge panels', () => {
  const k = fixture(true), c = k.cookingZone, d = k.hoodDuct;
  const intersects = (a, b) => {
    const av = [a.a, a.b, a.c], bv = [b.a, b.b, b.c];
    const edges = v => v.map((p, i) => v[(i + 1) % 3].clone().sub(p));
    const ae = edges(av), be = edges(bv);
    const an = a.getNormal(new THREE.Vector3()), bn = b.getNormal(new THREE.Vector3());
    const axes = [an, bn, ...ae.map(e => an.clone().cross(e)), ...be.map(e => bn.clone().cross(e)),
      ...ae.flatMap(e => be.map(f => e.clone().cross(f)))];
    return axes.every(axis => {
      if (axis.lengthSq() < 1e-12) return true;
      axis.normalize();
      const ap = av.map(p => p.dot(axis)), bp = bv.map(p => p.dot(axis));
      return Math.max(...ap) >= Math.min(...bp) - 0.001 && Math.max(...bp) >= Math.min(...ap) - 0.001;
    });
  };
  const body = new THREE.Box3().setFromObject(c.hood.group);
  assert.deepEqual(body.getSize(new THREE.Vector3()).toArray(), [600, 140, 500]);
  assert.equal(body.min.y - c.panSupportTop, 750);
  assert.equal(2032 - body.max.y, 202);
  const roof = d.bridge.getObjectByName('Hood bridge roof with real elbow clearance pocket');
  const throughPocket = new THREE.Raycaster(new THREE.Vector3(1125, 2020, -210), new THREE.Vector3(0, -1, 0));
  assert.equal(throughPocket.intersectObject(roof).length, 0, 'The clearance pocket is only decorative');
  throughPocket.ray.origin.x = 1430;
  assert.ok(throughPocket.intersectObject(roof).length > 0, 'The surrounding roof must remain');
  const panels = [];
  d.bridge.traverse(mesh => { if (mesh.isMesh && mesh.parent !== d.hoodCover) panels.push(mesh); });
  k.upperCabinets[2].cabinet.traverse(mesh => { if (mesh.isMesh) panels.push(mesh); });
  for (const pipe of d.pipeMeshes.slice(0, 2)) {
    const positions = pipe.geometry.attributes.position, indices = pipe.geometry.index;
    for (const panel of panels) {
      if (!new THREE.Box3().setFromObject(pipe).intersectsBox(new THREE.Box3().setFromObject(panel))) continue;
      const vertices = panel.geometry.attributes.position, index = panel.geometry.index;
      for (let i = 0; i < indices.count; i += 3) {
        const triangle = new THREE.Triangle(...[0, 1, 2].map(j =>
          new THREE.Vector3().fromBufferAttribute(positions, indices.getX(i + j)).applyMatrix4(pipe.matrixWorld)));
        const bounds = new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]);
        for (let j = 0; j < (index?.count ?? vertices.count); j += 3) {
          const face = [0, 1, 2].map(n => new THREE.Vector3()
            .fromBufferAttribute(vertices, index ? index.getX(j + n) : j + n).applyMatrix4(panel.matrixWorld));
          const other = new THREE.Triangle(...face);
          assert.ok(!bounds.intersectsTriangle(other) || !intersects(triangle, other),
            `${pipe.name} intersects ${panel.name}`);
        }
      }
    }
    assert.ok(new THREE.Box3().setFromObject(pipe).max.y < 2032);
  }
  assert.equal(c.hood.mode, 'ducted');
  assert.equal(c.hood.installationConfirmed, false);
  assert.equal(d.compactElbowConfirmed, false);
});

test('round exhaust keeps its cabinet run and exits straight towards the proposed side-wall core', () => {
  const k = fixture(true), d = k.hoodDuct;
  assert.ok(d.path.getPoint(0).distanceTo(k.cookingZone.hoodOutlet) < 0.001);
  assert.ok(d.path.getPoint(1).distanceTo(d.outlet) < 0.001);
  for (let i = 1; i < d.path.curves.length; i++) {
    const a = d.path.curves[i - 1], b = d.path.curves[i];
    assert.ok(a.getPoint(1).distanceTo(b.getPoint(0)) < 0.001);
    assert.ok(a.getTangent(1).dot(b.getTangent(0)) > 0.999);
  }
  const partitions = [];
  k.design.traverse(mesh => { if (mesh.userData.ductOpeningDiameterMm) partitions.push(mesh); });
  assert.equal(partitions.length, 7);
  const holeRay = new THREE.Raycaster(new THREE.Vector3(1350, 1890, -210), new THREE.Vector3(-1, 0, 0));
  assert.equal(holeRay.intersectObjects(partitions).length, 0, 'A partition blocks the exhaust bore');
  holeRay.ray.origin.y = 1780;
  assert.ok(holeRay.intersectObjects(partitions).length > 0, 'The surrounding cabinet timber must remain');
  const appliance = new THREE.Box3().setFromObject(k.waterPurifierCabinet.appliance);
  const run = new THREE.Box3().setFromObject(d.pipeMeshes[1]);
  assert.ok(run.min.y - appliance.max.y >= 50, 'The exhaust needs separate space above the purifier');
  for (const mesh of d.pipeMeshes) {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      assert.ok(!appliance.containsPoint(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld)));
    }
  }
  assert.equal(d.path.curves.length, 3, 'Window bends remain in the route');
  const terminal = d.path.curves.at(-1);
  assert.ok(terminal.isLineCurve3);
  for (let i = 0; i <= 10; i++) {
    const point = terminal.getPoint(i / 10);
    assert.equal(point.y, 1890);
    assert.equal(point.z, -210);
  }
  assert.deepEqual(d.proposedWallOpening.toArray(), [0, 1890, -210]);
  assert.deepEqual(d.proposedWallExit.toArray(), [-254, 1890, -210]);
  assert.equal(d.outlet.x - d.proposedWallOpening.x, 5);
  assert.ok(d.pipeMeshes.every(mesh => {
    const bounds = new THREE.Box3().setFromObject(mesh);
    return bounds.min.x >= 4.99 && bounds.min.z >= -285.01;
  }), 'Solid duct reaches the window or cuts the unchanged wall');
  const coverRay = new THREE.Raycaster(new THREE.Vector3(110, 1890, -600), new THREE.Vector3(0, 0, 1));
  assert.ok(coverRay.intersectObjects(k.waterPurifierCabinet.door.children).length > 0,
    'An obsolete pipe opening remains in the purifier front');
  assert.equal(d.wallAltered, false);
  assert.equal(d.windowAltered, false);
  assert.equal(d.installationConfirmed, false);
  assert.equal(d.coversOpen, false);
  assert.equal(d.wallGuide.visible, false);
  k.setDuctCoversOpen(true);
  assert.ok(!d.hoodCover.visible && k.waterPurifierCabinet.door.visible);
  assert.equal(k.waterPurifierCabinet.door.rotation.y, 0,
    'Removing the hood cover must not remove or open the purifier door');
  assert.equal(d.wallGuide.visible, true);
  k.setCabinetDoors(false, true);
  assert.ok(d.hoodCover.visible && k.waterPurifierCabinet.door.visible);
  assert.equal(d.wallGuide.visible, false);
});

test('proposed exterior exhaust is hollow, aligned and confined to a 100 mm wall-end projection', () => {
  const k = fixture(true), d = k.hoodDuct, e = d.exteriorOutlet;
  const bounds = new THREE.Box3().setFromObject(e.mesh);
  assert.deepEqual(bounds.min.toArray(), [-354, 1815, -285]);
  assert.deepEqual(bounds.max.toArray(), [-254, 1965, -135]);
  assert.deepEqual(e.end.toArray(), [-354, 1890, -210]);
  const throughBore = new THREE.Raycaster(new THREE.Vector3(-500, 1890, -210), new THREE.Vector3(1, 0, 0));
  assert.equal(throughBore.intersectObject(e.mesh).length, 0, 'The outlet is capped rather than hollow');
  throughBore.ray.origin.y += 74;
  assert.ok(throughBore.intersectObject(e.mesh).length > 0, 'The outlet lip must remain');
  assert.ok(d.proposedFullPath.getPoint(0).distanceTo(k.cookingZone.hoodOutlet) < 0.001);
  assert.ok(d.proposedFullPath.getPoint(1).distanceTo(e.end) < 0.001);
  assert.ok(e.containsPoint(e.mesh, new THREE.Vector3(-300, 1890, -210)));
  assert.equal(e.containsPoint(d.pipeMeshes[0], new THREE.Vector3(-300, 1890, -210)), false);
  assert.equal(e.containsPoint(e.mesh, new THREE.Vector3(-355, 1890, -210)), false);
  assert.equal(e.containsPoint(e.mesh, new THREE.Vector3(-300, 1970, -210)), false);
  assert.equal(e.containsPoint(e.mesh, new THREE.Vector3(-300, 1890, -290)), false);
  assert.equal(d.wallAltered, false);
  assert.equal(e.installationConfirmed, false);
});

test('purifier has one full-height front without the former horizontal or upper vertical seams', () => {
  const k = fixture(true), p = k.waterPurifierCabinet;
  const panel = p.door.getObjectByName('Aquaguard opaque front service door');
  const bounds = new THREE.Box3().setFromObject(panel);
  assert.deepEqual(bounds.getSize(new THREE.Vector3()).toArray().map(Math.round), [346, 716, 18]);
  assert.equal(bounds.min.y, 1282);
  assert.equal(bounds.max.y, 1998);
  for (const x of [110, 180, 250]) for (const y of [1500, 1699, 1850, 1950]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y, -600), new THREE.Vector3(0, 0, 1));
    assert.equal(ray.intersectObjects(p.cabinet.children, true)[0]?.object, panel,
      'The same opaque door must cover the old seam and upper duct bay');
  }
  assert.equal(k.hoodDuct.purifierCover, undefined);
});

test('full-height wall-hinged purifier door clears the duct and wall throughout its restricted swing', () => {
  const k = fixture(true), p = k.waterPurifierCabinet, d = k.hoodDuct;
  const panel = p.door.getObjectByName('Aquaguard opaque front service door');
  panel.geometry.computeBoundingBox();
  const localBox = panel.geometry.boundingBox.clone().expandByScalar(-0.1);
  const state = k.cabinetDoors.find(item => item.pivot === p.door);
  assert.ok(Math.abs(state.angle - 86 * Math.PI / 180) < 0.0001);
  for (let step = 0; step <= 20; step++) {
    p.door.rotation.y = state.angle * step / 20;
    k.design.updateMatrixWorld(true);
    assert.ok(new THREE.Box3().setFromObject(p.door).min.x >= 0,
      'The full-height door or pull crosses the unchanged side wall');
    const panelBox = new THREE.Box3().setFromObject(panel).expandByScalar(-0.1);
    const inverse = panel.matrixWorld.clone().invert();
    for (const mesh of d.pipeMeshes) {
      if (!panelBox.intersectsBox(new THREE.Box3().setFromObject(mesh))) continue;
      const positions = mesh.geometry.attributes.position, indices = mesh.geometry.index;
      for (let i = 0; i < indices.count; i += 3) {
        const points = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(positions, indices.getX(i + j))
          .applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse));
        assert.ok(!localBox.intersectsTriangle(new THREE.Triangle(...points)),
          `Service door hits ${mesh.name} at swing step ${step}`);
      }
    }
  }
});

test('oak corner return closes the visible gap up to the slab and joins the recessed plinth', () => {
  const k = fixture(true), c = k.cookingZone;
  const face = c.cornerReturn.getObjectByName('Corner return oak face');
  const bounds = new THREE.Box3().setFromObject(face);
  assert.ok(Math.abs(bounds.min.x - 416.8) < 0.001);
  assert.ok(Math.abs(bounds.max.x - 455) < 0.001);
  assert.equal(bounds.max.y, c.height - c.thickness);
  assert.equal(bounds.min.y, 150);
  const ray = new THREE.Raycaster(new THREE.Vector3(435, 500, -1000), new THREE.Vector3(0, 0, 1));
  assert.equal(ray.intersectObjects(c.cornerReturn.children, true)[0]?.object, face);
  const plinth = new THREE.Box3().setFromObject(c.cornerReturn.getObjectByName('Corner return continuous plinth'));
  const cubbyPlinth = new THREE.Box3().setFromObject(c.blindCorner.cabinet.getObjectByName('Blind corner recessed plinth'));
  assert.equal(plinth.max.y, bounds.min.y);
  assert.ok(Math.abs(plinth.max.x - cubbyPlinth.min.x) < 0.001);
  assert.equal(plinth.min.z, cubbyPlinth.min.z);
});

test('cooking and display plinths join without cabinet-width gaps and return continuously around the wall pier', () => {
  const k = fixture(true), c = k.cookingZone;
  const bounds = object => new THREE.Box3().setFromObject(object);
  const pieces = [
    c.cornerReturn.getObjectByName('Corner return continuous plinth'),
    c.blindCorner.cabinet.getObjectByName('Blind corner recessed plinth'),
    c.hobBase.getObjectByName('600 mm cooking base recessed plinth'),
    c.prepCubby.getObjectByName('Preparation cubby plinth'),
    c.prepBase.getObjectByName('400 mm preparation base recessed plinth'),
    c.endScribe.getObjectByName('Cooking run end scribe plinth')
  ].map(bounds);
  for (const [i, part] of pieces.entries()) {
    assert.equal(part.min.y, 0);
    assert.equal(part.max.y, 150);
    assert.equal(part.min.z, -533);
    if (i) assert.ok(Math.abs(pieces[i - 1].max.x - part.min.x) < 0.001);
  }
  const wall = bounds(c.wallSkirting.getObjectByName('Pier wall skirting'));
  const turn = bounds(c.wallSkirting.getObjectByName('Alcove skirting return'));
  assert.ok(Math.abs(pieces.at(-1).min.z - wall.max.z) < 0.001);
  assert.ok(Math.abs(wall.max.x - turn.min.x) < 0.001);
  const fronts = k.alcoveDisplay.cabinets.map(unit =>
    bounds(unit.cabinet.getObjectByName(unit.cabinet.name + ' recessed plinth')));
  assert.ok(Math.abs(fronts[0].max.z - fronts[1].min.z) < 0.001);
  assert.ok(fronts.every(part => Math.abs(part.min.x - turn.max.x) < 0.001));
});

test('hob storage uses three fitted drawers with cutlery clearance, deep boxes and a rear service void', () => {
  const k = fixture(true), c = k.cookingZone, drawers = Array.from(c.hobDrawers);
  assert.deepEqual(drawers.map(d => d.nominalHeight), [140, 290, 290]);
  assert.ok(drawers.every(d => d.travel === 400 && d.boxDepthMm === 400));
  assert.equal(c.hobDrawerGapMm, 50);
  assert.equal(c.drawerRearServiceVoidMm, 163);
  assert.equal(c.hobDrawerArrangementConfirmed, false);
  assert.deepEqual(drawers.map(d => d.wallHeight), [44, 210, 210]);
  assert.equal(k.cabinetDoors.filter(d => d.pivot.parent === c.hobBase).length, 0);
  assert.equal(c.hobBase.getObjectByName('600 mm cooking base front hinge post'), undefined);
  for (const [i, drawer] of drawers.entries()) {
    const b = new THREE.Box3().setFromObject(drawer.front);
    assert.equal(b.min.x, 907);
    assert.equal(b.max.x, 1503);
    if (i) {
      const previous = new THREE.Box3().setFromObject(drawers[i - 1].front);
      assert.equal(previous.min.y - b.max.y, 4);
    }
  }
  const organizer = new THREE.Box3().setFromObject(drawers[0].group.getObjectByName('Cutlery organizer base'));
  assert.ok(organizer.min.x > 948 && organizer.max.x < 1462);
  assert.ok(organizer.min.z > -574 && organizer.max.z < -198);
  assert.ok(drawers[0].group.getObjectByName('Protected knife-slot insert'));
  const led = k.cabinetLighting.find(l => l.parent === drawers[0].group);
  const emitter = led.light.getWorldPosition(new THREE.Vector3()), target = new THREE.Vector3(1180, 751.1, -520);
  const illuminationRay = new THREE.Raycaster(emitter, target.clone().sub(emitter).normalize(),
    0.1, emitter.distanceTo(target) - 0.1);
  assert.deepEqual(illuminationRay.intersectObjects(c.hobBase.children, true).map(hit => hit.object.name), [],
    'Organizer walls must not block the recessed light from its tray');
});

test('drawers clear their carcass, hob, separator and one another throughout independent travel', () => {
  const k = fixture(true), c = k.cookingZone, drawers = Array.from(c.hobDrawers);
  const meshes = root => {
    const list = [];
    root.traverse(o => { if (o.isMesh) list.push(o); });
    return list;
  };
  const moving = new Set(drawers.flatMap(d => meshes(d.group)));
  const fixed = [...meshes(c.hobBase), ...meshes(c.worktop)].filter(o => !moving.has(o));
  const bounds = mesh => new THREE.Box3().setFromObject(mesh).expandByScalar(-0.1);
  for (const drawer of drawers) {
    for (let travel = 0; travel <= drawer.travel; travel += 25) {
      drawer.group.position.z = -travel;
      k.design.updateMatrixWorld(true);
      for (const part of meshes(drawer.group)) for (const obstacle of fixed) {
        assert.ok(!bounds(part).intersectsBox(bounds(obstacle)),
          `${drawer.name} at ${travel} mm: ${part.name} intersects ${obstacle.name}`);
      }
    }
    drawer.group.position.z = 0;
  }
  for (const a of [0, 100, 200, 300, 400]) for (const b of [0, 100, 200, 300, 400]) {
    for (const c of [0, 100, 200, 300, 400]) {
      drawers.forEach((drawer, i) => { drawer.group.position.z = -[a, b, c][i]; });
      k.design.updateMatrixWorld(true);
      for (let i = 0; i < drawers.length; i++) for (let j = i + 1; j < drawers.length; j++) {
        for (const first of meshes(drawers[i].group)) for (const second of meshes(drawers[j].group)) {
          assert.ok(!bounds(first).intersectsBox(bounds(second)), `${first.name} intersects ${second.name}`);
        }
      }
    }
  }
});

test('each drawer controls its own moving recessed light, cabinet-wide controls and the master switch', () => {
  const k = fixture(true, '?cabinets=open'), drawers = Array.from(k.cookingZone.hobDrawers);
  drawers.forEach(drawer => k.setCabinetDrawer(drawer.group, true, true));
  const fixtures = drawers.map(drawer => k.cabinetLighting.find(l => l.parent === drawer.group));
  assert.ok(fixtures.every(l => l.lights.every(light => light.intensity > 0)));
  k.setCabinetDoors(false, true);
  assert.ok(fixtures.every(l => l.lights.every(light => light.intensity === 0)));
  const before = fixtures.map(l => l.light.getWorldPosition(new THREE.Vector3()).z);
  drawers.forEach((drawer, index) => {
    drawer.group.userData.interaction.setOpen(true, true);
    assert.ok(k.cabinetsOpen);
    fixtures.forEach((l, i) => assert.equal(l.light.intensity > 0, i === index));
    const light = fixtures[index].light;
    assert.equal(light.getWorldPosition(new THREE.Vector3()).z - before[index], -400);
    assert.equal(drawer.group.position.z, -400);
    assert.equal(fixtures[index].strip.material, k.materials.ledWarm);
    drawer.group.userData.interaction.setOpen(false, true);
  });
  k.cookingZone.hobBase.userData.interaction.setOpen(true, true);
  assert.ok(drawers.every(d => d.group.position.z === -400));
  assert.ok(fixtures.every(l => l.light.intensity > 0));
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(k.cabinetLighting.every(l => l.lights.every(light => light.intensity === 0)));
  assert.ok(fixtures.every(l => l.strip.material === k.materials.ledOff));
  assert.equal(fixtures.filter(l => l.light.castShadow).length, 1, 'Keep the existing shadow-sampler budget');
});

test('150 mm pull-out and widened 400 mm cabinet recover the end slot without moving the hob', () => {
  const k = fixture(true), c = k.cookingZone, p = c.bottlePullout;
  assert.equal(p.nominalWidthMm, 150);
  assert.equal(p.clearCarcassWidthMm, 114);
  assert.equal(p.travel, 500);
  assert.equal(p.spiceJarNames.length, 6);
  const contents = [];
  p.group.traverse(mesh => { if (mesh.userData.spice) contents.push(mesh.userData.spice); });
  assert.deepEqual(contents.sort(), Array.from(p.spiceJarNames).sort());
  assert.deepEqual(Array.from(p.baskets, b => [b.width, b.depth]), [[90, 490], [90, 490]]);
  assert.ok(p.baskets[1].floorY - p.baskets[0].floorTop >= 290);
  assert.equal(c.cornerReturn.getObjectByName('Corner return cubby edge cap'), undefined);
  const front = new THREE.Box3().setFromObject(p.group.getObjectByName('Bottle pull-out oak front'));
  const hobFront = new THREE.Box3().setFromObject(c.hobDrawers[0].front);
  assert.equal(front.min.z, hobFront.min.z);
  assert.equal(front.max.y, hobFront.max.y);
  assert.equal(hobFront.max.x + 4, front.min.x);
  assert.equal(c.hob.x, 905);
  const prep = new THREE.Box3().setFromObject(c.prepBase);
  assert.equal(prep.min.x, 1655);
  assert.equal(prep.max.x, 2055);
  assert.equal(c.prepBase.getObjectByName('Tray slot left side'), undefined);
  assert.equal(k.design.getObjectByName('Open baking-tray slot and end scribe'), undefined);
  const recoveredFloor = c.prepBase.getObjectByName('400 mm preparation base floor');
  const endScribe = new THREE.Box3().setFromObject(c.endScribe.getObjectByName('Cooking run end scribe'));
  assert.equal(new THREE.Box3().setFromObject(recoveredFloor).max.x, 2037);
  assert.ok(Math.abs(endScribe.min.x - prep.max.x) < 0.001);
  assert.ok(Math.abs(endScribe.max.x - 2077.8) < 0.001);
  const prepDoor = k.cabinetDoors.find(d => d.pivot.parent === c.prepBase);
  for (let angle = 0; angle <= 90; angle += 5) {
    prepDoor.pivot.rotation.y = -angle * Math.PI / 180;
    k.design.updateMatrixWorld(true);
    const doorBounds = new THREE.Box3().setFromObject(prepDoor.pivot);
    assert.ok(doorBounds.max.x < 2082.8, 'The widened door must clear the unchanged end wall');
    assert.ok(!doorBounds.clone().expandByScalar(-0.1).intersectsBox(endScribe.clone().expandByScalar(-0.1)),
      'The widened door must clear its wall scribe');
  }
  prepDoor.pivot.rotation.y = 0;
  const moving = [];
  p.group.traverse(o => { if (o.isMesh) moving.push(o); });
  const movingSet = new Set(moving), fixed = [];
  for (const root of [p.cabinet, c.cornerReturn, c.hobBase, c.prepBase]) {
    root.traverse(o => { if (o.isMesh && !movingSet.has(o)) fixed.push(o); });
  }
  for (let travel = 0; travel <= 500; travel += 25) {
    p.group.position.z = -travel;
    k.design.updateMatrixWorld(true);
    for (const part of moving) for (const obstacle of fixed) {
      const a = new THREE.Box3().setFromObject(part).expandByScalar(-0.1);
      const b = new THREE.Box3().setFromObject(obstacle).expandByScalar(-0.1);
      assert.ok(!a.intersectsBox(b), `${part.name} at ${travel} mm intersects ${obstacle.name}`);
    }
  }
});

test('preparation cabinet shelves form three clear levels and their recessed lights follow only its door', () => {
  const k = fixture(true, '?cabinets=closed&prep=open'), c = k.cookingZone;
  const door = k.cabinetDoors.find(d => d.pivot.parent === c.prepBase);
  assert.equal(door.pivot.rotation.y, -Math.PI / 2);
  assert.deepEqual(Array.from(c.prepShelves, s => s.height), [380, 600]);
  const lights = k.cabinetLighting.filter(l => l.parent === c.prepBase ||
    c.prepShelves.some(s => s.group === l.parent));
  assert.equal(lights.length, 3);
  assert.ok(lights.every(l => l.light.intensity > 0 && l.recessedDepthMm === 6));
  let lowerTop = 168;
  for (const shelf of c.prepShelves) {
    const bounds = new THREE.Box3().setFromObject(shelf.group);
    assert.ok(bounds.min.x > 1673 && bounds.max.x < 2037);
    assert.ok(bounds.min.z > -565 && bounds.max.z < -23);
    assert.equal(bounds.max.y - bounds.min.y, 18);
    assert.ok(bounds.min.y - lowerTop >= 200);
    lowerTop = bounds.max.y;
  }
  assert.ok(830 - lowerTop >= 200);
  k.setCabinetDoor(door.pivot, false, true);
  assert.ok(lights.every(l => l.light.intensity === 0));
  k.setCabinetDrawer(c.bottlePullout.group, true, true);
  assert.ok(lights.every(l => l.light.intensity === 0));
  k.setCabinetDoor(door.pivot, true, true);
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(lights.every(l => l.light.intensity === 0 && l.strip.material === k.materials.ledOff));
});

test('pull-out lights follow their own sensor and master switch, including the fixed upper light', () => {
  const k = fixture(true, '?cabinets=closed&pullout=open'), p = k.cookingZone.bottlePullout;
  const fixtures = k.cabinetLighting.filter(l => l.parent === p.group || l.parent === p.cabinet);
  assert.equal(fixtures.length, 2);
  assert.ok(fixtures.every(l => l.light.intensity > 0));
  assert.ok(k.cookingZone.hobDrawers.every(d => d.group.position.z === 0));
  k.setCabinetDrawer(p.group, false, true);
  assert.ok(fixtures.every(l => l.light.intensity === 0));
  k.setCabinetDrawer(p.group, true, true);
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(fixtures.every(l => l.light.intensity === 0 && l.strip.material === k.materials.ledOff));
  const shadowMaps = k.cabinetLighting.reduce((n, l) => n + l.lights.filter(light => light.castShadow).length, 0);
  assert.ok(shadowMaps + 2 + 1 <= 16, 'Reserve daylight, wood and environment samplers');
});

test('corner coordination finishes closing the neighboring fitting before opening and cancels stale requests', async () => {
  const k = fixture(true), p = k.cookingZone.bottlePullout;
  const cabinet = new THREE.Group(), door = new THREE.Group();
  k.design.add(cabinet);
  cabinet.add(door);
  door.name = 'Corner coordination test door';
  k.registerCabinetDoor(door, -70 * Math.PI / 180);
  k.registerCabinetInterlock(p.group, door);
  const settle = () => new Promise(resolve => setImmediate(resolve));
  await k.setCabinetDoor(door, true, true);
  const opening = k.setCabinetDrawer(p.group, true);
  k.advanceAnimations(210);
  assert.equal(p.group.position.z, 0);
  assert.ok(door.rotation.y < 0);
  k.advanceAnimations(420);
  await settle();
  assert.equal(door.rotation.y, 0);
  k.advanceAnimations(630);
  assert.equal(p.group.position.z, -250);
  assert.equal(door.rotation.y, 0);
  k.advanceAnimations(840);
  assert.equal(await opening, true);
  assert.equal(p.group.position.z, -500);
  const reverse = k.setCabinetDoor(door, true);
  k.advanceAnimations(1050);
  assert.equal(door.rotation.y, 0);
  assert.equal(p.group.position.z, -250);
  k.advanceAnimations(1260);
  await settle();
  k.advanceAnimations(1680);
  assert.equal(await reverse, true);
  assert.equal(p.group.position.z, 0);
  assert.ok(Math.abs(door.rotation.y + 70 * Math.PI / 180) < 0.0001);
  const cancelled = k.setCabinetDrawer(p.group, true);
  k.setCabinetDrawer(p.group, false, true);
  k.advanceAnimations(2100);
  await settle();
  assert.equal(await cancelled, false);
  k.advanceAnimations(2520);
  assert.equal(p.group.position.z, 0);
});

test('fixed corner shelving reaches the hidden footprint without partitions or sliding hardware and clears its door', () => {
  const k = fixture(true), c = k.cookingZone, b = c.blindCorner;
  assert.equal(b.frontWidthMm, 450);
  assert.equal(b.bodyWidthMm, 900);
  assert.equal(b.storageType, 'fixed-shelf reach-in');
  assert.equal(b.shelves.length, 1);
  assert.equal(b.shelfLoadRatingConfirmed, false);
  assert.equal(b.setRacks, undefined);
  assert.ok(!k.actions.some(a => a.id === 'blind-corner-racks'));
  const meshes = root => {
    const result = [];
    root.traverse(o => { if (o.isMesh) result.push(o); });
    return result;
  };
  const moving = meshes(b.door), movingSet = new Set(moving);
  const sinkSupport = k.box(k.design, 'Existing sink slab end support', -165.2, 513, 150,
    562, 18, 720, 'cabinetInterior');
  const sinkStile = k.box(k.design, 'Existing sink corner stile and filler', 396.8, 513, 153,
    20, 153, 714, 'cabinetWood');
  const shelfBounds = new THREE.Box3().setFromObject(b.shelves[0].group);
  assert.equal(shelfBounds.min.x, 25);
  assert.ok(Math.abs(shelfBounds.max.x - 885) < 0.001);
  assert.equal(shelfBounds.max.y, 498);
  assert.equal(shelfBounds.min.z, -582);
  assert.equal(shelfBounds.max.z, -13);
  const fittedReturn = new THREE.Box3().setFromObject(b.shelves[0].group.getObjectByName('Blind corner shelf front return'));
  const frontLip = new THREE.Box3().setFromObject(b.shelves[0].group.getObjectByName('Blind corner shelf front lip'));
  assert.ok(Math.abs(fittedReturn.min.x - 417.8) < 0.001);
  assert.equal(fittedReturn.min.z, frontLip.max.z);
  assert.equal(frontLip.min.z, -582);
  assert.ok(!meshes(b.cabinet).some(part => /sliding|carriage|rack|divider|partition/i.test(part.name)));
  for (const part of meshes(b.cabinet)) for (const sinkPart of [sinkSupport, sinkStile]) {
    assert.ok(!new THREE.Box3().setFromObject(part).expandByScalar(-0.15)
      .intersectsBox(new THREE.Box3().setFromObject(sinkPart).expandByScalar(-0.15)),
    `${part.name} overlaps ${sinkPart.name}`);
  }
  const fixed = [...meshes(b.cabinet), ...meshes(c.cornerReturn), ...meshes(c.worktop), sinkSupport, sinkStile]
    .filter(o => !movingSet.has(o));
  for (let angle = 0; angle <= 90; angle += 5) {
    b.door.rotation.y = angle * Math.PI / 180;
    k.design.updateMatrixWorld(true);
    for (const part of moving) for (const obstacle of fixed) {
      const a = new THREE.Box3().setFromObject(part).expandByScalar(-0.15);
      const other = new THREE.Box3().setFromObject(obstacle).expandByScalar(-0.15);
      assert.ok(!a.intersectsBox(other), `${part.name} intersects ${obstacle.name} at ${angle} degrees`);
    }
    assert.ok(new THREE.Box3().setFromObject(b.shelves[0].group).equals(shelfBounds),
      'Opening the door must not move any shelving');
  }
});

test('fixed corner lights follow the door and master switch, including the hidden side and shelf underside', () => {
  for (const query of ['open', 'extended']) {
    const k = fixture(true, '?cabinets=closed&corner=' + query), b = k.cookingZone.blindCorner;
    const lights = k.cabinetLighting.filter(l => l.parent === b.cabinet || l.parent === b.shelves[0].group);
    assert.equal(b.door.rotation.y, Math.PI / 2);
    assert.equal(lights.length, 3);
    assert.ok(lights.every(l => l.light.intensity > 0 && l.recessedDepthMm === 6));
    k.setCabinetDoor(b.door, false, true);
    assert.ok(lights.every(l => l.lights.every(light => light.intensity === 0)));
    k.setCabinetDoor(b.door, true, true);
    k.cabinetLightingEnabled = false;
    k.syncCabinetLighting();
    assert.ok(lights.every(l => l.lights.every(light => light.intensity === 0)));
  }
});

test('corner and sink doors coordinate but fixed shelving no longer prevents using the hob drawers', async () => {
  const k = fixture(true), b = k.cookingZone.blindCorner, drawer = k.cookingZone.hobDrawers[0].group;
  const sink = k.cabinetDoors.find(d => d.pivot.name === 'Sink cabinet hinge 1');
  const settle = () => new Promise(resolve => setImmediate(resolve));
  k.setCabinetDoors(false, true);
  k.setCabinetDoor(b.door, true, true);
  await k.setCabinetDrawer(drawer, true, true);
  assert.equal(b.door.rotation.y, Math.PI / 2);
  assert.equal(drawer.position.z, -400);
  const opening = k.setCabinetDoor(sink.pivot, true);
  k.advanceAnimations(210);
  assert.equal(sink.pivot.rotation.y, 0);
  assert.ok(b.door.rotation.y > 0);
  k.advanceAnimations(420);
  await settle();
  assert.equal(b.door.rotation.y, 0);
  k.advanceAnimations(840);
  assert.equal(await opening, true);
  assert.equal(sink.pivot.rotation.y, sink.angle);
  const reopen = k.setCabinetDoor(b.door, true);
  k.advanceAnimations(1260);
  await settle();
  k.advanceAnimations(1680);
  assert.equal(await reopen, true);
  assert.equal(sink.pivot.rotation.y, 0);
  assert.equal(b.door.rotation.y, Math.PI / 2);
  assert.equal(drawer.position.z, -400);
});
