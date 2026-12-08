import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { FaFacebookF, FaInstagram, FaTelegramPlane, FaTwitter, FaWhatsapp, FaYoutube } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import { SiApplemusic, SiAudiomack, SiDeezer, SiSoundcloud, SiSpotify, SiYoutubemusic } from 'react-icons/si'
import { FiCheck, FiChevronDown, FiCopy, FiHeart, FiMail, FiMapPin, FiMoreVertical, FiMusic, FiPause, FiPlay, FiRotateCcw, FiRotateCw, FiSend, FiShare2, FiShoppingCart, FiSkipBack, FiSkipForward, FiVolume2, FiVolumeX, FiX } from 'react-icons/fi'
import { steps } from './assets'
import { useStore, money } from './store'
import { flyToCart } from './fly'
import { CONTACT_EMAIL, EmailAddress } from './email'
import { ShakePrice, btnGhost, btnPrimary, ease, fieldCls, useMediaQuery, wrap } from './ui'
import { normalizeMediaUrl, normalizeNavigationLink, normalizeWebUrl } from './media'

/* ---------- Hero: 9-image slider with smooth transitions ---------- */
const SLIDE_SECONDS = 6
const heroCaptions = [
  'Soft morning light settles into every layer of this original work.',
  'A little Lagos warmth, held in colour and careful brushwork.',
  'Look closer and small marks begin to tell a larger story.',
  'Earthy pigments bring a familiar, welcoming feeling into the room.',
  'Quiet details reward a slower look at the canvas.',
  'Loose lines and bold colour give this piece its own rhythm.',
  'Built patiently, one thoughtful layer at a time.',
  'A bright focal point for a home that loves a good story.',
  'Find the work that feels like it has been waiting for you.',
]

