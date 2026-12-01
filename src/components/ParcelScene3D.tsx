import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface ParcelScene3DProps {
  mode: 'hero' | 'tracker';
  trackingNumber?: string;
  originCode?: string;
  destinationCode?: string;
  deliveryStatus?: string;
  cameraPreset?: 'orbit' | 'label' | 'route';
  isPlaying?: boolean;
  santaJumpSignal?: number;
  onSantaJump?: () => void;
  className?: string;
}

const _vec3 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _curvePoint = new THREE.Vector3();
const _curveTangent = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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

function createKraftTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c89e6c';
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(138, 96, 48, 0.08)' : 'rgba(245, 224, 194, 0.06)';
      ctx.fillRect(0, y, 512, 3);
    }

    for (let i = 0; i < 4500; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 60, 28, 0.07)' : 'rgba(255, 240, 215, 0.05)';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createShippingLabelTexture(
  trackingNumber: string,
  originCode: string,
  destinationCode: string,
  deliveryStatus: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 384);

    // Header band
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(0, 0, 512, 68);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(360, 0, 152, 68);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('GLOBAL AID EXPRESS', 24, 42);

    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('2026–2027', 382, 42);

    // Route row
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.fillText(`${originCode}  →  ${destinationCode}`, 24, 136);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 156);
    ctx.lineTo(488, 156);
    ctx.stroke();

    // Tracking number & status
    ctx.fillStyle = '#475569';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TRACKING ID', 24, 184);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(trackingNumber, 24, 214);

    ctx.fillStyle = '#ea580c';
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(deliveryStatus.toUpperCase().slice(0, 28), 24, 248);

    // Barcode bars
    ctx.fillStyle = '#0f172a';
    let bx = 24;
    const seed = trackingNumber.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 17);
    for (let i = 0; i < 58; i++) {
      const w = ((seed + i * 7) % 4) + 2;
      if (i % 2 === 0) {
        ctx.fillRect(bx, 274, w, 78);
      }
      bx += w + 3;
      if (bx > 482) break;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface SantaRig {
  root: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  torsoGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  hatTipGroup: THREE.Group;
}

function createSantaRig(): SantaRig {
  const root = new THREE.Group();

  const suitRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.7,
    metalness: 0.04,
  });
  const plushWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.92,
    metalness: 0.02,
  });
  const bootDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b2e,
    roughness: 0.42,
    metalness: 0.15,
  });
  const beltVioletMat = new THREE.MeshStandardMaterial({
    color: 0x2e1065,
    roughness: 0.38,
    metalness: 0.22,
  });
  const goldBuckleMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.65,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfbd3b6,
    roughness: 0.72,
    metalness: 0.02,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.78,
    metalness: 0.02,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.25,
    metalness: 0.1,
  });
  const giftOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.35,
    metalness: 0.15,
  });

  // Invisible generous hit cylinder so taps/clicks on Santa register reliably
  const hitCollider = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.85, 12),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  hitCollider.position.y = 0.92;
  root.add(hitCollider);

  // Articulated legs & boots (anchored cleanly at y = 0)
  const buildLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.36, 0);

    const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.24, 16), suitRedMat);
    trouser.position.y = -0.06;
    trouser.castShadow = true;
    legPivot.add(trouser);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 10, 20), plushWhiteMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.17;
    legPivot.add(cuff);

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.14, 16), bootDarkMat);
    bootShaft.position.y = -0.25;
    bootShaft.castShadow = true;
    legPivot.add(bootShaft);

    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), bootDarkMat);
    bootToe.scale.set(0.95, 0.72, 1.35);
    bootToe.position.set(0, -0.295, 0.06);
    bootToe.castShadow = true;
    legPivot.add(bootToe);

    return legPivot;
  };

  const leftLegPivot = buildLeg(-0.15);
  const rightLegPivot = buildLeg(0.15);
  root.add(leftLegPivot, rightLegPivot);

  // Torso group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.68, 0);
  root.add(torsoGroup);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 20), suitRedMat);
  belly.scale.set(1.06, 1.12, 0.96);
  belly.castShadow = true;
  belly.receiveShadow = true;
  torsoGroup.add(belly);

  const coatHem = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 12, 28), plushWhiteMat);
  coatHem.rotation.x = Math.PI / 2;
  coatHem.position.y = -0.3;
  coatHem.castShadow = true;
  torsoGroup.add(coatHem);

  const frontPlushStrip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.56, 0.06), plushWhiteMat);
  frontPlushStrip.position.set(0, 0.02, 0.325);
  torsoGroup.add(frontPlushStrip);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.042, 10, 32), beltVioletMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.08;
  torsoGroup.add(belt);

  const buckleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.045), goldBuckleMat);
  buckleFrame.position.set(0, -0.08, 0.365);
  torsoGroup.add(buckleFrame);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 12, 24), plushWhiteMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.34;
  torsoGroup.add(collar);

  // Left arm (cheerful wave)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 0.24, 0);
  torsoGroup.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.34, 16), suitRedMat);
  leftSleeve.position.set(-0.08, -0.11, 0.02);
  leftSleeve.rotation.z = -0.45;
  leftSleeve.castShadow = true;
  leftArmPivot.add(leftSleeve);

  const leftCuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.032, 10, 18), plushWhiteMat);
  leftCuff.rotation.x = Math.PI / 2;
  leftCuff.rotation.y = 0.45;
  leftCuff.position.set(-0.15, -0.25, 0.02);
  leftArmPivot.add(leftCuff);

  const leftMitten = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), beltVioletMat);
  leftMitten.position.set(-0.19, -0.31, 0.04);
  leftArmPivot.add(leftMitten);

  // Right arm (holds a miniature festive solidarity gift parcel)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 0.24, 0);
  torsoGroup.add(rightArmPivot);

  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.34, 16), suitRedMat);
  rightSleeve.position.set(0.08, -0.1, 0.07);
  rightSleeve.rotation.z = 0.48;
  rightSleeve.rotation.x = -0.35;
  rightSleeve.castShadow = true;
  rightArmPivot.add(rightSleeve);

  const rightCuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.032, 10, 18), plushWhiteMat);
  rightCuff.rotation.x = Math.PI / 2 - 0.3;
  rightCuff.rotation.y = -0.4;
  rightCuff.position.set(0.15, -0.22, 0.14);
  rightArmPivot.add(rightCuff);

  const rightMitten = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), beltVioletMat);
  rightMitten.position.set(0.18, -0.26, 0.19);
  rightArmPivot.add(rightMitten);

  const miniGift = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), giftOrangeMat);
  miniGift.position.set(0.21, -0.16, 0.31);
  miniGift.rotation.set(0.15, 0.4, 0.08);
  miniGift.castShadow = true;
  const miniRibbonA = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.19, 0.05), goldBuckleMat);
  const miniRibbonB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.19, 0.23), goldBuckleMat);
  miniGift.add(miniRibbonA, miniRibbonB);
  rightArmPivot.add(miniGift);

  // Head + facial features + beard + Santa hat
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.52, 0.02);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 22, 18), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), cheekMat);
  nose.position.set(0, -0.01, 0.23);
  headGroup.add(nose);

  const cheekLeft = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), cheekMat);
  cheekLeft.position.set(-0.11, -0.04, 0.19);
  const cheekRight = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), cheekMat);
  cheekRight.position.set(0.11, -0.04, 0.19);
  headGroup.add(cheekLeft, cheekRight);

  const eyeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), eyeMat);
  eyeLeft.position.set(-0.075, 0.045, 0.205);
  const eyeRight = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), eyeMat);
  eyeRight.position.set(0.075, 0.045, 0.205);
  headGroup.add(eyeLeft, eyeRight);

  // Sculpted beard & mustache
  const beardMain = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 16), plushWhiteMat);
  beardMain.scale.set(1.05, 1.15, 0.8);
  beardMain.position.set(0, -0.16, 0.11);
  headGroup.add(beardMain);

  const mustacheL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), plushWhiteMat);
  mustacheL.scale.set(1.35, 0.72, 0.72);
  mustacheL.rotation.z = 0.28;
  mustacheL.position.set(-0.075, -0.055, 0.21);
  const mustacheR = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), plushWhiteMat);
  mustacheR.scale.set(1.35, 0.72, 0.72);
  mustacheR.rotation.z = -0.28;
  mustacheR.position.set(0.075, -0.055, 0.21);
  headGroup.add(mustacheL, mustacheR);

  // Santa hat + bobbing pom-pom tip
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.055, 12, 24), plushWhiteMat);
  hatBrim.rotation.x = Math.PI / 2 - 0.14;
  hatBrim.position.set(0, 0.13, -0.01);
  headGroup.add(hatBrim);

  const hatTipGroup = new THREE.Group();
  hatTipGroup.position.set(0, 0.16, -0.02);
  hatTipGroup.rotation.z = -0.18;
  hatTipGroup.rotation.x = -0.16;
  headGroup.add(hatTipGroup);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.44, 20), suitRedMat);
  hatCone.position.y = 0.2;
  hatCone.castShadow = true;
  hatTipGroup.add(hatCone);

  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), plushWhiteMat);
  pomPom.position.set(0.02, 0.43, 0);
  hatTipGroup.add(pomPom);

  return {
    root,
    leftLegPivot,
    rightLegPivot,
    torsoGroup,
    leftArmPivot,
    rightArmPivot,
    headGroup,
    hatTipGroup,
  };
}

