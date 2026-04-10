"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AdaptiveDpr,
  ContactShadows,
  Environment,
  Lightformer,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  Box3,
  Color,
  Mesh,
  MeshPhysicalMaterial,
  NoColorSpace,
  SRGBColorSpace,
  Vector3,
  type BufferAttribute,
  type BufferGeometry,
  type Group,
  type PointLight,
} from "three";

import { useIsMobile } from "@/hooks/useMobile";
import { cn } from "@/lib/utils";

type BodyModelSceneProps = {
  className?: string;
  modelPath?: string;
  albedoPath?: string;
  roughnessPath?: string;
};

type BodyModelProps = {
  modelPath: string;
  albedoPath: string;
  roughnessPath: string;
  targetHeight: number;
  onLoaded: () => void;
  yOffset: number;
  isMobile: boolean;
};

type DeformTarget = {
  positionAttribute: BufferAttribute;
  normalAttribute: BufferAttribute;
  basePositions: Float32Array;
  baseNormals: Float32Array;
  leftArmWeights: Float32Array;
  rightArmWeights: Float32Array;
  leftForearmWeights: Float32Array;
  rightForearmWeights: Float32Array;
  bicepWeights: Float32Array;
  chestWeights: Float32Array;
  abdomenWeights: Float32Array;
  shoulderPivotLeft: { x: number; y: number; z: number };
  shoulderPivotRight: { x: number; y: number; z: number };
  elbowPivotLeft: { x: number; y: number; z: number };
  elbowPivotRight: { x: number; y: number; z: number };
};

function saturate(value: number) {
  return Math.max(0, Math.min(1, value));
}

function smoothBand(value: number, start: number, end: number) {
  const width = Math.max(0.0001, end - start);
  const t = saturate((value - start) / width);
  return t * t * (3 - 2 * t);
}

function bandPass(value: number, min: number, max: number, feather = 0.08) {
  const rise = smoothBand(value, min, min + feather);
  const fall = 1 - smoothBand(value, max - feather, max);
  return rise * fall;
}

function gaussianWeight(value: number, center: number, radius: number) {
  const offset = (value - center) / radius;
  return Math.exp(-(offset * offset) * 3.1);
}

function taubinSmooth(
  geometry: BufferGeometry,
  iterations = 2,
  lambda = 0.42,
  mu = -0.44
) {
  const index = geometry.getIndex();
  const positionAttribute = geometry.getAttribute(
    "position"
  ) as BufferAttribute;

  if (!index) {
    return geometry;
  }

  const vertexCount = positionAttribute.count;
  const adjacency = Array.from(
    { length: vertexCount },
    () => new Set<number>()
  );

  for (let offset = 0; offset < index.count; offset += 3) {
    const a = index.getX(offset);
    const b = index.getX(offset + 1);
    const c = index.getX(offset + 2);

    adjacency[a].add(b);
    adjacency[a].add(c);
    adjacency[b].add(a);
    adjacency[b].add(c);
    adjacency[c].add(a);
    adjacency[c].add(b);
  }

  const positionArray = Float32Array.from(
    positionAttribute.array as ArrayLike<number>
  );
  const scratch = new Float32Array(positionArray.length);

  const applyPass = (factor: number) => {
    scratch.set(positionArray);

    for (let vertexIndex = 0; vertexIndex < vertexCount; vertexIndex++) {
      const neighbors = adjacency[vertexIndex];

      if (neighbors.size === 0) {
        continue;
      }

      const baseIndex = vertexIndex * 3;
      let sumX = 0;
      let sumY = 0;
      let sumZ = 0;

      for (const neighbor of Array.from(neighbors)) {
        const neighborIndex = neighbor * 3;

        sumX += scratch[neighborIndex];
        sumY += scratch[neighborIndex + 1];
        sumZ += scratch[neighborIndex + 2];
      }

      const inverseCount = 1 / neighbors.size;
      const averageX = sumX * inverseCount;
      const averageY = sumY * inverseCount;
      const averageZ = sumZ * inverseCount;

      positionArray[baseIndex] += (averageX - scratch[baseIndex]) * factor;
      positionArray[baseIndex + 1] +=
        (averageY - scratch[baseIndex + 1]) * factor;
      positionArray[baseIndex + 2] +=
        (averageZ - scratch[baseIndex + 2]) * factor;
    }
  };

  for (let iteration = 0; iteration < iterations; iteration++) {
    applyPass(lambda);
    applyPass(mu);
  }

  positionAttribute.array.set(positionArray);
  positionAttribute.needsUpdate = true;

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

function refineGeometry(geometry: BufferGeometry) {
  const tessellated = new TessellateModifier(0.18, 2).modify(geometry.clone());
  const refined = mergeVertices(tessellated);

  refined.computeVertexNormals();
  refined.computeBoundingBox();

  return taubinSmooth(refined, 2, 0.42, -0.44);
}

function rotateAroundX(
  y: number,
  z: number,
  pivotY: number,
  pivotZ: number,
  angle: number
) {
  const dy = y - pivotY;
  const dz = z - pivotZ;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    y: pivotY + dy * cos - dz * sin,
    z: pivotZ + dy * sin + dz * cos,
  };
}

