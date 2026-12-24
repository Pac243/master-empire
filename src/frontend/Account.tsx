import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from './api';

type AccountUser = {
  id: number;
  fullName: string;
  phone: string;
  email: string;
};

type AccountRegistration = {
  id: number;
  item_type: 'formation' | 'service';
  item_title: string;
  current_level: string;
  preferred_schedule: string;
  status: 'nouveau' | 'contacté' | 'confirmé' | 'annulé';
  created_at: string;
};

type AccountResponse = {
  authenticated: true;
  user: AccountUser;
};

type ChatMessage = {
  id: number;
  sender: 'user' | 'admin';
  message: string;
  file_url?: string;
  created_at: string;
};

type Announcement = {
  id: number;
  title: string;
  message: string;
  kind: 'nouvelle' | 'offre' | 'formation' | 'urgent';
  created_at: string;
  is_read: number;
};

type CommunityGroup = {
  id: number;
  title: string;
  description: string;
  item_title: string | null;
  created_at: string;
  member_count: number;
};

type GroupMessage = {
  id: number;
  sender_type: 'user' | 'admin';
  message: string;
  created_at: string;
  user_name: string | null;
};

type AccountPanel = 'important' | 'requests' | 'chat';

export function Account() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [mode, setMode] = useState<'login' | 'signup'>(
    params.get('mode') === 'login' ? 'login' : 'signup'
  );
  const [registrations, setRegistrations] = useState<AccountRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatFileDraft, setChatFileDraft] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState({ messages: 0, announcements: 0 });
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);
  const [activePanel, setActivePanel] = useState<AccountPanel | null>(null);
  const [groupDraft, setGroupDraft] = useState('');
  const notificationRef = useRef<HTMLDivElement>(null);

  async function loadAccount() {
    try {
      const response = await api<AccountResponse>('/api/account/me');
      setUser(response.user);
      const history = await api<AccountRegistration[]>('/api/account/registrations');
      setRegistrations(history);
      const [updates, communityGroups, unread] = await Promise.all([
        api<Announcement[]>('/api/account/announcements'),
        api<CommunityGroup[]>('/api/account/groups'),
        api<{ messages: number; announcements: number }>('/api/account/unread-count')
      ]);
      setAnnouncements(updates);
      setGroups(communityGroups);
      setUnreadCount(unread);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAccount();
  }, []);

  useEffect(() => {
    setMode(params.get('mode') === 'login' ? 'login' : 'signup');
  }, [params]);

  useEffect(() => {
    if (!activePanel) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActivePanel(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = '';
    };
  }, [activePanel]);

  useEffect(() => {
    if (!notificationsOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadMessages = () => {
      api<ChatMessage[]>('/api/account/messages')
        .then((messages) => { if (active) setChatMessages(messages); })
        .catch(() => undefined);
      api<{ messages: number; announcements: number }>('/api/account/unread-count')
        .then((count) => { if (active) setUnreadCount(count); })
        .catch(() => undefined);
    };
    loadMessages();
    const interval = window.setInterval(loadMessages, 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [user]);

  useEffect(() => {
    if (!notificationsOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      api<Announcement[]>('/api/account/announcements').then(setAnnouncements).catch(() => undefined);
      api<CommunityGroup[]>('/api/account/groups').then(setGroups).catch(() => undefined);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!selectedGroup) {
      setGroupMessages([]);
      return;
    }
    let active = true;
    const load = () => api<GroupMessage[]>(`/api/account/groups/${selectedGroup}/messages`)
      .then((messages) => { if (active) setGroupMessages(messages); })
      .catch(() => undefined);
    load();
    const interval = window.setInterval(load, 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [selectedGroup]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const payload = mode === 'signup'
      ? {
          fullName: String(form.get('fullName')),
          phone: String(form.get('phone')),
          email: String(form.get('email')),
          password: String(form.get('password'))
        }
      : {
          email: String(form.get('email')),
          password: String(form.get('password'))
        };
    try {
      const response = await api<AccountResponse>(
        mode === 'signup' ? '/api/account/signup' : '/api/account/login',
        { method: 'POST', body: JSON.stringify(payload) }
      );
      setUser(response.user);
      const history = await api<AccountRegistration[]>('/api/account/registrations');
      setRegistrations(history);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de créer ou ouvrir le compte.');
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    await api('/api/account/logout', { method: 'POST' });
    setUser(null);
    setRegistrations([]);
  }

  async function sendChatMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chatDraft.trim() && !chatFileDraft.trim()) return;
    setChatSending(true);
    try {
      await api('/api/account/messages', {
        method: 'POST',
        body: JSON.stringify({ message: chatDraft.trim(), fileUrl: chatFileDraft.trim() || undefined })
      });
      setChatDraft('');
      setChatFileDraft('');
      const messages = await api<ChatMessage[]>('/api/account/messages');
      setChatMessages(messages);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’envoyer le message.');
    } finally {
      setChatSending(false);
    }
  }

  async function markAnnouncementRead(id: number) {
    await api(`/api/account/announcements/${id}/read`, { method: 'POST' });
    setAnnouncements((items) => items.map((item) => item.id === id ? { ...item, is_read: 1 } : item));
  }

  async function sendGroupMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedGroup || !groupDraft.trim()) return;
    await api(`/api/account/groups/${selectedGroup}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message: groupDraft.trim() })
    });
    setGroupDraft('');
    const messages = await api<GroupMessage[]>(`/api/account/groups/${selectedGroup}/messages`);
    setGroupMessages(messages);
  }

  if (loading) return <section className="account-page"><div className="account-loading">Chargement…</div></section>;

  if (user) {
    return (
      <section className="account-page">
        <div className="container account-dashboard">
          <div className="account-welcome">
            <div className="account-welcome-header">
              <div className="account-welcome-copy">
                <span>Espace personnel</span>
                <h1>Bonjour {user.fullName}</h1>
                <p>Retrouvez ici vos demandes, leur statut et les réponses de Master Empire.</p>
              </div>
              <div ref={notificationRef} className="notification-bell-wrap">
                <button type="button" className="notification-bell" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Voir les notifications" aria-expanded={notificationsOpen}>
                  <span aria-hidden="true">🔔</span>
                  {unreadCount.messages + unreadCount.announcements > 0 && <b>{unreadCount.messages + unreadCount.announcements}</b>}
                </button>
                {notificationsOpen && (
                  <div className="notification-backdrop" onClick={() => setNotificationsOpen(false)}>
                    <div className="notification-modal" onClick={(event) => event.stopPropagation()}>
                      <button type="button" className="notification-close" onClick={() => setNotificationsOpen(false)} aria-label="Fermer">×</button>
                      <div className="notification-header">
                        <span>Notifications</span>
                        <h2>Nouveautés & messages</h2>
                      </div>
                      <div className="notification-tabs">
                        <button type="button" className="tab active">Messages ({unreadCount.messages})</button>
                        <button type="button" className="tab">Annonces ({unreadCount.announcements})</button>
                      </div>
                      <div className="notification-messages">
                        {chatMessages.length === 0 ? (
                          <p className="notification-empty">Aucun message pour le moment.</p>
                        ) : chatMessages.map((message) => (
                          <article key={message.id} className={`notification-item ${message.sender === 'admin' ? 'unread' : 'read'}`}>
                            <div className="notification-item-meta">
                              <span>{message.sender === 'admin' ? 'Master Empire' : 'Vous'}</span>
                              <small>{new Date(message.created_at).toLocaleString('fr-FR')}</small>
                            </div>
                            <p>{message.message}</p>
                            {message.file_url && <a className="chat-file-link" href={message.file_url} target="_blank" rel="noreferrer">📎 Fichier joint</a>}
                          </article>
                        ))}
                      </div>
                      <div className="notification-announcements" style={{ display: 'none' }}>
                        {announcements.length === 0 ? (
                          <p className="notification-empty">Aucune annonce pour le moment.</p>
                        ) : announcements.map((announcement) => (
                          <article key={announcement.id} className={`notification-item ${announcement.is_read === 0 ? 'unread' : 'read'}`}>
                            <div className="notification-item-meta">
                              <span className={`announcement-kind ${announcement.kind}`}>{announcement.kind}</span>
                              <small>{new Date(announcement.created_at).toLocaleString('fr-FR')}</small>
                            </div>
                            <h3>{announcement.title}</h3>
                            <p>{announcement.message}</p>
                            {announcement.is_read === 0 && <button type="button" onClick={() => markAnnouncementRead(announcement.id)}>Marquer comme lu</button>}
                          </article>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="account-actions">
              <Link className="btn btn-primary" to="/formations">Découvrir les formations</Link>
              <button className="btn btn-ghost dark" type="button" onClick={logout}>Se déconnecter</button>
            </div>
          </div>
          <button type="button" className="account-panel-card account-announcements" onClick={() => setActivePanel('important')}>
            <div className="account-announcements-copy"><span>Informations importantes</span><h2>Bienvenue dans votre espace</h2><p>Consultez vos statuts et les informations utiles.</p></div>
            <div className="account-panel-summary">
              <b>{registrations.length}</b>
              <span>demande(s)</span>
              <small>Ouvrir les informations →</small>
            </div>
          </button>
          <aside className="account-profile">
            <h2>Mes informations</h2>
            <p><b>Nom</b>{user.fullName}</p>
            <p><b>E-mail</b>{user.email}</p>
            <p><b>Téléphone</b>{user.phone}</p>
          </aside>
          <button type="button" className="account-panel-card account-history" onClick={() => setActivePanel('requests')}>
            <div className="account-history-heading"><h2>Mes demandes</h2><span>{registrations.length} demande(s)</span></div>
            <p className="account-panel-summary-text">Ouvrez cette fenêtre pour consulter le détail de chaque demande.</p>
            <small className="account-panel-link">Voir mes demandes →</small>
          </button>
          <button type="button" className="account-panel-card account-chat" onClick={() => setActivePanel('chat')}>
            <div className="account-chat-heading">
              <div><span>Discussion directe</span><h2>Parlez avec Master Empire</h2><p>Envoyez votre question ici. L’administrateur répond directement dans cette discussion.</p></div>
              <b>● En ligne</b>
            </div>
            <small className="account-panel-link">Ouvrir la discussion →</small>
          </button>
          <section className="community-groups">
            <div className="community-heading">
              <div><span>Communautés</span><h2>Vos groupes de formation ou de service</h2><p>Échangez avec les autres utilisateurs qui suivent la même formation ou qui ont le même besoin.</p></div>
              <b>{groups.length} groupe(s)</b>
            </div>
            {groups.length === 0 ? (
              <div className="community-empty"><h3>Aucun groupe pour le moment</h3><p>L’administrateur vous ajoutera automatiquement à un groupe lorsqu’une formation ou un service correspond à votre demande.</p></div>
            ) : (
              <div className="community-layout">
                <div className="community-list">
                  {groups.map((group) => (
                    <button key={group.id} type="button" className={selectedGroup === group.id ? 'active' : ''} onClick={() => setSelectedGroup(group.id)}>
                      <span>{group.item_title ?? 'Groupe Master Empire'}</span>
                      <strong>{group.title}</strong>
                      <small>{group.member_count} membre(s)</small>
                    </button>
                  ))}
                </div>
                <div className="community-conversation">
                  {selectedGroup ? (
                    <>
                      <div className="community-conversation-heading">
                        <h3>{groups.find((group) => group.id === selectedGroup)?.title}</h3>
                        <p>{groups.find((group) => group.id === selectedGroup)?.description}</p>
                      </div>
                      <div className="community-messages">
                        {groupMessages.length === 0 ? <p className="community-empty-text">Soyez le premier à écrire dans ce groupe.</p> : groupMessages.map((message) => (
                          <article key={message.id} className={`chat-message ${message.sender_type}`}>
                            <span>{message.sender_type === 'admin' ? 'Master Empire' : message.user_name ?? 'Utilisateur'}</span>
                            <p>{message.message}</p>
                            <small>{new Date(message.created_at).toLocaleString('fr-FR')}</small>
                          </article>
                        ))}
                      </div>
                      <form className="community-form" onSubmit={sendGroupMessage}>
                        <input value={groupDraft} onChange={(event) => setGroupDraft(event.target.value)} maxLength={2000} placeholder="Écrivez au groupe…" required />
                        <button className="btn btn-primary">Envoyer</button>
                      </form>
                    </>
                  ) : <div className="community-empty-text">Choisissez un groupe pour commencer la discussion.</div>}
                </div>
              </div>
            )}
          </section>
        </div>
        {activePanel && (
          <div className="modal-backdrop" onMouseDown={() => setActivePanel(null)}>
            <section className={`formation-modal account-panel-modal${activePanel === 'chat' ? ' account-panel-modal-chat' : ''}`} role="dialog" aria-modal="true" aria-labelledby="account-panel-modal-title" onMouseDown={(event) => event.stopPropagation()}>
              <button type="button" className="modal-close" onClick={() => setActivePanel(null)} aria-label="Fermer la fenêtre" autoFocus>×</button>
              <div className="modal-accent" />
              <span className="modal-category">
                {activePanel === 'important' ? 'Informations importantes' : activePanel === 'requests' ? 'Mes demandes' : 'Discussion directe'}
              </span>
              <h2 id="account-panel-modal-title">
                {activePanel === 'important' ? 'Bienvenue dans votre espace' : activePanel === 'requests' ? 'Détail de vos demandes' : 'Parlez avec Master Empire'}
              </h2>

              {activePanel === 'important' && (
                <>
                  <p className="modal-description">Vous pouvez suivre ici vos demandes, leurs statuts et les réponses de Master Empire.</p>
                  <div className="account-modal-status-grid">
                    <span><b>{registrations.filter((item) => item.status === 'nouveau').length}</b><small>Nouvelles demandes</small></span>
                    <span><b>{registrations.filter((item) => item.status === 'contacté').length}</b><small>En cours de traitement</small></span>
                    <span><b>{registrations.filter((item) => item.status === 'confirmé').length}</b><small>Demandes confirmées</small></span>
                  </div>
                </>
              )}

              {activePanel === 'requests' && (
                <div className="account-modal-requests">
                  {registrations.length === 0 ? (
                    <div className="account-empty"><h3>Aucune demande pour le moment</h3><p>Vous pourrez suivre ici vos inscriptions et leurs réponses.</p><Link className="btn btn-primary" to="/inscription">Faire une inscription</Link></div>
                  ) : registrations.map((registration) => (
                    <article key={registration.id} className="account-registration">
                      <div><span>{registration.item_type}</span><h3>{registration.item_title}</h3><p>Niveau : {registration.current_level} · Créneau : {registration.preferred_schedule}</p></div>
                      <div className={`registration-status status-${registration.status}`}><b>{registration.status}</b><small>{new Date(registration.created_at).toLocaleString('fr-FR')}</small></div>
                    </article>
                  ))}
                </div>
              )}

              {activePanel === 'chat' && (
                <>
                  <p className="modal-description">Envoyez votre question. L’administrateur répond directement dans cette discussion.</p>
                  <div className="account-chat-messages account-modal-chat-messages">
                    {chatMessages.length === 0 ? (
                      <div className="chat-empty"><b>Bonjour !</b><p>Vous pouvez poser votre question sur une formation, un service ou votre inscription.</p></div>
                    ) : chatMessages.map((message) => (
                      <article key={message.id} className={`chat-message ${message.sender}`}>
                        <span>{message.sender === 'admin' ? 'Master Empire' : 'Vous'}</span>
                        <p>{message.message}</p>
                        {message.file_url && <a className="chat-file-link" href={message.file_url} target="_blank" rel="noreferrer">📎 Voir le fichier joint</a>}
                        <small>{new Date(message.created_at).toLocaleString('fr-FR')}</small>
                      </article>
                    ))}
                  </div>
                  <form className="account-chat-form" onSubmit={sendChatMessage}>
                    <input value={chatDraft} onChange={(event) => setChatDraft(event.target.value)} maxLength={2000} placeholder="Écrivez votre message…" required />
                    <input value={chatFileDraft} onChange={(event) => setChatFileDraft(event.target.value)} maxLength={500} placeholder="Lien vers un fichier (optionnel)" />
                    <button className="btn btn-primary" disabled={chatSending}>{chatSending ? 'Envoi…' : 'Envoyer'}</button>
                  </form>
                </>
              )}
            </section>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="account-page">
      <div className="account-page-pattern" aria-hidden="true" />
      <div className="container account-back-wrap">
        <button type="button" className="account-back" onClick={() => navigate(-1)}><span>←</span> Retour</button>
      </div>
      <div className="container account-auth">
        <aside>
          <span>Votre espace personnel</span>
          <h1>Gardez le contact avec Master Empire</h1>
          <p>Créez simplement votre compte pour retrouver vos demandes, suivre les réponses et rester informé.</p>
          <div className="account-benefits"><b>✓</b><span>Création rapide</span><b>✓</b><span>Historique des demandes</span><b>✓</b><span>Suivi des réponses</span></div>
        </aside>
        <div className="account-card">
          <div className="account-card-mark" aria-hidden="true"><img src="/logo.jpg" alt="" /></div>
          <div className="account-tabs">
            <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Créer un compte</button>
            <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Se connecter</button>
          </div>
          <form onSubmit={submit}>
            <div className="account-form-heading">
              <h2>{mode === 'signup' ? 'Bienvenue' : 'Bon retour'}</h2>
              <p>{mode === 'signup' ? 'Quelques informations simples pour commencer.' : 'Connectez-vous à votre espace personnel.'}</p>
            </div>
            {error && <div className="alert error">{error}</div>}
            {mode === 'signup' && (
              <>
                <label>Nom complet *<input name="fullName" required minLength={2} placeholder="Votre nom complet" /></label>
                <label>Numéro WhatsApp *<input name="phone" required minLength={8} placeholder="+243..." /></label>
              </>
            )}
            <label>Adresse e-mail *<input name="email" type="email" required placeholder="vous@email.com" /></label>
            <label>Mot de passe *<input name="password" type="password" required minLength={8} placeholder="Minimum 8 caractères" /></label>
            <button className="btn btn-primary submit" disabled={submitting}>{submitting ? 'Veuillez patienter…' : mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}</button>
          </form>
        </div>
      </div>
    </section>
  );
}
