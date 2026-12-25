'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface CameraRigProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
}

const CAMERA_DISTANCE = 12;
const CAMERA_HEIGHT = 6.2;

export default function CameraRig({ playerPosRef, playerYawRef }: CameraRigProps) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, CAMERA_HEIGHT, CAMERA_DISTANCE));
  const lookTarget = useRef(new THREE.Vector3(0, 1.2, 0));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const smoothing = 1 - Math.exp(-5.5 * dt);

    const yaw = playerYawRef.current;
    const target = playerPosRef.current;

    desiredPos.current.set(
      target.x + Math.sin(yaw) * CAMERA_DISTANCE,
      target.y + CAMERA_HEIGHT,
      target.z + Math.cos(yaw) * CAMERA_DISTANCE
    );

    camera.position.lerp(desiredPos.current, smoothing);

    lookTarget.current.lerp(
      new THREE.Vector3(
        target.x - Math.sin(yaw) * 2.5,
        target.y + 1.2,
        target.z - Math.cos(yaw) * 2.5
      ),
      smoothing
    );
    camera.lookAt(lookTarget.current);
  });

  return null;
}
