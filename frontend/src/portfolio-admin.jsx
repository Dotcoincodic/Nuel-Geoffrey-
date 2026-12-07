import { useState } from 'react'
import { FiArrowDown, FiArrowUp, FiPlus, FiUpload } from 'react-icons/fi'
import { uploadPortfolioImages } from './api'
import { useStore } from './store'
import { DEFAULT_RECOGNITIONS, PORTFOLIO_GALLERY_CATEGORIES, PORTFOLIO_PROJECT_CATEGORIES } from './portfolio-content'
import { normalizeMediaUrl } from './media'

const input = 'w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/20'
const button = 'rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-ink transition hover:bg-primary-soft disabled:cursor-wait disabled:opacity-55'
const buttonSecondary = 'rounded-full border border-black/15 px-4 py-2 text-sm transition hover:border-primary dark:border-white/20'
const panel = 'rounded-2xl border border-black/10 bg-paper-raised p-4 dark:border-white/10 dark:bg-night-raised'

const blankProject = () => ({ title: '', category: 'murals', description: '', client: '', location: '', completedAt: '', coverImage: '', images: [], status: 'draft', featured: false, displayOrder: 0 })
const blankGallery = () => ({ title: '', category: 'murals', description: '', projectId: '', coverImage: '', images: [], status: 'draft', displayOrder: 0 })
const blankRecognition = () => ({ id: globalThis.crypto?.randomUUID?.() || `milestone-${Date.now()}`, kind: 'recognition', title: '', organisation: '', year: '', description: '', referenceUrl: '', image: '', published: false })

function TextField({ label, value, onChange, ...props }) {
  return <label className="block text-xs text-neutral-500">{label}<input className={`${input} mt-1`} value={value || ''} onChange={(event) => onChange(event.target.value)} {...props} /></label>
}

function TextArea({ label, value, onChange, rows = 3, ...props }) {
  return <label className="block text-xs text-neutral-500">{label}<textarea rows={rows} className={`${input} mt-1 resize-y`} value={value || ''} onChange={(event) => onChange(event.target.value)} {...props} /></label>
}

function ImageManager({ images = [], coverImage, onChange, onSetCover }) {
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [dragIndex, setDragIndex] = useState(null)
  const upload = async (fileList) => {
    const files = [...fileList]
    if (!files.length) return
    setError('')
    if (images.length + files.length > 40) return setError('A project can contain at most 40 images.')
    const invalid = files.find((file) => !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 15 * 1024 * 1024)
    if (invalid) return setError(`${invalid.name} must be a JPEG, PNG, WebP, or AVIF image under 15 MB.`)
    setProgress(0)
    try {
      const uploaded = await uploadPortfolioImages(files, setProgress)
      const additions = uploaded.map((file, index) => ({ url: file.url, title: '', description: '', alt: '', caption: '', order: images.length + index }))
      const next = [...images, ...additions]
      onChange(next)
      if (!coverImage && additions[0]) onSetCover(additions[0].url)
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setProgress(null)
    }
  }
  const update = (index, key, value) => onChange(images.map((image, i) => i === index ? { ...image, [key]: value } : image))
  const move = (from, to) => {
    if (to < 0 || to >= images.length) return
    const next = [...images]
    const [image] = next.splice(from, 1)
    next.splice(to, 0, image)
    onChange(next.map((item, order) => ({ ...item, order })))
  }

  return (
    <section className="space-y-3">
      <div
        onDragOver={(event) => { if (event.dataTransfer.types.includes('Files')) event.preventDefault() }}
        onDrop={(event) => { event.preventDefault(); upload(event.dataTransfer.files) }}
        className="rounded-xl border border-dashed border-black/25 bg-black/[0.02] p-5 text-center dark:border-white/20 dark:bg-white/[0.02]"
      >
        <FiUpload aria-hidden="true" className="mx-auto text-xl text-primary" />
        <p className="mt-2 text-sm font-medium">Drop project photos here</p>
        <p className="mt-1 text-xs text-neutral-500">JPEG, PNG, WebP or AVIF · up to 15 MB each · 40 photos per project</p>
        <label className={`${buttonSecondary} mt-3 inline-flex cursor-pointer items-center gap-2`}>
          <FiPlus aria-hidden="true" /> Choose multiple photos
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(event) => { upload(event.target.files); event.target.value = '' }} />
        </label>
        {progress !== null && <div className="mx-auto mt-4 max-w-xs" role="status" aria-live="polite"><div className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} /></div><p className="mt-1 text-xs text-neutral-500">Uploading images · {progress}%</p></div>}
        {error && <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}
      </div>
      {images.length > 0 && <div className="space-y-3">
        {images.map((image, index) => (
          <article key={`${image.url}-${index}`} draggable onDragStart={() => setDragIndex(index)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (dragIndex !== null) move(dragIndex, index); setDragIndex(null) }} onDragEnd={() => setDragIndex(null)} className={`${panel} grid gap-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto] ${dragIndex === index ? 'opacity-50' : ''}`}>
            <img src={normalizeMediaUrl(image.url)} alt={image.alt || ''} className="aspect-[4/3] w-full rounded-lg bg-neutral-200 object-cover dark:bg-night" />
            <div className="grid gap-2 sm:grid-cols-2">
              <TextField label="Image title" value={image.title} onChange={(value) => update(index, 'title', value)} maxLength={200} />
              <TextField label="Alternative text" value={image.alt} onChange={(value) => update(index, 'alt', value)} maxLength={300} />
              <TextField label="Caption" value={image.caption} onChange={(value) => update(index, 'caption', value)} maxLength={500} />
              <TextField label="Description" value={image.description} onChange={(value) => update(index, 'description', value)} maxLength={500} />
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
              <button type="button" onClick={() => onSetCover(image.url)} className={`${buttonSecondary} text-xs`}>{coverImage === image.url ? 'Cover image' : 'Set as cover'}</button>
              <div className="flex gap-1"><button type="button" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move photo ${index + 1} up`} className="grid h-9 w-9 place-items-center rounded-full border border-black/10 disabled:opacity-35 dark:border-white/15"><FiArrowUp /></button><button type="button" disabled={index === images.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move photo ${index + 1} down`} className="grid h-9 w-9 place-items-center rounded-full border border-black/10 disabled:opacity-35 dark:border-white/15"><FiArrowDown /></button></div>
              <button type="button" onClick={() => { const next = images.filter((_, i) => i !== index); onChange(next); if (coverImage === image.url) onSetCover(next[0]?.url || '') }} className="text-xs text-red-600">Remove from collection</button>
            </div>
          </article>
        ))}
      </div>}
    </section>
  )
}

