> [!NOTE]
> Fork for the deployment (AWS). Original repository: [TwNici/m324-gruppe1](https://github.com/TwNici/m324-gruppe1)
>
> Live: http://100.56.146.229 (only while the AWS Learner Lab is running)

# Web Rechner mit Stripe Anbindung

## Start Anleitung
```
cd app && npm install && npm run dev
```

## Stripe Webhook lokal
```
stripe listen --forward-to localhost:5173/api/stripe/webhook
```
Das angezeigte `whsec_…` als `STRIPE_WEBHOOK_SECRET` in `.env` eintragen und App neu starten · Nach einer Zahlung bekommt das Konto mit der Checkout-E-Mail den gekauften Plan

## Lint
```
cd app && npm run lint
```

## Format
```
cd app && npm run format:check
cd app && npm run format
```

## Test
```
cd app && npm test
```

## Docker
```
docker compose up --build
```
Oder `docker compose watch`, dann wird die App bei jeder Änderung in `app/` neu gebaut.

App läuft auf http://localhost:8080 · Stripe-Keys kommen aus `.env` · Konten bleiben im Volume `blayt-data`

Der Container `stripe` leitet die Stripe-Events an die App weiter (Stripe erreicht `localhost` nicht selbst). Nach einem Kauf wird der Plan dadurch automatisch freigeschaltet. `STRIPE_WEBHOOK_SECRET` aus `.env` wird dabei nicht gebraucht, die App bekommt das Secret direkt vom Forwarder.

## Funktionen
Unser Taschenrechner beherrscht die vier Grundrechenarten: 
- Addition 
- Subtraktion
- Multiplikation 
- Division

Zusätzlich lassen sich Quadratwurzeln ziehen sowie Zahlen quadrieren (x²) oder mit einem beliebigen Exponenten potenzieren (x^y).
Fakultät ist ebenfalls eine Option.

Einige dieser Funktionen liegen hinter einem Abo-Modell. Zusätzlich wird vor anzeigen eines Resultates, eine Zahlung via Stripe benötigt.

## Inspiration
Als Vorbilder dienten uns zwei sehr unterschiedliche Firmen: 
EA Sports, weil sie praktisch jede Funktion hinter einer Paywall verstecken, und Desmos, weil sie mathematische Formeln in einer übersichtlichen grafischen Oberfläche darstellen.

## Motivation
Ehrlich gesagt entstand dieses Projekt, weil wir für unser Modul eines umsetzen mussten. Die Welt braucht diesen Taschenrechner nicht wirklich.

# BBZBL Modul 324: Web-Applikation Template

Dieses Template dient als Vorlage zum Starten eures Projekts.

Ziel ist es ein Repository zu erstellen, welches, [wie das Muster](https://github.com/herrhodel/modul-324-muster) eine
Web-Applikation enthält, welche automatisch getestet, gebaut, released und deployed wird.

> [!NOTE]
> Die Web-Applikation muss in einem Ordner `/app` erstellt werden. Ansonsten müssen Folgescripts angepasst werden.

Je nach Thema, können vom Muster die Grundlagen kopiert und abgeändert werden.
Natürlich soll dieses Repo nicht nur ein Nginx sondern eine eigene Applikation beinhalten.

**Wieso nicht direkt das Muster als Grundlage?**

Dies war tatsächlich mal so. Die Erfahrung hat gezeigt, dass die Komplexität
das Verständnis erschwert. Die Idee ist, dass die einzelnen Schritte bewusster
umgesetzt werden und man nicht am Anfang vor lauter Bäume den Wald nicht mehr sieht.

In der ersten Woche wird bewusst das Muster bei allen zum Laufen gebracht. Dies
soll ermöglichen, dass ein Gesamtüberblick von Anfang an existiert.

> [!NOTE]
> Vorgegebene Ordnerstruktur
> Die Ordnerstruktur soll analog zum Muster aufgesetzt werden.
>
> Der Ordner `docs` wird von Anfang an benötigt und ist direkt im starter
> vorgegeben.
