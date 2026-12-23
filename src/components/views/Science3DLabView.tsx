import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, Search, Sparkles } from 'lucide-react';
import {
  ELEMENTS,
  SCIENCE_3D_MODELS,
  getElementCategory,
  getElementGridPos,
  getElementOccurrence,
  getElementPeriod,
  getElementShells,
  getElementState,
} from '../../data';
import type { PrimitiveSpec, Science3DModel } from '../../types';

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeGeometry(spec: [string, number, number?, number?]): THREE.BufferGeometry {
  const [t, a, b, c] = spec;
  if (t === 's') return new THREE.SphereGeometry(a, 24, 18);
  if (t === 'c') return new THREE.CylinderGeometry(a, b ?? a, c ?? 1, 20);
  if (t === 't') return new THREE.TorusGeometry(a, b ?? 0.05, 14, 42);
  if (t === 'b') return new THREE.BoxGeometry(a, b ?? a, c ?? a);
  if (t === 'o') return new THREE.ConeGeometry(a, b ?? 1, 20);
  return new THREE.TorusKnotGeometry(a, b ?? 0.08, 90, 12, 2, 3);
}

function makeMesh(spec: PrimitiveSpec): THREE.Mesh {
  const [geoSpec, color, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]] = spec;
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.08,
  });
  const mesh = new THREE.Mesh(makeGeometry(geoSpec), mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  return mesh;
}

const SUB_FILTERS: Array<{ id: 'all' | 'bio' | 'phy' | 'chem'; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'bio', label: 'أحياء' },
  { id: 'phy', label: 'فيزياء' },
  { id: 'chem', label: 'كيمياء' },
];

