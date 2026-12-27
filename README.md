# Ascandir - DnD5e Persistent Thrown Weapons/Items

Foundry VTT Modul für **dnd5e 6.x** (getestet gegen Foundry v14.369.1 / dnd5e 6.0.6).

Geworfene Waffen verschwinden nicht mehr einfach:

- **Wurf-Animation** – Speere fliegen mit der Spitze voraus, Äxte und Hämmer drehen sich, Dolche wirbeln schnell. Alle Spieler sehen die Animation.
- **Treffer** – die Waffe bleibt im Gegner stecken: Sie wandert in sein Inventar (kann also nach dem Tod gelootet werden, z. B. mit Corpse Loot) und ist als kleines Symbol am Token zu sehen.
- **Herausziehen** – Doppelklick auf das steckende Symbol (mit eigenem Token in Reichweite). Das zählt als Angriff mit der Waffe: Angriffswurf gegen die RK, bei Treffer Schadenswurf. Ob der Schaden automatisch abgezogen wird oder nur als Chatkarte erscheint, stellt der SL ganz oben in den Moduleinstellungen ein. Die Waffe landet im Inventar des Herausziehenden.
- **Fehlwurf** – die Waffe landet als kleines Token in der Nähe des Ziels auf dem Boden. **Patzer (natürliche 1)** – sie fliegt deutlich weiter weg.
- **Aufheben** – Doppelklick auf die liegende Waffe (eigenen Token in Reichweite ausgewählt). Hatte der Charakter die Waffe vorher, wird der Stapel einfach wieder aufgefüllt.
- **Alle Waffen werfbar** – Nahkampfwaffen ohne die Eigenschaft „Wurfwaffe“ bekommen im Angriffsdialog den Modus „Geworfen (improvisiert)“. Greifst du ein Ziel außerhalb deiner Reichweite an, ist im Angriffsdialog automatisch „Geworfen“ vorausgewählt – Wurf und Chatkarte passen dann zusammen.
- **Ausgenommen**: Munition und Waffen mit Munition (Bögen, Armbrüste, Schleudern) sowie Darts/Wurfpfeile (Liste in den Einstellungen anpassbar). Waffen mit der Eigenschaft „Zurückkehrend“ fliegen hin und zurück und bleiben nicht liegen.

## Gebundene Waffen (Waffenbund, Pakt der Klinge …)

- **Binden über dnd5e:** Bindet der Charakter die Waffe mit seinem Merkmal (Warbond, Weapon Bond, Pakt der Klinge – Waffe ins Merkmal ziehen), erkennt das Modul die Verzauberung auf der Waffe und behandelt sie automatisch als gebunden.
- **Binden von Hand** (für Merkmale ohne Verzauberung): Rechtsklick auf die Waffe im Inventar → „Waffe binden (zurückrufbar)“. Genauso wieder lösen.
- **Zurückrufen:** Ist die gebundene Waffe weg (steckt im Gegner, liegt am Boden, hat jemand anderes aufgehoben oder gelootet), erscheint im Token-Menü (Rechtsklick auf den eigenen Token) ein Knopf mit dem Waffenbild. Klick → die Waffe fliegt animiert zurück in die Hand, ohne Angriff und ohne Schaden. Im Chat steht „(Bonusaktion)“ – erzwungen wird das nicht.
- **Über das Klassenmerkmal:** Benutzt der Charakter sein Merkmal (z. B. „Warbond“, „Weapon Bond“, „Pakt der Klinge“) auf dem Charakterbogen, kehrt eine gebundene Waffe zurück. Sind mehrere unterwegs, fragt ein Fenster, welche (eine pro Bonusaktion). Die Namen sind in den Einstellungen anpassbar.
- **Per Doppelklick:** Doppelklick auf die eigene gebundene Waffe (im Gegner oder am Boden). In Reichweite wird sie normal aufgehoben bzw. herausgezogen, außer Reichweite wird sie zurückgerufen.
- **Einstellung „Gebundene Waffen“:** „Von Hand zurückrufen“ (Standard) oder „Kehrt nach dem Wurf sofort zurück“ (wie eine zurückkehrende Waffe).

## Zusammenspiel mit anderen Modulen

- **Darshyne's Automation Suite (DAS):** Ist DAS · Loot & Trade mit „Wurfwaffen“ aktiv, übernimmt DAS den Wurf: Animation, Steckenbleiben im Ziel und Liegenbleiben als DAS-Haufen. Dieses Modul schaltet dann seine eigene Animation und seine Bodenwaffen ab und ergänzt nur, was DAS fehlt:
  - Steckt die Waffe im Gegner, sieht man sie am Token und kann sie per Doppelklick **herausziehen**. Das ist ein Angriff, den DAS wie jeden anderen Angriff auswertet (Schaden und Anwenden nach euren DAS-Regeln); die Einstellung „Schaden automatisch abziehen“ dieses Moduls greift dann nicht.
  - Die geworfene Waffe wird beim Werfer **gelöscht, sobald die Anzahl 0 ist** (erst nachdem DAS seine Kopie angelegt hat).
  - **Gebundene Waffen** (Warbond, Pakt der Klinge …) behalten ihre Bindung im Gegner und im DAS-Haufen. Das Zurückrufen holt sie, **rüstet sie direkt aus** und legt sie zurück in ihr Waffenset im Ascandir Combat HUD (auch nach dem Aufheben aus einem DAS-Haufen).
  - Einstellung „Zusammenspiel mit DAS“: Automatisch (Standard) oder Aus.

- **Ascandir - Combat HUD:** Lag die geworfene Waffe in einem Waffenset (I–III), kommt sie beim Aufheben, Herausziehen oder Zurückrufen automatisch wieder in denselben Slot. War sie im aktiven Set ausgerüstet, wird sie wieder ausgerüstet.

- **Corpse Loot:** Lebt der Gegner noch, fragt ein Doppelklick auf ihn, ob du eine steckende Waffe herausziehen oder etwas anderes tun willst (z. B. bestehlen). Bei „Andere Aktion“ einfach nochmal doppelklicken. Ist der Gegner tot, übernimmt Corpse Loot wie gewohnt – die Waffe liegt dann in seinem Inventar.

## Ablauf am Tisch

1. Ziel anvisieren (Taste T), dann normal mit der Waffe angreifen und im Angriffsdialog „Geworfen“ wählen.
2. Treffer → Waffe steckt im Gegner. Fehlwurf → Waffe liegt am Boden.
3. Zum Aufheben/Herausziehen den eigenen Token auswählen und doppelt auf die Waffe klicken.

Ein Spielleiter muss online sein, damit Waffen liegen bleiben bzw. stecken können.

## Installation

Manifest-URL in Foundry unter *Module installieren*:

```
https://github.com/Ascandir/Ascandir---Persistent-Thrown-Weapons-Items/releases/latest/download/module.json
```

## Einstellungen

Alle Einstellungen findest du unter *Spieleinstellungen → Module konfigurieren → Ascandir - DnD5e Persistent Thrown Weapons/Items* (Reichweiten, Streuung, Größen, Flugstile per Stichwort, Chat-Meldungen, Animation pro Client).