function ProjectEditor({ item, onCancel, onSave }) {
  const [draft, setDraft] = useState({ ...blankProject(), ...item })
  const [busy, setBusy] = useState(false)
  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }))
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    const saved = await onSave({ ...draft, displayOrder: Number(draft.displayOrder) || 0, images: draft.images.map((image, order) => ({ ...image, order })) })
    setBusy(false)
    if (saved) onCancel()
  }
  return (
    <form onSubmit={submit} className={`${panel} space-y-4`}>
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{draft.id ? 'Edit project' : 'New project'}</p><h3 className="mt-1 text-xl font-semibold">Project details</h3></div><button type="button" onClick={onCancel} className={buttonSecondary}>Close</button></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Project title" required value={draft.title} onChange={(value) => set('title', value)} maxLength={200} />
        <label className="block text-xs text-neutral-500">Project category<select className={`${input} mt-1`} value={draft.category} onChange={(event) => set('category', event.target.value)}>{PORTFOLIO_PROJECT_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.title}</option>)}</select></label>
        <TextField label="Client or organisation" value={draft.client} onChange={(value) => set('client', value)} maxLength={200} />
        <TextField label="Project location" value={draft.location} onChange={(value) => set('location', value)} maxLength={200} />
        <TextField label="Completion date / year" value={draft.completedAt} onChange={(value) => set('completedAt', value)} maxLength={40} placeholder="2026 or March 2026" />
        <TextField label="Display order" type="number" min="0" value={draft.displayOrder} onChange={(value) => set('displayOrder', value)} />
        <div className="sm:col-span-2"><TextArea label="Short description" value={draft.description} onChange={(value) => set('description', value)} maxLength={4000} rows={3} /></div>
        <label className="block text-xs text-neutral-500">Visibility<select className={`${input} mt-1`} value={draft.status} onChange={(event) => set('status', event.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="unpublished">Unpublished</option></select></label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={Boolean(draft.featured)} onChange={(event) => set('featured', event.target.checked)} className="h-4 w-4 accent-primary" /> Feature in selected work</label>
      </div>
      <label className="block text-xs text-neutral-500">Project cover image<select className={`${input} mt-1`} value={draft.coverImage || ''} onChange={(event) => set('coverImage', event.target.value)}><option value="">Use first project photo</option>{draft.images.map((image, index) => <option key={`${image.url}-${index}`} value={image.url}>{image.title || `Photo ${index + 1}`}</option>)}</select></label>
      <div><h4 className="mb-2 text-sm font-semibold">Project gallery</h4><ImageManager images={draft.images} coverImage={draft.coverImage} onChange={(images) => set('images', images)} onSetCover={(coverImage) => set('coverImage', coverImage)} /></div>
      <div className="flex flex-wrap gap-2"><button disabled={busy} className={button}>{busy ? 'Saving…' : draft.id ? 'Save project' : 'Create project'}</button><button type="button" onClick={onCancel} className={buttonSecondary}>Cancel</button></div>
    </form>
  )
}

