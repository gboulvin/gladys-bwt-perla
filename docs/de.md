# BWT Perla

Überwachen Sie Ihren BWT Perla Enthärter in Gladys, lokal: Salzstand, Wasserverbrauch, Härte und Warnungen. Nichts verlässt Ihr Heimnetz.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **BWT Perla** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

1. Aktivieren Sie am Enthärter im Menü die lokale API (Firmware 2.02xx oder neuer) und registrieren Sie das Gerät in der BWT-App: So erhalten Sie den **Login-Code**.
2. Geben Sie im Tab **Konfiguration** die **IP-Adresse** des Enthärters (am besten fest im Router vergeben) und den **Login-Code** ein.
3. Klicken Sie auf **Verbindung testen** und speichern Sie. Das Aktualisierungsintervall beträgt standardmäßig 5 Minuten (mindestens 1 Minute).

## Verwendung

Öffnen Sie den Tab **Erkennung** und fügen Sie das Gerät **BWT Perla** hinzu. Es liefert den Status (0 OK, 1 Warnung, 2 Fehler), Salzstand und verbleibende Tage, Durchfluss, heute/diesen Monat/dieses Jahr behandeltes Wasser, das seit Inbetriebnahme verschnittene Wasser, die Eingangs- und Ausgangshärte (°fH) und die Anzahl der Regenerationen.

### Szenen und Dashboards

Auslöser:

- **Regeneration abgeschlossen**: Der Regenerationszähler ist gestiegen (Variablen: Anzahl, Salzstand).
- **Salz wird knapp**: Der Salzstand ist unter 15 % gefallen (Variablen: Salzstand, verbleibende Tage).
- **Status geändert**: Der Enthärter wechselte zwischen OK, Warnung und Fehler; Filter nach neuem Status (Variablen: Status, Fehlercodes).

Aktion: **Enthärter aktualisieren** liest den Enthärter sofort und liefert Salzstand, heute behandeltes Wasser und Status.

Widget **BWT Perla Enthärter**: Salzanzeige, heute behandeltes Wasser, Status, Salztage, Härte ein/aus und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-bwt-perla/issues).
