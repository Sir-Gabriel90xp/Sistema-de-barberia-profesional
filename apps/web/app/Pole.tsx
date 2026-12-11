import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
function Model() {
  const ref = useRef<Group>(null);
  useFrame(({ clock, pointer }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.elapsedTime * 0.55;
      ref.current.rotation.x = pointer.y * 0.28;
    }
  });
  return (
    <group rotation={[0, 0, -0.36]}>
      <group ref={ref}>
        <mesh>
          <cylinderGeometry args={[0.59, 0.59, 2.5, 80]} />
          <meshStandardMaterial color="#161916" />
        </mesh>
        {Array.from({ length: 240 }, (_, j) => {
          const a = j * 0.1;
          return (
            <mesh
              key={j}
              position={[
                0.589 * Math.cos(a),
                j / 80 - 1.5,
                0.589 * Math.sin(a),
              ]}
              rotation={[0, -a, 0]}
            >
              <boxGeometry args={[0.012, 0.34, 0.064]} />
              <meshStandardMaterial color="#b8f64a" />
            </mesh>
          );
        })}
        {[-1, 1].map((sign) => (
          <group key={sign} position={[0, sign * 1.45, 0]}>
            <mesh scale={[1, 0.66, 1]}>
              <sphereGeometry args={[0.674, 48, 32]} />
              <meshStandardMaterial
                metalness={0.72}
                roughness={0.25}
                color="#a7aca6"
              />
            </mesh>
            {[0, 0.15, 0.28].map((d, j) => (
              <mesh key={d} position={[0, -sign * d, 0]}>
                <cylinderGeometry args={[0.72, 0.72, 0.105, 64]} />
                <meshStandardMaterial
                  color={j === 1 ? "#b8f64a" : "#505350"}
                  metalness={0.48}
                  roughness={0.2}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
export default function Pole() {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 41 }} dpr={[1, 1.5]}>
      <ambientLight intensity={0.67} />
      <directionalLight position={[4, 6, 4]} intensity={3} />
      <pointLight position={[-3, 2, 1]} intensity={37} color="#bbff55" />
      <Model />
    </Canvas>
  );
}