function GalleryEditor({ item, projects, onCancel, onSave }) {
  const [draft, setDraft] = useState({ ...blankGallery(), ...item })
  const [busy, setBusy] = useState(false)
  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }))
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    const saved = await onSave({ ...draft, displayOrder: Number(draft.displayOrder) || 0, images: draft.images.map((image, order) => ({ ...image, order })) })
    setBusy(false)
    if (saved) onCancel()
  }
  return (
    <form onSubmit={submit} className={`${panel} space-y-4`}>
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{draft.id ? 'Edit gallery' : 'New gallery'}</p><h3 className="mt-1 text-xl font-semibold">Gallery details</h3></div><button type="button" onClick={onCancel} className={buttonSecondary}>Close</button></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Gallery title" required value={draft.title} onChange={(value) => set('title', value)} maxLength={200} />
        <label className="block text-xs text-neutral-500">Category<select className={`${input} mt-1`} value={draft.category} onChange={(event) => set('category', event.target.value)}>{PORTFOLIO_GALLERY_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.title}</option>)}</select></label>
        <label className="block text-xs text-neutral-500">Related project<select className={`${input} mt-1`} value={draft.projectId || ''} onChange={(event) => set('projectId', event.target.value)}><option value="">No related project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</select></label>
        <TextField label="Display order" type="number" min="0" value={draft.displayOrder} onChange={(value) => set('displayOrder', value)} />
        <div className="sm:col-span-2"><TextArea label="Gallery description" value={draft.description} onChange={(value) => set('description', value)} maxLength={3000} rows={3} /></div>
        <label className="block text-xs text-neutral-500">Visibility<select className={`${input} mt-1`} value={draft.status} onChange={(event) => set('status', event.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="unpublished">Unpublished</option></select></label>
      </div>
      <label className="block text-xs text-neutral-500">Cover image<select className={`${input} mt-1`} value={draft.coverImage || ''} onChange={(event) => set('coverImage', event.target.value)}><option value="">Use first gallery photo</option>{draft.images.map((image, index) => <option key={`${image.url}-${index}`} value={image.url}>{image.title || `Photo ${index + 1}`}</option>)}</select></label>
      <div><h4 className="mb-2 text-sm font-semibold">Gallery photographs</h4><ImageManager images={draft.images} coverImage={draft.coverImage} onChange={(images) => set('images', images)} onSetCover={(coverImage) => set('coverImage', coverImage)} /></div>
      <div className="flex flex-wrap gap-2"><button disabled={busy} className={button}>{busy ? 'Saving…' : draft.id ? 'Save gallery' : 'Create gallery'}</button><button type="button" onClick={onCancel} className={buttonSecondary}>Cancel</button></div>
    </form>
  )
}

function SingleImageUpload({ value, onChange, label }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pick = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 15 * 1024 * 1024) { setError('Use a JPEG, PNG, WebP, or AVIF image under 15 MB.'); return }
    setError(''); setBusy(true)
    try {
      const uploaded = await uploadPortfolioImages([file])
      if (!uploaded[0]?.url) throw new Error('The server did not return an image URL.')
      onChange(uploaded[0].url)
    } catch (uploadError) { setError(uploadError.message) } finally { setBusy(false); event.target.value = '' }
  }
  return <label className="block text-xs text-neutral-500">{label}<div className="mt-1 flex items-center gap-3">{value && <img src={normalizeMediaUrl(value)} alt="" className="h-14 w-16 rounded object-cover" />}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={pick} disabled={busy} className="block min-w-0 text-xs" /></div>{busy && <span className="mt-1 block">Uploading…</span>}{error && <span role="alert" className="mt-1 block text-red-600">{error}</span>}</label>
}