function rotateAroundY(
  x: number,
  z: number,
  pivotX: number,
  pivotZ: number,
  angle: number
) {
  const dx = x - pivotX;
  const dz = z - pivotZ;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    x: pivotX + dx * cos + dz * sin,
    z: pivotZ - dx * sin + dz * cos,
  };
}

function rotateAroundZ(
  x: number,
  y: number,
  pivotX: number,
  pivotY: number,
  angle: number
) {
  const dx = x - pivotX;
  const dy = y - pivotY;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    x: pivotX + dx * cos - dy * sin,
    y: pivotY + dx * sin + dy * cos,
  };
}

function rotateVectorX(y: number, z: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    y: y * cos - z * sin,
    z: y * sin + z * cos,
  };
}

function rotateVectorY(x: number, z: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    x: x * cos + z * sin,
    z: -x * sin + z * cos,
  };
}

function rotateVectorZ(x: number, y: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    x: x * cos - y * sin,
    y: x * sin + y * cos,
  };
}

function createDeformTarget(geometry: BufferGeometry): DeformTarget {
  const positionAttribute = geometry.getAttribute(
    "position"
  ) as BufferAttribute;
  const normalAttribute = geometry.getAttribute("normal") as BufferAttribute;
  const bounds =
    geometry.boundingBox ??
    new Box3().setFromBufferAttribute(positionAttribute);
  const size = bounds.getSize(new Vector3());
  const basePositions = Float32Array.from(
    positionAttribute.array as ArrayLike<number>
  );
  const baseNormals = Float32Array.from(
    normalAttribute.array as ArrayLike<number>
  );
  const leftArmWeights = new Float32Array(positionAttribute.count);
  const rightArmWeights = new Float32Array(positionAttribute.count);
  const leftForearmWeights = new Float32Array(positionAttribute.count);
  const rightForearmWeights = new Float32Array(positionAttribute.count);
  const bicepWeights = new Float32Array(positionAttribute.count);
  const chestWeights = new Float32Array(positionAttribute.count);
  const abdomenWeights = new Float32Array(positionAttribute.count);
  const shoulderPivotLeft = {
    x: bounds.min.x + size.x * 0.16,
    y: bounds.min.y + size.y * 0.79,
    z: bounds.min.z + size.z * 0.46,
  };
  const shoulderPivotRight = {
    x: bounds.min.x + size.x * 0.84,
    y: bounds.min.y + size.y * 0.79,
    z: bounds.min.z + size.z * 0.46,
  };
  const elbowPivotLeft = {
    x: bounds.min.x + size.x * 0.125,
    y: bounds.min.y + size.y * 0.46,
    z: bounds.min.z + size.z * 0.45,
  };
  const elbowPivotRight = {
    x: bounds.min.x + size.x * 0.875,
    y: bounds.min.y + size.y * 0.46,
    z: bounds.min.z + size.z * 0.45,
  };

  for (
    let vertexIndex = 0;
    vertexIndex < positionAttribute.count;
    vertexIndex++
  ) {
    const index = vertexIndex * 3;
    const x = basePositions[index];
    const y = basePositions[index + 1];
    const z = basePositions[index + 2];
    const nx = (x - bounds.min.x) / size.x;
    const ny = (y - bounds.min.y) / size.y;
    const nz = (z - bounds.min.z) / size.z;
    const leftArmMask =
      (1 - smoothBand(nx, 0.24, 0.42)) *
      bandPass(ny, 0.22, 0.87, 0.12) *
      bandPass(nz, 0.14, 0.82, 0.18);
    const rightArmMask =
      smoothBand(nx, 0.58, 0.76) *
      bandPass(ny, 0.22, 0.87, 0.12) *
      bandPass(nz, 0.14, 0.82, 0.18);
    const upperArmMask = bandPass(ny, 0.52, 0.88, 0.12);
    const forearmMask = bandPass(ny, 0.18, 0.56, 0.12);

    leftArmWeights[vertexIndex] = leftArmMask;
    rightArmWeights[vertexIndex] = rightArmMask;
    leftForearmWeights[vertexIndex] = leftArmMask * forearmMask;
    rightForearmWeights[vertexIndex] = rightArmMask * forearmMask;
    bicepWeights[vertexIndex] =
      Math.max(
        leftArmMask *
          gaussianWeight(ny, 0.66, 0.12) *
          gaussianWeight(nz, 0.44, 0.22),
        rightArmMask *
          gaussianWeight(ny, 0.66, 0.12) *
          gaussianWeight(nz, 0.44, 0.22)
      ) * upperArmMask;
    chestWeights[vertexIndex] =
      bandPass(nx, 0.24, 0.76, 0.14) *
      gaussianWeight(ny, 0.73, 0.13) *
      gaussianWeight(nz, 0.62, 0.18);
    abdomenWeights[vertexIndex] =
      bandPass(nx, 0.28, 0.72, 0.14) *
      gaussianWeight(ny, 0.47, 0.18) *
      gaussianWeight(nz, 0.58, 0.2);
  }

  return {
    positionAttribute,
    normalAttribute,
    basePositions,
    baseNormals,
    leftArmWeights,
    rightArmWeights,
    leftForearmWeights,
    rightForearmWeights,
    bicepWeights,
    chestWeights,
    abdomenWeights,
    shoulderPivotLeft,
    shoulderPivotRight,
    elbowPivotLeft,
    elbowPivotRight,
  };
}

