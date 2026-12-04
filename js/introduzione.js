
let data; // tabella del CSV: una riga = un incidente
let bolle = []; // lista con un oggetto per ogni incidente

// i quattro numeri grandi che crescono da soli.
// id = l'id del numero in index.html, sezione = l'id della sua schermata,
// obiettivo = il numero finale, dopo = cosa scrivo dopo il numero,
// arrivo = il fotogramma in cui sono arrivata alla schermata (-1 = non ancora arrivata)
let numeri = [
  { id: "percentuale-mediterraneo", sezione: "sezione-percentuali", obiettivo: 41, dopo: "%", arrivo: -1 },
  { id: "percentuale-annegati", sezione: "sezione-percentuali", obiettivo: 92, dopo: "%", arrivo: -1 },
  { id: "morti-confermati", sezione: "sezione-vittime", obiettivo: 12924, dopo: "", arrivo: -1 },
  { id: "morti-presunti", sezione: "sezione-vittime", obiettivo: 22768, dopo: "", arrivo: -1 },
];

let durataConta = 72; // quanti fotogrammi dura il conteggio: a 60 al secondo, circa 1.2 secondi

let bordo = 0; // quanto è acceso il bordo delle bolle: 0 = poco, 1 = molto

async function setup() {
  createCanvas(windowWidth, windowHeight);
  angleMode(DEGREES); // gli angoli sono in gradi

  data = await loadTable("assets/mediterraneo.csv", ",", "header");

  randomSeed(7); // così le posizioni "a caso" sono sempre le stesse

  for (let rowNumber = 0; rowNumber < data.getRowCount(); rowNumber++) {
    let bolla = {
      x: random(1), // posizione tra 0 e 1 (poi la moltiplico per la larghezza della finestra)
      y: random(1),
      totale: data.getNum(rowNumber, "total number of dead and missing"), // morti + dispersi
      fase: random(360), // serve solo per farla ondeggiare
      turno: random(1), // quando compare: 0 = subito, 1 = alla fine della pagina
    };
    bolle.push(bolla);
  }

  // prima le bolle grandi, così quelle piccole restano visibili sopra
  bolle.sort((a, b) => b.totale - a.totale);
}

function draw() {
  clear(); // canvas trasparente: sotto si vede lo sfondo blu 

  // 1,Calcola quanto ho scorso la pagina, 0 vuol dire che sei in cima, 1 che sei in fondo
  let altezzaPagina = select("body").size().height;
  let pagina = map(window.scrollY, 0, altezzaPagina - height, 0, 1);
  if (pagina < 0) {
    pagina = 0;
  }
  if (pagina > 1) {
    pagina = 1;
  }

 
  aggiornaNumeri();
  // funzione per far salire i numeri ogni volta che viene richiamata all'interno di draw

  //BOLLE - ANIMAZIONE
  
  // per fare in modo che il bordo delle bolle si accende piano quando sono nella sezione dei dispersi, poi si spegne piano
  let bordoObiettivo = 0;
  if (sezioneArrivata("sezione-vittime")) {
    bordoObiettivo = 1;
  }
  bordo = bordo + (bordoObiettivo - bordo) * 0.05; // per accendere il bordo delle bolle piano piano, invece che di colpo. 
  // a ogni fotogtamma il bordo prima si accende sempre di piu poi si spegne

  // all'inizio della pagina le bolle sobo il 15%, alla fine tutte
  let quante = map(pagina, 0, 1, 0.15, 1);

  // dimensioni: sqrt --> così l'AREA della bolla è proporzionale alle vittime
  let scala = (min(width, height) * 0.1) / sqrt(1022); // 1022 = vittime dell'incidente più grande

  // le bolle stanno dietro ai testi quindi prima di disegnarle richiamo i testi
  let testi = rettangoliTesti();

  // DISEGNO LE BOLLE
  // colore: all'inizio chiaro, scorrendo diventa blu scuro
  let rosso = map(pagina, 0, 1, 188, 24);
  let verde = map(pagina, 0, 1, 201, 41);
  let blu = map(pagina, 0, 1, 216, 74);
  //Uso map per trasformare la posizione dello scroll nei vslori colore
  // Mentre scorro le bolle passano gradualmente dal colore piu chiaro al più scuro

  for (let i = 0; i < bolle.length; i++) {
    let b = bolle[i];

    // la bolla compare quando "quante" supera il suo turno
    let comparsa = map(quante - b.turno, 0, 0.05, 0, 1); //prima 0 = non c'è
    if (comparsa > 1) {
      comparsa = 1; //poi 1= c'è
    }

    if (comparsa > 0) {
      // posizione della bolla in pixel, sin e cos la fanno ondeggiare
      let x = b.x * width + sin(frameCount * 0.6 + b.fase) * 10;
      let y = b.y * height + cos(frameCount * 0.6 + b.fase) * 8;
      let d = sqrt(b.totale) * scala;

      // trasparenza 
      let trasparenza = map(pagina, 0, 1, 64, 128) * comparsa;
      let trasparenzaBordo = (map(pagina, 0, 1, 90, 20) + 100 * bordo) * comparsa;

      // dietro ai testi la bolla diventa molto più trasparente, così le scritte si leggono
      if (dietroAUnTesto(x, y, testi)) {
        trasparenza = trasparenza * 0.2;
        trasparenzaBordo = trasparenzaBordo * 0.2;
      }

      fill(rosso, verde, blu, trasparenza);
      stroke(233, 238, 245, trasparenzaBordo); // bordo bianco
      strokeWeight(1);
      circle(x, y, d);
    }
  }
}


