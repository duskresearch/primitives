// Shaders are compiled by the browser beside the page, and nobody waits for them until they are done.
const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
export function link(gl, frag) {
  const p = gl.createProgram(), S = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }), X = gl.getExtension("KHR_parallel_shader_compile"), at = {}; gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
  return { p, at: (n) => (at[n] ??= gl.getUniformLocation(p, n)), async ready() { while (X && !gl.getProgramParameter(p, X.COMPLETION_STATUS_KHR)) await new Promise((ok) => setTimeout(ok, 16)); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(S.map((s) => gl.getShaderInfoLog(s)).join("\n") + gl.getProgramInfoLog(p)); return this; } };
}
