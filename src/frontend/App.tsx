import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams
} from 'react-router-dom';
import { Admin } from './Admin';
import { Account } from './Account';
import { api } from './api';
import type { CatalogItem } from './types';

const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER ?? '243995014865';
type HomeImage = {
  src: string;
  alt: string;
  fit: 'cover' | 'contain';
  position?: string;
  bg?: string;
};

const homeImages: HomeImage[] = [
  { src: '/formation-presentiel.jpg', alt: 'Formation professionnelle en présentiel', fit: 'cover', position: 'center 20%' },
  { src: '/master-empire-presentation.JPG', alt: 'Master Empire, centre de formation en technologie et langues', fit: 'contain', position: 'center', bg: '#f4f4f4' },
  { src: '/formation-en-ligne.jpg', alt: 'Formation en ligne Master Empire', fit: 'cover', position: 'center center' },
  { src: '/formation-4367.jpg', alt: 'Master Empire, formation professionnelle', fit: 'cover', position: 'center 22%' },
  { src: '/formation-3140.jpg', alt: 'Cours en ligne Master Empire', fit: 'cover', position: 'center 18%' },
  { src: '/formation-7160.jpg', alt: 'Cours d’anglais avec Master Empire', fit: 'cover', position: 'center 22%' },
  { src: '/formation-7158.jpg', alt: 'Session de formation professionnelle', fit: 'cover', position: 'center 22%' },
  { src: '/formation-7157.jpg', alt: 'Formation pratique avec Master Empire', fit: 'cover', position: 'center 18%' }
];

const languageKeywords = [
  'langue', 'anglais', 'english', 'français', 'francais', 'french',
  'espagnol', 'spanish', 'swahili', 'lingala', 'chinois', 'mandarin',
  'arabe', 'arabic', 'allemand', 'german', 'portugais', 'portuguese',
  'italien', 'italian', 'tshiluba', 'kikongo'
];

function isLanguageFormation(item: CatalogItem): boolean {
  const category = item.category.toLocaleLowerCase('fr');
  if (category.includes('informatique')) return false;
  return languageKeywords.some((keyword) => category.includes(keyword));
}

type PoleKey = 'Langues' | 'Informatique' | 'Services';

const poleDetails: Record<PoleKey, {
  title: string;
  icon: string;
  description: string;
  details: string;
}> = {
  Langues: {
    title: 'Langues',
    icon: 'LG',
    description: 'Développez votre maîtrise des langues pour étudier, travailler et communiquer avec aisance.',
    details: 'Découvrez toutes nos formations en langues et choisissez le programme adapté à votre niveau et à vos objectifs.'
  },
  Informatique: {
    title: 'Informatique',
    icon: 'DEV',
    description: 'Bureautique, développement web, réseaux, analyse de données et plus encore.',
    details: 'Découvrez les formations numériques adaptées à votre niveau, avec des démonstrations, des exercices guidés et des projets concrets.'
  },
  Services: {
    title: 'Services professionnels',
    icon: '✓',
    description: 'Conseil, développement, traduction et accompagnement sur mesure.',
    details: 'Choisissez un service et consultez ses informations détaillées avant de demander un accompagnement personnalisé.'
  }
};

