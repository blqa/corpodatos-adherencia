/*! React Bits (reactbits.dev) · Copyright (c) 2026 David Haz · MIT + Commons Clause, ver assets/rb/LICENCIA.txt · Preact · Copyright (c) 2015-present Jason Miller · MIT */
import{a as tt,e as mt,g as ht,h as de,i as De,k as ot,l as nt,q as me,s as G,y as he}from"./chunk-AFF7WAK6.js";var wt=document.createElement("style");wt.textContent=`.silk-container{position:relative;width:100%;height:100%;overflow:hidden}.silk-canvas{position:absolute;inset:0;display:block;width:100%;height:100%}
`;document.head.prepend(wt);var Bt=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,bt=`
uniform vec2 uView;
uniform float uScale;
uniform float uRotation;
uniform float uTime;
uniform float uWave;
uniform float uRipple;
uniform float uFold;
uniform vec2 uShift;
uniform vec4 uPointer;
uniform vec2 uDrag;
uniform vec4 uWaves[4];

const float e = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = e;
  vec2 r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2 rot = mat2(c, -s, s, c);
  return rot * uv;
}

vec2 bend(vec2 uv) {
  vec2 aspect = vec2(uView.x / uView.y, 1.0);
  vec2 offset = (uv - uPointer.xy) * aspect;
  float touch = uPointer.z * exp(-dot(offset, offset) / (uPointer.w * uPointer.w));
  uv -= uDrag * touch;
  for (int i = 0; i < 4; i++) {
    vec4 wave = uWaves[i];
    if (wave.w <= 0.0) continue;
    vec2 q = (uv - wave.xy) * aspect;
    float dist = length(q);
    float front = dist - wave.z;
    float ring = exp(-front * front * 60.0) * wave.w;
    uv += q / max(dist, 0.0001) / aspect * ring * 0.034 * sin(front * 34.0);
  }
  return uv;
}

float silk(vec2 vUv) {
  vec2 uv = rotateUvs(vUv * uScale, uRotation);
  vec2 tex = uv * uScale + uShift;
  float tOffset = uTime;
  tex.y += 0.03 * uWave * sin(8.0 * tex.x - tOffset);
  return 0.6 + 0.4 * uFold * sin(5.0 * (tex.x + tex.y + cos(3.0 * tex.x + 5.0 * tex.y) + 0.02 * tOffset) + uRipple * sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));
}
`,Ot=`#version 300 es
precision highp float;
${bt}
out vec4 outColor;

void main() {
  vec2 vUv = gl_FragCoord.xy / uView;
  float pattern = silk(bend(vUv));
  float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);
  outColor = vec4(pow(n, 6.0), 0.0, 0.0, 1.0);
}`,Vt=`#version 300 es
precision highp float;
${bt}
uniform sampler2D uBloom;
uniform vec3 uColor;
uniform vec3 uSheenColor;
uniform float uNoiseIntensity;
uniform float uDepth;
uniform float uSheen;
uniform float uGlow;
uniform float uLightMode;
uniform vec3 uLight;
uniform vec2 uStep;
uniform float uPresence;
uniform float uFade;
out vec4 outColor;

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

vec3 softClip(vec3 c) {
  vec3 over = max(c - 0.75, 0.0);
  return min(c, 0.75) + 0.25 * (1.0 - exp(-over * 4.0));
}

void main() {
  vec2 vUv = gl_FragCoord.xy / uView;
  vec2 coord = bend(vUv);
  float pattern = silk(coord);
  float rnd = noise(gl_FragCoord.xy);
  float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);

  float gx = silk(coord + vec2(uStep.x, 0.0)) - pattern;
  float gy = silk(coord + vec2(0.0, uStep.y)) - pattern;
  vec3 normal = normalize(vec3(-gx * 26.0, -gy * 26.0, 1.0));
  vec3 toLight = normalize(vec3(uLight.xy, 0.85));
  float relief = 1.0 + (dot(normal, toLight) - toLight.z) * 1.8 * uDepth;
  vec3 halfway = normalize(toLight + vec3(0.0, 0.0, 1.0));
  float gloss = pow(max(dot(normal, halfway), 0.0), 48.0) * smoothstep(0.25, 0.85, n);
  float crest = pow(n, 5.0);
  float shine = (gloss * 0.85 + crest * 0.4) * uSheen * (1.0 + uLight.z * 0.6);

  float bloom = 0.0;
  if (uGlow > 0.0) {
    bloom += textureLod(uBloom, vUv, 1.0).r * 0.35;
    bloom += textureLod(uBloom, vUv, 2.0).r * 0.3;
    bloom += textureLod(uBloom, vUv, 3.0).r * 0.2;
    bloom += textureLod(uBloom, vUv, 4.0).r * 0.15;
  }

  vec3 result;
  if (uLightMode > 0.5) {
    float fold = smoothstep(0.28, 0.9, pattern);
    float specular = smoothstep(0.72, 0.98, pattern);
    vec3 shadowColor = uColor * (0.72 - 0.12 * uDepth);
    vec3 bodyColor = min(uColor * 1.18, vec3(1.0));
    vec3 lightBase = mix(shadowColor, bodyColor, fold) * mix(1.0, relief, 0.6);
    lightBase = mix(lightBase, vec3(1.0), clamp(specular * 0.92 + shine * 0.22 + bloom * uGlow * 0.2, 0.0, 1.0));
    float fineNoise = noise(gl_FragCoord.xy * 0.63 + vec2(17.0, 41.0));
    float grainSignal = (rnd + fineNoise - 1.0);
    float grainStrength = clamp(uNoiseIntensity * 0.038, 0.0, 0.16);
    result = clamp(lightBase + grainSignal * grainStrength, 0.0, 1.0);
  } else {
    float grain = rnd / 15.0 * uNoiseIntensity;
    float floorValue = mix(0.2, 0.03, uDepth);
    float curve = uDepth > 0.0 ? pow(n, 1.0 + 1.4 * uDepth) : n;
    float shade = uDepth > 0.0 ? floorValue + (1.0 - floorValue) * curve : pattern;
    vec3 tone = mix(uColor, pow(uColor, vec3(1.45)), (1.0 - n) * uDepth);
    vec3 lit = tone * shade * relief - vec3(grain);
    vec3 tint = mix(uColor, uSheenColor, 0.8);
    vec3 extra = tint * (shine + bloom * uGlow * 0.55);
    float blend = clamp((uSheen + uGlow) * 4.0, 0.0, 1.0);
    result = mix(clamp(lit, 0.0, 1.0), clamp(softClip(lit + extra), 0.0, 1.0), blend);
  }

  float edge = uFade * 0.5;
  float mask = 1.0;
  if (edge > 0.0) {
    mask = smootherstep01(vUv.x / edge) * smootherstep01((1.0 - vUv.x) / edge);
    mask *= smootherstep01(vUv.y / edge) * smootherstep01((1.0 - vUv.y) / edge);
  }
  float alpha = uPresence * mask;
  outColor = vec4(result * alpha, alpha);
}`,kt=2.2,Gt=1.6,yt=1.6,Ue=[-.55,.7],Rt=Math.hypot(Ue[0],Ue[1]),rt=(t,l,p)=>Math.min(p,Math.max(l,t)),zt=t=>t*t*t*(t*(t*6-15)+10),Yt=t=>{let l=Number(t)||0;if(!l)return[0,0];let p=d=>{let w=Math.sin(l*12.9898+d*78.233)*43758.5453;return w-Math.floor(w)-.5};return[p(1)*6,p(2)*6]},Tt=(t,l,p)=>{let d=t.createShader(l);return d?(t.shaderSource(d,p),t.compileShader(d),t.getShaderParameter(d,t.COMPILE_STATUS)?d:(t.deleteShader(d),null)):null},Mt=(t,l)=>{let p=Tt(t,t.VERTEX_SHADER,Bt),d=Tt(t,t.FRAGMENT_SHADER,l),w=t.createProgram();if(!p||!d||!w)return null;if(t.attachShader(w,p),t.attachShader(w,d),t.bindAttribLocation(w,0,"aPosition"),t.linkProgram(w),t.deleteShader(p),t.deleteShader(d),!t.getProgramParameter(w,t.LINK_STATUS))return t.deleteProgram(w),null;let C={},oe=t.getProgramParameter(w,t.ACTIVE_UNIFORMS);for(let Y=0;Y<oe;Y++){let ue=t.getActiveUniform(w,Y);ue&&(C[ue.name.replace(/\[0\]$/,"")]=t.getUniformLocation(w,ue.name))}return{program:w,uniforms:C}},Wt=({speed:t=5,scale:l=1,color:p="#7B7481",sheenColor:d="#ffffff",noiseIntensity:w=1.5,rotation:C=0,sheen:oe=.5,depth:Y=.5,glow:ue=.3,ripple:Ie=1,wave:Xe=1,variation:Ne=0,mouseInteraction:Be=!0,interactionStrength:Oe=1,clickRipple:Ve=!0,intro:ke=!0,fade:Ge=0,lightMode:ze=!1,paused:Ye=!1,dpr:We,className:_e="",style:Se})=>{let be=G(null),pe=G(null),ge=G(null),W=G(null);return W.current={speed:t,scale:l,color:String(p),sheenColor:String(d),noiseIntensity:Math.max(0,w),rotation:C,sheen:Math.max(0,oe),depth:rt(Y,0,1),glow:Math.max(0,ue),ripple:Math.max(0,Ie),wave:Math.max(0,Xe),variation:Ne,mouseInteraction:Be,interactionStrength:Math.max(0,Oe),clickRipple:Ve,intro:ke,fade:rt(Ge,0,1),lightMode:ze,paused:Ye,dpr:We},me(()=>{let H=be.current,F=pe.current,o=F?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"});if(!H||!F||!o)return;let z=Mt(o,Ot),b=Mt(o,Vt);if(!z||!b)return;let e=o.createBuffer(),D=o.createVertexArray();o.bindVertexArray(D),o.bindBuffer(o.ARRAY_BUFFER,e),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,2,o.FLOAT,!1,0,0);let n=o.createTexture(),R=o.createFramebuffer(),v={width:0,height:0},xe=(u,g)=>{v.width===u&&v.height===g||(v.width=u,v.height=g,o.bindTexture(o.TEXTURE_2D,n),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,u,g,0,o.RGBA,o.UNSIGNED_BYTE,null),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.LINEAR_MIPMAP_LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),o.bindFramebuffer(o.FRAMEBUFFER,R),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,n,0))},N=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),q=new Map,k=u=>{if(q.has(u))return q.get(u);let g=[1,1,1];if(N){N.clearRect(0,0,1,1),N.fillStyle="#ffffff",N.fillStyle=u,N.fillRect(0,0,1,1);let[a,c,m]=N.getImageData(0,0,1,1).data;g=[a/255,c/255,m/255]}return q.set(u,g),g},J=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,P={width:1,height:1,ratio:1},_={x:0,y:0,inside:!1},T=[],f=new Float32Array(16),r={flow:0,intro:W.current.intro&&!J?0:1,touch:0,x:0,y:0,dragX:0,dragY:0,lightX:Ue[0],lightY:Ue[1]},B=0,s=0,U=!0,X=(u,g,a,c,m)=>{let[M,i]=Yt(c.variation);o.uniform2f(u.uView,g,a),o.uniform1f(u.uScale,c.scale),o.uniform1f(u.uRotation,c.rotation),o.uniform1f(u.uTime,r.flow-Gt*(1-m)),o.uniform1f(u.uWave,c.wave),o.uniform1f(u.uRipple,c.ripple),o.uniform1f(u.uFold,.25+.75*m),o.uniform2f(u.uShift,M,i),o.uniform4f(u.uPointer,r.x/P.width,1-r.y/P.height,r.touch*c.interactionStrength,.32),o.uniform2f(u.uDrag,r.dragX,r.dragY),o.uniform4fv(u.uWaves,f)},K=()=>{let u=W.current,g=zt(r.intro),a=1-Math.pow(1-r.intro,3);o.bindVertexArray(D),f.fill(0),T.slice(-4).forEach((m,M)=>{f.set([m.x,m.y,m.age*.6,Math.exp(-m.age/(yt*.45))],M*4)}),u.glow>0&&(xe(Math.max(1,Math.round(F.width/4)),Math.max(1,Math.round(F.height/4))),o.bindFramebuffer(o.FRAMEBUFFER,R),o.viewport(0,0,v.width,v.height),o.useProgram(z.program),X(z.uniforms,v.width,v.height,u,g),o.drawArrays(o.TRIANGLES,0,3),o.bindTexture(o.TEXTURE_2D,n),o.generateMipmap(o.TEXTURE_2D));let c=b.uniforms;o.bindFramebuffer(o.FRAMEBUFFER,null),o.viewport(0,0,F.width,F.height),o.useProgram(b.program),X(c,F.width,F.height,u,g),o.uniform3fv(c.uColor,k(u.color)),o.uniform3fv(c.uSheenColor,k(u.sheenColor)),o.uniform1f(c.uNoiseIntensity,u.noiseIntensity),o.uniform1f(c.uDepth,u.depth),o.uniform1f(c.uSheen,u.sheen),o.uniform1f(c.uGlow,u.glow),o.uniform1f(c.uLightMode,u.lightMode?1:0),o.uniform3f(c.uLight,r.lightX,r.lightY,r.touch*u.interactionStrength),o.uniform2f(c.uStep,P.ratio/F.width,P.ratio/F.height),o.uniform1f(c.uPresence,a),o.uniform1f(c.uFade,u.fade),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,n),o.uniform1i(c.uBloom,0),o.drawArrays(o.TRIANGLES,0,3)},Ee=u=>{if(B=0,!U||document.hidden)return;let g=W.current,a=s?Math.min(.05,(u-s)/1e3):1/60;s=u;let c=!g.paused&&!J&&g.speed!==0;c&&(r.flow+=a*.1*g.speed),!g.intro||J?r.intro=1:r.intro<1&&(r.intro=Math.min(1,r.intro+a/kt));let m=g.mouseInteraction&&_.inside&&!J;m&&r.touch<.01&&(r.x=_.x,r.y=_.y);let M=1-Math.exp(-a*10),i=r.x,h=r.y;r.x+=(_.x-r.x)*M,r.y+=(_.y-r.y)*M;let x=(r.x-i)/Math.max(a,.001)/P.height,y=(r.y-h)/Math.max(a,.001)/P.height,E=1-Math.exp(-a*4);r.dragX+=(rt(x*.03,-.06,.06)-r.dragX)*E,r.dragY+=(rt(-y*.03,-.06,.06)-r.dragY)*E,r.touch+=((m?1:0)-r.touch)*(1-Math.exp(-a*(m?3.5:1.4)));let A=Ue[0],O=Ue[1];if(m){let S=(_.x/P.width-.5)*(P.width/P.height),ne=.5-_.y/P.height,ee=Math.hypot(S,ne);ee>.04?(A=S/ee*Rt,O=ne/ee*Rt):(A=r.lightX,O=r.lightY)}let I=1-Math.exp(-a*3);r.lightX+=(A-r.lightX)*I,r.lightY+=(O-r.lightY)*I;for(let S=T.length-1;S>=0;S--)T[S].age+=a,T[S].age>yt*2.5&&T.splice(S,1);K();let L=r.intro<1||T.length>0||Math.abs((m?1:0)-r.touch)>.002||Math.abs(r.dragX)+Math.abs(r.dragY)>2e-4||Math.abs(_.x-r.x)+Math.abs(_.y-r.y)>.3||Math.abs(A-r.lightX)+Math.abs(O-r.lightY)>.001;c||L?B=de(Ee):s=0},Q=()=>{!B&&U&&!document.hidden&&(B=de(Ee))},we=()=>{let u=W.current,g=Math.max(1,H.clientWidth),a=Math.max(1,H.clientHeight),c=Math.min(u.dpr||window.devicePixelRatio||1,2);P.width=g,P.height=a,P.ratio=c,F.width=Math.max(1,Math.round(g*c)),F.height=Math.max(1,Math.round(a*c)),K(),Q()},Fe=u=>{let g=H.getBoundingClientRect(),a=u.clientX-g.left,c=u.clientY-g.top;return{x:a,y:c,inside:a>=0&&c>=0&&a<=g.width&&c<=g.height}},ie=u=>{let g=Fe(u);_.x=g.x,_.y=g.y,_.inside=g.inside,Q()},le=u=>{if(!W.current.clickRipple||J)return;let a=Fe(u);a.inside&&(T.push({x:a.x/P.width,y:1-a.y/P.height,age:0}),T.length>4&&T.shift(),Q())},$=()=>{_.inside=!1,Q()},Z=()=>{s=0,Q()},ye=new ResizeObserver(we);ye.observe(H);let Re=new IntersectionObserver(u=>{U=u.some(g=>g.isIntersecting),U&&(s=0,Q())});Re.observe(H),window.addEventListener("pointermove",ie,{passive:!0}),window.addEventListener("pointerdown",le,{passive:!0}),document.documentElement.addEventListener("pointerleave",$),document.addEventListener("visibilitychange",Z),we();let Te=W.current.dpr;return ge.current=()=>{let u=W.current;if(u.dpr!==Te){Te=u.dpr,we();return}B||K(),Q()},()=>{De(B),ge.current=null,ye.disconnect(),Re.disconnect(),window.removeEventListener("pointermove",ie),window.removeEventListener("pointerdown",le),document.documentElement.removeEventListener("pointerleave",$),document.removeEventListener("visibilitychange",Z),o.deleteTexture(n),o.deleteFramebuffer(R),o.deleteProgram(z.program),o.deleteProgram(b.program),o.deleteBuffer(e),o.deleteVertexArray(D),F.isConnected||o.getExtension("WEBGL_lose_context")?.loseContext()}},[]),me(()=>{ge.current?.()}),he("div",{ref:be,className:`silk-container${_e?` ${_e}`:""}`,style:Se,children:he("canvas",{ref:pe,className:"silk-canvas","aria-hidden":"true"})})},At=Wt;var Pt=document.createElement("style");Pt.textContent=`.waves{position:absolute;inset:0;overflow:hidden}.waves__canvas{position:absolute;inset:0;display:block;width:100%;height:100%}
`;document.head.prepend(Pt);var Ht={solid:0,dashed:1},ve=12,qt=4,Kt=2.2,Ft=640,pt=64,$t=pt*Math.sqrt(Math.PI/2)/Ft,_t=16e5,jt=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 uView;
uniform float uRatio;
uniform vec2 uAxis;
uniform float uSpacing;
uniform float uStep;
uniform vec2 uStart;
uniform float uAmplitude;
uniform vec2 uFrequency;
uniform vec2 uDrift;
uniform float uTwist;
uniform uint uSeed;
uniform sampler2D uField;
uniform ivec2 uFieldSize;
uniform float uCell;
uniform float uLimit;
uniform float uReach;
uniform float uReveal;
uniform float uBand;
out float vAcross;
out float vAlong;
out float vEnergy;
out float vShow;
out float vPhase;

const vec2 GRADIENTS[12] = vec2[12](
  vec2(1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, -1.0),
  vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 0.0),
  vec2(0.0, 1.0), vec2(0.0, -1.0), vec2(0.0, 1.0), vec2(0.0, -1.0)
);

vec2 gradient(vec2 cell) {
  uvec2 q = uvec2(ivec2(cell) + 65536) + uvec2(uSeed * 7919u, uSeed * 104729u);
  q = 1103515245u * ((q >> 1u) ^ q.yx);
  uint n = 1103515245u * (q.x ^ (q.y >> 3u));
  return GRADIENTS[(n >> 16u) % 12u];
}

float ease(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float perlin(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  float n00 = dot(gradient(i), f);
  float n10 = dot(gradient(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float n01 = dot(gradient(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float n11 = dot(gradient(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  vec2 u = vec2(ease(f.x), ease(f.y));
  return mix(mix(n00, n10, u.x), mix(n01, n11, u.x), u.y);
}

vec2 node(ivec2 cell) {
  return texelFetch(uField, clamp(cell, ivec2(0), uFieldSize - 1), 0).xy;
}

void weights(float f, out vec4 w, out vec4 d) {
  float g = 1.0 - f;
  float f2 = f * f;
  float f3 = f2 * f;
  w = vec4(g * g * g, 3.0 * f3 - 6.0 * f2 + 4.0, -3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0, f3) / 6.0;
  d = vec4(-g * g, 3.0 * f2 - 4.0 * f, -3.0 * f2 + 2.0 * f + 1.0, f2) * 0.5;
}

vec2 field(vec2 point, out mat2 slope) {
  vec2 t = point / uCell;
  vec2 base = floor(t);
  vec2 f = t - base;
  vec4 wx;
  vec4 dx;
  vec4 wy;
  vec4 dy;
  weights(f.x, wx, dx);
  weights(f.y, wy, dy);
  ivec2 origin = ivec2(base) - 1;
  vec2 value = vec2(0.0);
  vec2 alongX = vec2(0.0);
  vec2 alongY = vec2(0.0);
  for (int j = 0; j < 4; j++) {
    vec2 row = vec2(0.0);
    vec2 rowSlope = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 tap = node(origin + ivec2(i, j));
      row += tap * wx[i];
      rowSlope += tap * dx[i];
    }
    value += row * wy[j];
    alongX += rowSlope * wy[j];
    alongY += row * dy[j];
  }
  float size = length(value);
  float scale = size > 0.0001 ? uLimit * tanh(size / uLimit) / size : 1.0;
  slope = mat2(alongX, alongY) * (scale / uCell);
  return value * scale;
}

vec2 wave(vec2 rest) {
  float turn = perlin(rest * uFrequency + uDrift) * 12.0 * uTwist;
  vec2 local = rest + vec2(cos(turn), sin(turn) * 0.5) * uAmplitude;
  return uView * 0.5 + vec2(local.x * uAxis.x - local.y * uAxis.y, local.x * uAxis.y + local.y * uAxis.x);
}

void main() {
  int index = gl_VertexID >> 1;
  float side = float(gl_VertexID & 1) * 2.0 - 1.0;
  float u = uStart.x + float(gl_InstanceID) * uSpacing;
  float v = uStart.y + float(index) * uStep;
  vec2 flowing = wave(vec2(u, v));
  vec2 bend = wave(vec2(u, v + uStep)) - wave(vec2(u, v - uStep));
  mat2 slope;
  vec2 shift = field(flowing, slope);
  vec2 point = flowing + shift;
  float energy = length(shift);
  vec2 tangent = bend + slope * bend;
  float span = max(length(tangent), 0.0001);
  vec2 normal = vec2(-tangent.y, tangent.x) / span;
  vec2 corner = point + normal * side * uReach / uRatio;
  vAcross = side * uReach;
  vAlong = v;
  vEnergy = energy;
  vShow = clamp((uReveal - abs(u)) / uBand, 0.0, 1.0);
  uint line = uint(gl_InstanceID) * 747796405u + uSeed * 2891336453u + 1u;
  line = ((line >> ((line >> 28u) + 4u)) ^ line) * 277803737u;
  vPhase = float((line >> 22u) ^ line) / 4294967295.0;
  vec2 clip = corner / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`,Jt=`#version 300 es
precision highp float;
uniform vec2 uView;
uniform float uRatio;
uniform float uHalf;
uniform float uThin;
uniform int uStyle;
uniform float uPeriod;
uniform float uFlow;
uniform vec3 uColor;
uniform vec3 uAccent;
uniform float uBase;
uniform float uHeat;
uniform float uFade;
uniform float uOpacity;
in float vAcross;
in float vAlong;
in float vEnergy;
in float vShow;
in float vPhase;
out vec4 outColor;

float smootherstep(float edge, float x) {
  float t = clamp(x / max(edge, 0.0001), 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  float coverage = clamp(uHalf + 0.5 - abs(vAcross), 0.0, 1.0) * uThin;
  if (uStyle == 1) {
    float phase = (vAlong + uFlow) / uPeriod + vPhase;
    float blur = max(fwidth(phase), 0.0001);
    coverage *= clamp((0.25 - abs(fract(phase) - 0.5)) / blur + 0.5, 0.0, 1.0);
  }
  float heat = smoothstep(0.0, uHeat, vEnergy);
  vec2 uv = gl_FragCoord.xy / (uView * uRatio);
  float edge = uFade * 0.5;
  float mask = smootherstep(edge, uv.x) * smootherstep(edge, 1.0 - uv.x) * smootherstep(edge, uv.y) * smootherstep(edge, 1.0 - uv.y);
  float alpha = coverage * mix(uBase, 1.0, heat) * mask * vShow * uOpacity;
  outColor = vec4(mix(uColor, uAccent, heat) * alpha, alpha);
}`,se=(t,l,p)=>Math.min(p,Math.max(l,t)),vt=t=>{let l=se(t,0,1);return l*l*l*(l*(l*6-15)+10)},St=(t,l,p)=>{let d=t.createShader(l);return d?(t.shaderSource(d,p),t.compileShader(d),t.getShaderParameter(d,t.COMPILE_STATUS)?d:(t.deleteShader(d),null)):null},Qt=t=>{let l=St(t,t.VERTEX_SHADER,jt),p=St(t,t.FRAGMENT_SHADER,Jt),d=t.createProgram();if(!l||!p||!d)return null;if(t.attachShader(d,l),t.attachShader(d,p),t.linkProgram(d),t.deleteShader(l),t.deleteShader(p),!t.getProgramParameter(d,t.LINK_STATUS))return t.deleteProgram(d),null;let w={},C=t.getProgramParameter(d,t.ACTIVE_UNIFORMS);for(let oe=0;oe<C;oe++){let Y=t.getActiveUniform(d,oe);Y&&(w[Y.name]=t.getUniformLocation(d,Y.name))}return{program:d,uniforms:w}},Zt=({lineColor:t="#ffffff",accentColor:l,backgroundColor:p="transparent",lineStyle:d="solid",spacing:w=10,lineWidth:C=1,rotation:oe=0,amplitude:Y=32,scale:ue=1,twist:Ie=1,speed:Xe=1,variation:Ne=0,mouseInteraction:Be=!0,mouseRadius:Oe=175,mouseStrength:Ve=1,bounce:ke=.5,returnDuration:Ge=1.4,clickRipple:ze=!0,intro:Ye=!0,fade:We=0,opacity:_e=1,lightMode:Se=!1,paused:be=!1,dpr:pe,className:ge="",style:W})=>{let H=G(null),F=G(null),o=G(null),z={lineColor:String(t),accentColor:l?String(l):"",lineStyle:Ht[d]??0,spacing:Math.max(2,w),lineWidth:Math.max(.25,C),rotation:oe,amplitude:Math.max(0,Y),scale:Math.max(.05,ue),twist:Math.max(0,Ie),speed:Xe,variation:Math.max(0,Math.round(Ne)),mouseInteraction:Be,mouseRadius:Math.max(20,Oe),mouseStrength:Math.max(0,Ve),bounce:se(ke,0,1),returnDuration:Math.max(.2,Ge),clickRipple:ze,intro:Ye,fade:se(We,0,1),opacity:se(_e,0,1),lightMode:Se,paused:be,dpr:pe},b=G(z);return b.current=z,me(()=>{let e=H.current,D=F.current,n=D?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!e||!D||!n)return;let R=Qt(n);if(!R)return;let v=R.uniforms,xe=n.createVertexArray(),N=n.createTexture();n.bindTexture(n.TEXTURE_2D,N),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.pixelStorei(n.UNPACK_ALIGNMENT,1);let q=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),k=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,J=new Map,P=i=>{if(J.has(i))return J.get(i);let h=[1,1,1];if(q){q.clearRect(0,0,1,1),q.fillStyle="#ffffff",q.fillStyle=i,q.fillRect(0,0,1,1);let[x,y,E]=q.getImageData(0,0,1,1).data;h=[x/255,y/255,E/255]}return J.set(i,h),h},_=i=>{let h=i.map(E=>Math.pow(E,2.2)),x=.2126*h[0]+.7152*h[1]+.0722*h[2],y=Math.min(1,.045/Math.max(x,1e-4));return h.map(E=>Math.pow(E*y,1/2.2))},T={width:1,height:1,ratio:1},f={cols:0,rows:0,shift:new Float32Array(0),speed:new Float32Array(0),top:0,bottom:-1,left:0,right:-1},r={x:0,y:0,sx:0,sy:0,vx:0,vy:0,inside:!1},B=[],s={flow:0,intro:b.current.intro&&!k?0:1},U=0,X=0,K=!0,Ee=i=>Math.max(12,i.mouseRadius*.5),Q=()=>{f.cols=Math.ceil(T.width/ve)+2,f.rows=Math.ceil(T.height/ve)+2,f.shift=new Float32Array(f.cols*f.rows*2),f.speed=new Float32Array(f.cols*f.rows*2),f.top=0,f.bottom=-1,f.left=0,f.right=-1,n.bindTexture(n.TEXTURE_2D,N),n.texImage2D(n.TEXTURE_2D,0,n.RG32F,f.cols,f.rows,0,n.RG,n.FLOAT,f.shift)},we=(i,h,x,y)=>{let E=se(Math.floor(i/ve),0,f.cols-1),A=se(Math.ceil(x/ve),0,f.cols-1),O=se(Math.floor(h/ve),0,f.rows-1),I=se(Math.ceil(y/ve),0,f.rows-1),L=f.bottom<f.top;f.top=L?O:Math.min(f.top,O),f.bottom=L?I:Math.max(f.bottom,I),f.left=L?E:Math.min(f.left,E),f.right=L?A:Math.max(f.right,A)},Fe=i=>{let h=b.current,x=1-Math.exp(-i/.045),y=r.sx+(r.x-r.sx)*x,E=r.sy+(r.y-r.sy)*x,A=1-Math.exp(-i/.06);r.vx+=((y-r.sx)/i-r.vx)*A,r.vy+=((E-r.sy)/i-r.vy)*A,r.sx=y,r.sy=E;let O=1-.85*h.bounce,I=4/(O*h.returnDuration),L=h.mouseRadius,S=Math.hypot(r.vx,r.vy),ne=h.mouseInteraction&&r.inside&&!k?26e3*Math.tanh(S/1400)*h.mouseStrength:0;ne>1&&we(r.sx-L,r.sy-L,r.sx+L,r.sy+L);let ee=[];for(let V=B.length-1;V>=0;V--){let te=B[V];te.age+=i;let Me=te.age*Ft,Ce=1-Me/te.range;if(Ce<=0){B.splice(V,1);continue}let j=Me+pt*3;we(te.x-j,te.y-j,te.x+j,te.y+j),ee.push({x:te.x,y:te.y,front:Me,power:150*I*Ce*Math.sqrt(Ce)/$t})}if(f.bottom<f.top)return!1;let He=I*I,qe=2*O*I,Qe=Math.min(16,Math.max(1,Math.ceil(i/Math.min(1/120,.6/I)))),Ae=i/Qe,it=S>.001?r.vx/S:0,at=S>.001?r.vy/S:0,{cols:re,shift:fe,speed:Pe,left:Le,right:st}=f,ct=0;for(let V=f.top;V<=f.bottom;V++){let te=V*ve;for(let Me=Le;Me<=st;Me++){let Ce=Me*ve,j=(V*re+Me)*2,lt=0,ft=0;if(ne>1){let ae=Math.hypot(Ce-r.sx,te-r.sy);if(ae<L){let je=vt(1-ae/L)*ne;lt+=it*je,ft+=at*je}}for(let ae of ee){let je=Ce-ae.x,xt=te-ae.y,Je=Math.hypot(je,xt),dt=(Je-ae.front)/pt;if(Je>.001&&Math.abs(dt)<3){let Et=ae.power*Math.exp(-dt*dt*2)*vt(Je/56);lt+=je/Je*Et,ft+=xt/Je*Et}}let Ze=fe[j],et=fe[j+1],Ke=Pe[j],$e=Pe[j+1];for(let ae=0;ae<Qe;ae++)Ke+=(lt-He*Ze-qe*Ke)*Ae,$e+=(ft-He*et-qe*$e)*Ae,Ze+=Ke*Ae,et+=$e*Ae;fe[j]=Ze,fe[j+1]=et,Pe[j]=Ke,Pe[j+1]=$e,ct=Math.max(ct,Math.abs(Ze)+Math.abs(et)+(Math.abs(Ke)+Math.abs($e))*.05)}}let ut=f.top,gt=f.bottom-f.top+1;if(ct<.02&&ne<=1&&!ee.length){for(let V=f.top;V<=f.bottom;V++)fe.fill(0,(V*re+Le)*2,(V*re+st+1)*2),Pe.fill(0,(V*re+Le)*2,(V*re+st+1)*2);f.top=0,f.bottom=-1}return n.bindTexture(n.TEXTURE_2D,N),n.texSubImage2D(n.TEXTURE_2D,0,0,ut,re,gt,n.RG,n.FLOAT,fe.subarray(ut*re*2,(ut+gt)*re*2)),f.bottom>=f.top},ie=()=>{let i=b.current,h=i.rotation*Math.PI/180,x=Math.cos(h),y=Math.sin(h),E=Ee(i),A=i.amplitude*1.1+E+i.spacing*2+8,O=(T.width*Math.abs(x)+T.height*Math.abs(y))/2+A,I=(T.width*Math.abs(y)+T.height*Math.abs(x))/2+A,L=Math.ceil(O/i.spacing),S=L*2+1,ne=qt,ee=Math.ceil(I*2/ne)+1;S*ee*2>_t&&(ee=Math.max(16,Math.floor(_t/(S*2))),ne=I*2/(ee-1));let He=i.lineWidth*T.ratio,qe=Math.max(.5,He/2),Qe=qe+1,Ae=s.intro,it=i.intro&&!k?(1-Math.pow(1-se(Ae/.7,0,1),3))*O*1.3:1e6,at=i.intro&&!k?vt((Ae-.1)/.9):1,re=P(i.lineColor),fe=i.lightMode?_(re):re,Pe=i.accentColor?P(i.accentColor):fe,Le=s.flow+i.variation*37.1;n.viewport(0,0,D.width,D.height),n.clearColor(0,0,0,0),n.clear(n.COLOR_BUFFER_BIT),n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA),n.useProgram(R.program),n.bindVertexArray(xe),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,N),n.uniform1i(v.uField,0),n.uniform2f(v.uView,T.width,T.height),n.uniform1f(v.uRatio,T.ratio),n.uniform2f(v.uAxis,x,y),n.uniform1f(v.uSpacing,i.spacing),n.uniform1f(v.uStep,ne),n.uniform2f(v.uStart,-L*i.spacing,-I),n.uniform1f(v.uAmplitude,i.amplitude*at),n.uniform2f(v.uFrequency,.002/i.scale,.0015/i.scale),n.uniform2f(v.uDrift,Le*.025,Le*.0075),n.uniform1f(v.uTwist,i.twist),n.uniform1ui(v.uSeed,i.variation),n.uniform2i(v.uFieldSize,f.cols,f.rows),n.uniform1f(v.uCell,ve),n.uniform1f(v.uLimit,E),n.uniform1f(v.uReach,Qe),n.uniform1f(v.uReveal,it),n.uniform1f(v.uBand,Math.max(1,O*.3)),n.uniform1f(v.uHalf,qe),n.uniform1f(v.uThin,Math.min(1,He)),n.uniform1i(v.uStyle,i.lineStyle),n.uniform1f(v.uPeriod,i.spacing*2.6),n.uniform1f(v.uFlow,s.flow*16%(i.spacing*2.6)),n.uniform3fv(v.uColor,fe),n.uniform3fv(v.uAccent,Pe),n.uniform1f(v.uBase,.62),n.uniform1f(v.uHeat,E*.55),n.uniform1f(v.uFade,i.fade),n.uniform1f(v.uOpacity,i.opacity),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,ee*2,S)},le=i=>{if(U=0,!K||document.hidden)return;let h=b.current,x=X?se((i-X)/1e3,5e-4,.05):1/60;if(X=i,h.paused){s.intro=1,ie(),X=0;return}k||(s.flow+=x*h.speed),!h.intro||k?s.intro=1:s.intro<1&&(s.intro=Math.min(1,s.intro+x/Kt));let y=Fe(x);ie();let E=r.inside&&h.mouseInteraction&&Math.hypot(r.vx,r.vy)>1;!k||y||E||B.length||s.intro<1?U=de(le):X=0},$=()=>{!U&&K&&!document.hidden&&(U=de(le))},Z=()=>{let i=b.current,h=Math.max(1,e.clientWidth),x=Math.max(1,e.clientHeight),y=Math.min(i.dpr||window.devicePixelRatio||1,2);T.width=h,T.height=x,D.width=Math.max(1,Math.round(h*y)),D.height=Math.max(1,Math.round(x*y)),T.ratio=D.width/h,Q(),ie(),$()},ye=(i,h)=>{let x=e.getBoundingClientRect(),y=i.clientX-x.left,E=i.clientY-x.top,A=y>=0&&E>=0&&y<=x.width&&E<=x.height;return(h||A&&!r.inside)&&(r.sx=y,r.sy=E,r.vx=0,r.vy=0),r.inside=A,r.x=y,r.y=E,{x:y,y:E,rect:x,inside:A}},Re=i=>{ye(i,!1),b.current.paused||$()},Te=i=>{let h=b.current,{x,y,rect:E,inside:A}=ye(i,i.pointerType!=="mouse");A&&h.clickRipple&&!h.paused&&!k&&(B.push({x,y,age:0,range:Math.max(360,Math.hypot(E.width,E.height)*.55)}),B.length>6&&B.shift()),$()},u=i=>{i.pointerType!=="mouse"&&(r.inside=!1)},g=()=>{r.inside=!1,$()},a=()=>{X=0,$()},c=new ResizeObserver(Z);c.observe(e);let m=new IntersectionObserver(i=>{K=i.some(h=>h.isIntersecting),K&&(X=0,$())});m.observe(e),window.addEventListener("pointermove",Re,{passive:!0}),window.addEventListener("pointerdown",Te,{passive:!0}),window.addEventListener("pointerup",u,{passive:!0}),window.addEventListener("pointercancel",u,{passive:!0}),document.documentElement.addEventListener("pointerleave",g),document.addEventListener("visibilitychange",a),Z();let M=b.current.dpr;return o.current=()=>{let i=b.current;if(i.dpr!==M){M=i.dpr,Z();return}U||ie(),$()},()=>{De(U),o.current=null,c.disconnect(),m.disconnect(),window.removeEventListener("pointermove",Re),window.removeEventListener("pointerdown",Te),window.removeEventListener("pointerup",u),window.removeEventListener("pointercancel",u),document.documentElement.removeEventListener("pointerleave",g),document.removeEventListener("visibilitychange",a),n.deleteProgram(R.program),n.deleteVertexArray(xe),n.deleteTexture(N),D.isConnected||n.getExtension("WEBGL_lose_context")?.loseContext()}},[]),me(()=>{o.current?.()}),he("div",{ref:H,className:`waves${ge?` ${ge}`:""}`,style:{backgroundColor:p,...W},children:he("canvas",{ref:F,className:"waves__canvas","aria-hidden":"true"})})},Lt=Zt;var Ct=document.createElement("style");Ct.textContent=`.threads-container{position:relative;width:100%;height:100%}.threads-canvas{position:absolute;inset:0;display:block;width:100%;height:100%}
`;document.head.prepend(Ct);var eo=`#version 300 es
precision highp float;
in vec2 aPoint;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uFrame;
uniform float uAmplitude;
uniform float uDistance;
uniform vec2 uMouse;
uniform float uCount;
uniform float uThickness;
uniform float uSoftness;
uniform float uWaves;
uniform float uSplit;
uniform float uFray;
uniform float uSeed;
uniform vec2 uTurn;
uniform vec4 uPart;
uniform float uTaper;
out float vEdge;
out float vBand;
out float vDraw;
out float vAlpha;
out float vIndex;

float Perlin2D(vec2 P) {
  vec2 Pi = floor(P);
  vec4 Pf_Pfmin1 = P.xyxy - vec4(Pi, Pi + 1.0);
  vec4 Pt = vec4(Pi.xy, Pi.xy + 1.0);
  Pt = Pt - floor(Pt * (1.0 / 71.0)) * 71.0;
  Pt += vec2(26.0, 161.0).xyxy;
  Pt *= Pt;
  Pt = Pt.xzxz * Pt.yyww;
  vec4 hash_x = fract(Pt * (1.0 / 951.135664));
  vec4 hash_y = fract(Pt * (1.0 / 642.949883));
  vec4 grad_x = hash_x - 0.49999;
  vec4 grad_y = hash_y - 0.49999;
  vec4 grad_results = inversesqrt(grad_x * grad_x + grad_y * grad_y) * (grad_x * Pf_Pfmin1.xzxz + grad_y * Pf_Pfmin1.yyww);
  grad_results *= 1.4142135623730950;
  vec2 blend = Pf_Pfmin1.xy * Pf_Pfmin1.xy * Pf_Pfmin1.xy * (Pf_Pfmin1.xy * (Pf_Pfmin1.xy * 6.0 - 15.0) + 10.0);
  vec4 blend2 = vec4(blend, vec2(1.0 - blend));
  return dot(grad_results, blend2.zxzx * blend2.wwyy);
}

void main() {
  float perc = float(gl_InstanceID) / uCount;
  float x = aPoint.x;
  float pixel = 1.0 / max(uResolution.x, uResolution.y);
  float splitPoint = uSplit + perc * uFray;
  float amplitudeNormal = smoothstep(splitPoint, max(0.7, splitPoint + 0.2), x);
  float finalAmplitude = amplitudeNormal * 0.5 * uAmplitude * (1.0 + (uMouse.y - 0.5) * 0.2);
  float timeScaled = uTime / 10.0 + (uMouse.x - 0.5);
  float blur = smoothstep(splitPoint, splitPoint + 0.05, x) * perc;
  float xnoise = mix(
    Perlin2D(vec2(timeScaled * 2.5 + uSeed, (x * uWaves + perc) * 2.5)),
    Perlin2D(vec2(timeScaled * 3.5 + uSeed, (x * uWaves + timeScaled) * 3.5)) / 1.5,
    x * 0.3
  );
  float y = 0.5 + (perc - 0.5) * uDistance + xnoise / 2.0 * finalAmplitude;
  vec2 local = vec2((x - 0.5) * uFrame.x, (y - 0.5) * uFrame.y);
  if (uPart.z > 0.0) {
    vec2 delta = local - uPart.xy;
    float reach = uPart.w;
    float pull = exp(-dot(delta, delta) / (reach * reach));
    local.y += delta.y * pull * uPart.z;
  }
  float width = 7.0 * uThickness * pixel * (1.0 - perc);
  float band = (width / 2.0 + 10.0 * uSoftness * pixel * blur) * uFrame.y;
  float draw = max(band, 1.0);
  local.y += aPoint.y * draw;
  vec2 turned = vec2(local.x * uTurn.x - local.y * uTurn.y, local.x * uTurn.y + local.y * uTurn.x);
  gl_Position = vec4(turned / (uResolution * 0.5), 0.0, 1.0);
  vEdge = aPoint.y * draw;
  vBand = band;
  vDraw = draw;
  vAlpha = 1.0 - smoothstep(0.0, 1.0, pow(perc, 0.3)) * uTaper;
  vIndex = perc;
}`,to=`#version 300 es
precision highp float;
in float vEdge;
in float vBand;
in float vDraw;
in float vAlpha;
in float vIndex;
uniform vec3 uColor;
uniform vec3 uAccent;
out vec4 outColor;
void main() {
  float coverage = (1.0 - smoothstep(0.0, vDraw, abs(vEdge))) * (vBand / vDraw) * vAlpha;
  outColor = vec4(mix(uColor, uAccent, vIndex) * coverage, coverage);
}`,oo=`#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,no=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uLines;
uniform vec2 uResolution;
uniform float uFade;
uniform float uOpacity;
uniform float uCurve;
out vec4 outColor;

float smootherstep(float edge, float x) {
  float t = clamp(x / edge, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec4 lines = texture(uLines, vUv);
  float alpha = lines.a;
  vec3 color = alpha > 0.0001 ? lines.rgb / alpha : vec3(0.0);
  float mask = uOpacity;
  if (uFade > 0.0) {
    vec2 px = vUv * uResolution;
    float edge = uFade * min(uResolution.x, uResolution.y) * 0.5;
    mask *= smootherstep(edge, px.x) * smootherstep(edge, uResolution.x - px.x);
    mask *= smootherstep(edge, px.y) * smootherstep(edge, uResolution.y - px.y);
  }
  outColor = vec4(color * pow(alpha, uCurve), alpha) * mask;
}`,Dt=1920,ce=(t,l,p)=>Math.min(p,Math.max(l,t)),Ut=(t,l,p)=>{let d=t.createShader(l);return d?(t.shaderSource(d,p),t.compileShader(d),t.getShaderParameter(d,t.COMPILE_STATUS)?d:(t.deleteShader(d),null)):null},It=(t,l,p)=>{let d=Ut(t,t.VERTEX_SHADER,l),w=Ut(t,t.FRAGMENT_SHADER,p),C=t.createProgram();return!d||!w||!C?null:(t.attachShader(C,d),t.attachShader(C,w),t.linkProgram(C),t.deleteShader(d),t.deleteShader(w),t.getProgramParameter(C,t.LINK_STATUS)?C:(t.deleteProgram(C),null))},Xt=(t,l,p)=>{let d={};for(let w of p)d[w]=t.getUniformLocation(l,w);return d},ro=({color:t=[1,1,1],accentColor:l,amplitude:p=1.7,distance:d=.4,enableMouseInteraction:w=!1,lineCount:C=90,thickness:oe=.6,softness:Y=1.3,speed:ue=.6,waves:Ie=1.05,split:Xe=.04,fray:Ne=.5,angle:Be=25,seed:Oe=0,parting:Ve=0,taper:ke=.85,brightness:Ge=1.4,fade:ze=0,opacity:Ye=1,paused:We=!1,..._e})=>{let Se=G(null),be=G(null),pe=G(null),ge=`${Array.isArray(t)?t.join(","):String(t)}|${Array.isArray(l)?l.join(","):String(l??"")}`,W={color:t,accentColor:l,colorKey:ge,amplitude:p,distance:d,enableMouseInteraction:w,lineCount:ce(Math.round(C),1,400),thickness:Math.max(0,oe),softness:Math.max(0,Y),speed:ue,waves:Math.max(0,Ie),split:ce(Xe,0,1),fray:ce(Ne,0,1),angle:Be,seed:Oe,parting:ce(Ve,0,1),taper:ce(ke,0,1),brightness:ce(Ge,.25,2),fade:ce(ze,0,1),opacity:ce(Ye,0,1),paused:We},H=G(W);H.current=W,me(()=>{let z=Se.current,b=be.current,e=b?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!z||!b||!e)return;let D=It(e,eo,to),n=It(e,oo,no);if(!D||!n)return;let R=Xt(e,D,["uTime","uResolution","uFrame","uAmplitude","uDistance","uMouse","uCount","uThickness","uSoftness","uWaves","uSplit","uFray","uSeed","uTurn","uPart","uTaper","uColor","uAccent"]),v=Xt(e,n,["uLines","uResolution","uFade","uOpacity","uCurve"]),xe=e.createVertexArray(),N=e.createBuffer();e.bindVertexArray(xe),e.bindBuffer(e.ARRAY_BUFFER,N);let q=e.getAttribLocation(D,"aPoint");e.enableVertexAttribArray(q),e.vertexAttribPointer(q,2,e.FLOAT,!1,0,0);let k=e.createVertexArray(),J=e.createBuffer();e.bindVertexArray(k),e.bindBuffer(e.ARRAY_BUFFER,J),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let P=e.getAttribLocation(n,"aPosition");e.enableVertexAttribArray(P),e.vertexAttribPointer(P,2,e.FLOAT,!1,0,0),e.bindVertexArray(null);let _=e.createTexture(),T=e.createFramebuffer();e.bindTexture(e.TEXTURE_2D,_),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let f=document.createElement("canvas");f.width=1,f.height=1;let r=f.getContext("2d",{willReadFrequently:!0}),B=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,s={time:0,width:1,height:1,segments:0,colorKey:"",color:[1,1,1],accent:[1,1,1],mouse:[.5,.5],targetMouse:[.5,.5],pointer:[0,0],targetPointer:[0,0],presence:0,inside:!1},U=0,X=0,K=!0,Ee=!0,Q=a=>{if(Array.isArray(a))return[0,1,2].map(i=>ce(Number(a[i]??1),0,1));if(!r)return[1,1,1];r.clearRect(0,0,1,1),r.fillStyle="#ffffff",r.fillStyle=String(a),r.fillRect(0,0,1,1);let[c,m,M]=r.getImageData(0,0,1,1).data;return[c/255,m/255,M/255]},we=a=>{a.colorKey!==s.colorKey&&(s.colorKey=a.colorKey,s.color=Q(a.color),s.accent=a.accentColor===void 0||a.accentColor===null?s.color:Q(a.accentColor))},Fe=a=>{if(a===s.segments)return;s.segments=a;let c=new Float32Array((a+1)*4);for(let m=0;m<=a;m++){let M=m/a;c.set([M,-1,M,1],m*4)}e.bindBuffer(e.ARRAY_BUFFER,N),e.bufferData(e.ARRAY_BUFFER,c,e.STATIC_DRAW)},ie=()=>{let a=Math.max(1,z.clientWidth),c=Math.max(1,z.clientHeight),m=Math.min(window.devicePixelRatio||1,2),M=Math.max(a,c)*m,i=M>Dt?m*Dt/M:m;b.width=Math.max(1,Math.round(a*i)),b.height=Math.max(1,Math.round(c*i)),s.width=a,s.height=c,e.bindTexture(e.TEXTURE_2D,_),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,b.width,b.height,0,e.RGBA,e.UNSIGNED_BYTE,null),e.bindFramebuffer(e.FRAMEBUFFER,T),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,_,0),e.bindFramebuffer(e.FRAMEBUFFER,null),Fe(ce(Math.round(a/3),96,640)),le()},le=()=>{let a=H.current;we(a);let c=b.width,m=b.height,M=a.angle*Math.PI/180,i=Math.cos(M),h=Math.sin(M),x=Math.abs(c*i)+Math.abs(m*h),y=Math.abs(c*h)+Math.abs(m*i),E=c/s.width,A=a.enableMouseInteraction?s.mouse:[.5,.5],O=a.parting*s.presence*2,I=s.pointer[0]*E,L=s.pointer[1]*E,S=[I*i+L*h,-I*h+L*i];e.bindFramebuffer(e.FRAMEBUFFER,T),e.viewport(0,0,c,m),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(D),e.uniform1f(R.uTime,s.time),e.uniform2f(R.uResolution,c,m),e.uniform2f(R.uFrame,x,y),e.uniform1f(R.uAmplitude,a.amplitude),e.uniform1f(R.uDistance,a.distance),e.uniform2f(R.uMouse,A[0],A[1]),e.uniform1f(R.uCount,a.lineCount),e.uniform1f(R.uThickness,a.thickness),e.uniform1f(R.uSoftness,a.softness),e.uniform1f(R.uWaves,a.waves),e.uniform1f(R.uSplit,a.split),e.uniform1f(R.uFray,a.fray),e.uniform1f(R.uSeed,a.seed*13.37),e.uniform2f(R.uTurn,i,h),e.uniform4f(R.uPart,S[0],S[1],O,Math.min(c,m)*.16),e.uniform1f(R.uTaper,a.taper),e.uniform3f(R.uColor,s.color[0],s.color[1],s.color[2]),e.uniform3f(R.uAccent,s.accent[0],s.accent[1],s.accent[2]),e.bindVertexArray(xe),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,(s.segments+1)*2,a.lineCount),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,c,m),e.disable(e.BLEND),e.clear(e.COLOR_BUFFER_BIT),e.useProgram(n),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,_),e.uniform1i(v.uLines,0),e.uniform2f(v.uResolution,c,m),e.uniform1f(v.uFade,a.fade),e.uniform1f(v.uOpacity,a.opacity),e.uniform1f(v.uCurve,2/a.brightness),e.bindVertexArray(k),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)},$=a=>{if(U=0,!Ee||!K||document.hidden)return;let c=H.current,m=X?Math.min(.05,(a-X)/1e3):1/60;X=a;let M=!c.paused&&!B;M&&(s.time+=m*c.speed);let i=1-Math.exp(-m*3);s.mouse[0]+=(s.targetMouse[0]-s.mouse[0])*i,s.mouse[1]+=(s.targetMouse[1]-s.mouse[1])*i;let h=1-Math.exp(-m*10);s.pointer[0]+=(s.targetPointer[0]-s.pointer[0])*h,s.pointer[1]+=(s.targetPointer[1]-s.pointer[1])*h,s.presence+=((s.inside&&c.parting>0?1:0)-s.presence)*(1-Math.exp(-m*4)),le();let x=Math.abs(s.targetMouse[0]-s.mouse[0])>5e-4||Math.abs(s.targetMouse[1]-s.mouse[1])>5e-4||Math.abs(s.targetPointer[0]-s.pointer[0])>.05||Math.abs(s.targetPointer[1]-s.pointer[1])>.05||Math.abs((s.inside&&c.parting>0?1:0)-s.presence)>.002;M||x?U=de($):X=0},Z=()=>{!U&&Ee&&K&&!document.hidden&&(U=de($))},ye=a=>{let c=z.getBoundingClientRect(),m=(a.clientX-c.left)/Math.max(1,c.width),M=(a.clientY-c.top)/Math.max(1,c.height),i=m>=0&&m<=1&&M>=0&&M<=1;i?(s.targetMouse=[m,1-M],s.targetPointer=[a.clientX-c.left-c.width/2,c.height/2-(a.clientY-c.top)],!s.inside&&s.presence<.01&&(s.pointer=[...s.targetPointer])):s.inside&&(s.targetMouse=[.5,.5]),s.inside=i,Z()},Re=()=>{s.inside=!1,s.targetMouse=[.5,.5],Z()},Te=()=>{X=0,Z()},u=new ResizeObserver(ie);u.observe(z);let g=new IntersectionObserver(a=>{K=a.some(c=>c.isIntersecting),K&&(X=0,Z())});return g.observe(z),window.addEventListener("pointermove",ye,{passive:!0}),document.documentElement.addEventListener("pointerleave",Re),document.addEventListener("visibilitychange",Te),ie(),pe.current=()=>{U||le(),Z()},()=>{Ee=!1,De(U),pe.current=null,u.disconnect(),g.disconnect(),window.removeEventListener("pointermove",ye),document.documentElement.removeEventListener("pointerleave",Re),document.removeEventListener("visibilitychange",Te),e.deleteFramebuffer(T),e.deleteTexture(_),e.deleteBuffer(N),e.deleteBuffer(J),e.deleteVertexArray(xe),e.deleteVertexArray(k),e.deleteProgram(D),e.deleteProgram(n)}},[]),me(()=>{pe.current?.()});let{className:F="",...o}=_e;return he("div",{ref:Se,className:`threads-container${F?` ${F}`:""}`,...o,children:he("canvas",{ref:be,className:"threads-canvas","aria-hidden":"true"})})},Nt=ro;var bo=(t,l,p={})=>nt(t,"seda",()=>tt(At,{color:ht(l,t),sheenColor:"#ffffff",lightMode:!mt(),speed:4,scale:p.escala||.72,rotation:p.giro??.35,noiseIntensity:0,ripple:.35,wave:.8,depth:p.hondo??.35,sheen:p.luz??.4,glow:0,dpr:.6,paused:ot,intro:!0,style:{opacity:p.op??.6}}),{fondo:!0,clase:p.clase||""}),Ao=(t,l={})=>nt(t,"olas",()=>tt(Lt,{lineColor:ht(l.color||"var(--tinta)",t),accentColor:l.acento?.()||(mt()?"#b39bff":"#6d28d9"),spacing:l.espacio||13,lineWidth:l.grueso||1.5,amplitude:30,twist:1,speed:.9,mouseRadius:190,mouseStrength:1.2,opacity:l.op??.34,rotation:l.giro||0,dpr:1,paused:ot}),{fondo:!0,clase:l.clase||"rb-derecha"}),Po=(t,l={})=>nt(t,"hilos",()=>tt(Nt,{color:[1,1,1],accentColor:l.acento||[.55,.45,1],amplitude:1.5,distance:.3,enableMouseInteraction:!0,lineCount:36,thickness:.7,speed:.5,angle:62,opacity:l.op??.42,paused:ot}),{fondo:!0,clase:"rb-abajo"});export{Po as hilos,Ao as olas,bo as seda};
