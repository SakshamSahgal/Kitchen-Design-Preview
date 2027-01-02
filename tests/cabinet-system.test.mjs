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

test('every glazed door has a genuinely open black frame and a translucent smoked 6 mm pane', () => {
  const k = fixture(true);
  for (const pivot of [...k.triangularCabinets.map(c => c.door), k.pocketAccess.door, k.cookingZone.shallowReturn.door, k.alcoveLeftReturn.door, k.alcoveUpperReturn.door,
    ...k.alcoveDisplay.cabinets.flatMap(c => [c.door, c.secondDoor, c.upperDoor, c.middleDoor].filter(Boolean))]) {
    const panes = [];
    pivot.traverse(mesh => { if (mesh.material === k.materials.cabinetGlass) panes.push(mesh); });
    assert.equal(panes.length, 1);
    const pane = panes[0], bounds = new THREE.Box3().setFromObject(pane);
    const size = bounds.getSize(new THREE.Vector3());
    assert.ok(Math.abs(Math.min(size.x, size.z) - 6) < 0.001);
    assert.ok(pane.material.transparent && pane.material.opacity > 0.3 && pane.material.opacity < 0.6);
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

test('600 + 300 mm alcove fronts stop at the preparation-base end with fixed backs and stepped tops', () => {
  const k = fixture(), a = k.alcoveDisplay;
  assert.equal(a.appliance, null);
  assert.deepEqual(Array.from(a.cabinets, c => c.width), [600, 300]);
  assert.ok(Math.abs(a.depth - 427.8) < 0.001);
  const cooking = fixture(true);
  const prepDoor = cooking.cabinetDoors.find(d => d.pivot.parent === cooking.cookingZone.prepBase);
  const prepBounds = new THREE.Box3().setFromObject(prepDoor.pivot);
  assert.ok(Math.abs(a.frontX - prepBounds.max.x - 2) < 0.001,
    'The cupboard fronts must stop at the base-door end, allowing its 2 mm reveal');
  for (const unit of a.cabinets) {
    const side = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(unit.cabinet.name + ' left side'));
    assert.ok(Math.abs(side.max.x - (a.niche.backX - 4)) < 0.001, 'Keep the original rear wall position');
    const glass = new THREE.Box3().setFromObject(unit.door.getObjectByName(unit.cabinet.name + ' black-framed door'));
    assert.ok(Math.abs(glass.min.x - a.frontX) < 0.001, 'Align the closed glass faces, not just the carcasses');
  }
  assert.equal(a.electricalInstallationConfirmed, false);
  assert.ok(a.powerOutlet);
  for (const unit of a.cabinets) {
    const solids = [];
    unit.cabinet.traverse(mesh => {
      if (mesh.isMesh && !mesh.name.includes('bronze pull')) solids.push(mesh);
    });
    for (const mesh of solids) {
      const b = new THREE.Box3().setFromObject(mesh);
      assert.ok(b.min.x >= a.frontX - 0.01 && b.max.x < a.niche.backX);
      assert.ok(-b.min.z <= a.niche.endD + 0.01 && -b.max.z >= a.niche.startD - 0.01);
      assert.ok(b.max.y <= unit.height + 0.01);
    }
    assert.ok(unit.width === 600 ? unit.height < 1727.2 : unit.height < 2032 && unit.endD < 1492.3);
    const continuousSide = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(
      unit.cabinet.name + (unit.width === 600 ? ' left side' : ' right side')));
    assert.ok(Math.abs(continuousSide.min.y - 150) < 0.001);
    assert.ok(Math.abs(continuousSide.max.y - (unit.width === 600 ? 870 : unit.height)) < 0.001);
    assert.equal(!!unit.upperDoor, unit.width === 600,
      'Only the microwave bay has a separate upper door; the narrow bay has one continuous tall leaf');
    const lights = k.cabinetLighting.filter(light => light.parent === unit.cabinet);
    assert.equal(lights.length, unit.shelfHeights.length + 1);
    assert.ok(lights.every(light => light.light.intensity > 0 && !light.light.castShadow &&
      light.recessedDepthMm === 6));
  }
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(k.cabinetLighting.every(light => light.light.intensity === 0));
});

test('narrow glass storage has equal clear-height compartments, one tall door and no vegetable drawer', () => {
  const k = fixture(true), unit = k.alcoveDisplay.cabinets[1];
  const lower = new THREE.Box3().setFromObject(unit.door.getObjectByName(unit.cabinet.name + ' black-framed door'));
  assert.equal(lower.min.y, 152);
  assert.equal(lower.max.y, 1998);
  assert.equal(unit.upperDoor, undefined);
  assert.equal(unit.cabinet.getObjectByName(unit.cabinet.name + ' raised upper glass hinge'), undefined);
  assert.equal(k.cabinetDoors.filter(d => d.pivot.parent === unit.cabinet).length, 1);
  assert.equal(k.actions.filter(a => a.id === unit.cabinet.name + ' raised upper glass hinge').length, 0,
    'Remove the old upper action, not just its visible frame');
  for (const side of [' left side', ' right side']) {
    const panel = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(unit.cabinet.name + side));
    assert.equal(panel.min.y, 150);
    assert.equal(panel.max.y, 2000);
  }
  const back = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(unit.cabinet.name + ' back'));
  assert.equal(back.min.y, 168);
  assert.equal(back.max.y, 1982);
  assert.equal(unit.shelfHeights.length, 5);
  let previousTop = 168;
  for (let i = 0; i <= unit.shelfHeights.length; i++) {
    const shelf = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(
      unit.cabinet.name + ' illuminated shelf ' + (i + 1) + ' solid backing'));
    assert.ok(Math.abs(shelf.max.y - 18 - previousTop - 287.3333333333) < 0.001,
      'All six physical clear openings must match, including the bottom and top compartments');
    previousTop = shelf.max.y;
  }
  assert.equal(unit.baskets.length, 0);
  assert.equal(k.cabinetDrawers.filter(d => d.group.parent === unit.cabinet).length, 0);
  unit.cabinet.traverse(part => assert.ok(!/vegetable basket/i.test(part.name), 'Remove basket hardware and produce, not just its front'));
  assert.ok(k.actions.every(action => !action.id.includes('Alcove cabinet 2 vegetable basket')));
  const body = new THREE.Box3().setFromObject(k.microwave.appliance);
  assert.ok(Math.abs(-body.max.z - unit.endD - k.microwave.nearSideGapMm) < 0.001);
  assert.equal(k.microwave.openSideAvailable, false);
  assert.equal(k.microwave.openSideClearanceMm, 0);
  assert.equal(k.microwave.ventilationPlanningDeferred, true);
  assert.equal(k.microwave.installationConfirmed, false);
});

test('both fitted cabinet ends reclaim the former double-panel void as full-depth shelf space', () => {
  const k = fixture(true);
  for (const unit of k.alcoveDisplay.cabinets) {
    assert.ok(Math.abs(unit.interiorWidth - (unit.width + 7.3)) < 0.001);
    assert.equal(unit.cabinet.getObjectByName(unit.cabinet.name + ' fitted side scribe'), undefined);
    assert.equal(unit.cabinet.getObjectByName(unit.cabinet.name + ' full-depth end return'), undefined);
    const reclaimedX = unit.width === 600 ? -10 : 310;
    for (const name of [' floor', ...unit.shelfHeights.map((_, i) => ' illuminated shelf ' + (i + 1) + ' solid backing'),
      ' illuminated shelf ' + (unit.shelfHeights.length + 1) + ' solid backing']) {
      const mesh = unit.cabinet.getObjectByName(unit.cabinet.name + name);
      const bounds = new THREE.Box3().setFromObject(mesh);
      assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).z - unit.interiorWidth) < 0.001);
      const point = unit.cabinet.localToWorld(new THREE.Vector3(reclaimedX, bounds.max.y + 5, -200));
      assert.ok(new THREE.Raycaster(point, new THREE.Vector3(0, -1, 0)).intersectObject(mesh).length > 0,
        'Each shelf and roof must extend across the former exposed channel');
    }
    const sides = unit.cabinet.children.filter(mesh => mesh.isMesh && / (left|right) side$/.test(mesh.name));
    assert.equal(sides.length, 2, 'Use one panel per side, not a second outer end panel');
  }
});