// ANIMAZIONE DEI NUMERI

// COUNT-UP: i numeri crescono DA SOLI da 0 al loro valore quando arrivo alla loro schermata.
// FRAMECOUNT (reference p5) = contatore fotogrammi il nimero sale da solo

function aggiornaNumeri() { // richiamo funzione fa salire i numeri
  for (let i = 0; i < numeri.length; i++) {
    let n = numeri[i];
// la funzione fa le seguenti cose:
    
// arrivo alla schermata: segno in che fotogramma sono arrivata (solo la prima volta)
    if (sezioneArrivata(n.sezione) && n.arrivo == -1) {
      n.arrivo = frameCount;
    }
    // sono andata via dalla schermata: torno a -1, così se ci ritorno il conteggio riparte
    if (!sezioneVisibile(n.sezione)) {
      n.arrivo = -1;
    }

    // quanto è andato avanti il numero a salire  0 = non partito, 1 = finito (72 forogrammi)
    let quanto = 0;
    if (n.arrivo != -1) {
      quanto = (frameCount - n.arrivo) / durataConta;
      if (quanto > 1) {
        quanto = 1;
      }
    }

    // EASE OUT cubic ( curva "outCubic" di CountUp.js): veloce all'inizio, lento alla fine,
    // così le ultime cifre si leggono
    let resto = 1 - quanto;
    quanto = 1 - resto * resto * resto; //per rendere il movimento dell'alzata del numero più smooth

    // ceil arrotonda per eccesso;
    //  NFC (funzione di p5) scrive 12924 come "12,924"
    // .html() cambia il testo dentro il paragrafo di index.html 
    select("#" + n.id).html(nfc(ceil(n.obiettivo * quanto)) + n.dopo);
  }
}

// Mi dice dove sono, in questo momento, il bordo di sopra e il bordo di sotto di una schermata.
function bordiSezione(id) {
  let sezione = select("#" + id);
  let sopra = sezione.position().y - window.scrollY; // position().y = dove sta nella pagina
  let sotto = sopra + sezione.size().height;
  return { sopra: sopra, sotto: sotto };
}

// vero se la sezione riempie quasi tutta la finestra
function sezioneArrivata(id) { //Risponde vero se la schermata riempie quasi tutta la finestr
  let s = bordiSezione(id);
  return s.sopra < height * 0.25 && s.sotto > height * 0.75;
}

// vero se almeno un pezzo della sezione si vede nella finestra
function sezioneVisibile(id) { //Risponde vero se anche solo un pezzetto della schermata è nella finestra
  let s = bordiSezione(id); 
  return s.sotto > 0 && s.sopra < height;
}

// una lista con un rettangolo per ogni paragrafo che in questo momento si vede
function rettangoliTesti() {
  let testi = [];
  let sezioni = selectAll(".schermata");
  for (let i = 0; i < sezioni.length; i++) {
    let sopraSezione = bordiSezione(sezioni[i].id()).sopra;
    let paragrafi = selectAll("p", sezioni[i]);

    for (let j = 0; j < paragrafi.length; j++) {
      let p = paragrafi[j];
      // la posizione del paragrafo è misurata dall'inizio della sua sezione
      let t = {
        x: p.position().x,
        y: sopraSezione + p.position().y,
        l: p.size().width,
        a: p.size().height,
      };
      if (t.y + t.a > 0 && t.y < height) {
        testi.push(t); // lo tengo solo se in questo momento si vede
      }
    }
  }
  return testi;
}

// vero se il punto (x, y) è sopra a un testo, o a meno di 30 px da un testo.
// è lo stesso controllo del rollover: il punto sta dentro il rettangolo?
function dietroAUnTesto(x, y, testi) {
  let margine = 30;
  for (let i = 0; i < testi.length; i++) {
    let t = testi[i];
    if (
      x >= t.x - margine && // non troppo a sinistra
      x <= t.x + t.l + margine && // non troppo a destra
      y >= t.y - margine && // non troppo in alto
      y <= t.y + t.a + margine // non troppo in basso
    ) {
      return true;
    }
  }
  return false;
}

// se la finestra cambia grandezza, anche il canvas si adatta
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}