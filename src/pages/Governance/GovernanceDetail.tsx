import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Trophy, Landmark } from 'lucide-react';
import { useOrderedCollection } from '../../hooks/useCollection';
import RouteFallback from '../../components/RouteFallback/RouteFallback';
import PageUnderDevelopment from '../PageUnderDevelopment/PageUnderDevelopment';
import { usePageBanners } from '../../hooks/usePageBanners';
import { resolveContentIcon } from '../../lib/contentIcons';
import { fetchPriorityAttr } from '../../lib/domAttrs';
import SmoothImage from '../../components/SmoothImage/SmoothImage';
import { parseStructuredTable } from '../../lib/structuredTable';
import { parseAboutContent } from '../../lib/aboutContent';
import { DEFAULT_IQAC_INTRO, DEFAULT_IQAC_ABOUT } from './iqacAboutDefault';
import { DEFAULT_QUALITY_PARAMETERS_INTRO } from './qualityParametersDefault';
import QualityParametersSection from './QualityParametersSection';
import InternalQACellSection from './InternalQACellSection';
import PoliciesListSection from '../PoliciesProcedures/PoliciesListSection';
import AnnualReportsSection from './AnnualReportsSection';
import NirfReportsSection from './NirfReportsSection';
import NbaDataSection from './NbaDataSection';
import type { GovernanceItemDoc } from '../Admin/sections/GovernanceItemsAdmin';
import { renderBold } from '../../lib/boldText';
import { CustomSectionsIntro, CustomSectionsGalleries, CustomSectionsAccordion, SectionSubtree } from '../../components/CustomSectionsRenderer/CustomSectionsRenderer';
import { hasCustomSectionContent, type CustomSection } from '../../lib/customSections';
import '../detail-layout.css';

const DEFAULT_INTRO_BY_SLUG: Record<string, string> = {
  'about-iqac': DEFAULT_IQAC_INTRO,
  'quality-parameters': DEFAULT_QUALITY_PARAMETERS_INTRO,
};
const DEFAULT_ABOUT_BY_SLUG: Record<string, string> = {
  'about-iqac': DEFAULT_IQAC_ABOUT,
};

const SUPPRESS_ABOUT_SLUGS = new Set(['quality-parameters', 'annual-reports']);
const SUPPRESS_HIGHLIGHTS_SLUGS = new Set(['quality-parameters', 'iqac-committee', 'annual-reports']);
const SUPPRESS_OUTCOMES_SLUGS = new Set(['quality-parameters', 'annual-reports']);

const PLAIN_GOV_SLUGS = new Set([
  'board-of-management',
  'academic-council',
  'idp',
  'planning-and-monitoring-board',
  'planning-monitoring-board',
  'planning-and-monitoring-committee',
  'planning-monitoring-committee',
  'board-of-studies',
  'finance-committee',
]);

const IQAC_COMMITTEE_SIDEBAR_ITEMS: { label: string; path: string }[] = [
  { label: 'College Academic Committee', path: '/governance/college-academic-committee' },
  { label: 'Internal Quality Assurance Cell', path: '/governance/internal-quality-assurance-cell' },
  { label: 'Acad. & Admin. Audit Committee', path: '/governance/academic-administrative-audit' },
  { label: 'Freshmen Committee', path: '/governance/freshmen-committee' },
  { label: 'Infrastructure Management', path: '/governance/infrastructure-management' },
  { label: 'Faculty Grievance Redressal', path: '/governance/faculty-grievance' },
  { label: 'Student Grievance Redressal', path: '/governance/student-grievance' },
  { label: 'Central Purchase Committee', path: '/governance/central-purchase' },
  { label: 'Counselling & Monitoring', path: '/governance/counselling-monitoring' },
  { label: 'Anti-Ragging Committee', path: '/governance/anti-ragging' },
  { label: 'Internal Committee (POSH)', path: '/governance/internal-committee' },
  { label: 'SC/ST Cell', path: '/governance/sc-st-cell' },
  { label: 'R&D Committee', path: '/governance/rd-committee' },
];
const IQAC_COMMITTEE_SIDEBAR_ACTIVE_PATH = '/governance/internal-quality-assurance-cell';

interface FacultyDoc {
  id: string;
  name: string;
  designation: string;
  department: string;
}

