"use client";

/* eslint-disable @next/next/no-img-element -- Local, pre-optimized portfolio assets. */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import photos from "./photos.json";
import photoDetails from "./photoDetails.json";
import videos from "./videos.json";
import "./portfolio.css";
import { ScrollFlow } from "./ScrollFlow";
import { ConnectMenu } from "./ConnectMenu";
import "./refined.css";

function useRotation(ref: React.RefObject<HTMLDivElement | null>, delay: number) {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [engaged, setEngaged] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const element = ref.current;
    if (!element || paused || reduced || engaged) return;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.2 });
    observer.observe(element);
    const timer = window.setInterval(() => { if (visible && !document.hidden) setStep(s => s + 1); }, delay);
    return () => { observer.disconnect(); clearInterval(timer); };
  }, [ref, delay, paused, reduced, engaged]);
  return { step, setStep, paused: paused || reduced, toggle: () => { if (reduced) setReduced(false); setPaused(p => !reduced && !p); }, setPaused, setEngaged };
}

const archivePools = [
  [photos.GFTS[4], photos.IF26[4], photos.GFTS[5], photos["Practice and travel"][0], photos.IF26[5], photos["Selected additions"][2], photos.GFTS[6], photos.IF26[6], photos.GFTS[7], photos.IF26[9], photos["Practice and travel"][1], photos.IF26[10], photos.GFTS[12], photos["Practice and travel"][4], photos["Bitcoin Takeover 2026"][9]],
  [photos.GFTS[3], photos.GFTS[2], photos["Practice and travel"][2], photos.GFTS[0], photos["Selected additions"][1], photos.IF26[1], photos["Peru 2026"][2], photos["Peru 2026"][0], photos.GFTS[9], photos.GFTS[14]],
  [photos["Bitcoin Takeover 2026"][0], photos["Bitcoin Takeover 2026"][2], photos["NEMS 2026"][0], photos["NEMS 2026"][3], photos["Practice and travel"][3], photos.IF26[8], photos["Selected additions"][4], photos.GFTS[10], photos.GFTS[11], photos["Bitcoin Takeover 2026"][5], photos["Bitcoin Takeover 2026"][6], photos["Bitcoin Takeover 2026"][8]],
  [photos.IF26[7], photos["NEMS 2026"][2], photos["Selected additions"][0], photos["Bitcoin Takeover 2026"][1], photos["Bitcoin Takeover 2026"][3], photos.GFTS[13], photos["Selected additions"][3], photos["Bitcoin Takeover 2026"][4], photos["Bitcoin Takeover 2026"][7], photos["Bitcoin Takeover 2026"][10], photos["NEMS 2026"][4]],
];

// Portraits stay in the tall first tile; landscapes rotate through the wide tiles.
// Imagine IF leads the selection, with other experiences interleaved and yoga later.
const pools = [
  [photos.IF26[5], photos.GFTS[4], photos["Practice and travel"][4], photos["Peru 2026"][3], photos.IF26[9], photos["Practice and travel"][1], photos["Practice and travel"][0]],
  [photos["Selected additions"][0], photos["Selected additions"][1], photos["Practice and travel"][2], photos["Peru 2026"][1], photos.GFTS[9], photos["Bitcoin Takeover 2026"][9]],
  [photos.GFTS[6], photos["Bitcoin Takeover 2026"][10], photos.GFTS[11], photos["NEMS 2026"][0], photos.IF26[8], photos["Peru 2026"][0]],
  [photos.IF26[4], photos["Practice and travel"][3], photos.GFTS[3], photos.IF26[6], photos.IF26[7], photos["Peru 2026"][6]],
];
// Match viewer order to successive mosaic rounds rather than exhausting each tile.
const featuredPhotos = pools[0].flatMap((_, round) => pools.flatMap(pool => pool[round] ? [pool[round]] : []));
const featuredSources = new Set(featuredPhotos.map(photo => photo.src));
const remainingPhotos = archivePools.flat().filter(photo => !featuredSources.has(photo.src));
// Alternate experiences in See more, including the numbered viewer.
const eventGroups = new Map<string, typeof remainingPhotos>();
for (const photo of remainingPhotos) {
  const event = (photoDetails as Record<string, { event: string }>)[photo.src].event.split(" · ")[0];
  const group = eventGroups.get(event) ?? [];
  group.push(photo);
  eventGroups.set(event, group);
}
const orderedGroups = [...eventGroups.entries()].sort(([a, aa], [b, bb]) =>
  a === "Imagine IF" ? -1 : b === "Imagine IF" ? 1 : bb.length - aa.length);