function RecognitionManager({ settings, saveSettings }) {
  const [items, setItems] = useState(settings.recognitions || DEFAULT_RECOGNITIONS)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const update = (index, key, value) => { setSaved(false); setItems((current) => current.map((item, i) => i === index ? { ...item, [key]: value } : item)) }
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    const result = await saveSettings({ recognitions: items })
    setBusy(false)
    if (result) setSaved(true); else setError('Could not save milestones. Check the admin connection and try again.')
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-xl font-semibold">Recognition & milestones</h3><p className="mt-1 text-sm text-neutral-500">Record attempts are labelled clearly so they are not presented as confirmed records.</p></div><button type="button" onClick={() => { setSaved(false); setItems((current) => [...current, blankRecognition()]) }} className={buttonSecondary}>Add milestone</button></div>
      {items.map((item, index) => <article key={item.id || index} className={`${panel} grid gap-3 sm:grid-cols-2`}>
        <label className="block text-xs text-neutral-500">Entry type<select className={`${input} mt-1`} value={item.kind} onChange={(event) => update(index, 'kind', event.target.value)}><option value="recognition">Recognition</option><option value="record-attempt">Record attempt (not confirmation)</option></select></label>
        <TextField label="Year" value={item.year} onChange={(value) => update(index, 'year', value)} maxLength={40} placeholder="Optional" />
        <TextField label="Title" required value={item.title} onChange={(value) => update(index, 'title', value)} maxLength={200} />
        <TextField label="Organisation" value={item.organisation} onChange={(value) => update(index, 'organisation', value)} maxLength={200} />
        <div className="sm:col-span-2"><TextArea label="Description" value={item.description} onChange={(value) => update(index, 'description', value)} maxLength={1000} rows={2} /></div>
        <TextField label="Reference URL" type="url" value={item.referenceUrl} onChange={(value) => update(index, 'referenceUrl', value)} maxLength={2048} placeholder="https://" />
        <SingleImageUpload label="Recognition photograph" value={item.image} onChange={(value) => update(index, 'image', value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(item.published)} onChange={(event) => update(index, 'published', event.target.checked)} className="h-4 w-4 accent-primary" /> Published</label>
        <button type="button" onClick={() => { setSaved(false); setItems((current) => current.filter((_, i) => i !== index)) }} className="justify-self-start text-sm text-red-600">Remove entry</button>
      </article>)}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex items-center gap-3"><button disabled={busy} className={button}>{busy ? 'Saving…' : 'Save milestones'}</button>{saved && <span role="status" className="text-sm text-emerald-700">Saved</span>}</div>
    </form>
  )
}

