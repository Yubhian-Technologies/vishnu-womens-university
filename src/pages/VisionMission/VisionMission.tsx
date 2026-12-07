import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Check } from 'lucide-react';
import './VisionMission.css';
import '../About/About.css';
import PageHero from '../../components/PageHero/PageHero';
import PhotoGrid from '../../components/PhotoGrid/PhotoGrid';
import { useContentBlocks } from '../../hooks/useContentBlocks';
import { useSitePhotos, useSectionHasPhotos } from '../../hooks/useSitePhotos';
import { PHOTO_NEEDED_PLACEHOLDER } from '../../lib/photoPlaceholder';
import { resolveContentIcon } from '../../lib/contentIcons';
import { renderBold } from '../../lib/boldText';
import { useDocument } from '../../hooks/useDocument';
import {
  DEFAULT_VISION_MISSION_CONTENT,
  DEFAULT_MISSION_POINTS,
  DEFAULT_GOALS,
  VISION_MISSION_CONTENT_COLLECTION,
  VISION_MISSION_CONTENT_DOC_ID,
  type VisionMissionContentDoc,
} from '../Admin/sections/VisionMissionContentAdmin';

const defaultInspirationPhotos = [
  // Slots 0-4: "Our Values in Action" PhotoGrid gallery
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Students collaborating', caption: 'Collaboration' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Research and innovation', caption: 'Research & Innovation' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Green campus environment', caption: 'Green Campus' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Sports and wellness', caption: 'Sports & Wellness' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Smart classrooms', caption: 'Smart Classrooms' },
  // Slot 5: standalone "Quality Policy" section image below
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'VWU quality education', caption: '' },
];

const defaultCoreValuesPhotos = [
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Empowering Women in Tech', caption: '' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Tech Innovation', caption: '' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Global Standards', caption: '' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Research Excellence', caption: '' },
  { src: PHOTO_NEEDED_PLACEHOLDER, alt: 'Social Responsibility', caption: '' },
];

function splitMissionPoint(point: { title: string; desc?: string }): { heading: string; desc: string } {
  const desc = point.desc?.trim() || '';
  if (desc) return { heading: point.title.trim(), desc };
  const raw = point.title.trim();
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0 && colonIdx < raw.length - 1) {
    return { heading: raw.slice(0, colonIdx + 1).trim(), desc: raw.slice(colonIdx + 1).trim() };
  }
  return { heading: '', desc: raw };
}