test('the sole vegetable drawer fills the widened opening with 5 mm side gaps and retains its depth and travel', () => {
  const k = fixture(), a = k.alcoveDisplay;
  assert.equal(a.vegetableBasketCount, 1);
  for (const unit of a.cabinets) {
    assert.equal(unit.baskets.length, unit.width === 600 ? 1 : 0);
    if (unit.width === 600) assert.equal(unit.shelfHeights[0], 400);
    const panes = [];
    unit.door.traverse(o => { if (o.material === k.materials.cabinetGlass) panes.push(o); });
    assert.equal(panes.length, 1);
    const glass = new THREE.Box3().setFromObject(panes[0]);
    assert.ok(glass.min.y < 180 && glass.max.y > 810);
    const fronts = unit.baskets.map(b => new THREE.Box3().setFromObject(b.frontFrame));
    if (fronts.length) assert.ok(Math.abs(fronts[0].min.y - 170) < 0.001 && fronts[0].max.y < 430);
    for (let i = 0; i < fronts.length; i++) {
      assert.ok(Math.abs(fronts[i].getSize(new THREE.Vector3()).z - (unit.interiorWidth - 10)) < 0.001);
      if (i) assert.ok(Math.abs(fronts[i].min.y - fronts[i - 1].max.y - 2) < 0.001,
        'Drawer fronts must form a continuous stack with only 2 mm operating reveals');
    }
    for (const basket of unit.baskets) {
      assert.equal(basket.depth, 300);
      assert.equal(basket.travel, 300);
      const bounds = new THREE.Box3().setFromObject(basket.group);
      assert.ok(bounds.min.y > 168 && bounds.max.y < 850);
      assert.ok(bounds.min.x > a.frontX + 18 && bounds.max.x < a.niche.backX - 18);
      const ray = (x, y) => new THREE.Raycaster(
        unit.cabinet.localToWorld(new THREE.Vector3(x + basket.group.position.x, y, 0)),
        new THREE.Vector3(0, 0, -1).transformDirection(unit.cabinet.matrixWorld));
      assert.equal(ray(207, basket.bottom + 50).intersectObject(basket.mesh).length, 0,
        'The mesh must have real holes');
      assert.ok(ray(202.7, basket.bottom + 50).intersectObject(basket.mesh).length > 0);
      assert.equal(ray(207, basket.bottom + 50).intersectObject(basket.frontFrame, true).length, 0,
        'The wooden rectangle must not have a solid panel across its mesh insert');
      const stile = ray(50, basket.bottom + 90).intersectObject(basket.frontFrame, true)[0];
      assert.equal(stile.object.material, k.materials.cabinetWood);
      assert.equal(basket.frontFrame.children.length, 4);
      const frontBounds = new THREE.Box3().setFromObject(basket.frontFrame);
      const shelfAbove = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(
        unit.cabinet.name + ' illuminated shelf 1 solid backing'));
      assert.ok(Math.abs(shelfAbove.max.y - 18 - frontBounds.max.y - 5.3333333333) < 0.001,
        'Lower the whole shelf 30 mm while retaining pull-out clearance above the basket');
      const floorBounds = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(unit.cabinet.name + ' floor'));
      assert.ok(Math.abs(frontBounds.getCenter(new THREE.Vector3()).z - floorBounds.getCenter(new THREE.Vector3()).z) < 0.001,
        'The widened basket front must stay centered in the opening');
      assert.ok(Math.abs(frontBounds.getSize(new THREE.Vector3()).z - 597.3) < 0.001);
      assert.ok(Math.abs(basket.frontSideGapMm - 5) < 0.001);
      assert.ok(Math.abs(frontBounds.min.z - floorBounds.min.z - basket.frontSideGapMm) < 0.001);
      assert.ok(Math.abs(floorBounds.max.z - frontBounds.max.z - basket.frontSideGapMm) < 0.001);
      assert.equal(ray((basket.frontWidth + 46) / 2, basket.frontBottom + basket.frontHeight - 17)
        .intersectObject(basket.pull).length, 0, 'Finger grip must be a real opening without projecting into the glass');
      assert.equal(basket.produce.length, 4);
      for (const vegetable of basket.produce) {
        assert.ok(vegetable.geometry.index.count > 6000, 'Use the detailed vegetable model, not a sphere');
        assert.ok(vegetable.material.map.image.src.startsWith('data:image/'));
        const bounds = new THREE.Box3().setFromObject(vegetable);
        assert.ok(bounds.min.y > basket.bottom + 7.4 && bounds.max.y < basket.bottom + 140);
      }
    }
    unit.cabinet.traverse(o => {
      if (o.userData.crockery) assert.ok(new THREE.Box3().setFromObject(o).min.y >= (unit.width === 600 ? 418 : 168));
    });
  }
  assert.ok(new THREE.Box3().setFromObject(a.powerOutlet).min.y > 850);
});

test('extra horizontal shelf divides the wide storage above the basket into equal clear-height compartments', () => {
  const k = fixture(true), unit = k.alcoveDisplay.cabinets[0];
  const bounds = level => new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(
    unit.cabinet.name + ' illuminated shelf ' + level + ' solid backing'));
  const lower = bounds(1), middle = bounds(2), upper = bounds(3);
  assert.equal(middle.max.y, 644);
  assert.equal(middle.max.y - 18 - lower.max.y, 208);
  assert.equal(upper.max.y - 18 - middle.max.y, 208);
  assert.ok(Math.abs(middle.getSize(new THREE.Vector3()).z - unit.interiorWidth) < 0.001);
  assert.equal(k.microwave.supportSurface, unit.cabinet.getObjectByName(
    unit.cabinet.name + ' illuminated shelf 3 solid backing'));
  assert.equal(upper.max.y, 870, 'The microwave support height stays unchanged');
});

