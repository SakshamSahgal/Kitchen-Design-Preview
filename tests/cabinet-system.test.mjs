import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import THREE from '../three.min.js';

const source = await readFile(new URL('../cabinet-system.js', import.meta.url), 'utf8');
const cookingSource = await readFile(new URL('../cooking-zone.js', import.meta.url), 'utf8');

function fixture(cooking = false, search = '?cabinets=closed') {
  const element = () => ({ style: {}, after() {}, getContext: () => ({
    fillRect() {}, beginPath() {}, moveTo() {}, bezierCurveTo() {}, stroke() {}
  }) });
  const api = {};
  vm.runInNewContext(source + '\n' + cookingSource, {
    window: api, THREE, URLSearchParams, location: { search },
    document: { createElement: element, getElementById: element, querySelector: element }
  });
  const studio = {
    design: new THREE.Group(),
    materials: { metal: new THREE.MeshStandardMaterial(), black: new THREE.MeshStandardMaterial(),
      stone: new THREE.MeshStandardMaterial() },
    invalidateShadows() {}, text() {}, dimension() {},
    moveTo(object, property, value) { object[property] = value; },
    registerAction(root, action) {
      root.userData.interaction = action;
      return { ...action, toggle: () => action.setOpen(!action.getOpen()) };
    },
    module(parent, info) {
      const group = new THREE.Group();
      group.name = info.name;
      group.userData.module = info;
      parent.add(group);
      return group;
    },
    box(parent, name, x, d, y, width, depth, height, material) {
      assert.ok(Math.min(width, depth, height) > 0, name);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), studio.materials[material]);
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
  api.prepareCabinetStyle(studio);
  api.buildAccessiblePocket(studio);
  api.buildLowerTriangularCabinets(studio);
  if (cooking) api.buildCookingZone(studio, {
    sinkFrontX: 426.8, sinkSlabStartD: 513, height: 900, thickness: 30
  });
  studio.design.updateMatrixWorld(true);
  return studio;
}

test('all three glass doors have a genuinely open oak frame and a clear 6 mm pane', () => {
  const k = fixture();
  for (const pivot of [...k.triangularCabinets.map(c => c.door), k.pocketAccess.door]) {
    const panes = [];
    pivot.traverse(mesh => { if (mesh.material === k.materials.cabinetGlass) panes.push(mesh); });
    assert.equal(panes.length, 1);
    const pane = panes[0], bounds = new THREE.Box3().setFromObject(pane);
    assert.equal(bounds.getSize(new THREE.Vector3()).z, 6);
    assert.ok(pane.material.transparent && pane.material.opacity < 0.3);
    assert.equal(pane.castShadow, false);
    const center = bounds.getCenter(new THREE.Vector3());
    const hits = new THREE.Raycaster(center.clone().add(new THREE.Vector3(0, 0, 100)),
      new THREE.Vector3(0, 0, -1)).intersectObjects(pivot.children, true);
    assert.ok(hits.length > 0);
    assert.ok(hits.every(hit => hit.object === pane), 'An opaque panel blocks the glass opening');
  }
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

test('closed glass displays remain illuminated, without changing opaque-door sensors or the master switch', () => {
  const k = fixture();
  k.setCabinetDoors(false, true);
  assert.ok(k.cabinetLighting.every(l => l.lights.every(s => s.intensity > 0)));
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

test('hob has a real stone cutout and the hood clears the actual pan supports', () => {
  const { cookingZone: c } = fixture(true);
  const sections = c.worktop.children.filter(o => o.name.startsWith('Cooking worktop'));
  const ray = new THREE.Raycaster(new THREE.Vector3(1055, 1100, -320), new THREE.Vector3(0, -1, 0));
  assert.equal(ray.intersectObjects(sections, true).length, 0, 'Stone closes the hob cutout');
  const canopy = new THREE.Box3().setFromObject(c.worktop.getObjectByName('Hood filter underside'));
  const supports = new THREE.Box3().setFromObject(c.worktop.getObjectByName('Pan support 1 crossbar'));
  const flue = new THREE.Box3().setFromObject(c.worktop.getObjectByName('Hood flue placeholder - outlet unconfirmed'));
  assert.equal(canopy.min.y - supports.max.y, 750);
  assert.ok(flue.max.y < 2032);
});

test('oak corner return closes the visible gap up to the slab and joins the recessed plinth', () => {
  const k = fixture(true), c = k.cookingZone;
  const face = c.cornerReturn.getObjectByName('Corner return oak face');
  const bounds = new THREE.Box3().setFromObject(face);
  assert.ok(Math.abs(bounds.min.x - 416.8) < 0.001);
  assert.ok(Math.abs(bounds.max.x - 605) < 0.001);
  assert.equal(bounds.max.y, c.height - c.thickness);
  assert.equal(bounds.min.y, 150);
  const ray = new THREE.Raycaster(new THREE.Vector3(500, 500, -1000), new THREE.Vector3(0, 0, 1));
  assert.equal(ray.intersectObjects(c.cornerReturn.children, true)[0]?.object, face);
  const plinth = new THREE.Box3().setFromObject(c.cornerReturn.getObjectByName('Corner return continuous plinth'));
  const cubbyPlinth = new THREE.Box3().setFromObject(c.prepCubby.getObjectByName('Preparation cubby plinth'));
  assert.equal(plinth.max.y, bounds.min.y);
  assert.ok(Math.abs(plinth.max.x - cubbyPlinth.min.x) < 0.001);
  assert.equal(plinth.min.z, cubbyPlinth.min.z);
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