function CameraRig({ isMobile }: { isMobile: boolean }) {
  useFrame(({ camera, pointer }) => {
    const pointerX = isMobile ? 0 : pointer.x;
    const pointerY = isMobile ? 0 : pointer.y;

    camera.position.x = pointerX * 0.82;
    camera.position.y = -0.06 + pointerY * 0.36;
    camera.lookAt(0, -0.12, 0);
  });

  return null;
}

function InteractiveLights({ isMobile }: { isMobile: boolean }) {
  const keyLightRef = useRef<PointLight | null>(null);
  const rimLightRef = useRef<PointLight | null>(null);
  const bounceLightRef = useRef<PointLight | null>(null);

  useFrame(({ pointer }) => {
    const pointerX = isMobile ? 0 : pointer.x;
    const pointerY = isMobile ? 0 : pointer.y;

    keyLightRef.current?.position.set(
      1.4 + pointerX * 2.8,
      1.7 + pointerY * 1.6,
      2.9
    );
    rimLightRef.current?.position.set(
      -2.4 - pointerX * 1.9,
      0.55 + pointerY * 0.9,
      -3.1
    );
    bounceLightRef.current?.position.set(
      pointerX * 1.1,
      -1.0 + pointerY * 0.3,
      2.4
    );
  });

  return (
    <>
      <pointLight
        ref={keyLightRef}
        intensity={26}
        distance={8}
        decay={2}
        color="#ffd9c8"
      />
      <pointLight
        ref={rimLightRef}
        intensity={10}
        distance={10}
        decay={2}
        color="#8fd9ff"
      />
      <pointLight
        ref={bounceLightRef}
        intensity={8}
        distance={8}
        decay={2}
        color="#ccff88"
      />
    </>
  );
}

