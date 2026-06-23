import * as THREE from 'three';
import type { Planet, PlanetType } from '../sim/types';

/** Código de "bioma" usado pelo shader para colorir a superfície. */
function typeCode(t: PlanetType): number {
  switch (t) {
    case 'terrano': case 'oceano': return 0;
    case 'deserto': return 1;
    case 'gelo': case 'tundra': return 2;
    case 'lava': return 3;
    case 'venusiano': return 4;
    case 'gigante_gasoso': case 'gigante_gelo': return 6;
    default: return 5; // rochoso / anao
  }
}

/** Paleta (3 cores) por tipo, lida pelo shader. */
function palette(t: PlanetType): [THREE.Color, THREE.Color, THREE.Color] {
  const c = (h: string) => new THREE.Color(h);
  switch (t) {
    case 'terrano': return [c('#1d5fa8'), c('#3f7d3a'), c('#8a6b43')];
    case 'oceano': return [c('#14517f'), c('#2f8f6a'), c('#cfe9f5')];
    case 'deserto': return [c('#c98f4a'), c('#e0bd7a'), c('#8a5a30')];
    case 'tundra': return [c('#7e95a0'), c('#aebfb0'), c('#eaf2f5')];
    case 'gelo': return [c('#a9cfe0'), c('#dcecf5'), c('#ffffff')];
    case 'lava': return [c('#2a1410'), c('#5a2418'), c('#ff5a1e')];
    case 'venusiano': return [c('#c9a24a'), c('#e6cf8a'), c('#9a7a36')];
    case 'gigante_gasoso': return [c('#c9a06a'), c('#9a7448'), c('#e6d2a8')];
    case 'gigante_gelo': return [c('#5f9fc4'), c('#7fb4d6'), c('#cfe6f2')];
    default: return [c('#7a7068'), c('#9a8e82'), c('#5a5048')];
  }
}

const VERT = /* glsl */`
  varying vec3 vPos;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
    vPos = position;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAG = /* glsl */`
  precision highp float;
  varying vec3 vPos;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  uniform float uType, uSeed, uCiv, uHasAtm, uIce;
  uniform vec3 uA, uB, uC, uAtm;

  float hash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){
    vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),
                   mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                   mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  float fbm(vec3 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){v+=a*noise(p);p*=2.02;a*=0.5;} return v; }

  void main(){
    vec3 p = normalize(vPos);
    vec3 sp = p + uSeed;
    float lat = abs(p.y);
    vec3 col;

    if (uType < 0.5) {                 // terrano/oceano: continentes + oceanos + calotas
      float h = fbm(sp*2.3);
      float land = smoothstep(0.46, 0.54, h);
      vec3 landc = mix(uB, uC, fbm(sp*7.0));
      col = mix(uA, landc, land);
      float ice = smoothstep(0.62, 0.8, lat + (h-0.5)*0.3);
      col = mix(col, vec3(0.93,0.96,1.0), ice);
    } else if (uType < 1.5) {          // deserto
      col = mix(uA, uB, fbm(sp*4.0));
      col = mix(col, uC, smoothstep(0.55,0.7, fbm(sp*9.0)));
    } else if (uType < 2.5) {          // gelo/tundra
      col = mix(uA, uB, fbm(sp*3.5));
      col = mix(col, uC, smoothstep(0.45,0.7, fbm(sp*6.0)+lat*0.3));
    } else if (uType < 3.5) {          // lava
      float cr = smoothstep(0.5,0.62, fbm(sp*4.0));
      col = mix(uA, uB, fbm(sp*8.0));
      col = mix(col, uC, cr*0.9);       // rachaduras incandescentes
    } else if (uType < 4.5) {          // venusiano (nuvens densas)
      float cl = fbm(sp*3.0 + vec3(0.0));
      col = mix(uA, uB, cl);
    } else if (uType < 5.5) {          // rochoso/anao (crateras)
      col = mix(uA, uB, fbm(sp*5.0));
      float cr = smoothstep(0.7,0.75, noise(sp*9.0));
      col = mix(col, uC, cr*0.5);
    } else {                           // gigante gasoso (bandas)
      float band = sin(p.y*9.0 + fbm(sp*3.0)*4.0);
      col = mix(uA, uB, smoothstep(-0.3,0.3, band));
      col = mix(col, uC, smoothstep(0.7,0.95, fbm(sp*2.0)));  // tempestade
    }

    // iluminação: estrela na origem → direção do sol = -posição do planeta
    vec3 N = normalize(vNormalW);
    vec3 sun = normalize(-vWorldPos);
    float d = max(dot(N, sun), 0.0);
    float night = 1.0 - smoothstep(0.0, 0.2, d);
    vec3 lit = col * (0.05 + d * 1.25);

    // lava brilha mesmo no escuro
    if (uType > 2.5 && uType < 3.5) {
      float glow = smoothstep(0.5,0.62, fbm(sp*4.0));
      lit += vec3(1.0,0.35,0.1) * glow * (0.5 + night*0.5);
    }
    // luzes de cidade no lado noturno das civilizações
    if (uCiv > 0.5) {
      float city = step(0.80, noise(p*55.0)) * step(0.55, fbm(p*9.0));
      lit += vec3(1.0,0.82,0.45) * city * night * 1.6;
    }
    // brilho atmosférico (fresnel)
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fres = pow(1.0 - max(dot(N, viewDir), 0.0), 3.0);
    lit += uAtm * fres * uHasAtm * (0.4 + d*0.8);

    gl_FragColor = vec4(lit, 1.0);
  }
`;

export interface PlanetMaterial extends THREE.ShaderMaterial { _planetId: number; }

export function createPlanetMaterial(planet: Planet): PlanetMaterial {
  const [a, b, c] = palette(planet.type);
  const atmColor = atmosphereColor(planet);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uType: { value: typeCode(planet.type) },
      uSeed: { value: (planet.id * 13.37) % 10 },
      uCiv: { value: planet.civilization ? 1 : 0 },
      uHasAtm: { value: planet.atmosphere ? 1 : 0 },
      uIce: { value: planet.waterFraction },
      uA: { value: a }, uB: { value: b }, uC: { value: c },
      uAtm: { value: atmColor },
    },
  }) as PlanetMaterial;
  mat._planetId = planet.id;
  return mat;
}

function atmosphereColor(planet: Planet): THREE.Color {
  if (!planet.atmosphere) return new THREE.Color('#000000');
  const o2 = planet.atmosphere.oxygen;
  if (o2 > 0.1) return new THREE.Color('#6fb3ff'); // céu azul (oxigenado)
  if (planet.type === 'venusiano') return new THREE.Color('#e6c878');
  if (planet.type === 'lava') return new THREE.Color('#ff7a4a');
  return new THREE.Color('#9ab0c8');
}

/** Atualiza uniformes que mudam com a evolução do planeta. */
export function syncPlanetMaterial(mat: PlanetMaterial, planet: Planet): void {
  const [a, b, c] = palette(planet.type);
  mat.uniforms.uType.value = typeCode(planet.type);
  mat.uniforms.uCiv.value = planet.civilization ? 1 : 0;
  mat.uniforms.uHasAtm.value = planet.atmosphere ? 1 : 0;
  (mat.uniforms.uA.value as THREE.Color).copy(a);
  (mat.uniforms.uB.value as THREE.Color).copy(b);
  (mat.uniforms.uC.value as THREE.Color).copy(c);
  (mat.uniforms.uAtm.value as THREE.Color).copy(atmosphereColor(planet));
}
