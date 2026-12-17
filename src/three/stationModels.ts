import * as THREE from 'three';
import type { StationSpec } from '../data/operationsData';
import { createStationPlateTexture } from './proceduralTextures';

export interface StationModuleHandle {
  stationId: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  beaconRingMat: THREE.MeshStandardMaterial;
  anchorLocal: THREE.Vector3;
  animatedParts: THREE.Object3D[];
  baseLocalPos: THREE.Vector3;
}

export interface SharedStationMaterials {
  darkSteel: THREE.MeshStandardMaterial;
  brushedAluminum: THREE.MeshPhysicalMaterial;
  rubberTrim: THREE.MeshStandardMaterial;
  amberCore: THREE.MeshStandardMaterial;
  tealCore: THREE.MeshStandardMaterial;
}

function createOctagonalPedestalGeometry(radius: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const sides = 8;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function buildStationModule(
  spec: StationSpec,
  mats: SharedStationMaterials,
  maxAnisotropy: number,
  enableShadows: boolean,
): StationModuleHandle {
  const group = new THREE.Group();
  group.name = `station-${spec.id}`;

  const isAmber = spec.accent === 'amber';
  const accentColor = isAmber ? 0xf59e0b : 0x14b8a6;

  // Dedicated emissive ring material per station so selection highlights independently
  const beaconRingMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.0,
    roughness: 0.25,
    metalness: 0.3,
  });

  // 1. Primary Base Pedestal (beveled octagonal steel plinth, bottom-centered at y=0)
  const pedestalGeo = createOctagonalPedestalGeometry(0.76, 0.26);
  const pedestalMesh = new THREE.Mesh(pedestalGeo, mats.darkSteel);
  pedestalMesh.position.y = 0.04;
  pedestalMesh.castShadow = enableShadows;
  pedestalMesh.receiveShadow = enableShadows;
  group.add(pedestalMesh);

  // 2. Rubber Shock Gasket Collar
  const gasketGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.07, 16);
  const gasketMesh = new THREE.Mesh(gasketGeo, mats.rubberTrim);
  gasketMesh.position.y = 0.34;
  group.add(gasketMesh);

  // 3. Glowing Status Ring
  const ringGeo = new THREE.TorusGeometry(0.64, 0.032, 12, 32);
  ringGeo.rotateX(Math.PI / 2);
  const ringMesh = new THREE.Mesh(ringGeo, beaconRingMat);
  ringMesh.position.y = 0.39;
  group.add(ringMesh);

  // 4. Upper Brushed Deck Plate
  const topDeckGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.1, 8);
  const topDeckMesh = new THREE.Mesh(topDeckGeo, mats.brushedAluminum);
  topDeckMesh.position.y = 0.44;
  topDeckMesh.castShadow = enableShadows;
  group.add(topDeckMesh);

  // 5. Front Engraved Nameplate facing outward (+Z local)
  const plateTex = createStationPlateTexture(spec.numero, spec.nomeCurto, spec.accent, maxAnisotropy);
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.38,
    metalness: 0.45,
  });
  const plateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.04), plateMat);
  plateMesh.position.set(0, 0.2, 0.73);
  plateMesh.rotation.x = -0.22;
  group.add(plateMesh);

  // Animated sub-parts list
  const animatedParts: THREE.Object3D[] = [];
  const coreMat = isAmber ? mats.amberCore : mats.tealCore;

  // 6+. Station-specific multi-part procedural assembly (6-10 parts total)
  if (spec.id === 'micro-saas') {
    // Micro SaaS 24h: Server tower blades + parabolic transmitter + conduit
    for (let i = -1; i <= 1; i += 2) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.44), mats.darkSteel);
      blade.position.set(i * 0.2, 0.92, -0.05);
      blade.castShadow = enableShadows;
      group.add(blade);

      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.64, 0.04), beaconRingMat);
      ledBar.position.set(i * 0.2, 0.92, 0.19);
      group.add(ledBar);
    }
    const coreBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 16), mats.brushedAluminum);
    coreBridge.rotation.z = Math.PI / 2;
    coreBridge.position.set(0, 1.08, -0.05);
    group.add(coreBridge);

    // Spinning telemetry dish
    const dishGroup = new THREE.Group();
    dishGroup.position.set(0, 1.44, -0.05);
    const dishPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.18, 0.04),
      new THREE.Vector2(0.28, 0.14),
    ];
    const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPoints, 20), mats.brushedAluminum);
    dish.rotation.x = Math.PI / 4;
    dishGroup.add(dish);
    const emitterTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), coreMat);
    emitterTip.position.set(0, 0.12, 0.12);
    dishGroup.add(emitterTip);
    group.add(dishGroup);
    animatedParts.push(dishGroup);
  } else if (spec.id === 'achadinhos') {
    // Achadinhos: POV Camera Mast + Optical Lens + Twin Affiliate Relay Antennas
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.72, 12), mats.darkSteel);
    mast.position.set(0, 0.85, -0.08);
    mast.castShadow = enableShadows;
    group.add(mast);

    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.36), mats.brushedAluminum);
    camBody.position.set(0, 1.24, 0.04);
    camBody.castShadow = enableShadows;
    group.add(camBody);

    const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 20), mats.darkSteel);
    lensBarrel.rotation.x = Math.PI / 2;
    lensBarrel.position.set(0, 1.24, 0.28);
    group.add(lensBarrel);

    const lensGlow = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 24), beaconRingMat);
    lensGlow.position.set(0, 1.24, 0.4);
    group.add(lensGlow);

    // Rotating dual scanner arm
    const scannerArm = new THREE.Group();
    scannerArm.position.set(0, 1.48, 0.04);
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.06), mats.darkSteel);
    scannerArm.add(crossBar);
    for (const sx of [-0.28, 0.28]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.24, 10), coreMat);
      ant.position.set(sx, 0.12, 0);
      scannerArm.add(ant);
    }
    group.add(scannerArm);
    animatedParts.push(scannerArm);
  } else if (spec.id === 'novelinhas-flix') {
    // Novelinhas Flix: Twin Cinema Reel Drums + Stage Projector Housing
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.36), mats.darkSteel);
    housing.position.set(0, 0.72, 0);
    housing.castShadow = enableShadows;
    group.add(housing);

    const lensCone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.26, 16), mats.brushedAluminum);
    lensCone.rotation.x = Math.PI / 2;
    lensCone.position.set(0, 0.74, 0.28);
    group.add(lensCone);

    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), beaconRingMat);
    lamp.position.set(0, 0.74, 0.415);
    group.add(lamp);

    for (const rx of [-0.22, 0.22]) {
      const reelGroup = new THREE.Group();
      reelGroup.position.set(rx, 1.18, -0.02);
      const reelRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 20), mats.brushedAluminum);
      reelRim.rotation.z = Math.PI / 2;
      reelGroup.add(reelRim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12), coreMat);
      hub.rotation.z = Math.PI / 2;
      reelGroup.add(hub);
      group.add(reelGroup);
      animatedParts.push(reelGroup);
    }
  } else if (spec.id === 'ja-ouviu-essa') {
    // Já Ouviu Essa?: 3 Staggered Acoustic Resonator Pipes (3 vídeos/dia) + Condenser Dome
    const pipeSpecs = [
      { x: -0.26, h: 0.68, z: -0.08 },
      { x: 0, h: 0.96, z: -0.14 },
      { x: 0.26, h: 0.78, z: -0.08 },
    ];
    for (const p of pipeSpecs) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, p.h, 16), mats.brushedAluminum);
      pipe.position.set(p.x, 0.49 + p.h / 2, p.z);
      pipe.castShadow = enableShadows;
      group.add(pipe);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.08, 16), coreMat);
      cap.position.set(p.x, 0.49 + p.h + 0.04, p.z);
      group.add(cap);
    }

    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.28), mats.darkSteel);
    consoleBox.position.set(0, 0.61, 0.18);
    group.add(consoleBox);

    // Oscillating top beacon rotor
    const rotor = new THREE.Group();
    rotor.position.set(0, 1.58, -0.14);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.06), beaconRingMat);
    rotor.add(bar);
    group.add(rotor);
    animatedParts.push(rotor);
  } else if (spec.id === 'fabrica-impossivel') {
    // Fábrica Impossível: Dual Hydraulic Press Columns + Interlocking Gear + Piston Core
    for (const cx of [-0.32, 0.32]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.94, 0.18), mats.darkSteel);
      col.position.set(cx, 0.96, 0);
      col.castShadow = enableShadows;
      group.add(col);
    }
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.26), mats.brushedAluminum);
    headerBeam.position.set(0, 1.44, 0);
    headerBeam.castShadow = enableShadows;
    group.add(headerBeam);

    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 16), coreMat);
    piston.position.set(0, 1.12, 0);
    group.add(piston);

    // Rotating precision gear front
    const gearGroup = new THREE.Group();
    gearGroup.position.set(0, 0.78, 0.18);
    const gearWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), mats.brushedAluminum);
    gearWheel.rotation.x = Math.PI / 2;
    gearGroup.add(gearWheel);
    const gearHub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.11, 12), beaconRingMat);
    gearHub.rotation.x = Math.PI / 2;
    gearGroup.add(gearHub);
    group.add(gearGroup);
    animatedParts.push(gearGroup);
  } else {
    // Contagem Pixel: Stepped Voxel City Skyline + Council Dome (20 moradores / eleição)
    const buildings = [
      { x: -0.26, z: -0.14, w: 0.18, h: 0.46, d: 0.18 },
      { x: 0.26, z: -0.12, w: 0.18, h: 0.56, d: 0.18 },
      { x: -0.22, z: 0.16, w: 0.16, h: 0.34, d: 0.16 },
      { x: 0.22, z: 0.16, w: 0.16, h: 0.42, d: 0.16 },
    ];
    for (const b of buildings) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mats.darkSteel);
      tower.position.set(b.x, 0.49 + b.h / 2, b.z);
      tower.castShadow = enableShadows;
      group.add(tower);

      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.02, 0.05, b.d + 0.02), mats.brushedAluminum);
      roofCap.position.set(b.x, 0.49 + b.h + 0.025, b.z);
      group.add(roofCap);
    }

    // Central Council Hall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.28), mats.brushedAluminum);
    hall.position.set(0, 0.85, 0);
    hall.castShadow = enableShadows;
    group.add(hall);

    const councilDome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), coreMat);
    councilDome.position.set(0, 1.21, 0);
    group.add(councilDome);

    // Orbiting pixel satellite cube
    const satOrbit = new THREE.Group();
    satOrbit.position.set(0, 1.44, 0);
    const satCube = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), beaconRingMat);
    satCube.position.set(0.26, 0, 0);
    satOrbit.add(satCube);
    group.add(satOrbit);
    animatedParts.push(satOrbit);
  }

  // Simplified invisible collision proxy mesh for instant raycasting on Layer 1
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 1.75, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 0.88;
  hitMesh.layers.set(1);
  hitMesh.userData.stationId = spec.id;
  group.add(hitMesh);

  return {
    stationId: spec.id,
    group,
    hitMesh,
    beaconRingMat,
    anchorLocal: new THREE.Vector3(0, 1.88, 0),
    animatedParts,
    baseLocalPos: new THREE.Vector3(),
  };
}