function BodyModel({
  modelPath,
  albedoPath,
  roughnessPath,
  targetHeight,
  onLoaded,
  yOffset,
  isMobile,
}: BodyModelProps) {
  const { scene } = useGLTF(modelPath, "/draco/gltf/");
  const [albedoTexture, roughnessTexture] = useTexture([
    albedoPath,
    roughnessPath,
  ]);
  const gl = useThree(state => state.gl);
  const model = useMemo(() => scene.clone(true), [scene]);
  const groupRef = useRef<Group | null>(null);
  const deformTargetsRef = useRef<DeformTarget[]>([]);

  useLayoutEffect(() => {
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy();

    albedoTexture.flipY = false;
    albedoTexture.colorSpace = SRGBColorSpace;
    albedoTexture.anisotropy = maxAnisotropy;
    albedoTexture.needsUpdate = true;

    roughnessTexture.flipY = false;
    roughnessTexture.colorSpace = NoColorSpace;
    roughnessTexture.anisotropy = Math.min(8, maxAnisotropy);
    roughnessTexture.needsUpdate = true;
  }, [albedoTexture, gl, roughnessTexture]);

  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: "#f3ccb8",
        map: albedoTexture,
        roughnessMap: roughnessTexture,
        roughness: 0.98,
        metalness: 0,
        clearcoat: 0.03,
        clearcoatRoughness: 1,
        sheen: 0.14,
        sheenColor: new Color("#ffd9cf"),
        specularIntensity: 0.26,
        specularColor: new Color("#fff3eb"),
        envMapIntensity: 0.68,
        ior: 1.39,
      }),
    [albedoTexture, roughnessTexture]
  );

  useLayoutEffect(() => {
    const modelBox = new Box3().setFromObject(model);
    const size = modelBox.getSize(new Vector3());
    const center = modelBox.getCenter(new Vector3());
    const scale = targetHeight / size.y;
    const deformTargets: DeformTarget[] = [];

    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

    model.traverse(child => {
      const mesh = child as Mesh;

      if (!mesh.isMesh) {
        return;
      }

      const refinedGeometry = refineGeometry(mesh.geometry);

      mesh.geometry.dispose();
      mesh.geometry = refinedGeometry;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.material = material;
      deformTargets.push(createDeformTarget(refinedGeometry));
    });

    deformTargetsRef.current = deformTargets;
    onLoaded();
  }, [material, model, onLoaded, targetHeight]);

  useEffect(() => {
    return () => {
      deformTargetsRef.current = [];
      material.dispose();
    };
  }, [material]);

  useFrame(state => {
    const elapsed = state.clock.getElapsedTime();
    const pointerX = isMobile ? 0 : state.pointer.x;
    const pointerY = isMobile ? 0 : state.pointer.y;
    const flexPose = 0.5 + 0.5 * Math.sin(elapsed * 1.45);
    const curlPose = 0.5 + 0.5 * Math.sin(elapsed * 2.5 + 0.5);
    const breathPose = 0.5 + 0.5 * Math.sin(elapsed * 1.1 + 0.2);
    const torsoSway = Math.sin(elapsed * 0.72) * 0.03;
    const armLiftAngle = 0.05 + flexPose * 0.22;
    const armForwardAngle = 0.02 + flexPose * 0.08;
    const forearmCurlAngle = 0.12 + curlPose * 0.6;
    const bicepBulge = 0.02 + flexPose * 0.035 + curlPose * 0.015;
    const chestExpansion = 0.006 + breathPose * 0.02;
    const abdomenShift = breathPose * 0.008;

    for (const target of deformTargetsRef.current) {
      const positionArray = target.positionAttribute.array as Float32Array;
      const normalArray = target.normalAttribute.array as Float32Array;

      for (
        let vertexIndex = 0;
        vertexIndex < target.positionAttribute.count;
        vertexIndex++
      ) {
        const index = vertexIndex * 3;
        let px = target.basePositions[index];
        let py = target.basePositions[index + 1];
        let pz = target.basePositions[index + 2];
        let nx = target.baseNormals[index];
        let ny = target.baseNormals[index + 1];
        let nz = target.baseNormals[index + 2];
        const leftArmWeight = target.leftArmWeights[vertexIndex];
        const rightArmWeight = target.rightArmWeights[vertexIndex];
        const leftForearmWeight = target.leftForearmWeights[vertexIndex];
        const rightForearmWeight = target.rightForearmWeights[vertexIndex];
        const bicepWeight = target.bicepWeights[vertexIndex];
        const chestWeight = target.chestWeights[vertexIndex];
        const abdomenWeight = target.abdomenWeights[vertexIndex];

        if (leftArmWeight > 0.001) {
          const angleZ = -armLiftAngle * leftArmWeight;
          const angleX = armForwardAngle * leftArmWeight;
          const rotatedZ = rotateAroundZ(
            px,
            py,
            target.shoulderPivotLeft.x,
            target.shoulderPivotLeft.y,
            angleZ
          );

          px = rotatedZ.x;
          py = rotatedZ.y;

          const rotatedX = rotateAroundX(
            py,
            pz,
            target.shoulderPivotLeft.y,
            target.shoulderPivotLeft.z,
            angleX
          );

          py = rotatedX.y;
          pz = rotatedX.z;

          const normalAfterZ = rotateVectorZ(nx, ny, angleZ);

          nx = normalAfterZ.x;
          ny = normalAfterZ.y;

          const normalAfterX = rotateVectorX(ny, nz, angleX);

          ny = normalAfterX.y;
          nz = normalAfterX.z;
        }

        if (rightArmWeight > 0.001) {
          const angleZ = armLiftAngle * rightArmWeight;
          const angleX = armForwardAngle * rightArmWeight;
          const rotatedZ = rotateAroundZ(
            px,
            py,
            target.shoulderPivotRight.x,
            target.shoulderPivotRight.y,
            angleZ
          );

          px = rotatedZ.x;
          py = rotatedZ.y;

          const rotatedX = rotateAroundX(
            py,
            pz,
            target.shoulderPivotRight.y,
            target.shoulderPivotRight.z,
            angleX
          );

          py = rotatedX.y;
          pz = rotatedX.z;

          const normalAfterZ = rotateVectorZ(nx, ny, angleZ);

          nx = normalAfterZ.x;
          ny = normalAfterZ.y;

          const normalAfterX = rotateVectorX(ny, nz, angleX);

          ny = normalAfterX.y;
          nz = normalAfterX.z;
        }

        if (leftForearmWeight > 0.001) {
          const angleX = -forearmCurlAngle * leftForearmWeight;
          const angleZ = 0.18 * leftForearmWeight;
          const rotatedX = rotateAroundX(
            py,
            pz,
            target.elbowPivotLeft.y,
            target.elbowPivotLeft.z,
            angleX
          );

          py = rotatedX.y;
          pz = rotatedX.z;

          const rotatedZ = rotateAroundZ(
            px,
            py,
            target.elbowPivotLeft.x,
            target.elbowPivotLeft.y,
            angleZ
          );

          px = rotatedZ.x;
          py = rotatedZ.y;

          const normalAfterX = rotateVectorX(ny, nz, angleX);

          ny = normalAfterX.y;
          nz = normalAfterX.z;

          const normalAfterZ = rotateVectorZ(nx, ny, angleZ);

          nx = normalAfterZ.x;
          ny = normalAfterZ.y;
        }

        if (rightForearmWeight > 0.001) {
          const angleX = -forearmCurlAngle * rightForearmWeight;
          const angleZ = -0.18 * rightForearmWeight;
          const rotatedX = rotateAroundX(
            py,
            pz,
            target.elbowPivotRight.y,
            target.elbowPivotRight.z,
            angleX
          );

          py = rotatedX.y;
          pz = rotatedX.z;

          const rotatedZ = rotateAroundZ(
            px,
            py,
            target.elbowPivotRight.x,
            target.elbowPivotRight.y,
            angleZ
          );

          px = rotatedZ.x;
          py = rotatedZ.y;

          const normalAfterX = rotateVectorX(ny, nz, angleX);

          ny = normalAfterX.y;
          nz = normalAfterX.z;

          const normalAfterZ = rotateVectorZ(nx, ny, angleZ);

          nx = normalAfterZ.x;
          ny = normalAfterZ.y;
        }

        px += nx * bicepWeight * bicepBulge;
        py +=
          ny * bicepWeight * bicepBulge +
          bicepWeight * (0.01 + curlPose * 0.015);
        pz += nz * bicepWeight * bicepBulge;

        px += nx * chestWeight * chestExpansion * 0.7;
        py +=
          ny * chestWeight * chestExpansion +
          chestWeight * chestExpansion * 0.25;
        pz += nz * chestWeight * chestExpansion * 0.9;

        py += abdomenWeight * abdomenShift;
        pz += abdomenWeight * abdomenShift * 0.45;

        const normalLength = Math.hypot(nx, ny, nz) || 1;

        positionArray[index] = px;
        positionArray[index + 1] = py;
        positionArray[index + 2] = pz;
        normalArray[index] = nx / normalLength;
        normalArray[index + 1] = ny / normalLength;
        normalArray[index + 2] = nz / normalLength;
      }

      target.positionAttribute.needsUpdate = true;
      target.normalAttribute.needsUpdate = true;
    }

    if (!groupRef.current) {
      return;
    }

    groupRef.current.rotation.y = torsoSway + pointerX * 0.72;
    groupRef.current.rotation.x =
      -0.02 + pointerY * -0.32 + Math.sin(elapsed * 0.48) * 0.015;
    groupRef.current.position.y = yOffset + Math.sin(elapsed * 1.08) * 0.025;
  });

  return (
    <group ref={groupRef} position={[0, yOffset, 0]}>
      <primitive object={model} />
    </group>
  );
}

