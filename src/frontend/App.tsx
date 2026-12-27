import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api';
import type { CatalogItem, Registration } from './types';

const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER ?? '243995014865';
const websiteUrl = import.meta.env.VITE_WEBSITE_URL ?? 'https://master-empire.vercel.app';

function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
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

  return (
    <header className="site-header">
      <div className="container nav-wrap">
        <Link to="/" className="brand" aria-label="Accueil Master Empire — Enregistrement des clients">
          <div className="brand-logo-wrap" style={{ position: 'relative', display: 'inline-block' }}>
            <img className="brand-mark" src="/logo.jpg" alt="" />
            <svg className="santa-hat-brand" viewBox="0 0 64 64" aria-hidden="true" style={{ position: 'absolute', top: '-14px', right: '-12px', width: '32px', height: '32px', transform: 'rotate(15deg)', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))', zIndex: 5 }}>
              {/* Pompon */}
              <circle cx="50" cy="14" r="6" fill="#ffffff" />
              {/* Fourrure repliée */}
              <path d="M22 42c6-4 18-5 26-2 3 1 4 4 1 7s-6 3-10 3c-8 0-14-3-17-8z" fill="#ffffff" />
              {/* Corps rouge du bonnet */}
              <path d="M24 42C21 34 26 22 44 14c2-1 4 2 2 4-12 7-18 16-22 24z" fill="#dc2626" />
            </svg>
          </div>
          <span className="brand-copy">
            <span className="brand-title"><strong>Master</strong> <span>Empire</span></span>
            <small className="brand-tagline">Enregistrement &amp; Facturation</small>
          </span>
        </Link>
        <nav className="nav-desktop" aria-label="Navigation principale">
          <NavLink to="/" end className="nav-link">Accueil</NavLink>
          <NavLink to="/formations" className="nav-link">Formations</NavLink>
          <NavLink to="/services" className="nav-link">Services</NavLink>
          <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="nav-link nav-site-link">
            <span>🌐</span> Site Web
          </a>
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
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <img className="drawer-logo" src="/logo.jpg" alt="" />
                  <svg viewBox="0 0 64 64" aria-hidden="true" style={{ position: 'absolute', top: '-12px', right: '-10px', width: '28px', height: '28px', transform: 'rotate(15deg)', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))', zIndex: 5 }}>
                    <circle cx="50" cy="14" r="6" fill="#ffffff" />
                    <path d="M22 42c6-4 18-5 26-2 3 1 4 4 1 7s-6 3-10 3c-8 0-14-3-17-8z" fill="#ffffff" />
                    <path d="M24 42C21 34 26 22 44 14c2-1 4 2 2 4-12 7-18 16-22 24z" fill="#dc2626" />
                  </svg>
                </div>
                <div className="drawer-brand-copy">
                  <div className="drawer-brand"><strong>Master</strong> <span>Empire</span></div>
                  <small className="drawer-subtitle">Formations &amp; Services</small>
                </div>
              </div>
              <button type="button" className="drawer-close" onClick={() => setOpen(false)} aria-label="Fermer le menu">×</button>
            </div>
            <div className="drawer-body">
              <div className="drawer-section-label">Menu</div>
              <ul className="drawer-list">
                <li><NavLink to="/" end onClick={() => setOpen(false)}><span>Accueil</span></NavLink></li>
                <li><NavLink to="/formations" onClick={() => setOpen(false)}><span>Formations</span></NavLink></li>
                <li><NavLink to="/services" onClick={() => setOpen(false)}><span>Services</span></NavLink></li>
                <li><a href={websiteUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}><span>🌐 Voir le site Web</span></a></li>
              </ul>
            </div>
            <div className="drawer-footer">
              <div className="drawer-footer-line" aria-hidden="true" />
              <p>Enregistrement des clients — Master Empire</p>
            </div>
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
              <small className="brand-tagline">Enregistrement &amp; Facturation</small>
            </span>
          </div>
          <p>Application d'enregistrement des clients — fonctionne hors ligne avec base de données locale.</p>
        </div>
        <div><h3>Navigation</h3><Link to="/">Accueil</Link><Link to="/formations">Formations</Link><Link to="/services">Services</Link><a href={websiteUrl} target="_blank" rel="noreferrer">Site Web (Vercel)</a></div>
        <div><h3>Contact</h3><a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer">WhatsApp : +243 995014865</a><a href="mailto:eliemubana737@gmail.com">eliemubana737@gmail.com</a></div>
      </div>
      <p className="copyright">© 2027 Master Empire. Tous droits réservés.</p>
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
    </>
  );
}

