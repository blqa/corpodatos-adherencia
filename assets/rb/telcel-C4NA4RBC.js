/*! React Bits (reactbits.dev) · Copyright (c) 2026 David Haz · MIT + Commons Clause, ver assets/rb/LICENCIA.txt · Preact · Copyright (c) 2015-present Jason Miller · MIT */
import{a as Ae,e as te,h as ne,i as _e,k as Fe,l as Le,q as oe,s as G,y as ie}from"./chunk-32GEUGLO.js";var Ue=document.createElement("style");Ue.textContent=`.grainient-container{position:relative;width:100%;height:100%;overflow:hidden}.grainient-canvas{position:absolute;inset:0;display:block;width:100%;height:100%}
`;document.head.prepend(Ue);var De=8,$=24,re=4,Ce=1.3,tt=.06,Pe=2.6,nt=1.6,Ie=["#120f17","#2a0f0a","#9a3412","#f97316","#fed7aa"],ot={linear:0,radial:1},ae=.2,it=`#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,rt=`#version 300 es
precision highp float;
precision highp int;
uniform float uAspect;
uniform float uTime;
uniform vec3 uRamp[8];
uniform int uCount;
uniform int uType;
uniform vec2 uDir;
uniform float uExtent;
uniform float uBands;
uniform float uSoftness;
uniform float uFlow;
uniform float uScale;
uniform float uSilk;
uniform vec4 uStir[24];
uniform float uStirWeight[24];
uniform vec4 uTwirl[4];
uniform vec2 uSeed;
uniform float uContrast;
uniform float uSaturation;
uniform float uSettle;
uniform float uReveal;
in vec2 vUv;
out vec4 outColor;

vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash2(i), f);
  float b = dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return 0.5 + 0.5 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec2 drift(vec2 p, float t) {
  vec2 w1 = vec2(
    noise(p * 0.85 + vec2(t * 0.11, t * 0.07)),
    noise(p * 0.85 + vec2(4.1, 1.7) - vec2(t * 0.08, t * 0.12))
  );
  vec2 w2 = vec2(
    noise(p * 1.55 + w1 * 1.8 + vec2(1.3, 7.1) + t * 0.05),
    noise(p * 1.55 + w1 * 1.8 + vec2(6.4, 2.2) - t * 0.06)
  );
  return (w1 - 0.5) * 1.1 + (w2 - 0.5) * 0.55;
}

vec2 warp(vec2 p) {
  vec2 q = p / uScale;
  if (uType == 1) {
    float turn = uTime * 0.35;
    q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
  } else {
    q += vec2(-uDir.y, uDir.x) * uTime * 0.45;
  }
  return p + drift(q + uSeed, uTime) * uFlow * uScale * uSettle;
}

float coord(vec2 p) {
  vec2 w = warp(p);
  return uType == 1 ? 1.0 - length(w) * 1.1 : dot(w, uDir) / uExtent + 0.5;
}

vec3 labToRgb(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  );
}

vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  for (int i = 0; i < 24; i++) {
    float w = uStirWeight[i];
    if (w <= 0.0) continue;
    vec2 d = p - uStir[i].xy;
    p -= uStir[i].zw * w * exp(-dot(d, d) / 0.045);
  }
  for (int i = 0; i < 4; i++) {
    float angle = uTwirl[i].z;
    if (angle == 0.0) continue;
    vec2 d = p - uTwirl[i].xy;
    float a = angle * exp(-dot(d, d) / (uTwirl[i].w * uTwirl[i].w));
    float c = cos(a);
    float s = sin(a);
    p = uTwirl[i].xy + mat2(c, -s, s, c) * d;
  }
  float raw = coord(p);
  float s = raw;
  if (uBands > 1.0) {
    s *= uBands;
    float cycle = floor(s);
    s = fract(s);
    if (mod(cycle, 2.0) > 0.5) s = 1.0 - s;
  }
  s = clamp(s, 0.0, 1.0);
  float scaled = s * float(uCount - 1);
  int index = int(min(floor(scaled), float(uCount - 2)));
  float f = scaled - float(index);
  float edge = max(uSoftness * 0.5, fwidth(scaled) * 0.75);
  float shaped = smoothstep(0.5 - edge, 0.5 + edge, f);
  vec3 from = uRamp[0];
  vec3 to = uRamp[1];
  for (int i = 0; i < 7; i++) {
    if (i == index) {
      from = uRamp[i];
      to = uRamp[i + 1];
    }
  }
  vec3 lab = mix(from, to, shaped);
  if (uSilk > 0.0) {
    vec2 grad = vec2(coord(p + vec2(0.004, 0.0)) - raw, coord(p + vec2(0.0, 0.004)) - raw) / 0.004;
    vec2 slope = grad * sin(3.14159265 * clamp(raw, 0.0, 1.0) * uBands) * uSilk * 4.0;
    vec3 normal = normalize(vec3(-slope, 1.0));
    vec3 light = normalize(vec3(-uDir.y, uDir.x, 1.2));
    float diffuse = dot(normal, light) - light.z;
    lab = uRamp[0] + (lab - uRamp[0]) * (1.0 + (diffuse * 0.35 + max(diffuse, 0.0) * diffuse * 0.6) * uSilk);
  }
  lab = mix(uRamp[0], lab, smoothstep(0.0, 1.0, uReveal * 1.5 - length(vUv - 0.5) * 0.6));
  lab.x = (lab.x - 0.55) * uContrast + 0.55;
  lab.yz *= uSaturation;
  outColor = vec4(encode(labToRgb(lab)), 1.0);
}`,at=`#version 300 es
precision highp float;
uniform sampler2D uField;
uniform float uGrain;
uniform float uGrainSize;
uniform float uFrame;
in vec2 vUv;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float clump(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
  vec3 color = texture(uField, vUv).rgb;
  vec2 pixel = gl_FragCoord.xy + uFrame * vec2(17.0, 59.0);
  float fine = hash(pixel) + hash(pixel + 7.13) - 1.0;
  float coarse = (clump(pixel / max(uGrainSize, 1.0)) - 0.5) * 2.0;
  float grain = mix(fine, coarse, clamp(uGrainSize - 1.0, 0.0, 1.0) * 0.8);
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color += grain * uGrain * (0.45 + 2.2 * luma * (1.0 - luma));
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`,g=(n,h,v)=>Math.min(v,Math.max(h,n)),se=n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4,st=([n,h,v])=>{let l=se(n),u=se(h),y=se(v),M=Math.cbrt(.4122214708*l+.5363325363*u+.0514459929*y),T=Math.cbrt(.2119034982*l+.6806995451*u+.1073969566*y),R=Math.cbrt(.0883024619*l+.2817188376*u+.6299787005*y);return[.2104542553*M+.793617785*T-.0040720468*R,1.9779984951*M-2.428592205*T+.4505937099*R,.0259040371*M+.7827717662*T-.808675766*R]},ze=(n,h,v)=>{let l=n.createShader(h);return l?(n.shaderSource(l,v),n.compileShader(l),n.getShaderParameter(l,n.COMPILE_STATUS)?l:(n.deleteShader(l),null)):null},ke=(n,h)=>{let v=ze(n,n.VERTEX_SHADER,it),l=ze(n,n.FRAGMENT_SHADER,h),u=n.createProgram();if(!v||!l||!u)return null;if(n.attachShader(u,v),n.attachShader(u,l),n.linkProgram(u),n.deleteShader(v),n.deleteShader(l),!n.getProgramParameter(u,n.LINK_STATUS))return n.deleteProgram(u),null;let y={},M=n.getProgramParameter(u,n.ACTIVE_UNIFORMS);for(let T=0;T<M;T++){let R=n.getActiveUniform(u,T);if(!R)continue;let O=R.name.replace(/\[0\]$/,"");y[O]=n.getUniformLocation(u,O)}return{program:u,uniforms:y}},ct=({colors:n=Ie,type:h="linear",angle:v=55,bands:l=1,speed:u=1,flow:y=.8,scale:M=1,softness:T=1,silk:R=.35,grainAmount:O=.08,grainSize:Xe=1.2,grainAnimated:Ge=!0,contrast:Oe=1,saturation:Be=1,variation:Ne=0,interactive:We=!0,stir:Ve=1,clickSwirl:He=!0,intro:$e=!0,lightMode:Ye=!1,dpr:Ke,className:ce="",style:je,...Je})=>{let fe=G(null),le=G(null),Y=G(null),B=(Array.isArray(n)&&n.length?n:Ie).slice(0,De),ue={colors:B.length>1?B:[B[0],B[0]],type:ot[h]??0,angle:v,bands:g(l,1,8),speed:Math.max(0,u),flow:g(y,0,3),scale:g(M,.25,3),softness:g(T,0,1),silk:g(R,0,1),grainAmount:g(O,0,.5),grainSize:g(Xe,.5,4),grainAnimated:Ge,contrast:g(Oe,.2,2),saturation:g(Be,0,2),variation:Math.max(0,Ne),interactive:We,stir:g(Ve,0,2),clickSwirl:He,intro:$e,lightMode:Ye,dpr:Ke},b=G(ue);return b.current=ue,oe(()=>{let F=fe.current,p=le.current,e=p?.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1});if(!F||!p||!e)return;let N=ke(e,rt),W=ke(e,at);if(!N||!W)return;let c=N.uniforms,V=W.uniforms,de=e.createVertexArray(),z=e.createTexture();e.bindTexture(e.TEXTURE_2D,z),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let K=e.createFramebuffer(),L={width:0,height:0},U=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),me=new Map,Qe=t=>{let i=String(t),r=me.get(i);if(r)return r;let s=[0,0,0];if(U){U.clearRect(0,0,1,1),U.fillStyle="#000000",U.fillStyle=i,U.fillRect(0,0,1,1);let[x,_,E]=U.getImageData(0,0,1,1).data;s=[x/255,_/255,E/255]}return me.set(i,s),s},D=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,d={width:1,height:1,ratio:1},j=new Float32Array(De*3),he=new Float32Array($*4),J=new Float32Array($),Q=new Float32Array(re*4),m=[],w=[],o={x:.5,y:.5,sx:.5,sy:.5,vx:0,inside:!1,fresh:!0},ve="",pe=0,S=b.current.intro&&!D?0:1,Z=0,ee=0,k=0,C=0,A=!0,Ze=()=>{let t=b.current,i=`${t.colors.join(",")}|${t.lightMode}`;if(i===ve)return;ve=i;let r=t.colors.map(s=>st(Qe(s)));if(!t.lightMode)r.forEach((s,x)=>j.set(s,x*3));else{let s=r.map(([_])=>Math.abs(_-r[0][0])<.1),x=r.filter((_,E)=>!s[E]).reverse();r.forEach((_,E)=>{let[q,I,a]=s[E]?[1,0,0]:x.shift();j.set([q+(1-q)*ae,I*(1-ae),a*(1-ae)],E*3)})}},xe=()=>{let t=b.current,i=d.width/d.height;Ze(),e.bindVertexArray(de),e.disable(e.BLEND),e.bindFramebuffer(e.FRAMEBUFFER,K),e.viewport(0,0,L.width,L.height),e.useProgram(N.program),e.uniform1f(c.uAspect,i),e.uniform1f(c.uTime,pe),e.uniform3fv(c.uRamp,j),e.uniform1i(c.uCount,t.colors.length);let r=t.angle*Math.PI/180;e.uniform1i(c.uType,t.type),e.uniform2f(c.uDir,Math.sin(r),Math.cos(r)),e.uniform1f(c.uExtent,i*Math.abs(Math.sin(r))+Math.abs(Math.cos(r))),e.uniform1f(c.uBands,t.bands),e.uniform1f(c.uSoftness,t.softness),e.uniform1f(c.uFlow,t.flow),e.uniform1f(c.uScale,t.scale),e.uniform1f(c.uSilk,t.silk),e.uniform4fv(c.uStir,he),e.uniform1fv(c.uStirWeight,J),e.uniform4fv(c.uTwirl,Q),e.uniform2f(c.uSeed,t.variation*3.17,t.variation*1.91),e.uniform1f(c.uContrast,t.contrast),e.uniform1f(c.uSaturation,t.saturation),e.uniform1f(c.uSettle,S*S*(3-2*S)),e.uniform1f(c.uReveal,S),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,p.width,p.height),e.useProgram(W.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,z),e.uniform1i(V.uField,0),e.uniform1f(V.uGrain,t.grainAmount),e.uniform1f(V.uGrainSize,t.grainSize*d.ratio),e.uniform1f(V.uFrame,Z),e.drawArrays(e.TRIANGLES,0,3)},ge=()=>{let t=b.current;d.width=Math.max(1,F.clientWidth),d.height=Math.max(1,F.clientHeight),d.ratio=Math.min(t.dpr||window.devicePixelRatio||1,2);let i=Math.max(1,Math.round(d.width*d.ratio));p.width!==i&&(p.width=i);let r=Math.max(1,Math.round(d.height*d.ratio));p.height!==r&&(p.height=r);let s=Math.max(1,Math.round(p.width/2)),x=Math.max(1,Math.round(p.height/2));(s!==L.width||x!==L.height)&&(L.width=s,L.height=x,e.bindTexture(e.TEXTURE_2D,z),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,s,x,0,e.RGBA,e.UNSIGNED_BYTE,null),e.bindFramebuffer(e.FRAMEBUFFER,K),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,z,0),e.bindFramebuffer(e.FRAMEBUFFER,null)),xe(),P()},et=(t,i)=>{let r=b.current,s=1-Math.exp(-t/.06),x=o.sx,_=o.sy;o.sx+=(o.x-o.sx)*s,o.sy+=(o.y-o.sy)*s;let E=(o.sx-x)/t*i,q=(o.sy-_)/t;o.vx=E;let I=m[0];if(m.forEach(a=>{a.done&&(a.age+=t)}),r.interactive&&o.inside&&Math.hypot(E,q)>.02&&!D){(!I||I.done)&&(m.unshift({x:0,y:0,vx:0,vy:0,age:0,grow:0,done:!1}),m.length>$&&m.pop());let a=m[0];a.x=(o.sx-.5)*i,a.y=o.sy-.5,a.vx=E,a.vy=q,a.grow=Math.min(1,a.grow+t/tt),a.done=a.grow>=1}else I&&(I.done=!0);for(;m.length&&m[m.length-1].age>Ce;)m.pop();for(let a=0;a<$;a++){let f=m[a];if(!f){J[a]=0;continue}let X=1-f.age/Ce,H=Math.min(1,2.2/Math.max(Math.hypot(f.vx,f.vy),.001));he.set([f.x,f.y,f.vx*H,f.vy*H],a*4),J[a]=X*X*f.grow*r.stir*.05}for(w.forEach(a=>{a.age+=t});w.length&&w[w.length-1].age>Pe;)w.pop();for(let a=0;a<re;a++){let f=w[a];if(!f){Q[a*4+2]=0;continue}let X=f.age/Pe,H=Math.min(1,f.age/.18)*(1-X)*(1-X);Q.set([f.x,f.y,f.direction*2.4*H,.16+.1*Math.min(1,f.age/.5)],a*4)}},we=t=>{if(k=0,!A||document.hidden)return;let i=b.current,r=C?g((t-C)/1e3,.001,.05):1/60;C=t,D||(pe+=r*i.speed*.16),S<1&&(S=Math.min(1,S+r/nt)),ee+=r,i.grainAnimated&&!D&&ee>1/24&&(ee=0,Z=(Z+1)%97),et(r,d.width/d.height),xe(),!D&&(i.speed>0||i.grainAnimated)||S<1||m.length>0||w.length>0?k=ne(we):C=0};function P(){!k&&A&&!document.hidden&&(k=ne(we))}let Ee=t=>{let i=F.getBoundingClientRect(),r=(t.clientX-i.left)/Math.max(1,i.width),s=1-(t.clientY-i.top)/Math.max(1,i.height);o.inside=r>=0&&r<=1&&s>=0&&s<=1,o.x=r,o.y=s,(o.fresh||!o.inside)&&(o.sx=r,o.sy=s,o.fresh=!1)},Te=t=>{!A||document.hidden||(Ee(t),(o.inside||m.length)&&P())},ye=t=>{if(!A||document.hidden)return;Ee(t);let i=b.current;!o.inside||!i.clickSwirl||D||(w.unshift({x:(o.x-.5)*(d.width/d.height),y:o.y-.5,age:0,direction:o.vx<0?1:-1}),w.length>re&&w.pop(),P())},Re=()=>{o.inside=!1},be=()=>{C=0,P()},Se=new ResizeObserver(ge);Se.observe(F);let Me=new IntersectionObserver(t=>{A=t.some(i=>i.isIntersecting),A||(o.inside=!1),A&&(C=0,P())});return Me.observe(F),window.addEventListener("pointermove",Te,{passive:!0}),window.addEventListener("pointerdown",ye,{passive:!0}),document.documentElement.addEventListener("pointerleave",Re),document.addEventListener("visibilitychange",be),ge(),Y.current=P,()=>{_e(k),Y.current=null,Se.disconnect(),Me.disconnect(),window.removeEventListener("pointermove",Te),window.removeEventListener("pointerdown",ye),document.documentElement.removeEventListener("pointerleave",Re),document.removeEventListener("visibilitychange",be),e.deleteTexture(z),e.deleteFramebuffer(K),e.deleteVertexArray(de),e.deleteProgram(N.program),e.deleteProgram(W.program),p.isConnected||e.getExtension("WEBGL_lose_context")?.loseContext()}},[]),oe(()=>{Y.current?.()}),ie("div",{ref:fe,className:`grainient-container${ce?` ${ce}`:""}`,style:je,...Je,children:ie("canvas",{ref:le,className:"grainient-canvas","aria-hidden":"true"})})},qe=ct;var pt=(n,h)=>Le(n,"degradado",()=>Ae(qe,{colors:h&&!te()?["#f4f8ff","#d5e4ff","#a9ccff","#c9f0ff"]:te()?["#020817","#001a57","#0033a0","#0077a8"]:["#001f66","#0033a0","#0058d6","#008fc7"],angle:60,speed:Fe?0:1.2,flow:1,silk:.3,softness:1,grainAmount:.035,grainAnimated:!1,dpr:.75,clickSwirl:!0}),{fondo:!0});export{pt as degradado};
