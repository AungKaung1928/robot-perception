import { useEffect, useState } from 'react'
import { views, facts, STEP_TEXT, type SceneData, type Walkthrough } from '../content/pixelFall'
import { useLang } from '../i18n'
import { ramp } from '../lib/pixelFall'

const steps = ['picture', 'boxes', 'camera', 'check'] as const
const project = ([x,y]: number[]) => [480 + x*.96 + y*.38, 210 + x*.16 - y*.61]
const line = (a: number[], b: number[]) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />

function Table() {
  return <g stroke="var(--hairline-strong)" strokeWidth=".8">
    <polygon points={[[-150,150],[150,150],[150,-150],[-150,-150]].map(p => project(p).join(',')).join(' ')} fill="var(--surface-2)" />
    {[-150,-100,-50,0,50,100,150].map(x => <g key={x}>
      {line(project([x,-150]), project([x,150]))}
      {line(project([-150,x]), project([150,x]))}
    </g>)}
  </g>
}

function Picture({scene,paint,selected,choose,boxes}: {
  scene: SceneData; paint: 'plain'|'painted'; selected?: number; choose?: (i:number)=>void; boxes: boolean
}) {
  const shot = scene[paint]
  return <>
    <image href={shot.image} width="192" height="192" />
    {boxes && shot.found.map(({box:[x,y,r,b]}, i) => <g key={i} onClick={() => choose?.(i)}
      style={{cursor:choose ? 'pointer' : 'default'}}>
      <rect x={x} y={y} width={r-x} height={b-y} fill="transparent"
        stroke={i===selected ? '#ffdb56' : '#f4ffff'} strokeWidth={i===selected ? 2.5 : .8}/>
      {choose && <text x={x} y={y-2} fontSize="10" fontWeight="bold" fill="white" stroke="#12233c" strokeWidth="3" paintOrder="stroke">{i+1}</text>}
    </g>)}
  </>
}