export function PortfolioAdmin() {
  const { portfolioAdmin, settings, savePortfolioProject, removePortfolioProject, savePortfolioGallery, removePortfolioGallery, saveSettings, refreshAdmin } = useStore()
  const [section, setSection] = useState('overview')
  const [projectEdit, setProjectEdit] = useState(null)
  const [galleryEdit, setGalleryEdit] = useState(null)
  const [busyId, setBusyId] = useState('')
  const data = portfolioAdmin || { projects: [], galleries: [] }
  const published = data.projects.filter((item) => item.status === 'published')
  const uploadedPhotos = [...data.projects, ...data.galleries].reduce((total, item) => total + (item.images?.length || 0), 0)
  const galleries = data.galleries
  const projects = data.projects
  const sections = [['overview', 'Overview'], ['projects', 'Projects'], ['galleries', 'Galleries'], ['recognition', 'Recognition']]
  const saveProject = async (project) => { setBusyId('project'); const result = await savePortfolioProject(project); setBusyId(''); return result }
  const saveGallery = async (gallery) => { setBusyId('gallery'); const result = await savePortfolioGallery(gallery); setBusyId(''); return result }

  if (!portfolioAdmin) return <div className={panel}><p className="text-sm text-neutral-500">Portfolio management could not load.</p><button type="button" onClick={refreshAdmin} className={`${buttonSecondary} mt-3`}>Refresh admin content</button></div>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 border-b border-black/10 pb-3 dark:border-white/10">{sections.map(([id, label]) => <button key={id} type="button" onClick={() => { setSection(id); setProjectEdit(null); setGalleryEdit(null) }} className={`${section === id ? button : buttonSecondary}`}>{label}</button>)}</div>
      {section === 'overview' && <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[[projects.length, 'Total projects'], [uploadedPhotos, 'Project & gallery photos'], [galleries.length, 'Gallery collections'], [published.length, 'Published projects']].map(([value, label]) => <div key={label} className={panel}><p className="text-3xl font-semibold">{value}</p><p className="mt-1 text-xs text-neutral-500">{label}</p></div>)}</div><div className={`${panel} grid gap-3 sm:grid-cols-2`}><button type="button" onClick={() => { setSection('projects'); setProjectEdit(blankProject()) }} className={`${button} inline-flex items-center justify-center gap-2`}><FiPlus />Add project</button><button type="button" onClick={() => { setSection('galleries'); setGalleryEdit(blankGallery()) }} className={`${buttonSecondary} inline-flex items-center justify-center gap-2`}><FiPlus />Create gallery</button></div></div>}
      {section === 'projects' && <div className="space-y-4">{projectEdit ? <ProjectEditor item={projectEdit} onCancel={() => setProjectEdit(null)} onSave={saveProject} /> : <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-semibold">Portfolio projects</h3><p className="mt-1 text-sm text-neutral-500">Drafts are private; published projects appear on the public portfolio.</p></div><button type="button" onClick={() => setProjectEdit(blankProject())} className={button}>Add project</button></div>}{!projectEdit && projects.map((project) => <article key={project.id} className={`${panel} flex flex-wrap items-center gap-3`}><div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-black/5 dark:bg-white/5">{project.coverImage && <img src={normalizeMediaUrl(project.coverImage)} alt="" className="h-full w-full object-cover" />}</div><div className="min-w-0 flex-1"><h4 className="truncate font-semibold">{project.title}</h4><p className="mt-1 text-xs text-neutral-500">{PORTFOLIO_PROJECT_CATEGORIES.find((item) => item.id === project.category)?.title || project.category} · {project.status} · {project.images?.length || 0} photos</p><p className="mt-1 text-[10px] text-neutral-500">Updated {project.updatedAt ? new Date(project.updatedAt).toLocaleDateString() : '—'}</p></div><button type="button" disabled={Boolean(busyId)} onClick={() => setProjectEdit(project)} className={buttonSecondary}>Edit</button><button type="button" disabled={Boolean(busyId)} onClick={async () => { if (confirm(`Delete “${project.title}”?`)) { setBusyId(project.id); await removePortfolioProject(project.id); setBusyId('') } }} className="text-sm text-red-600">Delete</button></article>)}</div>}
      {section === 'galleries' && <div className="space-y-4">{galleryEdit ? <GalleryEditor item={galleryEdit} projects={projects} onCancel={() => setGalleryEdit(null)} onSave={saveGallery} /> : <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-semibold">Portfolio galleries</h3><p className="mt-1 text-sm text-neutral-500">Organize photos by area, project, or documentary collection.</p></div><button type="button" onClick={() => setGalleryEdit(blankGallery())} className={button}>Create gallery</button></div>}{!galleryEdit && galleries.map((gallery) => <article key={gallery.id} className={`${panel} flex flex-wrap items-center gap-3`}><div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-black/5 dark:bg-white/5">{gallery.coverImage && <img src={normalizeMediaUrl(gallery.coverImage)} alt="" className="h-full w-full object-cover" />}</div><div className="min-w-0 flex-1"><h4 className="truncate font-semibold">{gallery.title}</h4><p className="mt-1 text-xs text-neutral-500">{PORTFOLIO_GALLERY_CATEGORIES.find((item) => item.id === gallery.category)?.title || gallery.category} · {gallery.status} · {gallery.images?.length || 0} photos</p><p className="mt-1 text-[10px] text-neutral-500">Updated {gallery.updatedAt ? new Date(gallery.updatedAt).toLocaleDateString() : '—'}</p></div><button type="button" disabled={Boolean(busyId)} onClick={() => setGalleryEdit(gallery)} className={buttonSecondary}>Edit</button><button type="button" disabled={Boolean(busyId)} onClick={async () => { if (confirm(`Delete gallery “${gallery.title}”?`)) { setBusyId(gallery.id); await removePortfolioGallery(gallery.id); setBusyId('') } }} className="text-sm text-red-600">Delete</button></article>)}</div>}
      {section === 'recognition' && <RecognitionManager settings={settings} saveSettings={saveSettings} />}
    </div>
  )
}
