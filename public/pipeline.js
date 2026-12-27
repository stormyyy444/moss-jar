// Camera pipeline: scene -> glass on top -> bloom -> lens blur, film response, grain.
function makePipeline(canvas) {
  const T = THREE, r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false; r.info.autoReset = false;
  const opt = { type: T.HalfFloatType, magFilter: T.LinearFilter, minFilter: T.LinearFilter };
  const A = new T.WebGLRenderTarget(4, 4, { ...opt, samples: 2 }); A.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const B = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), b1 = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), b2 = b1.clone(), C = B.clone();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
  const vs = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  const res = { value: new T.Vector2(4, 4) }, V = v => ({ value: v });
  const copy = pass('varying vec2 vU;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vU);}', { t: V(null) });
  const bright = pass('varying vec2 vU;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;s+=min(texture2D(t,vU+o*px).rgb,vec3(12.));}s*=.25;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(th,th*2.2,l),1.);}', { t: V(null), px: V(new T.Vector2()), th: V(1) });
  const blur = pass('varying vec2 vU;uniform sampler2D t;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float g=exp(-float(i*i)/28.);s+=texture2D(t,vU+d*float(i)*1.5).rgb*g;w+=g;}gl_FragColor=vec4(s/w,1.);}', { t: V(null), d: V(new T.Vector2()) });
  const lens = pass(`varying vec2 vU;uniform sampler2D t,dep;uniform vec2 res;uniform float near,far,focus,ap,maxR;
    float dist(vec2 u){float z=texture2D(dep,u).r*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
    float coc(float d){return clamp(abs(d-focus)/d*ap,0.,1.);}
    void main(){
      float d0=dist(vU),c0=coc(d0);vec3 s=min(texture2D(t,vU).rgb,vec3(20.));float w=1.;if(c0<.03&&coc(dist(vU+vec2(maxR*.7)/res))<.03&&coc(dist(vU-vec2(maxR*.7)/res))<.03){gl_FragColor=vec4(s,1.);return;}float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
      for(int i=1;i<28;i++){float f=sqrt(float(i)/28.),a=float(i)*2.39996+rot;vec2 u=vU+vec2(cos(a),sin(a))*f*maxR/res;float d=dist(u),c=coc(d);
        float k=(d<d0-.02?c:min(c,c0));k=smoothstep(f-.16,f+.02,k)*step(.004,k);vec3 q=min(texture2D(t,u).rgb,vec3(20.));k*=1.+.25*max(q.r,q.g);s+=q*k;w+=k;}
      gl_FragColor=vec4(s/w,1.);}`, { t: V(null), dep: V(A.depthTexture), res, near: V(0.1), far: V(60), focus: V(7), ap: V(1), maxR: V(12) });
  const last = pass(`varying vec2 vU;uniform sampler2D t,bl;uniform float ex,bloom,uT,vig,sat;uniform vec3 tint,lift;
    vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec3 s=texture2D(t,vU).rgb+texture2D(bl,vU).rgb*bloom;s=s*tint*ex+lift;
      vec2 q=vU-.5;s*=1.-vig*smoothstep(.12,.62,dot(q,q)*1.5);
      s=aces(s*1.6);float l=dot(s,vec3(.2126,.7152,.0722));s=mix(vec3(l),s,sat);
      s=mix(s*12.92,1.055*pow(max(s,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,s));
      s+=(h(gl_FragCoord.xy+fract(uT)*91.7)-.5)*.022;gl_FragColor=vec4(s,1.);}`,
    { t: V(null), bl: V(b1.texture), ex: V(1), bloom: V(0.2), uT: V(0), vig: V(0.35), sat: V(1.05), tint: V(new T.Vector3(1, 1, 1)), lift: V(new T.Vector3()) });
  const run = (m, target) => { quad.material = m; r.setRenderTarget(target); r.render(qs, cam); };
  let W = 1, H = 1;
  function size(w, h, dpr) {
    r.setPixelRatio(1); W = Math.max(2, Math.round(w * dpr)); H = Math.max(2, Math.round(h * dpr)); r.setSize(W, H, false); canvas.style.width = '100%'; canvas.style.height = '100%';
    A.setSize(W, H); B.setSize(W, H); C.setSize(W, H); const q = [Math.max(1, W >> 2), Math.max(1, H >> 2)]; b1.setSize(...q); b2.setSize(...q); res.value.set(W, H);
  }
  function render(world, camera, focus, t) {
    r.info.reset(); r.setRenderTarget(A); r.clear(); r.render(world.scene, camera);
    const g = world.grade, u = last.uniforms, l = lens.uniforms;
    l.t.value = A.texture; l.near.value = camera.near; l.far.value = camera.far; l.focus.value = focus; l.ap.value = g.aperture; l.maxR.value = Math.min(W, H) * (g.blur || 0.014); run(lens, C);
    copy.uniforms.t.value = C.texture; run(copy, B); // glass goes on after the lens blur, so it stays crisp
    if (world.glass) { for (const m of world.glassMats) { m.uniforms.tA.value = C.texture; m.uniforms.tD.value = A.depthTexture; m.uniforms.res.value.copy(res.value); } r.setRenderTarget(B); r.render(world.glass, camera); }
    bright.uniforms.t.value = B.texture; bright.uniforms.th.value = g.thresh || 1.2; bright.uniforms.px.value.set(1 / W, 1 / H); run(bright, b1);
    for (let i = 0; i < 2; i++) { const k = 1 + i * 1.6; blur.uniforms.t.value = b1.texture; blur.uniforms.d.value.set(k * 4 / W, 0); run(blur, b2); blur.uniforms.t.value = b2.texture; blur.uniforms.d.value.set(0, k * 4 / H); run(blur, b1); }
    u.t.value = B.texture; u.ex.value = g.exposure; u.bloom.value = g.bloom; u.uT.value = t; u.vig.value = g.vignette; u.sat.value = g.sat || 1.05; u.tint.value.set(...g.tint); u.lift.value.set(...(g.lift || [0, 0, 0]));
    run(last, null);
  }
  // Build the shaders one at a time with a breather between them, so the rest of the browser stays usable.
  async function prepare(world, camera) {
    const rest = ms => new Promise(ok => setTimeout(ok, ms)), one = async (obj, c, scene, target) => { r.setRenderTarget(target); const job = r.compileAsync(obj, c, scene); r.setRenderTarget(null); await Promise.race([job, rest(8000)]); await rest(25); };
    const seen = new Set(), list = []; world.scene.traverse(o => { if (!o.material) return; const k = o.material.uuid + !!o.isInstancedMesh; if (!seen.has(k)) { seen.add(k); list.push(o); } });
    for (const o of list) await one(o, camera, world.scene, A);
    if (world.glass) await one(world.glass, camera, world.glass, B);
    for (const [m, t] of [[lens, C], [copy, B], [bright, b1], [blur, b2], [last, null]]) { quad.material = m; await one(qs, cam, qs, t); }
  }
  return { r, size, render, prepare, get px() { return [W, H]; } };
}