function Home() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCatalog = catalog.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      (item.short_description && item.short_description.toLowerCase().includes(q)) ||
      item.type.toLowerCase().includes(q) ||
      (item.price && item.price.toLowerCase().includes(q))
    );
  });

  useEffect(() => {
    Promise.all([
      api<CatalogItem[]>('/api/catalog?type=formation'),
      api<CatalogItem[]>('/api/catalog?type=service'),
      api<Registration[]>('/api/registrations/recent')
    ])
      .then(([formations, services, recent]) => {
        setCatalog([...formations, ...services]);
        setRegistrations(recent as Registration[]);
        setLoading(false);
      })
      .catch((caught) => {
        setError(caught instanceof Error ? caught.message : 'Chargement impossible.');
        setLoading(false);
      });
  }, []);

  return (
    <section className="home-page">
      <section className="hero-register">
        <div className="container hero-register-inner">
          <div className="hero-register-copy">
            <span className="eyebrow">Bienvenue chez Master Empire</span>
            <h1>Enregistrez un nouveau client</h1>
            <p>Enregistrez les souscriptions aux formations et services directement depuis cette application, même sans connexion Internet.</p>
          </div>
          <div className="hero-register-visual">
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <img src="/logo.jpg" alt="Master Empire" className="hero-logo" />
              <svg viewBox="0 0 64 64" aria-hidden="true" style={{ position: 'absolute', top: '-16px', right: '-14px', width: '48px', height: '48px', transform: 'rotate(15deg)', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))', zIndex: 5 }}>
                <circle cx="50" cy="14" r="6" fill="#ffffff" />
                <path d="M22 42c6-4 18-5 26-2 3 1 4 4 1 7s-6 3-10 3c-8 0-14-3-17-8z" fill="#ffffff" />
                <path d="M24 42C21 34 26 22 44 14c2-1 4 2 2 4-12 7-18 16-22 24z" fill="#dc2626" />
              </svg>
            </div>
            <div className="hero-stats">
              <div className="stat"><b>{registrations.length}</b><span>Inscrits</span></div>
              <div className="stat"><b>{catalog.length}</b><span>Offres</span></div>
            </div>
          </div>
        </div>
      </section>

      {error && <div className="alert error">{error}</div>}

      <section className="container register-section">
        <div className="register-card">
          <h2>Nouvelle inscription</h2>
          <p className="subtitle">Remplissez les coordonnées du client et les détails du paiement.</p>
          <ClientRegistrationForm catalog={catalog} onSuccess={(reg) => {
            setRegistrations([reg, ...registrations]);
          }} />
        </div>

        <div className="recent-card">
          <h2>Inscriptions récentes</h2>
          <p className="subtitle">Base de données locale — accessible hors ligne.</p>
          {loading ? (
            <p>Chargement…</p>
          ) : registrations.length === 0 ? (
            <p>Aucune inscription pour le moment.</p>
          ) : (
            <div className="registrations-list">
              {registrations.map((reg) => (
                <div key={reg.id} className="registration-item">
                  <div className="reg-info">
                    <b>{reg.full_name}</b>
                    <span>{reg.item_title}</span>
                    <small>{reg.phone} · {reg.email || '—'}</small>
                  </div>
                  <div className="reg-payment">
                    <span className={`badge badge-${reg.payment_status}`}>{reg.payment_status}</span>
                    <div className="reg-amounts">
                      <small>Total: {reg.total_amount}</small><br />
                      <small>Payé: {reg.amount_paid}</small><br />
                      <small>Reste: {reg.amount_remaining}</small>
                    </div>
                  </div>
                  <div className="reg-actions">
                    {!reg.invoice_number && (
                      <button className="btn btn-primary btn-sm" onClick={() => generateInvoice(reg.id)}>
                        Générer facture
                      </button>
                    )}
                    {reg.invoice_number && (
                      <span className="badge badge-complet">Facture {reg.invoice_number}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="container catalog-section">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
          <h2>Catalogue des formations et services</h2>
          <p className="subtitle" style={{ margin: 0 }}>Recherchez une formation ou un mot clé, puis sélectionnez une offre pour pré-remplir le formulaire.</p>
          <div style={{ position: 'relative', marginTop: '10px', maxWidth: '500px', width: '100%' }}>
            <input
              type="search"
              placeholder="🔍 Rechercher une formation (ex: Anglais, Informatique, Marketing, Gestion…)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                fontSize: '15px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                background: 'var(--white)',
                color: 'var(--navy)',
                outline: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  fontSize: '18px',
                  cursor: 'pointer',
                  color: 'var(--muted)'
                }}
                title="Effacer la recherche"
              >
                ✕
              </button>
            )}
          </div>
          {searchQuery && (
            <small style={{ color: 'var(--blue)', fontWeight: 600 }}>
              {filteredCatalog.length} résultat{filteredCatalog.length > 1 ? 's' : ''} trouvé{filteredCatalog.length > 1 ? 's' : ''} pour "{searchQuery}"
            </small>
          )}
        </div>

        <div className="catalog-grid">
          {filteredCatalog.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', padding: '30px', textAlign: 'center', background: 'var(--white)', borderRadius: '16px', border: '1px solid var(--border)' }}>
              <p style={{ margin: '0 0 8px', fontWeight: 600, color: 'var(--navy)' }}>Aucune formation ou service ne correspond à votre recherche.</p>
              <small style={{ color: 'var(--muted)' }}>Essayez un autre mot-clé (ex: Langues, bureautique, web…).</small>
            </div>
          ) : (
            filteredCatalog.map((item) => (
              <div 
                key={item.id} 
                className="catalog-card"
                style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
                onClick={() => {
                  setType(item.type);
                  setItemId(String(item.id));
                  window.scrollTo({ top: 400, behavior: 'smooth' });
                }}
                title="Cliquer pour pré-remplir le formulaire d'inscription"
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="catalog-tag">{item.type === 'formation' ? 'Formation' : 'Service'}</span>
                  <span style={{ fontSize: '12px', color: 'var(--blue)', fontWeight: 600 }}>Sélectionner ➔</span>
                </div>
                <b>{item.title}</b>
                <small>{item.short_description}</small>
                <span className="catalog-price">{item.price ?? 'Sur devis'}</span>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="container site-link-section">
        <div className="site-link-card">
          <h2>Consulter l'évolution sur le site Web</h2>
          <p>Accédez à votre site hébergé sur Vercel pour voir l'évolution détaillée des souscriptions.</p>
          <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-large">
            🌐 Ouvrir le site Web
          </a>
          <small className="site-note">Une connexion Internet est requise pour accéder au site Web.</small>
        </div>
      </section>
    </section>
  );
}

function generateInvoice(registrationId: number) {
  fetch('/api/invoices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ registrationId })
  })
    .then((r) => r.json())
    .then((data) => {
      if (data.invoiceNumber) {
        alert(`Facture générée : ${data.invoiceNumber}`);
        window.location.reload();
      } else {
        alert('Erreur lors de la génération de la facture.');
      }
    })
    .catch(() => alert('Erreur lors de la génération de la facture.'));
}

function ClientRegistrationForm({ catalog, onSuccess }: { catalog: CatalogItem[]; onSuccess: (reg: Registration) => void }) {
  const [type, setType] = useState<'formation' | 'service'>('formation');
  const [itemId, setItemId] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [error, setError] = useState('');

  const selectedItem = catalog.find((item) => String(item.id) === itemId);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setStatus('loading');
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get('fullName'));
    const phone = String(form.get('phone'));
    const email = String(form.get('email') ?? '').trim();
    const itemTitle = selectedItem?.title ?? String(form.get('itemTitle'));
    const totalAmount = String(form.get('totalAmount'));
    const amountPaid = String(form.get('amountPaid'));

    const payload = {
      fullName,
      phone,
      email,
      itemType: type,
      itemId: itemId ? Number(itemId) : null,
      itemTitle,
      currentLevel: type === 'formation' ? String(form.get('currentLevel')) : 'Non précisé',
      preferredSchedule: String(form.get('preferredSchedule')),
      totalAmount,
      amountPaid,
      paymentStatus: 'impayé'
    };

    try {
      const response = await api<Registration>('/api/registrations', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setStatus('success');
      onSuccess(response as unknown as Registration);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Erreur lors de l\'enregistrement.');
      setStatus('idle');
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="form-heading">
        <h3>Informations client</h3>
        <p>Les champs marqués * sont obligatoires.</p>
      </div>
      {error && <div className="alert error">{error}</div>}
      <label>Nom complet *<input name="fullName" required minLength={2} /></label>
      <div className="form-row">
        <label>Téléphone *<input name="phone" required minLength={8} /></label>
        <label>E-mail <small>(facultatif)</small><input name="email" type="email" /></label>
      </div>
      <div className="form-row">
        <label>Type *<select value={type} onChange={(e) => { setType(e.target.value as 'formation' | 'service'); setItemId(''); }}>
          <option value="formation">Formation</option>
          <option value="service">Service</option>
        </select></label>
        <label>Offre *<select required value={itemId} onChange={(e) => setItemId(e.target.value)}>
          <option value="">Sélectionnez…</option>
          {catalog.map((item) => <option key={item.id} value={String(item.id)}>{item.title}</option>)}
        </select></label>
      </div>
      {!itemId && <label>Précision de l'offre *<input name="itemTitle" required minLength={2} /></label>}
      {type === 'formation' ? (
        <div className="form-row">
          <label>Niveau actuel <select name="currentLevel"><option value="">Débutant</option><option>Intermédiaire</option><option>Avancé</option></select></label>
          <label>Créneau souhaité <select name="preferredSchedule"><option value="">Matin</option><option>Après-midi</option><option>Soir</option><option>Week-end</option></select></label>
        </div>
      ) : (
        <label>Créneau souhaité <select name="preferredSchedule"><option value="">Matin</option><option>Après-midi</option><option>Soir</option><option>Week-end</option></select></label>
      )}
      <div className="form-row payment-row">
        <label>Montant total (€) *<input name="totalAmount" type="number" step="0.01" min="0" required /></label>
        <label>Montant payé/acompte (€) *<input name="amountPaid" type="number" step="0.01" min="0" required /></label>
      </div>
      <button className="btn btn-primary btn-full" disabled={status === 'loading'}>
        {status === 'loading' ? 'Enregistrement…' : 'Enregistrer le client'}
      </button>
    </form>
  );
}

function CatalogPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<CatalogItem[]>('/api/catalog')
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Chargement impossible.'));
  }, []);

  return (
    <section className="page-section catalog-page">
      <div className="container">
        <div className="page-heading"><span>Catalogue</span><h1>Formations et Services</h1><p>Découvrez toutes nos offres disponibles.</p></div>
        {error && <div className="alert error">{error}</div>}
        <div className="catalog-table-wrap">
          <table className="responsive-table">
            <thead><tr><th>Offre</th><th>Type</th><th>Catégorie</th><th>Prix</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.type === 'formation' ? 'Formation' : 'Service'}</td>
                  <td>{item.category}</td>
                  <td>{item.price ?? 'Sur devis'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function ServicesPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<CatalogItem[]>('/api/catalog?type=service')
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Chargement impossible.'));
  }, []);

  return (
    <section className="page-section services-page">
      <div className="container">
        <div className="page-heading"><span>Services</span><h1>Nos Services</h1><p>Accompagnement personnalisé pour vos projets.</p></div>
        {error && <div className="alert error">{error}</div>}
        <div className="catalog-table-wrap">
          <table className="responsive-table">
            <thead><tr><th>Service</th><th>Catégorie</th><th>Détails</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.category}</td>
                  <td>{item.short_description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function NotFound() {
  return <section className="page-section"><div className="container empty"><h1>Page introuvable</h1><p>Utilisez le menu pour naviguer.</p></div></section>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><Home /></Layout>} />
      <Route path="/formations" element={<Layout><CatalogPage /></Layout>} />
      <Route path="/services" element={<Layout><ServicesPage /></Layout>} />
      <Route path="*" element={<Layout><NotFound /></Layout>} />
    </Routes>
  );
}