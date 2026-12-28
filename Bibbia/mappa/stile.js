/* Regole grafiche della mappa da vicino. Qui stanno colori, distanze e soglie di zoom:
   si possono ritoccare senza toccare il disegno (index.html). Distanze in pixel dello schermo.
   Sono effetti illustrativi: non rappresentano fondali, spiagge o vegetazione reali. */
'use strict';
window.STILE = {
  zoom: [9.2, 11.2],          // sotto il primo valore la mappa resta com'era; oltre il secondo lo stile e' pieno
  curve: true,                // coste, laghi e rive antiche morbide invece che a spigoli
  mare: {
    sfumatura: 48,            // distanza dalla riva a cui si arriva al colore del largo
    onde: [[8, .26], [16, .15], [26, .08]],   // [distanza dalla riva, intensita']
    spessoreOnda: 1.6,
  },
  riva: { sabbia: 7, forzaSabbia: .85, schiuma: 2.6, forzaSchiuma: .75, linea: 1.1 },
  terra: { grana: .5, rilievoVicino: .7, coloriVicino: .65 },   // le ultime due: quanto restano da vicino (1 = come da lontano)
  temi: {   // [colore, quanto pesa sul colore base del tema]
    light:     { riva: ['#9bd9ce', .55], largo: ['#3d7896', .26], sabbia: '#eeddb0', schiuma: '#ffffff', onda: '#ffffff', linea: '#6f8f86' },
    pergamena: { riva: ['#cfe2cc', .60], largo: ['#557f82', .35], sabbia: '#ead7a6', schiuma: '#fbf5e3', onda: '#fbf5e3', linea: '#8a7650' },
    dark:      { riva: ['#3f8188', .60], largo: ['#0d2230', .25], sabbia: '#6d6448', schiuma: '#6f969d', onda: '#8fc0ca', linea: '#8fb0a8' },
  },
  tre: {   // vista 3D (3d.html): disegno che imita il paesaggio; solo le quote vengono dai dati, il resto e' illustrativo
    accento: 1.3,                       // quanto si alzano i rilievi da vicino (1 = proporzioni vere)
    sole: { direzione: 255, altezza: 16 },
    terra: { suolo: [152, 126, 78], sabbia: [216, 180, 126], ocra: [172, 130, 70], verde: [92, 104, 52], bosco: [40, 62, 34],
             roccia: [138, 116, 98], rocciaScura: [82, 66, 62], ghiaia: [224, 210, 182], neve: [242, 245, 250], riva: [212, 196, 158] },
    luce: { ombra: [.36, .43, .64], sole: [1.62, 1.22, .76] },
    foschia: { vicina: [132, 150, 182], colore: [206, 206, 216], zenit: [92, 132, 186] },
    acqua: { fondo: [12, 32, 62], medio: [22, 54, 94], riva: [42, 104, 126] },
  },
};