function Header() {
  const [open, setOpen] = useState(false);
  const [accountMenu, setAccountMenu] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    setAccountMenu(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    html.classList.add('drawer-open');
    body.classList.add('drawer-locked');
    body.style.top = `-${scrollY}px`;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      html.classList.remove('drawer-open');
      body.classList.remove('drawer-locked');
      body.style.top = '';
      const previousBehavior = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, scrollY);
      html.style.scrollBehavior = previousBehavior;
    };
  }, [open]);

  useEffect(() => {
    if (!accountMenu) return;
    const onPointerDown = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenu(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenu]);

  return (
    <header className="site-header">
      <div className="container nav-wrap">
        <Link to="/" className="brand" aria-label="Accueil Master Empire — Formations et Services">
          <img className="brand-mark" src="/logo.jpg" alt="" />
          <span className="brand-copy">
            <span className="brand-title"><strong>Master</strong> <span>Empire</span></span>
            <small className="brand-tagline">Formations &amp; Services</small>
          </span>
        </Link>
        <nav className="nav-desktop" aria-label="Navigation principale">
          <NavLink to="/" end className="nav-link">Accueil</NavLink>
          <NavLink to="/formations" className="nav-link">Formations</NavLink>
          <NavLink to="/services" className="nav-link">Services</NavLink>
          <NavLink to="/inscription" className="nav-link nav-cta">S'inscrire</NavLink>
          <div ref={accountMenuRef} className={accountMenu ? 'account-menu open' : 'account-menu'}>
            <button type="button" className="account-menu-trigger" onClick={() => setAccountMenu(!accountMenu)} aria-expanded={accountMenu} aria-haspopup="menu">
              <span aria-hidden="true">👤</span>
              <span>Compte</span>
              <b aria-hidden="true">⌄</b>
            </button>
            <div className="account-menu-panel" role="menu">
              <span>Accès à votre espace</span>
              <Link to="/compte" className="account-menu-item" role="menuitem" onClick={() => setAccountMenu(false)}>
                <b aria-hidden="true">＋</b>
                <div><strong>Créer un compte</strong><small>Rejoignez Master Empire</small></div>
              </Link>
              <Link to="/compte?mode=login" className="account-menu-item" role="menuitem" onClick={() => setAccountMenu(false)}>
                <b aria-hidden="true">→</b>
                <div><strong>J’ai déjà un compte</strong><small>Accéder à mon espace</small></div>
              </Link>
            </div>
          </div>
          <Link to="/admin" className="nav-link nav-admin-link"><img className="admin-avatar" src="/mr-pac.jpg" alt="" /><span>Mr PAC</span></Link>
        </nav>
        <button type="button" className="nav-toggle" onClick={() => setOpen(!open)} aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={open} aria-controls="mobile-nav">
          <span /><span /><span />
        </button>
      </div>
      {typeof document !== 'undefined' && createPortal(
        <>
          <div className={open ? 'menu-overlay open' : 'menu-overlay'} onClick={() => setOpen(false)} aria-hidden="true" />
          <nav id="mobile-nav" className={open ? 'nav open' : 'nav'} aria-label="Navigation mobile" aria-hidden={!open}>
            <div className="drawer-bg-pattern" aria-hidden="true" />
            <div className="drawer-header">
              <div className="drawer-brand-group">
                <img className="drawer-logo" src="/logo.jpg" alt="" />
                <div className="drawer-brand-copy">
                  <div className="drawer-brand"><strong>Master</strong> <span>Empire</span></div>
                  <small className="drawer-subtitle">Formations &amp; Services</small>
                </div>
              </div>
            </div>
            <div className="drawer-body">
              <ul className="drawer-list">
                <li>
                  <button type="button" className="drawer-cta-link" onClick={() => { setOpen(false); setAccountModalOpen(true); }}>
                    <span>Créer un compte</span>
                  </button>
                </li>
                <li>
                  <Link to="/admin" onClick={() => setOpen(false)} className="drawer-admin-link">
                    <img className="admin-avatar" src="/mr-pac.jpg" alt="" /><span>Mr PAC</span><b className="drawer-badge">Admin</b>
                  </Link>
                </li>
              </ul>
            </div>
            <div className="drawer-footer">
              <div className="drawer-footer-line" aria-hidden="true" />
              <p>Apprendre, progresser et réussir avec des compétences concrètes.</p>
            </div>

            {accountModalOpen && (
              <div className="account-modal-overlay" onClick={() => setAccountModalOpen(false)}>
                <div className="account-modal" onClick={(event) => event.stopPropagation()}>
                  <button type="button" className="account-modal-close" onClick={() => setAccountModalOpen(false)} aria-label="Fermer">×</button>
                  <span className="account-modal-category">Accès à votre espace</span>
                  <h2 className="account-modal-title">Créer un compte</h2>
                  <p className="account-modal-description">Choisissez une option pour continuer.</p>
                  <div className="account-modal-actions">
                    <Link to="/compte?mode=login" onClick={() => { setOpen(false); setAccountModalOpen(false); }} className="btn btn-ghost" style={{ width: '100%', textAlign: 'center', marginBottom: 10 }}>
                      <span>J’ai déjà un compte</span>
                    </Link>
                    <Link to="/compte" onClick={() => { setOpen(false); setAccountModalOpen(false); }} className="btn btn-primary" style={{ width: '100%', textAlign: 'center' }}>
                      <span>Créer mon compte</span>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </nav>
        </>,
        document.body
      )}
    </header>
  );
}

function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const time = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const day = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <section className="live-clock" role="timer" aria-label={`Il est ${time}, ${day}`}>
      <div className="container live-clock-content">
        <span className="live-clock-label">Heure locale</span>
        <time className="live-clock-time" dateTime={now.toISOString()}>{time}</time>
        <span className="live-clock-day">{day}</span>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="container footer-grid">
        <div>
          <div className="brand footer-brand">
            <img className="brand-mark" src="/logo.jpg" alt="" />
            <span className="brand-copy">
              <span className="brand-title"><strong>Master</strong> <span>Empire</span></span>
              <small className="brand-tagline">Formations &amp; Services</small>
            </span>
          </div>
          <p>Apprendre, progresser et réussir avec des compétences concrètes.</p>
        </div>
        <div><h3>Navigation</h3><Link to="/formations">Formations</Link><Link to="/services">Services</Link><Link to="/inscription">Inscription</Link></div>
        <div><h3>Contact</h3><a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer">WhatsApp : +243 995014865</a><a href="mailto:eliemubana737@gmail.com">eliemubana737@gmail.com</a></div>
      </div>
      <p className="copyright">© {new Date().getFullYear()} Master Empire. Tous droits réservés.</p>
    </footer>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <LiveClock />
      <main>{children}</main>
      <Footer />
      <a className="whatsapp-float" href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer" aria-label="Contacter Master Empire sur WhatsApp">
        <img src="/whatsapp-contact.jpeg" alt="" /><span>WhatsApp</span>
      </a>
      <a className="gmail-float" href="mailto:eliemubana737@gmail.com" aria-label="Contacter Master Empire par Gmail">
        <img src="/gmail-contact.png" alt="" /><span>Gmail</span>
      </a>
    </>
  );
}

