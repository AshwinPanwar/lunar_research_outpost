import * as THREE from "three"

export function disposeObject(object: THREE.Object3D) {

  object.traverse((child) => {

    if ((child as THREE.Mesh).isMesh) {

      const mesh = child as THREE.Mesh

      if (mesh.geometry) {
        mesh.geometry.dispose()
      }

      if (Array.isArray(mesh.material)) {

        mesh.material.forEach((m: THREE.Material) => {
          m.dispose()
        })

      } else if (mesh.material) {

        mesh.material.dispose()
      }
    }
  })

  object.removeFromParent()
}