const BOS_DEPARTMENT_MAP: Record<string, string> = {
  'Computer Science & Engineering': 'CSE',
  'CSE [Cyber Security]': 'Cyber Security',
  'CSE [Artificial Intelligence & Data Science]': 'AI&DS',
  'CSE [Artificial Intelligence & Machine Learning]': 'AI&ML',
  'Information Technology': 'IT',
  'Electronics & Communication Engineering': 'ECE',
  'Electrical & Electronics Engineering': 'EEE',
  'Civil Engineering': 'Civil',
  'Mechanical Engineering': 'Mechanical',
  'Master of Business Administration (MBA)': 'MBA',
};

const DUMMY_GOV_ITEMS: Record<string, { title: string; category: 'governance' | 'committees' | 'iqac' }> = {
  'idp': { title: 'Institutional Development Plan', category: 'governance' },
  'governing-body': { title: 'Governing Body', category: 'governance' },
  'academic-council': { title: 'Academic Council', category: 'governance' },
  'board-of-studies': { title: 'Board of Studies', category: 'governance' },
  'finance-committee': { title: 'Finance Committee', category: 'governance' },
  'college-academic-committee': { title: 'College Academic Committee', category: 'committees' },
  'academic-administrative-audit': { title: 'Acad. & Admin. Audit Committee', category: 'committees' },
  'freshmen-committee': { title: 'Freshmen Committee', category: 'committees' },
  'infrastructure-management': { title: 'Infrastructure Management', category: 'committees' },
  'faculty-grievance': { title: 'Faculty Grievance Redressal', category: 'committees' },
  'student-grievance': { title: 'Student Grievance Redressal', category: 'committees' },
  'central-purchase': { title: 'Central Purchase Committee', category: 'committees' },
  'anti-ragging': { title: 'Anti-Ragging Committee', category: 'committees' },
  'internal-committee': { title: 'Internal Committee (POSH)', category: 'committees' },
  'sc-st-cell': { title: 'SC/ST Cell', category: 'committees' },
  'rd-committee': { title: 'R&D Committee', category: 'committees' },
  'about-iqac': { title: 'About IQAC', category: 'iqac' },
  'iqac-worksystem': { title: 'IQAC Worksystem', category: 'iqac' },
  'quality-parameters': { title: 'Quality Parameters', category: 'iqac' },
  'iqac-committee': { title: 'IQAC Committee', category: 'iqac' },
  'policies-procedures': { title: 'Policies & Procedures', category: 'iqac' },
};