export function ParcelScene3D({
  mode,
  trackingNumber = 'LOG-GAE-849201',
  originCode = 'ES',
  destinationCode = 'CO',
  deliveryStatus = 'En transit international',
  cameraPreset = 'orbit',
  isPlaying = true,
  santaJumpSignal = 0,
  onSantaJump,
  className = '',
}: ParcelScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({
    cameraPreset,
    isPlaying,
    trackingNumber,
    originCode,
    destinationCode,
    deliveryStatus,
    santaJumpSignal,
    onSantaJump,
  });
  propsRef.current = {
    cameraPreset,
    isPlaying,
    trackingNumber,
    originCode,
    destinationCode,
    deliveryStatus,
    santaJumpSignal,
    onSantaJump,
  };

  const labelMeshRef = useRef<THREE.Mesh | null>(null);
  const maxAnisoRef = useRef<number>(4);

  useEffect(() => {
    const labelMesh = labelMeshRef.current;
    if (!labelMesh) return;
    const mat = labelMesh.material as THREE.MeshStandardMaterial;
    const oldMap = mat.map;
    mat.map = createShippingLabelTexture(
      trackingNumber,
      originCode,
      destinationCode,
      deliveryStatus,
      maxAnisoRef.current,
    );
    mat.needsUpdate = true;
    oldMap?.dispose();
  }, [trackingNumber, originCode, destinationCode, deliveryStatus]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareGl();

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    maxAnisoRef.current = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = mode === 'hero' ? 0x1e0b44 : 0x180938;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(mode === 'hero' ? 3.55 : 3.8, mode === 'hero' ? 2.35 : 2.5, 4.55);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minPolarAngle = Math.PI * 0.15;

    let userControlling = false;
    let activePresetTransition = false;
    const onControlStart = () => {
      userControlling = true;
      activePresetTransition = false;
    };
    const onControlEnd = () => {
      userControlling = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xddd6fe, 0x1e1b4b, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.2);
    keyLight.position.set(4.5, 6.5, 4.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf97316, 1.35);
    rimLight.position.set(-4.5, 2.5, -4.0);
    scene.add(rimLight);

    // International logistics route platform & flight arc
    const platformGroup = new THREE.Group();
    scene.add(platformGroup);

    const baseDiscGeo = new THREE.CylinderGeometry(3.4, 3.6, 0.12, 48);
    const baseDiscMat = new THREE.MeshStandardMaterial({
      color: 0x2a125c,
      roughness: 0.72,
      metalness: 0.25,
    });
    const baseDisc = new THREE.Mesh(baseDiscGeo, baseDiscMat);
    baseDisc.position.y = -1.25;
    baseDisc.receiveShadow = true;
    platformGroup.add(baseDisc);

    const ringGeo = new THREE.TorusGeometry(2.65, 0.025, 16, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.3,
      metalness: 0.7,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = -1.17;
    platformGroup.add(ringMesh);

    const gridHelper = new THREE.PolarGridHelper(2.55, 12, 4, 48, 0x6d28d9, 0x4c1d95);
    gridHelper.position.y = -1.16;
    platformGroup.add(gridHelper);

    // Flight transit arc curve
    const transitCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-2.35, -0.82, 0.85),
        new THREE.Vector3(-1.2, 0.32, 0.45),
        new THREE.Vector3(0, 0.65, 0),
        new THREE.Vector3(1.2, 0.32, -0.45),
        new THREE.Vector3(2.35, -0.82, -0.85),
      ],
      false,
    );

    const arcTubeGeo = new THREE.TubeGeometry(transitCurve, 64, 0.022, 8, false);
    const arcTubeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0x9a3412,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.5,
    });
    const arcTube = new THREE.Mesh(arcTubeGeo, arcTubeMat);
    platformGroup.add(arcTube);

    // Origin & Destination Hub Beacons
    const hubGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.24, 24);
    const originMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, metalness: 0.6 });
    const destMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.4 });
    const originBeacon = new THREE.Mesh(hubGeo, originMat);
    originBeacon.position.set(-2.35, -1.04, 0.85);
    const destBeacon = new THREE.Mesh(hubGeo, destMat);
    destBeacon.position.set(2.35, -1.04, -0.85);
    platformGroup.add(originBeacon, destBeacon);

    // --- Composite 10+ Part International Parcel / Christmas Solidarity Gift Group ---
    const parcelGroup = new THREE.Group();
    scene.add(parcelGroup);

    const kraftTex = createKraftTexture(maxAnisoRef.current);
    const boxW = 1.5;
    const boxH = 1.06;
    const boxD = 1.18;

    // 1. Main beveled corrugated box hull
    const shape = new THREE.Shape();
    const r = 0.04;
    const hw = boxW / 2 - r;
    const hh = boxH / 2 - r;
    shape.moveTo(-hw, -hh - r);
    shape.lineTo(hw, -hh - r);
    shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
    shape.lineTo(hw + r, hh);
    shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
    shape.lineTo(-hw, hh + r);
    shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
    shape.lineTo(-hw - r, -hh);
    shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: boxD - 0.06,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    bodyGeo.center();

    const cardboardMat = new THREE.MeshStandardMaterial({
      map: kraftTex,
      roughness: 0.86,
      metalness: 0.03,
    });
    const boxHull = new THREE.Mesh(bodyGeo, cardboardMat);
    boxHull.castShadow = true;
    boxHull.receiveShadow = true;
    parcelGroup.add(boxHull);

    // 2. Center kraft adhesive tape strip across top & sides
    const tapeMat = new THREE.MeshStandardMaterial({
      color: 0xd9a870,
      roughness: 0.42,
      metalness: 0.08,
    });
    const topTapeGeo = new THREE.BoxGeometry(boxW + 0.015, 0.014, 0.19);
    const topTape = new THREE.Mesh(topTapeGeo, tapeMat);
    topTape.position.y = boxH / 2 + 0.004;
    parcelGroup.add(topTape);

    // 3. Two high-tensile orange polypropylene strapping bands
    const strapMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.28,
      metalness: 0.14,
    });
    const strapGeoA = new THREE.BoxGeometry(0.085, boxH + 0.025, boxD + 0.025);
    const strapLeft = new THREE.Mesh(strapGeoA, strapMat);
    strapLeft.position.x = -0.42;
    strapLeft.castShadow = true;
    const strapRight = new THREE.Mesh(strapGeoA, strapMat);
    strapRight.position.x = 0.42;
    strapRight.castShadow = true;
    parcelGroup.add(strapLeft, strapRight);

    // 4. Brushed steel security clasps on straps
    const metalClaspMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.6,
    });
    const claspGeo = new THREE.BoxGeometry(0.11, 0.035, 0.14);
    const clasp1 = new THREE.Mesh(claspGeo, metalClaspMat);
    clasp1.position.set(-0.42, boxH / 2 + 0.015, 0);
    const clasp2 = new THREE.Mesh(claspGeo, metalClaspMat);
    clasp2.position.set(0.42, boxH / 2 + 0.015, 0);
    parcelGroup.add(clasp1, clasp2);

    // 5. Eight Deep Violet protective corner guards
    const cornerMat = new THREE.MeshStandardMaterial({
      color: 0x3b0764,
      roughness: 0.34,
      metalness: 0.18,
    });
    const cornerGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const cx = boxW / 2 - 0.06;
    const cy = boxH / 2 - 0.06;
    const cz = boxD / 2 - 0.06;
    const cornerPositions = [
      [-cx, -cy, -cz],
      [cx, -cy, -cz],
      [-cx, cy, -cz],
      [cx, cy, -cz],
      [-cx, -cy, cz],
      [cx, -cy, cz],
      [-cx, cy, cz],
      [cx, cy, cz],
    ];
    for (const [x, y, z] of cornerPositions) {
      const c = new THREE.Mesh(cornerGeo, cornerMat);
      c.position.set(x, y, z);
      c.castShadow = true;
      parcelGroup.add(c);
    }

    // 6. Shipping & Customs Barcode Label (front face)
    const labelTex = createShippingLabelTexture(
      propsRef.current.trackingNumber,
      propsRef.current.originCode,
      propsRef.current.destinationCode,
      propsRef.current.deliveryStatus,
      maxAnisoRef.current,
    );
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.32,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const labelGeo = new THREE.PlaneGeometry(0.72, 0.54);
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.set(0, 0.02, boxD / 2 + 0.012);
    labelMeshRef.current = labelMesh;
    parcelGroup.add(labelMesh);

    // 7. Festive Christmas Solidarity Ribbon & Satin Gift Bow (in hero mode)
    if (mode === 'hero') {
      const goldRibbonMat = new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        metalness: 0.55,
        roughness: 0.24,
        clearcoat: 0.6,
      });
      const crimsonRibbonMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.34,
        metalness: 0.12,
      });

      const crossWrap = new THREE.Mesh(
        new THREE.BoxGeometry(boxW + 0.035, boxH + 0.032, 0.14),
        crimsonRibbonMat,
      );
      crossWrap.castShadow = true;
      parcelGroup.add(crossWrap);

      const bowGroup = new THREE.Group();
      bowGroup.position.set(0, boxH / 2 + 0.04, 0);
      parcelGroup.add(bowGroup);

      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), goldRibbonMat);
      knot.scale.set(1.1, 0.75, 1.1);
      bowGroup.add(knot);

      const loopGeo = new THREE.TorusGeometry(0.145, 0.042, 12, 24);
      const bowAngles = [0.35, Math.PI - 0.35, -0.35, Math.PI + 0.35];
      for (let i = 0; i < bowAngles.length; i++) {
        const loop = new THREE.Mesh(loopGeo, i % 2 === 0 ? crimsonRibbonMat : goldRibbonMat);
        loop.position.set(Math.cos(bowAngles[i]) * 0.14, 0.08, Math.sin(bowAngles[i]) * 0.08);
        loop.rotation.y = -bowAngles[i];
        loop.rotation.z = 0.45;
        loop.scale.set(1.1, 0.65, 0.7);
        loop.castShadow = true;
        bowGroup.add(loop);
      }
    } else {
      const topBadgeGeo = new THREE.BoxGeometry(0.32, 0.015, 0.24);
      const topBadgeMat = new THREE.MeshStandardMaterial({
        color: 0x4c1d95,
        roughness: 0.3,
        metalness: 0.2,
      });
      const topBadge = new THREE.Mesh(topBadgeGeo, topBadgeMat);
      topBadge.position.set(0, boxH / 2 + 0.012, 0.26);
      parcelGroup.add(topBadge);
    }

    // 8. Soft contact shadow plane directly beneath the parcel trajectory center
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, 'rgba(10, 4, 24, 0.55)');
      grad.addColorStop(1, 'rgba(10, 4, 24, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 128, 128);
    }
    const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const contactShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), contactShadowMat);
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.y = -1.15;
    scene.add(contactShadowPlane);

    // --- Hero Christmas Additions: Animated 3D Santa Claus (Tap-to-Jump) + Snow + Jump Sparks ---
    let santaRig: SantaRig | null = null;
    let santaShadowPlane: THREE.Mesh | null = null;
    let santaShadowMat: THREE.MeshBasicMaterial | null = null;
    const santaBasePos = new THREE.Vector3(-1.42, -1.19, 1.48);
    const santaBaseRotY = 0.54;

    // Jump animation state
    let isSantaJumping = false;
    let santaJumpTimer = 0;
    const santaJumpDuration = 0.92;
    let lastSignal = propsRef.current.santaJumpSignal;

    // Pre-allocated snow particle buffers (zero GC)
    const SNOW_COUNT = 110;
    let snowPoints: THREE.Points | null = null;
    let snowPositions: Float32Array | null = null;
    let snowSpeeds: Float32Array | null = null;

    // Pre-allocated burst sparks around Santa when jumping
    const SPARK_COUNT = 32;
    let sparkPoints: THREE.Points | null = null;
    let sparkPositions: Float32Array | null = null;
    let sparkVelocities: Float32Array | null = null;
    let sparkLife = 0;

    if (mode === 'hero') {
      santaRig = createSantaRig();
      santaRig.root.position.copy(santaBasePos);
      santaRig.root.rotation.y = santaBaseRotY;
      scene.add(santaRig.root);

      santaShadowMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
      });
      santaShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), santaShadowMat);
      santaShadowPlane.rotation.x = -Math.PI / 2;
      santaShadowPlane.position.set(santaBasePos.x, -1.182, santaBasePos.z);
      scene.add(santaShadowPlane);

      // Gentle falling winter snow
      snowPositions = new Float32Array(SNOW_COUNT * 3);
      snowSpeeds = new Float32Array(SNOW_COUNT);
      for (let i = 0; i < SNOW_COUNT; i++) {
        snowPositions[i * 3] = (Math.random() - 0.5) * 9.5;
        snowPositions[i * 3 + 1] = -1.1 + Math.random() * 4.5;
        snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 9.5;
        snowSpeeds[i] = 0.25 + Math.random() * 0.38;
      }
      const snowGeo = new THREE.BufferGeometry();
      snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
      const snowMat = new THREE.PointsMaterial({
        color: 0xfef9c3,
        size: 0.055,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      });
      snowPoints = new THREE.Points(snowGeo, snowMat);
      scene.add(snowPoints);

      // Celebratory jump sparks
      sparkPositions = new Float32Array(SPARK_COUNT * 3);
      sparkVelocities = new Float32Array(SPARK_COUNT * 3);
      const sparkGeo = new THREE.BufferGeometry();
      sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
      const sparkMat = new THREE.PointsMaterial({
        color: 0xfbbf24,
        size: 0.11,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      sparkPoints = new THREE.Points(sparkGeo, sparkMat);
      sparkPoints.visible = false;
      scene.add(sparkPoints);
    }

    const triggerSantaJump = () => {
      if (!santaRig) return;
      isSantaJumping = true;
      santaJumpTimer = 0;
      sparkLife = 1.0;

      if (sparkPoints && sparkPositions && sparkVelocities) {
        sparkPoints.visible = true;
        const sparkMat = sparkPoints.material as THREE.PointsMaterial;
        sparkMat.opacity = 1;
        for (let i = 0; i < SPARK_COUNT; i++) {
          const angle = (i / SPARK_COUNT) * Math.PI * 2 + Math.random() * 0.2;
          const speed = 0.8 + Math.random() * 1.4;
          sparkPositions[i * 3] = santaBasePos.x;
          sparkPositions[i * 3 + 1] = santaBasePos.y + 0.55;
          sparkPositions[i * 3 + 2] = santaBasePos.z;
          sparkVelocities[i * 3] = Math.cos(angle) * speed;
          sparkVelocities[i * 3 + 1] = 1.6 + Math.random() * 1.8;
          sparkVelocities[i * 3 + 2] = Math.sin(angle) * speed;
        }
        sparkPoints.geometry.attributes.position.needsUpdate = true;
      }

      propsRef.current.onSantaJump?.();
    };

    // Pointer tap/click + hover detection for 3D Santa (ignores OrbitControls drags)
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;

    const getNdcFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (mode !== 'hero' || !santaRig) return;
      const nowMs = performance.now();
      if (nowMs - lastHoverCheck < 55) return;
      lastHoverCheck = nowMs;
      getNdcFromEvent(e);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObject(santaRig.root, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (mode !== 'hero' || !santaRig) return;
      const moveDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moveDist > 9) return;
      getNdcFromEvent(e);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObject(santaRig.root, true);
      if (hits.length > 0) {
        triggerSantaJump();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastPreset = propsRef.current.cameraPreset;
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let transitProgress = 0.25;

    const applyPresetTargets = (preset: 'orbit' | 'label' | 'route') => {
      if (preset === 'label') {
        _targetCamPos.set(0.15, 0.5, 3.05);
        _targetLook.set(0, 0.15, 0);
      } else if (preset === 'route') {
        _targetCamPos.set(0.2, 3.9, 4.9);
        _targetLook.set(0, -0.35, 0);
      } else {
        _targetCamPos.set(3.8, 2.4, 4.3);
        _targetLook.set(0, 0.05, 0);
      }
      activePresetTransition = true;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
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
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      if (propsRef.current.cameraPreset !== lastPreset) {
        lastPreset = propsRef.current.cameraPreset;
        applyPresetTargets(lastPreset);
      }

      if (propsRef.current.santaJumpSignal !== lastSignal) {
        lastSignal = propsRef.current.santaJumpSignal;
        triggerSantaJump();
      }

      if (activePresetTransition && !userControlling) {
        const alpha = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(_targetCamPos, alpha);
        controls.target.lerp(_targetLook, alpha);
        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          activePresetTransition = false;
        }
      }

      if (propsRef.current.isPlaying) {
        if (mode === 'hero') {
          transitProgress = (transitProgress + dt * 0.11) % 1;
          const pingPong = 0.5 - 0.5 * Math.cos(transitProgress * Math.PI * 2);
          transitCurve.getPointAt(pingPong, _curvePoint);
          transitCurve.getTangentAt(pingPong, _curveTangent);

          parcelGroup.position.set(
            _curvePoint.x,
            _curvePoint.y + 0.56 + Math.sin(elapsed * 2.2) * 0.06,
            _curvePoint.z,
          );

          _lookMat.lookAt(
            _vec3.set(0, 0, 0),
            _vec3.set(_curveTangent.x, 0, _curveTangent.z).normalize(),
            _upVec,
          );
          _targetQuat.setFromRotationMatrix(_lookMat);
          parcelGroup.quaternion.slerp(_targetQuat, 1 - Math.exp(-4 * dt));
          parcelGroup.rotateY(Math.sin(elapsed * 0.6) * 0.002);

          contactShadowPlane.position.x = parcelGroup.position.x;
          contactShadowPlane.position.z = parcelGroup.position.z;
          const heightFactor = Math.max(0.25, 1 - (parcelGroup.position.y + 0.5) * 0.35);
          contactShadowPlane.scale.setScalar(0.85 + (1 - heightFactor) * 0.35);
          contactShadowMat.opacity = 0.45 * heightFactor;

          // Update falling snow (zero allocations)
          if (snowPoints && snowPositions && snowSpeeds) {
            for (let i = 0; i < SNOW_COUNT; i++) {
              snowPositions[i * 3 + 1] -= snowSpeeds[i] * dt;
              snowPositions[i * 3] += Math.sin(elapsed * 0.8 + i) * 0.08 * dt;
              if (snowPositions[i * 3 + 1] < -1.15) {
                snowPositions[i * 3 + 1] = 3.3;
              }
            }
            snowPoints.geometry.attributes.position.needsUpdate = true;
          }
        } else {
          parcelGroup.position.set(0, 0.16 + Math.sin(elapsed * 1.8) * 0.05, 0);
          if (!userControlling && propsRef.current.cameraPreset !== 'label') {
            parcelGroup.rotation.y += dt * 0.35;
          } else if (propsRef.current.cameraPreset === 'label') {
            parcelGroup.rotation.y = THREE.MathUtils.damp(parcelGroup.rotation.y, 0, 6, dt);
          }
          contactShadowPlane.position.set(0, -1.15, 0);
          contactShadowMat.opacity = 0.45;
        }
      }

      // Always animate 3D Santa Claus (idle cheerful wave + tap-to-jump spring physics)
      if (santaRig) {
        if (isSantaJumping) {
          santaJumpTimer += dt;
          const u = Math.min(santaJumpTimer / santaJumpDuration, 1);

          // Parabolic jump trajectory + landing rebound
          let jumpHeight = 0;
          let squashY = 1;
          if (u < 0.82) {
            const airU = u / 0.82;
            jumpHeight = 4 * airU * (1 - airU) * 1.22;
            squashY = 1 + Math.sin(airU * Math.PI) * 0.12;
          } else {
            const landU = (u - 0.82) / 0.18;
            squashY = 1 - Math.sin(landU * Math.PI) * 0.16;
          }
          const squashXZ = 1 / Math.sqrt(Math.max(0.7, squashY));

          santaRig.root.position.set(santaBasePos.x, santaBasePos.y + jumpHeight, santaBasePos.z);
          santaRig.root.scale.set(squashXZ, squashY, squashXZ);

          // Joyful 360° mid-air spin
          const spinU = Math.min(u / 0.82, 1);
          const easedSpin = spinU < 0.5 ? 2 * spinU * spinU : 1 - Math.pow(-2 * spinU + 2, 2) / 2;
          santaRig.root.rotation.y = santaBaseRotY + easedSpin * Math.PI * 2;

          // Celebratory arms raised + knee tuck at peak
          const airLift = u < 0.82 ? Math.sin((u / 0.82) * Math.PI) : 0;
          santaRig.leftArmPivot.rotation.z = -1.65 * airLift;
          santaRig.rightArmPivot.rotation.z = 0.72 * airLift;
          santaRig.leftLegPivot.rotation.x = 0.35 * airLift;
          santaRig.rightLegPivot.rotation.x = -0.25 * airLift;
          santaRig.hatTipGroup.rotation.z = -0.18 - 0.25 * airLift;

          if (santaShadowPlane && santaShadowMat) {
            const shadowScale = 1 + jumpHeight * 0.45;
            santaShadowPlane.scale.setScalar(shadowScale);
            santaShadowMat.opacity = Math.max(0.18, 0.62 - jumpHeight * 0.32);
          }

          if (u >= 1) {
            isSantaJumping = false;
            santaRig.root.position.copy(santaBasePos);
            santaRig.root.scale.setScalar(1);
            santaRig.root.rotation.y = santaBaseRotY;
            santaRig.leftLegPivot.rotation.x = 0;
            santaRig.rightLegPivot.rotation.x = 0;
            if (santaShadowPlane && santaShadowMat) {
              santaShadowPlane.scale.setScalar(1);
              santaShadowMat.opacity = 0.62;
            }
          }
        } else {
          // Gentle festive idle breathing & cheerful hand wave
          santaRig.root.position.copy(santaBasePos);
          santaRig.root.scale.setScalar(1);
          santaRig.torsoGroup.position.y = 0.68 + Math.sin(elapsed * 2.6) * 0.018;
          santaRig.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.12;
          santaRig.headGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.05;
          santaRig.hatTipGroup.rotation.z = -0.18 + Math.sin(elapsed * 3.0) * 0.09;
          santaRig.leftArmPivot.rotation.z = -1.15 + Math.sin(elapsed * 4.4) * 0.26;
          santaRig.rightArmPivot.rotation.z = 0.08 + Math.sin(elapsed * 2.2) * 0.06;
        }
      }

      // Celebratory gold sparks decay
      if (sparkPoints && sparkPositions && sparkVelocities && sparkLife > 0) {
        sparkLife = Math.max(0, sparkLife - dt * 1.25);
        const sparkMat = sparkPoints.material as THREE.PointsMaterial;
        sparkMat.opacity = sparkLife;
        for (let i = 0; i < SPARK_COUNT; i++) {
          sparkPositions[i * 3] += sparkVelocities[i * 3] * dt;
          sparkPositions[i * 3 + 1] += sparkVelocities[i * 3 + 1] * dt;
          sparkPositions[i * 3 + 2] += sparkVelocities[i * 3 + 2] * dt;
          sparkVelocities[i * 3 + 1] -= 3.8 * dt;
        }
        sparkPoints.geometry.attributes.position.needsUpdate = true;
        if (sparkLife === 0) {
          sparkPoints.visible = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const item = obj as THREE.Mesh | THREE.Points;
          item.geometry.dispose();
          if (Array.isArray(item.material)) {
            item.material.forEach((mat) => mat.dispose());
          } else {
            item.material.dispose();
          }
        }
      });
      kraftTex.dispose();
      labelTex.dispose();
      contactShadowTex.dispose();
      renderer.dispose();
    };
  }, [mode]);

  if (webglUnavailable) {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center bg-[#1e0b44] overflow-hidden ${className}`}
      >
        <img
          src="/src/assets/images/parcel_diplomatic_pouch_1796156150370.jpg"
          alt="Paquete internacional certificado GLOBAL AID EXPRESS"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-90"
        />
      </div>
    );
  }

  return <div ref={mountRef} className={`w-full h-full select-none ${className}`} />;
}
