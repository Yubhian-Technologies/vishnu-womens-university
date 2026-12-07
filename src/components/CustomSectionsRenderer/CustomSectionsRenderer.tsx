import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FileText, Link2, X, ChevronDown, Phone, Mail } from 'lucide-react';
import { hasCustomSectionContent, type CustomSection, type CustomSectionPhoto } from '../../lib/customSections';
import { parseFlexibleTable, parseLinkList } from '../../lib/structuredTable';
import FlexibleTable from '../FlexibleTable/FlexibleTable';
import SmoothCollapse from '../SmoothCollapse/SmoothCollapse';
import { linkify } from '../../lib/linkify';
import BodyBlocks, { parseBodyContent } from '../BodyBlocks/BodyBlocks';
import './CustomSectionsRenderer.css';

// Renders admin-defined custom sections (see lib/customSections.ts).
// No .reveal/scroll-reveal classes anywhere here — gated behind
// Firestore-loaded data, same reason every other conditionally-rendered
// section on these pages avoids it (see the gotcha documented in CLAUDE.md).
const DEFAULT_NAV_OFFSET = 'calc(var(--topbar-height) + var(--header-height) + 1rem)';

// A section's optional subtitle (see CustomSection.subtitle) — one shared
// small-print line under a section's title, used everywhere a title renders
// below so every layout shows it the same way.
function SectionSubtitle({ subtitle }: { subtitle?: string }) {
  if (!subtitle?.trim()) return null;
  return (
    <p style={{ margin: '0.3rem 0 0', color: 'var(--color-text-light)', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
      {renderBold(subtitle)}
    </p>
  );
}

// Default export — used by ProgramDetail.tsx/DepartmentDetail.tsx, where
// every custom section renders as its own full-width section before the CTA
// (Programs pages don't have the intro-column/accordion split Differentiators
// pages do, so `placement` is irrelevant here — every section renders the
// same way regardless of it).
export default function CustomSectionsRenderer({ sections, navOffset = DEFAULT_NAV_OFFSET }: { sections: CustomSection[]; navOffset?: string }) {
  const visible = sections.filter(hasCustomSectionContent);
  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((section, index) => (
        <section key={`${section.id}-${index}`} id={section.id} className={`section ${index % 2 === 0 ? 'bg-white' : 'bg-off-white'}`} style={{ scrollMarginTop: navOffset }}>
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem', fontWeight: section.boldHeading ? 800 : undefined }}>{section.label}</h2>
              <SectionSubtitle subtitle={section.subtitle} />
            </div>
            <SectionSubtree section={section} navOffset={navOffset} />
          </div>
        </section>
      ))}
    </>
  );
}

