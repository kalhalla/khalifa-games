// ============================================================================
// ATMO — one atmosphere shared by sky, haze, terrain, water, clouds and debris.
// Everything that needs "what colour is the air in this direction" or "is the
// sun blocked by a cloud here" asks this object, so all of it always agrees.
// ============================================================================
const ATMO = (() => {
  const has = typeof window !== 'undefined' && typeof location !== 'undefined';
  const touch = has && ((window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window);
  const q = has ? new URLSearchParams(location.search).get('q') : null;
  let slow = false; try { slow = has && localStorage.getItem('glider.slow') === '1'; } catch (e) {}
  const tier = q === 'low' || q === 'high' ? q : (touch || slow ? 'low' : 'high');   // ?q=low|high overrides
  const sunDir = new THREE.Vector3(300, 262, 205).normalize()   /* 36 degrees up: relief on every slope */;
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;

  // Shared uniforms: hand these very objects to any material that needs them.
  const uniforms = {
    uTime:      { value: 0 },                              // seconds, wrapped at 3600
    uOrigin:    { value: new THREE.Vector2() },            // floating origin mod 1920 m: world.xz + uOrigin = stable pattern coords
    uHeightTex: { value: null },                           // terrain height, metres, R16F, toroidal: see atmoGround()
    uHeightRect:{ value: new THREE.Vector4(0, 0, 0, 0) },  // render-space x0,z0,x1,z1 where uHeightTex is valid
    uCloudSh:   { value: white },                          // cloud shadow map (r = sun transmittance)
    uCloudShM:  { value: new THREE.Vector4(0, 0, 0, 0) },  // uv = ground-projected world.xz * zw + xy
  };
  const v = c => c.toArray().map(n => n.toFixed(5)).join(',');

  // GLSL: sky radiance (LINEAR, pre-tonemap) for a unit direction. No sun disc.
  const skyGLSL = `
  const vec3 ATMO_SUN = vec3(${v(sunDir)});
  vec3 atmoSky(vec3 d, vec3 hor) {
    float y = max(d.y, 0.0);
    float t = 1.0 - exp(-y * 3.6);
    vec3 zen = vec3(0.050, 0.165, 0.46);
    vec3 mid = vec3(0.215, 0.43, 0.80);
    vec3 col = mix(mix(hor, mid, smoothstep(0.0, 0.55, t)), zen, smoothstep(0.35, 1.0, t));
    float s = max(dot(d, ATMO_SUN), 0.0);
    float low = exp(-y * 2.2);
    col += vec3(1.0, 0.80, 0.55) * (pow(s, 5.0) * 0.16 + pow(s, 48.0) * 0.30) * (0.55 + 0.45 * low);
    return col;
  }
`;
  // GLSL: haze amount at distance (metres). Fully opaque by the far terrain edge.
  const hazeGLSL = `
  float atmoHaze(float dist) {
    float a = 1.0 - exp(-pow(dist / 3500.0, 1.5));
    return max(a, smoothstep(2700.0, 3700.0, dist));
  }
  // air scatters blue first: a far ridge loses its reds and gains blue long before it fades out
  vec3 atmoMix(vec3 c, vec3 sky, float a) {
    vec3 k = vec3(pow(a, 1.28), pow(a, 1.08), pow(a, 0.87));
    return mix(c, sky, k);
  }
`;
  // GLSL (needs the uniforms above): ground height / water depth and cloud shadow
  const groundGLSL = `
  uniform sampler2D uHeightTex; uniform vec4 uHeightRect; uniform vec2 uOrigin;
  // terrain height at render-space xz (negative = under water). .y = 1 where valid
  vec2 atmoGround(vec2 xz) {
    vec2 a = step(uHeightRect.xy, xz) * step(xz, uHeightRect.zw);
    return vec2(texture2D(uHeightTex, ((xz + uOrigin) / 3.0 + 0.5) / 640.0).r, a.x * a.y);
  }
`;
  const cloudGLSL = `
  uniform sampler2D uCloudSh; uniform vec4 uCloudShM;
  // sun transmittance through the clouds at a render-space point (1 = full sun)
  float atmoCloudSun(vec3 wp) {
    if (uCloudShM.z == 0.0) return 1.0;
    vec2 xz = wp.xz - ATMO_SUN.xz * (wp.y / ATMO_SUN.y);   // slide down the sun ray to y = 0
    vec2 uv = xz * uCloudShM.zw + uCloudShM.xy;
    vec2 e = smoothstep(vec2(0.0), vec2(0.06), uv) * smoothstep(vec2(1.0), vec2(0.94), uv);
    return mix(1.0, texture2D(uCloudSh, uv).r, e.x * e.y);
  }
`;

  // ---- replace three's fog with ours, in every built-in material at once.
  // Haze is mixed in LINEAR light before tone mapping, along the true view ray.
  const SC = THREE.ShaderChunk;
  SC.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  SC.fog_vertex = '#ifdef USE_FOG\n vFogRay = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
  SC.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogRay;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n' + skyGLSL + hazeGLSL + '\n#endif';
  SC.fog_fragment = '';
  SC.tonemapping_fragment = `#ifdef USE_FOG
    { float fd = length(vFogRay);
      gl_FragColor.rgb = atmoMix(gl_FragColor.rgb, atmoSky(vFogRay / max(fd, 0.001), pow(fogColor, vec3(2.2))), atmoHaze(fd)); }
  #endif\n` + SC.tonemapping_fragment;

  // make a lit built-in material receive cloud shadows (direct light only)
  function patch(mat) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      if (prev) prev(s, r);
      s.uniforms.uCloudSh = uniforms.uCloudSh; s.uniforms.uCloudShM = uniforms.uCloudShM;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAtmoW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vAtmoW = transpose(mat3(viewMatrix)) * mvPosition.xyz + cameraPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nvarying vec3 vAtmoW;\n' + cloudGLSL)
        .replace('#include <lights_fragment_begin>', SC.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
          'getDirectionalLightInfo( directionalLight, directLight );\n directLight.color *= atmoCloudSun(vAtmoW);'));
    };
    const key = mat.customProgramCacheKey;
    mat.customProgramCacheKey = () => key.call(mat) + '|atmo';
    return mat;
  }
  return { tier, high: tier === 'high', touch, sunDir, uniforms, skyGLSL, hazeGLSL, groundGLSL, cloudGLSL, patch, renderer: null, worldTextures: [] };
})();


