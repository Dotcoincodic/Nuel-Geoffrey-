import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiAward, FiMapPin, FiTarget, FiX } from 'react-icons/fi'
import { useStore } from './store'
import { EmailAddress } from './email'
import { PORTFOLIO_GALLERY_CATEGORIES, PORTFOLIO_PROJECT_CATEGORIES } from './portfolio-content'
import { isDirectVideoUrl, normalizeMediaUrl, normalizeWebUrl, videoEmbedUrl } from './media'
import goldAwardBadge from './image/gold-award-badge.svg'
import guinnessBadge from './image/guinness-badge.png'

const pageEase = [0.22, 1, 0.36, 1]
const portfolioMeta = {
  title: 'Nuel Geoffrey | Nigerian Visual Artist, Art Director & Creative Entrepreneur',
  description: 'Explore the portfolio of Nuel Geoffrey, a Nigerian visual artist and creative entrepreneur specialising in murals, sculptures, art installations, portraiture and creative direction.',
}

const projectImages = (project) => {
  const all = [
    project.coverImage && { url: project.coverImage, alt: project.title, caption: project.title },
    ...(project.images || []),
  ].filter((image) => image?.url)
  return all
    .filter((image, index) => all.findIndex((item) => item.url === image.url) === index)
    .map((image) => ({
      ...image,
      projectTitle: project.title,
      projectDescription: image.description || project.description,
      projectClient: project.client,
      projectLocation: project.location,
      projectCompletedAt: project.completedAt,
    }))
}

function Reveal({ children, className = '', delay = 0 }) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.65, ease: pageEase, delay }}
      className={className}
    >{children}</motion.div>
  )
}

function StickyPortfolioStack({ children, largeGrid = false }) {
  const stackRef = useRef(null)
  useEffect(() => {
    const stack = stackRef.current
    if (!stack) return undefined
    let frame = 0
    const update = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const cards = [...stack.querySelectorAll('[data-portfolio-stack-item]')]
        const showLargeGrid = stack.dataset.largeGrid === 'true' && window.matchMedia('(min-width: 1024px)').matches
        if (showLargeGrid) {
          cards.forEach((card) => { card.style.opacity = '1'; card.style.transform = 'none' })
          return
        }
        const stickyTop = cards.length ? Number.parseFloat(getComputedStyle(cards[0]).top) || 84 : 84
        const fadeDistance = Math.min(window.innerHeight * 0.55, 440)
        cards.forEach((card, index) => {
          const nextCard = cards[index + 1]
          const progress = nextCard
            ? Math.max(0, Math.min(1, (stickyTop + fadeDistance - nextCard.getBoundingClientRect().top) / fadeDistance))
            : 0
          card.style.opacity = String(1 - progress)
          card.style.transform = `scale(${1 - progress * 0.035})`
        })
      })
    }
    const observer = new ResizeObserver(update)
    observer.observe(stack)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    return () => {
      if (frame) cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return <div ref={stackRef} data-large-grid={largeGrid ? 'true' : undefined} className={`relative mx-auto px-1 ${largeGrid ? 'max-w-lg lg:max-w-7xl lg:grid lg:grid-cols-3 lg:items-start lg:gap-5' : 'max-w-lg'}`}>{children}</div>
}

function StickyPortfolioStackItem({ children, index, total, largeGrid = false }) {
  return <div data-portfolio-stack-item style={{ zIndex: index + 1 }} className={`sticky top-[calc(4.25rem+1.25rem)] mx-auto w-full transition-[opacity,transform] duration-100 ease-linear ${index < total - 1 ? 'mb-8' : ''} ${largeGrid ? 'lg:static lg:mb-0' : ''}`}>{children}</div>
}

function ImageTile({ image, onOpen, index, className = '' }) {
  const label = image.alt || image.title || image.caption || `Portfolio photograph ${index + 1}`
  return (
    <button type="button" onClick={() => onOpen(index)} aria-label={`View ${label}`} className={`group relative block w-full overflow-hidden bg-neutral-200 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A77B55] dark:bg-night-raised ${className}`}>
      <img src={normalizeMediaUrl(image.url)} alt={image.alt || label} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]" />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-75 transition group-hover:opacity-100" />
      {(image.caption || image.title) && <span className="absolute inset-x-0 bottom-0 p-4 text-left text-sm font-medium text-white sm:p-5">{image.caption || image.title}</span>}
    </button>
  )
}

