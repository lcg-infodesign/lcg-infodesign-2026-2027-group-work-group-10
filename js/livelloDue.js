let data; // tabella del CSV
let rotta = "Central Mediterranean"; // rotta mostrata quando l'indirizzo non ne indica una
let anno = 2023; // anno mostrato quando l'indirizzo non ne indica uno
let incidenti = []; // tutti gli incidenti del CSV, di tutte le rotte e di tutti gli anni
let bolle = []; // bolle che mostrano gli incidenti dell'anno e della rotta scelti
let totaleVittime = 0;

// cosa c'è sotto il mouse, condizioni di partenza (quindi sotto il mouse non c'è nulla)
let bollaSopra = null;
let annoSopra = -1;
let rottaSopra = -1;
let linkSopra = false;

// le tre possibili rotte
let rotte = ["Western Mediterranean", "Central Mediterranean", "Eastern Mediterranean"];
// i mesi dell'anno, scritti sotto le bolle
let mesi = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
// nomi mesi per esteso (nella finestra dell'incidente)
let nomi_mesi = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// quanti giorni dell'anno sono già passati quando inizia ogni mese (gennaio 0, febbraio 31, marzo 59...)
let giorniPrima = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

// misure pensate per una finestra di 1440 x 900
let altezza_header = 57; // ha altezza fissa, il canvas inizia sotto

// variabili per le dimensioni del testo
let testoHeader = 56; // numero grande
let testoPrincipale = 22; // parole sotto i numeri, vittime nella finestrella
let testoSecondario = 14; // scritte piccole
let testoTitolo = 36; // rotta scelta e totale vittime
let sinistra = 40; // inizio della linea del tempo (1 gennaio)
let destra = 1400; // fine della linea del tempo (31 dicembre)
let yCentro = 540; // linea centrale: le bolle si appoggiano sopra e sotto
let metaAltezza = 255; // quanto possono allontanarsi le bolle dalla linea centrale, sopra o sotto
let yMesi = 822; // linea di base dei nomi dei mesi, sotto le bolle
let diametroMinimo = 7; // così anche gli incidenti con una vittima si vedono
let spazio = 1.5; // spazio vuoto tra due bolle
let scalaBolle = 1.6; // ingrandisce bolle, pallini e legenda (1 = come prima)
let fattore = 1; // fattore di partenza è 1, ma se le bolle non ci stanno in altezza le rimpicciolisco tutte (vedi disponiBolle)

// movimento delle bolle scure (perché i pallini dentro si muovono insieme alla loro bolla, non hanno un movimento proprio)
let ampiezzaMovimento = 1.5; // quanto può spostarsi al massimo una bolla scura dal suo posto
let velocitaMovimento = 0.02; // velocità massima di una bolla a ogni fotogramma 
// variabili per le bolle interne
let diametroGrande = 4.8; // pallino da 10 persone
let diametroPiccolo = 1.8; // pallino da 1 persona
let spazioPallini = 1; // spazio vuoto tra due pallini
let margineBolla = 3; // spazio tra i pallini e il bordo della bolla

// colori
let bianco = "#ffffff";
let chiaro = "#ffffff";
let rosso = "#de4c55"; // confirmed dead
let biancoDispersi = [255, 255, 255, 100]; // assumed to be dead: bianco semitrasparente
let bolla = "#0b1626"; // colore delle bolle, lo stesso del livello 1
let scuro = "#0b1626"; // testi dentro la finestra, come nel livello 1
let grigioScuro = "#4a5a70"; // testi secondari dentro la finestra, come nel livello 1

async function setup() {
  createCanvas(windowWidth, windowHeight);
  // aspetto il caricamento del CSV con i dati
  data = await loadTable("assets/mediterraneo.csv", ",", "header");
  leggiIncidenti();
  // carico anche il font nelle dimensioni che mi serve, così esce subito quello
  await document.fonts.load('400 16px "Sora"');

  // rotta e anno dall'indirizzo, se ci sono e sono validi
  let parametri = getURLParams();
  if (parametri.rotta) {
    let richiesta = decodeURIComponent(parametri.rotta);
    for (let i = 0; i < rotte.length; i++) {
      if (rotte[i] == richiesta) {
        rotta = richiesta;
      }
    }
  }
  if (parametri.anno) {
    let richiesto = int(parametri.anno);
    if (richiesto >= 2014 && richiesto <= 2026) {
      anno = richiesto;
    }
  }

  // scelgo gli incidenti da mostrare, quelli della rotta e dell'anno scelti e li carico PRIMA
  scegliIncidenti();
}

