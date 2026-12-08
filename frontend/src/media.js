export function normalizeWebUrl(value) {
  const raw = String(value || '').trim()
  if (!raw || raw === '#') return ''
  const candidate = raw.startsWith('//')
    ? `https:${raw}`
    : /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`
  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

export function normalizeNavigationLink(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (raw.startsWith('#')) {
    return /^#(?:\/[A-Za-z0-9/_-]+|[A-Za-z0-9_-]+)$/i.test(raw) ? raw : ''
  }
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    const path = raw.split(/[?#]/, 1)[0].replace(/\/$/, '') || '/'
    return path === '/' ? '#top' : /^\/(?:portfolio|videos|blog|privacy|terms)(?:\/|$)/i.test(path) ? `#${path}` : `#${path.slice(1)}`
  }
  return normalizeWebUrl(raw)
}

export function normalizeMediaUrl(value) {
  const raw = String(value || '').trim()
  if (/^(?:\/|\.\/|\.\.\/)(?!\/)/.test(raw)) return raw
  return normalizeWebUrl(raw)
}

export function videoEmbedUrl(value, autoplay = false) {
  const normalized = normalizeWebUrl(value)
  if (!normalized) return null
  const url = new URL(normalized)
  const host = url.hostname.replace(/^(www\.|m\.)/, '').toLowerCase()
  const play = autoplay ? 1 : 0

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const parts = url.pathname.split('/').filter(Boolean)
    const id = host === 'youtu.be'
      ? parts[0]
      : url.searchParams.get('v') || (['shorts', 'embed', 'live', 'v'].includes(parts[0]) ? parts[1] : '')
    if (/^[\w-]{11}$/.test(id || '')) return `https://www.youtube.com/embed/${id}?autoplay=${play}`
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = url.pathname.match(/\/(?:video\/)?(\d+)/)?.[1]
    if (id) return `https://player.vimeo.com/video/${id}?autoplay=${play}`
  }

  if (host === 'instagram.com') {
    const match = url.pathname.match(/^\/(p|reel|tv)\/([\w-]+)/)
    if (match) return `https://www.instagram.com/${match[1]}/${match[2]}/embed/`
  }

  if (host === 'tiktok.com') {
    const id = url.pathname.match(/\/video\/(\d+)/)?.[1]
    if (id) return `https://www.tiktok.com/player/v1/${id}`
  }

  if (host === 'facebook.com' || host === 'fb.watch') {
    const embed = new URL('https://www.facebook.com/plugins/video.php')
    embed.searchParams.set('href', normalized)
    embed.searchParams.set('show_text', 'false')
    return embed.href
  }

  return null
}

export function isDirectVideoUrl(value) {
  const normalized = normalizeMediaUrl(value)
  if (!normalized) return false
  try {
    return /\.(?:mp4|webm|mov|m4v|ogv)$/i.test(new URL(normalized, 'https://local.invalid').pathname)
  } catch {
    return false
  }
}

export function videoProviderName(value) {
  const normalized = normalizeWebUrl(value)
  if (!normalized) return 'video site'
  const host = new URL(normalized).hostname.replace(/^(www\.|m\.)/, '').toLowerCase()
  if (host === 'youtu.be' || host.includes('youtube')) return 'YouTube'
  if (host.includes('vimeo')) return 'Vimeo'
  if (host.includes('instagram')) return 'Instagram'
  if (host.includes('tiktok')) return 'TikTok'
  if (host.includes('facebook') || host === 'fb.watch') return 'Facebook'
  if (host.includes('twitter') || host === 'x.com') return 'X'
  return host
}