test('vegetable baskets clear the open glass, carcass, shelves and neighboring baskets throughout travel', () => {
  const k = fixture(), meshes = root => {
    const list = [];
    root.traverse(o => { if (o.isMesh) list.push(o); });
    return list;
  };
  for (const unit of k.alcoveDisplay.cabinets) {
    for (const pivot of [unit.door, unit.secondDoor].filter(Boolean)) k.setCabinetDoor(pivot, true, true);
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

test('the retained wide vegetable drawer clears every fully extended hob drawer', () => {
  const k = fixture(true), moving = [];
  k.cookingZone.hobDrawers.forEach(d => {
    k.setCabinetDrawer(d.group, true, true);
    d.group.traverse(mesh => { if (mesh.isMesh) moving.push(mesh); });
  });
  for (const basket of k.alcoveDisplay.cabinets.flatMap(unit => unit.baskets)) {
    k.setCabinetDrawer(basket.group, true, true);
    k.design.updateMatrixWorld(true);
    basket.group.traverse(mesh => {
      if (!mesh.isMesh) return;
      const bounds = new THREE.Box3().setFromObject(mesh).expandByScalar(-0.1);
      for (const other of moving) assert.ok(!bounds.intersectsBox(new THREE.Box3().setFromObject(other).expandByScalar(-0.1)),
        mesh.name + ' meets ' + other.name);
    });
  }
  const pan = new THREE.Box3().setFromObject(k.cookingZone.hobDrawers[2].front);
  const vegetable = new THREE.Box3().setFromObject(k.alcoveDisplay.cabinets[0].baskets[0].frontFrame);
  assert.ok(pan.min.z - vegetable.max.z >= 2, 'The independently extending drawer fronts need at least 2 mm clearance');
});

test('the wider lower glass door and sloped access door close each other before opening', () => {
  const k = fixture(true), glass = k.alcoveDisplay.cabinets[0].door;
  const isOpen = pivot => k.cabinetDoors.find(d => d.pivot === pivot).open;
  k.setInnerPocketDoor(true, true);
  assert.ok(isOpen(k.pocketAccess.door));
  k.setCabinetDoor(glass, true, true);
  assert.ok(isOpen(glass) && !isOpen(k.pocketAccess.door));
  assert.equal(k.pocketAccess.innerDoor.rotation.y, 0);
  k.setCabinetDoor(k.pocketAccess.door, true, true);
  assert.ok(!isOpen(glass) && isOpen(k.pocketAccess.door));
});

test('glass opens before baskets extend and waits for every basket to retract, including rapid reversals', async () => {
  const k = fixture(), settle = () => new Promise(resolve => setImmediate(resolve));
  const unit = k.alcoveDisplay.cabinets[0];
  k.setCabinetDrawer(unit.baskets[0].group, true);
  k.advanceAnimations(210);
  assert.ok(unit.door.rotation.y < 0);
  assert.ok(unit.baskets.every(b => b.group.position.z === 0));
  k.advanceAnimations(420);
  await settle();
  k.advanceAnimations(840);
  await settle();
  assert.ok(unit.baskets.every(b => b.group.position.z === b.travel));
  k.setCabinetDoor(unit.door, false);
  k.advanceAnimations(1050);
  assert.ok(unit.baskets.every(b => b.group.position.z === b.travel / 2));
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
  assert.deepEqual(Array.from(k.upperCabinets, u => u.width), [250, 250, 250, 250]);
  assert.deepEqual(Array.from(k.upperCabinets, u => u.left), [1805, 1555, 705, 455]);
  assert.equal(k.upperCabinets[3].left - 355, 100);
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

test('front-facing upright purifier fits the widened enclosure with the wall hinge unchanged', () => {
  const k = fixture(true), p = k.waterPurifierCabinet;
  assert.equal(k.upperCabinets[3].left - p.left - p.width, 0);
  const hinge = p.door.getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(hinge.x - 5) < 0.001);
  const back = new THREE.Box3().setFromObject(p.cabinet.getObjectByName(p.cabinet.name + ' back'));
  assert.ok(Math.abs(back.max.x - 437) < 0.001);
  assert.equal(k.upperCabinets[0].width, k.upperCabinets[3].width);
  assert.equal(k.upperCabinets[1].width, k.upperCabinets[2].width);
  const b = new THREE.Box3().setFromObject(p.appliance), size = b.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.x - 340) < 0.001 && Math.abs(size.z - 220) < 0.001);
  assert.equal(size.y, 460);
  assert.ok(b.min.x > 23 && b.max.x < 437);
  assert.ok(new THREE.Vector3(0, 0, 1).transformDirection(p.appliance.matrixWorld)
    .distanceTo(new THREE.Vector3(0, 0, -1)) < 0.001);
  assert.ok(b.min.y >= 1298 - 0.001 && b.max.y <= 1758);
  assert.ok(b.min.z > -385 && b.max.z < -23);
  assert.deepEqual(p.appliance.up.toArray(), [0, 1, 0]);
  assert.equal(p.appliance.rotation.x, 0);
  assert.equal(p.appliance.rotation.y, 0);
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
    assert.ok(bounds.min.x > -82 && bounds.max.x <= 332.001);
    assert.ok(bounds.min.z >= -382.001 && bounds.max.z <= -20);
    assert.ok(bounds.min.y >= 1280 && bounds.max.y < 1982);
  }
  const escutcheon = localBounds(s.inlet.getObjectByName('Aquaguard inlet wall escutcheon'));
  assert.ok(Math.abs(escutcheon.max.x - 332) < 0.001, 'The inlet must mount against the right-side wall');
  assert.ok(inlet.max.z > -100, 'The inlet valve must remain accessible in front of the appliance');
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
  const eye = p.cabinet.localToWorld(new THREE.Vector3(125, 1180, -120));
  const direction = new THREE.Vector3(0, 1, 0).transformDirection(p.cabinet.matrixWorld);
  const hit = () => new THREE.Raycaster(eye, direction).intersectObjects(p.cabinet.children, true)[0]?.object;
  const lights = k.cabinetLighting.filter(l => l.parent === p.cabinet);
  const inside = lights.find(l => l.strip.name.includes('interior LED'));
  const bay = lights.find(l => l.strip.name.includes('underside opening LED'));
  const task = lights.find(l => l.strip.name.includes('underside worktop LED'));
  const taskSize = new THREE.Box3().setFromObject(task.strip).getSize(new THREE.Vector3());
  const taskCenter = task.strip.getWorldPosition(new THREE.Vector3());
  assert.ok(taskSize.z > taskSize.x, 'Aquaguard underlight must run front-to-back');
  assert.ok(Math.abs(taskCenter.x - 99) < 0.001 && Math.abs(taskCenter.z + 285) < 0.001);
  assert.equal(hit(), p.spout, 'There must be a real opening through the horizontal bottom panel');
  const frontEye = p.cabinet.localToWorld(new THREE.Vector3(125, 1364, 100));
  const frontDirection = new THREE.Vector3(0, 0, -1).transformDirection(p.cabinet.matrixWorld);
  assert.equal(new THREE.Raycaster(frontEye, frontDirection).intersectObjects(p.cabinet.children, true)[0]?.object.name,
    'Aquaguard opaque front service door');
  const sideEye = p.cabinet.localToWorld(new THREE.Vector3(-110, 1364, -120));
  const sideDirection = new THREE.Vector3(1, 0, 0).transformDirection(p.cabinet.matrixWorld);
  assert.equal(new THREE.Raycaster(sideEye, sideDirection).intersectObjects(p.cabinet.children, true)[0]?.object.name,
    p.cabinet.name + ' left side');
  assert.equal(p.dispensingOpening.width, 110);
  assert.equal(p.dispensingOpening.depth, 160);
  const opening = p.dispensingOpening;
  const spoutCenter = p.cabinet.worldToLocal(new THREE.Box3().setFromObject(p.spout).getCenter(new THREE.Vector3()));
  assert.ok(Math.abs(spoutCenter.x - opening.x - opening.width / 2) < 0.001);
  assert.ok(Math.abs(-spoutCenter.z - opening.d - opening.depth / 2) < 0.001);
  for (const [x, d] of [[90, 85], [160, 155]]) {
    const origin = p.cabinet.localToWorld(new THREE.Vector3(x, 1180, -d));
    const floors = p.cabinet.children.filter(o => /Purifier bottom|underside worktop LED/.test(o.name));
    assert.equal(new THREE.Raycaster(origin, direction).intersectObjects(floors, true).length, 0);
  }
  for (const [x, d] of [[50, 120], [200, 120], [125, 25], [125, 220]]) {
    const origin = p.cabinet.localToWorld(new THREE.Vector3(x, 1180, -d));
    const floors = p.cabinet.children.filter(o => /Purifier bottom|underside worktop LED/.test(o.name));
    assert.ok(new THREE.Raycaster(origin, direction).intersectObjects(floors, true).length > 0);
  }
  const cup = new THREE.Box3(new THREE.Vector3(90, 1250, -155), new THREE.Vector3(160, 1340, -85))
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

test('Panasonic rests directly on the existing cabinet top without an extra board or projecting shelf', () => {
  const k = fixture(true), m = k.microwave;
  const body = new THREE.Box3().setFromObject(m.appliance);
  assert.ok(body.getSize(new THREE.Vector3()).distanceTo(new THREE.Vector3(378, 280, 472)) < 0.001);
  assert.equal(body.min.y, m.shelfTop);
  assert.ok(Math.abs(1727.2 - body.max.y - m.topGapMm) < 0.001);
  assert.ok(Math.abs(k.alcoveDisplay.niche.backX - body.max.x - m.rearWallGapMm) < 0.001);
  assert.ok(Math.abs(body.min.x - 1862.8) < 0.001);
  assert.ok(Math.abs(m.clearAisleMm - 1436) < 0.001);
  assert.equal(m.platformProjectionMm, 0);
  assert.ok(Math.abs(m.rearWallGapMm - 96) < 0.001);
  assert.ok(Math.abs(m.shelfTop - 870) < 0.001);
  assert.equal(m.supports.length, 0, 'The single small shelf overhang has no legs');
  assert.equal(m.platform, null, 'Remove the added board rather than hiding or resizing it');
  assert.equal(m.station.getObjectByName('Single projecting microwave shelf'), undefined);
  assert.equal(m.supportSurface.parent, m.cabinet, 'Reuse the existing carcass top');
  assert.equal(m.returnTop, undefined, 'No slab may extend over the neighboring cabinet');
  assert.equal(k.alcoveDisplay.appliance, m);
  assert.equal(k.upperGroup.getObjectByName('500 mm open microwave shelf / far-left end'), undefined);
  const feet = m.appliance.children.filter(mesh => mesh.name === 'Microwave illustrative support foot');
  const platform = new THREE.Box3().setFromObject(m.supportSurface);
  assert.ok(platform.getSize(new THREE.Vector3()).distanceTo(new THREE.Vector3(405.8, 12, 607.3)) < 0.001);
  assert.ok(-platform.max.z >= k.alcoveDisplay.cabinets[0].startD,
    'The smaller rack must stay within the wide bay rather than spread over the neighboring bay');
  assert.equal(feet.length, 4);
  for (const foot of feet) {
    const b = new THREE.Box3().setFromObject(foot);
    assert.equal(b.min.y, platform.max.y);
    assert.ok(b.min.x > platform.min.x && b.max.x < platform.max.x);
    assert.ok(b.min.z > platform.min.z && b.max.z < platform.max.z);
  }
  const casing = new THREE.Box3().setFromObject(m.appliance.getObjectByName('Microwave outer bottom'));
  assert.ok(Math.abs(k.alcoveDisplay.frontX - casing.min.x - 0.2) < 0.001);
  assert.ok(Math.abs(m.casingProjectionMm - 0.2) < 0.001);
  assert.ok(Math.abs(k.alcoveDisplay.frontX - body.min.x - m.applianceProjectionMm) < 0.001);
  assert.equal(m.appliance.parent, m.station);
  assert.notEqual(m.station, m.cabinet);
  assert.equal(m.productSelected, true);
  assert.equal(m.ventilationConfirmed, false);
  assert.equal(m.hobSeparationConfirmed, false);
  assert.equal(m.installationConfirmed, false);
});

test('centered microwave has a wall-mounted side socket, no redundant divider and unbroken oak backing', () => {
  const k = fixture(true), m = k.microwave;
  const wood = new THREE.Box3().setFromObject(m.backing);
  const body = new THREE.Box3().setFromObject(m.appliance);
  assert.ok(wood.getSize(new THREE.Vector3()).distanceTo(new THREE.Vector3(6, 430, 639.3)) < 0.001);
  assert.ok(Math.abs(wood.max.x - k.alcoveDisplay.niche.backX) < 0.001, 'Backing must not pass through the wall');
  assert.ok(Math.abs(wood.min.x - body.max.x - m.rearGapMm) < 0.001);
  assert.equal(m.rearPlanningShortfallMm, m.planningClearancesMm.rear - m.rearGapMm);
  assert.equal(m.ventilationPlanningDeferred, true);
  assert.equal(m.installationConfirmed, false);
  const ray = (y, d) => new THREE.Raycaster(new THREE.Vector3(wood.min.x - 50, y, -d), new THREE.Vector3(1, 0, 0));
  assert.ok(ray(1200, 1600).intersectObject(m.backing).length > 0, 'Replace the exposed wall with real wood geometry');
  assert.ok(ray(880, 1600).intersectObject(m.backing).length > 0, 'Cover the strip behind the lower shelf as well');
  assert.equal(new THREE.Box3().setFromObject(m.supportSurface).max.y, wood.min.y,
    'Backing must reach the existing cabinet top without an exposed-wall strip');
  const narrowBack = k.alcoveDisplay.cabinets[1].cabinet.getObjectByName('Alcove cabinet 2 back');
  assert.ok(ray(1065, 1165.1).intersectObject(narrowBack).length > 0, 'The extended cabinet closes the old rear socket position');
  const faceplate = m.socket.getObjectByName('Microwave earthed switched socket faceplate');
  const plate = new THREE.Box3().setFromObject(faceplate);
  const cladding = new THREE.Box3().setFromObject(m.sideCladding);
  assert.ok(Math.abs(plate.min.z - cladding.max.z) < 0.001, 'Mount the socket on the thin wall cladding');
  assert.ok(Math.abs(cladding.min.z + m.socketWallD) < 0.001, 'Keep the cladding against the unchanged wall');
  assert.ok(plate.min.y > body.min.y && plate.max.y < body.max.y, 'Keep the socket at microwave height');
  const sideRay = new THREE.Raycaster(new THREE.Vector3(2165, 1065, -1880), new THREE.Vector3(0, 0, -1));
  assert.ok(sideRay.intersectObject(faceplate).length > 0);
  const sideSolidRay = new THREE.Raycaster(new THREE.Vector3(2025, 1065, -1880), new THREE.Vector3(0, 0, -1));
  assert.equal(sideSolidRay.intersectObject(m.cabinet.getObjectByName(m.cabinet.name + ' left side')).length, 0);
  assert.ok(plate.min.x > k.alcoveDisplay.niche.frontX && plate.max.x < k.alcoveDisplay.niche.backX,
    'Position the entire socket within the wall-backed recess, not the unsupported forward projection');
  const support = new THREE.Box3().setFromObject(m.supportSurface);
  assert.ok(Math.abs(body.getCenter(new THREE.Vector3()).z - support.getCenter(new THREE.Vector3()).z) < 0.001,
    'Center the appliance within the wide bay, not the combined 900 mm unit');
  assert.ok(Math.abs(body.min.z - cladding.max.z - m.sideGapMm) < 0.001);
  assert.equal(m.sidePlanningShortfallMm, Math.max(0, m.planningClearancesMm.sides - m.sideGapMm));
  const plug = new THREE.Box3().setFromObject(m.socket.getObjectByName('Microwave inserted power plug'));
  assert.ok(!plug.intersectsBox(body), 'Keep the side plug clear of the centered microwave');
  assert.ok(!new THREE.Box3().setFromObject(m.socket).intersectsBox(body));
  const cordVertices = m.cord.geometry.attributes.position, inside = body.clone().expandByScalar(-0.1);
  for (let i = 0; i < cordVertices.count; i++) assert.ok(
    !inside.containsPoint(new THREE.Vector3().fromBufferAttribute(cordVertices, i).applyMatrix4(m.cord.matrixWorld)),
    'Route the cord around, not through, the appliance');
});

test('microwave bay has no extra left divider or black bar, retaining the left cabinet and socket clearance', () => {
  const k = fixture(true), unit = k.alcoveDisplay.cabinets[0];
  assert.equal(unit.cabinet.getObjectByName('Microwave bay flush black left front edge'), undefined);
  const lower = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(unit.cabinet.name + ' left side'));
  const upper = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(unit.cabinet.name + ' left side upper'));
  assert.equal(lower.max.y, 870);
  assert.ok(Math.abs(upper.min.y - 1300) < 0.001);
  assert.ok(k.alcoveLeftReturn.cabinet.getObjectByName('Left return side ' + (k.alcoveLeftReturn.width - 18)));
  assert.ok(!new THREE.Box3().setFromObject(k.microwave.socket).intersectsBox(
    new THREE.Box3().setFromObject(k.microwave.appliance)));
  assert.ok(Math.abs(k.microwave.sideGapMm - 81.65) < 0.001);
});

test('thin oak plate covers only the exposed side wall and meets rear backing with the socket on its face', () => {
  const k = fixture(true), m = k.microwave;
  const side = new THREE.Box3().setFromObject(m.sideCladding);
  const rear = new THREE.Box3().setFromObject(m.backing);
  assert.ok(side.getSize(new THREE.Vector3()).distanceTo(new THREE.Vector3(248, 430, 6)) < 0.001);
  assert.ok(Math.abs(side.min.x - k.alcoveDisplay.niche.frontX) < 0.001);
  assert.ok(Math.abs(side.max.x - rear.min.x) < 0.001);
  assert.ok(Math.abs(side.max.z - rear.min.z) < 0.001);
  const throughSocket = new THREE.Raycaster(new THREE.Vector3(2165, 1065, -1880), new THREE.Vector3(0, 0, -1));
  const solidWood = new THREE.Raycaster(new THREE.Vector3(2110, 1200, -1880), new THREE.Vector3(0, 0, -1));
  assert.equal(throughSocket.intersectObject(m.sideCladding).length, 0);
  assert.ok(solidWood.intersectObject(m.sideCladding).length > 0);
  assert.equal(m.sideCladding.material, k.materials.cabinetWood);
  assert.ok(!side.intersectsBox(new THREE.Box3().setFromObject(m.appliance)));
  assert.equal(m.electricalInstallationConfirmed, false);
});

test('Panasonic door clears the station and entry approach while storage lighting follows the master', () => {
  const k = fixture(true), m = k.microwave;
  for (let angle = 0; angle <= 90; angle += 5) {
    m.door.rotation.y = -angle * Math.PI / 180;
    k.design.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(m.door);
    assert.ok(bounds.max.x < k.alcoveDisplay.niche.backX && bounds.min.x > 900);
    assert.ok(bounds.min.z > -1930.4 && bounds.max.z < -1285.1 && bounds.min.y >= m.shelfTop);
  }
  m.action.setOpen(true, true);
  assert.equal(m.door.rotation.y, -Math.PI / 2);
  m.action.setOpen(false, true);
  assert.equal(m.door.rotation.y, 0);
  const lighting = k.cabinetLighting.filter(l => l.parent === m.cabinet);
  assert.equal(lighting.length, k.alcoveDisplay.cabinets[0].shelfHeights.length + 1);
  assert.ok(lighting[0].lights.every(l => l.intensity > 0 && !l.castShadow));
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(lighting[0].lights.every(l => l.intensity === 0));
});

test('Panasonic available planning space stays free of storage and moving doors with approval deferred', () => {
  const k = fixture(true), m = k.microwave;
  const body = new THREE.Box3().setFromObject(m.appliance);
  const gap = m.planningClearancesMm;
  assert.equal(m.manufacturerManualVerified, false);
  assert.equal(m.manualClearancesMm, null, 'Do not relabel the old Godrej manual as Panasonic requirements');
  const clear = new THREE.Box3(
    new THREE.Vector3(body.min.x - gap.sides, body.min.y + 0.1, body.min.z - m.sideGapMm),
    new THREE.Vector3(body.max.x + gap.rear, body.max.y + Math.min(gap.above, m.upperStorageGapMm), body.max.z + m.nearSideGapMm));
  const check = () => {
    k.design.updateMatrixWorld(true);
    for (const root of k.design.children) {
      if (root === m.station) continue;
      root.traverse(mesh => {
        if (mesh.isMesh) assert.ok(!clear.intersectsBox(new THREE.Box3().setFromObject(mesh).expandByScalar(-0.15)),
          mesh.name + ' blocks the freestanding microwave ventilation envelope');
      });
    }
  };
  check();
  for (const door of k.cabinetDoors) {
    for (let step = 0; step <= 12; step++) {
      door.pivot.rotation.y = door.angle * step / 12;
      check();
    }
    door.pivot.rotation.y = 0;
  }
});

test('twin glass leaves open before the wide basket and either leaf retracts it before closing', () => {
  const k = fixture(true), unit = k.alcoveDisplay.cabinets[0];
  k.setCabinetDrawer(unit.baskets[0].group, true, true);
  assert.equal(unit.door.rotation.y, -Math.PI / 2);
  assert.equal(unit.secondDoor.rotation.y, Math.PI / 2);
  assert.equal(unit.baskets[0].group.position.z, 300);
  k.setCabinetDoor(unit.secondDoor, false, true);
  assert.equal(unit.baskets[0].group.position.z, 0);
});

test('the existing supporting top clears glass leaves, access doors and the retained basket', () => {
  const k = fixture(true), m = k.microwave;
  const fixed = [m.supportSurface].map(mesh => new THREE.Box3().setFromObject(mesh).expandByScalar(-0.15));
  const check = root => {
    k.design.updateMatrixWorld(true);
    root.traverse(mesh => {
      if (mesh.isMesh && mesh !== m.supportSurface) {
        const bounds = new THREE.Box3().setFromObject(mesh).expandByScalar(-0.15);
        assert.ok(fixed.every(part => !bounds.intersectsBox(part)), mesh.name + ' meets the station frame');
      }
    });

  };
  for (const unit of k.alcoveDisplay.cabinets) check(unit.cabinet);
  for (const pivot of [...k.alcoveDisplay.cabinets.flatMap(c => [c.door, c.secondDoor, c.upperDoor].filter(Boolean)), k.pocketAccess.door]) {
    const door = k.cabinetDoors.find(d => d.pivot === pivot);
    for (let step = 0; step <= 12; step++) {
      pivot.rotation.y = door.angle * step / 12;
      check(pivot);
    }
    pivot.rotation.y = 0;
  }
  for (const basket of k.alcoveDisplay.cabinets.flatMap(unit => unit.baskets)) {
    for (let travel = 0; travel <= basket.travel; travel += 25) {
      basket.group.position.z = travel;
      check(basket.group);
    }
    basket.group.position.z = 0;
  }
});

test('the gap becomes full-height cabinet storage, not a cooking-slab extension', () => {
  const k = fixture(true), r = k.cookingZone.shallowReturn;
  const bounds = object => new THREE.Box3().setFromObject(object);
  const cooking = bounds(k.cookingZone.worktop.getObjectByName('Cooking worktop right of hob'));
  assert.equal(r.cabinet.getObjectByName('Shallow return joined stone worktop'), undefined);
  assert.equal(cooking.min.z, -625, 'The original cooking slab must stop at its original front');
  assert.equal(r.height, 2000);
  for (const y of r.shelfHeights) {
    const shelf = bounds(r.carcass.getObjectByName('Shallow return shelf ' + y + ' solid backing'));
    assert.ok(Math.abs(shelf.getSize(new THREE.Vector3()).x - r.usableDepth) < 0.001);
    assert.ok(shelf.max.x < 2082.8 - 18, 'Storage must not pass through the fixed wall pier');
  }
  const front = bounds(r.door.getObjectByName('Shallow return black-framed glass door'));
  assert.ok(Math.abs(front.min.x - 1905) < 0.001);
  assert.equal(front.min.y, 153);
  assert.equal(front.max.y, 1998);
  assert.equal(r.door.getObjectByName('Shallow return oak door'), undefined);
  const pane = r.door.getObjectByName('Shallow return black-framed glass door glass pane');
  assert.equal(pane.material, k.materials.cabinetGlass);
  const pull = bounds(r.door.getObjectByName('Shallow return bronze pull'));
  assert.equal(pull.min.y, 1050);
  assert.equal(pull.max.y, 1242);
  const near = k.alcoveDisplay.cabinets[1];
  const adjoiningFiller = bounds(near.cabinet.getObjectByName(near.cabinet.name + ' right side'));
  assert.equal(r.sharedDivider, near.cabinet.getObjectByName(near.cabinet.name + ' right side'));
  assert.equal(r.carcass.getObjectByName('Shallow return side 0'), undefined);
  assert.equal(r.carcass.getObjectByName('Shallow return fitted side filler -7.4'), undefined);
  const shallowBack = bounds(r.carcass.getObjectByName('Shallow return back'));
  assert.ok(Math.abs(adjoiningFiller.max.z - shallowBack.min.z) < 0.001, 'Both carcasses must meet the same divider');
  const nearFront = bounds(near.door.getObjectByName('Alcove cabinet 2 black-framed door'));
  assert.ok(Math.abs(front.min.z - nearFront.max.z - 4) < 0.001, 'Keep only the operating reveal between glass leaves');
});

test('shallow glass cabinet has recessed warm lighting at every shelf and roof, following the master', () => {
  const k = fixture(true), r = k.cookingZone.shallowReturn;
  const lights = k.cabinetLighting.filter(l => l.parent === r.carcass);
  assert.equal(lights.length, r.shelfHeights.length + 1);
  for (const entry of lights) {
    assert.equal(entry.recessedDepthMm, 6);
    assert.equal(entry.surface.remainingTimberMm, 12);
    assert.ok(entry.lights.every(l => l.intensity > 0 && !l.castShadow));
    const strip = new THREE.Box3().setFromObject(entry.strip);
    assert.ok(Math.abs(strip.min.y - entry.surface.y) < 0.001);
  }
  k.setCabinetDoors(false, true);
  assert.ok(lights.every(l => l.light.intensity > 0), 'Display lighting remains on behind closed glass');
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(lights.every(l => l.light.intensity === 0));
});

test('equal-height neighboring tall glass cabinets have aligned shelves and lighting', () => {
  const k = fixture(true), narrow = k.alcoveDisplay.cabinets[1], right = k.cookingZone.shallowReturn;
  assert.equal(narrow.height, right.height);
  assert.deepEqual([...right.shelfHeights], [...narrow.shelfHeights]);
  for (const [level, y] of right.shelfHeights.entries()) {
    const shallow = new THREE.Box3().setFromObject(right.carcass.getObjectByName(
      'Shallow return shelf ' + y + ' solid backing'));
    const deep = new THREE.Box3().setFromObject(narrow.cabinet.getObjectByName(
      narrow.cabinet.name + ' illuminated shelf ' + (level + 1) + ' solid backing'));
    assert.ok(Math.abs(shallow.min.y - deep.min.y) < 0.001);
    assert.ok(Math.abs(shallow.max.y - deep.max.y) < 0.001);
  }
});

test('both microwave bay shelves reach the oak backing without exposed-wall strips', () => {
  const k = fixture(true), m = k.microwave, unit = k.alcoveDisplay.cabinets[0];
  const level = unit.shelfHeights.indexOf(1300) + 1;
  const shelf = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(
    unit.cabinet.name + ' illuminated shelf ' + level + ' solid backing'));
  const wood = new THREE.Box3().setFromObject(m.backing);
  assert.ok(Math.abs(shelf.max.x - wood.min.x) < 0.001);
  assert.equal(wood.max.y, 1300);
  assert.equal(shelf.max.y - 18, wood.max.y);
  const support = new THREE.Box3().setFromObject(m.supportSurface);
  assert.ok(Math.abs(support.max.x - wood.min.x) < 0.001);
  assert.equal(support.max.y, wood.min.y);
  assert.equal(m.rearGapMm, 90);
});