function SceneLoader() {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-[radial-gradient(circle_at_center,rgba(255,214,193,0.14),transparent_48%)] backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="loader" />
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#ffe2cf]/80">
            Loading hero model
          </p>
          <p className="text-sm text-white/55">
            Smoothing geometry, skin shading, and arm animation.
          </p>
        </div>
      </div>
    </div>
  );
}

export function BodyModelScene({
  className,
  modelPath = "/models/body/body-draco.glb",
  albedoPath = "/models/body/skin-albedo-2048.png",
  roughnessPath = "/models/body/skin-roughness-2048.png",
}: BodyModelSceneProps) {
  const isMobile = useIsMobile();
  const [isLoaded, setIsLoaded] = useState(false);
  const targetHeight = isMobile ? 2.08 : 2.56;
  const yOffset = isMobile ? -0.58 : -0.72;
  const handleLoaded = useCallback(() => {
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    setIsLoaded(false);
  }, [albedoPath, modelPath, roughnessPath]);

  return (
    <div className={cn("relative h-full w-full", className)}>
      {!isLoaded && <SceneLoader />}

      <Canvas
        dpr={isMobile ? [1, 1.2] : [1, 1.6]}
        camera={{
          position: [0, -0.05, isMobile ? 6.05 : 5.32],
          fov: isMobile ? 27 : 23,
        }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        shadows
      >
        <AdaptiveDpr pixelated />
        <fog attach="fog" args={["#050608", 5.4, 11.8]} />
        <ambientLight intensity={1.8} color="#ffe0d2" />
        <directionalLight
          castShadow
          intensity={2.5}
          position={[3.8, 5.5, 3.2]}
          color="#fff6ef"
        />
        <directionalLight
          intensity={1.3}
          position={[-4.4, 1.2, -2.8]}
          color="#92dbff"
        />

        <Suspense fallback={null}>
          <Environment resolution={128}>
            <Lightformer
              intensity={4.1}
              color="#ffd5c5"
              position={[0.8, 2.1, 4]}
              scale={[3.6, 3.2, 1]}
            />
            <Lightformer
              intensity={2.8}
              color="#a7ddff"
              position={[-3.8, 1.0, -2.6]}
              scale={[5, 5.4, 1]}
            />
            <Lightformer
              intensity={1.6}
              color="#f8b37b"
              position={[2.8, -1.4, 3.2]}
              scale={[2.4, 2.4, 1]}
            />
            <Lightformer
              intensity={1.4}
              color="#161210"
              position={[0, 0, -5]}
              scale={[12, 12, 1]}
            />
          </Environment>
          <CameraRig isMobile={isMobile} />
          <InteractiveLights isMobile={isMobile} />
          <BodyModel
            modelPath={modelPath}
            albedoPath={albedoPath}
            roughnessPath={roughnessPath}
            targetHeight={targetHeight}
            onLoaded={handleLoaded}
            yOffset={yOffset}
            isMobile={isMobile}
          />
          <ContactShadows
            opacity={0.42}
            scale={isMobile ? 4.5 : 5.2}
            blur={3.6}
            far={3.6}
            position={[0, -1.6, 0]}
            color="#000000"
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload("/models/body/body-draco.glb", "/draco/gltf/");
useTexture.preload("/models/body/skin-albedo-2048.png");
useTexture.preload("/models/body/skin-roughness-2048.png");
