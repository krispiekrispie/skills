import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {useLayout, useScene, useStudio} from '../ctx';
import {FitText} from '../parts/FitText';
import {Bg} from '../parts/Bg';
import {usePop} from '../parts/anim';
import type {Obj3D, Scene} from '../types';

const PALETTE = ['#FB923C', '#A78BFA', '#22D3EE', '#F472B6', '#FDE047', '#4ADE80'];

const Prim: React.FC<{o: Obj3D; f: number; i: number}> = ({o, f, i}) => {
  const t = f / 30;
  const [x, y, z] = o.pos ?? [0, 0, 0];
  const s = o.scale ?? 1;
  const sc: [number, number, number] = typeof s === 'number' ? [s, s, s] : s;
  const anim = o.anim ?? 'spin';
  const px = anim === 'orbit' ? Math.cos(t * 1.4 + i) * Math.hypot(x, z) : x;
  const pz = anim === 'orbit' ? Math.sin(t * 1.4 + i) * Math.hypot(x, z) : z;
  const py = anim === 'bob' ? y + Math.sin(t * 3 + i) * 0.18 : y;
  const ry = anim === 'spin' ? t * 1.2 + i : 0;
  return (
    <mesh position={[px, py, pz]} rotation={[anim === 'spin' ? t * 0.6 : 0, ry, 0]} scale={sc}>
      {o.shape === 'sphere' ? <sphereGeometry args={[0.5, 40, 40]} /> : o.shape === 'box' ? <boxGeometry args={[0.8, 0.8, 0.8]} /> : o.shape === 'cone' ? <coneGeometry args={[0.5, 1, 32]} /> : o.shape === 'torus' ? <torusGeometry args={[0.5, 0.17, 24, 60]} /> : o.shape === 'cylinder' ? <cylinderGeometry args={[0.5, 0.5, 0.2, 40]} /> : <icosahedronGeometry args={[0.55, 0]} />}
      <meshStandardMaterial color={o.color ?? PALETTE[i % PALETTE.length]} roughness={0.35} metalness={0.05} />
    </mesh>
  );
};

const Hero: React.FC<{kind: 'blob' | 'robot' | 'cat'; color: string; f: number; speaking: boolean}> = ({kind, color, f, speaking}) => {
  const t = f / 30;
  const bob = Math.sin(t * 3) * 0.08;
  const open = speaking ? 0.2 + Math.abs(Math.sin(t * 13)) * 0.8 : 0;
  const blink = f % 100 > 94 ? 0.1 : 1;
  const robot = kind === 'robot';
  return (
    <group position={[0, bob - 0.2, 0]} rotation={[0, Math.sin(t * 1.2) * 0.45, 0]}>
      {robot ? (
        <>
          <mesh position={[0, 0, 0]}><boxGeometry args={[1.5, 1.4, 1.2]} /><meshStandardMaterial color={color} roughness={0.3} metalness={0.25} /></mesh>
          <mesh position={[0, 0.2, 0.61]}><boxGeometry args={[1.15, 0.7, 0.05]} /><meshStandardMaterial color="#0F172A" /></mesh>
          <mesh position={[0, 0.95, 0]}><cylinderGeometry args={[0.04, 0.04, 0.5]} /><meshStandardMaterial color="#94A3B8" /></mesh>
          <mesh position={[0, 1.25, 0]}><sphereGeometry args={[0.13, 20, 20]} /><meshStandardMaterial color="#F43F5E" emissive="#F43F5E" emissiveIntensity={0.6} /></mesh>
        </>
      ) : (
        <mesh scale={[1, 1.08, 1]}><sphereGeometry args={[1, 48, 48]} /><meshStandardMaterial color={color} roughness={0.4} /></mesh>
      )}
      {kind === 'cat'
        ? [-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.62, 0.95, 0]} rotation={[0, 0, -s * 0.35]}><coneGeometry args={[0.32, 0.6, 4]} /><meshStandardMaterial color={color} roughness={0.4} /></mesh>
          ))
        : null}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.36, robot ? 0.2 : 0.2, robot ? 0.66 : 0.88]} scale={[1, blink, 1]}>
          <mesh><sphereGeometry args={[robot ? 0.15 : 0.2, 24, 24]} /><meshStandardMaterial color={robot ? '#22D3EE' : '#fff'} emissive={robot ? '#22D3EE' : '#000'} emissiveIntensity={robot ? 0.8 : 0} /></mesh>
          {!robot ? <mesh position={[0.02, 0, 0.14]}><sphereGeometry args={[0.1, 16, 16]} /><meshStandardMaterial color="#1F1A2E" /></mesh> : null}
        </group>
      ))}
      <mesh position={[0, robot ? -0.22 : -0.2, robot ? 0.64 : 0.96]} scale={[1.2, 0.25 + open * 1.1, 0.5]}><sphereGeometry args={[0.12, 24, 24]} /><meshStandardMaterial color="#1F1A2E" /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (robot ? 0.95 : 1.02), -0.1, 0]} rotation={[0, 0, s * (0.5 + Math.sin(t * 4 + s) * 0.25)]}>
          <capsuleGeometry args={[0.13, 0.55, 8, 16]} /><meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.4, -1.12, 0.1]}><sphereGeometry args={[0.3, 20, 20]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>)}
    </group>
  );
};