test('open shelf above microwave uses the selected 1300 mm height with deferred ventilation', () => {
  const k = fixture(true), m = k.microwave, unit = k.alcoveDisplay.cabinets[0];
  const level = unit.shelfHeights.indexOf(1300) + 1;
  const shelf = new THREE.Box3().setFromObject(unit.cabinet.getObjectByName(
    unit.cabinet.name + ' illuminated shelf ' + level + ' solid backing'));
  const body = new THREE.Box3().setFromObject(m.appliance);
  assert.equal(shelf.max.y - 18, 1300);
  assert.equal(shelf.max.y - 18 - body.max.y, 150);
  assert.ok(Math.abs(1511.6 - shelf.max.y - 193.6) < 0.001);
  assert.ok(Math.abs(shelf.max.x - new THREE.Box3().setFromObject(m.backing).min.x) < 0.001);
  assert.equal(m.abovePlanningShortfallMm, m.planningClearancesMm.above - m.upperStorageGapMm);
  assert.equal(m.ventilationPlanningDeferred, true);
  assert.equal(m.installationConfirmed, false);
});

test('two equal glass-front cupboards above microwave retain the selected 150 mm appliance gap', () => {
  const k = fixture(true), unit = k.alcoveDisplay.cabinets[0];
  const lower = new THREE.Box3().setFromObject(unit.middleDoor.getObjectByName(unit.cabinet.name + ' middle black-framed door'));
  const upper = new THREE.Box3().setFromObject(unit.upperDoor.getObjectByName(unit.cabinet.name + ' raised upper black-framed door'));
  assert.ok(lower.getSize(new THREE.Vector3()).distanceTo(upper.getSize(new THREE.Vector3())) < 0.001);
  assert.equal(lower.min.y, 1302);
  assert.ok(Math.abs(upper.min.y - lower.max.y - 4) < 0.001);
  assert.ok(Math.abs(upper.max.y - 1721.2) < 0.001);
  assert.equal(k.microwave.upperStorageGapMm, 150);
});