const archivePhotos: typeof remainingPhotos = [];
for (let round = 0; orderedGroups.some(([, group]) => round < group.length); round++) {
  for (const [, group] of orderedGroups) if (group[round]) archivePhotos.push(group[round]);
}
type PhotoDetails = { name: string; event: string; date: string; bio: string; x?: string; linkedin?: string };
const detailFor = (src: string): PhotoDetails => (photoDetails as Record<string, PhotoDetails>)[src];

function PhotoMosaic() {
  const rotationRef = useRef<HTMLDivElement>(null);
  const rotation = useRotation(rotationRef, 5500);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = matchMedia("(max-width: 600px)");
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [viewerCollection, setViewerCollection] = useState<"featured" | "archive">("featured");
  const galleryPhotos = viewerCollection === "archive" ? archivePhotos : featuredPhotos;
  const [viewerOpen, setViewerOpen] = useState(false);
  const detail = detailFor(galleryPhotos[selected].src);
  const touchStart = useRef<number | null>(null);
  const move = (delta: number) => setSelected(index => (index + delta + galleryPhotos.length) % galleryPhotos.length);
  useEffect(() => {
    if (!viewerOpen) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, [viewerOpen]);
  function openPhoto(src: string, collection: "featured" | "archive" = "featured") {
    setViewerCollection(collection);
    const items = collection === "archive" ? archivePhotos : featuredPhotos;
    setSelected(items.findIndex(photo => photo.src === src));
    setViewerOpen(true);
    rotation.setEngaged(true);
    dialog.current?.showModal();
  }
  function closePhoto() { dialog.current?.close(); }

  return <div ref={rotationRef}>
    <div className="jp-mixed-gallery" role="group" aria-label="Selected photographs"
      onMouseEnter={() => rotation.setEngaged(true)} onMouseLeave={() => { if (!viewerOpen) rotation.setEngaged(false); }}
      onFocus={() => rotation.setEngaged(true)} onBlur={event => { if (!viewerOpen && !event.currentTarget.contains(event.relatedTarget)) rotation.setEngaged(false); }}>
      {(mobile ? [featuredPhotos] : pools).map((pool, slot) => {
        const active = (mobile ? rotation.step : Math.floor((rotation.step + 3 - slot) / 4) % pools[0].length) % pool.length;
        const info = detailFor(pool[active].src);
        return <figure key={slot}><button className="jp-photo-open" type="button" aria-label={`Open photo: ${info.name}`} onClick={() => openPhoto(pool[active].src)}>{pool.map((photo, index) => <img key={photo.src} src={photo.src} alt={detailFor(photo.src).name} loading="lazy" decoding="async" className={index === active ? "is-visible" : ""} aria-hidden={index !== active} />)}<span className="jp-photo-label"><strong>{info.name}</strong><span>{info.event} · {info.date}</span></span></button></figure>;
      })}
    </div>
    <dialog ref={dialog} className="jp-photo-dialog" aria-label="Photo viewer" onClose={() => { setViewerOpen(false); rotation.setEngaged(false); }}
      onClick={event => { if (event.target === event.currentTarget) closePhoto(); }}
      onKeyDown={event => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); }
      }}>
      {viewerOpen && <>
        <button type="button" className="jp-viewer-close" onClick={closePhoto} aria-label="Close photo viewer" autoFocus>✕</button>
        <div className="jp-viewer-image" onTouchStart={event => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={event => {
          if (touchStart.current !== null) { const delta = touchStart.current - event.changedTouches[0].clientX; if (Math.abs(delta) > 50) move(delta > 0 ? 1 : -1); }
          touchStart.current = null;
        }}><img src={galleryPhotos[selected].src} alt={detail.name} /></div>
        <div className="jp-viewer-caption" aria-live="polite"><strong>{detail.name}</strong><div>{detail.event} · {detail.date}</div><p>{detail.bio}</p><div className="jp-photo-socials">{detail.x && <a href={detail.x} target="_blank" rel="noopener noreferrer">X ↗</a>}{detail.linkedin && <a href={detail.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}</div></div>
        <div className="jp-viewer-controls"><button type="button" onClick={() => move(-1)} aria-label="Previous photo">←</button><span aria-live="polite">{selected + 1} / {galleryPhotos.length}</span><button type="button" onClick={() => move(1)} aria-label="Next photo">→</button></div>
      </>}
    </dialog>
    <div className="jp-gallery-bottom"><button type="button" className="jp-photo-pause" onClick={rotation.toggle} >{rotation.paused ? "Play portfolio" : "Pause portfolio"}</button><button type="button" className="jp-photo-pause" aria-expanded={archiveOpen} aria-controls="jp-photo-archive" onClick={() => { setArchiveOpen(open => !open); rotation.setPaused(true); }}>{archiveOpen ? "See less −" : "See more +"}</button></div>
    {archiveOpen && <section id="jp-photo-archive" className="jp-photo-archive" aria-label="More photography">
      <div className="jp-archive-heading"><h3>More moments</h3><p>More people, places, and moments.</p></div>
      <div className="jp-archive-grid">{archivePhotos.map(photo => { const info = detailFor(photo.src); return <button type="button" key={photo.src} onClick={() => openPhoto(photo.src, "archive")} aria-label={`Open photo: ${info.name}`}><img src={photo.src} alt={info.name} loading="lazy" decoding="async" /><span><strong>{info.name}</strong><span>{info.event} · {info.date}</span></span></button>; })}</div>
    </section>}
  </div>;
}

type Video = (typeof videos)["Bitcoin Park"][number];
function VideoCarousel({ channel, items, playlist }: { channel: string; items: Video[]; playlist?: string }) {
  const rotationRef = useRef<HTMLDivElement>(null);
  const rotation = useRotation(rotationRef, 12000);
  const [playing, setPlaying] = useState<string | null>(null);
  const focusPlayer = useCallback((frame: HTMLIFrameElement | null) => frame?.focus(), []);
  const active = ((rotation.step % items.length) + items.length) % items.length;
  function move(delta: number) { setPlaying(null); rotation.setPaused(true); rotation.setStep(step => step + delta); }
  function play(id: string) { rotation.setPaused(true); setPlaying(id); }
  return <div ref={rotationRef} role="region" aria-roledescription="carousel" aria-label={`${channel} selected videos`}
    onMouseEnter={() => rotation.setEngaged(true)} onMouseLeave={() => rotation.setEngaged(false)}
    onFocus={() => rotation.setEngaged(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) rotation.setEngaged(false); }}>
    <div className="jp-videos jp-carousel">
      {items.map((video, i) => <article key={video.id} className={`jp-video-card ${active === i ? "is-current" : ""}`} inert={active !== i} aria-hidden={active !== i}>
        <div className="jp-thumbnail">{playing === video.id && active === i
          ? <iframe ref={focusPlayer} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&cc_load_policy=1&playsinline=1&rel=0${playlist ? `&list=${playlist}` : ""}`} title={`${video.title} — ${video.subtitle}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          : <button type="button" className="jp-video-play" aria-label={`Play ${video.title}`} onClick={() => play(video.id)}><img src={playlist ? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` : `/portfolio/videos/${video.id}.webp`} alt={`${video.title} — ${video.subtitle}`} loading="lazy" width="1280" height="720" /><span className="jp-play-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 4.5v15l12-7.5z" /></svg></span><span className="jp-duration">{video.duration}</span></button>}</div>
        <div className="jp-video-meta">{video.label}</div><h4>{video.title}</h4><p>{video.subtitle}</p><a className="jp-watch" href={`https://www.youtube.com/watch?v=${video.id}${playlist ? `&list=${playlist}` : ""}`} target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
      </article>)}
    </div>
    <div className="jp-carousel-controls"><button type="button" onClick={() => move(-1)} aria-label={`Previous ${channel} video`}>←</button><span className="jp-carousel-count" aria-live={rotation.paused ? "polite" : "off"}>{String(active + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span><button type="button" onClick={() => move(1)} aria-label={`Next ${channel} video`}>→</button><button type="button" className="jp-toggle" onClick={() => { setPlaying(null); rotation.toggle(); }} aria-label={`${rotation.paused ? "Play" : "Pause"} ${channel} carousel rotation`}>{rotation.paused ? "Play" : "Pause"}</button></div>
  </div>;
}

const pillars = [
  { name: "Aura", number: "01", subtitle: "How it feels", text: "I shape the story, look, and feel of an experience. The invitation, music, and environment should all feel connected.", href: "#jp-work", action: "See my work ↗" },
  { name: "Soul", number: "02", subtitle: "What brings us together", text: "I lead gatherings, workshops, summits, and retreats where people explore frontier ideas and build on each other’s thinking. There’s room for new technology, collaboration, and time away from screens to reconnect with the body.", href: "/freedom-from-tech", action: "Explore the practice ↗" },
  { name: "Time", number: "03", subtitle: "How it comes to life", text: "I turn the idea into a plan and see it through production. Marketing and communications bring people in; the media we share afterward helps ideas travel.", href: "#jp-channels", action: "Watch the work ↗" },
];

const selectedWork = [
  { name: "Imagine IF", text: "I help bring this two-day summit on AI, energy, and Bitcoin to life through its website, campaigns, speaker coordination, and production." },
  { name: "Bitcoin Park", text: "I run Austin operations and help produce summits, workshops, and community events, including the communications and media around them." },
  { name: "Tangents", text: "I help make the weekly show and daily newsletter, from choosing stories and booking guests to production and promotion." },
];

function PortfolioNavigation() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("pageshow", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("pageshow", update);
    };
  }, []);

  return (
    <header className="jp-nav" data-scrolled={scrolled}>
      <Link className="jp-brand" href="/">Jack Lesser.</Link>
      <nav className="jp-links" aria-label="Portfolio">
        <a href="#jp-work">Work</a>
        <a href="#jp-about">About</a>
        <Link href="/timeless">Timeless</Link>
        <ConnectMenu />
      </nav>
    </header>
  );
}

export default function Portfolio() {
  return <div id="jack-portfolio" className="jp-refined">
    <ScrollFlow />
    <PortfolioNavigation />
    <noscript><style>{`#jack-portfolio.jp-refined .jp-nav { position: relative; opacity: 1; transform: none; pointer-events: auto; }`}</style></noscript>
    <div className="jp-hero">
      <section className="jp-intro" id="jp-top" tabIndex={-1}><div><h1>Vibes<br /><span className="jp-title-second">Architecture.</span></h1></div><div className="jp-lead"><p>I design experiences that bring people together and create media that helps ideas travel.</p><a href="#jp-work">See my work ↓</a></div></section>
      <div className="jp-cover"><img src={photos["Peru 2026"][1].src} alt="Warm light on snow-covered mountains in Peru" fetchPriority="high" width="1800" height="1200" /><div className="jp-cover-overlay"><div className="jp-cover-title">Create the feeling.<br />Capture the moment.<br />Share with the world.</div></div></div>
    </div>
    <section className="jp-section" id="jp-pillars"><div className="jp-section-head"><div><div className="jp-eyebrow">How I approach the work</div><h2>It starts with how it feels.</h2></div></div><div className="jp-pillars">{pillars.map(pillar => <article key={pillar.name}><div className="jp-pillar-number">{pillar.number}</div><h3>{pillar.name}</h3><div className="jp-pillar-subtitle">{pillar.subtitle}</div><p>{pillar.text}</p><Link className="jp-pillar-link" href={pillar.href}>{pillar.action}</Link></article>)}</div></section>
    <section className="jp-section jp-capture" id="jp-photography"><div className="jp-section-head"><div><h2>Produced locally.</h2></div><span className="jp-gallery-context">People, places, and moments I’ve photographed.</span></div><PhotoMosaic /></section>
    <section className="jp-media" id="jp-channels"><div className="jp-media-intro"><div className="jp-media-top"><h2>Distributed globally.</h2></div></div>
      <div className="jp-channel-grid" id="jp-work" tabIndex={-1}>
      {(["Imagine IF", "Bitcoin Park", "Tangents"] as const).map(channel => <article className="jp-channel jp-channel-real" key={channel}><div className="jp-channel-heading"><div><h3>{channel}</h3></div><a className="jp-channel-link" href={channel === "Imagine IF" ? "https://www.youtube.com/playlist?list=PLLwxDBDGP_Js" : channel === "Bitcoin Park" ? "https://www.youtube.com/@BitcoinPark/videos" : "https://www.youtube.com/@tangents_d/videos"} target="_blank" rel="noopener noreferrer">{channel === "Imagine IF" ? "Watch the summit ↗" : "Watch the channel ↗"}</a></div><p className="jp-channel-description">{selectedWork.find(project => project.name === channel)?.text}</p><VideoCarousel channel={channel} items={videos[channel]} playlist={channel === "Imagine IF" ? "PLLwxDBDGP_Js" : undefined} /></article>)}
      </div>
    </section>
    <section className="jp-section jp-about" id="jp-about" tabIndex={-1}><div className="jp-about-portrait"><div className="jp-headshot"><img src="/portfolio/photos/jack-lesser-peru.jpg" alt="Jack Lesser in the mountains of Peru" width="2048" height="1365" loading="lazy" /></div></div><div><h2>I’m Jack.</h2><p>I work across events, media, and community, from the first plan to the day it happens.</p><p>I’m interested in freedom technology and freedom from technology. Away from a screen, I teach yoga, travel, and take photographs.</p><Link href="/timeless">Notes, reading &amp; reflections ↗</Link></div></section>
    <footer className="jp-footer" id="jp-contact"><div><div className="jp-eyebrow">Have something in mind?</div><p>Let’s talk.</p></div><a href="mailto:jacklesser44@gmail.com">jacklesser44@gmail.com ↗</a><small>Jack Lesser · <a href="/documents/Jack_Lesser_2026_Resume.pdf">Résumé (PDF)</a></small></footer>
  </div>;
}