export function RayLab({data,scene,view}: {data:Walkthrough;scene:SceneData;view:number}) {
  const lang = useLang(), ja = lang==='ja'
  const t = STEP_TEXT[lang], f = facts(data,scene,'plain')
  const found = scene.plain.found
  const worst = found.findIndex(o => o.error_mm===f.worst)

  const [running,setPlay] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [time,setTime] = useState(running ? 0 : view===1 ? (worst+.5)/found.length : view===2 ? .5 : 1)
  const play = running && time<1
  const inspect = view===1, paint = view===2
  const end = inspect ? (worst+.5)/found.length : paint ? .5 : 1
  const seek = (n:number) => {setPlay(false);setTime(n)}
  useEffect(() => {
    if (!play) return
    let id = 0, last = performance.now()
    const tick = (now:number) => {
      const dt = Math.max(0, Math.min(80, now-last))
      last = now
      setTime(v => Math.min(1,v + dt/10000))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  },[play])

  const n = Math.min(3,Math.floor(time*4)), step = t[steps[n]]
  const split = time
  const active = inspect ? Math.min(found.length-1,Math.floor(time*found.length)) : worst
  const choose = (i:number) => {seek((i+.5)/found.length)}
  const pick = (v:number) => inspect ? choose(Math.min(found.length-1,Math.floor(v*found.length))) : seek(v)
  const [x,y,r,b] = found[active].box
  const zoom = Math.max(r-x,b-y)*1.35
  const label = views[lang][view]
  return <div className="lab">
    <svg className="diagram" viewBox="0 0 720 370" aria-label={label} role="img">
      {paint ? <>
        <defs><clipPath id="split"><rect width={192*split} height="192"/></clipPath></defs>
        <g transform="translate(197 22) scale(1.7)">
          <Picture scene={scene} paint="painted" boxes/>
          <g clipPath="url(#split)"><Picture scene={scene} paint="plain" boxes/></g>
          <path stroke="white" strokeWidth="2" d={`M${192*split} 0v192`}/>
          <circle cx={192*split} cy="96" r="8" fill="white"/>
        </g>
        <text x="98" y="175" className="big">{found.length}</text>
        <text x="98" y="210">{ja?'無地':'Plain'}</text>
        <text x="622" y="175" className="big miss">{scene.painted.found.length}</text>
        <text x="622" y="210">{ja?'模様あり':'Patterned'}</text>
      </> : inspect ? <>
        <g transform="translate(40 12) scale(1.8)"><Picture scene={scene} paint="plain" boxes selected={active} choose={choose}/></g>
        <path d={`M${40+r*1.8} ${12+(y+b)*.9} H408 L469 135`} stroke="var(--bad-ink)" strokeWidth="2" fill="none"/>
        <svg x="467" y="34" width="202" height="202" viewBox={[(x+r-zoom)/2,(y+b-zoom)/2,zoom,zoom].join(' ')}>
          <Picture scene={scene} paint="plain" boxes selected={active}/>
        </svg>
        <text x="568" y="282">{ja?'検出枠':'Box'} {active+1}</text>
        <text x="568" y="328" className="big">{found[active].error_mm?.toFixed(1) ?? '—'} mm</text>
      </> : <>
        <Table/>
        <text x="476" y="34">{ja?'テーブル · 50 mm 方眼':'Table  /  50 mm grid'}</text>
        <g transform="translate(18 54) scale(1.32)"><Picture scene={scene} paint="plain" boxes={n>0} selected={worst}/></g>
        <text x="145" y="343">{t.picture.name}</text>
        {found.map(({box:[l,u,right,bottom],object,xy_mm},i)=>{
          if (object<0) return null
          const a = [18+(l+right)*.66,54+(u+bottom)*.66], p = project(xy_mm)
          const [tx,ty] = project(scene.objects[object].xy_mm)
          const k = ramp(time,.5,.74), hot = i===worst
          const tip = p.map((v,j)=>a[j]+(v-a[j])*k)
          return <g key={i} stroke={hot?'var(--bad-ink)':'var(--accent)'} strokeWidth={hot?3:1.4}>
            <path d={`M${tx-5} ${ty}h10m-5 -5v10`} stroke="var(--ink)" strokeWidth="2"/>
            {n>=2 && <g opacity={hot?1:.48}>{line(a,tip)}<circle cx={tip[0]} cy={tip[1]} r={hot?6:3} fill="currentColor"/></g>}
            {n===3 && hot && <>{line(p,[tx,ty])}<path d={`M${p.join(' ')} L510 74h21`} fill="none" strokeWidth="1.6"/>
              <text x="597" y="80" className="miss" stroke="none">{f.worst.toFixed(1)} mm</text></>}
          </g>
        })}
      </>}
    </svg>
    {paint && <input id="paint-divider" className="divider" aria-label={label} type="range" min="0" max="1000" value={Math.round(split*1000)} onChange={e=>seek(+e.target.value/1000)}/>}
    <div className="lab-info">
      {inspect ? <>
        <h2>{ja?'位置誤差':'Position error'}</h2>
        {found.map((o,i)=><button key={i} id={`detect-${i}`} aria-pressed={i===active} onClick={()=>choose(i)}>
          <span>{i+1} · {(ja?['直方体','円柱','球']:['Box','Cylinder','Sphere'])[o.class]}</span>
          <b>{o.error_mm?.toFixed(1) ?? '—'} mm</b>
        </button>)}
      </> : <>
        <span className="eyebrow">{paint?t.peaks.name:step.name}</span>
        <strong>{paint?`${found.length} → ${scene.painted.found.length}`:step.value(f)}</strong>
        <b>{paint?t.peaks.unit:step.unit}</b>
        <p>{paint?t.scores.text(f,'painted'):step.text(f,'plain')}</p>
        {!paint && <small>{ja?'＋ 正解位置　● 推定位置':'+ True position　● Estimate'}</small>}
      </>}
    </div>
    <div className="lab-controls">
      {view===0 && <div className="stages">{steps.map((s,i)=><button key={s} id={'ray-'+s} aria-pressed={i===n} onClick={()=>seek(i===3?1:(i+.8)/4)}>{t[s].name}</button>)}</div>}
      <button id="lab-play" onClick={()=>{if(play) pick(time);else {if(time>=1)setTime(0);setPlay(true)}}}>{play?(ja?'一時停止':'Pause'):(ja?'再生':'Play')}</button>
      <input id="lab-time" type="range" min="0" max={inspect ? found.length-1 : 1000} aria-label={label} value={inspect ? active : Math.round(time*1000)} onChange={e=>inspect ? choose(+e.target.value) : seek(+e.target.value/1000)}/>
      <button id="lab-reset" onClick={()=>pick(view===0 ? n===3 ? 0 : (n+1.6)/4 : end)}>{paint?(ja?'中央':'Centre'):inspect?t.check.unit:n===3?(ja?'最初へ':'Restart'):(ja?'次へ':'Next step')}</button>
    </div>
  </div>
}