export default function GovernanceDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { docs: govDocs, loading: govLoading } = useOrderedCollection<GovernanceItemDoc>('governanceItems', 'order');
  const foundItem = govDocs.find((i) => i.slug === slug) ?? null;

  const defaultMeta = slug ? DUMMY_GOV_ITEMS[slug] : null;
  const fallbackTitle = defaultMeta?.title || (slug || '')
    .split('-')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
  const fallbackCategory = defaultMeta?.category || 'governance';

  const fallbackItem: GovernanceItemDoc = {
    id: slug || 'governance-item',
    slug: slug || 'governance-item',
    title: fallbackTitle,
    category: fallbackCategory,
    icon: 'Landmark',
    desc: `Overview and details regarding ${fallbackTitle} at Vishnu Women's University.`,
    intro: `Vishnu Women's University maintains standard policies, procedures, and statutory guidelines for ${fallbackTitle}.`,
    about: '',
    highlights: [],
    outcomes: [],
    tableText: '',
    heroImage: '',
    heroStoragePath: '',
    order: 99,
  };

  const item = foundItem || (govLoading ? null : fallbackItem);

  const { docs: faculty } = useOrderedCollection<FacultyDoc>('faculty', 'name');
  const { slides: heroSlides } = usePageBanners('governance-detail');
  const heroImage = slug === 'idp' || item?.slug === 'idp' ? '' : (item?.heroImage || heroSlides[0]?.imageUrl);

  useEffect(() => {
    if (item) document.title = `${item.title} | Vishnu Women's University`;
  }, [item]);

  if (!item) {
    if (govLoading) {
      return <RouteFallback />;
    }
    const niceTitle = (slug || '')
      .split('-')
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ');
    return <PageUnderDevelopment pageTitle={niceTitle} parent={{ label: 'Governance', path: '/governance' }} />;
  }

  const intro = item.intro || DEFAULT_INTRO_BY_SLUG[item.slug] || '';
  const about = SUPPRESS_ABOUT_SLUGS.has(item.slug) ? '' : item.about || DEFAULT_ABOUT_BY_SLUG[item.slug] || '';
  const aboutBlocks = parseAboutContent(about);
  const highlights = SUPPRESS_HIGHLIGHTS_SLUGS.has(item.slug) ? [] : item.highlights || [];

  const customSections = item.customSections || [];
  const blockSections = [
    item.description,
    item.vision,
    item.mission,
    item.objectives,
  ].filter((b): b is CustomSection => !!b && hasCustomSectionContent(b));

  const parsedTable = parseStructuredTable(item.tableText);
  const tableSections = item.slug === 'board-of-studies'
    ? parsedTable.map((section) => {
      const dept = BOS_DEPARTMENT_MAP[section.title];
      const deptFaculty = dept ? faculty.filter((f) => f.department === dept) : [];
      if (deptFaculty.length === 0) return section;

      const staticRows = section.rows.filter((r) => !r.name.toLowerCase().startsWith('faculty member'));
      const facultyRows = deptFaculty.map((f) => ({ name: f.name, role: f.designation, notes: '' }));
      return { ...section, rows: [...staticRows, ...facultyRows] };
    })
    : parsedTable;

  const categoryLabel =
    item.category === 'governance' ? 'Governance'
      : item.category === 'committees' ? 'Committees'
        : 'IQAC';

  const normalizedTitle = item.title.trim().toLowerCase().replace(/\s*&\s*/g, ' and ');
  const isPlainGovPage =
    item.category === 'committees' ||
    item.category === 'iqac' ||
    PLAIN_GOV_SLUGS.has(item.slug) ||
    normalizedTitle === 'planning and monitoring board' ||
    normalizedTitle === 'planning and monitoring committee';

  return (
    <main className="page-wrapper">
      {/* Hero */}
      <section className="dept-hero-section">
        <div className="container">
          <div className="dept-hero-card">
            {heroImage && (
              <img
                src={heroImage}
                alt={item.title}
                className="dept-hero-bg-img"
                loading="eager"
                decoding="sync"
                {...fetchPriorityAttr('high')}
              />
            )}
            <div className="dept-hero-overlay" />
            <div className="dept-hero-content">
              <div className="breadcrumb animate-fade-in" style={{ marginBottom: '0.8rem' }}>
                <Link to="/" className="breadcrumb-item">Home</Link>
                <span className="breadcrumb-sep">›</span>
                <Link to="/governance" className="breadcrumb-item">Governance</Link>
                <span className="breadcrumb-sep">›</span>
                <span className="breadcrumb-item active">{item.title}</span>
              </div>
              <div className="animate-fade-in-up" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#C9973A', color: '#0B1E42', fontSize: 'var(--text-xs)', fontWeight: 800, padding: '0.35rem 0.9rem', borderRadius: '9999px', marginBottom: '0.8rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                {(() => { const Icon = resolveContentIcon(item.icon) || Landmark; return <Icon size={14} />; })()} {categoryLabel}
              </div>
              <h1 className="dept-hero-title">{item.title}</h1>
              {intro && (
                <p className="dept-hero-subtitle">{intro.slice(0, 160)}{intro.length > 160 ? '...' : ''}</p>
              )}
              <div className="dept-hero-cta">
                <Link to="/apply-now" className="btn-hero-gold">Apply Now</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Overview */}
      <section className="section bg-white">
        <div className="container">
          <div className={highlights.length > 0 || item.slug === 'iqac-committee' ? 'detail-grid' : ''}>
            <div>
              <h2 className="section-title" style={{ fontSize: '1.75rem', ...(isPlainGovPage ? { textAlign: 'center' } : {}) }}>
                {isPlainGovPage || item.title.toLowerCase().startsWith('about ') ? item.title : `About ${item.title}`}
              </h2>
              {intro && (
                <p style={{ fontSize: 'var(--text-lg)', color: 'var(--color-text)', lineHeight: 1.75, marginBottom: 'var(--space-5)' }}>
                  {renderBold(intro)}
                </p>
              )}

              {/* Block sections (Description, Vision, Mission, Objectives) */}
              {blockSections.map((block) => (
                <div key={block.id} style={{ marginBottom: 'var(--space-6)' }}>
                  <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-3)' }}>
                    {block.label}
                  </h3>
                  <SectionSubtree section={block} paginate={false} />
                </div>
              ))}

              {aboutBlocks.map((block, bi) => {
                if (block.type === 'heading') {
                  return (
                    <h3 key={bi} style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-3)' }}>
                      {renderBold(block.text)}
                    </h3>
                  );
                }
                if (block.type === 'list') {
                  return (
                    <ul key={bi} style={{ listStyle: 'none', padding: 0, margin: '0 0 var(--space-4) 0', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                      {block.items.map((line, li) => {
                        const colonIndex = line.indexOf(':');
                        const label = colonIndex > -1 ? line.slice(0, colonIndex).trim() : '';
                        const rest = colonIndex > -1 ? line.slice(colonIndex + 1).trim() : line;
                        return (
                          <li key={li} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
                            <span style={{ width: 20, height: 20, borderRadius: '50%', background: 'var(--color-accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 3 }}>
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            </span>
                            <span style={{ fontSize: 'var(--text-base)', color: 'var(--color-text-light)', lineHeight: 1.75 }}>
                              {label && <strong style={{ color: 'var(--color-primary)' }}>{label}: </strong>}
                              {rest}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  );
                }
                return (
                  <p key={bi} style={{ fontSize: 'var(--text-base)', color: 'var(--color-text-light)', lineHeight: 1.75, marginBottom: 'var(--space-4)' }}>
                    {renderBold(block.text)}
                  </p>
                );
              })}
              {!intro && aboutBlocks.length === 0 && blockSections.length === 0 && (
                <p style={{ fontSize: 'var(--text-lg)', color: 'var(--color-text)', lineHeight: 1.75 }}>
                  {renderBold(item.desc)}
                </p>
              )}

              {/* Differentiators-style Custom Sections (Intro & Accordion & Galleries) */}
              {customSections.length > 0 && (
                <div style={{ marginTop: 'var(--space-8)' }}>
                  <CustomSectionsIntro sections={customSections} paginate={false} />
                  <CustomSectionsGalleries sections={customSections} />
                  {isPlainGovPage ? (
                    customSections
                      .filter((s) => s.placement !== 'intro' && s.contentType !== 'gallery' && hasCustomSectionContent(s))
                      .map((s, i) => <SectionSubtree key={`${s.id}-${i}`} section={s} paginate={false} />)
                  ) : (
                    <CustomSectionsAccordion sections={customSections.filter((s) => s.placement !== 'intro' && s.contentType !== 'gallery')} paginate={false} />
                  )}
                </div>
              )}
            </div>

            {(item.slug === 'iqac-committee' || highlights.length > 0) && (
              <div className="detail-sidebar">
                <div style={{ position: 'sticky', top: '110px', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
                  {item.slug === 'iqac-committee' && (
                    <nav className="gov-sidenav" aria-label="Statutory committees">
                      <span className="gov-sidenav-label">Committees</span>
                      <ul>
                        {IQAC_COMMITTEE_SIDEBAR_ITEMS.map((navItem) => (
                          <li key={navItem.path}>
                            <Link
                              to={navItem.path}
                              className={`gov-sidenav-link${navItem.path === IQAC_COMMITTEE_SIDEBAR_ACTIVE_PATH ? ' active' : ''}`}
                            >
                              {navItem.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </nav>
                  )}
                  {highlights.length > 0 && (
                    <div style={{ background: 'var(--color-off-white)', border: '1.5px solid var(--color-light-gray)', borderRadius: 'var(--radius-md)', padding: 'var(--space-6)' }}>
                      <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-4)' }}>
                        Key Highlights
                      </h3>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                        {highlights.map((h) => (
                          <li key={h} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
                            <span style={{ width: 20, height: 20, borderRadius: '50%', background: 'var(--color-accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            </span>
                            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text)', lineHeight: 1.5 }}>{renderBold(h)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* IQAC Worksystem */}
      {item.slug === 'iqac-worksystem' && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>IQAC Work System Framework</h2>
            </div>
            <div
              style={{
                background: 'var(--color-white)',
                border: '1.5px solid var(--color-light-gray)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-4)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <SmoothImage
                src="/images/iqac-worksystem-framework.jpg"
                alt="VWU IQAC Work System Framework: stakeholder inputs and institutional pillars feed a Plan, Do, Analyse, Improve cycle alongside the Institutional Development Plan enablers, driving Quality Parameters through departments, IQAC review, and Governing Body approval."
                style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 'var(--radius-sm)' }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Quality Parameters */}
      {item.slug === 'quality-parameters' && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>{item.title}</h2>
            </div>
            <QualityParametersSection />
          </div>
        </section>
      )}

      {/* Policies & Procedures */}
      {item.slug === 'policies-procedures' && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>Institutional Policies</h2>
            </div>
            <PoliciesListSection />
          </div>
        </section>
      )}

      {/* Annual Reports & Reforms */}
      {item.slug === 'annual-reports' && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>{item.title}</h2>
            </div>
            <AnnualReportsSection />
          </div>
        </section>
      )}

      {/* MHRD NIRF Reports */}
      {item.slug === 'nirf-reports' && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>{item.title}</h2>
            </div>
            <NirfReportsSection />
          </div>
        </section>
      )}

      {/* NBA Data */}
      {item.slug === 'nba-data' && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>{item.title}</h2>
            </div>
            <NbaDataSection />
          </div>
        </section>
      )}

      {/* Internal Quality Assurance Cell */}
      {item.slug === 'internal-quality-assurance-cell' && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>{item.title}</h2>
            </div>
            <InternalQACellSection />
          </div>
        </section>
      )}

      {/* Members Table(s) */}
      {item.slug !== 'internal-quality-assurance-cell' && tableSections.length > 0 && tableSections.some((s) => s.rows.length > 0) && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>
                {tableSections.length > 1 ? 'Department Boards of Studies'
                  : item.slug === 'iqac-committee' ? 'Committee Composition' : 'Members & Composition'}
              </h2>
            </div>
            {tableSections.map((section, si) => (
              <div key={section.title || si} style={{ marginBottom: 'var(--space-10)' }}>
                {section.title && (
                  <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-3)' }}>
                    {section.title}
                  </h3>
                )}
                <div role="region" aria-label={section.title || 'Members table'} tabIndex={0} style={{ overflow: 'auto', overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                    <caption style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}>{section.title || 'Members table'}</caption>
                    <thead>
                      <tr style={{ background: 'var(--color-primary)' }}>
                        <th scope="col" style={{ padding: 'var(--space-3) var(--space-4)', textAlign: 'left', color: 'var(--color-white)', fontWeight: 700, whiteSpace: 'nowrap', position: 'sticky', top: 0, zIndex: 1, background: 'var(--color-primary)' }}>Name</th>
                        <th scope="col" style={{ padding: 'var(--space-3) var(--space-4)', textAlign: 'left', color: 'var(--color-white)', fontWeight: 700, whiteSpace: 'nowrap', position: 'sticky', top: 0, zIndex: 1, background: 'var(--color-primary)' }}>Role</th>
                        {section.rows.some((r) => r.notes) && (
                          <th scope="col" style={{ padding: 'var(--space-3) var(--space-4)', textAlign: 'left', color: 'var(--color-white)', fontWeight: 700, whiteSpace: 'nowrap', position: 'sticky', top: 0, zIndex: 1, background: 'var(--color-primary)' }}>Notes</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {section.rows.map((row, i) => (
                        <tr key={i} style={{ background: i % 2 === 0 ? 'var(--color-white)' : 'var(--color-off-white)', borderBottom: '1px solid var(--color-light-gray)' }}>
                          <td style={{ padding: 'var(--space-3) var(--space-4)', color: 'var(--color-text)', lineHeight: 1.5 }}>{row.name}</td>
                          <td style={{ padding: 'var(--space-3) var(--space-4)', color: 'var(--color-text)', lineHeight: 1.5 }}>{row.role}</td>
                          {section.rows.some((r) => r.notes) && (
                            <td style={{ padding: 'var(--space-3) var(--space-4)', color: 'var(--color-text)', lineHeight: 1.5 }}>{renderBold(row.notes)}</td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Outcomes */}
      {item.outcomes && item.outcomes.length > 0 && !SUPPRESS_OUTCOMES_SLUGS.has(item.slug) && (
        <section className="section bg-off-white">
          <div className="container">
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <h2 className="section-title" style={{ fontSize: '1.75rem' }}>Outcomes & Achievements</h2>
            </div>
            <div className="card-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))', gap: 'var(--space-4)' }}>
              {item.outcomes.map((o) => (
                <div key={o}
                  style={{ background: 'var(--color-white)', border: '1.5px solid var(--color-light-gray)', borderRadius: 'var(--radius-md)', padding: 'var(--space-5)', display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start' }}>
                  <Trophy size={20} strokeWidth={1.75} style={{ flexShrink: 0, color: 'var(--color-accent)' }} />
                  <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text)', lineHeight: 1.6 }}>{renderBold(o)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section style={{ background: 'var(--color-primary)', padding: 'var(--space-14) 0' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <div>
            <h2 style={{ color: 'var(--color-white)', marginBottom: 'var(--space-4)' }}>
              Explore More Governance Resources
            </h2>
            <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/governance" className="btn btn-accent">Back to Governance</Link>
              <Link to="/about" className="btn btn-secondary">About VWU</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
