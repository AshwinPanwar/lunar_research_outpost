import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"

export class CharacterControls {

    

    model: THREE.Group
    mixer: THREE.AnimationMixer
    animationsMap: Map<string, THREE.AnimationAction>
    orbitControl: OrbitControls
    camera: THREE.Camera
    currentAction: string

    terrain: THREE.Object3D
    // private rocks: THREE.Object3D
    rocks: THREE.Object3D[]

    toggleRun: boolean = true

    walkDirection = new THREE.Vector3()
    rotateAngle = new THREE.Vector3(0, 1, 0)
    rotateQuaternion = new THREE.Quaternion()
    cameraTarget = new THREE.Vector3()

    raycaster = new THREE.Raycaster()
    downVector = new THREE.Vector3(0, -1, 0)

    fadeDuration = 0.2
    runVelocity = 1.2
    walkVelocity = 1

    constructor(
        model: THREE.Group,
        mixer: THREE.AnimationMixer,
        animationsMap: Map<string, THREE.AnimationAction>,
        orbitControl: OrbitControls,
        camera: THREE.Camera,
        currentAction: string,
        terrain: THREE.Object3D,
        rocks: THREE.Object3D[]
    ) {
        this.model = model
        this.mixer = mixer
        this.animationsMap = animationsMap
        this.orbitControl = orbitControl
        this.camera = camera
        this.currentAction = currentAction
        this.terrain = terrain
        this.rocks = rocks

        this.animationsMap.forEach((value, key) => {
            if (key === currentAction) value.play()
        })
    }

    public update(delta: number, keysPressed: any) {

    const moving =
        keysPressed["w"] ||
        keysPressed["a"] ||
        keysPressed["s"] ||
        keysPressed["d"]

    let play = moving
        ? (this.toggleRun ? "Run" : "Walk")
        : "Idle"

    if (this.currentAction !== play) {
        const toPlay = this.animationsMap.get(play)
        const current = this.animationsMap.get(this.currentAction)

        current?.fadeOut(this.fadeDuration)
        toPlay?.reset().fadeIn(this.fadeDuration).play()

        this.currentAction = play
    }

    this.mixer.update(delta)

    if (!moving) return

    const angleYCameraDirection = Math.atan2(
        this.camera.position.x - this.model.position.x,
        this.camera.position.z - this.model.position.z
    )

    const directionOffset = this.directionOffset(keysPressed)

    this.rotateQuaternion.setFromAxisAngle(
        this.rotateAngle,
        angleYCameraDirection + directionOffset
    )

    this.model.quaternion.rotateTowards(this.rotateQuaternion, 0.2)

    this.camera.getWorldDirection(this.walkDirection)
    this.walkDirection.y = 0
    this.walkDirection.normalize()
    this.walkDirection.negate() 
    this.walkDirection.applyAxisAngle(this.rotateAngle, directionOffset)

    const velocity = this.currentAction === "Run"
        ? this.runVelocity
        : this.walkVelocity

    const moveX = this.walkDirection.x * velocity * delta
    const moveZ = this.walkDirection.z * velocity * delta

    // ===== ROCK BLOCK =====
    // ---------- ROCK COLLISION ----------
this.raycaster.set(
  this.model.position.clone().add(new THREE.Vector3(0, 1, 0)),
  this.walkDirection
)

// IMPORTANT: use intersectObjects (array), not intersectObject
const hits = this.raycaster.intersectObjects(this.rocks, true)

// if nothing in front → allow movement
if (hits.length === 0 || hits[0].distance > 0.6) {
  this.model.position.x += moveX
  this.model.position.z += moveZ
}

    // ===== TERRAIN FOLLOW =====
    this.raycaster.set(
        this.model.position.clone().add(new THREE.Vector3(0, 4, 0)),
        this.downVector
    )

    const groundHit = this.raycaster.intersectObject(this.terrain, true)

    if (groundHit.length > 0) {
        this.model.position.y = groundHit[0].point.y
    }

    this.updateCameraTarget(moveX, moveZ)
}

    private updateCameraTarget(moveX: number, moveZ: number) {

        this.camera.position.x += moveX
        this.camera.position.z += moveZ

        this.cameraTarget.set(
            this.model.position.x,
            this.model.position.y + 1,
            this.model.position.z
        )

        this.orbitControl.target = this.cameraTarget
    }

    private directionOffset(keysPressed: any) {

        if (keysPressed["w"]) {
            if (keysPressed["a"]) return Math.PI / 4
            if (keysPressed["d"]) return -Math.PI / 4
            return 0
        }

        if (keysPressed["s"]) {
            if (keysPressed["a"]) return Math.PI / 4 + Math.PI / 2
            if (keysPressed["d"]) return -Math.PI / 4 - Math.PI / 2
            return Math.PI
        }

        if (keysPressed["d"]) return Math.PI / 2
        if (keysPressed["a"]) return -Math.PI / 2

        return 0
    }
}