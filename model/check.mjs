import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
const b=readFileSync('../assets/maltese.glb')
const {scene,animations}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
console.log(animations.map(a=>[a.name,a.duration,a.tracks.length]))
const mixer=new T.AnimationMixer(scene)
mixer.clipAction(animations[0]).play()
for(const t of [0,1.417,3,5.99]){
 mixer.setTime(t);scene.updateMatrixWorld(true)
 let box=new T.Box3().setFromObject(scene,true)
 console.log(t,box.min.toArray(),box.max.toArray(),scene.getObjectByName('Head').quaternion.y,scene.getObjectByName('Eye1').scale.toArray())
}