export default function VisionMission() {
  const { data: remoteContent } = useDocument<VisionMissionContentDoc>(VISION_MISSION_CONTENT_COLLECTION, VISION_MISSION_CONTENT_DOC_ID);
  const content = { ...DEFAULT_VISION_MISSION_CONTENT, ...remoteContent };
  const missionPoints = useContentBlocks('vision-mission', 'missionPoints');
  const goals = useContentBlocks('vision-mission', 'goals');
  const values = useContentBlocks('vision-mission', 'values');
  const displayMissionPoints = missionPoints.length > 0 ? missionPoints : DEFAULT_MISSION_POINTS;
  const displayGoals = goals.length > 0 ? goals : DEFAULT_GOALS;
  const visionMissionPhotos = useSitePhotos('vision-mission', 'main', defaultInspirationPhotos);
  const inspirationPhotos = visionMissionPhotos.slice(0, 5);
  const qualityPolicyImg = visionMissionPhotos[5];
  const coreValuesPhotos = useSitePhotos('vision-mission', 'core-values', defaultCoreValuesPhotos);
  const hasCoreValuesPhotos = useSectionHasPhotos('vision-mission', 'core-values');

  useEffect(() => {
    document.title = 'Vision & Mission | VWU';
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            setTimeout(() => el.classList.add('revealed'), parseInt(el.dataset.delay || '0'));
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll('.reveal, .reveal-left, .reveal-right').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="page-wrapper">
      {/* Hero */}
      <PageHero
        page="vision-mission"
        defaultTitle="Vision & Mission"
        defaultSubtitle="The principles, purpose, and commitments that inform every decision and action at Vishnu Womens University."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Discover', to: '/' }, { label: 'Vision & Mission' }]}
        hideCta={true}
      />

      {/* Vision */}
      <section className="section bg-white">
        <div className="container">
          <div className="vm-section reveal">
            <div className="vm-label">
              <span className="vm-bar" />
              <h2>Vision</h2>
            </div>
            <div className="vm-content">
              <div className="vm-vision-box">
                <span className="vm-quote-icon">❝</span>
                <p>{renderBold(content.visionStatement)}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="section bg-off-white">
        <div className="container">
          <div className="vm-section reveal">
            <div className="vm-label">
              <span className="vm-bar" />
              <h2>Mission</h2>
            </div>
            <div className="vm-content">
              {content.missionIntro?.trim() && (
                <p className="vm-mission-intro">{renderBold(content.missionIntro)}</p>
              )}
              <div className="vm-mission-table-wrap">
                <table className="vm-mission-table">
                  <tbody>
                    {displayMissionPoints.map((point) => {
                      const { heading, desc } = splitMissionPoint(point);
                      return (
                        <tr key={point.id}>
                          {heading ? (
                            <>
                              <th scope="row" className="vm-mission-table-heading">{heading}</th>
                              <td className="vm-mission-table-desc">{renderBold(desc)}</td>
                            </>
                          ) : (
                            <td colSpan={2} className="vm-mission-table-desc">{renderBold(desc)}</td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Goals */}
      <section className="section bg-white">
        <div className="container">
          <div className="vm-section reveal">
            <div className="vm-label">
              <span className="vm-bar" />
              <h2>Goals</h2>
            </div>
            <div className="vm-content">
              <ol className="vm-mission-list">
                {displayGoals.map((goal, i) => (
                  <li key={goal.id} className="vm-mission-item">
                    <span className="vm-mission-num">{i + 1}.</span>
                    <p>{renderBold(goal.title)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section bg-off-white">
        <div className="container">
          <div className="reveal" style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}>
            <h2 className="section-title">{content.valuesHeading}</h2>
            <p className="section-desc" style={{ margin: '0 auto' }}>
              {content.valuesDesc}
            </p>
          </div>
          <div className="vm-values-grid">
            {values.map((v) => {
              const Icon = resolveContentIcon(v.icon) || Trophy;
              return (
                <div key={v.id} className="vm-value-card">
                  <div className="vm-value-icon"><Icon size={24} strokeWidth={1.8} /></div>
                  <h3>{v.title}</h3>
                  <p>{renderBold(v.desc)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Campus Photos */}
      <section className="section bg-white">
        <div className="container">
          <PhotoGrid
            images={inspirationPhotos}
            label="Our Values in Action"
            title={content.galleryTitle}
            subtitle={content.gallerySubtitle}
            highlights={content.galleryHighlights.filter(Boolean)}
            columns={2}
            layout="side-text"
            showGalleryLink={false}
          />
        </div>
      </section>

      {/* Our Core Values — hidden until real photos are added */}
      {hasCoreValuesPhotos && (
        <section className="section bg-off-white">
          <div className="container">
            <PhotoGrid
              images={coreValuesPhotos}
              label="Our Core Values"
              title="What VWU Stands For"
              columns={3}
              layout="default"
            />
          </div>
        </section>
      )}

      {/* Quality Policy */}
      <section className="section" style={{ background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%)' }}>
        <div className="container">
          <div className="mobile-stack-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-12)', alignItems: 'center' }}>
            <div className="reveal-left">
              <span style={{ display: 'block', fontFamily: 'var(--font-sans)', fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--color-accent)', marginBottom: 'var(--space-3)' }}>
                {content.qualityEyebrow}
              </span>
              <h2 style={{ color: 'var(--color-white)', marginBottom: 'var(--space-4)' }}>{content.qualityHeading}</h2>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 'var(--text-base)', lineHeight: 1.75, marginBottom: 'var(--space-6)' }}>
                {content.qualityParagraph}
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {content.qualityItems.map((item) => (
                  <li key={item.title} style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start' }}>
                    <Check size={17} strokeWidth={2.5} style={{ color: 'var(--color-accent)', flexShrink: 0, marginTop: 4 }} />
                    <div>
                      <p style={{ color: 'var(--color-white)', fontSize: 'var(--text-sm)', fontWeight: 700, margin: 0 }}>{item.title}</p>
                      <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 'var(--text-sm)', lineHeight: 1.65, margin: '2px 0 0' }}>{renderBold(item.desc)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            {qualityPolicyImg && (
              <div className="sves-image-wrapper reveal-right">
                <img loading="lazy"
                  src={qualityPolicyImg.src}
                  alt={qualityPolicyImg.alt}
                  style={{ width: '100%', height: '400px', objectFit: 'cover' }}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: 'var(--color-primary)', padding: 'var(--space-20) 0' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <div className="reveal">
            <h2 style={{ color: 'var(--color-white)', fontSize: 'clamp(1.75rem, 4vw, 2.75rem)', marginBottom: 'var(--space-4)' }}>
              {content.ctaHeading}
            </h2>
            <div style={{ maxWidth: 720, margin: '0 auto var(--space-8)' }}>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 'var(--text-lg)', marginBottom: 'var(--space-4)' }}>
                {content.ctaParagraph}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/about" className="btn btn-accent btn-lg">{content.ctaButtonLabel}</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
