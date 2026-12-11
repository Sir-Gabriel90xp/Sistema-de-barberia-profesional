import Pole from "./Pole";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useLayoutEffect, type ReactNode } from "react";
import type { Group } from "three";
function Scene({ accent }: { accent: string }) {
  const stage = useRef<Group>(null),
    marker = useRef<Group>(null);
  useFrame(({ clock, pointer }) => {
    if (stage.current)
      stage.current.rotation.y =
        0.54 + Math.sin(clock.elapsedTime * 0.7) * 0.35 + pointer.x * 0.28;
    if (marker.current)
      marker.current.position.y = 1.48 + 0.21 * Math.sin(clock.elapsedTime * 2);
  });
  return (
    <group ref={stage} position={[0, -0.45, 0]} rotation={[0.42, 0.55, 0]}>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[0, -0.7 + k * 0.13, 0]}>
          <cylinderGeometry args={[2.15, 2.15, 0.13, 80]} />
          <meshStandardMaterial
            color={k === 1 ? accent : "#303439"}
            metalness={0.38}
            roughness={0.38}
          />
        </mesh>
      ))}
      {[
        [-1.24, -0.46, 1.5],
        [-0.62, -1.17, 1.05],
        [0.18, -1.23, 0.8],
        [1.03, -0.83, 1.85],
        [1.36, 0.08, 1.14],
        [0.92, 0.94, 0.66],
        [-1.13, 0.6, 0.82],
        [-0.45, 1.32, 0.45],
      ].map(([x, z, h], i) => (
        <group key={i} position={[x, -0.38, z]}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[0.54, h, 0.58]} />
            <meshStandardMaterial color={i % 3 === 0 ? "#c4cbd0" : "#454950"} />
          </mesh>
          <mesh position={[0, h, 0]}>
            <boxGeometry args={[0.61, 0.07, 0.64]} />
            <meshStandardMaterial color={i % 2 === 0 ? accent : "#242827"} />
          </mesh>
          {Array.from({ length: Math.floor(h / 0.25) }, (_, k) => (
            <mesh key={k} position={[0, 0.14 + k * 0.25, 0.294]}>
              <boxGeometry args={[0.4, 0.09, 0.02]} />
              <meshStandardMaterial color={k % 3 === 0 ? accent : "#181c22"} />
            </mesh>
          ))}
        </group>
      ))}
      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.365, 0]}>
        {[0.32, 0.51].map((r) => (
          <mesh key={r}>
            <ringGeometry args={[r - 0.03, r, 56]} />
            <meshBasicMaterial color={accent} />
          </mesh>
        ))}
      </group>
      <group ref={marker} rotation={[-0.28, -0.54, -0.16]}>
        <mesh>
          <torusGeometry args={[0.62, 0.255, 32, 80]} />
          <meshStandardMaterial color={accent} roughness={0.27} />
        </mesh>
        <mesh
          position={[0, -0.82, 0]}
          rotation={[Math.PI, 0, 0]}
          scale={[1, 1, 0.48]}
        >
          <coneGeometry args={[0.66, 1, 48]} />
          <meshStandardMaterial color={accent} roughness={0.27} />
        </mesh>
      </group>
    </group>
  );
}
function Arrival({
  destination,
  children,
}: {
  destination: string;
  children: ReactNode;
}) {
  const rig = useRef<Group>(null);
  const elapsed = useRef(0);
  useLayoutEffect(() => {
    elapsed.current = 0;
  }, [destination]);
  useFrame((_, delta) => {
    if (!rig.current || elapsed.current >= 0.65) return;
    elapsed.current = Math.min(0.65, elapsed.current + Math.min(delta, 0.05));
    const remaining = 1 - elapsed.current / 0.65;
    rig.current.rotation.y = -Math.PI * remaining ** 3;
    rig.current.scale.setScalar(1 - 0.36 * remaining ** 3);
  });
  return <group ref={rig}>{children}</group>;
}

export default function City({
  destination,
  platform,
  accent,
  barber,
  running,
}: {
  platform: boolean;
  accent: string;
  barber: boolean;
  running: boolean;
  destination: string;
}) {
  return (
    <Canvas
      frameloop={running ? "always" : "demand"}
      camera={{ position: [0, 0, 7], fov: 41 }}
      dpr={[1, 1.25]}
    >
      <ambientLight intensity={1.35} />
      <directionalLight position={[-3, 6, 5]} intensity={2.5} />
      <pointLight position={[2, 3, 2]} color={accent} intensity={18} />
      <Arrival destination={destination}>
        {platform ? (
          <group position={[0, -1.63, 0]} rotation={[0.28, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[1.83, 1.68, 0.24, 64]} />
              <meshStandardMaterial color="#302d44" />
            </mesh>
            {[1.28, 1.74].map((radius) => (
              <mesh
                key={radius}
                rotation={[Math.PI / 2, 0, 0]}
                position={[0, 0.135, 0]}
              >
                <torusGeometry args={[radius, 0.037, 8, 64]} />
                <meshBasicMaterial color={accent} />
              </mesh>
            ))}
          </group>
        ) : barber ? (
          <group scale={1.15}>
            <Pole />
          </group>
        ) : (
          <Scene accent={accent} />
        )}
      </Arrival>
    </Canvas>
  );
}
