import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

export const machines: THREE.Object3D[] = []

export function loadMachineGLTF(
  scene: THREE.Scene,
  path: string,                 // <-- "models/Rover.glb"
  position: THREE.Vector3,
  scale = 1
) {
  const loader = new GLTFLoader()

  loader.load(path, (gltf) => {

    const rover = gltf.scene  

    rover.position.copy(position)
    rover.scale.setScalar(scale)

    rover.traverse((obj: any) => {
      if (obj.isMesh) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    })
    rover.position.set(0,0,-3)
    scene.add(rover)
    machines.push(rover)
  })
}

export function createMachineGeometry(
  scene: THREE.Scene,
  x: number,
  z: number
) {
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2, 1, 2),
    new THREE.MeshStandardMaterial({ color: 0x5555ff })
  )

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 2),
    new THREE.MeshStandardMaterial({ color: 0xaaaaaa })
  )

  top.position.y = 1.5
  base.add(top)

  base.position.set(x, 0.5, z)

  scene.add(base)
  machines.push(base)
}