export function Hero() {
  const { settings } = useStore()
  const slides = (settings.heroImages || []).map(normalizeMediaUrl).filter(Boolean)
  if (slides.length === 0 && settings.heroImage) slides.push(normalizeMediaUrl(settings.heroImage))
  const [i, setI] = useState(0)
  const lines = settings.headline.split('|')
  const idx = slides.length ? i % slides.length : 0
  const activeSlide = slides[idx]
  const slideHref = normalizeNavigationLink(settings.heroLinks?.[idx])
  let slideOpensNewTab = false
  if (slideHref && /^https?:\/\//i.test(slideHref)) {
    try { slideOpensNewTab = new URL(slideHref).origin !== window.location.origin } catch { slideOpensNewTab = false }
  }
  const navigateSlide = (event) => {
    if (!slideHref || slideHref.startsWith('#')) return
    const destination = new URL(slideHref)
    if (destination.origin !== window.location.origin) return
    event.preventDefault()
    let hash = destination.hash
    if (!hash) {
      const path = destination.pathname.replace(/\/$/, '') || '/'
      hash = path === '/' ? '#top' : /^\/(?:portfolio|videos|blog|privacy|terms)(?:\/|$)/i.test(path) ? `#${path}` : `#${path.slice(1)}`
    }
    if (window.location.hash !== hash) window.location.hash = hash
    else if (hash && !hash.startsWith('#/')) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }
  const SlideLink = slideHref ? 'a' : 'div'

  return (
    <section id="top" className="relative min-h-svh overflow-hidden bg-paper dark:bg-night">
        <motion.div className="absolute inset-0 opacity-20" aria-hidden="true">
          <AnimatePresence initial={false}>
            {activeSlide && <motion.img
              key={`background-${idx}`} src={activeSlide} alt=""
              className="absolute inset-0 h-full w-full object-cover"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
            />}
          </AnimatePresence>
        </motion.div>
        <div className={`${wrap} relative z-10 grid min-h-svh w-full items-start gap-4 pb-12 pt-24 sm:items-center sm:py-20 md:grid-cols-12 md:gap-10`}>
          <motion.div className="md:col-span-7">
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              {lines.map((l, n) => (
                <span key={l + n} className="block overflow-hidden pb-1">
                  <motion.span className={`block ${n === lines.length - 1 ? 'text-primary' : ''}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease }}>
                    {l}
                  </motion.span>
                </span>
              ))}
            </h1>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={idx} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45 }} className="mt-4 max-w-md text-sm text-neutral-700 dark:text-neutral-200 sm:text-base">
                {activeSlide ? (heroCaptions[idx] || `Discover the colours and details in this featured work from ${settings.location}.`) : 'Featured artwork will appear here.'}
              </motion.p>
            </AnimatePresence>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease }} className="mt-4 flex flex-wrap gap-3">
              <a href="#gallery" className={`${btnPrimary} gap-2`}><FiShoppingCart aria-hidden="true" />Shop originals</a>
              <a href="#/portfolio" className={btnGhost}>View portfolio</a>
            </motion.div>
          </motion.div>

          <motion.div className="md:col-span-5">
            <motion.div
              className="relative h-[50svh] min-h-56 overflow-hidden rounded-2xl bg-neutral-200 dark:bg-night-raised sm:h-[60svh] md:h-[80svh]"
              initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.75, ease }}
            >
              {activeSlide ? (
                <>
                  <SlideLink
                    href={slideHref || undefined}
                    onClick={navigateSlide}
                    target={slideOpensNewTab ? '_blank' : undefined}
                    rel={slideOpensNewTab ? 'noopener noreferrer' : undefined}
                    aria-label={slideHref ? `Open destination for featured painting ${idx + 1}` : undefined}
                    className={`absolute inset-0 block ${slideHref ? 'cursor-pointer' : ''}`}
                  >
                    <AnimatePresence initial={false}>
                      <motion.img
                        key={idx} src={activeSlide} alt={`Featured painting ${idx + 1} of ${slides.length}`}
                        className="absolute inset-0 h-full w-full object-cover"
                        initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                        transition={{ duration: 1.2, ease: 'easeOut' }}
                      />
                    </AnimatePresence>
                    <div className="absolute bottom-4 left-4 flex items-center gap-1.5" aria-hidden="true">
                      {[0, 1, 2].map((segment) => (
                        <span key={segment} className="h-1.5 w-7 overflow-hidden rounded-sm bg-white/40">
                          <motion.span
                            key={`${i}-${segment}`}
                            className="block h-full rounded-sm bg-primary"
                            initial={{ width: '0%' }}
                            animate={{ width: '100%' }}
                            transition={{ duration: SLIDE_SECONDS / 3, delay: segment * (SLIDE_SECONDS / 3), ease: 'linear' }}
                            onAnimationComplete={() => { if (segment === 2) setI((n) => n + 1) }}
                          />
                        </span>
                      ))}
                    </div>
                  </SlideLink>
                </>
              ) : (
                <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-neutral-100 via-neutral-200 to-primary/20 text-sm text-neutral-500 dark:from-night-raised dark:via-night dark:to-primary/10 dark:text-neutral-400">
                  Featured artwork
                </div>
              )}
            </motion.div>
          </motion.div>
        </div>
    </section>
  )
}

/* ---------- Marquee ---------- */
export function Marquee() {
  const { works } = useStore()
  const artWords = ['Pigment', 'Texture', 'Gesture', 'Rhythm', 'Contrast', 'Colour', 'Form', 'Light', 'Movement', 'Imagination']
  const items = [...(works.length ? works.map((w) => w.title) : ['Original works']), ...artWords]
  const row = [...items, ...items]
  return (
    <div className="relative z-10 overflow-hidden bg-primary py-2 text-primary-ink" aria-hidden="true">
      <div className="flex w-max animate-marquee items-center gap-6 text-base font-medium">
        {row.map((n, i) => (
          <span key={`${i}-${n}`} className="flex shrink-0 items-center gap-4 whitespace-nowrap">
            <span>{n}</span>
            <span className="text-base opacity-75">•</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ---------- Modal (add to cart for sale items, viewer for archive) ---------- */
function Modal({ item, onClose }) {
  const { addToCart, cart } = useStore()
  const imgRef = useRef(null)
  const isSale = item.collection === 'sale'
  const canOriginal = item.status === 'available'
  const canPrint = Number(item.printPrice) > 0
  const [option, setOption] = useState(canOriginal ? 'Original' : 'Print')
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const inCart = cart.some((c) => c.workId === item.id && c.option === option)
  const price = option === 'Original' ? item.price : item.printPrice
  // The image bounces into the cart icon, and the item is added when it lands.
  const add = () => { flyToCart(imgRef.current, () => addToCart(item, option)); onClose() }

  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        role="dialog" aria-modal="true" aria-label={item.title} onClick={(e) => e.stopPropagation()}
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.4, ease }}
        className="grid max-h-[92svh] w-full max-w-3xl overflow-auto rounded-t-2xl bg-paper dark:bg-night-raised sm:grid-cols-2 sm:rounded-2xl"
      >
        {item.image ? <img ref={imgRef} src={normalizeMediaUrl(item.image)} alt={item.title} className="h-56 w-full object-cover sm:h-full" /> : <div className="grid h-56 w-full place-items-center bg-neutral-100 text-sm text-neutral-500 dark:bg-night sm:min-h-96">Artwork image not added</div>}
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-neutral-500">{item.medium}{item.size ? `, ${item.size}` : ''}{item.year ? `, ${item.year}` : ''}</p>
            </div>
            <button onClick={onClose} aria-label="Close" className="rounded-full px-2 text-2xl leading-none">&times;</button>
          </div>
          {isSale && (canOriginal || canPrint) ? (
            <div className="mt-6 space-y-4">
              <div className="flex gap-2">
                {[['Original', canOriginal], ['Print', canPrint]].map(([o, ok]) => (
                  <button type="button" key={o} disabled={!ok} onClick={() => setOption(o)} className={`flex-1 rounded-full border px-3 py-2 text-sm disabled:opacity-40 ${option === o ? 'border-primary bg-primary text-primary-ink' : 'border-black/15 dark:border-white/20'}`}>
                    {o}{ok ? ', ' : ', unavailable'}{ok && <ShakePrice>{money(o === 'Original' ? item.price : item.printPrice)}</ShakePrice>}
                  </button>
                ))}
              </div>
              <button disabled={inCart} onClick={add} className={`${btnPrimary} w-full gap-2 disabled:opacity-60`}>
                {inCart ? 'Already in your cart' : <><FiShoppingCart aria-hidden="true" />Add to cart, {money(price)}</>}
              </button>
              <p className="text-xs text-neutral-500">Originals are one of one. Shipping is added at checkout.</p>
            </div>
          ) : (
            <p className="mt-8 text-sm text-neutral-600 dark:text-neutral-300">
              {isSale ? 'This piece has found a home. Ask about a similar commission.' : 'Part of the archive, shown for display. Prints of selected works may be available on request.'}
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

/* ---------- Gallery: For sale / Archive ---------- */
const badge = { available: 'bg-primary text-primary-ink', reserved: 'bg-neutral-900 text-white', sold: 'bg-neutral-500 text-white' }

// Mobile: one image per row. Each card sticks while the next slides over it, then fades out.
function StackCard({ w, last, onOpen }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const opacity = useTransform(scrollYProgress, [0, 0.5, 1], [1, 1, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.93])
  return (
    <div ref={ref} className={last ? '' : 'h-[112svh]'}>
      <motion.div style={{ opacity, scale }} className="sticky top-20">
        <GalleryCard w={w} onOpen={onOpen} />
      </motion.div>
    </div>
  )
}

function GalleryCard({ w, onOpen }) {
  const { cart, addToCart, settings } = useStore()
  const imageRef = useRef(null)
  const imageFrameRef = useRef(null)
  const { scrollYProgress: imageScrollProgress } = useScroll({ target: imageFrameRef, offset: ['start end', 'end start'] })
  const imageParallaxY = useTransform(imageScrollProgress, [0, 1], [-18, 18])
  const [liked, setLiked] = useState(false)
  const [copied, setCopied] = useState(false)
  const isSale = w.collection === 'sale'
  const canOriginal = isSale && w.status === 'available'
  const canPrint = isSale && Number(w.printPrice) > 0
  const option = canOriginal ? 'Original' : canPrint ? 'Print' : null
  const inCart = option && cart.some((item) => item.workId === w.id && item.option === option)

  const add = () => {
    if (!option) return onOpen(w)
    flyToCart(imageRef.current, () => addToCart(w, option))
  }
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#gallery`
    const details = { title: w.title, text: `${w.title} by ${settings.name}`, url }
    try {
      if (navigator.share) await navigator.share(details)
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
      }
    } catch (error) {
      if (error?.name !== 'AbortError') setCopied(false)
    }
  }

  return (
    <article className="client-card-tilt flex h-full flex-col rounded-3xl bg-paper-raised p-4 shadow-sm hover:shadow-xl dark:bg-night-raised sm:p-5">
      <div className="relative">
        <button type="button" onClick={() => onOpen(w)} aria-label={`View ${w.title}`} className="block w-full text-left">
          <div ref={imageFrameRef} className="relative aspect-[4/5] max-h-[58svh] overflow-hidden rounded-2xl bg-neutral-100 dark:bg-night">
            {w.image ? <motion.img ref={imageRef} style={{ y: imageParallaxY, scale: 1.08 }} whileHover={{ scale: 1.14 }} transition={{ duration: 0.7, ease }} src={normalizeMediaUrl(w.image)} alt={w.title} loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-sm text-neutral-500">Artwork image not added</div>}
            {isSale && w.status && <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-medium capitalize ${badge[w.status]}`}>{w.status}</span>}
          </div>
        </button>
        <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-xl bg-primary text-primary-ink shadow-lg">
          <button type="button" onClick={() => setLiked((value) => !value)} aria-pressed={liked} aria-label={liked ? `Remove ${w.title} from favorites` : `Add ${w.title} to favorites`} className="flex h-11 w-11 items-center justify-center text-lg transition hover:bg-primary-soft">
            <FiHeart className={liked ? 'fill-current' : ''} />
          </button>
          <button type="button" onClick={share} aria-label={copied ? 'Artwork link copied' : `Share ${w.title}`} className="flex h-11 w-11 items-center justify-center text-lg transition hover:bg-primary-soft">
            <FiShare2 />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-1 pt-4">
        <button type="button" onClick={() => onOpen(w)} className="text-left text-base font-semibold leading-snug transition hover:text-primary sm:text-lg">{w.title}</button>
        {isSale ? <ShakePrice className="mt-2 text-base font-semibold text-neutral-500">{money(w.price)}</ShakePrice> : <p className="mt-2 text-sm font-medium text-neutral-500">Archive work</p>}
        <p className="mt-2 min-h-5 text-xs text-neutral-500">
          {[w.medium, w.size, w.year].filter(Boolean).join(' · ') || (isSale ? 'Original artwork' : 'From the archive')}
        </p>
        <button type="button" onClick={add} disabled={Boolean(option && inCart)} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary hover:text-primary-ink disabled:cursor-default disabled:bg-neutral-700 disabled:text-white/80">
          {option && <FiShoppingCart aria-hidden="true" />}
          <span>{option ? (inCart ? 'Added to cart' : option === 'Print' ? 'Add print to cart' : 'Add to cart') : isSale ? 'View details' : 'View artwork'}</span>
        </button>
      </div>
    </article>
  )
}

export function Gallery() {
  const [tab, setTab] = useState('sale')
  const [open, setOpen] = useState(null)
  const isDesktop = useMediaQuery('(min-width: 768px)')
  const { works } = useStore()
  useEffect(() => {
    const h = (e) => setTab(e.detail)
    window.addEventListener('gallery-tab', h)
    return () => window.removeEventListener('gallery-tab', h)
  }, [])
  const items = works.filter((w) => w.collection === tab)
  return (
    <section id="gallery" className={`${wrap} py-20`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Gallery</h2>
        <div role="tablist" className="flex rounded-full border border-black/10 p-1 dark:border-white/15">
          {[['sale', 'For sale'], ['archive', 'Archive']].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className="relative rounded-full px-5 py-2 text-sm font-medium">
              {tab === id && <motion.span layoutId="gallery-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className={`relative ${tab === id ? 'text-primary-ink' : ''}`}>{label}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 max-w-lg text-sm text-neutral-600 dark:text-neutral-300">
        {tab === 'sale' ? 'Original works ready to ship. Tap a piece to order.' : 'A record of past work, shown for display.'}
      </p>

      {isDesktop ? (
        <motion.div layout className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-6">
          <AnimatePresence mode="popLayout">
            {items.map((w, i) => (
              <motion.div key={w.id} layout initial={{ opacity: 0, y: 24, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: '-70px' }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.6, ease, delay: i * 0.05 }} className="h-full">
                <GalleryCard w={w} onOpen={setOpen} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div key={tab} className="mt-8">
          {items.map((w, i) => <StackCard key={w.id} w={w} last={i === items.length - 1} onOpen={setOpen} />)}
        </div>
      )}
      <AnimatePresence>{open && <Modal item={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  )
}

/* ---------- Commissions ---------- */
export function Commissions() {
  return (
    <section id="commissions" className="bg-neutral-100 py-20 dark:bg-night-raised">
      <div className={wrap}>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Commissions</h2>
        <p className="mt-3 max-w-lg text-sm text-neutral-600 dark:text-neutral-300">Have something specific in mind? Here is how it works.</p>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <motion.li key={s.title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6, ease, delay: i * 0.1 }} className="h-full">
              <div className="client-card-tilt h-full rounded-2xl border border-black/10 bg-paper p-6 dark:border-white/10 dark:bg-night">
                <span className="text-3xl font-semibold text-primary">{i + 1}</span>
                <h3 className="mt-3 font-medium">{s.title}</h3>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{s.text}</p>
              </div>
            </motion.li>
          ))}
        </ol>
        <a href="#gallery" className={`${btnPrimary} mt-10`}>Start a commission</a>
      </div>
    </section>
  )
}

/* ---------- Music ---------- */
function Equalizer({ playing }) {
  return (
    <span className="flex h-5 items-end gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <motion.span key={i} className="w-1 rounded-sm bg-[#20d66b]" animate={{ height: playing ? ['20%', '100%', '40%', '80%'] : '20%' }} transition={playing ? { duration: 0.8, repeat: Infinity, repeatType: 'mirror', delay: i * 0.12 } : { duration: 0.2 }} />
      ))}
    </span>
  )
}

const MUSIC_DESCRIPTION = 'Blending raw emotion with rich, layered production, each track reflects a distinct chapter'
const MUSIC_PLATFORMS = [
  { key: 'spotify', label: 'Spotify', Icon: SiSpotify },
  { key: 'appleMusic', label: 'Apple Music', Icon: SiApplemusic },
  { key: 'youtubeMusic', label: 'YouTube Music', Icon: SiYoutubemusic },
  { key: 'youtube', label: 'YouTube', Icon: FaYoutube },
  { key: 'audiomack', label: 'Audiomack', Icon: SiAudiomack },
  { key: 'soundcloud', label: 'SoundCloud', Icon: SiSoundcloud },
  { key: 'deezer', label: 'Deezer', Icon: SiDeezer },
]

function musicPlatformLinks(track, settings) {
  return MUSIC_PLATFORMS.map((platform) => ({
    ...platform,
    href: normalizeWebUrl(track?.[platform.key]) || normalizeWebUrl(settings?.[platform.key]),
  })).filter((platform) => platform.href && platform.href !== '#')
}

function musicShareUrl(trackId) {
  const hash = trackId ? `#/music?track=${encodeURIComponent(trackId)}` : '#/music'
  return `${window.location.origin}${window.location.pathname}${hash}`
}

async function copyMusicLink(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value)
    return
  }
  const input = document.createElement('textarea')
  input.value = value
  input.setAttribute('readonly', '')
  input.style.position = 'fixed'
  input.style.opacity = '0'
  document.body.appendChild(input)
  input.select()
  const copied = document.execCommand('copy')
  input.remove()
  if (!copied) throw new Error('Copy is not available in this browser')
}

function MusicPlatformLinks({ track, settings, compact = false, className = '' }) {
  const links = musicPlatformLinks(track, settings)
  if (!links.length) return null
  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-2.5'} ${className}`} aria-label="Available music platforms">
      {links.map(({ key, label, href, Icon }) => (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" title={`Listen on ${label}`} aria-label={`Listen to ${track?.title ? `${track.title} on ` : ''}${label}`} className={`${compact ? 'h-11 w-11 rounded-full' : 'gap-2 rounded-full px-3.5 py-2'} inline-flex items-center justify-center border border-black/10 text-neutral-700 transition duration-300 hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-white/15 dark:text-neutral-200 dark:hover:border-primary dark:hover:text-primary`}>
          <Icon aria-hidden="true" className={compact ? 'text-base' : 'text-base'} />
          {!compact && <span className="text-sm">{label}</span>}
        </a>
      ))}
    </div>
  )
}

function MusicSharePanel({ title, message, url, onClose }) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const encodedText = encodeURIComponent(message)
  const links = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`, Icon: FaWhatsapp },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodedText}`, Icon: FaFacebookF },
    { label: 'X', href: `https://x.com/intent/post?text=${encodedText}&url=${encodeURIComponent(url)}`, Icon: FaXTwitter },
    { label: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodedText}`, Icon: FaTelegramPlane },
  ]
  const copy = async () => {
    try {
      await copyMusicLink(url)
      setCopied(true)
      setCopyError(false)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopyError(true)
    }
  }
  const nativeShare = async () => {
    try { await navigator.share({ title, text: message, url }) } catch (error) { if (error?.name !== 'AbortError') setCopyError(true) }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} role="group" aria-label={`Share ${title}`} className="w-72 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-black/10 bg-paper-raised p-3 text-neutral-900 shadow-2xl dark:border-white/10 dark:bg-night-raised dark:text-neutral-100">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm font-semibold">Share {title}</p>
        <button type="button" onClick={onClose} aria-label="Close share options" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-neutral-500 transition hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10"><FiX /></button>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <button type="button" onClick={copy} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl bg-neutral-100 text-xs transition hover:bg-neutral-200 dark:bg-white/5 dark:hover:bg-white/10">
          {copied ? <FiCheck className="text-lg text-primary" /> : <FiCopy className="text-lg" />}{copied ? 'Copied' : 'Copy link'}
        </button>
        {links.map(({ label, href, Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" onClick={onClose} aria-label={`Share on ${label}`} title={label} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl bg-neutral-100 text-xs transition hover:bg-neutral-200 dark:bg-white/5 dark:hover:bg-white/10"><Icon className="text-lg" aria-hidden="true" />{label}</a>)}
        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && <button type="button" onClick={nativeShare} className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-ink transition hover:bg-primary-soft"><FiSend aria-hidden="true" /> Share from device</button>}
      </div>
      {copyError && <p role="status" className="mt-2 text-xs text-red-600">Sharing could not be opened. Copy the link and try again.</p>}
    </motion.div>
  )
}

function MusicArtwork({ track, selected, playing, onOpen }) {
  const artworkRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: artworkRef, offset: ['start end', 'end start'] })
  const artworkParallax = useTransform(scrollYProgress, [0, 1], [5, -5])
  return (
    <button ref={artworkRef} type="button" onClick={onOpen} aria-label={`Open ${track.title} in the music player`} className="music-cover-button group relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-neutral-100 text-left shadow-sm outline-offset-4 sm:h-16 sm:w-16 dark:bg-night-raised">
      {track.cover ? <motion.img src={normalizeMediaUrl(track.cover)} alt={`${track.title} cover`} loading="lazy" style={{ y: artworkParallax }} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <span className="grid h-full w-full place-items-center text-neutral-400 dark:text-neutral-500"><FiMusic aria-hidden="true" /></span>}
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-black/30 text-white opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:opacity-0">{selected && playing ? <Equalizer playing /> : <FiPlay className="text-xl" />}</span>
    </button>
  )
}

export function Music({ active = true, initialTrackId }) {
  const { tracks, settings } = useStore()
  const publicTracks = tracks.filter((track) => track.published !== false)
  if (publicTracks.length) return <MusicPlayer tracks={publicTracks} settings={settings} active={active} initialTrackId={initialTrackId} />
  return (
    <section id="music" hidden={!active} className="relative scroll-mt-20 bg-paper py-16 text-neutral-900 transition-colors dark:bg-night dark:text-neutral-100 sm:py-20">
      <div className="mx-auto w-full max-w-4xl px-5 sm:px-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Music</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">{MUSIC_DESCRIPTION}</p>
        <p className="mt-10 rounded-2xl border border-black/10 bg-neutral-100 p-6 text-sm text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">New releases will appear here.</p>
        <MusicPlatformLinks settings={settings} />
      </div>
    </section>
  )
}

function MusicPlayer({ tracks, settings, active, initialTrackId }) {
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.72)
  const [hasSelection, setHasSelection] = useState(false)
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false)
  const [menuTrackId, setMenuTrackId] = useState(null)
  const [shareTarget, setShareTarget] = useState(null)
  const audio = useRef(null)
  const sharedTrackHandled = useRef('')
  const track = tracks[idx]
  const artist = track.artist || settings.name

  const parseLength = (length) => {
    const parts = String(length || '').split(':').map(Number)
    if (!parts.length || parts.some((part) => !Number.isFinite(part))) return 0
    return parts.reduce((total, part) => total * 60 + part, 0)
  }
  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
    const whole = Math.floor(seconds)
    return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
  }
  const displayDuration = duration || parseLength(track.length)
  const albumShareUrl = musicShareUrl()
  const albumShareMessage = `Explore the music of ${settings.name || 'Nuel Geoffrey'}.`

  useEffect(() => {
    if (!initialTrackId || sharedTrackHandled.current === initialTrackId) return
    const sharedIndex = tracks.findIndex((item) => String(item.id) === String(initialTrackId))
    if (sharedIndex < 0) return
    sharedTrackHandled.current = initialTrackId
    setIdx(sharedIndex)
    setHasSelection(true)
    setPlaying(false)
    setFullPlayerOpen(true)
  }, [initialTrackId, tracks])

  useEffect(() => {
    const a = audio.current
    a.pause()
    a.removeAttribute('src')
    if (track.src) {
      a.src = track.src
      a.currentTime = 0
    }
    a.load()
    setProgress(0)
    setCurrentTime(0)
    setDuration(0)
    if (playing && track.src) a.play().catch(() => setPlaying(false))
  }, [idx, track.src])

  useEffect(() => {
    if (audio.current) audio.current.volume = volume
  }, [volume])

  useEffect(() => {
    if (!fullPlayerOpen) return undefined
    const previousOverflow = document.body.style.overflow
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setFullPlayerOpen(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [fullPlayerOpen])

  const toggle = () => {
    const a = audio.current
    if (!track.src || !a) return
    if (playing) {
      a.pause()
      setPlaying(false)
    } else {
      a.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    }
  }
  const skipBy = (seconds) => {
    const a = audio.current
    if (!a || !track.src) return
    const nextTime = Math.max(0, a.currentTime + seconds)
    a.currentTime = Number.isFinite(a.duration) ? Math.min(nextTime, a.duration) : nextTime
    setCurrentTime(a.currentTime)
    if (Number.isFinite(a.duration) && a.duration > 0) setProgress((a.currentTime / a.duration) * 100)
  }
  const openTrack = (i) => {
    const next = tracks[i]
    setHasSelection(true)
    setMenuTrackId(null)
    setShareTarget(null)
    setFullPlayerOpen(true)
    if (i === idx) {
      if (next.src && !playing) {
        audio.current?.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
      }
      return
    }
    setPlaying(Boolean(next.src))
    setIdx(i)
  }
  const selectTrack = (i) => {
    setHasSelection(true)
    if (i === idx) {
      toggle()
      return
    }
    setPlaying(Boolean(tracks[i].src))
    setIdx(i)
  }
  const stepTrack = (step) => {
    const nextIndex = (idx + step + tracks.length) % tracks.length
    setHasSelection(true)
    setPlaying(Boolean(tracks[nextIndex].src))
    setIdx(nextIndex)
  }
  const onTimeUpdate = (event) => {
    const a = event.currentTarget
    const nextDuration = Number.isFinite(a.duration) ? a.duration : 0
    setCurrentTime(a.currentTime || 0)
    setDuration(nextDuration)
    setProgress(nextDuration > 0 ? (a.currentTime / nextDuration) * 100 : 0)
  }
  const closePlayer = () => {
    audio.current?.pause()
    setPlaying(false)
    setFullPlayerOpen(false)
    setHasSelection(false)
    setShareTarget(null)
  }
  const trackShareMessage = (item) => `Listen to ${item.title} by ${item.artist || settings.name || 'Nuel Geoffrey'} on Nuel Geoffrey's Music page.`

  return (
    <>
    <section id="music" hidden={!active} className="relative scroll-mt-20 bg-paper py-16 text-neutral-900 transition-colors dark:bg-night dark:text-neutral-100 sm:py-20">
      <audio
        ref={audio}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onTimeUpdate}
        onError={() => setPlaying(false)}
        onEnded={() => stepTrack(1)}
      />
      <div className="mx-auto w-full max-w-4xl px-5 sm:px-8">
        <div className="mb-5 grid gap-4 sm:mb-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Music</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">{MUSIC_DESCRIPTION}</p>
          </div>
          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <span className="text-sm text-neutral-500 dark:text-neutral-400">{tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}</span>
            <div className="relative">
              <button type="button" onClick={() => setShareTarget((value) => value === 'album' ? null : 'album')} aria-expanded={shareTarget === 'album'} aria-label="Share Nuel Geoffrey's music" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/10 px-4 text-sm font-medium transition hover:border-primary hover:text-primary dark:border-white/15 dark:hover:border-primary dark:hover:text-primary"><FiShare2 aria-hidden="true" />Share music</button>
              <AnimatePresence>{shareTarget === 'album' && <div className="absolute right-0 top-full z-30 mt-2"><MusicSharePanel title="Nuel Geoffrey's music" message={albumShareMessage} url={albumShareUrl} onClose={() => setShareTarget(null)} /></div>}</AnimatePresence>
            </div>
          </div>
        </div>

        <ul className="space-y-1">
          {tracks.map((t, i) => {
            const selected = hasSelection && i === idx
            const shareKey = `track-${t.id}`
            const trackUrl = musicShareUrl(t.id)
            return (
              <li key={t.id} className="music-track-row group/track relative rounded-2xl border border-transparent px-2 py-3 transition duration-300 hover:-translate-y-0.5 hover:border-black/5 hover:bg-neutral-100/80 focus-within:border-black/10 dark:hover:border-white/10 dark:hover:bg-white/[0.035] dark:focus-within:border-white/10 sm:px-3 sm:py-4">
                <div className="flex items-center gap-3 sm:gap-4">
                  <MusicArtwork track={t} selected={selected} playing={playing} onOpen={() => openTrack(i)} />
                  <div className="min-w-0 flex-1">
                    <button type="button" onClick={() => openTrack(i)} aria-label={`Open ${t.title} in the full player`} aria-pressed={selected} className="group/title block max-w-full text-left outline-offset-4">
                      <span className={`block truncate text-base font-medium transition-colors sm:text-lg ${selected ? 'text-primary' : 'text-neutral-900 group-hover/title:text-primary dark:text-neutral-100'}`}>{t.title}</span>
                      <span className="mt-0.5 block truncate text-sm text-neutral-500 dark:text-neutral-400">{t.artist || settings.name}</span>
                    </button>
                    {t.description && <p className="mt-1 line-clamp-1 text-xs leading-5 text-neutral-500 transition-all dark:text-neutral-400 sm:max-h-0 sm:overflow-hidden sm:opacity-0 sm:group-hover/track:max-h-10 sm:group-hover/track:opacity-100 sm:group-focus-within/track:max-h-10 sm:group-focus-within/track:opacity-100">{t.description}</p>}
                  </div>
                  <span className="hidden shrink-0 text-sm text-neutral-500 dark:text-neutral-400 md:block">{t.length}</span>
                  <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                    <MusicPlatformLinks track={t} settings={settings} compact className="hidden opacity-0 transition-opacity duration-300 group-hover/track:opacity-100 group-focus-within/track:opacity-100 md:flex" />
                    <button type="button" onClick={() => { setMenuTrackId(null); setShareTarget((value) => value === shareKey ? null : shareKey) }} aria-expanded={shareTarget === shareKey} aria-label={`Share ${t.title}`} className="flex h-11 w-11 items-center justify-center rounded-full text-neutral-500 transition hover:bg-black/5 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"><FiShare2 aria-hidden="true" /></button>
                  <div className="relative shrink-0">
                  <button
                    type="button"
                    aria-label={`More options for ${t.title}`}
                    aria-expanded={menuTrackId === t.id}
                    onClick={() => setMenuTrackId((id) => id === t.id ? null : t.id)}
                    className="flex h-10 w-8 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <FiMoreVertical aria-hidden="true" className="text-lg" />
                  </button>
                  <AnimatePresence>
                    {menuTrackId === t.id && (
                      <motion.div
                        initial={{ opacity: 0, y: 5, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 5, scale: 0.97 }}
                        className="absolute right-0 top-12 z-20 w-48 overflow-hidden rounded-xl border border-black/10 bg-paper-raised p-1 shadow-2xl dark:border-white/10 dark:bg-night-raised"
                      >
                        <button type="button" onClick={() => openTrack(i)} className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-neutral-800 transition hover:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-white/10">Open full player</button>
                        <button type="button" onClick={() => { selectTrack(i); setMenuTrackId(null) }} className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-neutral-800 transition hover:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-white/10">Play in mini-player</button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  </div>
                </div>
                </div>
                <AnimatePresence>{shareTarget === shareKey && <div className="absolute right-0 top-full z-30 mt-1"><MusicSharePanel title={t.title} message={trackShareMessage(t)} url={trackUrl} onClose={() => setShareTarget(null)} /></div>}</AnimatePresence>
              </li>
            )
          })}
        </ul>

        {musicPlatformLinks(null, settings).length > 0 && <div className="mt-8 border-t border-black/10 pt-6 dark:border-white/10"><p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">Listen on</p><MusicPlatformLinks settings={settings} /></div>}
      </div>
    </section>

      <AnimatePresence>
        {hasSelection && !fullPlayerOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
            className="fixed inset-x-3 bottom-4 z-[45] mx-auto max-w-3xl rounded-xl border border-black/10 bg-paper-raised p-2.5 text-neutral-900 shadow-[0_12px_45px_rgba(0,0,0,0.24)] transition-colors dark:border-white/10 dark:bg-night-raised dark:text-neutral-100 dark:shadow-[0_12px_45px_rgba(0,0,0,0.42)] sm:bottom-5 sm:p-3"
          >
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setFullPlayerOpen(true)} aria-label={`Open full player for ${track.title}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="h-11 w-11 shrink-0 overflow-hidden rounded-md bg-neutral-100 dark:bg-black/20">
                  {track.cover ? <img src={normalizeMediaUrl(track.cover)} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center"><FiMusic /></span>}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{track.title}</span>
                  <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">{artist}</span>
                </span>
              </button>
              <button type="button" disabled={!track.src} onClick={toggle} aria-label={playing ? 'Pause track' : 'Play track'} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl transition hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-45">
                {playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" className="ml-0.5" />}
              </button>
              <button type="button" onClick={() => setFullPlayerOpen(true)} aria-label="Open full music player" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-neutral-600 transition hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10 sm:flex">
                <FiChevronDown aria-hidden="true" className="rotate-180 text-xl" />
              </button>
              <button type="button" onClick={closePlayer} aria-label="Close music player" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-neutral-600 transition hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10"><FiX aria-hidden="true" /></button>
            </div>
            <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/20"><div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} /></div>
            <div className="mt-1 flex justify-between px-0.5 text-[10px] tabular-nums text-neutral-500 dark:text-neutral-400"><span>{formatTime(currentTime)}</span><span>{formatTime(displayDuration)}</span></div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {fullPlayerOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#4a3b25] px-3 py-4 text-white sm:px-6 sm:py-8"
            role="dialog" aria-modal="true" aria-label={`Now playing ${track.title}`}
            style={track.cover ? { backgroundImage: `linear-gradient(rgba(22,17,10,.7), rgba(12,12,12,.94)), url("${track.cover}")`, backgroundPosition: 'center', backgroundSize: 'cover' } : undefined}
          >
            <div className="fixed right-5 top-5 z-10 flex items-center gap-2 sm:right-8 sm:top-8">
              <button type="button" onClick={() => setFullPlayerOpen(false)} aria-label="Minimize music player" className="flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-xl text-white/80 backdrop-blur transition hover:bg-black/55 hover:text-white"><FiChevronDown aria-hidden="true" /></button>
              <button type="button" onClick={closePlayer} aria-label="Close music player" className="flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-xl text-white/80 backdrop-blur transition hover:bg-black/55 hover:text-white"><FiX aria-hidden="true" /></button>
            </div>
            <motion.div
              initial={{ y: 18, scale: 0.98, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 18, scale: 0.98, opacity: 0 }}
              className="my-auto w-full max-w-md rounded-[2rem] border border-white/10 bg-black/75 p-3 shadow-[0_30px_100px_rgba(0,0,0,0.62)] backdrop-blur-xl sm:p-4"
            >
              <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-white/10">
                {track.cover ? <motion.img src={normalizeMediaUrl(track.cover)} alt={`${track.title} cover`} className="h-full w-full object-cover" animate={{ scale: playing ? 1.025 : 1 }} transition={{ duration: 8, ease: 'linear' }} /> : <div className="grid h-full w-full place-items-center text-white/45"><FiMusic className="text-5xl" /></div>}
                <div className="absolute inset-0 flex items-center justify-center gap-3 bg-black/20 opacity-100 transition-opacity sm:opacity-0 sm:hover:opacity-100 sm:focus-within:opacity-100">
                  <button type="button" disabled={!track.src} onClick={() => skipBy(-10)} aria-label="Go back 10 seconds" className="flex h-11 min-w-14 items-center justify-center gap-1 rounded-full bg-black/60 px-3 text-sm text-white backdrop-blur disabled:opacity-40"><FiRotateCcw aria-hidden="true" /><span>10</span></button>
                  <button type="button" disabled={!track.src} onClick={() => skipBy(10)} aria-label="Go forward 10 seconds" className="flex h-11 min-w-14 items-center justify-center gap-1 rounded-full bg-black/60 px-3 text-sm text-white backdrop-blur disabled:opacity-40"><span>10</span><FiRotateCw aria-hidden="true" /></button>
                </div>
              </div>

              <div className="px-2 pb-2 pt-5 sm:px-3">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/55">Now playing</p>
                <div className="mt-1 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{track.title}</h3>
                    <p className="mt-1 truncate text-lg text-white/70">{artist}</p>
                  </div>
                  {track.meta && <span className="mt-1 max-w-28 shrink-0 truncate rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white/60">{track.meta}</span>}
                </div>
                {track.description && <p className="music-description music-full-description mt-3 line-clamp-3 text-sm leading-5 text-white/75">{track.description}</p>}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <MusicPlatformLinks track={track} settings={settings} compact />
                  <button type="button" onClick={() => setShareTarget((value) => value === `track-${track.id}` ? null : `track-${track.id}`)} aria-expanded={shareTarget === `track-${track.id}`} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 px-3 text-xs text-white/80 transition hover:border-white/35 hover:text-white"><FiShare2 aria-hidden="true" />Share track</button>
                </div>
                <AnimatePresence>{shareTarget === `track-${track.id}` && <div className="relative z-10 mt-2 flex justify-end"><MusicSharePanel title={track.title} message={trackShareMessage(track)} url={musicShareUrl(track.id)} onClose={() => setShareTarget(null)} /></div>}</AnimatePresence>

                <div className="mt-5">
                  <input
                    type="range" min="0" max={Math.max(displayDuration, 1)} step="1" value={Math.min(currentTime, displayDuration || currentTime)}
                    onChange={(event) => { const next = Number(event.target.value); if (audio.current && track.src) audio.current.currentTime = next; setCurrentTime(next); setProgress(displayDuration ? (next / displayDuration) * 100 : 0) }}
                    disabled={!track.src || !displayDuration}
                    aria-label="Seek through track"
                    className="music-range h-1.5 w-full cursor-pointer appearance-none rounded-full disabled:cursor-default disabled:opacity-50"
                    style={{ background: `linear-gradient(to right, #f5f5f5 ${progress}%, rgba(255,255,255,.3) ${progress}%)` }}
                  />
                  <div className="mt-1.5 flex justify-between text-xs tabular-nums text-white/70"><span>{formatTime(currentTime)}</span><span>-{formatTime(Math.max(0, displayDuration - currentTime))}</span></div>
                </div>

                <div className="mt-4 flex items-center justify-center gap-7 sm:gap-10">
                  <button type="button" onClick={() => stepTrack(-1)} aria-label="Previous track" className="flex h-12 w-12 items-center justify-center text-3xl text-white transition hover:scale-105 hover:text-white/75"><FiSkipBack aria-hidden="true" /></button>
                  <button type="button" disabled={!track.src} onClick={toggle} aria-label={playing ? 'Pause track' : 'Play track'} className="flex h-16 w-16 items-center justify-center rounded-full text-5xl text-white transition hover:scale-105 disabled:opacity-40">{playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" className="ml-1" />}</button>
                  <button type="button" onClick={() => stepTrack(1)} aria-label="Next track" className="flex h-12 w-12 items-center justify-center text-3xl text-white transition hover:scale-105 hover:text-white/75"><FiSkipForward aria-hidden="true" /></button>
                </div>

                <div className="mt-5 flex items-center gap-3 px-1">
                  {volume === 0 ? <FiVolumeX aria-hidden="true" className="shrink-0 text-xl text-white/70" /> : <FiVolume2 aria-hidden="true" className="shrink-0 text-xl text-white/70" />}
                  <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => setVolume(Number(event.target.value))} aria-label="Volume" className="music-range h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-white/30" style={{ background: `linear-gradient(to right, #f5f5f5 ${volume * 100}%, rgba(255,255,255,.3) ${volume * 100}%)` }} />
                  <button type="button" onClick={() => setFullPlayerOpen(false)} aria-label="Return to track list" className="ml-1 text-xs font-medium text-white/60 transition hover:text-white">LIST</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/* ---------- Contact ---------- */
export function Contact() {
  const { settings, sendMessage } = useStore()
  const [sent, setSent] = useState(false)
  const socials = [
    [FaInstagram, 'Instagram', normalizeWebUrl(settings.instagram)], [FaFacebookF, 'Facebook', normalizeWebUrl(settings.facebook)],
    [FaWhatsapp, 'WhatsApp', normalizeWebUrl(settings.whatsapp)], [FaTwitter, 'Twitter', normalizeWebUrl(settings.twitter)],
  ].filter(([, , href]) => Boolean(href && href !== '#'))
  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    if (!(await sendMessage({ type: 'contact', ...Object.fromEntries(new FormData(form)) }))) return
    form.reset()
    setSent(true)
    setTimeout(() => setSent(false), 3500)
  }
  return (
    <section id="contact" className="bg-paper pb-16 dark:bg-night">
      <div className="bg-neutral-100 dark:bg-night-raised">
        <div className={`${wrap} grid gap-10 py-10 sm:py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16`}>
          <div className="lg:py-4">
            <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">Get In Touch</h3>
            <p className="mt-3 max-w-md text-sm leading-6 text-neutral-600 dark:text-neutral-300">
              Have a question about an artwork or want to discuss a commission? Send a message and we will be in touch.
            </p>

            <div className="mt-7 space-y-4">
              {settings.location && (
                <div className="flex items-center gap-3 rounded-xl">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg text-primary-ink"><FiMapPin /></span>
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-neutral-500">Studio location</span>
                    <span className="mt-0.5 block text-sm font-medium">{settings.location}</span>
                  </span>
                </div>
              )}
              {settings.email && (
                <EmailAddress className="flex items-center gap-3 rounded-xl text-left transition hover:text-primary">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg text-primary-ink"><FiMail /></span>
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-neutral-500">Email</span>
                    <span className="mt-0.5 block text-sm font-medium">{CONTACT_EMAIL}</span>
                  </span>
                </EmailAddress>
              )}
            </div>

            {socials.length > 0 && (
              <div className="mt-8">
                <p className="text-sm font-semibold">Follow us</p>
                <div className="mt-3 flex gap-3">
                  {socials.map(([Icon, label, href]) => (
                    <motion.a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} whileHover={{ y: -4, scale: 1.08 }} whileTap={{ scale: 0.95 }}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base text-primary-ink transition hover:bg-primary-soft">
                      <Icon />
                    </motion.a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={submit} className="rounded-3xl bg-paper p-6 shadow-sm dark:bg-night sm:p-8">
            <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">Send a Message</h3>
            <div className="mt-5 space-y-3">
              <input name="fullName" required maxLength={100} placeholder="Your full name" className={fieldCls} />
              <input name="email" type="email" required placeholder="Email address" className={fieldCls} />
              <input name="subject" required maxLength={200} placeholder="Subject" className={fieldCls} />
              <textarea name="message" required maxLength={5000} rows="4" placeholder="Message description" className={fieldCls} />
            </div>
            <div className="mt-4 flex justify-end">
              <button disabled={sent} className={`${btnPrimary} min-w-36 gap-2 overflow-hidden`}>
                <span>{sent ? 'Sent' : 'Send message'}</span>
                <motion.span className="flex" animate={sent ? { x: 120, opacity: 0 } : { x: 0, opacity: 1 }} transition={{ duration: 0.8, ease }}><FiSend /></motion.span>
              </button>
            </div>
            <p role="status" className="mt-2 min-h-4 text-xs text-neutral-500">{sent ? 'Thank you. Your message has been sent.' : ''}</p>
          </form>
        </div>

      </div>
    </section>
  )
}
