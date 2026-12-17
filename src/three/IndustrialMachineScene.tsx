import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ESTACOES_OPERACIONAIS,
  PIPELINE_GERAL,
  type PipelineStageId,
  type StationStatus,
} from '../data/operationsData';
import {
  createBrushedSteelTexture,
  createCargoCrateTexture,
  createContactShadowTexture,
  createConveyorBeltTexture,
} from './proceduralTextures';
import {
  buildStationModule,
  type SharedStationMaterials,
  type StationModuleHandle,
} from './stationModels';

interface IndustrialMachineSceneProps {
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
  activePipelineStage: PipelineStageId | null;
  stationStatuses: Record<string, StationStatus>;
  conveyorRunning: boolean;
  resetSignal: number;
  hudHidden: boolean;
}

// Reusable math objects outside animation loop (zero GC)
const _vec3 = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createChamferedDeckGeometry(
  halfW: number,
  halfD: number,
  chamfer: number,
  height: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-halfW + chamfer, -halfD);
  shape.lineTo(halfW - chamfer, -halfD);
  shape.lineTo(halfW, -halfD + chamfer);
  shape.lineTo(halfW, halfD - chamfer);
  shape.lineTo(halfW - chamfer, halfD);
  shape.lineTo(-halfW + chamfer, halfD);
  shape.lineTo(-halfW, halfD - chamfer);
  shape.lineTo(-halfW, -halfD + chamfer);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function IndustrialMachineScene({
  selectedStationId,
  onSelectStation,
  activePipelineStage,
  stationStatuses,
  conveyorRunning,
  resetSignal,
  hudHidden,
}: IndustrialMachineSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [contextLost, setContextLost] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Latest props in refs so the WebGL loop never restarts on UI updates
  const selectedRef = useRef<string | null>(selectedStationId);
  const onSelectRef = useRef(onSelectStation);
  const pipelineStageRef = useRef<PipelineStageId | null>(activePipelineStage);
  const statusesRef = useRef(stationStatuses);
  const runningRef = useRef(conveyorRunning);
  const hoveredRef = useRef<string | null>(null);

  selectedRef.current = selectedStationId;
  onSelectRef.current = onSelectStation;
  pipelineStageRef.current = activePipelineStage;
  statusesRef.current = stationStatuses;
  runningRef.current = conveyorRunning;

  // Imperative targets controlled by React prop changes
  const turntableTargetYawRef = useRef<number>(0);
  const cameraPitchTargetRef = useRef<number>(0.64);
  const cameraDistTargetRef = useRef<number>(11.8);
  const cameraOffsetXRef = useRef<number>(0);

  // Rotate turntable toward newly selected station
  useEffect(() => {
    if (!selectedStationId) return;
    const idx = ESTACOES_OPERACIONAIS.findIndex((s) => s.id === selectedStationId);
    if (idx === -1) return;
    const stationAngle = (idx / ESTACOES_OPERACIONAIS.length) * Math.PI * 2;
    // We want stationAngle + turntableYaw === 0 (front facing camera at +Z)
    const desiredYaw = -stationAngle;
    turntableTargetYawRef.current =
      turntableTargetYawRef.current + shortestAngleDiff(turntableTargetYawRef.current, desiredYaw);
  }, [selectedStationId]);

  // Reset camera & turntable when requested
  useEffect(() => {
    if (resetSignal === 0) return;
    turntableTargetYawRef.current = 0;
    cameraPitchTargetRef.current = 0.64;
    cameraDistTargetRef.current = window.innerWidth < 768 ? 14.5 : 11.8;
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnsupported(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    if (width < 768) {
      cameraDistTargetRef.current = 14.8;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b0e);
    scene.fog = new THREE.FogExp2(0x070b0e, 0.028);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);

    // Mandatory studio environment reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting Rig (warm amber key + cool teal fill + crisp rim)
    const hemiLight = new THREE.HemisphereLight(0x94d2bd, 0x0f172a, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdca8, 2.1);
    keyLight.position.set(7, 11, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 30;
    const d = 8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 1.35);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Procedural Textures
    const steelTex = createBrushedSteelTexture(maxAnisotropy);
    const beltTex = createConveyorBeltTexture(maxAnisotropy);
    const amberCrateTex = createCargoCrateTexture('amber', maxAnisotropy);
    const tealCrateTex = createCargoCrateTexture('teal', maxAnisotropy);
    const contactShadowTex = createContactShadowTexture();

    // Shared PBR Materials
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x26313d,
      map: steelTex,
      metalness: 0.78,
      roughness: 0.36,
    });

    const brushedAlumMat = new THREE.MeshPhysicalMaterial({
      color: 0x7c8b99,
      metalness: 0.92,
      roughness: 0.2,
      anisotropy: 0.75,
    });

    const rubberTrimMat = new THREE.MeshStandardMaterial({
      color: 0x101418,
      metalness: 0.12,
      roughness: 0.85,
    });

    const amberCoreMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
      metalness: 0.3,
      roughness: 0.28,
    });

    const tealCoreMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0d9488,
      emissiveIntensity: 0.75,
      metalness: 0.3,
      roughness: 0.28,
    });

    const sharedMats: SharedStationMaterials = {
      darkSteel: darkSteelMat,
      brushedAluminum: brushedAlumMat,
      rubberTrim: rubberTrimMat,
      amberCore: amberCoreMat,
      tealCore: tealCoreMat,
    };

    const machineRoot = new THREE.Group();
    scene.add(machineRoot);

    // 1. Ground Studio Floor & Contact Shadow Plane
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x080c10,
      roughness: 0.85,
      metalness: 0.15,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(28, 48), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.52;
    floorMesh.receiveShadow = !isSoftwareGl;
    machineRoot.add(floorMesh);

    const contactShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(16.5, 14.5),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.8,
      }),
    );
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.y = -0.49;
    machineRoot.add(contactShadowPlane);

    // 2. Heavy Metallic Base Plate (Placa Metálica Principal)
    const baseDeckGeo = createChamferedDeckGeometry(5.6, 4.9, 0.9, 0.34);
    const baseDeckMesh = new THREE.Mesh(baseDeckGeo, darkSteelMat);
    baseDeckMesh.position.y = -0.34;
    baseDeckMesh.receiveShadow = !isSoftwareGl;
    baseDeckMesh.castShadow = !isSoftwareGl;
    machineRoot.add(baseDeckMesh);

    // Four Corner Hydraulic Mounting Pads
    const footPositions = [
      [-4.9, -4.2],
      [4.9, -4.2],
      [-4.9, 4.2],
      [4.9, 4.2],
    ];
    for (const [fx, fz] of footPositions) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.22, 16), rubberTrimMat);
      pad.position.set(fx, -0.4, fz);
      machineRoot.add(pad);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.12, 8), brushedAlumMat);
      collar.position.set(fx, -0.26, fz);
      machineRoot.add(collar);
    }

    // Perimeter Bolt Fasteners (InstancedMesh)
    const boltGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.08, 6);
    const boltCount = 24;
    const boltInst = new THREE.InstancedMesh(boltGeo, brushedAlumMat, boltCount);
    for (let i = 0; i < boltCount; i++) {
      const angle = (i / boltCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(angle) * 4.7, 0.04, Math.sin(angle) * 4.4);
      _dummy.rotation.set(0, angle, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      boltInst.setMatrixAt(i, _dummy.matrix);
    }
    boltInst.instanceMatrix.needsUpdate = true;
    boltInst.computeBoundingSphere();
    machineRoot.add(boltInst);

    // Recessed Amber & Teal Perimeter Trim Strips on Metallic Plate
    const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.04, 0.08), amberCoreMat);
    frontStrip.position.set(0, 0.03, 4.65);
    machineRoot.add(frontStrip);

    const backStrip = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.04, 0.08), tealCoreMat);
    backStrip.position.set(0, 0.03, -4.65);
    machineRoot.add(backStrip);

    // 3. Rotary Turntable Ring (Base giratória com 6 estações clicáveis)
    const turntableGroup = new THREE.Group();
    turntableGroup.position.y = 0.04;
    machineRoot.add(turntableGroup);

    const turntableRadius = 3.55;
    const ringTrackGeo = new THREE.RingGeometry(2.65, 4.45, 64);
    ringTrackGeo.rotateX(-Math.PI / 2);
    const ringTrackMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(4.42, 4.5, 0.16, 48),
      darkSteelMat,
    );
    ringTrackMesh.position.y = 0.08;
    ringTrackMesh.receiveShadow = !isSoftwareGl;
    turntableGroup.add(ringTrackMesh);

    // Inner recessed core plate around conveyor
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0x0f161d,
      metalness: 0.6,
      roughness: 0.55,
    });
    const innerHub = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.62, 0.18, 40), innerRingMat);
    innerHub.position.y = 0.08;
    turntableGroup.add(innerHub);

    // Outer Turntable Gear Teeth (InstancedMesh - 48 teeth)
    const toothCount = 48;
    const toothGeo = new THREE.BoxGeometry(0.18, 0.12, 0.24);
    const teethInst = new THREE.InstancedMesh(toothGeo, brushedAlumMat, toothCount);
    for (let i = 0; i < toothCount; i++) {
      const a = (i / toothCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(a) * 4.5, 0.08, Math.sin(a) * 4.5);
      _dummy.rotation.set(0, -a + Math.PI / 2, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      teethInst.setMatrixAt(i, _dummy.matrix);
    }
    teethInst.instanceMatrix.needsUpdate = true;
    teethInst.computeBoundingSphere();
    turntableGroup.add(teethInst);

    // 4. Mount the 6 Clickable Procedural Stations on the Turntable
    const stationHandles: StationModuleHandle[] = [];
    const clickableProxies: THREE.Object3D[] = [];

    ESTACOES_OPERACIONAIS.forEach((spec, idx) => {
      const angle = (idx / ESTACOES_OPERACIONAIS.length) * Math.PI * 2;
      const handle = buildStationModule(spec, sharedMats, maxAnisotropy, !isSoftwareGl);
      const sx = Math.sin(angle) * turntableRadius;
      const sz = Math.cos(angle) * turntableRadius;
      handle.group.position.set(sx, 0.16, sz);
      handle.group.rotation.y = angle;
      handle.baseLocalPos.set(sx, 0.16, sz);

      turntableGroup.add(handle.group);
      stationHandles.push(handle);
      clickableProxies.push(handle.hitMesh);
    });

    // 5. Central Conveyor Belt with Moving Cargo (Esteira com Cargas)
    const conveyorGroup = new THREE.Group();
    conveyorGroup.position.y = 0.24;
    machineRoot.add(conveyorGroup);

    const beltLength = 10.2;
    const beltWidth = 1.24;

    // Conveyor Support Stanchions on ends
    for (const sx of [-4.6, -2.3, 2.3, 4.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 1.38), darkSteelMat);
      leg.position.set(sx, 0.12, 0);
      leg.castShadow = !isSoftwareGl;
      conveyorGroup.add(leg);
    }

    // Conveyor Side Chassis Rails
    for (const sz of [-0.68, 0.68]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(beltLength + 0.2, 0.24, 0.1), brushedAlumMat);
      rail.position.set(0, 0.36, sz);
      rail.castShadow = !isSoftwareGl;
      conveyorGroup.add(rail);
    }

    // Belt Surface with Animated Procedural Chevron Texture
    const beltMat = new THREE.MeshStandardMaterial({
      map: beltTex,
      roughness: 0.72,
      metalness: 0.15,
    });
    const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(beltLength, 0.08, beltWidth), beltMat);
    beltMesh.position.set(0, 0.36, 0);
    beltMesh.receiveShadow = !isSoftwareGl;
    conveyorGroup.add(beltMesh);

    // End Tension Drums & 12 Drive Rollers
    const rollers: THREE.Mesh[] = [];
    const rollerGeo = new THREE.CylinderGeometry(0.11, 0.11, beltWidth + 0.14, 14);
    rollerGeo.rotateX(Math.PI / 2);
    for (let i = 0; i <= 12; i++) {
      const rx = -beltLength / 2 + (i / 12) * beltLength;
      const roller = new THREE.Mesh(rollerGeo, brushedAlumMat);
      roller.position.set(rx, 0.29, 0);
      conveyorGroup.add(roller);
      rollers.push(roller);
    }

    // 6 Overhead Pipeline Gantry Arches (Conteúdo → Post → Comentário → Lead → Checkout → Venda)
    const gantryMats: Record<PipelineStageId, THREE.MeshStandardMaterial> = {} as Record<
      PipelineStageId,
      THREE.MeshStandardMaterial
    >;

    PIPELINE_GERAL.forEach((stage, idx) => {
      const gx = -3.9 + (idx / (PIPELINE_GERAL.length - 1)) * 7.8;
      const gantry = new THREE.Group();
      gantry.position.set(gx, 0.42, 0);

      for (const gz of [-0.74, 0.74]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.88, 0.09), darkSteelMat);
        post.position.set(0, 0.44, gz);
        gantry.add(post);
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.56), brushedAlumMat);
      cross.position.set(0, 0.88, 0);
      gantry.add(cross);

      const indicatorMat = new THREE.MeshStandardMaterial({
        color: idx % 2 === 0 ? 0xf59e0b : 0x14b8a6,
        emissive: idx % 2 === 0 ? 0xf59e0b : 0x14b8a6,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.2,
      });
      gantryMats[stage.id] = indicatorMat;

      const scannerBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.24), indicatorMat);
      scannerBar.position.set(0, 0.8, 0);
      gantry.add(scannerBar);

      conveyorGroup.add(gantry);
    });

    // 6 Moving Cargo Pods along the Conveyor Belt (Cargas)
    const cargoCount = 6;
    const cargoPods: { group: THREE.Group; phase: number }[] = [];
    const amberCrateMat = new THREE.MeshStandardMaterial({
      map: amberCrateTex,
      roughness: 0.42,
      metalness: 0.35,
    });
    const tealCrateMat = new THREE.MeshStandardMaterial({
      map: tealCrateTex,
      roughness: 0.42,
      metalness: 0.35,
    });

    for (let i = 0; i < cargoCount; i++) {
      const pod = new THREE.Group();
      const isAmber = i % 2 === 0;

      // 1. Pallet base
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.62), rubberTrimMat);
      pallet.position.y = 0.035;
      pod.add(pallet);

      // 2. Cargo container hull
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.36, 0.52),
        isAmber ? amberCrateMat : tealCrateMat,
      );
      hull.position.y = 0.25;
      hull.castShadow = !isSoftwareGl;
      pod.add(hull);

      // 3. Brushed top cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), brushedAlumMat);
      cap.position.y = 0.46;
      pod.add(cap);

      // 4. Status beacon strip
      const beacon = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.04, 0.18),
        isAmber ? amberCoreMat : tealCoreMat,
      );
      beacon.position.y = 0.51;
      pod.add(beacon);

      pod.position.set(0, 0.4, 0);
      conveyorGroup.add(pod);
      cargoPods.push({ group: pod, phase: i / cargoCount });
    }

    // Pointer Drag & Click Interaction (Spin turntable + Orbit pitch + Click station)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();

    let isDragging = false;
    let dragDistance = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragDistance = 0;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        dragDistance += Math.hypot(dx, dy);
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        // Rotate turntable carousel with horizontal drag
        turntableTargetYawRef.current += dx * 0.0085;
        // Tilt camera pitch gently with vertical drag
        cameraPitchTargetRef.current = THREE.MathUtils.clamp(
          cameraPitchTargetRef.current + dy * 0.005,
          0.35,
          1.08,
        );
        return;
      }

      // Throttled hover raycast (20fps max)
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableProxies, false);
      const hitId = hits.length > 0 ? (hits[0].object.userData.stationId as string) : null;
      if (hitId !== hoveredRef.current) {
        hoveredRef.current = hitId;
        setHoveredId(hitId);
      }
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }

      // Click threshold < 7px triggers station selection
      if (dragDistance < 7) {
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(clickableProxies, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.stationId as string;
          if (hitId) {
            onSelectRef.current(hitId);
          }
        }
      }
      renderer.domElement.style.cursor = hoveredRef.current ? 'pointer' : 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraDistTargetRef.current = THREE.MathUtils.clamp(
        cameraDistTargetRef.current + e.deltaY * 0.008,
        7.8,
        16.8,
      );
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    // Resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Pre-warm shaders when hardware WebGL
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation loop with software-WebGL pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let currentYaw = turntableTargetYawRef.current;
    let currentPitch = cameraPitchTargetRef.current;
    let currentDist = cameraDistTargetRef.current;
    let currentCamOffsetX = 0;
    let conveyorProgress = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const elapsed = now * 0.001;

      // Smooth exponential damping for turntable rotation and camera
      currentYaw = THREE.MathUtils.damp(currentYaw, turntableTargetYawRef.current, 7, delta);
      currentPitch = THREE.MathUtils.damp(currentPitch, cameraPitchTargetRef.current, 7, delta);
      currentDist = THREE.MathUtils.damp(currentDist, cameraDistTargetRef.current, 7, delta);

      // Gently shift camera framing left on desktop when lateral drawer is open so machine stays centered in visible area
      const isDesktopDrawerOpen = selectedRef.current !== null && container!.clientWidth >= 768;
      cameraOffsetXRef.current = isDesktopDrawerOpen ? 1.45 : 0;
      currentCamOffsetX = THREE.MathUtils.damp(currentCamOffsetX, cameraOffsetXRef.current, 6, delta);

      turntableGroup.rotation.y = currentYaw;

      const camY = Math.sin(currentPitch) * currentDist + 0.8;
      const camZ = Math.cos(currentPitch) * currentDist;
      camera.position.set(currentCamOffsetX, camY, camZ);
      camera.lookAt(currentCamOffsetX, 0.65, 0);

      // Animate Conveyor Belt, Rollers & Moving Cargo Pods
      if (runningRef.current) {
        beltTex.offset.x -= delta * 0.42;
        conveyorProgress = (conveyorProgress + delta * 0.075) % 1;
        for (const roller of rollers) {
          roller.rotation.z -= delta * 3.2;
        }
      }

      for (const pod of cargoPods) {
        const t = (pod.phase + conveyorProgress) % 1;
        const x = THREE.MathUtils.lerp(-beltLength / 2 + 0.45, beltLength / 2 - 0.45, t);
        pod.group.position.x = x;
        // Fade/scale smoothly at belt entry & exit
        const edgeFade = Math.min(Math.min(t * 10, (1 - t) * 10), 1);
        pod.group.scale.setScalar(0.55 + 0.45 * edgeFade);
      }

      // Highlight active Pipeline Gantry Arches
      const activeStage = pipelineStageRef.current;
      for (const stage of PIPELINE_GERAL) {
        const mat = gantryMats[stage.id];
        const targetIntensity =
          activeStage === stage.id ? 2.8 : activeStage === null ? 0.55 : 0.2;
        mat.emissiveIntensity = THREE.MathUtils.damp(
          mat.emissiveIntensity,
          targetIntensity,
          8,
          delta,
        );
      }

      // Animate individual station mechanical sub-parts & selection elevation
      const activeStation = selectedRef.current;
      const hoveredStation = hoveredRef.current;
      const statuses = statusesRef.current;

      for (const handle of stationHandles) {
        const isSelected = handle.stationId === activeStation;
        const isHovered = handle.stationId === hoveredStation;
        const st = statuses[handle.stationId] || 'operando';

        const targetLift = isSelected ? 0.22 : isHovered ? 0.09 : 0;
        handle.group.position.y = THREE.MathUtils.damp(
          handle.group.position.y,
          handle.baseLocalPos.y + targetLift,
          9,
          delta,
        );

        const targetScale = isSelected ? 1.07 : isHovered ? 1.03 : 1;
        const s = THREE.MathUtils.damp(handle.group.scale.x, targetScale, 9, delta);
        handle.group.scale.setScalar(s);

        const statusMul = st === 'pausada' ? 0.22 : st === 'ajuste' ? 0.75 : 1.0;
        const targetEmissive = (isSelected ? 2.5 : isHovered ? 1.7 : 0.95) * statusMul;
        handle.beaconRingMat.emissiveIntensity = THREE.MathUtils.damp(
          handle.beaconRingMat.emissiveIntensity,
          targetEmissive,
          8,
          delta,
        );

        // Spin mechanical parts smoothly unless paused
        if (st !== 'pausada') {
          const speed = isSelected ? 1.45 : 0.65;
          for (let p = 0; p < handle.animatedParts.length; p++) {
            const part = handle.animatedParts[p];
            if (handle.stationId === 'novelinhas-flix' || handle.stationId === 'fabrica-impossivel') {
              part.rotation.z += delta * speed * (p % 2 === 0 ? 1 : -1);
            } else {
              part.rotation.y += delta * speed;
            }
          }
        }
      }

      // Render 3D scene
      renderer.render(scene, camera);

      // Project station labels onto semantic DOM overlays (zero React re-render)
      const viewW = container!.clientWidth;
      const viewH = container!.clientHeight;
      for (const handle of stationHandles) {
        const el = labelRefs.current[handle.stationId];
        if (!el) continue;

        _vec3.copy(handle.anchorLocal);
        handle.group.localToWorld(_vec3);
        _projVec.copy(_vec3).project(camera);

        if (_projVec.z >= 1 || _projVec.z <= -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const screenX = ((_projVec.x + 1) * 0.5) * viewW;
        const screenY = ((-_projVec.y + 1) * 0.5) * viewH;

        const clampedX = Math.max(64, Math.min(viewW - 64, screenX));
        const clampedY = Math.max(36, Math.min(viewH - 48, screenY));

        el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();

      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });

      steelTex.dispose();
      beltTex.dispose();
      amberCrateTex.dispose();
      tealCrateTex.dispose();
      contactShadowTex.dispose();
      envTex.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnsupported) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#070B0E] p-6 text-center">
        <div className="max-w-md rounded-xl border border-slate-800 bg-[#0D141A] p-6">
          <h2 className="font-display text-lg font-semibold text-amber-400">
            Visualização 3D indisponível neste dispositivo
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Use a barra inferior para navegar pelas 6 estações, conferir o pipeline geral e acompanhar a rotina operacional.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Dedicated WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Projected Clickable Station Tags */}
      {!hudHidden && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {ESTACOES_OPERACIONAIS.map((station) => {
            const isSelected = selectedStationId === station.id;
            const isHovered = hoveredId === station.id;
            const isAmber = station.accent === 'amber';

            return (
              <button
                key={station.id}
                ref={(el) => {
                  labelRefs.current[station.id] = el;
                }}
                type="button"
                onClick={() => onSelectStation(station.id)}
                style={{ opacity: 0 }}
                className={`group absolute left-0 top-0 flex min-h-[36px] items-center gap-2 rounded-md border px-2.5 py-1 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isSelected
                    ? isAmber
                      ? 'border-amber-400 bg-[#131B22] text-amber-200 shadow-lg shadow-amber-500/15'
                      : 'border-teal-400 bg-[#131B22] text-teal-200 shadow-lg shadow-teal-500/15'
                    : isHovered
                      ? 'border-slate-500 bg-[#0E151B]/95 text-white'
                      : 'border-slate-700/80 bg-[#0B1116]/90 text-slate-200 hover:border-slate-500'
                }`}
              >
                <span
                  className={`font-mono-tech text-[11px] font-semibold ${
                    isAmber ? 'text-amber-400' : 'text-teal-400'
                  }`}
                >
                  {station.numero}
                </span>
                <span className="font-display text-xs font-semibold whitespace-nowrap tracking-wide">
                  {station.nomeCurto}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Subtle Context Lost Banner */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070B0E]/90 p-6">
          <div className="rounded-lg border border-amber-500/40 bg-[#0E1419] px-5 py-4 text-center">
            <p className="font-display text-sm font-semibold text-amber-300">
              Contexto WebGL pausado — restaurando máquina 3D...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