const Planet: React.FC<{f: number}> = ({f}) => {
  const t = f / 30;
  return (
    <group rotation={[0.35, 0, 0.2]}>
      <mesh rotation={[0, t * 0.5, 0]}><sphereGeometry args={[1.3, 48, 48]} /><meshStandardMaterial color="#F472B6" roughness={0.5} /></mesh>
      <mesh rotation={[Math.PI / 2.3, 0, 0]}><torusGeometry args={[2.0, 0.12, 16, 90]} /><meshStandardMaterial color="#FDE68A" roughness={0.4} /></mesh>
      {[0, 1].map((i) => (
        <mesh key={i} position={[Math.cos(t * (1 + i * 0.6) + i * 3) * (2.6 + i * 0.6), Math.sin(t * (1 + i * 0.6)) * 0.5, Math.sin(t * (1 + i * 0.6) + i * 3) * (2.6 + i * 0.6)]}>
          <sphereGeometry args={[0.28 - i * 0.08, 24, 24]} /><meshStandardMaterial color={i ? '#22D3EE' : '#A78BFA'} />
        </mesh>
      ))}
    </group>
  );
};

const Cubes: React.FC<{f: number}> = ({f}) => {
  const t = f / 30;
  const cells: React.ReactNode[] = [];
  for (let ix = -2; ix <= 2; ix++)
    for (let iz = -2; iz <= 2; iz++) {
      const d = Math.hypot(ix, iz);
      cells.push(<mesh key={`${ix}${iz}`} position={[ix * 0.95, Math.sin(t * 3 - d * 0.9) * 0.45, iz * 0.95]}><boxGeometry args={[0.8, 0.8, 0.8]} /><meshStandardMaterial color={PALETTE[(ix + iz + 8) % PALETTE.length]} roughness={0.35} /></mesh>);
    }
  return <group rotation={[0.5, t * 0.35, 0]} scale={0.68}>{cells}</group>;
};

const Coins: React.FC<{f: number}> = ({f}) => {
  const t = f / 30;
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[(i - 1.5) * 1.15, Math.sin(t * 3 + i) * 0.25, 0]} rotation={[Math.PI / 2, 0, t * 3 + i]}>
          <cylinderGeometry args={[0.52, 0.52, 0.12, 48]} /><meshStandardMaterial color="#FACC15" roughness={0.25} metalness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

export const Scene3D: React.FC<{scene: Scene}> = ({scene}) => {
  const f = useCurrentFrame();
  const {width: w, height: h} = useVideoConfig();
  const L = useLayout();
  const {theme} = useStudio();
  const {lead, voiceFrames} = useScene();
  const pop = usePop(0);
  const speaking = voiceFrames > 0 && f >= lead && f < lead + voiceFrames;
  const preset = scene.preset ?? 'hero';
  const hero = scene.hero ?? {kind: 'blob'};
  const camZ = L.v ? 7.2 : 6.2;
  const canvasTop = Math.round(L.top + (scene.text ? L.ch * 0.2 : 0));
  const canvasH = Math.round(L.ch * (scene.text ? 0.8 : 1) + (L.v ? L.bottom * 0.15 : 0));
  return (
    <>
      <Bg variant={scene.bg ?? 'blobs'} seed={'s3d'} />
      <div style={{position: 'absolute', left: 0, top: canvasTop, width: w, height: canvasH, transform: `scale(${0.7 + pop * 0.3})`, opacity: pop}}>
        <ThreeCanvas width={w} height={canvasH} camera={{position: [0, 0.6, camZ], fov: 40}} style={{background: 'transparent'}} gl={{alpha: true}}>
          <ambientLight intensity={1.15} />
          <directionalLight position={[4, 6, 5]} intensity={2.4} />
          <pointLight position={[-4, -2, 3]} intensity={30} color={theme.accent2} />
          {preset === 'hero' ? <Hero kind={hero.kind} color={hero.color ?? theme.accent} f={f} speaking={speaking} /> : null}
          {preset === 'planet' ? <Planet f={f} /> : null}
          {preset === 'cubes' ? <Cubes f={f} /> : null}
          {preset === 'coins' ? <Coins f={f} /> : null}
          {(scene.objects3d ?? []).map((o, i) => <Prim key={i} o={o} f={f} i={i} />)}
        </ThreeCanvas>
      </div>
      {scene.text ? (
        <div style={{position: 'absolute', left: L.padX, top: L.top, width: L.cw, opacity: pop, transform: `translateY(${(1 - pop) * -40}px)`}}>
          <FitText text={scene.text} maxW={L.cw} maxH={L.ch * 0.2} max={100 * L.u} style={{fontFamily: theme.display, fontWeight: theme.weight, color: theme.fg, textShadow: theme.light ? 'none' : '0 6px 24px rgba(0,0,0,0.35)'}} />
        </div>
      ) : null}
      <div style={{display: 'none'}}>{h}</div>
    </>
  );
};