function Home() {
  const [homeImageIndex, setHomeImageIndex] = useState(() =>
    Math.floor(Math.random() * homeImages.length)
  );
  const [showNextStep, setShowNextStep] = useState(false);
  const [selectedPole, setSelectedPole] = useState<PoleKey | null>(null);
  const [formations, setFormations] = useState<CatalogItem[]>([]);
  const [services, setServices] = useState<CatalogItem[]>([]);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    const interval = window.setInterval(() => {
      setHomeImageIndex((current) =>
        (current + 1 + Math.floor(Math.random() * (homeImages.length - 1))) % homeImages.length
      );
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    Promise.all([
      api<CatalogItem[]>('/api/catalog?type=formation'),
      api<CatalogItem[]>('/api/catalog?type=service')
    ])
      .then(([formationItems, serviceItems]) => {
        setFormations(formationItems);
        setServices(serviceItems);
      })
      .catch((caught) => setCatalogError(caught instanceof Error ? caught.message : 'Chargement impossible.'));
  }, []);

  const poleItems = useMemo(() => {
    if (selectedPole === 'Langues') {
      return formations.filter(isLanguageFormation);
    }
    if (selectedPole === 'Informatique') {
      return formations.filter((item) => item.category === 'Informatique');
    }
    return services;
  }, [selectedPole, formations, services]);

  return (
    <>
      <section className="hero">
        <div className="hero-glow" />
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">Welcome to Master Empire</span>
            <h1>Des compétences utiles pour avancer concrètement.</h1>
            <p>Formations pratiques en langues, informatique et accompagnement professionnel, avec des horaires flexibles.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" to="/inscription">S'inscrire maintenant</Link>
              <Link className="btn btn-ghost" to="/formations">Voir les formations</Link>
            </div>
          </div>
          <div className="hero-card modern-showcase">
            <div className="hero-photo" aria-roledescription="carrousel" aria-label="Galerie Master Empire">
              {homeImages.map((image, index) => (
                <div
                  key={image.src}
                  className={`hero-slide${index === homeImageIndex ? ' active' : ''}${image.fit === 'contain' ? ' is-contain' : ''}`}
                  style={image.bg ? { backgroundColor: image.bg } : undefined}
                  aria-hidden={index !== homeImageIndex}
                >
                  <img
                    src={image.src}
                    alt={index === homeImageIndex ? image.alt : ''}
                    style={{
                      objectFit: image.fit,
                      objectPosition: image.position ?? 'center'
                    }}
                  />
                </div>
              ))}
              <div className="photo-scrim" aria-hidden="true" />
              <div className="photo-dots" aria-label="Choisir une photo">
                {homeImages.map((image, index) => (
                  <button
                    key={image.src}
                    type="button"
                    className={index === homeImageIndex ? 'active' : ''}
                    onClick={() => setHomeImageIndex(index)}
                    aria-label={`Afficher la photo ${index + 1}`}
                    aria-pressed={index === homeImageIndex}
                  />
                ))}
              </div>
            </div>
            <button type="button" className="showcase-content" onClick={() => setShowNextStep(true)} aria-label="Découvrir les compétences et résultats">
              <span>Votre prochaine étape</span>
              <h2>Compétences utiles.<br />Résultats concrets.</h2>
              <div className="mini-cards"><div><b>03</b><small>Pôles d'expertise</small></div><div><b>+1</b><small>Projet pratique</small></div></div>
              <small className="showcase-hint">Cliquer pour découvrir →</small>
            </button>
          </div>
        </div>
      </section>

      {showNextStep && (
        <div className="modal-backdrop next-step-backdrop" onMouseDown={() => setShowNextStep(false)}>
          <section className="next-step-modal" role="dialog" aria-modal="true" aria-labelledby="next-step-title" onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowNextStep(false)} aria-label="Fermer">×</button>
            <div className="modal-accent" />
            <span className="modal-category">Votre prochaine étape</span>
            <h2 id="next-step-title">Des compétences utiles pour obtenir des résultats concrets</h2>
            <p>Chez Master Empire, chaque parcours est pensé pour vous faire progresser rapidement avec des exercices pratiques et un accompagnement humain.</p>
            <div className="next-step-actions">
              <Link className="btn btn-primary" to="/formations">Voir les formations</Link>
              <Link className="btn btn-ghost dark" to="/services">Découvrir les services</Link>
            </div>
          </section>
        </div>
      )}
      <section className="section">
        <div className="container">
          <div className="section-heading"><span>Nos expertises</span><h2>Choisissez votre parcours</h2></div>
          <div className="pole-grid">
            {(Object.keys(poleDetails) as PoleKey[]).map((pole) => (
              <button
                type="button"
                key={pole}
                className="pole-card pole-card-button"
                onClick={() => setSelectedPole(pole)}
                aria-haspopup="dialog"
                aria-label={`Ouvrir les détails de ${poleDetails[pole].title}`}
              >
                <span className="icon">{poleDetails[pole].icon}</span>
                <h3>{poleDetails[pole].title}</h3>
                <p>{poleDetails[pole].description}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {selectedPole && (
        <ExpertiseModal
          pole={selectedPole}
          items={poleItems}
          error={catalogError}
          onClose={() => setSelectedPole(null)}
        />
      )}
      <section className="cta-band">
        <div className="container cta-band-inner">
          <div className="cta-band-copy">
            <span className="cta-band-eyebrow">Passez à l’action</span>
            <h2>Prêt à passer au niveau supérieur ?</h2>
            <p>Inscrivez-vous en quelques instants et démarrez votre parcours avec Master Empire.</p>
          </div>
          <Link className="btn btn-primary cta-band-btn" to="/inscription">Commencer mon inscription</Link>
        </div>
      </section>
    </>
  );
}

function ExpertiseModal({
  pole,
  items,
  error,
  onClose
}: {
  pole: PoleKey;
  items: CatalogItem[];
  error: string;
  onClose: () => void;
}) {
  const [activeItem, setActiveItem] = useState<CatalogItem | null>(null);
  const details = poleDetails[pole];
  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' })),
    [items]
  );

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="formation-modal expertise-modal" role="dialog" aria-modal="true" aria-labelledby="expertise-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Fermer la fenêtre" autoFocus>×</button>
        <div className="modal-accent" />
        <div className="expertise-modal-header">
          <span className="modal-category">{activeItem ? details.title : 'Choisissez une offre'}</span>
          <h2 id="expertise-modal-title">{activeItem ? activeItem.title : details.title}</h2>
          <p className="modal-description">{activeItem ? activeItem.short_description : details.details}</p>
        </div>

        {activeItem ? (
          <div className="expertise-detail-body">
            <button type="button" className="expertise-back" onClick={() => setActiveItem(null)}>← Retour à la liste</button>
            <div className="modal-details">
              <span><b>Niveau</b>{activeItem.level ?? 'Tous niveaux'}</span>
              {activeItem.duration && <span><b>Durée</b>{activeItem.duration}</span>}
              <span><b>Prix</b>{activeItem.price ?? 'Sur devis'}</span>
            </div>
            <div className="modal-full-description"><h3>Description complète</h3><p>{activeItem.details}</p></div>
            <Link className="btn btn-primary modal-offer-cta" to={`/inscription?type=${activeItem.type}&id=${activeItem.id}&title=${encodeURIComponent(activeItem.title)}`}>Choisir cette offre</Link>
          </div>
        ) : (
          <div className="expertise-list-wrap">
            {error && <div className="alert error">{error}</div>}
            {!error && sortedItems.length === 0 && <p className="empty expertise-empty">Aucune offre disponible pour le moment.</p>}
            {!error && sortedItems.length > 0 && (
              <div className="expertise-list">
                {sortedItems.map((item, index) => (
                  <button type="button" key={item.id} onClick={() => setActiveItem(item)}>
                    <span className="expertise-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="expertise-item-copy"><b>{item.title}</b><small>{item.short_description}</small></span>
                    <span className="expertise-arrow" aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function CatalogTable({ items, onSelect }: { items: CatalogItem[]; onSelect: (item: CatalogItem) => void }) {
  return (
    <div className="catalog-table-wrap">
      <table className="catalog-table responsive-table">
        <thead><tr><th>Service</th><th>Catégorie</th><th>Niveau</th><th>Durée</th><th>Prix</th><th>Action</th></tr></thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td data-label="Service" className="cell-primary"><button type="button" className="catalog-title-button" onClick={() => onSelect(item)}>{item.title}</button><small>{item.short_description}</small></td>
              <td data-label="Catégorie">{item.category}</td>
              <td data-label="Niveau">{item.level ?? 'Tous niveaux'}</td>
              <td data-label="Durée">{item.duration ?? 'À discuter'}</td>
              <td data-label="Prix">{item.price ?? 'Sur devis'}</td>
              <td data-label="Action" className="cell-actions"><Link className="btn btn-primary" to={`/inscription?type=${item.type}&id=${item.id}&title=${encodeURIComponent(item.title)}`}>Choisir</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DetailModal({ item, onClose }: { item: CatalogItem; onClose: () => void }) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="formation-modal" role="dialog" aria-modal="true" aria-labelledby="formation-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Fermer la fenêtre" autoFocus>×</button>
        <div className="modal-accent" />
        <span className="modal-category">{item.category}</span>
        <h2 id="formation-modal-title">{item.title}</h2>
        <p className="modal-description">{item.short_description}</p>
        <div className="modal-details">
          <span><b>Niveau</b>{item.level ?? 'Tous niveaux'}</span>
          {item.duration && <span><b>Durée</b>{item.duration}</span>}
          <span><b>Prix</b>{item.price ?? 'Sur devis'}</span>
        </div>
        <div className="modal-full-description"><h3>Description complète</h3><p>{item.details}</p></div>
        <Link className="btn btn-primary" to={`/inscription?type=${item.type}&id=${item.id}&title=${encodeURIComponent(item.title)}`}>Choisir cette offre</Link>
      </section>
    </div>
  );
}

function CatalogPage() {
  const [params] = useSearchParams();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [category, setCategory] = useState('Tous');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<CatalogItem | null>(null);

  useEffect(() => {
    api<CatalogItem[]>('/api/catalog?type=formation')
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Chargement impossible.'));
  }, []);

  useEffect(() => {
    const requested = params.get('category');
    if (requested) setCategory(requested);
  }, [params]);

  const categories = useMemo(() => {
    const available = new Set(items.map((item) => item.category));
    const preferred = [
      { key: 'Tous', label: 'Toutes les formations' },
      { key: 'Anglais', label: 'Anglais' },
      { key: 'Informatique', label: 'Informatique' },
      { key: 'Autres formations', label: 'Autres' }
    ];
    const extras = Array.from(available)
      .filter((name) => !preferred.some((option) => option.key === name))
      .sort((a, b) => a.localeCompare(b, 'fr'))
      .map((name) => ({ key: name, label: name }));
    return [...preferred.filter((option) => option.key === 'Tous' || available.has(option.key)), ...extras];
  }, [items]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('fr');
    return items
      .filter((item) => category === 'Tous' || item.category === category)
      .filter((item) => !query || `${item.title} ${item.short_description} ${item.category}`.toLocaleLowerCase('fr').includes(query))
      .sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' }));
  }, [items, category, search]);

  return (
    <section className="page-section formation-page">
      <div className="container">
        <div className="page-heading"><span>Catalogue</span><h1>Choisissez votre formation</h1><p>Filtrez par catégorie, puis cliquez sur une formation numérotée pour afficher tous ses détails.</p></div>
        <div className="filter-bar">
          <div className="category-tabs">
            {categories.map((option) => (
              <button type="button" key={option.key} className={category === option.key ? 'active' : ''} onClick={() => setCategory(option.key)}>
                {option.label}
              </button>
            ))}
          </div>
          <input type="search" placeholder="Rechercher une formation…" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {error && <div className="alert error">{error}</div>}
        {!error && filtered.length === 0 && <p className="empty">Aucune formation ne correspond à votre recherche.</p>}
        {!error && filtered.length > 0 && (
          <div className="formation-numbered-list">
            {filtered.map((item, index) => (
              <button type="button" key={item.id} onClick={() => setSelected(item)}>
                <span className="formation-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="formation-list-content">
                  <span className="formation-category">{item.category}</span>
                  <b>{item.title}</b>
                  <small>{item.short_description}</small>
                </span>
                <span className="formation-arrow">→</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {selected && <DetailModal item={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

function ServicesPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<CatalogItem | null>(null);

  useEffect(() => {
    api<CatalogItem[]>('/api/catalog?type=service')
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Chargement impossible.'));
  }, []);

  const sorted = useMemo(
    () => [...items].sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' })),
    [items]
  );

  return (
    <section className="page-section services-page">
      <div className="container">
        <div className="page-heading"><span>Services</span><h1>Des solutions adaptées à vos besoins</h1><p>Cliquez sur un titre pour consulter les détails du service.</p></div>
        {error && <div className="alert error">{error}</div>}
        {!error && sorted.length === 0 && <p className="empty">Aucun service disponible pour le moment.</p>}
        {!error && sorted.length > 0 && <CatalogTable items={sorted} onSelect={setSelected} />}
      </div>
      {selected && <DetailModal item={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

type RegistrationResult = {
  fullName: string;
  itemTitle: string;
  phone: string;
  schedule: string;
  whatsappNotification: 'sent' | 'failed';
};

function RegistrationPage() {
  const [params] = useSearchParams();
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [type, setType] = useState<'formation' | 'service'>(
    params.get('type') === 'service' ? 'service' : 'formation'
  );
  const [itemId, setItemId] = useState(params.get('id') ?? '');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<RegistrationResult | null>(null);

  useEffect(() => {
    api<CatalogItem[]>(`/api/catalog?type=${type}`)
      .then(setCatalog)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Chargement impossible.'));
  }, [type]);

  const selectedItem = catalog.find((item) => String(item.id) === itemId);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setStatus('loading');
    const form = new FormData(event.currentTarget);
    const itemTitle = selectedItem?.title ?? String(form.get('itemTitle'));
    const payload = {
      fullName: String(form.get('fullName')),
      phone: String(form.get('phone')),
      email: String(form.get('email') ?? '').trim(),
      itemType: type,
      itemId: itemId ? Number(itemId) : null,
      itemTitle,
      currentLevel: type === 'formation' ? String(form.get('currentLevel')) : 'Non applicable',
      preferredSchedule: String(form.get('preferredSchedule'))
    };

    try {
      const response = await api<{ whatsappNotification: 'sent' | 'failed' }>('/api/registrations', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setResult({
        fullName: payload.fullName,
        itemTitle,
        phone: payload.phone,
        schedule: payload.preferredSchedule,
        whatsappNotification: response.whatsappNotification
      });
      setStatus('success');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Erreur lors de l’inscription.');
      setStatus('idle');
    }
  }

  const whatsappMessage = result
    ? `Bonjour Master Empire, je viens de m'inscrire.\nNom : ${result.fullName}\nChoix : ${result.itemTitle}\nTéléphone : ${result.phone}\nCréneau : ${result.schedule}`
    : '';

  return (
    <section className="page-section registration-page">
      <div className="container registration-grid">
        <aside><span>Inscription rapide</span><h1>Votre prochaine étape commence ici.</h1><p>Remplissez le formulaire. Notre équipe vous contacte pour confirmer les détails.</p></aside>
        <div className="form-card">
          {status === 'success' ? (
            <div className="success">
              <div className="success-icon">✓</div><h2>Inscription enregistrée !</h2>
              <p>Merci {result?.fullName}. Votre demande pour <strong>{result?.itemTitle}</strong> a bien été reçue.</p>
              <a className="btn btn-whatsapp" href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`} target="_blank" rel="noreferrer">Confirmez-nous sur WhatsApp</a>
              <div className="form-row" style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 10 }}>
                <button className="btn btn-ghost dark" type="button" onClick={() => setStatus('idle')}>Faire une nouvelle inscription</button>
                <Link className="btn btn-ghost dark" to="/">Retour à l'accueil</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div className="form-heading"><h2>Votre inscription</h2><p>Les champs marqués * sont obligatoires.</p></div>
              {error && <div className="alert error">{error}</div>}
              <label>Nom complet *<input name="fullName" required minLength={2} /></label>
              <div className="form-row">
                <label>Numéro WhatsApp *<input name="phone" required minLength={8} /></label>
                <label>Adresse e-mail <small>(facultatif)</small><input name="email" type="email" /></label>
              </div>
              <div className="form-row">
                <label>Je souhaite *
                  <select value={type} onChange={(event) => { setType(event.target.value as 'formation' | 'service'); setItemId(''); }}>
                    <option value="formation">Une formation</option><option value="service">Un service</option>
                  </select>
                </label>
                <label>Choix précis *
                  <select required value={itemId} onChange={(event) => setItemId(event.target.value)}>
                    <option value="">Sélectionnez…</option>
                    {catalog.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                  </select>
                </label>
              </div>
              {!itemId && <label>Autre choix / précision *<input name="itemTitle" required minLength={2} /></label>}
              {type === 'formation' ? (
                <div className="form-row">
                  <label>Niveau actuel *<select name="currentLevel" required><option value="">Sélectionnez…</option><option>Je veux commencer depuis le début</option><option>Débutant</option><option>Intermédiaire</option><option>Avancé</option></select></label>
                  <label>Créneau souhaité *<select name="preferredSchedule" required><option value="">Sélectionnez…</option><option>Matin</option><option>Après-midi</option><option>Soir</option><option>Week-end</option><option>À discuter</option></select></label>
                </div>
              ) : (
                <label>Créneau souhaité *<select name="preferredSchedule" required><option value="">Sélectionnez…</option><option>Matin</option><option>Après-midi</option><option>Soir</option><option>Week-end</option><option>À discuter</option></select></label>
              )}
              <button className="btn btn-primary submit" disabled={status === 'loading'}>{status === 'loading' ? 'Enregistrement…' : 'Valider mon inscription'}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function NotFound() {
  const navigate = useNavigate();
  useEffect(() => {
    const timer = window.setTimeout(() => navigate('/'), 2500);
    return () => window.clearTimeout(timer);
  }, [navigate]);
  return <section className="page-section"><div className="container empty"><h1>Page introuvable</h1><p>Vous allez être redirigé vers l'accueil.</p></div></section>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<Admin />} />
      <Route path="/compte" element={<Layout><Account /></Layout>} />
      <Route path="*" element={
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/formations" element={<CatalogPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/inscription" element={<RegistrationPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      } />
    </Routes>
  );
}