test('both microwave cupboard doors lift from fixed top edges, including initially open and master controls', () => {
  for (const initiallyOpen of [false, true]) {
    const k = fixture(true, initiallyOpen ? '?cabinets=open' : '?cabinets=closed'), unit = k.alcoveDisplay.cabinets[0];
    for (const [pivot, top, frameName] of [
      [unit.middleDoor, 1509.6, 'Alcove cabinet 1 middle black-framed door'],
      [unit.upperDoor, 1721.2, 'Alcove cabinet 1 raised upper black-framed door']
    ]) {
      const state = k.cabinetDoors.find(door => door.pivot === pivot);
      assert.equal(state.motion.property, 'x');
      assert.equal(pivot.position.y, top);
      assert.equal(pivot.rotation.y, 0);
      assert.equal(pivot.rotation.x, initiallyOpen ? -Math.PI / 2 : 0);
      k.setCabinetDoor(pivot, true, true);
      k.design.updateMatrixWorld(true);
      const open = new THREE.Box3().setFromObject(pivot.getObjectByName(frameName));
      assert.ok(open.max.y <= top + 0.001);
      assert.ok(open.min.x < 1905 - 180);
      k.setCabinetDoor(pivot, false, true);
      assert.equal(pivot.rotation.x, 0);
      assert.equal(pivot.rotation.y, 0);
    }
    k.setCabinetDoors(true, true);
    assert.equal(unit.upperDoor.rotation.x, -Math.PI / 2);
    assert.equal(unit.middleDoor.rotation.x, -Math.PI / 2);
    k.setCabinetDoors(false, true);
    assert.equal(unit.upperDoor.rotation.x, 0);
    assert.equal(unit.middleDoor.rotation.x, 0);
  }
});