function draw() {
  clear();
  textFont("Sora");
  noStroke();

  // gli elementi che ritornano in tutte le pagine
  disegnaBreadcrumb();
  disegnaNumeri();
  disegnaRotte();
  disegnaAnni();
  // la linea del tempo con le bolle
  disegnaMesi();
  disegnaBolle();
  disegnaLegenda();
  disegnaFinestra(); // per ultima, così sta sopra a tutto

  // manina quando il mouse è su un link, una rotta, un anno o una bolla
  if (linkSopra || rottaSopra != -1 || annoSopra != -1 || bollaSopra != null) {
    cursor(HAND);
  } else {
    cursor(ARROW);
  }
}

function mousePressed() {
  // link del breadcrumb
  if (linkSopra) {
    window.location.href = "livello-1.html";
  }
  // rotta cliccata
  if (rottaSopra != -1) {
    rotta = rotte[rottaSopra];
    scegliIncidenti();
    history.replaceState(null, "", "livello-2.html?rotta=" + rotta + "&anno=" + anno);
  }
  // anno cliccato
  if (annoSopra != -1) {
    anno = annoSopra;
    scegliIncidenti();
    // aggiorno l'indirizzo, così tornando indietro ritrovo questo anno
    history.replaceState(null, "", "livello-2.html?rotta=" + rotta + "&anno=" + anno);
  }
  // bolla cliccata: apro il livello 3 con il suo incidente
  if (bollaSopra != null) {
    window.location.href = "livello-3.html?id=" + bollaSopra.id;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// da ogni riga del CSV creo un oggetto con i dati che mi servono
function leggiIncidenti() {
  for (let i = 0; i < data.getRowCount(); i++) {
    // la data è scritta come anno-mese-giorno, quindi la divido in pezzi
    let pezzi = data.getString(i, "incident date").split("-");
    let mese = int(pezzi[1]) - 1; // da 0 (gennaio) a 11 (dicembre)
    let giorno = int(pezzi[2]); // da 1 a 31

    let incidente = {
      id: data.getString(i, "main id"), // serve per aprire il livello 3
      rotta: data.getString(i, "migration route"),
      anno: data.getNum(i, "incident year"),
      mese: mese,
      giorno: giorno,
      giornoAnno: giorniPrima[mese] + giorno, // da 1 (1 gennaio) a 365, decide la x della bolla
      morti: numero(i, "number of dead"),
      dispersi: numero(i, "minimum estimated number of missing"),
      vittime: numero(i, "total number of dead and missing"),
      luogo: data.getString(i, "location of incident"),
    };
    incidenti.push(incidente); // pusha tutte queste cose in un array, valide per ogni incidente, da usare dopo
  }
}

// tengo solo gli incidenti della rotta e dell'anno scelti e sommo le loro vittime
function scegliIncidenti() {
  bolle = [];
  totaleVittime = 0;
  for (let incidente of incidenti) {
    if (incidente.rotta == rotta && incidente.anno == anno) {
      bolle.push(incidente);
      totaleVittime = totaleVittime + incidente.vittime;
    }
  }

  // qui dopo aver preso gli incidenti, dispongo le bolle
  disponiBolle();
}

// grandezza e posto di ogni bolla, in misure pensate per 1440 x 900
function disponiBolle() {
  randomSeed(99); // così i pallini stanno sempre negli stessi punti

  // grandezza di ogni bolla
  for (let b of bolle) {
    // i pallini dentro la bolla (calcolo anche quanto spazio occupano)
    b.pallini = preparaPallini(b);
    // l'area cresce come le vittime, per questo la radice quadrata;
    // se i pallini non ci stanno (succede negli incidenti piccoli), la bolla diventa grande quanto basta
    b.diametro = max(diametroMinimo, 3.036 * sqrt(b.vittime), 2 * (b.raggioPallini + margineBolla));
    // la x non cambia mai: è il giorno dell'incidente sulla linea del tempo
    b.x = xGiorno(b.giornoAnno);
  }

  /* animazione, dove ogni bolla parte da un punto a caso e ha una sua velocità a caso,
  così non si muovono tutte insieme (lo calcolo dopo i pallini, così i pallini restano dove erano)
  ma sempre entro determinati "limiti" stabiliti con velocitaMovimento */
  for (let b of bolle) {
    b.spostamentoX = random(-1, 1); // dove si trova ora in orizzontale: -1 = tutta a sinistra, 1 = tutta a destra
    b.spostamentoY = random(-1, 1); // dove si trova ora in verticale: -1 = tutta in alto, 1 = tutta in basso
    b.velocitaX = random(-velocitaMovimento, velocitaMovimento); // quanto si sposta a ogni fotogramma (negativa = verso sinistra)
    b.velocitaY = random(-velocitaMovimento, velocitaMovimento); // (negativa = verso l'alto)
  }

  /* provo a sistemare le bolle, se escono dallo spazio sopra o sotto la linea,
  le rimpicciolisco tutte del 10% e riprovo (al massimo 15 volte) */
  fattore = scalaBolle; // parto dalle bolle ingrandite QUINDI di base stanno a 1.6, non alla loro dimensione reale
  for (let tentativo = 0; tentativo < 15; tentativo++) {
    let altezzaMassima = provaPosizioni();
    if (altezzaMassima <= metaAltezza) { // in questo caso la loro altezza massima non supera 255
      return; // ci stanno e ho finito
    }
    fattore = fattore * 0.9;
  }
}

// mette le bolle una alla volta e restituisce quanto si allontana dalla linea la bolla più lontana
function provaPosizioni() {
  let messe = []; // bolle già messe al loro posto
  let altezzaMassima = 0;

  /* prima le bolle grandi, poi le piccole, così le grandi restano vicine alla linea centrale
  (quindi prima quelle con almeno 100 vittime, poi da 30 a 99, poi da 10 a 29, poi le altre)
  ((perché altrimenti se quelle grandi si allontanano troppo risulta un po' squilibrato)) */
  let soglie = [100, 30, 10, 0]; // soglie di vittime x disegnare le bolle
  let limiteSopra = 100000; // numero altissimo così la prima volta prende tutte le bolle con almeno 100 vittime
  for (let k = 0; k < soglie.length; k++) {
    for (let b of bolle) {
      if (b.vittime >= soglie[k] && b.vittime < limiteSopra) {
        b.y = postoLibero(b, messe); // la y più vicina alla linea centrale dove la bolla non tocca quelle già messe
        messe.push(b); // pusho la bolla appena messa, così le prossime non la toccano
        // distanza dalla linea del bordo più lontano della bolla
        altezzaMassima = max(altezzaMassima, abs(b.y - yCentro) + (b.diametro * fattore) / 2);
      }
    }
    limiteSopra = soglie[k]; // così la prossima volta prende solo le bolle con meno vittime della soglia appena usata
  }
  return altezzaMassima; // quanto si allontana dalla linea la bolla più lontana, per capire se ci stanno tutte
}

// la y più vicina alla linea centrale dove la bolla non tocca quelle già messe.
// provo sulla linea, poi alterno sopra e sotto allontanandomi 
function postoLibero(b, messe) {
  // tengo solo le bolle abbastanza vicine in orizzontale da poterla toccare
  let vicine = []; // array di bolle già messe che sono vicine a quella che sto mettendo
  for (let v of messe) {
    let distanza = ((v.diametro + b.diametro) * fattore) / 2 + spazio; 
    // la distanza è la metà della somma dei diametri delle due bolle, più lo spazio vuoto tra le due bolle
    if (abs(v.x - b.x) < distanza) { // se la distanza tra i centri delle bolle (x) è minore della dist minima...
      vicine.push(v); // ...la bolla viene pushata nell'array
    }
  }

  // qui calcolo la y del centro della bolla alternando tra sopra e sotto 
  for (let passo = 0; passo < 800; passo++) { // passo 800 vuol dire 400 sopra e 400 sotto
    // 0, poi +1, -1, +2, -2...
    let y = ceil(passo / 2); 
    if (passo % 2 == 0) { // questo vuol dire che è PARI quindi sopra (negativo)
      y = -y;
    }
    y = yCentro + y;

    // check finale per vedere se x e y scelte vanno bene (se ci sta una bolla senza toccarne altre)
    let libero = true;
    for (let v of vicine) {
      let distanza = ((v.diametro + b.diametro) * fattore) / 2 + spazio; // abbiamo detto distanza minima centri
      let dx = v.x - b.x; // in orizzontale
      let dy = v.y - y; // e in verticale
      if (dx * dx + dy * dy < distanza * distanza) { // teorema di Pitagora x ipotenusa !! guardare disegni sul blocco
        libero = false;
      }
    }
    if (libero) {
      return y;
    }
  }
  return yCentro; // se proprio non trova posto resta sulla linea
}

// pallini di un incidente sparsi dentro un cerchio: prima i confirmed dead, che restano al centro, poi gli assumed to be dead intorno
function preparaPallini(b) {
  let pallini = [];
  /* aggiunge prima i pallini dei morti, grandi (grande = true, morto = true) e piccoli (grande = false, morto = true),
  poi quelli dei dispersi, grandi (grande = true, morto = false) e piccoli (grande = false, morto = false) */
  aggiungiPallini(pallini, floor(b.morti / 10), true, true); // questo x i morti GRANDI
  aggiungiPallini(pallini, b.morti % 10, false, true); // questo x i morti PICCOLI
  aggiungiPallini(pallini, floor(b.dispersi / 10), true, false); // x i dispersi GRANDI
  aggiungiPallini(pallini, b.dispersi % 10, false, false); // x i dispersi PICCOLI

  let messi = []; // pallini già al loro posto
  let raggio = 0; // cerchio in cui cerco un posto, si allarga quando non lo trovo
  b.raggioPallini = 0;
  // stabilisce il diametro dei vari pallini
  for (let p of pallini) {
    p.diametro = diametroPiccolo;
    if (p.grande) {
      p.diametro = diametroGrande;
    }

    let trovato = false;
    let tentativi = 0;
    while (!trovato) {
      // un punto a caso dentro il quadrato, lo tengo solo se è dentro il cerchio
      p.x = random(-raggio, raggio);
      p.y = random(-raggio, raggio);
      trovato = p.x * p.x + p.y * p.y <= raggio * raggio;
      // e solo se non tocca i pallini già messi
      for (let q of messi) {
        if (dist(p.x, p.y, q.x, q.y) < (p.diametro + q.diametro) / 2 + spazioPallini) {
          trovato = false;
        } // in questo caso non va bene e torna a cercare un altro punto a caso
      }
      // dopo 30 tentativi senza posto allargo un pochino il cerchio
      tentativi = tentativi + 1;
      if (!trovato && tentativi % 30 == 0) {
        raggio = raggio + 0.2;
      }
    }
    messi.push(p);
    // quanto è lontano dal centro il bordo del pallino più esterno
    b.raggioPallini = max(b.raggioPallini, dist(0, 0, p.x, p.y) + p.diametro / 2);
  }
  return pallini;
}

// aggiunge "quanti" pallini uguali alla lista: grandi o piccoli, morti o dispersi
function aggiungiPallini(pallini, quanti, grande, morto) {
  for (let i = 0; i < quanti; i++) {
    pallini.push({ grande: grande, morto: morto, x: 0, y: 0 }); // la posizione sarà calcolata dopo
  }
}

// linee che dividono i mesi e nomi dei mesi in basso
function disegnaMesi() {
  let s = scala();
  noStroke();
  fill(255, 255, 255, 50); // bianco trasparente, come le linee della griglia

  // linee verticali: una all'inizio di ogni mese e una alla fine di dicembre
  for (let mese = 0; mese <= 12; mese++) {
    let x = destra; // dopo dicembre
    if (mese < 12) {
      x = xGiorno(giorniPrima[mese] + 0.5); // inizio del mese
    }
    rect(px(x) - 0.5, py(275), 1, py(yMesi - 18) - py(275));
  }

  // nomi dei mesi SOTTO le bolle, al centro di ogni colonna
  textAlign(CENTER, BASELINE);
  textSize(max(testoSecondario * s, 10)); // minimo 10 px
  textStyle(NORMAL);
  fill(chiaro);
  for (let mese = 0; mese < 12; mese++) {
    let inizio = xGiorno(giorniPrima[mese] + 0.5);
    let fine = destra;
    if (mese < 11) {
      fine = xGiorno(giorniPrima[mese + 1] + 0.5);
    }
    text(mesi[mese], px((inizio + fine) / 2), py(yMesi));
  }
}

// un cerchio scuro per ogni incidente, con dentro i suoi pallini
function disegnaBolle() {
  let s = scala();

  // in caso non sia avvenuto nessun incidente, lo scrivo al posto delle bolle
  if (bolle.length == 0) {
    fill(chiaro);
    textAlign(CENTER, CENTER);
    textSize(testoPrincipale * s);
    text("No incidents recorded on this route in " + anno, width / 2, py(yCentro));
    return;
  }

  let sb = s * fattore; // scala delle bolle (più piccola se ho dovuto rimpicciolirle)
  for (let b of bolle) {
    // la bolla scura si sposta un pochino dal suo posto
    muoviBolla(b);
    let mossa = spostamento(b, sb); // ha come parametro la bolla e la scala delle bolle, restituisce di quanto si è spostata in px della finestra
    let xBolla = px(b.x) + mossa.x; // centro della bolla in questo momento
    let yBolla = py(b.y) + mossa.y;
    noStroke();
    fill(bolla);
    circle(xBolla, yBolla, b.diametro * sb);
    // i pallini seguono la bolla e stanno sempre nello stesso punto rispetto al suo centro
    for (let p of b.pallini) {
      disegnaPallino(p, xBolla + p.x * sb, yBolla + p.y * sb, sb);
    }
  }
}

// animazione dove a ogni fotogramma la bolla si sposta un poco con la sua velocità (scelta a caso) e la chiamo una sola volta per fotogramma, in disegnaBolle
function muoviBolla(b) { // definisco spostamenti lungo gli assi x e y
  b.spostamentoX = b.spostamentoX + b.velocitaX;
  b.spostamentoY = b.spostamentoY + b.velocitaY;

  // quando arriva al bordo (1 o -1) torna indietro QUINDI
  if (b.spostamentoX > 1) { // se supera il bordo destro
    b.spostamentoX = 1;
    b.velocitaX = -b.velocitaX;
  }
  if (b.spostamentoX < -1) { // se supera il bordo sinistro
    b.spostamentoX = -1;
    b.velocitaX = -b.velocitaX;
  }
  if (b.spostamentoY > 1) { // se supera il bordo in basso
    b.spostamentoY = 1;
    b.velocitaY = -b.velocitaY;
  }
  if (b.spostamentoY < -1) { // se supera il bordo in alto
    b.spostamentoY = -1;
    b.velocitaY = -b.velocitaY;
  }
}

// di quanto è spostata adesso una bolla scura rispetto al suo posto (in px della finestra):
// lo spostamento (tra -1 e 1) per quanto può spostarsi al massimo
function spostamento(b, sb) {
  let ampiezza = ampiezzaMovimento * sb; // quanto si sposta al massimo, nella scala delle bolle
  return { x: b.spostamentoX * ampiezza, y: b.spostamentoY * ampiezza };
}

// rosso = confirmed dead, bianco semitrasparente = assumed to be dead
function disegnaPallino(p, x, y, s) {
  let colore = biancoDispersi; // metto come colore di default quello dei dispersi, che è bianco semitrasparente
  if (p.morto) { // se invece questo pallino è un morto, allora diventa rosso
    colore = rosso;
  }
  let diametro = diametroPiccolo; // pallino di default piccolo
  if (p.grande) { // se invece questo pallino indica 10 persone, allora diventa grande
    diametro = diametroGrande;
  }
  noStroke();
  fill(colore);
  circle(x, y, diametro * s);
}

// finestra bianca con i dati della bolla sotto il mouse
function disegnaFinestra() {
  let s = scala();
  let m = width * 0.0278;
  let sb = s * fattore; // scala delle bolle

  // cerco la bolla sotto il mouse
  bollaSopra = null;
  for (let b of bolle) {
    let mossa = spostamento(b, sb); // la bolla scura in questo momento è un po' spostata
    if (dist(mouseX, mouseY, px(b.x) + mossa.x, py(b.y) + mossa.y) < (b.diametro * sb) / 2 + 2) {
      bollaSopra = b;
    }
  }
  if (bollaSopra == null) {
    return;
  }
  let b = bollaSopra;

  // la bolla sotto il mouse ha un bordo bianco, che segue la bolla mentre si muove
  let mossa = spostamento(b, sb);
  noFill();
  stroke(bianco);
  strokeWeight(1.5);
  circle(px(b.x) + mossa.x, py(b.y) + mossa.y, b.diametro * sb);
  noStroke();

  // testi della finestra
  let quando = b.giorno + " " + nomi_mesi[b.mese] + " " + b.anno;
  let vittime = conVirgola(b.vittime) + " victims"; // la funzione conVirgola serve x i numeri grandi, sta in fondo al codice
  let morti = conVirgola(b.morti) + " confirmed dead";
  let dispersi = conVirgola(b.dispersi) + " assumed to be dead";

  // larghezza: la scritta più lunga + 16 di margine a sinistra e 16 a destra, massimo 260 (tutto scalabile)
  textStyle(NORMAL);
  textSize(testoPrincipale * s);
  let lunghezza = textWidth(vittime);
  textSize(testoSecondario * s);
  lunghezza = max(lunghezza, textWidth(dispersi));
  let larghezzaF = max(lunghezza + 32 * s, 200 * s);
  larghezzaF = min(larghezzaF, 260 * s);
  let larghezzaTesto = larghezzaF - 32 * s;

  // il luogo può essere lungo e va a capo, qui conto più o meno quante righe occupa
  textSize(testoSecondario * s);
  let righeLuogo = ceil(textWidth(b.luogo) / (larghezzaTesto * 0.9)); // arrotonda per eccesso il num di righe
  let altezzaF = (114 + righeLuogo * 18) * s; // altezza della finestra: 114 px + 18 px per ogni riga del luogo

  // la finestra segue il mouse però non lo copre quindi è un pochino spostata a dx e in basso
  let xF = mouseX + 15 * s;
  let yF = mouseY + 15 * s;

  // se esce a destra o in basso, si sposta dall'altra parte del mouse
  if (xF + larghezzaF > width - m) {
    xF = mouseX - 15 * s - larghezzaF;
  }
  if (yF + altezzaF > height) {
    yF = mouseY - 15 * s - altezzaF;
  }

  // riquadro bianco, che va messo dopo perché le sue dimensioni dipendono dai testi dentro
  fill(bianco);
  rect(xF, yF, larghezzaF, altezzaF, 8 * s);

  let xT = xF + 16 * s;
  textAlign(LEFT, TOP); // testi allineati a sinistra e in alto

  fill(grigioScuro); // data
  textSize(testoSecondario * s);
  text(quando, xT, yF + 13 * s);

  fill(scuro); // vittime
  textSize(testoPrincipale * s);
  text(vittime, xT, yF + 31 * s);

  textSize(testoSecondario * s); // confirmed dead e assumed to be dead
  text(morti, xT, yF + 65 * s);
  text(dispersi, xT, yF + 81 * s);

  fill(grigioScuro); // luogo, va a capo se è troppo lungo
  textSize(testoSecondario * s);
  text(b.luogo, xT, yF + 101 * s, larghezzaTesto);
}

// legenda in basso, più grande. a sinistra cosa è una bolla, a destra cosa sono i pallini
function disegnaLegenda() {
  let s = scala();
  let y = py(868); // come nel livello 1, i testi e simboli sono centrati sulla stessa y
  let ySimboli = y;
  let grande = 2; // nella legenda i pallini sono disegnati il doppio, così si vedono bene

  textSize(max(testoSecondario * s, 12)); // minimo 12 px
  textStyle(NORMAL);
  noStroke();

  // a sinistra ho una bolla scura e la spiegazione
  fill(bolla);
  circle(px(sinistra) + 9 * s, ySimboli, 18 * s);
  textAlign(LEFT, CENTER);
  fill(chiaro);
  text("Each bubble is one incident, sized by its victims", px(sinistra) + 26 * s, y);

  // a destra parto dal margine e vado verso sinistra, prima i due colori poi le due grandezze
  textAlign(RIGHT, CENTER);
  let x = px(destra);

  // assumed to be dead: pallino bianco
  fill(chiaro);
  text("assumed to be dead", x, y);
  x = x - textWidth("assumed to be dead") - 14 * s; // mi sposto a sinistra del testo
  fill(biancoDispersi);
  circle(x, ySimboli, diametroGrande * grande * scalaBolle * s);
  x = x - 32 * s; // spazio prima della voce dopo

  // confirmed dead: pallino rosso
  fill(chiaro);
  text("confirmed dead", x, y);
  x = x - textWidth("confirmed dead") - 14 * s;
  fill(rosso);
  circle(x, ySimboli, diametroGrande * grande * scalaBolle * s);
  x = x - 32 * s - 24 * s; // qui un po' più di spazio, x staccare i colori dalle grandezze

  // 10 people: pallino GRANDE
  fill(chiaro);
  text("10 people", x, y);
  x = x - textWidth("10 people") - 14 * s;
  fill(biancoDispersi);
  circle(x, ySimboli, diametroGrande * grande * scalaBolle * s);
  x = x - 32 * s;

  // 1 person: pallino PICCOLO
  fill(chiaro);
  text("1 person", x, y);
  x = x - textWidth("1 person") - 14 * s;
  fill(biancoDispersi);
  circle(x, ySimboli, diametroPiccolo * grande * scalaBolle * s);
}

// alcune celle del CSV sono vuote, in quel caso conto 0
function numero(riga, colonna) {
  let testo = data.getString(riga, colonna);
  if (testo == "") {
    return 0;
  }
  return int(testo);
}

// breadcrumb, misure pensate per una finestra di 1440 x 900
function disegnaBreadcrumb() {
  let s = scala(); // scala
  let x = width * 0.0278; // margine sinistro come l'header
  let y = altezza_header + 20 * s; // sotto l'header, che non cambia altezza

  textSize(max(testoSecondario * s, 10)); // minimo 10 px
  textStyle(NORMAL);
  textAlign(LEFT, BASELINE);
  noStroke();

  // link al livello 1, lo step precedente
  let link = "← All routes";
  let larghezzaLink = textWidth(link);
  fill(bianco);
  text(link, x, y);
  rect(x, y + 2 * s, larghezzaLink, 1); // sottolineatura

  // controllo se il mouse è sul link
  linkSopra = mouseX > x && mouseX < x + larghezzaLink && mouseY > y - 12 * s && mouseY < y + 4 * s;

  // rotta e anno che sto visualizzando
  fill(chiaro);
  text("/  " + rotta + "  /  " + anno, x + larghezzaLink + 6 * s, y);
}

// numeri grandi scritti in alto, incidenti a sinistra, vittime a destra
function disegnaNumeri() {
  let s = scala();
  let m = width * 0.0278; // margine come l'header
  let yNumeri = py(168); // come nel livello 1

  textStyle(NORMAL);
  fill(bianco);

  textAlign(LEFT, BASELINE);
  textSize(testoHeader * s);
  text(conVirgola(bolle.length), m, yNumeri - 32 * s);
  textSize(testoPrincipale * s);
  text("incidents", m, yNumeri);

  textAlign(RIGHT, BASELINE);
  textSize(testoTitolo * s);
  text(conVirgola(totaleVittime), width - m, yNumeri - 32 * s);
  textSize(testoPrincipale * s);
  text("victims", width - m, yNumeri);
}

// disegna le tre rotte, con posizione fissa, quella scelta si illumina e si ingrandisce
function disegnaRotte() {
  let s = scala();
  rottaSopra = -1; // nessuna rotta sotto il mouse

  textAlign(CENTER, BASELINE);
  textStyle(NORMAL);
  for (let i = 0; i < rotte.length; i++) {
    let x = px(720 + (i - 1) * 454); // ovest a sinistra, centrale al centro, est a destra

    if (rotte[i] == rotta) {
      fill(bianco); // la rotta scelta è bianca e più grande
      textSize(testoTitolo * s);
    } else {
      fill(255, 255, 255, 87); // bianco al 34%
      textSize(testoPrincipale * s);
    }

    // mouse sopra questa rotta?
    let meta = textWidth(rotte[i]) / 2;
    if (mouseX > x - meta && mouseX < x + meta && mouseY > py(212) - 26 * s && mouseY < py(212) + 6 * s) {
      rottaSopra = i;
    }

    text(rotte[i], x, py(212)); // scrive il nome della rotta
  }
}

// riga degli anni, l'anno scelto è bianco e più grande
function disegnaAnni() {
  let s = scala();
  let larghezzaAnno = (1400 - 40) / 13; // 13 anni tra i due margini perché va dal 2014 al 2026

  annoSopra = -1; // nessun anno sotto il mouse all'inizio

  textAlign(CENTER, BASELINE);
  textStyle(NORMAL);
  for (let i = 0; i < 13; i++) {
    let annoColonna = 2014 + i;
    let x = px(40 + (i + 0.5) * larghezzaAnno);

    // controllo, il mouse sta sopra questo anno?
    if (mouseX > x - px(larghezzaAnno) / 2 && mouseX < x + px(larghezzaAnno) / 2 && mouseY > py(236) && mouseY < py(262)) {
      annoSopra = annoColonna;
    }

    if (annoColonna == anno) {
      fill(bianco);
      textSize(testoSecondario * s); // l'anno scelto è bianco pieno
    } else {
      fill(255, 255, 255, 89); // anno non selezionato, bianco al 35%
      textSize(testoSecondario * s);
    }
    text(annoColonna, x, py(254));
  }

  // linea della superficie
  fill(255, 255, 255, 191); // bianco al 75%
  rect(0, py(264), width, 1.5);
}

// dopo aver fatto tutto, stabilisco la SCALA per adattare il contenuto alla finestra
// in larghezza seguo la finestra, in altezza solo lo spazio sotto l'header
function scalaX() {
  return width / 1440;
}

function scalaY() {
  return (height - altezza_header) / (900 - altezza_header);
}

// testi e bolle vengono scalati in modo "uniforme" prendendo come base il valore minimo tra scalaX e scalaY, così non si deformano
function scala() {
  return min(scalaX(), scalaY());
}

// da x e y pensate per 1440 x 900 a x e y della finestra che uso per visualizzare tutto
function px(x) {
  return x * scalaX();
}

function py(y) {
  return altezza_header + (y - altezza_header) * scalaY();
}

// x di un giorno dell'anno sulla linea del tempo: il giorno 1 sta a sinistra, il 365 a destra
function xGiorno(giornoAnno) {
  return sinistra + ((giornoAnno - 0.5) / 365) * (destra - sinistra);
}

// scrive un numero con la virgola delle migliaia: 2526 --> "2,526" (come nel livello 1)
// questa serve in disegnaNumeri e disegnaFinestra, per scrivere il numero di incidenti e vittime
function conVirgola(n) {
  if (n < 1000) {
    return n; // sotto mille non serve la virgola
  }
  let migliaia = floor(n / 1000); // 2526 --> 2
  let resto = n - migliaia * 1000; // 2526 - 2000 = 526
  // se il resto è piccolo mancano gli zeri davanti: 2045 deve diventare "2,045" e non "2,45"
  let zeri = "";
  if (resto < 100) {
    zeri = "0";
  }
  if (resto < 10) {
    zeri = "00";
  }
  return migliaia + "," + zeri + resto;
}