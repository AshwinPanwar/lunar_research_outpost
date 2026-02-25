import * as THREE from "three" 
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { CharacterControls } from "./characterControls"
import { machines, loadMachineGLTF, createMachineGeometry } from "./machines"
import { disposeObject } from "./disposeUtils" 
import GUI from "lil-gui"


const gui = new GUI()

const debug = {
  disposeRocks: () => {
    rockLODs.forEach(r => disposeObject(r))
    rockLODs.length = 0
    console.log("Rocks disposed")
  },

  disposeMachines: () => {
    machines.forEach(m => disposeObject(m))
    machines.length = 0
    console.log("Machines disposed")
  },
   
  disposeAll: () => {
    rockLODs.forEach(r => disposeObject(r))
    machines.forEach(m => disposeObject(m))
    rockLODs.length = 0
    machines.length = 0
    console.log("Scene cleaned")
  }
}

gui.add(debug, "disposeRocks").name("Remove Rocks")
gui.add(debug, "disposeMachines").name(" Remove Machines")
gui.add({ clearStars: () => disposeObject(partical) }, "clearStars")
gui.add({ clearEarth: () => disposeObject(earth) }, "clearEarth")
gui.add(debug, "disposeAll").name("Clear Scene")
gui.add({ toggleCamera: () => cinematicMode = !cinematicMode }, "toggleCamera")

let cinematicMode = false

window.addEventListener("keydown", (e) => {
  if (e.key === "c") {
    cinematicMode = !cinematicMode
  }
})

let scene = new THREE.Scene()   
scene.background = new THREE.Color(0x000000)
//fog 
scene.fog = new THREE.Fog(0xffffff , 1 ,50)

let camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight , 0.9, 1000)
camera.position.z = 9
camera.position.y = 2

const renderer = new THREE.WebGLRenderer()
renderer.setSize(window.innerWidth , window.innerHeight)
document.body.appendChild(renderer.domElement)

renderer.shadowMap.enabled = true

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth , window.innerHeight)
})


const curve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,1,0),
    new THREE.Vector3(0, 6, 20),     
    new THREE.Vector3(10, 5, 10),    
    new THREE.Vector3(15, 4, 0),     
    new THREE.Vector3(10, 5, -15),   
    new THREE.Vector3(0, 6, -20),    
    new THREE.Vector3(-15, 5, -10),  
    new THREE.Vector3(-10, 6, 5),    
    new THREE.Vector3(0, 1, 0)
  ],
   true
);

const points: THREE.Vector3[] = curve.getPoints(100)
const line = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints(points),
  new THREE.LineBasicMaterial({color: 0xffff00})
);
scene.add(line);

let progress =0;

const mouse = new THREE.Vector2()
const raycaster = new THREE.Raycaster()
window.addEventListener("mousemove", (event) => {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1
})


window.addEventListener("click", () => {
  raycaster.setFromCamera(mouse, camera)
  const intersects = raycaster.intersectObjects(rockLODs, true)

  if (intersects.length > 0) {
    const rock = intersects[0].object.parent as THREE.LOD
    scene.remove(rock)
  }
})


loadMachineGLTF( scene,"models/Rover.glb",
  new THREE.Vector3(10, 0, -5),0.2
)

const earthTexture = new THREE.TextureLoader().load("https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg")

const earth = new THREE.Mesh(
  new THREE.SphereGeometry(5, 64, 64),
  new THREE.MeshStandardMaterial({
    map: earthTexture
  })
)

earth.position.set(15, 8, -20)
scene.add(earth) 


//disposeObject(earth)


new GLTFLoader().load("models/ALL.glb", (gltf) => {

  const model = gltf.scene
  model.traverse((obj: any) => {
    if (obj.isMesh) obj.castShadow = true
  })

  scene.add(model)

  const mixer = new THREE.AnimationMixer(model)

  const animationsMap = new Map<string, THREE.AnimationAction>()

  gltf.animations.forEach(clip => {
    const action = mixer.clipAction(clip)
  
    animationsMap.set("Walk", action)
    animationsMap.set("Idle", action)   // temporary
    animationsMap.set("Run", action)    // temporary
  //   console.log("Total Animations:", gltf.animations.length)
  // console.log(gltf.animations)
  })

  characterControls = new CharacterControls(
    model,
    mixer,
    animationsMap,
    control,
    camera,
    "Idle",
    ground,
    rockLODs
  )
  
}) 




let characterControls: CharacterControls | null = null
const keysPressed: any = {}

window.addEventListener("keydown", (e) => {
  keysPressed[e.key.toLowerCase()] = true
})

window.addEventListener("keyup", (e) => {
  keysPressed[e.key.toLowerCase()] = false
})



//orbit control 
const control = new OrbitControls(camera , renderer.domElement)
control.enableDamping = true 

const loader = new THREE. TextureLoader();
const texture = loader.load("image/moonland.jpeg" );

texture.wrapS = THREE. RepeatWrapping; // Horizontal repeat
texture.wrapT = THREE. RepeatWrapping; // Vertical repeat
texture.repeat.set(1, 1); 

//  Create ground

const geo = new THREE.PlaneGeometry(40, 40, 100, 100); 
const material = new THREE.MeshStandardMaterial({map: texture,roughness: 1,metalness: 0});

const position = geo.attributes.position.array;

