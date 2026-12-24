import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import bytes from '../assets/maltese.glb'
async function mount(){
 const host=document.querySelector('.maltese')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer,'')
 const camera=new T.OrthographicCamera(-1.75,1.75,1.75,-1.75,.1,20)
 camera.position.set(0,1.53,7)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const key=new T.DirectionalLight(0xfff3e5,2.05)
 key.position.set(-3,5,4)
 scene.add(key,new T.HemisphereLight(0xfffaff,0xffe4d2,1.68))
 const mixer=new T.AnimationMixer(scene)
 mixer.clipAction(animations[0]).play()
 const draw=()=>renderer.render(scene,camera)
 const resize=()=>{
  const size=Math.min(720,Math.ceil(host.clientWidth*Math.min(devicePixelRatio,2)))
  renderer.setSize(size,size,false)
  draw()
 }
 resize()
 host.append(renderer.domElement)
 host.querySelector('img').hidden=true
 renderer.domElement.addEventListener('webglcontextlost',()=>{host.querySelector('img').hidden=false;renderer.domElement.hidden=true;cancelAnimationFrame(frame)})
 new ResizeObserver(resize).observe(host)
 let visible=false,frame,last
 function tick(now){
  frame=requestAnimationFrame(tick)
  if(now-last<32)return
  mixer.update(Math.min(.08,(now-last)/1000))
  last=now
  draw()
 }
 function sync(){
  cancelAnimationFrame(frame)
  if(visible&&!motion.matches&&!document.hidden&&!renderer.domElement.hidden){
   last=performance.now()
   frame=requestAnimationFrame(tick)
  }
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(host)
 motion.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
}
mount().catch(error=>console.warn('Using the static Maltese',error))