test('extra full-depth tapered cupboard reaches the rear wall without entering the overhead structure', () => {
  const k = fixture(true), upper = k.alcoveUpperReturn;
  assert.equal(upper.top, k.alcoveDisplay.cabinets[1].height);
  assert.equal(upper.bottom, k.alcoveDisplay.cabinets[0].height);
  assert.equal(new THREE.Box3().setFromObject(upper.floor).max.y, upper.bottom);
  assert.ok(Math.abs(upper.clearHeight - 258.8) < 0.001);
  const body = new THREE.Box3().setFromObject(upper.cabinet);
  assert.ok(Math.abs(k.alcoveDisplay.niche.backX - body.max.x - 4) < 0.001);
  assert.ok(body.max.y < 2032);
  assert.equal(upper.width, 450);
  assert.equal(upper.tapered, true);
  assert.ok(Math.abs(upper.backWidth - 195.125) < 0.001);
  assert.equal(upper.depth, k.alcoveDisplay.cabinets[0].depth);
  assert.ok(Math.abs(upper.usableDepth - 389.8) < 0.001);
  upper.cabinet.traverse(mesh => {
    if (!mesh.isMesh) return;
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const point = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      assert.ok(-point.z < 2159 - 0.625 * (point.x - 1270), mesh.name + ' crosses the diagonal overhead wall');
    }
  });
  const state = k.cabinetDoors.find(d => d.pivot === upper.door);
  assert.equal(state.motion.property, 'x');
  k.setCabinetDoor(upper.door, true, true);
  assert.equal(upper.door.rotation.x, -Math.PI / 2);
  assert.equal(upper.door.rotation.y, 0);
  assert.equal(k.cabinetLighting.filter(light => light.parent === upper.cabinet).length, 1);
  assert.equal(k.microwave.upperStorageGapMm, 150);
});

