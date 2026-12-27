
(()=>{
 const root=document.documentElement
 let button=document.querySelector('#season')
 const home=!!button
 if(!home){
   button=document.createElement('button')
   button.type='button'
   button.id='season'
   button.className='reading-theme'
   document.body.append(button)
 }
 button.setAttribute('role','switch')
 button.setAttribute('aria-label','Light mode')
 button.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24">
   <circle cx="12" cy="12" r="4.3"/>
   <path d="M12 1.5v2.3m0 16.4v2.3M1.5 12h2.3m16.4 0h2.3M4.6 4.6l1.6 1.6m11.6 11.6 1.6 1.6M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>
 </svg><svg aria-hidden="true" viewBox="0 0 24 24">
   <path d="M20.8 14.1A9.1 9.1 0 0 1 9.9 3.2 9.1 9.1 0 1 0 20.8 14.1Z"/>
 </svg><span aria-hidden="true"></span>`
 const snow=new Image()
 if(home)snow.src='/portfolio/photos/peru-winter.webp'
 function apply(light){
   root.classList.toggle('winter',light)
   button.setAttribute('aria-checked',String(light))
   button.title=light?'Switch to dark mode':'Switch to light mode'

 }
 try{apply(localStorage.getItem('portfolio-theme')==='light')}catch{apply(false)}
 // Keep the same constellation as the theme changes. The mountain layer
 // and these particles sit behind the portrait and typography.
 if(home){
   const scene=document.createElement('div')
   scene.className='mountain-weather'
   scene.setAttribute('aria-hidden','true')
   for(const kind of ['stars','flurries']){
     const field=document.createElement('div')
     field.className=kind
     const stars=kind==='stars'
     const count=stars?64:36
     for(let i=0;i<count;i++){
       const dot=document.createElement('b')
       const size=stars?1+Math.random()**2*1.55:1.5+Math.random()*2
       const period=stars?4+Math.random()*6:13+Math.random()*12
       dot.style.left=Math.random()*100+'%'
       dot.style.top=stars?Math.random()*100+'%':'0'
       dot.style.width=size+'px'
       dot.style.animationDuration=period+'s'
       dot.style.animationDelay=-Math.random()*period+'s'
       field.append(dot)
     }
     scene.append(field)
   }
   document.querySelector('main').append(scene)
 }
 // A single transparent snapshot keeps the particles independent of page content.
 function weatherLayer(light){
   const layer=document.createElement('div')
   layer.setAttribute('aria-hidden','true')
   const dots=[]
   const count=Math.min(180,Math.ceil(innerWidth/(light?7:11)))
   for(let i=0;i<count;i++){
     const x=Math.random()*100
     const y=Math.random()*(light?100:43)
     const size=(light?1.2:0.8)+Math.random()**2*(light?2.4:1.25)
     if(!light&&size>1.9){
       dots.push(`radial-gradient(circle at ${x}% ${y}%,#c6e5ff55,transparent ${size*3.6}px)`)
     }
     dots.push(`radial-gradient(circle at ${x}% ${y}%,rgba(255,255,255,${.48+Math.random()*.27}) ${size*.64}px,transparent ${size}px)`)
   }
   layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9999;view-transition-name:weather'
   layer.style.backgroundImage=dots.join(',')
   return layer
 }
 let switching=false
 button.onclick=async()=>{
   if(switching)return
   switching=true
   const light=!root.classList.contains('winter')
   const update=()=>{
     apply(light)
     try{localStorage.setItem('portfolio-theme',light?'light':'dark')}catch{}
   }
   try{
     if(light&&home)await snow.decode().catch(()=>{})
     if(!document.startViewTransition||document.body.classList.contains("motionPaused")||matchMedia('(prefers-reduced-motion:reduce)').matches)return update()
     const weather=home&&!light?null:weatherLayer(light)
     root.classList.add('season-change')
     try{
       await document.startViewTransition(()=>{
         update()
         if(weather)document.body.append(weather)
       }).finished
     }finally{weather?.remove()}
   }finally{root.classList.remove('season-change');switching=false}
 }
})()