for (let i = 0; i < position.length; i += 3) {
  const x = position[i];
  const y = position[i + 1];

  // simple height noise
  const height = Math.sin(x * 0.5) * Math.cos(y * 0.5) * 0.5;
  position[i + 2] = height;
}

geo.attributes.position.needsUpdate = true;
geo.computeVertexNormals(); 


const ground = new THREE.Mesh(geo, material);
ground.rotation.x = -Math.PI / 2
ground.receiveShadow = true
scene.add(ground)




//stars 
const geometry = new THREE.BufferGeometry()
const count = 1000 
const positions = new Float32Array(count * 3)

for (let i = 0 ; i < count *3 ; i++ ){
  positions[i] = (Math.random() - 0.5 )* 200
}
geometry.setAttribute('position' , new THREE.BufferAttribute(positions, 3))

const partical = new THREE.Points(geometry , new THREE.PointsMaterial({size: 0.03 , color: 0xffffff}))
scene.add(partical)  


//disposeObject(partical)


 // rocks


const rockLODs: THREE.LOD[] = []

for (let i = 0; i < 300; i++) {

  const x = (Math.random() - 0.5) * 35
  const z = (Math.random() - 0.5) * 35

  const lod = new THREE.LOD()

  // ---------- HIGH ----------
  const highMesh = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.7, 0),
    new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 1 })
  )
  highMesh.castShadow = true
  highMesh.receiveShadow = true

  lod.addLevel(highMesh, 0)

  // ---------- MID ----------
  const midMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.7, 1),
    new THREE.MeshLambertMaterial({ color: 0x888888 })
  )
  midMesh.castShadow = true
  midMesh.receiveShadow = true

  lod.addLevel(midMesh, 15)

  // ---------- LOW ----------
  const lowMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.7, 0),
    new THREE.MeshBasicMaterial({ color: 0x888888 })
  )
  lowMesh.castShadow = true
  lowMesh.receiveShadow = true

  lod.addLevel(lowMesh, 30)

  lod.position.set(x, 0.2, z)
  lod.rotation.y = Math.random() * Math.PI

  const scale = Math.random() * 0.6 + 0.4
  lod.scale.set(scale, scale, scale)

  scene.add(lod)
  rockLODs.push(lod)
}
//  rocks lod


const lod = new THREE.LOD()

const geohigh = new THREE.IcosahedronGeometry(2,3);
const matHigh = new THREE.MeshPhysicalMaterial()
const meshHigh = new THREE.Mesh(geohigh , matHigh)
meshHigh.castShadow = true 
lod.addLevel(meshHigh, 0)



const geoMid = new THREE.IcosahedronGeometry(2,1)
const matMid = new THREE.MeshLambertMaterial({map: texture})
const meshMid = new THREE.Mesh(geoMid , matMid)
meshMid.castShadow =true
lod.addLevel(meshMid, 10) 



const geoLow = new THREE.IcosahedronGeometry(2,0)
const matLow = new THREE.MeshBasicMaterial({map: texture})
const meshLow = new THREE.Mesh(geoLow, matLow)
lod.addLevel(meshLow, 20)
meshLow.castShadow = true

lod.position.set(5,0,3)


scene.add(lod)
function randomColor() {
  return new THREE.Color(
    Math.random(),
    Math.random(),
    Math.random()
  )
}
window.addEventListener("click", () => {

  raycaster.setFromCamera(mouse, camera)

  const hits = raycaster.intersectObject(lod, true)

  if (hits.length === 0) return

  const mesh = hits[0].object as THREE.Mesh

  const mat = mesh.material as THREE.MeshStandardMaterial
  mat.color.set(randomColor())

})

// light
function light() {
const dlight = new THREE.DirectionalLight(0x00ffff, 3)  
  dlight.visible = true
  dlight.position.set(5,3,5)
  dlight.castShadow = true;
  scene.add(dlight)  

const Alight = new THREE.AmbientLight(0xffffff, 1)
 Alight.visible = true 
 scene.add(Alight)
}

createMachineGeometry(scene, 5, 5)
createMachineGeometry(scene, -8, 3)

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate) 
  
  const delta = clock.getDelta()

  lod.update(camera)
  rockLODs.forEach(lod => lod.update(camera))


  if (characterControls) { 
    characterControls.update(delta, keysPressed)
  } 
  control.update()

  raycaster.setFromCamera(mouse, camera)
  const intersects = raycaster.intersectObjects(rockLODs, true)

  rockLODs.forEach(lod => {
    lod.scale.set(1, 1, 1)
  })

  if (intersects.length > 0) {
    const hovered = intersects[0].object.parent as THREE.LOD
    hovered.scale.set(1.3, 1.3, 1.3)
  }
  
   raycaster.setFromCamera(mouse, camera)
   //const hits = raycaster.intersectObjects(machines, true)
  
   machines.forEach(m => m.scale.set(1,1,1))
  
  if (cinematicMode) {

  progress += 0.0008
  if (progress > 1) progress = 0

  const pos = curve.getPoint(progress)
  camera.position.copy(pos)

  const lookAt = curve.getPoint((progress + 0.01) % 1)
  camera.lookAt(lookAt)

} else {

  control.update()
}

  partical.rotation.x += 0.001
  partical.rotation.y += 0.001   

  earth.rotation.x += 0.01
  earth.rotation.y += 0.01
 
  renderer.render(scene , camera)
} 
 

light()
animate()
