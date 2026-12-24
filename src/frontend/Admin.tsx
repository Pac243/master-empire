import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './api';
import type { CatalogItem, Registration } from './types';

type CatalogDraft = Omit<CatalogItem, 'id' | 'active'> & { active: boolean };
type ChatUser = {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  last_message: string | null;
  last_message_at: string | null;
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
};
type CommunityGroup = {
  id: number;
  title: string;
  description: string;
  item_title: string | null;
  created_at: string;
  member_count: number;
};
type ManagedUser = {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  status: 'actif' | 'suspendu';
  created_at: string;
  registration_count: number;
  message_count: number;
  group_count: number;
};
type GroupMessage = {
  id: number;
  sender_type: 'user' | 'admin';
  message: string;
  created_at: string;
  user_name: string | null;
};
const emptyDraft: CatalogDraft = {
  type: 'formation', category: '', title: '', short_description: '',
  details: '', duration: '', level: '', price: 'Sur devis', active: true
};

export function Admin() {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [filter, setFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [draft, setDraft] = useState<CatalogDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [chatUsers, setChatUsers] = useState<ChatUser[]>([]);
  const [selectedChatUser, setSelectedChatUser] = useState<number | ''>('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatFileDraft, setChatFileDraft] = useState('');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementDraft, setAnnouncementDraft] = useState({ title: '', message: '', kind: 'nouvelle' as Announcement['kind'] });
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [groupDraft, setGroupDraft] = useState({ title: '', description: '', itemTitle: '' });
  const [selectedGroup, setSelectedGroup] = useState<number | ''>('');
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);
  const [groupMessageDraft, setGroupMessageDraft] = useState('');
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [userDetails, setUserDetails] = useState<{ user: ManagedUser; registrations: Array<{ id: number; item_title: string; item_type: string; status: string; created_at: string }> } | null>(null);
  const adminWhatsAppNumber = '243844092544';

  const load = async () => {
    const [regs, items] = await Promise.all([
      api<Registration[]>('/api/admin/registrations'),
      api<CatalogItem[]>('/api/admin/catalog')
    ]);
    setRegistrations(regs);
    setCatalog(items);
  };

  const loadChatUsers = async () => {
    const users = await api<ChatUser[]>('/api/admin/chat/users');
    setChatUsers(users);
  };

  const loadChatMessages = async (userId: number) => {
    const messages = await api<ChatMessage[]>(`/api/admin/chat/${userId}`);
    setChatMessages(messages);
  };

  const loadCommunity = async () => {
    const [updates, communityGroups] = await Promise.all([
      api<Announcement[]>('/api/admin/announcements'),
      api<CommunityGroup[]>('/api/admin/groups')
    ]);
    setAnnouncements(updates);
    setGroups(communityGroups);
  };

  const loadUsers = async () => {
    const rows = await api<ManagedUser[]>('/api/admin/users');
    setUsers(rows);
  };

  const loadGroupMessages = async (groupId: number) => {
    const messages = await api<GroupMessage[]>(`/api/admin/groups/${groupId}/messages`);
    setGroupMessages(messages);
  };

  useEffect(() => {
    api<{ authenticated: boolean }>('/api/admin/me').then(() => setAuthenticated(true)).catch(() => setAuthenticated(false));
  }, []);
  useEffect(() => {
    if (!authenticated) return;
    load().catch((e) => setError(e.message));
    loadChatUsers().catch((e) => setError(e.message));
    loadCommunity().catch((e) => setError(e.message));
    loadUsers().catch((e) => setError(e.message));
    const events = new EventSource('/api/admin/events');
    events.onmessage = () => {
      load().catch((e) => setError(e.message));
      loadChatUsers().catch((e) => setError(e.message));
      loadCommunity().catch((e) => setError(e.message));
      loadUsers().catch((e) => setError(e.message));
      if (selectedChatUser) loadChatMessages(selectedChatUser).catch((e) => setError(e.message));
    };
    return () => events.close();
  }, [authenticated, selectedChatUser]);

  useEffect(() => {
    if (!selectedChatUser) {
      setChatMessages([]);
      return;
    }
    loadChatMessages(selectedChatUser).catch((e) => setError(e.message));
  }, [selectedChatUser]);

  useEffect(() => {
    if (!selectedGroup) {
      setGroupMessages([]);
      return;
    }
    loadGroupMessages(selectedGroup).catch((e) => setError(e.message));
  }, [selectedGroup]);

  useEffect(() => {
    if (!selectedUser) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedUser(null);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [selectedUser]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) });
      setAuthenticated(true);
      setPassword('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.');
    }
  }

  async function logout() {
    await api('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
  }

  async function setRegistrationStatus(id: number, status: Registration['status']) {
    await api(`/api/admin/registrations/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  }

  async function deleteRegistration(id: number) {
    if (!confirm('Supprimer définitivement cette inscription ?')) return;
    await api(`/api/admin/registrations/${id}`, { method: 'DELETE' });
    load();
  }

  function edit(item: CatalogItem) {
    setEditingId(item.id);
    setDraft({
      type: item.type, category: item.category, title: item.title,
      short_description: item.short_description, details: item.details,
      duration: item.duration ?? '', level: item.level ?? '', price: item.price ?? '',
      active: item.active === 1
    });
  }

  async function saveCatalog(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const body = {
        type: draft.type, category: draft.category, title: draft.title,
        shortDescription: draft.short_description, details: draft.details,
        duration: draft.duration || null, level: draft.level || null,
        price: draft.price || null, active: draft.active
      };
      await api(editingId ? `/api/admin/catalog/${editingId}` : '/api/admin/catalog', {
        method: editingId ? 'PUT' : 'POST', body: JSON.stringify(body)
      });
      setDraft(emptyDraft);
      setEditingId(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’enregistrer cet élément.');
    }
  }

  async function removeCatalog(id: number) {
    if (!confirm('Supprimer cet élément du catalogue ?')) return;
    await api(`/api/admin/catalog/${id}`, { method: 'DELETE' });
    load();
  }

  async function sendChatMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedChatUser || (!chatDraft.trim() && !chatFileDraft.trim())) return;
    try {
      await api(`/api/admin/chat/${selectedChatUser}`, {
        method: 'POST',
        body: JSON.stringify({ message: chatDraft.trim(), fileUrl: chatFileDraft.trim() || undefined })
      });
      setChatDraft('');
      setChatFileDraft('');
      await loadChatMessages(selectedChatUser);
      await loadChatUsers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’envoyer le message.');
    }
  }

  async function openUserDetails(user: ManagedUser) {
    setSelectedUser(user);
    const details = await api<{ user: ManagedUser; registrations: Array<{ id: number; item_title: string; item_type: string; status: string; created_at: string }> }>(`/api/admin/users/${user.id}`);
    setUserDetails(details);
  }

  async function updateUserStatus(user: ManagedUser, status: ManagedUser['status']) {
    await api(`/api/admin/users/${user.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    await loadUsers();
    setSelectedUser((current) => current?.id === user.id ? { ...current, status } : current);
  }

  async function deleteUser(user: ManagedUser) {
    if (!confirm(`Supprimer définitivement le compte de ${user.full_name} ? Cette action supprimera aussi ses conversations.`)) return;
    await api(`/api/admin/users/${user.id}`, { method: 'DELETE' });
    setSelectedUser(null);
    setUserDetails(null);
    await loadUsers();
  }

  async function publishAnnouncement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await api('/api/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(announcementDraft)
    });
    setAnnouncementDraft({ title: '', message: '', kind: 'nouvelle' });
    await loadCommunity();
  }

  async function removeAnnouncement(id: number) {
    if (!confirm('Supprimer cette annonce ou ce statut ?')) return;
    try {
      await api(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      await loadCommunity();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de supprimer cette annonce.');
    }
  }

  async function createGroup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await api('/api/admin/groups', {
      method: 'POST',
      body: JSON.stringify({
        title: groupDraft.title,
        description: groupDraft.description,
        itemTitle: groupDraft.itemTitle || null
      })
    });
    setGroupDraft({ title: '', description: '', itemTitle: '' });
    await loadCommunity();
  }

  async function removeGroup(id: number) {
    if (!confirm('Supprimer ce groupe et tous ses messages ?')) return;
    try {
      await api(`/api/admin/groups/${id}`, { method: 'DELETE' });
      if (selectedGroup === id) {
        setSelectedGroup('');
        setGroupMessages([]);
      }
      await loadCommunity();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de supprimer ce groupe.');
    }
  }

  async function sendGroupMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedGroup || !groupMessageDraft.trim()) return;
    await api(`/api/admin/groups/${selectedGroup}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message: groupMessageDraft.trim() })
    });
    setGroupMessageDraft('');
    await loadGroupMessages(selectedGroup);
  }

  const filtered = useMemo(() => registrations.filter((r) =>
    (!filter || r.item_title === filter) && (!statusFilter || r.status === statusFilter)
  ), [registrations, filter, statusFilter]);
  const itemNames = [...new Set(registrations.map((r) => r.item_title))];
  const filteredUsers = users.filter((user) =>
    `${user.full_name} ${user.email} ${user.phone}`.toLowerCase().includes(userSearch.toLowerCase())
  );

  if (authenticated === null) return <div className="admin-loading">Chargement…</div>;
  if (!authenticated) return (
    <section className="admin-login">
      <button type="button" className="admin-back" onClick={() => navigate(-1)} aria-label="Revenir en arrière"><span>←</span> Retour</button>
      <div className="login-card">
        <Link to="/" className="brand" aria-label="Accueil Master Empire — Formations et Services">
          <img className="brand-mark" src="/logo.jpg" alt="" />
          <span className="brand-copy">
            <span className="brand-title"><strong>Master</strong> <span>Empire</span></span>
            <small className="brand-tagline">Formations &amp; Services</small>
          </span>
        </Link>
        <div className="admin-access-introduction">
          <div className="admin-profile">
            <img src="/mr-pac.jpg" alt="MUBANA MUWENGA ELIE" />
            <div className="admin-profile-info">
              <strong>MUBANA MUWENGA ELIE</strong>
              <span className="admin-profile-divider" aria-hidden="true" />
              <div className="admin-profile-roles" aria-label="Ing. SI, Master, Polyglotte">
                <span>Ing. SI</span>
                <b aria-hidden="true">|</b>
                <span>Master</span>
                <b aria-hidden="true">|</b>
                <span>Polyglotte</span>
              </div>
              <small>Master's in Information Systems Engineering and Management</small>
              <div className="admin-profile-langs" aria-label="Drapeaux : États-Unis, France, Espagne">
                <span role="img" aria-label="États-Unis" title="États-Unis">🇺🇸</span>
                <span role="img" aria-label="France" title="France">🇫🇷</span>
                <span role="img" aria-label="Espagne" title="Espagne">🇪🇸</span>
              </div>
            </div>
          </div>
        </div>
        {error && <div className="alert error">{error}</div>}
        <form className="admin-login-form" onSubmit={login}>
          <label>Mot de passe administrateur<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></label>
          <button className="btn btn-primary">Accéder à l’administration</button>
        </form>
      </div>
    </section>
  );

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <button type="button" className="admin-header-back" onClick={() => navigate(-1)} aria-label="Revenir en arrière"><span aria-hidden="true">←</span><span>Retour</span></button>
        <Link to="/" className="brand" aria-label="Accueil Master Empire — Formations et Services">
          <img className="brand-mark" src="/logo.jpg" alt="" />
          <span className="brand-copy">
            <span className="brand-title"><strong>Master</strong> <span>Empire</span></span>
            <small className="brand-tagline">Formations &amp; Services</small>
          </span>
        </Link>
        <div className="admin-header-actions">
          <Link to="/" className="admin-header-site">Voir le site</Link>
          <button type="button" className="admin-header-logout" onClick={logout}>Déconnexion</button>
        </div>
      </header>
      <main className="admin-main">
        <div className="admin-title"><div><span>Dashboard</span><h1>Vue d'ensemble</h1></div><a className="btn btn-primary" href="/api/admin/export.csv">Exporter CSV</a></div>
        {error && <div className="alert error">{error}</div>}
        <div className="stat-grid"><div><small>Inscriptions</small><b>{registrations.length}</b></div><div><small>Nouveaux</small><b>{registrations.filter((r) => r.status === 'nouveau').length}</b></div><div><small>Confirmés</small><b>{registrations.filter((r) => r.status === 'confirmé').length}</b></div></div>
        <section className="admin-panel user-management">
          <div className="panel-heading"><h2>Gestion des utilisateurs</h2><div><input type="search" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Rechercher un utilisateur…" /></div></div>
          <div className="user-management-stats">
            <span><b>{users.length}</b><small>Comptes créés</small></span>
            <span><b>{users.filter((user) => user.status === 'actif').length}</b><small>Comptes actifs</small></span>
            <span><b>{users.filter((user) => user.status === 'suspendu').length}</b><small>Comptes suspendus</small></span>
          </div>
          <div className="user-table-wrap"><table className="responsive-table"><thead><tr><th>Utilisateur</th><th>Contact</th><th>Activité</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{filteredUsers.map((user) => (
            <tr key={user.id}>
              <td data-label="Utilisateur" className="cell-primary"><b>{user.full_name}</b><small>Inscrit le {new Date(user.created_at).toLocaleDateString('fr-FR')}</small></td>
              <td data-label="Contact">{user.phone}<small>{user.email}</small></td>
              <td data-label="Activité">{user.registration_count} demande(s)<small>{user.message_count} message(s) · {user.group_count} groupe(s)</small></td>
              <td data-label="Statut"><span className={`user-status ${user.status}`}>{user.status}</span></td>
              <td data-label="Actions" className="cell-actions"><div className="user-actions"><button type="button" onClick={() => openUserDetails(user)}>Voir</button><button type="button" onClick={() => updateUserStatus(user, user.status === 'actif' ? 'suspendu' : 'actif')}>{user.status === 'actif' ? 'Suspendre' : 'Réactiver'}</button><button type="button" className="danger" onClick={() => deleteUser(user)}>Supprimer</button></div></td>
            </tr>
          ))}</tbody></table></div>
          {filteredUsers.length === 0 && <p className="admin-chat-empty-text">Aucun utilisateur ne correspond à cette recherche.</p>}
        </section>
        {selectedUser && userDetails && (
          <div className="user-detail-backdrop" onMouseDown={() => setSelectedUser(null)}>
            <section className="user-detail-modal" role="dialog" aria-modal="true" aria-labelledby="user-detail-title" onMouseDown={(event) => event.stopPropagation()}>
              <button type="button" className="modal-close" onClick={() => setSelectedUser(null)} aria-label="Fermer la fenêtre">×</button>
              <span className="modal-category">Détails utilisateur</span>
              <h2 id="user-detail-title">{userDetails.user.full_name}</h2>
              <div className="user-detail-grid"><span><b>Téléphone</b>{userDetails.user.phone}</span><span><b>E-mail</b>{userDetails.user.email}</span><span><b>Statut</b>{userDetails.user.status}</span><span><b>Compte créé</b>{new Date(userDetails.user.created_at).toLocaleString('fr-FR')}</span></div>
              <h3>Demandes de l’utilisateur</h3>
              <div className="user-detail-registrations">{userDetails.registrations.length === 0 ? <p>Aucune demande enregistrée.</p> : userDetails.registrations.map((registration) => <article key={registration.id}><span>{registration.item_type}</span><b>{registration.item_title}</b><small>{registration.status} · {new Date(registration.created_at).toLocaleString('fr-FR')}</small></article>)}</div>
              <div className="user-detail-actions" style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary" onClick={() => { setSelectedChatUser(userDetails.user.id); setSelectedUser(null); }}>Envoyer un message</button>
                <a className="btn btn-whatsapp" href={`https://wa.me/243844092544?text=${encodeURIComponent(`Bonjour ${userDetails.user.full_name}, c'est Master Empire. Nous vous écrivons concernant votre compte.`)}`} target="_blank" rel="noreferrer">Contacter sur WhatsApp</a>
              </div>
            </section>
          </div>
        )}
        <section className="admin-panel">
          <div className="panel-heading"><h2>Inscriptions en temps réel</h2><div><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Toutes formations</option>{itemNames.map((name) => <option key={name}>{name}</option>)}</select><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="">Tous statuts</option><option>nouveau</option><option>contacté</option><option>confirmé</option><option>annulé</option></select></div></div>
          <div className="table-wrap"><table className="responsive-table"><thead><tr><th>Nom</th><th>Contact</th><th>Choix</th><th>Niveau / Créneau</th><th>Statut</th><th>Date</th><th>WhatsApp</th><th>Action</th></tr></thead><tbody>{filtered.map((r) => {
            const message = `Nouvelle inscription\nNom : ${r.full_name}\nChoix : ${r.item_title}\nTéléphone : ${r.phone}\nE-mail : ${r.email}\nNiveau : ${r.current_level}\nCréneau : ${r.preferred_schedule}`;
            return <tr key={r.id}>
              <td data-label="Nom" className="cell-primary"><b>{r.full_name}</b></td>
              <td data-label="Contact">{r.phone}<small>{r.email || '—'}</small></td>
              <td data-label="Choix">{r.item_title}</td>
              <td data-label="Niveau / Créneau">{r.current_level}<small>{r.preferred_schedule}</small></td>
              <td data-label="Statut"><select aria-label={`Statut de ${r.full_name}`} value={r.status} onChange={(e) => setRegistrationStatus(r.id, e.target.value as Registration['status'])}><option>nouveau</option><option>contacté</option><option>confirmé</option><option>annulé</option></select></td>
              <td data-label="Date">{new Date(r.created_at).toLocaleString('fr-FR')}</td>
              <td data-label="WhatsApp" className="cell-actions"><a className="whatsapp-admin-link" href={`https://wa.me/${adminWhatsAppNumber}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Ouvrir WhatsApp</a></td>
              <td data-label="Action" className="cell-actions"><button type="button" className="danger" onClick={() => deleteRegistration(r.id)}>Supprimer</button></td>
            </tr>;
          })}</tbody></table></div>
        </section>
        <section className="admin-panel admin-chat-panel">
          <div className="panel-heading"><h2>Messages utilisateurs</h2><div><select value={selectedChatUser} onChange={(e) => setSelectedChatUser(e.target.value ? Number(e.target.value) : '')}><option value="">Choisir un utilisateur</option>{chatUsers.map((user) => <option key={user.id} value={user.id}>{user.full_name} — {user.phone}</option>)}</select></div></div>
          {!selectedChatUser ? (
            <div className="admin-chat-empty"><h3>Aucune conversation sélectionnée</h3><p>Choisissez un utilisateur pour lire ses messages et répondre.</p></div>
          ) : (
            <div className="admin-chat-layout">
              <div className="admin-chat-user">
                <span>Utilisateur</span>
                <h3>{chatUsers.find((user) => user.id === selectedChatUser)?.full_name}</h3>
                <p>{chatUsers.find((user) => user.id === selectedChatUser)?.phone}</p>
                <small>{chatUsers.find((user) => user.id === selectedChatUser)?.email}</small>
              </div>
              <div className="admin-chat-conversation">
                <div className="admin-chat-messages">
                  {chatMessages.length === 0 ? <p className="admin-chat-empty-text">Aucun message pour cette conversation.</p> : chatMessages.map((message) => (
                    <article key={message.id} className={`chat-message ${message.sender}`}>
                      <span>{message.sender === 'admin' ? 'Vous' : 'Utilisateur'}</span>
                      <p>{message.message}</p>
                      {message.file_url && <a className="chat-file-link" href={message.file_url} target="_blank" rel="noreferrer">📎 Voir le fichier joint</a>}
                      <small>{new Date(message.created_at).toLocaleString('fr-FR')}</small>
                    </article>
                  ))}
                </div>
                <form className="admin-chat-form" onSubmit={sendChatMessage}>
                  <input value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} maxLength={2000} placeholder="Répondez à l’utilisateur…" required />
                  <input value={chatFileDraft} onChange={(e) => setChatFileDraft(e.target.value)} maxLength={500} placeholder="Lien vers une affiche ou un fichier (optionnel)" />
                  <button className="btn btn-primary">Envoyer</button>
                </form>
              </div>
            </div>
          )}
        </section>
        <section className="admin-panel community-admin-panel">
          <div className="panel-heading"><h2>Annonces & statuts</h2><span>Visible automatiquement pour tous les comptes</span></div>
          <form className="announcement-form" onSubmit={publishAnnouncement}>
            <label>Titre<input value={announcementDraft.title} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, title: e.target.value })} required /></label>
            <label>Type<select value={announcementDraft.kind} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, kind: e.target.value as Announcement['kind'] })}><option value="nouvelle">Nouvelle</option><option value="offre">Offre</option><option value="formation">Formation spéciale</option><option value="urgent">Urgent</option></select></label>
            <label>Message<textarea value={announcementDraft.message} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, message: e.target.value })} required /></label>
            <button className="btn btn-primary">Publier le statut</button>
          </form>
          <div className="announcement-admin-list">
            {announcements.map((announcement) => (
              <article key={announcement.id}>
                <div className="announcement-admin-body">
                  <div className="announcement-admin-meta">
                    <span className={`announcement-kind ${announcement.kind}`}>{announcement.kind}</span>
                    <small>{new Date(announcement.created_at).toLocaleString('fr-FR')}</small>
                  </div>
                  <h3>{announcement.title}</h3>
                  <p>{announcement.message}</p>
                </div>
                <button type="button" className="danger" onClick={() => removeAnnouncement(announcement.id)}>Supprimer</button>
              </article>
            ))}
          </div>
        </section>
        <section className="admin-panel community-admin-panel">
          <div className="panel-heading"><h2>Créer un groupe de communauté</h2><span>Les utilisateurs concernés sont ajoutés automatiquement</span></div>
          <form className="group-form" onSubmit={createGroup}>
            <label>Nom du groupe<input value={groupDraft.title} onChange={(e) => setGroupDraft({ ...groupDraft, title: e.target.value })} required /></label>
            <label>Formation ou service lié<select value={groupDraft.itemTitle} onChange={(e) => setGroupDraft({ ...groupDraft, itemTitle: e.target.value })}><option value="">Groupe général</option>{catalog.map((item) => <option key={item.id} value={item.title}>{item.title}</option>)}</select></label>
            <label>Description<textarea value={groupDraft.description} onChange={(e) => setGroupDraft({ ...groupDraft, description: e.target.value })} required /></label>
            <button className="btn btn-primary">Créer le groupe</button>
          </form>
          <div className="admin-group-layout">
            <div className="admin-group-list">
              {groups.map((group) => (
                <div className="admin-group-item" key={group.id}>
                  <button type="button" className={selectedGroup === group.id ? 'active' : ''} onClick={() => setSelectedGroup(group.id)}>
                    <span>{group.item_title ?? 'Groupe général'}</span><strong>{group.title}</strong><small>{group.member_count} membre(s)</small>
                  </button>
                  <button type="button" className="danger" onClick={() => removeGroup(group.id)}>Supprimer</button>
                </div>
              ))}
            </div>
            <div className="admin-group-chat">
              {selectedGroup ? (
                <>
                  <div className="admin-group-messages">
                    {groupMessages.map((message) => <article key={message.id} className={`chat-message ${message.sender_type}`}><span>{message.sender_type === 'admin' ? 'Vous' : message.user_name ?? 'Utilisateur'}</span><p>{message.message}</p><small>{new Date(message.created_at).toLocaleString('fr-FR')}</small></article>)}
                  </div>
                  <form className="admin-chat-form" onSubmit={sendGroupMessage}><input value={groupMessageDraft} onChange={(e) => setGroupMessageDraft(e.target.value)} maxLength={2000} placeholder="Écrire au groupe…" required /><button className="btn btn-primary">Envoyer</button></form>
                </>
              ) : <div className="admin-chat-empty"><h3>Choisissez un groupe</h3><p>Les messages du groupe apparaîtront ici.</p></div>}
            </div>
          </div>
        </section>
        <section className="admin-panel">
          <div className="panel-heading"><h2>Gestion du catalogue</h2><button onClick={() => { setEditingId(null); setDraft(emptyDraft); }}>Ajouter</button></div>
          <form className="catalog-form" onSubmit={saveCatalog}>
            <label>Type<select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as 'formation' | 'service' })}><option value="formation">Formation</option><option value="service">Service</option></select></label>
            <label>Catégorie<input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} required /></label>
            <label>Titre<input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required /></label>
            <label className="catalog-form-wide">Description courte<textarea value={draft.short_description} onChange={(e) => setDraft({ ...draft, short_description: e.target.value })} required /></label>
            <label className="catalog-form-wide">Détails / programme<textarea value={draft.details} onChange={(e) => setDraft({ ...draft, details: e.target.value })} required /></label>
            <label>Durée<input value={draft.duration ?? ''} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} /></label>
            <label>Niveau<input value={draft.level ?? ''} onChange={(e) => setDraft({ ...draft, level: e.target.value })} /></label>
            <label>Tarif<input value={draft.price ?? ''} onChange={(e) => setDraft({ ...draft, price: e.target.value })} /></label>
            <label className="checkbox"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Actif sur le site</label>
            <button className="btn btn-primary catalog-form-submit">{editingId ? 'Mettre à jour' : 'Ajouter au catalogue'}</button>
          </form>
          <div className="catalog-admin-list">{catalog.map((item) => <div key={item.id} className="catalog-admin-row"><span className="catalog-admin-info"><b>{item.title}</b><small>{item.type} · {item.category} · {item.active ? 'Actif' : 'Inactif'}</small></span><div className="catalog-admin-actions"><button type="button" onClick={() => edit(item)}>Modifier</button><button type="button" className="danger" onClick={() => removeCatalog(item.id)}>Supprimer</button></div></div>)}</div>
        </section>
      </main>
    </div>
  );
}
