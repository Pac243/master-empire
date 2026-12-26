import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPage() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(display-mode: standalone)').matches
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [showAndroidHelp, setShowAndroidHelp] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setStatusMessage('Master Empire est maintenant installé sur votre appareil.');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function triggerInstall() {
    if (!deferredPrompt) {
      setShowAndroidHelp(true);
      return;
    }
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstalled(true);
      setStatusMessage('Installation acceptée ! L’icône Master Empire va apparaître sur votre appareil.');
    }
    setDeferredPrompt(null);
  }

  return (
    <section className="page-section install-page">
      <div className="container">
        <div className="page-heading">
          <span>Application installable</span>
          <h1>Installez Master Empire sur votre appareil</h1>
          <p>Accédez directement aux formations, services et à votre espace personnel depuis votre écran d’accueil ou votre bureau Windows, sans devoir rouvrir le lien.</p>
        </div>

        {installed && (
          <div className="install-banner success" role="status">
            <strong>✓ Application installée</strong>
            <span>Vous utilisez déjà la version installée de Master Empire.</span>
          </div>
        )}

        {statusMessage && !installed && (
          <div className="install-banner info" role="status">{statusMessage}</div>
        )}

        <div className="install-grid">
          <article className="install-card">
            <div className="install-card-head">
              <div className="install-icon-preview android">
                <img src="/icons/icon-192.png" alt="Logo Master Empire pour Android" />
              </div>
              <div>
                <span className="install-platform">Android &amp; Mobile</span>
                <h2>Setup Android</h2>
                <small>Icônes officielles : 48 à 512 px + adaptive maskable</small>
              </div>
            </div>
            <p className="install-card-desc">
              Installez l’application directement sur votre téléphone Android en plein écran, avec le logo officiel Master Empire sur l’écran d’accueil.
            </p>
            <button type="button" className="btn btn-primary install-btn" onClick={triggerInstall}>
              {deferredPrompt ? 'Installer sur Android maintenant' : 'Voir comment installer sur Android'}
            </button>
            <div className={`install-steps${showAndroidHelp || !deferredPrompt ? ' visible' : ''}`}>
              <h3>Installation rapide sur téléphone :</h3>
              <ol>
                <li>Ouvrez ce site dans <strong>Google Chrome</strong> ou <strong>Microsoft Edge</strong>.</li>
                <li>Touchez le menu <strong>⋮</strong> (en haut à droite).</li>
                <li>Choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li>
                <li>Confirmez : l’icône <strong>Master Empire</strong> apparaît instantanément.</li>
              </ol>
              <p className="install-ios-note">Sur iPhone / iPad (Safari) : touchez <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong>.</p>
            </div>
          </article>

          <article className="install-card">
            <div className="install-card-head">
              <div className="install-icon-preview windows">
                <img src="/icons/icon-256.png" alt="Logo Master Empire pour Windows" />
              </div>
              <div>
                <span className="install-platform">Windows 10 / 11</span>
                <h2>Setup Windows</h2>
                <small>Icône .ico multi-tailles : 16, 32, 48, 64, 128 et 256 px</small>
              </div>
            </div>
            <p className="install-card-desc">
              Téléchargez le pack d’installation Windows pour ajouter Master Empire sur le Bureau et dans le Menu Démarrer, dans une fenêtre dédiée sans barre d’adresse.
            </p>
            <div className="install-actions">
              <a
                className="btn btn-primary install-btn"
                href="/downloads/Master-Empire-Windows-Setup.zip"
                download="Master-Empire-Windows-Setup.zip"
              >
                Télécharger le setup Windows (.zip)
              </a>
              {deferredPrompt && (
                <button type="button" className="btn btn-ghost dark install-btn" onClick={triggerInstall}>
                  Ou installer via Edge / Chrome
                </button>
              )}
            </div>
            <div className="install-steps visible">
              <h3>Installation sur ordinateur Windows :</h3>
              <ol>
                <li>Téléchargez puis <strong>extrayez le fichier ZIP</strong>.</li>
                <li>Double-cliquez sur <strong>Installer-Master-Empire.bat</strong>.</li>
                <li>L’application est ajoutée sur votre <strong>Bureau</strong> et dans le <strong>Menu Démarrer</strong>.</li>
                <li>Pour désinstaller plus tard, lancez <strong>Desinstaller-Master-Empire.bat</strong>.</li>
              </ol>
            </div>
          </article>
        </div>

        <div className="install-back-row">
          <Link className="btn btn-ghost dark" to="/">← Retour à l’accueil</Link>
        </div>
      </div>
    </section>
  );
}
