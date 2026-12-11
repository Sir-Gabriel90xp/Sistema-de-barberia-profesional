import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { CatmullRomCurve3, Vector3 } from "three";

// One continuous stripe instead of 240 separate meshes.
const stripe = new CatmullRomCurve3(
  Array.from(
    { length: 241 },
    (_, j) =>
      new Vector3(
        0.59 * Math.cos(j / 10),
        j / 80 - 1.5,
        0.59 * Math.sin(j / 10),
      ),
  ),
);
export default function Pole() {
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
        <mesh>
          <tubeGeometry args={[stripe, 192, 0.104, 8, false]} />
          <meshStandardMaterial color="#b8f64a" />
        </mesh>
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
