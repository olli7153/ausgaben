# Ausgaben

Monatliche Ausgaben als App für iPhone und Android. Alle freigegebenen Handys eines Bereichs sehen in Echtzeit dieselben Beträge, auch ohne Internet lässt sich weiterarbeiten.

App öffnen: https://olli7153.github.io/ausgaben/

## Wer hat Zugriff?
Hier liegt nur der Programmcode, keine Beträge und keine Namen. Die Daten liegen verschlüsselt in einer Firebase-Datenbank. Die Regeln in `firestore.rules` lassen jedes Handy nur in den Bereich, dem das Haupthandy es zugeteilt hat. Lesbar werden die Beträge erst mit dem Passwort des Bereichs.

Mit dem Masterpasswort kann das Haupthandy ein vergessenes Passwort zurücksetzen. Geht auch das Masterpasswort verloren, kann niemand die Daten wiederherstellen, deshalb regelmäßig unter **Sichern / Laden** eine Sicherung speichern.

## Einmalig einrichten
1. Auf https://console.firebase.google.com ein Projekt anlegen (kostenloser Spark-Tarif, Google Analytics aus).
2. **Authentication**: Anmeldemethode **E-Mail/Passwort** aktivieren, dann den Nutzer `ausgaben@example.com` mit einem langen, eigenen Passwort anlegen. Das ist das Passwort des Haupthandys.
3. **Firestore Database**: Datenbank erstellen, Standard-Edition, Standort in Europa, Produktionsmodus.
4. In Firestore unter **Regeln** den ganzen Inhalt von `firestore.rules` einfügen und veröffentlichen.
5. Eine Web-App (`</>`) hinzufügen und die Werte von `firebaseConfig` in `config.js` eintragen.
6. In diesem Repository: *Settings, Pages, Deploy from a branch, main, / (root)*.

Schritt 2 muss vor Schritt 4 fertig sein, damit niemand anderes das Hauptkonto anlegen kann.

## Auf dem Handy
- iPhone: in Safari öffnen, Teilen, **Zum Home-Bildschirm**. Android: in Chrome öffnen, ⋮, **App installieren**.
- Über das neue Symbol öffnen und erst dann anmelden oder Zugriff anfragen.
- Freigeben: auf dem Haupthandy **Einstellungen**, **Geräte und Bereiche**, Code vergleichen, Bereich wählen, **Freigeben**.

## Aufbau
`ausgaben.js` Oberfläche, `store.js` Anmeldung, Verschlüsselung und Abgleich, `merge.js` Zusammenführen gleichzeitiger Änderungen, `vendor/firebase.js` Firebase SDK (Apache-2.0).
