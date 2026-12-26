import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom' });
after(() => server.close());
const { buildCapture, colorScanGeometry, localCapture } = await server.ssrLoadModule('/demos/local-capture.ts');
const fixture = {
  transform: { worldToRoom: [1,0,0,0, 0,1,0,0, 0,0,1,0, -10,2,-4,1] },
  polygon: [[-2,-1.5],[-2,1.5],[2,1.5],[2,-1.5]],
  walls: [{ index: 0, origin: [-2,0,-1.5], u: [1,0,0], n: [0,0,1], length: 4, height: 2.4,
    openings: [{ kind: 'door', u0: 0.2, u1: 1.1, v0: 0, v1: 2.1 }] }],
  objects: [{ category: 'bed', center: [0,0.3,0], size: [1,0.6,2], rotY: Math.PI / 2 }],
  photos: [
    { file: 'photos/0038.jpg', position: [0,1.5,0], forward: [0,0,-1], up: [0,1,0], fovY: 60, aspect: 0.75 },
    { file: 'photos/0002.jpg', position: [1,1.5,0], forward: [-1,0,0], up: [0,1,0], fovY: 55, aspect: 0.75 },
  ],
};

test('baseline preserves measured walls, openings, rotated object bounds and floor', () => {
  const original = structuredClone(fixture);
  const room = buildCapture(fixture, '/data/captures/example', 'example');
  assert.equal(room.wallTop, 2.4);
  assert.equal(room.walls[0].def.openings[0].u0, 0.2);
  assert.equal(room.walls[0].def.openings[0].v0, 0);
  assert.equal(room.walkable(0, 0), true);
  assert.equal(room.walkable(3, 0), false);
  assert.equal(room.walkable(...[room.camera.walk[0], room.camera.walk[2]]), true);
  const bed = room.group.getObjectByName('bed-1');
  assert.ok(bed);
  const bounds = new THREE.Box3().setFromObject(bed);
  const size = bounds.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.x - 2) < 1e-6);
  assert.ok(Math.abs(size.y - 0.6) < 1e-6);
  assert.ok(Math.abs(size.z - 1) < 1e-6);
  assert.equal(bed.userData.physics.type, 'static');
  assert.deepEqual(fixture, original);
});

test('prepared photo URLs use converted array order and preserve poses', () => {
  const room = buildCapture(fixture, '/data/captures/example', 'example');
  assert.deepEqual(room.photos.map(p => p.url), ['/data/captures/example/photos/0000.jpg', '/data/captures/example/photos/0001.jpg']);
  for (let i = 0; i < fixture.photos.length; i++) {
    for (const key of ['position', 'forward', 'up', 'fovY', 'aspect']) assert.deepEqual(room.photos[i][key], fixture.photos[i][key]);
  }
});

test('plan openings and objects retain the XYZ coordinates used by the layout renderer', () => {
  const { layout } = buildCapture(fixture, '/data/captures/example', 'example');
  for (const wall of layout.walls) {
    for (const opening of wall.openings) {
      assert.ok(Number.isFinite(wall.a[1] + wall.u[2] * opening.u0));
      assert.ok(Number.isFinite(wall.a[1] + wall.u[2] * opening.u1));
    }
  }
  for (const object of layout.objects) assert.ok(Number.isFinite(object.center[2]));
});

test('scan applies room transform and converts cached sRGB colors exactly once', () => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([11,-2,5], 3));
  colorScanGeometry(geometry, new Uint8Array([128,255,0]), fixture.transform.worldToRoom);
  assert.deepEqual(Array.from(geometry.attributes.position.array), [1,0,1]);
  assert.ok(Math.abs(geometry.attributes.color.getX(0) - 0.21586) < 0.00001);
  assert.equal(geometry.attributes.color.getY(0), 1);
  assert.throws(() => colorScanGeometry(geometry, new Uint8Array([0]), fixture.transform.worldToRoom), /colors.*vertices/i);
});

test('missing private capture has an actionable error', async () => {
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('', { status: 404 });
  try {
    await assert.rejects(localCapture('example', 'Example').build(), /data\/captures\/example/);
  } finally { globalThis.fetch = oldFetch; }
});

test('both bedrooms are registered as separate selectable rooms', async () => {
  const { ROOMS } = await server.ssrLoadModule('/demos/index.ts');
  for (const id of ['luke-bedroom', 'logan-bedroom']) assert.ok(ROOMS.some(room => room.id === id), id);
  assert.equal(new Set(ROOMS.map(room => room.id)).size, ROOMS.length);
});