function Lightbox({ gallery, index, setIndex, onClose }) {
  const closeRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const [swipeDirection, setSwipeDirection] = useState(0)
  const moveImage = (step) => {
    if (gallery.length < 2) return
    setSwipeDirection(step > 0 ? 1 : -1)
    setIndex((value) => (value + step + gallery.length) % gallery.length)
  }
  const finishSwipe = (_event, info) => {
    if (info.offset.x < -64 || info.velocity.x < -500) moveImage(1)
    else if (info.offset.x > 64 || info.velocity.x > 500) moveImage(-1)
  }
  useEffect(() => { closeRef.current?.focus() }, [])
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') moveImage(1)
      if (event.key === 'ArrowLeft') moveImage(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gallery.length, onClose, setIndex])
  const item = gallery[index]
  if (!item) return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Portfolio image viewer" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }} className="fixed inset-0 z-[100] grid place-items-center bg-black/95 p-3 text-white sm:p-8">
      <button ref={closeRef} type="button" onClick={onClose} aria-label="Close image viewer" className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-2xl hover:bg-white/20"><FiX /></button>
      {gallery.length > 1 && <button type="button" onClick={() => moveImage(-1)} aria-label="Previous image" title="Previous image" className="group absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/50 text-white shadow-lg backdrop-blur-md transition duration-300 hover:scale-105 hover:border-primary/70 hover:bg-black/75 hover:shadow-[0_0_24px_rgba(245,158,11,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-black active:scale-95 sm:left-6 sm:h-14 sm:w-14"><FiArrowLeft aria-hidden="true" className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-0.5" /></button>}
      <figure className="m-0 grid h-[calc(100dvh-1.5rem)] min-h-0 w-full max-w-6xl grid-rows-[minmax(0,1fr)_auto] gap-3 sm:h-[calc(100dvh-4rem)]">
        <motion.div
          drag={gallery.length > 1 ? 'x' : false}
          dragElastic={0.24}
          dragMomentum={false}
          dragSnapToOrigin
          onDragEnd={finishSwipe}
          className="relative min-h-0 w-full overflow-hidden touch-pan-y"
          style={{ touchAction: 'pan-y' }}
        >
          <AnimatePresence initial={false} mode="wait" custom={swipeDirection}>
            <motion.img
              key={`${index}-${item.url}`}
              custom={swipeDirection}
              variants={{
                enter: (direction) => ({ x: reduceMotion ? 0 : direction * 32, opacity: reduceMotion ? 1 : 0.65 }),
                center: { x: 0, opacity: 1 },
                exit: (direction) => ({ x: reduceMotion ? 0 : direction * -32, opacity: reduceMotion ? 1 : 0.65 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: pageEase }}
              src={normalizeMediaUrl(item.url)}
              alt={item.alt || item.title || item.caption || 'Portfolio photograph'}
              draggable="false"
              className="h-full min-h-0 w-full min-w-0 select-none object-contain"
            />
          </AnimatePresence>
        </motion.div>
        <figcaption className="flex max-h-[25dvh] items-start justify-between gap-4 overflow-y-auto text-sm text-white/75">
          <div className="min-w-0">
            {(item.projectTitle || item.caption || item.title) && <h2 className="text-base font-semibold text-white sm:text-lg">{item.projectTitle || item.caption || item.title}</h2>}
            {item.projectDescription && <p className="mt-1 max-w-3xl text-sm leading-5 text-white/80">{item.projectDescription}</p>}
            {(item.projectClient || item.projectLocation || item.projectCompletedAt) && <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/60">{item.projectClient && <span>{item.projectClient}</span>}{item.projectLocation && <span>{item.projectLocation}</span>}{item.projectCompletedAt && <span>{item.projectCompletedAt}</span>}</p>}
          </div>
          <span className="shrink-0 pt-0.5" aria-live="polite">{index + 1} / {gallery.length}</span>
        </figcaption>
      </figure>
      {gallery.length > 1 && <button type="button" onClick={() => moveImage(1)} aria-label="Next image" title="Next image" className="group absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/50 text-white shadow-lg backdrop-blur-md transition duration-300 hover:scale-105 hover:border-primary/70 hover:bg-black/75 hover:shadow-[0_0_24px_rgba(245,158,11,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-black active:scale-95 sm:right-6 sm:h-14 sm:w-14"><FiArrowRight aria-hidden="true" className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" /></button>}
    </motion.div>
  )
}

function ProjectCard({ project, onOpen, featured = false, profileCard = false, hoverDetails = false, rectangular = false }) {
  const images = projectImages(project)
  const cover = images[0]
  if (!cover) return null
  if (hoverDetails) {
    return (
      <article className="group/card overflow-hidden rounded-[2rem] border border-black/10 bg-neutral-200 p-3 text-neutral-900 shadow-2xl dark:border-white/10 dark:bg-[#272322] dark:text-white sm:p-4">
        <button type="button" onClick={() => onOpen(images, 0)} aria-label={`View project gallery: ${project.title}`} className={`group/image relative block ${rectangular ? 'aspect-[4/3]' : 'aspect-square'} w-full overflow-hidden rounded-[1.5rem] bg-neutral-200 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A77B55] dark:bg-night`}>
          <img src={normalizeMediaUrl(cover.url)} alt={cover.alt || project.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover/card:opacity-50 group-focus-within/card:opacity-50" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-35 transition-opacity duration-300 group-hover/card:opacity-100 group-focus-within/card:opacity-100" />
          <span className="absolute inset-0 flex flex-col justify-end p-5 text-left text-white opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 group-focus-within/card:opacity-100 sm:p-6">
            {project.location && <span className="mb-2 inline-flex items-center gap-1 text-xs text-white/80"><FiMapPin aria-hidden="true" />{project.location}</span>}
            <span className="text-xl font-semibold leading-tight sm:text-2xl">{project.title}</span>
            {project.description && <span className="mt-2 line-clamp-3 max-w-xl text-sm leading-6 text-white/85">{project.description}</span>}
            {project.completedAt && <span className="mt-2 text-xs text-white/70">{project.completedAt}</span>}
          </span>
        </button>
        <button type="button" onClick={() => onOpen(images, 0)} className="mt-3 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-ink shadow-lg transition hover:bg-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          View {images.length > 1 && <span className="text-sm font-medium opacity-80">({images.length} photos)</span>} <FiArrowUpRight aria-hidden="true" />
        </button>
      </article>
    )
  }
  if (profileCard) {
    return (
      <article className="client-card-tilt group overflow-hidden rounded-[1.75rem] border border-black/10 bg-neutral-200 text-neutral-900 shadow-lg dark:border-white/10 dark:bg-[#20201F] dark:text-white">
        <button type="button" onClick={() => onOpen(images, 0)} aria-label={`View project gallery: ${project.title}`} className="group relative block aspect-[4/3] w-full overflow-hidden bg-neutral-200 text-left dark:bg-night">
          <img src={normalizeMediaUrl(cover.url)} alt={cover.alt || project.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <span className="absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2.5 text-xs font-semibold text-primary-ink shadow-lg sm:bottom-5 sm:right-5">View <FiArrowUpRight aria-hidden="true" /></span>
        </button>
        <div className="p-5 sm:p-6">
          <h3 className="font-semibold leading-tight sm:text-xl">{project.title}</h3>
          {project.description && <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-white/65">{project.description}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4 text-xs text-neutral-600 dark:border-white/10 dark:text-white/60">
            <div className="flex flex-wrap gap-x-3 gap-y-1">{project.location && <span className="inline-flex items-center gap-1"><FiMapPin aria-hidden="true" />{project.location}</span>}{project.completedAt && <span>{project.completedAt}</span>}</div>
            {images.length > 1 && <button type="button" onClick={() => onOpen(images, 0)} className="inline-flex items-center gap-1 font-semibold text-primary hover:text-primary-soft">{images.length} photographs <FiArrowUpRight aria-hidden="true" /></button>}
          </div>
        </div>
      </article>
    )
  }
  return (
    <article className={`overflow-hidden border border-black/10 bg-neutral-200 text-neutral-900 dark:border-white/10 dark:bg-night-raised dark:text-neutral-100 ${featured ? 'md:col-span-7' : 'md:col-span-5'}`}>
      <button type="button" onClick={() => onOpen(images, 0)} aria-label={`View project gallery: ${project.title}`} className={`group block w-full overflow-hidden bg-neutral-200 text-left dark:bg-night ${featured ? 'aspect-[4/3] md:aspect-[16/10]' : 'aspect-[4/3]'}`}>
        <img src={normalizeMediaUrl(cover.url)} alt={cover.alt || project.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]" />
      </button>
      <div className="flex items-start justify-between gap-4 p-4 sm:p-5">
        <div className="min-w-0">
          {project.client && <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#A77B55]">{project.client}</p>}
          <h3 className="mt-1 text-lg font-semibold leading-tight sm:text-xl">{project.title}</h3>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-300">
            {project.location && <span className="inline-flex items-center gap-1"><FiMapPin aria-hidden="true" />{project.location}</span>}
            {project.completedAt && <span>{project.completedAt}</span>}
          </div>
          {project.description && <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">{project.description}</p>}
        </div>
        {images.length > 1 && <button type="button" onClick={() => onOpen(images, 0)} className="shrink-0 pt-1 text-xs font-medium text-[#A77B55] underline underline-offset-4">View {images.length} photos</button>}
      </div>
    </article>
  )
}

function GalleryCollection({ gallery, onOpen, profileCard = false, hoverDetails = false, rectangular = false }) {
  const images = (gallery.images || []).filter((image) => image.url)
  const cover = gallery.coverImage ? { url: gallery.coverImage, title: gallery.title, alt: gallery.title } : images[0]
  if (!cover) return null
  const items = [cover, ...images.filter((image) => image.url !== cover.url)].map((image) => ({
    ...image,
    projectTitle: gallery.title,
    projectDescription: image.description || gallery.description,
  }))
  if (hoverDetails) {
    return (
      <article className="group/card overflow-hidden rounded-[2rem] border border-black/10 bg-neutral-200 p-3 text-neutral-900 shadow-2xl dark:border-white/10 dark:bg-[#272322] dark:text-white sm:p-4">
        <button type="button" onClick={() => onOpen(items, 0)} aria-label={`View gallery: ${gallery.title}`} className={`group/image relative block ${rectangular ? 'aspect-[4/3]' : 'aspect-square'} w-full overflow-hidden rounded-[1.5rem] bg-neutral-200 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A77B55] dark:bg-night`}>
          <img src={normalizeMediaUrl(cover.url)} alt={cover.alt || gallery.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover/card:opacity-50 group-focus-within/card:opacity-50" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-35 transition-opacity duration-300 group-hover/card:opacity-100 group-focus-within/card:opacity-100" />
          <span className="absolute inset-0 flex flex-col justify-end p-5 text-left text-white opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 group-focus-within/card:opacity-100 sm:p-6">
            <span className="text-xl font-semibold leading-tight sm:text-2xl">{gallery.title}</span>
            {gallery.description && <span className="mt-2 line-clamp-3 text-sm leading-6 text-white/85">{gallery.description}</span>}
          </span>
        </button>
        <button type="button" onClick={() => onOpen(items, 0)} className="mt-3 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-ink shadow-lg transition hover:bg-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          View collection <FiArrowUpRight aria-hidden="true" />
        </button>
      </article>
    )
  }
  if (profileCard) {
    return (
      <article className="client-card-tilt overflow-hidden rounded-[1.75rem] border border-black/10 bg-neutral-200 text-neutral-900 shadow-lg dark:border-white/10 dark:bg-[#20201F] dark:text-white">
        <button type="button" onClick={() => onOpen(items, 0)} aria-label={`View gallery: ${gallery.title}`} className="group relative block aspect-[4/3] w-full overflow-hidden bg-neutral-200 text-left dark:bg-night">
          <img src={normalizeMediaUrl(cover.url)} alt={cover.alt || gallery.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <span className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/65 p-3 text-white shadow-lg backdrop-blur-md sm:inset-x-5 sm:bottom-5 sm:p-4">
            <span className="min-w-0 flex-1 text-left"><span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-white/60">Photo collection</span><span className="mt-0.5 block truncate text-sm font-semibold">{items.length} photographs</span></span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-ink">View <FiArrowUpRight aria-hidden="true" /></span>
          </span>
        </button>
        <div className="p-5 sm:p-6"><h3 className="font-semibold leading-tight sm:text-xl">{gallery.title}</h3>{gallery.description && <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-white/65">{gallery.description}</p>}<button type="button" onClick={() => onOpen(items, 0)} className="mt-5 inline-flex items-center gap-1 border-t border-black/10 pt-4 text-xs font-semibold text-primary hover:text-primary-soft dark:border-white/10">Explore gallery <FiArrowUpRight aria-hidden="true" /></button></div>
      </article>
    )
  }
  return (
    <article className="border border-black/10 bg-neutral-200 text-neutral-900 dark:border-white/10 dark:bg-night-raised dark:text-neutral-100">
      <button type="button" onClick={() => onOpen(items, 0)} aria-label={`View gallery: ${gallery.title}`} className="group block aspect-[4/3] w-full overflow-hidden bg-neutral-200 text-left dark:bg-night">
        <img src={normalizeMediaUrl(cover.url)} alt={cover.alt || gallery.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]" />
      </button>
      <div className="p-4 sm:p-5"><h3 className="font-semibold">{gallery.title}</h3>{gallery.description && <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-300">{gallery.description}</p>}<button type="button" onClick={() => onOpen(items, 0)} className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#A77B55]">Explore gallery ({items.length} photos)</button></div>
    </article>
  )
}

const eyebrowClass = 'inline-flex items-center rounded-sm bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-ink'

function Eyebrow({ children, className = '' }) {
  return <p className={`${eyebrowClass} ${className}`}>{children}</p>
}

function CategorySection({ category, projects, galleries, onOpen, alternate = false, profileCards = false }) {
  const items = projects.filter((project) => project.category === category.id)
  const collections = galleries.filter((gallery) => gallery.category === category.id)
  const cardItems = [...items.map((item) => ({ type: 'project', item })), ...collections.map((item) => ({ type: 'gallery', item }))]
  const largeCardLayout = ['murals', 'sculptures', 'installations', 'branding', 'collaborations'].includes(category.id)
  return (
    <section id={`portfolio-${category.id}`} className={`scroll-mt-24 border-t border-black/10 py-14 text-neutral-900 dark:border-white/10 dark:text-neutral-100 sm:py-20 ${alternate ? 'bg-neutral-100 dark:bg-night-raised' : 'bg-paper dark:bg-night'}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mb-7 grid gap-3 sm:mb-9 sm:grid-cols-[minmax(0,1fr)_minmax(16rem,0.65fr)] sm:items-end">
          <div><h2 className="font-serif text-3xl font-medium tracking-tight sm:text-5xl">{category.title}</h2></div>
          <p className="max-w-md text-sm leading-6 text-neutral-600 dark:text-neutral-300">{category.description}</p>
        </div>
        {cardItems.length ? (
          <StickyPortfolioStack largeGrid={largeCardLayout}>
            {cardItems.map(({ type, item }, index) => <StickyPortfolioStackItem key={`${type}-${item.id}`} index={index} total={cardItems.length} largeGrid={largeCardLayout}>{type === 'project' ? <ProjectCard project={item} onOpen={onOpen} featured={!profileCards && index % 3 !== 1} profileCard={profileCards} hoverDetails rectangular={largeCardLayout} /> : <GalleryCollection gallery={item} onOpen={onOpen} profileCard={profileCards} hoverDetails rectangular={largeCardLayout} />}</StickyPortfolioStackItem>)}
          </StickyPortfolioStack>
        ) : (
          <p className="border-l border-[#A77B55] py-2 pl-4 text-sm text-neutral-500 dark:text-neutral-400">New work in this collection will be added here.</p>
        )}
      </div>
    </section>
  )
}

export function PortfolioPage() {
  const { settings, portfolioProjects, portfolioGalleries, videos } = useStore()
  const [lightbox, setLightbox] = useState(null)
  const [hoveredRecognitionId, setHoveredRecognitionId] = useState(null)
  const [selectedRecognitionId, setSelectedRecognitionId] = useState(null)
  const projects = useMemo(() => [...portfolioProjects].sort((a, b) => Number(b.featured) - Number(a.featured) || Number(a.displayOrder) - Number(b.displayOrder)), [portfolioProjects])
  const galleries = portfolioGalleries
  const featuredProject = projects.find((project) => project.featured && project.coverImage) || projects.find((project) => project.coverImage)
  const profileImage = normalizeMediaUrl(settings.aboutImage || settings.profileImages?.[0] || featuredProject?.coverImage || settings.heroImages?.[0] || settings.heroImage)
  const recognition = (settings.recognitions || []).filter((item) => item.published)
  const activeRecognitionId = hoveredRecognitionId || selectedRecognitionId
  const attemptRecords = recognition.filter((item) => item.kind === 'record-attempt')
  const canvasGalleries = galleries.filter((gallery) => gallery.category === 'canvas-of-courage')
  const canvasProjects = projects.filter((project) => project.category === 'canvas-of-courage')
  const canvasVideos = videos.filter((video) => video.portfolioCategory === 'canvas-of-courage')
  const recognitionGalleries = galleries.filter((gallery) => gallery.category === 'recognition')
  const profileGalleries = galleries.filter((gallery) => gallery.category === 'artist-profile')
  const professionalTitles = settings.professionalTitles?.length ? settings.professionalTitles : ['Nigerian Visual Artist', 'Art Director', 'Singer-Songwriter', 'Creative Entrepreneur']
  const imageViewer = (images, index = 0) => setLightbox({ images, index })
  const sectionLinks = [
    ['Profile', 'portfolio-profile'], ['Recognition', 'portfolio-recognition'],
    ...PORTFOLIO_PROJECT_CATEGORIES.slice(0, 5).map((item) => [item.title, `portfolio-${item.id}`]),
    ['Canvas of Courage', 'portfolio-canvas'], ['Contact', 'portfolio-contact'],
  ]
  useEffect(() => {
    document.title = portfolioMeta.title
    let description = document.querySelector('meta[name="description"]')
    if (!description) { description = document.createElement('meta'); description.name = 'description'; document.head.appendChild(description) }
    description.content = portfolioMeta.description
    for (const [property, content] of [['og:title', portfolioMeta.title], ['og:description', portfolioMeta.description]]) {
      let tag = document.querySelector(`meta[property="${property}"]`)
      if (!tag) { tag = document.createElement('meta'); tag.setAttribute('property', property); document.head.appendChild(tag) }
      tag.content = content
    }
    return () => { document.title = `${settings.name || 'Nuel Geoffrey'} | Artist` }
  }, [settings.name])

  return (
    <div className="bg-paper pt-[4.25rem] text-neutral-900 transition-colors duration-300 dark:bg-night dark:text-neutral-100">
      <nav aria-label="Portfolio sections" className="portfolio-subnav sticky top-[4.25rem] z-30 overflow-hidden border-b border-black/10 bg-paper/95 text-neutral-900 backdrop-blur dark:border-white/10 dark:bg-night/95 dark:text-neutral-100">
        <div className="mx-auto max-w-7xl overflow-hidden px-5 sm:px-8 lg:px-12">
          <div className="portfolio-subnav-track flex w-max items-center">
            {[false, true, true].map((duplicate, index) => (
              <div key={index} aria-hidden={duplicate} data-primary={!duplicate || undefined} className="portfolio-subnav-links flex shrink-0 items-center gap-6 pr-6 py-4 text-[10px] font-semibold uppercase tracking-[0.14em] sm:text-xs">
                {sectionLinks.map(([label, href]) => <a key={href} tabIndex={duplicate ? -1 : undefined} href={`#${href}`} className="shrink-0 transition hover:text-[#A77B55]">{label}</a>)}
              </div>
            ))}
          </div>
        </div>
      </nav>

      <section id="portfolio-profile" className="mx-auto grid max-w-7xl scroll-mt-28 gap-9 bg-paper px-5 py-14 text-neutral-900 dark:bg-night dark:text-neutral-100 sm:px-8 sm:py-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:px-12">
        <Reveal className="relative">
          <Eyebrow className="mb-3">Artist Profile</Eyebrow>
          <div className="relative aspect-[4/5] max-h-[42rem] overflow-hidden bg-neutral-200 dark:bg-night-raised">
            {profileImage ? <img src={profileImage} alt={`Portrait of ${settings.name || 'Nuel Geoffrey'}`} loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center font-serif text-3xl text-[#A77B55]">{settings.name || 'Nuel Geoffrey'}</div>}
          </div>
          {settings.profileImages?.length > 1 && <div className="mt-3 grid grid-cols-3 gap-3">{settings.profileImages.slice(1, 4).map((url, index) => <button key={url} type="button" onClick={() => imageViewer(settings.profileImages.map((item, i) => ({ url: item, alt: `${settings.name} profile photograph ${i + 1}` })), index + 1)} className="aspect-[4/3] overflow-hidden bg-neutral-200 dark:bg-night-raised"><img src={normalizeMediaUrl(url)} alt={`${settings.name} profile photograph ${index + 2}`} loading="lazy" className="h-full w-full object-cover transition hover:scale-105" /></button>)}</div>}
        </Reveal>
        <Reveal delay={0.08} className="self-center py-2 lg:py-8">
          <ul className="mb-4 space-y-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#A77B55]">
            {professionalTitles.map((title, index) => <li key={`${title}-${index}`} className="flex items-center gap-2"><FiArrowRight aria-hidden="true" className="shrink-0" /><span>{title}</span></li>)}
          </ul>
          <h2 className="mt-4 font-serif text-4xl font-medium leading-[1.02] tracking-tight sm:text-6xl">{settings.name || 'Nuel Geoffrey'}</h2>
          <div className="mt-6 max-w-2xl space-y-4 text-sm leading-7 text-neutral-700 dark:text-neutral-300 sm:text-base">
            {(settings.bio || '').split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          {settings.artisticPhilosophy && <div className="mt-7 border-l-2 border-[#A77B55] pl-4"><p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#A77B55]">Artistic philosophy</p><p className="mt-2 font-serif text-xl leading-7 sm:text-2xl">{settings.artisticPhilosophy}</p></div>}
          {settings.creativeVision && <div className="mt-6"><p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#A77B55]">Creative vision</p><p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">{settings.creativeVision}</p></div>}
          {profileGalleries.length > 0 && <div className="mt-8 grid gap-4 sm:grid-cols-2">{profileGalleries.map((gallery) => <GalleryCollection key={gallery.id} gallery={gallery} onOpen={imageViewer} />)}</div>}
        </Reveal>
      </section>

      <section id="portfolio-recognition" className="scroll-mt-24 bg-neutral-100 py-12 text-neutral-900 dark:bg-night-raised dark:text-neutral-100 sm:py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h2 className="font-serif text-3xl font-medium sm:text-5xl">Milestones & recognition</h2></div><p className="max-w-sm text-sm leading-6 text-neutral-600 dark:text-neutral-300">Selected milestones from Nuel Geoffrey&apos;s creative journey.</p></div>
          <div className={`grid grid-cols-1 gap-5 ${recognition.length === 3 ? 'sm:grid-cols-2 lg:relative lg:flex lg:min-h-[27rem] lg:items-center lg:justify-center lg:gap-0' : recognition.length > 3 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'}`}>
            {recognition.map((item, index) => {
              const isActive = activeRecognitionId === item.id
              const fanPosition = recognition.length === 3 ? ['left', 'center', 'right'][index] : undefined
              const goldBadge = index === 0 || index === recognition.length - 1
              const guinnessBadgeForAttempt = !goldBadge && item.kind === 'record-attempt'
              const icon = item.kind === 'record-attempt' ? <FiTarget aria-hidden="true" /> : <FiAward aria-hidden="true" />
              return <article
                key={item.id}
                tabIndex={0}
                aria-label={`${item.title}. Focus this card with Enter or Space.`}
                aria-current={isActive ? 'true' : undefined}
                data-fan={fanPosition}
                data-active={isActive ? 'true' : 'false'}
                data-any-active={activeRecognitionId ? 'true' : 'false'}
                onMouseEnter={() => setHoveredRecognitionId(item.id)}
                onMouseLeave={() => setHoveredRecognitionId((current) => current === item.id ? null : current)}
                onFocus={() => setHoveredRecognitionId(item.id)}
                onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setHoveredRecognitionId(null) }}
                onClick={(event) => {
                  if (event.target instanceof Element && event.target.closest('button, a')) return
                  setSelectedRecognitionId((current) => current === item.id ? null : item.id)
                }}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
                  event.preventDefault()
                  setSelectedRecognitionId((current) => current === item.id ? null : item.id)
                }}
                className={`recognition-card relative flex min-h-[21rem] w-full cursor-pointer flex-col rounded-[1.75rem] border border-black/10 bg-gradient-to-br from-paper-raised via-paper-raised to-neutral-100 p-6 text-left shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-white/10 dark:from-night dark:via-night-raised dark:to-neutral-900 sm:p-7 ${fanPosition ? 'lg:w-[37%] lg:shrink-0' : ''} ${fanPosition === 'left' ? 'lg:-mr-[4.5rem]' : fanPosition === 'right' ? 'lg:-ml-[4.5rem]' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  {goldBadge ? <span className="grid h-14 w-14 shrink-0 place-items-center"><img src={goldAwardBadge} alt="" aria-hidden="true" className="h-full w-full object-contain" /></span> : guinnessBadgeForAttempt ? <span className="grid h-14 w-20 shrink-0 place-items-center"><img src={guinnessBadge} alt="" aria-hidden="true" className="h-full w-full object-contain" /></span> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-xl text-primary-ink shadow-sm">{icon}</span>}
                  {item.year && <span className="rounded-full border border-black/10 px-3 py-1 text-xs font-semibold text-neutral-600 dark:border-white/15 dark:text-neutral-300">{item.year}</span>}
                </div>
                <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#A77B55]">{item.kind === 'record-attempt' ? 'Guinness World Records: Attempt' : item.organisation}</p>
                <h3 className="mt-2 font-serif text-2xl leading-tight">{item.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-6 text-neutral-600 dark:text-neutral-300">{item.description}</p>
                {item.image && <button type="button" onClick={() => imageViewer([{ url: item.image, alt: item.title }], 0)} className="mt-4 block aspect-[16/10] w-full overflow-hidden rounded-xl"><img src={normalizeMediaUrl(item.image)} alt={item.title} loading="lazy" className="h-full w-full object-cover" /></button>}
                {item.referenceUrl && <a href={normalizeWebUrl(item.referenceUrl)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#8A5C3C] underline underline-offset-4 dark:text-primary">Official reference <FiArrowUpRight aria-hidden="true" /></a>}
              </article>
            })}
          </div>
          {recognitionGalleries.length > 0 && <div className="mt-5 grid gap-4 md:grid-cols-3">{recognitionGalleries.map((gallery) => <GalleryCollection key={gallery.id} gallery={gallery} onOpen={imageViewer} />)}</div>}
        </div>
      </section>

      {PORTFOLIO_PROJECT_CATEGORIES.slice(0, 5).map((category, index) => <CategorySection key={category.id} category={category} projects={projects} galleries={galleries} onOpen={imageViewer} alternate={index % 2 === 1} profileCards={category.id !== 'murals'} />)}

      <section id="portfolio-canvas" className="scroll-mt-24 bg-neutral-100 py-14 text-neutral-900 dark:bg-night-raised dark:text-neutral-100 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14 lg:px-12">
          <div className="self-center"><h2 className="font-serif text-4xl font-medium tracking-tight sm:text-6xl">Canvas of Courage</h2><Eyebrow className="mt-2">Art, determination, human possibility</Eyebrow><p className="mt-5 max-w-xl text-sm leading-7 text-neutral-600 dark:text-neutral-300">{settings.canvasOfCourageDescription || 'An ambitious creative project exploring artistic expression, determination, and human possibility.'}</p>
            {attemptRecords.length > 0 && <div className="mt-7"><p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-neutral-500 dark:text-neutral-400">Guinness World Records attempts</p><ul className="mt-3 space-y-2">{attemptRecords.map((item) => <li key={item.id} className="flex items-start gap-2 text-sm"><span className="mt-1 text-[#A77B55]">—</span>{item.title}</li>)}</ul><p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">These are record attempts, not claims of confirmed records.</p></div>}
          </div>
          <div className="grid gap-4 md:grid-cols-12">
            {canvasProjects.slice(0, 2).map((project, index) => <ProjectCard key={project.id} project={project} onOpen={imageViewer} featured={index === 0} />)}
            {canvasGalleries.map((gallery) => <div key={gallery.id} className="md:col-span-5"><GalleryCollection gallery={gallery} onOpen={imageViewer} /></div>)}
            {canvasVideos.map((video) => {
              const embed = videoEmbedUrl(video.src, true)
              const isDirect = isDirectVideoUrl(video.src)
              return <div key={video.id} className="overflow-hidden border border-black/10 bg-paper-raised dark:border-white/10 dark:bg-night md:col-span-12"><div className="aspect-video bg-black">{embed ? <iframe src={embed} title={video.title} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" /> : isDirect ? <video src={normalizeMediaUrl(video.src)} poster={normalizeMediaUrl(video.poster)} controls playsInline preload="metadata" className="h-full w-full" /> : <div className="grid h-full place-items-center p-6 text-center text-sm text-neutral-600 dark:text-neutral-300">{normalizeWebUrl(video.src) ? <a href={normalizeWebUrl(video.src)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Watch {video.title}</a> : 'Documentary video coming soon'}</div>}</div><p className="p-3 text-sm font-medium">{video.title}</p></div>
            })}
            {!canvasProjects.length && !canvasGalleries.length && !canvasVideos.length && <p className="self-center border-l border-[#A77B55] py-2 pl-4 text-sm text-neutral-500 dark:text-neutral-400 md:col-span-12">Documentary photographs and project materials will appear here.</p>}
          </div>
        </div>
      </section>

      <section id="portfolio-contact" className="scroll-mt-24 bg-paper text-neutral-900 dark:bg-night dark:text-neutral-100">
        <div className="mx-auto grid max-w-7xl gap-7 px-5 py-12 sm:px-8 sm:py-16 md:grid-cols-[1fr_auto] md:items-end lg:px-12">
          <div><h2 className="max-w-4xl font-serif text-4xl font-medium uppercase leading-[0.95] sm:text-6xl">{settings.contactHeadline || 'Have a space that deserves something extraordinary?'}</h2><p className="mt-4 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">{settings.contactSupport || "Let's create something meaningful together."}</p>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-sm">{settings.whatsapp && settings.whatsapp !== '#' && <a href={normalizeWebUrl(settings.whatsapp)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">WhatsApp enquiry</a>}{settings.instagram && settings.instagram !== '#' && <a href={normalizeWebUrl(settings.instagram)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Instagram</a>}<EmailAddress className="underline underline-offset-4" />
            </div>
          </div>
          <EmailAddress className="inline-flex items-center justify-center gap-3 self-start bg-primary px-5 py-3 text-sm font-semibold text-primary-ink transition hover:bg-primary-soft md:self-end">Commission or collaborate <FiArrowUpRight aria-hidden="true" /></EmailAddress>
        </div>
      </section>

      <AnimatePresence>{lightbox && <Lightbox gallery={lightbox.images} index={lightbox.index} setIndex={(update) => setLightbox((current) => ({ ...current, index: typeof update === 'function' ? update(current.index) : update }))} onClose={() => setLightbox(null)} />}</AnimatePresence>
    </div>
  )
}
