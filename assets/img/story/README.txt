Pladsholder-mappe til designbibliotekets fotografier (Premium Story,
Cinematic Hero, Business Split, Premium Cards).

Der er IKKE leveret eller godkendt rigtig fotografi endnu. Indtil da
viser hvert modul automatisk et elegant, tema-baseret gradient-pladsholder
(se css/design-library.css) — aldrig en påstand om, at pladsholderen
viser en rigtig kunde eller medarbejder.

Sådan tilføjes rigtig fotografi, uden kodeændringer:

1. Optimér billedet til WebP (anbefalet bredde: 1600-2000px, kvalitet
   70-80). Alle moderne browsere og GitHub Pages understøtter WebP.
2. Navngiv filen efter stien angivet i data/config.json / data/products.json
   (feltet "photo"), fx:
     assets/img/story/lager.webp
     assets/img/story/logistik.webp
     assets/img/story/virksomhed.webp
     assets/img/story/teknologi.webp
     assets/img/story/foreningsliv.webp
3. Læg filen i denne mappe (eller den sti feltet "photo" peger på).

Så snart filen findes, erstatter den automatisk gradient-pladsholderen —
intet i css/js skal ændres. Findes filen ikke, falder modulet umærkeligt
tilbage til pladsholderen (onerror-håndtering i js/design-library.js).

Temaer i brug: warehouse (lager), logistics (logistik), business
(virksomheder), technology (teknologi), association (foreningsliv) —
svarende til billedtemaerne nævnt i V4.1-designbriefet.