// Differentiators detail page — sections with placement:'intro' render
// compactly inline in the page's existing intro column (next to About),
// matching the small accent-bar SectionHeading style the old hardcoded
// Vision/Mission/Objectives blocks used, instead of a full boxed section.
// Excludes Photo Gallery sections — each column here is narrow
// (minmax(240px, 1fr), see .dh-brief-grid), which squeezes a gallery's own
// photo grid down to a single vertical column of thumbnails; those render
// as their own full-width carousel instead (see CustomSectionsGalleries).
export function CustomSectionsIntro({ sections, paginate = true }: { sections: CustomSection[]; paginate?: boolean }) {
  const visible = sections.filter((s) => s.placement === 'intro' && s.contentType !== 'gallery' && hasCustomSectionContent(s));
  if (visible.length === 0) return null;
  return (
    <div className="dh-brief-grid">
      {visible.map((section, index) => (
        <div key={`${section.id}-${index}`} className="dh-brief">
          <div className="dh-brief__label" style={section.boldHeading ? { fontWeight: 900 } : undefined}>
            {section.label}
          </div>
          <SectionSubtitle subtitle={section.subtitle} />
          <div className="dh-brief__body">
            <SectionSubtree section={section} paginate={paginate} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Differentiators detail page — Photo Gallery sections never collapse behind
// the accordion (see CustomSectionsAccordion) and never squeeze into the
// narrow CustomSectionsIntro grid either (see the comment there): each one
// gets its own full-width static horizontal strip (see StaticGalleryStrip),
// positioned between the two — always visible, never vertical.
export function CustomSectionsGalleries({ sections }: { sections: CustomSection[] }) {
  const visible = sections.filter((s) => s.contentType === 'gallery' && hasCustomSectionContent(s));
  if (visible.length === 0) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)', marginTop: 'var(--space-6)' }}>
      {visible.map((section, index) => (
        <div key={`${section.id}-${index}`}>
          <div className="dh-brief__label" style={section.boldHeading ? { fontWeight: 900 } : undefined}>
            {section.label}
          </div>
          <SectionSubtitle subtitle={section.subtitle} />
          <div style={{ marginTop: 'var(--space-3)' }}>
            <StaticGalleryStrip photos={section.galleryPhotos || []} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Groups a run of consecutive contentType:'person' sections together so
// they can render as one expandable panel list instead of each getting its
// own stacked heading+body block — everything else renders one at a time as
// before.
type SectionRun = { type: 'people'; items: CustomSection[] } | { type: 'section'; item: CustomSection };
function groupIntoRuns(sections: CustomSection[]): SectionRun[] {
  const runs: SectionRun[] = [];
  for (const s of sections) {
    if (s.contentType === 'person') {
      const last = runs[runs.length - 1];
      if (last?.type === 'people') last.items.push(s);
      else runs.push({ type: 'people', items: [s] });
    } else {
      runs.push({ type: 'section', item: s });
    }
  }
  return runs;
}

// A sidebar-tab page's own tab content (see CustomTabsPage.tsx) — every
// visible section renders in the same compact style as CustomSectionsIntro,
// unfiltered by `placement` (inside one tab, every section belongs
// together — there's no separate accordion zone the way the intro/
// accordion Differentiators pages have). Consecutive 'person' sections
// (e.g. a team roster) group into an expandable panel list instead — see
// PersonPanelList.
export function CustomSectionsPlain({ sections }: { sections: CustomSection[] }) {
  const visible = sections.filter(hasCustomSectionContent);
  const runs = groupIntoRuns(visible);
  return (
    <>
      {runs.map((run, i) => {
        if (run.type === 'people') {
          return (
            <div key={`people-${run.items[0].id}`} style={{ marginTop: i === 0 ? 0 : 'var(--space-6)' }}>
              <PersonPanelList people={run.items} />
            </div>
          );
        }
        const section = run.item;
        return (
          <div key={`${section.id}-${i}`} className="dh-brief" style={{ marginTop: i === 0 ? 0 : 'var(--space-6)' }}>
            <div className="dh-brief__label" style={section.boldHeading ? { fontWeight: 900 } : undefined}>
              {section.label}
            </div>
            <SectionSubtitle subtitle={section.subtitle} />
            <div className="dh-brief__body">
              <SectionSubtree section={section} />
            </div>
          </div>
        );
      })}
    </>
  );
}

// A run of consecutive 'person' sections (e.g. a team roster) — one row per
// person, name + position as the row label, click to expand that row's bio
// below it. Same single-open-accordion shape/style as CustomSectionsAccordion
// above (reused deliberately, not hover-based — a long bio only affects that
// one row's height, not the whole group, unlike a card grid where uneven bio
// lengths broke the row layout).
function PersonPanelList({ people }: { people: CustomSection[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {people.map((person, i) => {
        const isOpen = openIndex === i;
        const hasBio = !!person.textContent?.trim();
        return (
          <div key={`${person.id}-${i}`}>
            <button
              type="button"
              onClick={() => hasBio && setOpenIndex(isOpen ? null : i)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: isOpen ? 'var(--color-primary)' : 'var(--color-off-white)',
                border: 'none',
                padding: 'var(--space-3) var(--space-5)',
                cursor: hasBio ? 'pointer' : 'default',
                textAlign: 'left',
              }}
            >
              <span style={{ fontWeight: person.boldHeading ? 800 : 700, color: isOpen ? 'var(--color-white)' : 'var(--color-primary)', fontSize: 'var(--text-base)' }}>
                {person.label}{person.personPosition ? `, ${person.personPosition}` : ''}
              </span>
              {hasBio && (
                <span style={{ fontSize: '1.2rem', fontWeight: 700, color: isOpen ? 'var(--color-white)' : 'var(--color-text)', lineHeight: 1 }}>{isOpen ? '−' : '+'}</span>
              )}
            </button>
            {hasBio && (
              <SmoothCollapse open={isOpen}>
                <div style={{ padding: 'var(--space-5)', background: 'var(--color-white)', border: '1px solid var(--color-light-gray)', borderTop: 'none', display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  {person.photo?.imageUrl && (
                    <img loading="lazy"
                      src={person.photo.imageUrl}
                      alt={person.label}
                      style={{ width: 70, height: 70, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1px solid var(--color-light-gray)' }}
                    />
                  )}
                  <div style={{ flex: '1 1 240px', color: 'var(--color-text)', lineHeight: 1.8 }}>
                    <BodyBlocks blocks={parseBodyContent(person.textContent || '')} paragraphStyle={{ margin: 0 }} />
                  </div>
                </div>
              </SmoothCollapse>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Top-level entry point for a tab whose `sectionsDisplay` is 'pills' instead
// of the default 'stacked' (CustomSectionsPlain above) — see PillSwitcher.
export function CustomSectionsPills({ sections }: { sections: CustomSection[] }) {
  const visible = sections.filter(hasCustomSectionContent);
  if (visible.length === 0) return null;
  return <TabsRenderer sections={visible} />;
}

// Differentiators detail page — every section WITHOUT placement:'intro'
// (the default) renders as a single-open collapsible accordion, matching the
// old hardcoded In-charge/Academic Projects/Students Benefited/Outcomes/
// Activities accordions. A Photo Gallery section is excluded here even when
// left at the default placement — it always renders in CustomSectionsIntro
// above instead, never collapsed (see the comment there).
export function CustomSectionsAccordion({ sections, startIndex = 1, paginate = true }: { sections: CustomSection[]; startIndex?: number; paginate?: boolean }) {
  const visible = sections.filter((s) => s.placement !== 'intro' && s.contentType !== 'gallery' && hasCustomSectionContent(s));
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  if (visible.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
      {visible.map((section, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={`${section.id}-${i}`} className={`cs-accordion-item${isOpen ? ' is-open' : ''}`}>
            <button
              type="button"
              className="cs-accordion-trigger"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              aria-expanded={isOpen}
            >
              <span className="cs-accordion-num" aria-hidden="true">{String(i + startIndex).padStart(2, '0')}</span>
              <span className="cs-accordion-title">{section.label}</span>
              <div className="cs-chevron-box">
                <ChevronDown size={18} strokeWidth={2.25} className="cs-accordion-chevron" aria-hidden="true" />
              </div>
            </button>
            <SmoothCollapse open={isOpen}>
              <div className="cs-accordion-body">
                <SectionSubtree section={section} paginate={paginate} />
              </div>
            </SmoothCollapse>
          </div>
        );
      })}
    </div>
  );
}

// Renders a section's own content, then its subsections — recursively, so a
// subsection can itself hold further subsections instead of being limited
// to one contentType. Handles two cases:
//   - stacked (default): each subsection below the previous, its own
//     heading, then its own body+subsections (recursing again).
//   - pills (subSectionsDisplay: 'pills'): subsections render as a
//     horizontal pill switcher — see PillSwitcher — so e.g. a "Training /
//     Research" section's academic-year subsections can be selected one at
//     a time instead of stacking every year on the page at once. A pill's
//     own content can still mix a description with one or more tables by
//     giving IT subsections in turn (PillSwitcher renders the active pill
//     through this same function).
// Exported so a page with its own bespoke section-switcher UI (e.g.
// FacultyProfile.tsx's sticky left nav list, FreshmanEngineering.tsx's About
// HOD tab) can render one admin-picked CustomSection's body — including its
// sub-sections, tables, and pill switcher — without pulling in one of the
// full layout wrappers above (which each impose their own heading/spacing).
export function SectionSubtree({ section, depth = 0, navOffset = DEFAULT_NAV_OFFSET, departmentSlug, categorySlug, paginate = true }: { section: CustomSection; depth?: number; navOffset?: string; departmentSlug?: string; categorySlug?: string; paginate?: boolean }) {
  const body = <CustomSectionBody section={section} departmentSlug={departmentSlug} categorySlug={categorySlug} paginate={paginate} />;
  const visibleSubs = (section.subSections || []).filter(hasCustomSectionContent);
  if (visibleSubs.length === 0) return body;

  if (section.subSectionsDisplay === 'pills') {
    return (
      <div>
        {body}
        <div style={{ marginTop: 'var(--space-5)' }}>
          <TabsRenderer sections={visibleSubs} depth={depth + 1} navOffset={navOffset} departmentSlug={departmentSlug} categorySlug={categorySlug} paginate={paginate} />
        </div>
      </div>
    );
  }

  return (
    <div>
      {body}
      {visibleSubs.map((sub, subIndex) => (
        // id+scrollMarginTop lets a Quick Links entry for this subsection
        // (see toQuickLinkItems in lib/customSections.ts) jump straight to
        // it with a plain anchor — every stacked subsection is always in the
        // DOM, unlike a pill's, which needs TabsRenderer's hash-sync below.
        <div key={`${sub.id}-${subIndex}`} id={sub.id} style={{ marginTop: depth === 0 ? 'var(--space-6)' : 'var(--space-4)', scrollMarginTop: navOffset }}>
          <h4 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-base)', fontWeight: sub.boldHeading ? 800 : 700, color: 'var(--color-primary)', marginBottom: 'var(--space-2)' }}>
            {sub.label}
          </h4>
          <SectionSubtitle subtitle={sub.subtitle} />
          <SectionSubtree section={sub} depth={depth + 1} navOffset={navOffset} departmentSlug={departmentSlug} categorySlug={categorySlug} paginate={paginate} />
        </div>
      ))}
    </div>
  );
}

// Horizontal pill switcher shared by a tab's own top-level sections
// (CustomSectionsPills) and any section's subSections when
// subSectionsDisplay is 'pills' — one pill per section, only the selected
// one's content shown below, rendered through SectionSubtree so further
// nesting (a pill whose own content is itself split into pieces) keeps
// working at any depth.
function TabsRenderer({ sections, depth = 0, navOffset = DEFAULT_NAV_OFFSET, departmentSlug, categorySlug, paginate = true }: { sections: CustomSection[]; depth?: number; navOffset?: string; departmentSlug?: string; categorySlug?: string; paginate?: boolean }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = sections.find((s) => s.id === activeId) ?? sections[0];
  const scrollPendingRef = useRef(false);

  // Deep-linking from Quick Links: a sidebar link may point straight at one
  // of these pills (e.g. "Publications" under "Research & Development").
  // A plain anchor can't reach it — only the active pill's content is ever
  // in the DOM — so on mount and on every same-page hash change we check the
  // hash ourselves, switch to the matching pill, and scroll to it once its
  // content has rendered. Manual pill clicks below don't go through this, so
  // they don't cause an unwanted scroll jump.
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.slice(1);
      const match = sections.find((s) => s.id === hash);
      if (!match) return;
      scrollPendingRef.current = true;
      setActiveId(match.id);
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [sections]);

  useEffect(() => {
    if (!scrollPendingRef.current || !activeId) return;
    scrollPendingRef.current = false;
    document.getElementById(activeId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activeId]);

  if (!active) return null;

  return (
    <div id={active.id} style={{ scrollMarginTop: navOffset }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
        {sections.map((s, sIndex) => {
          const isActive = active.id === s.id;
          return (
            <button
              key={`${s.id}-${sIndex}`}
              type="button"
              onClick={() => setActiveId(s.id)}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: 'var(--radius-full)',
                border: 'none',
                background: isActive ? 'var(--color-primary)' : 'var(--color-off-white)',
                color: isActive ? 'var(--color-white)' : 'var(--color-primary)',
                fontWeight: 700,
                fontSize: 'var(--text-sm)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {s.label}
            </button>
          );
        })}
      </div>
      <div>
        <div className="dh-brief__label" style={active.boldHeading ? { fontWeight: 900 } : undefined}>
          {active.label}
        </div>
        <SectionSubtitle subtitle={active.subtitle} />
        <div style={{ marginTop: 'var(--space-3)' }}>
          <SectionSubtree section={active} depth={depth} navOffset={navOffset} departmentSlug={departmentSlug} categorySlug={categorySlug} paginate={paginate} />
        </div>
      </div>
    </div>
  );
}

// contentType 'gallery' — any number of photos as a grid of normal
// (non-circular) tiles, `object-fit: cover` so each fills its tile properly
// regardless of its own aspect ratio, with a click-to-enlarge lightbox.
// Distinct from CustomSectionBody's single round `photo` below, which is a
// small accent image any OTHER content type can carry alongside it.
// Shared full-screen click-to-enlarge view for a photo set, with prev/next
// when there's more than one — used by both GalleryGrid's tiled grid and
// StaticGalleryStrip's horizontal row below.
function PhotoLightbox({ photos, index, onClose, onNavigate }: {
  photos: CustomSectionPhoto[];
  index: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-6)', cursor: 'zoom-out',
      }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        style={{ position: 'absolute', top: 'var(--space-4)', right: 'var(--space-4)', background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: '50%', width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-white)', cursor: 'pointer' }}
      >
        <X size={20} strokeWidth={2} />
      </button>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onNavigate((index - 1 + photos.length) % photos.length); }}
            aria-label="Previous photo"
            style={{ position: 'absolute', left: 'var(--space-4)', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: '50%', width: 44, height: 44, fontSize: '1.5rem', color: 'var(--color-white)', cursor: 'pointer' }}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onNavigate((index + 1) % photos.length); }}
            aria-label="Next photo"
            style={{ position: 'absolute', right: 'var(--space-4)', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: '50%', width: 44, height: 44, fontSize: '1.5rem', color: 'var(--color-white)', cursor: 'pointer' }}
          >
            ›
          </button>
        </>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)', maxWidth: '100%', maxHeight: '100%' }}>
        <img loading="lazy"
          src={photos[index].imageUrl}
          alt=""
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 'var(--radius-md)', cursor: 'default' }}
        />
        {photos[index].caption && (
          <p onClick={(e) => e.stopPropagation()} style={{ color: 'rgba(255,255,255,0.85)', fontSize: 'var(--text-sm)', textAlign: 'center', cursor: 'default' }}>
            {photos[index].caption}
          </p>
        )}
      </div>
    </div>
  );
}

function GalleryGrid({ photos }: { photos: CustomSectionPhoto[] }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const valid = photos.filter((p) => p.imageUrl);
  if (valid.length === 0) return null;

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
        {valid.map((p, i) => (
          <button
            key={p.imageUrl}
            type="button"
            onClick={() => setLightbox(i)}
            aria-label={`View photo ${i + 1}`}
            style={{
              position: 'relative', padding: 0, border: '1px solid var(--color-light-gray)', borderRadius: 'var(--radius-md)',
              overflow: 'hidden', cursor: 'zoom-in', aspectRatio: '4 / 3', background: 'var(--color-off-white)',
            }}
          >
            <img loading="lazy" src={p.imageUrl} alt={p.caption || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {p.caption && (
              <span
                style={{
                  position: 'absolute', insetInline: 0, bottom: 0, padding: 'var(--space-2)',
                  background: 'linear-gradient(0deg, rgba(0,0,0,0.72), transparent)',
                  color: 'var(--color-white)', fontSize: 'var(--text-xs)', textAlign: 'left',
                }}
              >
                {renderBold(p.caption)}
              </span>
            )}
          </button>
        ))}
      </div>
      {lightbox !== null && (
        <PhotoLightbox photos={valid} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />
      )}
    </>
  );
}

// Differentiators detail page — a Photo Gallery section's photos as a
// static horizontal row (manually scrollable, nothing auto-animating),
// each fixed-width, click to enlarge. Used instead of GalleryGrid's
// wrapping tile grid specifically so it can't collapse into a single
// narrow column the way it did squeezed into CustomSectionsIntro (see the
// comment there) — a continuously auto-scrolling version of this was tried
// first but didn't render reliably, so this stays static on purpose.
function StaticGalleryStrip({ photos }: { photos: CustomSectionPhoto[] }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const valid = photos.filter((p) => p.imageUrl);
  if (valid.length === 0) return null;

  return (
    <>
      <div style={{ display: 'flex', gap: 'var(--space-5)', overflowX: 'auto', padding: 'var(--space-3) var(--space-2) var(--space-4)' }}>
        {valid.map((p, i) => (
          <button
            key={p.imageUrl}
            type="button"
            onClick={() => setLightbox(i)}
            aria-label={`View photo ${i + 1}`}
            className="cs-gallery-frame-btn"
            style={{
              position: 'relative',
              flex: '0 0 250px',
              padding: '8px 8px 12px 8px',
              border: '1.5px solid rgba(201, 151, 58, 0.35)',
              borderRadius: '16px',
              overflow: 'hidden',
              cursor: 'zoom-in',
              background: '#ffffff',
              boxShadow: '0 8px 24px rgba(11, 30, 66, 0.08)',
              transition: 'transform 250ms ease, box-shadow 250ms ease, border-color 250ms ease',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ width: '100%', height: 160, borderRadius: 10, overflow: 'hidden', background: '#f1f5f9' }}>
              <img loading="lazy" src={p.imageUrl} alt={p.caption || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
            {p.caption && (
              <span
                style={{
                  display: 'block',
                  padding: '8px 4px 2px',
                  color: '#334155',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  width: '100%',
                }}
              >
                {renderBold(p.caption)}
              </span>
            )}
          </button>
        ))}
      </div>
      {lightbox !== null && (
        <PhotoLightbox photos={valid} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />
      )}
    </>
  );
}

function CustomSectionBody({ section, departmentSlug, categorySlug, paginate = true }: { section: CustomSection; departmentSlug?: string; categorySlug?: string; paginate?: boolean }) {
  let body: ReactNode = <CustomSectionBodyContent section={section} departmentSlug={departmentSlug} categorySlug={categorySlug} paginate={paginate} />;
  // A section can carry photos alongside whatever its primary contentType
  // is (see CustomSectionEditor.tsx's always-available "Photos" block) —
  // contentType 'gallery' already renders these via the switch above, so
  // only append them again here for every other type, right below that
  // type's own content.
  if (section.contentType !== 'gallery' && (section.galleryPhotos || []).some((p) => p.imageUrl)) {
    body = (
      <>
        {body}
        <div style={{ marginTop: 'var(--space-5)' }}>
          <GalleryGrid photos={section.galleryPhotos || []} />
        </div>
      </>
    );
  }
  if (!section.photo?.imageUrl) return body;
  return (
    <div style={{ display: 'flex', gap: 'var(--space-5)', alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <img loading="lazy"
        src={section.photo.imageUrl}
        alt={section.label}
        style={{ width: 90, height: 90, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1px solid var(--color-light-gray)' }}
      />
      <div style={{ flex: '1 1 260px', minWidth: 0 }}>{body}</div>
    </div>
  );
}

import HorizontalEventsShowcase from '../HorizontalEventsShowcase/HorizontalEventsShowcase';
import { renderBold } from '../../lib/boldText';

function CustomSectionBodyContent({ section, departmentSlug, categorySlug, paginate = true }: { section: CustomSection; departmentSlug?: string; categorySlug?: string; paginate?: boolean }) {
  if (section.contentType === 'text') {
    if (!section.textContent?.trim()) return null;
    return (
      <BodyBlocks
        blocks={parseBodyContent(section.textContent)}
        paragraphStyle={{ color: 'var(--color-text)', lineHeight: 1.8 }}
      />
    );
  }
  if (section.contentType === 'person') {
    if (!section.personPosition?.trim() && !section.textContent?.trim()) return null;
    return (
      <>
        {section.personPosition?.trim() && (
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-accent)', fontWeight: 600, margin: '0 0 var(--space-2)' }}>
            {section.personPosition}
          </p>
        )}
        {section.textContent?.trim() && (
          <BodyBlocks
            blocks={parseBodyContent(section.textContent)}
            paragraphStyle={{ color: 'var(--color-text)', lineHeight: 1.8 }}
          />
        )}
      </>
    );
  }
  if (section.contentType === 'table') {
    return <FlexibleTable sections={parseFlexibleTable(section.tableText || '')} paginate={paginate} />;
  }
  if (section.contentType === 'links') {
    const groups = parseLinkList(section.linksText || '');
    return (
      <>
        {groups.map((group, gi) => (
          <div key={gi} style={{ marginBottom: gi < groups.length - 1 ? 'var(--space-6)' : 0 }}>
            {group.title && (
              <h4 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-2)' }}>
                {group.title}
              </h4>
            )}
            <ul className="annual-reports-list">
              {group.links.map((l, li) => (
                <li key={li}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="annual-reports-link">
                    <Link2 size={14} strokeWidth={2} className="annual-reports-icon" />
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </>
    );
  }
  if (section.contentType === 'list') {
    const items = (section.listText || '').split('\n').map((s) => s.trim()).filter(Boolean);
    return (
      <ul style={{ listStyle: 'none', margin: '0 0 var(--space-5)', padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {items.map((point, i) => {
          const cleanPoint = point.replace(/^([•]\s*|[-*–—]\s+|\d+[.)]\s+)/, '');
          return (
            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
              <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--color-accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span style={{ fontSize: 'var(--text-base)', color: 'var(--color-text)', lineHeight: 1.6 }}>{linkify(cleanPoint)}</span>
            </li>
          );
        })}
      </ul>
    );
  }
  if (section.contentType === 'gallery') {
    return <GalleryGrid photos={section.galleryPhotos || []} />;
  }
  if (section.contentType === 'imageCards') {
    const cards = (section.imageCards || []).filter((c) => c.imageUrl || c.title.trim() || c.description.trim());
    if (cards.length === 0) return null;
    
    if (departmentSlug && categorySlug) {
      return <HorizontalEventsShowcase cards={cards} />;
    }
    
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--space-5)' }}>
        {cards.map((card, ci) => (
          <div key={ci} style={{ border: '1px solid var(--color-light-gray)', borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--color-white)' }}>
            {card.imageUrl && (
              <img loading="lazy" src={card.imageUrl} alt={card.title} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} />
            )}
            <div style={{ padding: 'var(--space-3) var(--space-4)' }}>
              {card.title && (
                <h4 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-primary-dark)', margin: '0 0 var(--space-1)' }}>
                  {card.title}
                </h4>
              )}
              {card.description && (
                <div style={{ color: 'var(--color-text)', lineHeight: 1.6, margin: 0 }}>
                  <BodyBlocks blocks={parseBodyContent(card.description)} paragraphStyle={{ margin: 0 }} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (section.contentType === 'contacts') {
    const contacts = (section.contacts || []).filter((c) => c.role.trim() || c.name.trim() || c.phone.trim() || c.email.trim());
    if (contacts.length === 0) return null;
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 'var(--space-4)' }}>
        {contacts.map((c, ci) => (
          <div key={ci} style={{ border: '1px solid var(--color-light-gray)', borderRadius: 'var(--radius-md)', padding: 'var(--space-4)', background: 'var(--color-white)' }}>
            {c.role && (
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 var(--space-1)' }}>
                {c.role}
              </p>
            )}
            {c.name && (
              <p style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-primary)', margin: '0 0 var(--space-2)' }}>
                {c.name}
              </p>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              {c.phone && (
                <a href={`tel:${c.phone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-text)', fontSize: 'var(--text-sm)' }}>
                  <Phone size={14} strokeWidth={2} /> {c.phone}
                </a>
              )}
              {c.email && (
                <a href={`mailto:${c.email}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-text)', fontSize: 'var(--text-sm)' }}>
                  <Mail size={14} strokeWidth={2} /> {c.email}
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }
  // files
  const files = (section.files || []).filter((f) => f.fileUrl);
  return (
    <ul className="annual-reports-list">
      {files.map((f, fi) => (
        <li key={fi}>
          <a href={f.fileUrl} target="_blank" rel="noopener noreferrer" className="annual-reports-link">
            <FileText size={14} strokeWidth={2} className="annual-reports-icon" />
            {f.label || 'Download'}
          </a>
        </li>
      ))}
    </ul>
  );
}