export function Science3DLabView() {
  const [subFilter, setSubFilter] = useState<'all' | 'bio' | 'phy' | 'chem'>('all');
  const [search, setSearch] = useState('');
  const [selectedIdx, setSelectedIdx] = useState<number>(() => {
    const ptIdx = SCIENCE_3D_MODELS.findIndex((m) => m.ctl === 'pt');
    return ptIdx >= 0 ? ptIdx : 0;
  });
  const [activePart, setActivePart] = useState<number | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);

  // Interactive Controls State
  const [snellAngle, setSnellAngle] = useState(40);
  const [snellIndex, setSnellIndex] = useState(1.5);
  const [emCurrent, setEmCurrent] = useState(2);
  const [emTurns, setEmTurns] = useState(500);
  const [ohmV, setOhmV] = useState(6);
  const [ohmR, setOhmR] = useState(6);
  const [gasTemp, setGasTemp] = useState(300);
  const [gasVol, setGasVol] = useState(1);
  const [magStrength, setMagStrength] = useState(3);
  const [lensU, setLensU] = useState(4);
  const [circType, setCircType] = useState<'s' | 'p'>('s');
  const [circR, setCircR] = useState(6);
  const [atomicZ, setAtomicZ] = useState(6);
  const [holo, setHolo] = useState(true);
  const [sampleMass, setSampleMass] = useState(12);

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SCIENCE_3D_MODELS.map((m, idx) => ({ m, idx })).filter(({ m }) => {
      if (subFilter !== 'all' && m.s !== subFilter) return false;
      if (!q) return true;
      return m.n.toLowerCase().includes(q) || m.idea.toLowerCase().includes(q);
    });
  }, [subFilter, search]);

  const model: Science3DModel = SCIENCE_3D_MODELS[selectedIdx] ?? SCIENCE_3D_MODELS[0];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    model,
    activePart,
    autoRotate,
    snellAngle,
    snellIndex,
    emCurrent,
    emTurns,
    ohmV,
    ohmR,
    gasTemp,
    gasVol,
    magStrength,
    lensU,
    circType,
    circR,
    atomicZ,
    holo,
  });

  useEffect(() => {
    stateRef.current = {
      model,
      activePart,
      autoRotate,
      snellAngle,
      snellIndex,
      emCurrent,
      emTurns,
      ohmV,
      ohmR,
      gasTemp,
      gasVol,
      magStrength,
      lensU,
      circType,
      circR,
      atomicZ,
      holo,
    };
  }, [
    model,
    activePart,
    autoRotate,
    snellAngle,
    snellIndex,
    emCurrent,
    emTurns,
    ohmV,
    ohmR,
    gasTemp,
    gasVol,
    magStrength,
    lensU,
    circType,
    circR,
    atomicZ,
    holo,
  ]);

  const rebuildRef = useRef<(() => void) | null>(null);
  const updateDynamicRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 380;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.8, 5.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfff4f8, 0x3b1f36, 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xf2b8cc, 0.65);
    rimLight.position.set(-4, -2, -4);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 14;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    let partMeshes: THREE.Mesh[][] = [];
    let holoExtras: THREE.Object3D[] = [];
    let rayLines: THREE.Line[] = [];
    let gasVelocities: THREE.Vector3[] = [];
    let lastPtKey = '';

    const disposeGroup = (grp: THREE.Group) => {
      grp.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material?.dispose();
        }
      });
      while (grp.children.length > 0) grp.remove(grp.children[0]);
    };

    const clearHoloExtras = () => {
      for (const o of holoExtras) {
        scene.remove(o);
        if ((o as THREE.Mesh).isMesh) {
          (o as THREE.Mesh).geometry?.dispose();
          const mat = (o as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      }
      holoExtras = [];
    };

    const buildPeriodicAtom = () => {
      disposeGroup(rootGroup);
      clearHoloExtras();
      const { atomicZ: z, holo: isHolo } = stateRef.current;
      const shells = getElementShells(z);
      camera.position.set(0, 1.1, Math.max(4.8, 3.3 + shells.length * 0.65));
      rootGroup.rotation.set(0.32, 0, 0);

      const nucMat = isHolo
        ? new THREE.MeshBasicMaterial({ color: 0xff7ad9, wireframe: true, transparent: true, opacity: 0.9 })
        : new THREE.MeshStandardMaterial({ color: 0xc9485a, roughness: 0.35, metalness: 0.25 });
      const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), nucMat);
      rootGroup.add(nuc);

      shells.forEach((count, si) => {
        const radius = 0.72 + si * 0.45;
        const ringMat = isHolo
          ? new THREE.MeshBasicMaterial({ color: 0x4df3ff, transparent: true, opacity: 0.78 })
          : new THREE.MeshStandardMaterial({ color: 0xb0a0ac, roughness: 0.5 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 10, 64), ringMat);
        ring.rotation.x = Math.PI / 2;
        rootGroup.add(ring);

        for (let j = 0; j < count; j++) {
          const angle = (j / count) * Math.PI * 2;
          const eMat = isHolo
            ? new THREE.MeshBasicMaterial({ color: 0xbfffff })
            : new THREE.MeshStandardMaterial({ color: 0x3a8dde, roughness: 0.3, emissive: 0x1a4f8a, emissiveIntensity: 0.35 });
          const electron = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), eMat);
          electron.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
          rootGroup.add(electron);
        }
      });

      if (isHolo) {
        const base1 = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.025, 10, 56),
          new THREE.MeshBasicMaterial({ color: 0x4df3ff, transparent: true, opacity: 0.85 }),
        );
        base1.position.y = -2.0;
        base1.rotation.x = Math.PI / 2;
        const base2 = new THREE.Mesh(
          new THREE.TorusGeometry(1.2, 0.02, 10, 48),
          new THREE.MeshBasicMaterial({ color: 0x4df3ff, transparent: true, opacity: 0.7 }),
        );
        base2.position.y = -2.0;
        base2.rotation.x = Math.PI / 2;
        const cone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 1.75, 3.5, 32, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x4df3ff,
            transparent: true,
            opacity: 0.07,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        cone.position.y = -0.25;
        holoExtras = [base1, base2, cone];
        holoExtras.forEach((o) => scene.add(o));
      }
      lastPtKey = `${z}-${isHolo}`;
    };

    const rebuildModel = () => {
      const m = stateRef.current.model;
      disposeGroup(rootGroup);
      clearHoloExtras();
      partMeshes = [];
      rayLines = [];
      gasVelocities = [];
      rootGroup.rotation.set(0.18, 0, 0);
      controls.target.set(0, 0, 0);

      if (m.ctl === 'pt') {
        buildPeriodicAtom();
        return;
      }

      camera.position.set(0, 0.7, m.ctl === 'lens' ? 9.4 : 5.2);

      m.P.forEach((part) => {
        const meshes: THREE.Mesh[] = [];
        part[2].forEach((spec) => {
          const mesh = makeMesh(spec);
          rootGroup.add(mesh);
          meshes.push(mesh);
        });
        partMeshes.push(meshes);
      });

      if (m.ctl === 'light') {
        const l1 = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: 0xffd84a }),
        );
        const l2 = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: 0x4df3ff }),
        );
        const norm = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 1.7, 0.55),
            new THREE.Vector3(0, -1.7, 0.55),
          ]),
          new THREE.LineBasicMaterial({ color: 0x9ca3af }),
        );
        rootGroup.add(l1, l2, norm);
        rayLines = [l1, l2];
      }

      if (m.ctl === 'gas' && partMeshes[0] && partMeshes[1]?.[0]) {
        const boxMat = partMeshes[1][0].material as THREE.MeshStandardMaterial;
        boxMat.wireframe = true;
        gasVelocities = partMeshes[0].map(() =>
          new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        );
      }

      updateDynamic();
    };

    const updateDynamic = () => {
      const st = stateRef.current;
      const m = st.model;

      // Highlight selected part
      partMeshes.forEach((meshes, pi) => {
        meshes.forEach((mesh) => {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (!mat || !('emissive' in mat)) return;
          if (st.activePart !== null) {
            if (pi === st.activePart) {
              mat.emissive.setHex(0xd4789b);
              mat.emissiveIntensity = 0.45;
              mat.opacity = 1;
              mat.transparent = false;
            } else {
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
              mat.opacity = 0.35;
              mat.transparent = true;
            }
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
            mat.opacity = 1;
            mat.transparent = false;
          }
        });
      });

      if (m.ctl === 'pt') {
        const key = `${st.atomicZ}-${st.holo}`;
        if (key !== lastPtKey) buildPeriodicAtom();
        return;
      }

      if (m.ctl === 'light' && rayLines.length === 2) {
        const t1 = (st.snellAngle * Math.PI) / 180;
        const t2 = Math.asin(Math.min(1, Math.sin(t1) / st.snellIndex));
        rayLines[0].geometry.setFromPoints([
          new THREE.Vector3(-Math.sin(t1) * 1.7, Math.cos(t1) * 1.7, 0.55),
          new THREE.Vector3(0, 0, 0.55),
        ]);
        rayLines[1].geometry.setFromPoints([
          new THREE.Vector3(0, 0, 0.55),
          new THREE.Vector3(Math.sin(t2) * 1.4, -Math.cos(t2) * 1.4, 0.55),
        ]);
      }

      if (m.ctl === 'em' && partMeshes[1]) {
        partMeshes[1].forEach((mesh) => {
          mesh.scale.setScalar(0.45 + st.emCurrent * 0.22);
        });
      }

      if (m.ctl === 'ohm' && partMeshes[2]?.[0]) {
        const I = st.ohmV / st.ohmR;
        const mat = partMeshes[2][0].material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0xffb703);
        mat.emissiveIntensity = Math.min(1.4, I * 0.55);
      }

      if (m.ctl === 'gas' && partMeshes[1]?.[0]) {
        partMeshes[1][0].scale.x = st.gasVol;
      }

      if (m.ctl === 'mag' && partMeshes[1]) {
        partMeshes[1].forEach((mesh, k) => {
          mesh.scale.set(1.25 + k * 0.55 + st.magStrength * 0.12, 0.7 + k * 0.45 + st.magStrength * 0.1, 1);
        });
      }

      if (m.ctl === 'lens' && partMeshes[1]?.[0] && partMeshes[2]?.[0]) {
        const f = 1.5;
        const ob = partMeshes[1][0];
        const im = partMeshes[2][0];
        ob.position.x = -st.lensU;
        if (Math.abs(st.lensU - f) < 0.08) {
          im.visible = false;
        } else {
          im.visible = true;
          const v = 1 / (1 / f - 1 / st.lensU);
          const mag = -v / st.lensU;
          im.position.set(v, mag * 0.4, 0);
          im.scale.y = Math.min(3, Math.max(0.25, Math.abs(mag)));
          im.rotation.z = mag < 0 ? Math.PI : 0;
        }
      }

      if (m.ctl === 'circ' && partMeshes[1]?.[0] && partMeshes[2]?.[0]) {
        const isSeries = st.circType === 's';
        const V = 6;
        const Pb = isSeries ? (V / (2 * st.circR)) ** 2 * st.circR : (V * V) / st.circR;
        partMeshes[2][0].position.set(isSeries ? 1.4 : 0, isSeries ? 0.9 : -0.9, 0);
        [partMeshes[1][0], partMeshes[2][0]].forEach((bulb) => {
          const mat = bulb.material as THREE.MeshStandardMaterial;
          mat.emissive.setHex(0xffb703);
          mat.emissiveIntensity = Math.min(1.4, Pb * 0.35);
        });
      }
    };

    rebuildRef.current = rebuildModel;
    updateDynamicRef.current = updateDynamic;
    rebuildModel();

    let frameId = 0;
    let disposed = false;
    let phase = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const st = stateRef.current;

      if (st.autoRotate) {
        rootGroup.rotation.y += dt * (st.model.ctl === 'pt' ? 0.55 : 0.4);
      }

      if (st.model.ctl === 'gas' && partMeshes[0] && gasVelocities.length > 0) {
        const speed = 1.15 * Math.sqrt(st.gasTemp / 300) * dt;
        const limX = Math.max(0.25, st.gasVol - 0.1);
        partMeshes[0].forEach((m, i) => {
          const v = gasVelocities[i];
          if (!v) return;
          m.position.addScaledVector(v, speed);
          if (Math.abs(m.position.x) > limX) {
            m.position.x = Math.sign(m.position.x) * limX;
            v.x *= -1;
          }
          if (Math.abs(m.position.y) > 0.9) {
            m.position.y = Math.sign(m.position.y) * 0.9;
            v.y *= -1;
          }
          if (Math.abs(m.position.z) > 0.9) {
            m.position.z = Math.sign(m.position.z) * 0.9;
            v.z *= -1;
          }
        });
      }

      if (st.model.ctl === 'mag' && partMeshes[1]) {
        phase += dt * 3;
        partMeshes[1].forEach((mesh, k) => {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.emissive.setRGB(0.25 + 0.25 * Math.sin(phase - k), 0.15, 0.08);
        });
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      disposeGroup(rootGroup);
      clearHoloExtras();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    setActivePart(null);
    rebuildRef.current?.();
  }, [selectedIdx]);

  useEffect(() => {
    updateDynamicRef.current?.();
  }, [
    activePart,
    snellAngle,
    snellIndex,
    emCurrent,
    emTurns,
    ohmV,
    ohmR,
    gasTemp,
    gasVol,
    magStrength,
    lensU,
    circType,
    circR,
    atomicZ,
    holo,
  ]);

  const currentEl = ELEMENTS[atomicZ - 1] ?? ELEMENTS[0];
  const elCat = getElementCategory(currentEl.z);
  const elOcc = getElementOccurrence(currentEl);
  const elShells = getElementShells(currentEl.z);
  const moles = sampleMass / currentEl.m;

  return (
    <div className="space-y-5">
      {/* Header & Filter */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Box className="w-6 h-6 text-[var(--accent)]" />
            <div>
              <h2 className="text-xl font-bold text-[var(--ink)]">مختبر العلوم ثلاثي الأبعاد</h2>
              <p className="text-xs text-[var(--muted)]">
                {SCIENCE_3D_MODELS.length} نموذجًا تفاعليًا · اسحبي لتدوير المجسم واستخدمي عجلة الفأرة للتقريب
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap ${
              autoRotate
                ? 'bg-[var(--primary)] text-[var(--primary-ink)] border-[var(--primary)]'
                : 'bg-[var(--surface-alt)] text-[var(--ink)] border-[var(--border)]'
            }`}
          >
            {autoRotate ? 'إيقاف التدوير التلقائي' : 'تشغيل التدوير التلقائي'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex flex-wrap gap-1.5">
            {SUB_FILTERS.map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => setSubFilter(sf.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  subFilter === sf.id
                    ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                    : 'bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--border)]'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحثي عن مجسم (مثل: الجدول الدوري، القلب، الماء)..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-9 pl-3 py-1.5 text-sm text-[var(--ink)] focus:outline-2 focus:outline-[var(--accent)]"
            />
          </div>
        </div>

        {/* Model Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-56 overflow-y-auto p-1">
          {filteredModels.map(({ m, idx }) => (
            <button
              key={`${m.s}-${m.n}-${idx}`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-xl border p-2.5 text-center transition-colors cursor-pointer ${
                idx === selectedIdx
                  ? 'border-[var(--accent)] bg-[var(--surface-alt)] font-extrabold text-[var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface-alt)]/60'
              }`}
            >
              <span className="block text-xl mb-1">{m.i}</span>
              <span className="block text-xs leading-snug line-clamp-2">{m.n}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3D Viewport + Parts & Info */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[var(--ink)]">
              {model.i} {model.n}
            </h3>
            {model.idea && <p className="text-xs text-[var(--muted)] mt-0.5">{model.idea}</p>}
          </div>
          {model.ctl === 'pt' && (
            <button
              type="button"
              onClick={() => setHolo((h) => !h)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                holo
                  ? 'bg-[#0B3A4A] text-[#4DF3FF] border-[#4DF3FF]/50'
                  : 'bg-[var(--surface-alt)] text-[var(--ink)] border-[var(--border)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              هولوجرام: {holo ? 'مفعّل' : 'مغلق'}
            </button>
          )}
        </div>

        {/* Isolated WebGL Mount */}
        <div
          ref={mountRef}
          className={`w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden border border-[var(--border)] ${
            model.ctl === 'pt' && holo ? 'holo-viewport' : 'bg-[var(--surface-alt)]'
          }`}
        />

        {model.info && (
          <div
            className="rounded-xl bg-[var(--surface-alt)] p-3 text-sm text-[var(--ink)] text-center"
            dangerouslySetInnerHTML={{ __html: model.info }}
          />
        )}

        {/* Clickable Parts */}
        {model.P.length > 0 && model.ctl !== 'pt' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActivePart(null)}
                className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                  activePart === null
                    ? 'bg-[var(--primary)] text-[var(--primary-ink)] border-[var(--primary)]'
                    : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--border)]'
                }`}
              >
                عرض الكل
              </button>
              {model.P.map((part, pi) => (
                <button
                  key={part[0]}
                  type="button"
                  onClick={() => setActivePart(pi)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    activePart === pi
                      ? 'bg-[var(--primary)] text-[var(--primary-ink)] border-[var(--primary)]'
                      : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--border)]'
                  }`}
                >
                  {part[0]}
                </button>
              ))}
            </div>
            {activePart !== null && model.P[activePart] && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm">
                <strong className="text-[var(--primary)]">{model.P[activePart][0]}: </strong>
                <span className="text-[var(--ink)]">{model.P[activePart][1]}</span>
              </div>
            )}
          </div>
        )}

        {/* Interactive Physics/Chemistry Sliders */}
        {model.ctl === 'light' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>زاوية السقوط θ₁</span>
                <span>{snellAngle}°</span>
              </div>
              <input type="range" min={5} max={80} value={snellAngle} onChange={(e) => setSnellAngle(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>معامل الانكسار n</span>
                <span>{snellIndex.toFixed(2)}</span>
              </div>
              <input type="range" min={1.0} max={2.4} step={0.05} value={snellIndex} onChange={(e) => setSnellIndex(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <p className="sm:col-span-2 text-sm text-[var(--ink)] tabular-nums">
              قانون سنل: sin θ₁ = n·sin θ₂ ← زاوية الانكسار θ₂ ={' '}
              <strong className="text-[var(--primary)]">
                {((Math.asin(Math.min(1, Math.sin((snellAngle * Math.PI) / 180) / snellIndex)) * 180) / Math.PI).toFixed(1)}°
              </strong>
            </p>
          </div>
        )}

        {model.ctl === 'em' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>التيار I (A)</span>
                <span>{emCurrent.toFixed(1)} A</span>
              </div>
              <input type="range" min={0} max={5} step={0.1} value={emCurrent} onChange={(e) => setEmCurrent(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>اللفات لكل متر n</span>
                <span>{emTurns}</span>
              </div>
              <input type="range" min={100} max={1000} step={50} value={emTurns} onChange={(e) => setEmTurns(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <p className="sm:col-span-2 text-sm tabular-nums">
              شدة المجال المغناطيسي B = μ₀·n·I ={' '}
              <strong className="text-[var(--primary)]">
                {(4 * Math.PI * 1e-7 * emTurns * emCurrent * 1000).toFixed(2)} mT
              </strong>
            </p>
          </div>
        )}

        {model.ctl === 'ohm' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>الجهد V</span>
                <span>{ohmV} V</span>
              </div>
              <input type="range" min={1} max={12} value={ohmV} onChange={(e) => setOhmV(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>المقاومة R</span>
                <span>{ohmR} Ω</span>
              </div>
              <input type="range" min={1} max={20} value={ohmR} onChange={(e) => setOhmR(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <p className="sm:col-span-2 text-sm tabular-nums">
              I = V ÷ R = <strong className="text-[var(--primary)]">{(ohmV / ohmR).toFixed(2)} A</strong> · القدرة P ={' '}
              <strong className="text-[var(--accent)]">{((ohmV * ohmV) / ohmR).toFixed(1)} W</strong>
            </p>
          </div>
        )}

        {model.ctl === 'gas' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>درجة الحرارة (K)</span>
                <span>{gasTemp} K</span>
              </div>
              <input type="range" min={100} max={600} step={10} value={gasTemp} onChange={(e) => setGasTemp(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>الحجم النسبي</span>
                <span>{gasVol.toFixed(2)}</span>
              </div>
              <input type="range" min={0.5} max={1.5} step={0.05} value={gasVol} onChange={(e) => setGasVol(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </div>
            <p className="sm:col-span-2 text-sm tabular-nums">
              الضغط النسبي P ∝ T / V = <strong className="text-[var(--primary)]">{(gasTemp / 300 / gasVol).toFixed(2)}</strong>
            </p>
          </div>
        )}

        {model.ctl === 'mag' && (
          <div className="space-y-2 pt-2 border-t border-[var(--border)]">
            <div className="flex justify-between text-sm font-bold tabular-nums">
              <span>قوة المغناطيس</span>
              <span>{magStrength.toFixed(1)}</span>
            </div>
            <input type="range" min={1} max={5} step={0.5} value={magStrength} onChange={(e) => setMagStrength(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            <p className="text-xs text-[var(--muted)]">
              خطوط المجال تخرج من القطب الشمالي (N) وتدخل في الجنوبي (S)، وتزداد كثافتها قرب القطبين.
            </p>
          </div>
        )}

        {model.ctl === 'lens' && (() => {
          const f = 1.5;
          const isFocal = Math.abs(lensU - f) < 0.08;
          const v = isFocal ? 0 : 1 / (1 / f - 1 / lensU);
          const mag = isFocal ? 0 : -v / lensU;
          return (
            <div className="space-y-2 pt-2 border-t border-[var(--border)]">
              <div className="flex justify-between text-sm font-bold tabular-nums">
                <span>بعد الجسم u</span>
                <span>{lensU.toFixed(1)}</span>
              </div>
              <input type="range" min={1} max={6} step={0.1} value={lensU} onChange={(e) => setLensU(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
              <p className="text-sm tabular-nums">
                {isFocal
                  ? 'الجسم عند البؤرة: لا تتكون صورة (تخرج الأشعة متوازية).'
                  : `v = ${v.toFixed(2)} · التكبير = ${Math.abs(mag).toFixed(2)} — ${
                      v < 0 ? 'صورة وهمية معتدلة مكبرة' : `صورة حقيقية مقلوبة ${Math.abs(mag) > 1 ? 'مكبرة' : Math.abs(mag) < 1 ? 'مصغرة' : 'بنفس الحجم'}`
                    }`}
              </p>
            </div>
          );
        })()}

        {model.ctl === 'circ' && (() => {
          const sr = circType === 's';
          const V = 6;
          const Req = sr ? 2 * circR : circR / 2;
          const I = V / Req;
          const Pb = sr ? (V / (2 * circR)) ** 2 * circR : (V * V) / circR;
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
              <div className="space-y-1">
                <label className="block text-sm font-bold">نوع التوصيل</label>
                <select value={circType} onChange={(e) => setCircType(e.target.value as 's' | 'p')} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                  <option value="s">على التوالي</option>
                  <option value="p">على التوازي</option>
                </select>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-sm font-bold tabular-nums">
                  <span>مقاومة كل مصباح R (Ω)</span>
                  <span>{circR} Ω</span>
                </div>
                <input type="range" min={1} max={20} value={circR} onChange={(e) => setCircR(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
              </div>
              <p className="sm:col-span-2 text-sm tabular-nums">
                R المكافئة = <strong>{Req} Ω</strong> · التيار الكلي = <strong>{I.toFixed(2)} A</strong> · قدرة كل مصباح = <strong>{Pb.toFixed(2)} W</strong>
              </p>
            </div>
          );
        })()}

        {/* Periodic Table Hologram Interactive Panel */}
        {model.ctl === 'pt' && (
          <div className="space-y-4 pt-3 border-t border-[var(--border)]">
            <div className="overflow-x-auto pb-2">
              <div className="pt-grid min-w-[520px]">
                {ELEMENTS.map((el) => {
                  const [r, c] = getElementGridPos(el.z);
                  const cat = getElementCategory(el.z);
                  return (
                    <button
                      key={el.z}
                      type="button"
                      title={`${el.z} - ${el.n}`}
                      onClick={() => {
                        setAtomicZ(el.z);
                        setSampleMass(Math.max(1, Math.round(el.m)));
                      }}
                      className={`pt-cell ${el.z === atomicZ ? 'active' : ''}`}
                      style={{
                        gridRow: r + 1,
                        gridColumn: c + 1,
                        backgroundColor: cat.color,
                      }}
                    >
                      <span className="text-[7px] opacity-85">{el.z}</span>
                      <span>{el.s}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col sm:flex-row gap-4 items-start">
              <div
                className="w-24 h-24 rounded-xl text-white flex flex-col items-center justify-center shrink-0 mx-auto sm:mx-0 shadow-md"
                style={{ backgroundColor: elCat.color }}
              >
                <span className="text-xs tabular-nums">{currentEl.z}</span>
                <span className="text-2xl font-extrabold">{currentEl.s}</span>
                <span className="text-[11px] font-bold">{currentEl.n}</span>
                <span className="text-[10px] tabular-nums opacity-90">{currentEl.m}</span>
              </div>

              <div className="flex-1 space-y-1.5 text-sm">
                <p>
                  <strong>الدورة:</strong> {getElementPeriod(currentEl.z)} · <strong>التصنيف:</strong> {elCat.label} · <strong>الحالة:</strong> {getElementState(currentEl.z)}
                </p>
                <p>
                  <strong>أين يوجد؟</strong> {elOcc.where}
                </p>
                <p>
                  <strong>استخداماته:</strong> {elOcc.uses}
                </p>
                <p className="tabular-nums">
                  <strong>التوزيع الإلكتروني:</strong> {elShells.join(' - ')}
                </p>

                <div className="pt-2 space-y-1">
                  <div className="flex justify-between text-xs font-bold tabular-nums">
                    <span>حاسبة المول (الكتلة g)</span>
                    <span>{sampleMass} g</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={200}
                    value={sampleMass}
                    onChange={(e) => setSampleMass(Number(e.target.value))}
                    className="w-full accent-[var(--primary)]"
                  />
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    n = <strong>{moles.toFixed(3)} mol</strong> · عدد الجسيمات = <strong>{(moles * 6.022e23).toExponential(2)}</strong> · حجم الغاز (STP) = <strong>{(moles * 22.4).toFixed(1)} L</strong>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
