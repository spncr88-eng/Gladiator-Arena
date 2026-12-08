/** Dev-only preview identity from VITE_PREVIEW_LABEL. No-op in production builds. */
export function applyPreviewLabel(): void {
  const label = import.meta.env.VITE_PREVIEW_LABEL as string | undefined
  if (!label) return

  const base = document.title?.trim() || 'Gladiator Arena'
  if (!document.title.startsWith(label)) {
    document.title = `${label} · ${base}`
  }

  if (document.getElementById('ga-preview-badge')) return
  const badge = document.createElement('div')
  badge.id = 'ga-preview-badge'
  badge.textContent = label
  badge.setAttribute('aria-hidden', 'true')
  badge.style.cssText =
    'position:fixed;top:8px;right:8px;z-index:2147483647;padding:4px 8px;' +
    'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:600;' +
    'letter-spacing:0.02em;color:#1a1208;background:rgba(245,230,200,0.92);' +
    'border:1px solid rgba(80,50,20,0.35);border-radius:4px;pointer-events:none;user-select:none;'
  document.body.appendChild(badge)
}