test('left shallow glass cabinet covers the wall strip without changing the access opening', () => {
  const k = fixture(true), left = k.alcoveLeftReturn;
  assert.equal(left.width, 190.5);
  assert.equal(left.height, 1545.4);
  assert.ok(left.endD < 2120.9 && left.startD === 1928.4);
  const all = new THREE.Box3().setFromObject(left.cabinet);
  assert.ok(-all.min.z <= 2120.9 - 2 + 0.001);
  assert.ok(Math.abs(all.max.y - 1548.9) < 0.001);
  assert.ok(left.cabinet.getObjectByName('Left return fitted oak head closure'));
  const back = new THREE.Box3().setFromObject(left.cabinet.getObjectByName('Left return back'));
  assert.ok(Math.abs(2082.8 - back.max.x - 5) < 0.001);
  const pane = left.door.getObjectByName('Left return black-framed glass door glass pane');
  assert.equal(pane.material, k.materials.cabinetGlass);
  assert.equal(k.cabinetLighting.filter(l => l.parent === left.cabinet).length, 5);
  k.setCabinetDoor(k.pocketAccess.door, true, true);
  k.setCabinetDoor(left.door, true, true);
  assert.equal(k.pocketAccess.door.rotation.y, 0);
  assert.equal(left.door.rotation.y, -Math.PI / 2);
  k.setCabinetDoor(k.pocketAccess.door, true, true);
  assert.equal(left.door.rotation.y, 0);
});

test('left display carcass joins the microwave unit with only the operating reveal between glass fronts', () => {
  const k = fixture(true), left = k.alcoveLeftReturn, wide = k.alcoveDisplay.cabinets[0];
  const sharedSide = new THREE.Box3().setFromObject(left.cabinet.getObjectByName('Left return side ' + (left.width - 18)));
  const wideSide = new THREE.Box3().setFromObject(wide.cabinet.getObjectByName(wide.cabinet.name + ' left side'));
  assert.ok(Math.abs(sharedSide.max.z - wideSide.min.z) < 0.001);
  const leftGlass = new THREE.Box3().setFromObject(left.door.getObjectByName('Left return black-framed glass door'));
  const wideGlass = new THREE.Box3().setFromObject(wide.door.getObjectByName('Alcove cabinet 1 black-framed door'));
  assert.ok(Math.abs(wideGlass.min.z - leftGlass.max.z - 4) < 0.001);
  assert.ok(Math.abs(left.endD - 2118.9) < 0.001);
});

test('the tall glass door retracts the wide basket before opening and closes before that basket extends', () => {
  const k = fixture(true), [wide, narrow] = k.alcoveDisplay.cabinets;
  const basket = wide.baskets[0];
  k.setCabinetDrawer(basket.group, true, true);
  assert.equal(basket.group.position.z, 300);
  k.setCabinetDoor(narrow.door, true, true);
  assert.equal(basket.group.position.z, 0);
  assert.equal(wide.secondDoor.rotation.y, 0);
  assert.equal(narrow.door.rotation.y, -Math.PI / 2);
  k.setCabinetDrawer(basket.group, true, true);
  assert.equal(narrow.door.rotation.y, 0);
  assert.equal(basket.group.position.z, 300);
});

test('shallow return and preparation doors coordinate and their oriented panels clear throughout each swing', () => {
  const k = fixture(true), r = k.cookingZone.shallowReturn;
  const prep = k.cabinetDoors.find(d => d.pivot.parent === k.cookingZone.prepBase);
  k.setCabinetDoor(prep.pivot, true, true);
  k.setCabinetDoor(r.door, true, true);
  assert.equal(prep.open, false);
  assert.equal(r.door.rotation.y, Math.PI / 2);
  k.setCabinetDoor(prep.pivot, true, true);
  assert.equal(r.door.rotation.y, 0);
  const parts = root => {
    const list = [];
    root.traverse(mesh => { if (mesh.isMesh) list.push(mesh); });
    return list;
  };
  const overlaps = (a, b) => {
    const vertices = mesh => {
      mesh.geometry.computeBoundingBox();
      const { min, max } = mesh.geometry.boundingBox, points = [];
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z])
        points.push(new THREE.Vector3(x, y, z).applyMatrix4(mesh.matrixWorld));
      return points;
    };
    const av = vertices(a), bv = vertices(b);
    const axes = mesh => [0, 1, 2].map(i => new THREE.Vector3().setFromMatrixColumn(mesh.matrixWorld, i).normalize());
    const aa = axes(a), ba = axes(b);
    return [...aa, ...ba, ...aa.flatMap(x => ba.map(y => x.clone().cross(y)))].every(axis => {
      if (axis.lengthSq() < 1e-10) return true;
      axis.normalize();
      const ap = av.map(p => p.dot(axis)), bp = bv.map(p => p.dot(axis));
      return Math.max(...ap) > Math.min(...bp) + 0.15 && Math.max(...bp) > Math.min(...ap) + 0.15;
    });
  };
  for (const [pivot, angle, other] of [[r.door, Math.PI / 2, prep.pivot], [prep.pivot, prep.angle, r.door]]) {
    other.rotation.y = 0;
    for (let step = 0; step <= 12; step++) {
      pivot.rotation.y = angle * step / 12;
      k.design.updateMatrixWorld(true);
      for (const a of parts(pivot)) for (const b of parts(other))
        assert.ok(!overlaps(a, b), a.name + ' meets ' + b.name);
    }
    pivot.rotation.y = 0;
  }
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
  assert.deepEqual(bounds.getSize(new THREE.Vector3()).toArray().map(Math.round), [446, 716, 18]);
  assert.ok(Math.abs(bounds.max.x - 453) < 0.001);
  assert.equal(bounds.min.y, 1282);
  assert.equal(bounds.max.y, 1998);
  for (const x of [110, 180, 250, 400, 450]) for (const y of [1500, 1699, 1850, 1950]) {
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
    c.bottlePullout.cabinet.getObjectByName('Bottle pull-out recessed plinth'),
    c.hobBase.getObjectByName('600 mm cooking base recessed plinth'),
    c.prepBase.getObjectByName('350 mm preparation base recessed plinth'),
    c.endScribe.getObjectByName('Cooking run end scribe plinth')
  ].map(bounds);
  for (const [i, part] of pieces.entries()) {
    assert.equal(part.min.y, 0);
    assert.equal(part.max.y, 150);
    assert.equal(part.min.z, -533);
    if (i) assert.ok(Math.abs(pieces[i - 1].max.x - part.min.x) < 0.001);
  }
  const wall = bounds(c.wallSkirting.getObjectByName('Pier wall skirting'));
  assert.ok(Math.abs(pieces.at(-1).min.z - wall.max.z) < 0.001);
  const scribe = bounds(k.alcoveDisplay.cabinets[1].cabinet.getObjectByName('Alcove cabinet 2 scribe plinth'));
  assert.ok(Math.abs(wall.min.z - scribe.max.z) < 0.001);
  const fronts = k.alcoveDisplay.cabinets.map(unit =>
    bounds(unit.cabinet.getObjectByName(unit.cabinet.name + ' recessed plinth')));
  assert.ok(Math.abs(fronts[0].max.z - fronts[1].min.z) < 0.001);
  assert.ok(fronts.every(part => Math.abs(part.min.x - k.alcoveDisplay.frontX - 40) < 0.001));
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
    assert.equal(b.min.x, 957);
    assert.equal(b.max.x, 1553);
    if (i) {
      const previous = new THREE.Box3().setFromObject(drawers[i - 1].front);
      assert.equal(previous.min.y - b.max.y, 4);
    }
  }
  const organizer = new THREE.Box3().setFromObject(drawers[0].group.getObjectByName('Cutlery organizer base'));
  assert.ok(organizer.min.x > 998 && organizer.max.x < 1512);
  assert.ok(organizer.min.z > -574 && organizer.max.z < -198);
  assert.ok(drawers[0].group.getObjectByName('Protected knife-slot insert'));
  const led = k.cabinetLighting.find(l => l.parent === drawers[0].group);
  const emitter = led.light.getWorldPosition(new THREE.Vector3()), target = new THREE.Vector3(1230, 751.1, -520);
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

