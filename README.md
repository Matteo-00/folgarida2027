# Folgarida 2027 · Che pista prendo?

Mappa interattiva della Skiarea Campiglio (Folgarida, Marilleva, Madonna di Campiglio, Pinzolo).
Scegli da dove parti e a quale rifugio vuoi arrivare: il sito elenca le strade possibili, dalla più facile alla più difficile, con colore, lunghezza e tempo di ogni pista.

Online: https://matteo-00.github.io/folgarida2027/

- `tools/build.py` contiene piste, impianti, rifugi e punti della mappa. Dopo una modifica: `python3 tools/build.py` rigenera `data.js`.
- `app.js` calcola i percorsi e disegna la mappa. Nessuna dipendenza, nessuna chiave.

Lunghezze e tempi degli impianti: cartina ufficiale ski.it. Coordinate delle stazioni: © OpenStreetMap contributors, via OpenSkiMap (ODbL).
Sito non ufficiale: in pista valgono sempre i cartelli e le aperture del giorno.
