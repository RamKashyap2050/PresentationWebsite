export function detectWebGLSupport() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl')
    if (!gl) return false
    const ext = gl.getExtension?.('WEBGL_lose_context')
    ext?.loseContext?.()
    return true
  } catch {
    return false
  }
}