test('150 mm left bottle pull-out gives matching 350 mm side doors with the hob and chimney shifted together', () => {
  const k = fixture(true), c = k.cookingZone;
  assert.equal(c.bottlePullout.width, 150);
  assert.equal(c.bottlePulloutRemoved, false);
  assert.equal(k.design.getObjectByName('150 mm bottle-and-jar pull-out cabinet'), c.bottlePullout.cabinet);
  assert.equal(c.cornerReturn.getObjectByName('Corner return cubby edge cap'), undefined);
  assert.equal(c.hob.x, 955);
  assert.equal(c.hoodOutlet.x, c.hob.x + c.hob.width / 2);
  const prep = new THREE.Box3().setFromObject(c.prepBase);
  assert.equal(prep.min.x, 1555);
  assert.equal(prep.max.x, 1905);
  assert.equal(c.prepBase.getObjectByName('Tray slot left side'), undefined);
  assert.equal(k.design.getObjectByName('Open baking-tray slot and end scribe'), undefined);
  const recoveredFloor = c.prepBase.getObjectByName('350 mm preparation base floor');
  const leftFront = new THREE.Box3().setFromObject(c.blindCorner.door.getObjectByName('Blind corner oak door'));
  const prepPivot = k.cabinetDoors.find(d => d.pivot.parent === c.prepBase).pivot;
  const rightFront = new THREE.Box3().setFromObject(prepPivot.getObjectByName('350 mm preparation base oak door 1'));
  assert.ok(leftFront.getSize(new THREE.Vector3()).distanceTo(rightFront.getSize(new THREE.Vector3())) < 0.001);
  assert.equal(c.blindCorner.frontWidthMm, 350);
  const endScribe = new THREE.Box3().setFromObject(c.endScribe.getObjectByName('Cooking run end scribe'));
  assert.equal(new THREE.Box3().setFromObject(recoveredFloor).max.x, 1887);
  assert.ok(Math.abs(endScribe.min.x - prep.max.x) < 0.001);
  assert.ok(Math.abs(endScribe.max.x - 2077.8) < 0.001);
  const prepDoor = k.cabinetDoors.find(d => d.pivot.parent === c.prepBase);
  for (let angle = 0; angle <= 90; angle += 5) {
    prepDoor.pivot.rotation.y = prepDoor.angle * angle / 90;
    k.design.updateMatrixWorld(true);
    const doorBounds = new THREE.Box3().setFromObject(prepDoor.pivot);
    assert.ok(doorBounds.max.x < 2082.8, 'The widened door must clear the unchanged end wall');
    assert.ok(!doorBounds.clone().expandByScalar(-0.1).intersectsBox(endScribe.clone().expandByScalar(-0.1)),
      'The widened door must clear its wall scribe');
  }
  prepDoor.pivot.rotation.y = 0;
});

test('bottle-and-jar pull-out supports its contents and clears the carcass and hob drawers throughout travel', () => {
  const k = fixture(true), c = k.cookingZone, pullout = c.bottlePullout;
  const meshes = root => {
    const items = [];
    root.traverse(mesh => { if (mesh.isMesh) items.push(mesh); });
    return items;
  };
  const moving = meshes(pullout.group), movingSet = new Set(moving);
  const fixed = meshes(pullout.cabinet).filter(mesh => !movingSet.has(mesh));
  const bounds = mesh => new THREE.Box3().setFromObject(mesh).expandByScalar(-0.15);
  for (const mesh of moving.filter(mesh => /Stored (bottle|jar) body/.test(mesh.name))) {
    const item = new THREE.Box3().setFromObject(mesh);
    assert.ok(item.min.x > 828 && item.max.x < 932);
    assert.equal(item.min.y, mesh.name.includes('bottle') ? 190 : 492);
  }
  c.hobDrawers.forEach(drawer => k.setCabinetDrawer(drawer.group, true, true));
  for (const travel of [0, 100, 200, 300, 400]) {
    pullout.group.position.z = -travel;
    k.design.updateMatrixWorld(true);
    for (const part of moving) for (const obstacle of fixed) {
      assert.ok(!bounds(part).intersectsBox(bounds(obstacle)), part.name + ' hits ' + obstacle.name);
    }
    const all = bounds(pullout.group);
    for (const drawer of c.hobDrawers) {
      assert.ok(!all.intersectsBox(bounds(drawer.group)), 'Bottle pull-out clashes with extended hob drawers');
    }
  }
  const action = k.actions.find(a => a.id === pullout.group.name);
  action.setOpen(true, true);
  assert.equal(pullout.group.position.z, -400);
  action.setOpen(false, true);
  assert.equal(pullout.group.position.z, 0);
});

test('preparation cabinet shelves form three clear levels and their recessed lights follow only its door', () => {
  const k = fixture(true, '?cabinets=closed&prep=open'), c = k.cookingZone;
  const door = k.cabinetDoors.find(d => d.pivot.parent === c.prepBase);
  assert.ok(Math.abs(door.pivot.rotation.y - 86 * Math.PI / 180) < 0.0001);
  assert.deepEqual(Array.from(c.prepShelves, s => s.height), [380, 600]);
  const lights = k.cabinetLighting.filter(l => l.parent === c.prepBase ||
    c.prepShelves.some(s => s.group === l.parent));
  assert.equal(lights.length, 3);
  assert.ok(lights.every(l => l.light.intensity > 0 && l.recessedDepthMm === 6));
  let lowerTop = 168;
  for (const shelf of c.prepShelves) {
    const bounds = new THREE.Box3().setFromObject(shelf.group);
    assert.ok(bounds.min.x > 1523 && bounds.max.x < 1887);
    assert.ok(bounds.min.z > -565 && bounds.max.z < -23);
    assert.equal(bounds.max.y - bounds.min.y, 18);
    assert.ok(bounds.min.y - lowerTop >= 200);
    lowerTop = bounds.max.y;
  }
  assert.ok(830 - lowerTop >= 200);
  k.setCabinetDoor(door.pivot, false, true);
  assert.ok(lights.every(l => l.light.intensity === 0));
  k.setCabinetDrawer(c.hobDrawers[1].group, true, true);
  assert.ok(lights.every(l => l.light.intensity === 0));
  k.setCabinetDoor(door.pivot, true, true);
  k.cabinetLightingEnabled = false;
  k.syncCabinetLighting();
  assert.ok(lights.every(l => l.light.intensity === 0 && l.strip.material === k.materials.ledOff));
});

test('new bottle pull-out has one action and keeps the shadow-sampler allowance', () => {
  const k = fixture(true, '?cabinets=closed&pullout=open');
  assert.equal(k.actions.filter(action => action.id === k.cookingZone.bottlePullout.group.name).length, 1);
  assert.ok(k.cabinetLighting.every(light => !/Preparation cubby|Pull-out lower basket/i.test(light.strip.name)));
  const shadowMaps = k.cabinetLighting.reduce((n, l) => n + l.lights.filter(light => light.castShadow).length, 0);
  assert.ok(shadowMaps + 2 + 1 <= 16, 'Reserve daylight, wood and environment samplers');
});

test('corner coordination finishes closing the neighboring fitting before opening and cancels stale requests', async () => {
  const k = fixture(true), p = k.cookingZone.hobDrawers[1];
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
  assert.equal(p.group.position.z, -200);
  assert.equal(door.rotation.y, 0);
  k.advanceAnimations(840);
  assert.equal(await opening, true);
  assert.equal(p.group.position.z, -400);
  const reverse = k.setCabinetDoor(door, true);
  k.advanceAnimations(1050);
  assert.equal(door.rotation.y, 0);
  assert.equal(p.group.position.z, -200);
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
  assert.equal(b.frontWidthMm, 350);
  assert.equal(b.bodyWidthMm, 800);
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
  assert.ok(Math.abs(shelfBounds.max.x - 785) < 0.001);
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