// Glass drawn over the finished scene: bends what is behind it at the edges, reflects the room, holds droplets.
function glassMaterial(cube, o = {}) {
  const V = v => ({ value: v });
  return new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, side: o.back ? THREE.BackSide : THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tA: V(null), tD: V(null), env: V(cube), res: V(new THREE.Vector2()), mist: V(0), uT: V(0), back: V(o.back ? 1 : 0), y0: V(o.y0 ?? 1.9) },
    vertexShader: 'varying vec3 vN,vW;varying vec2 vU;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vW;varying vec2 vU;uniform sampler2D tA,tD;uniform samplerCube env;uniform vec2 res;uniform float mist,uT,back,y0;
      vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
      void main(){vec2 uv=gl_FragCoord.xy/res;if(gl_FragCoord.z>texture2D(tD,uv).r+1e-5)discard;
        vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;
        N=normalize(N+.012*vec3(sin(vW.y*9.+vW.x*4.),sin(vW.x*7.+vW.z*5.),cos(vW.y*6.+vW.z*8.)));
        float c=clamp(dot(N,V),0.,1.),F=.04+.96*pow(1.-c,5.),e=pow(1.-c,2.2);
        vec3 nv=(viewMatrix*vec4(N,0.)).xyz;vec2 asp=vec2(res.y/res.x,1.);
        vec3 refl=textureLod(env,reflect(-V,N),.6).rgb*F*1.25;
        vec3 inner=textureLod(env,reflect(-V,normalize(N*vec3(1.,.6,1.)+vec3(0.,.12,0.))),2.).rgb*F*.1;
        vec3 bg=texture2D(tA,uv-nv.xy*asp*e*.16).rgb*mix(vec3(1.),vec3(.7,.84,.8),e);
        float a=smoothstep(.12,.7,e)*(1.-back*.65);
        // beads of condensation: a big and a small layer
        float ang=atan(vW.x,vW.z);vec3 drop=vec3(0.);float da=0.;
        for(int k=0;k<2;k++){vec2 g=vec2(ang*(k==0?26.:52.),vW.y*(k==0?24.:48.));vec2 id=floor(g),f=fract(g)-.5;vec2 rn=h2(id+float(k)*17.);
          float lim=smoothstep(y0-.9,y0+.35,vW.y)*(.12+mist*.9)+mist*mist*.3;float on=step(rn.x,lim*.75);float R=(.12+.3*rn.y)*on;vec2 q=f-(h2(id+5.)-.5)*.4;q.y*=.86;float l=length(q);
          if(l<R){vec2 m=q/R;float z=sqrt(max(0.,1.-dot(m,m)));vec3 b=texture2D(tA,uv-m*asp*.045).rgb*(.95-.4*m.y);b+=smoothstep(.75,.95,dot(normalize(vec3(m,z)),normalize(vec3(-.4,.7,.6))))*.6;drop=b;da=smoothstep(1.,.8,l/R)*(1.-back*.8);}}
        float fog=mist*.16*smoothstep(y0-1.2,y0+.5,vW.y);
        vec3 col=bg*a+refl+inner;float al=a;col=mix(col,vec3(.62,.68,.66),fog);al=mix(al,1.,fog);
        col=mix(col,drop,da);al=mix(al,1.,da);gl_FragColor=vec4(col,al);}`
  });
}
