// Envolturas de shader para materiales de los karts (recorte de ruedas, tema de pintura...).
// Cada envoltura sabe de qué tipo es: al volver a aplicar un tipo se quita la anterior de ese mismo tipo
// (aunque venga copiada de otro material), así nunca queda el mismo código dos veces en el shader —
// dos veces no compila y la pieza desaparece.
const mkW = (kind, tag, body, base) => { const w = (sh, r) => { if (w._base) w._base(sh, r); body(sh, r); }; w._kind = kind; w._tag = tag; w._body = body; w._base = base; return w; };
const strip = (fn, kind) => !fn || !fn._kind ? fn : fn._kind === kind ? strip(fn._base, kind) : mkW(fn._kind, fn._tag, fn._body, strip(fn._base, kind));
const keyOf = fn => !fn ? '' : fn._kind ? keyOf(fn._base) + '|' + fn._kind + fn._tag : String(fn);
export function wrapShader(mat, kind, tag, body) {
  const own = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  mat.onBeforeCompile = mkW(kind, String(tag || ''), body, strip(own, kind));
  mat.customProgramCacheKey = function () { return keyOf(this.onBeforeCompile); };
  mat.needsUpdate = true;
}
