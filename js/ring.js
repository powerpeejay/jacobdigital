/* ring.js — der Jacob-Digital-Ring als 3D-Objekt.
   Reines WebGL, keine Bibliothek. Ein verdrehtes Band, komplett im Vertex-Shader berechnet.
   Koordinaten kommen in CSS-Pixeln (cx, cy, r), damit sich HTML exakt am Ring ausrichten kann. */
window.JDRing = (function () {
  'use strict';

  const VS = `
    attribute vec2 aUV;
    uniform vec2 uRes, uCenter;
    uniform float uR, uFlow;
    uniform mat3 uRot;
    varying vec3 vN, vP;
    varying float vU, vRim;
    const float PI = 3.14159265;
    const float A = 0.265, B = 0.062, E = 0.6;

    vec3 frame(float u, vec2 q) {
      float th = PI * 0.5 - u * 2.0 * PI;
      float tw = 1.5 * u * 2.0 * PI + uFlow;
      vec2 p = vec2(q.x * cos(tw) - q.y * sin(tw), q.x * sin(tw) + q.y * cos(tw));
      return vec3(cos(th) * (1.0 + p.x), sin(th) * (1.0 + p.x), p.y);
    }
    vec3 dirAt(float u, vec2 q) {
      return frame(u, q) - frame(u, vec2(0.0));
    }

    void main() {
      float t = aUV.y * 2.0 * PI;
      float c = cos(t), s = sin(t);
      vec2 q  = vec2(A * sign(c) * pow(abs(c), E), B * sign(s) * pow(abs(s), E));
      vec2 n2 = normalize(vec2(sign(c) * pow(abs(c), 2.0 - E) / A, sign(s) * pow(abs(s), 2.0 - E) / B));
      vec3 p  = frame(aUV.x, q);
      vec3 du = frame(aUV.x + 0.002, q) - frame(aUV.x - 0.002, q);
      vec3 dv = dirAt(aUV.x, vec2(-n2.y, n2.x));
      vec3 n  = normalize(cross(du, dv));
      if (dot(n, dirAt(aUV.x, n2)) < 0.0) n = -n;

      vec3 P = uRot * p;
      vN = uRot * n;
      vP = P;
      vU = aUV.x;
      vRim = abs(q.x) / A;

      float w = 1.0 - P.z / 4.5;
      vec2 px = uCenter + vec2(P.x, -P.y) * uR / w;
      vec2 ndc = vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0);
      gl_Position = vec4(ndc * w, -P.z * 0.4 * w, w);
    }`;

  const FS = `
    precision highp float;
    varying vec3 vN, vP;
    varying float vU, vRim;
    uniform float uFill, uGhost, uTone;

    float box(vec3 r, vec3 c, vec3 up, vec2 size, float soft) {
      vec3 x = normalize(cross(up, c)), y = cross(c, x);
      vec2 q = abs(vec2(dot(r, x), dot(r, y))) - size;
      return step(0.0, dot(r, c)) * (1.0 - smoothstep(-soft, soft, max(q.x, q.y)));
    }

    void main() {
      float on = 1.0 - smoothstep(uFill - 0.004, uFill + 0.004, vU);
      if (uFill >= 1.0) on = 1.0;
      if (on < 0.5 && uGhost < 0.01) discard;

      vec3 N = normalize(vN), V = vec3(0.0, 0.0, 1.0);
      vec3 R = reflect(-V, N);
      float ndv = max(dot(N, V), 0.0);

      /* Markenfarben: #0A3FA0 (Schattenseite im Logo), #1586FC, #35C3FF (Lichtseite im Logo) */
      vec3 deep = vec3(0.020, 0.170, 0.520);
      vec3 blue = vec3(0.082, 0.525, 0.988);
      vec3 cyan = vec3(0.210, 0.765, 1.000);

      float key  = dot(N, normalize(vec3(-0.45, 0.75, 0.55)));
      vec3 col = mix(deep, blue, smoothstep(-0.55, 0.45, key));
      col = mix(col, cyan, smoothstep(0.35, 1.0, key) * 0.85);

      /* Lichtwannen wie im Fotostudio */
      float s1 = box(R, normalize(vec3(-0.5, 0.75, 0.45)), vec3(0.0, 0.0, 1.0), vec2(0.62, 0.13), 0.05);
      float s2 = box(R, normalize(vec3(0.85, 0.15, 0.4)),  vec3(0.0, 1.0, 0.0), vec2(0.07, 0.6), 0.05);
      float s3 = box(R, normalize(vec3(0.1, -0.8, 0.5)),   vec3(0.0, 0.0, 1.0), vec2(0.5, 0.09), 0.12);
      float fres = pow(1.0 - ndv, 3.0);
      col += vec3(1.0) * s1 * 0.62 + vec3(0.75, 0.92, 1.0) * s2 * 0.45 + vec3(0.2, 0.6, 1.0) * s3 * 0.35;
      col += vec3(0.35, 0.72, 1.0) * fres * 0.45;
      col *= 0.86 + 0.14 * smoothstep(-0.5, 0.5, vP.z);

      /* heller Porzellanton für blaue Flächen */
      vec3 pale = mix(vec3(0.62, 0.80, 1.0), vec3(1.0), smoothstep(-0.5, 0.6, key));
      pale += s1 * 0.3 + s2 * 0.15;
      col = mix(col, pale, uTone);

      /* noch nicht erreichter Teil: mattes Hellgrau */
      vec3 ghost = mix(vec3(0.80, 0.82, 0.85), vec3(0.955, 0.96, 0.97), smoothstep(-0.5, 0.7, key));
      col = mix(ghost, col, on);
      gl_FragColor = vec4(min(col, 1.0), 1.0);
    }`;

  function rot(ax, ay, az) {
    const [a, b, c, d, e, f] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)];
    /* Rx * Ry * Rz, spaltenweise */
    return new Float32Array([
      c * e, a * f + b * d * e, b * f - a * d * e,
      -c * f, a * e - b * d * f, b * e + a * d * f,
      d, -b * c, a * c
    ]);
  }

  return function create(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;

    const U = {};
    let count = 0;
    function setup() {
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.warn('Ring-Shader:', gl.getShaderInfoLog(s));
          return false;
        }
        gl.attachShader(prog, s);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);

      const NU = 420, NV = 56;
      const uv = new Float32Array((NU + 1) * (NV + 1) * 2);
      const idx = new Uint16Array(NU * NV * 6);
      let k = 0;
      for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { uv[k++] = i / NU; uv[k++] = j / NV; }
      k = 0;
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const a = i * (NV + 1) + j, b = a + NV + 1;
        idx[k++] = a; idx[k++] = b; idx[k++] = a + 1;
        idx[k++] = b; idx[k++] = b + 1; idx[k++] = a + 1;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'aUV');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);

      ['uRes', 'uCenter', 'uR', 'uFlow', 'uRot', 'uFill', 'uGhost', 'uTone'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
      count = idx.length;
      return true;
    }
    if (!setup()) return null;

    let w = 0, h = 0, lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; canvas.style.opacity = 0; });
    /* iOS verwirft Grafikspeicher von Hintergrund-Tabs: danach neu aufbauen */
    canvas.addEventListener('webglcontextrestored', () => {
      if (!setup()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      lost = false; canvas.style.opacity = '';
    });

    return {
      get w() { return w; },
      get h() { return h; },
      resize() {
        w = canvas.clientWidth; h = canvas.clientHeight;
        /* bis 3x auf kleinen Displays (iPhone), sonst höchstens 2x */
        const dpr = Math.min(window.devicePixelRatio || 1, Math.max(2, Math.min(3, Math.sqrt(3e6 / (w * h || 1)))));
        const W = Math.round(w * dpr), H = Math.round(h * dpr);
        if (canvas.width === W && canvas.height === H) return;
        canvas.width = W; canvas.height = H;
        gl.viewport(0, 0, canvas.width, canvas.height);
      },
      draw(o) {
        if (lost || !w) return;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform2f(U.uRes, w, h);
        gl.uniform2f(U.uCenter, o.cx, o.cy);
        gl.uniform1f(U.uR, o.r);
        gl.uniform1f(U.uFlow, o.flow || 0);
        gl.uniformMatrix3fv(U.uRot, false, rot(o.ax || 0, o.ay || 0, o.az || 0));
        gl.uniform1f(U.uFill, o.fill === undefined ? 1 : o.fill);
        gl.uniform1f(U.uGhost, o.ghost || 0);
        gl.uniform1f(U.uTone, o.tone || 0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      }
    };
  };
})();
