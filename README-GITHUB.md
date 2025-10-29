# Bereitstellungsraum – GitHub Pages Build (v16)

**Enthält:**
- QR-FAB & ⚙️ Einstellungen (robust reinject, hohe Sichtbarkeit)
- QR-Generator (Funkrufname, Typ, Kapazität liegend/sitzend) mit Auto-Typ aus FRN
- QR-Scanner: BarcodeDetector → jsQR-Fallback (beides offline gecached nach erstem Online-Start)
- Offline-PDF + Export-Buttons für **Lagemeldung**, **Abschlussbericht**, **Auftrag**
- Echte Theme-Farben (CSS-Variablen), Dark Mode mit `theme-color`-Anpassung
- iPad-Optimierungen (Wake-Lock, Schließschutz)
- **Neue Töne:** beep-short, beep-long, alarm, triple, hilo, pulse

## Deploy (GitHub Pages)
1. Neues Repo anlegen (z. B. `bereitstellungsraum`).
2. Inhalt dieses Ordners hochladen (inkl. `.nojekyll` und `404.html`).
3. Settings → Pages → **Source:** Deploy from a branch → `main` → `/ (root)`.
4. Auf die URL gehen, **einmal online öffnen** (3–5 s) → QR-Libs werden gecached → Offline nutzbar.
5. iPad: Zum Home-Bildschirm hinzufügen (PWA).


## v19 – Lokale Vendor-Dateien (Offline-First ab *erstem* Start)
Dieses Paket lädt **zuerst** die lokalen Vendor-Dateien:
- `assets/vendor/qrcode.min.js`
- `assets/vendor/jsQR.min.js`

Aktuell liegen dort **Platzhalter**. Ersetze sie mit den *echten* Bibliotheken, um QR **ohne** erste Online-Verbindung zu nutzen:

1. Lade `qrcode.min.js` (qrcodejs 1.0.0) herunter und speichere sie unter `assets/vendor/qrcode.min.js`.
2. Lade `jsQR.min.js` (jsQR 1.4.0) herunter und speichere sie unter `assets/vendor/jsQR.min.js`.
3. Commit + Push → GitHub Pages aktualisiert sich (oder GitHub Actions Workflow übernimmt den Deploy).
4. Seite neu öffnen → jetzt funktioniert QR *komplett offline* bereits beim ersten Start.

> Hinweis: Solange die Platzhalter liegen, funktionieren QR-Erstellung & -Scan erst nachdem der Service Worker die CDN-Versionen einmal online gecached hat.


## v20 – GitHub Actions lädt Vendor-Libs automatisch
Du musst nichts manuell hochladen. Beim Deploy holt der Workflow:
- `assets/vendor/qrcode.min.js` (qrcodejs 1.0.0)
- `assets/vendor/jsQR.min.js` (jsQR 1.4.0)

Nach dem ersten erfolgreichen Deploy sind die Libraries im Build enthalten → **QR erzeugen & scannen funktionieren offline direkt ab erstem Start**.
