let data; // tabella del CSV
let rotta = "Central Mediterranean"; // rotta mostrata quando l'indirizzo non ne indica una
let anno = 2023; // anno mostrato quando l'indirizzo non ne indica uno
let incidenti = []; // tutti gli incidenti del CSV, di tutte le rotte e di tutti gli anni
let bolle = []; // bolle che mostrano gli incidenti dell'anno e della rotta scelti
let totaleVittime = 0;

// cosa c'è sotto il mouse, condizioni di partenza (quindi sotto il mouse nonc'è nulla)
let bollaSopra = null;
let annoSopra = -1;
let rottaSopra = -1;
let linkSopra = false;

// le tre possibili rotte
let rotte = ["Western Mediterranean", "Central Mediterranean", "Eastern Mediterranean"];
// i mesi dell'anno, per poterli scegliere
let mesi = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
// nomi mesi per esteso (nella legenda e nel pannello dell'incidente)
let nomi_mesi = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

let altezza_header = 57; // ha altezza fissa, il canvas inizia sotto
let inizioMese = 76; // la x del primo divisore dei mesi
let larghezzaMese = 110.333; // larghezza totale finestra meno spazio ai lati diviso per il numero dei mesi (1400 - 76) / 12
let giorniGriglia = [1, 10, 20, 31]; // linee orizzontali con il numero del giorno
let destra = 1400; // limite destro della finestra
let diametroMinimo = 7; // così anche gli incidenti con una vittima si vedono
let spazio = 1.5; // spazio vuoto tra due bolle
let sparsa = 22; // quanto può allontanarsi una bolla dal centro del mese, a destra o a sinistra (22px)

// variabili per le bolle interne
let diametroGrande = 4.8; // pallino da 10 persone
let diametroPiccolo = 1.8; // pallino da 1 persona
let spazioPallini = 1; // spazio vuoto tra due pallini
let margineBolla = 3; // spazio tra i pallini e il bordo della bolla

// colori
let bianco = "#ffffff";
let chiaro = "#ffffff";
let rosso = "#de4c55"; // confirmed dead
let biancoDispersi = [255, 255, 255, 100]; // assumed to be dead: bianco al 60%, semitrasparente
let bolla = "#0b1626"; // colore delle bolle, lo stesso del livello 1
let finestra = [11, 23, 42, 240]; // #0b172a, sfondo della finestra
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

  // breadcrumb in alto
  disegnaBreadcrumb();
  disegnaNumeri();
  disegnaRotte();
  disegnaAnni();
  disegnaGriglia();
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
    // la data è scritta così: 2023-02-26, il giorno è l'ultimo pezzo quindi devo dividere tutto in pezzi
    let pezzi = data.getString(i, "incident date").split("-");

    let incidente = {
      id: data.getString(i, "main id"), // serve per aprire il livello 3
      rotta: data.getString(i, "migration route"),
      anno: data.getNum(i, "incident year"),
      mese: int(pezzi[1]) - 1, // da 0 (gennaio) a 11 (dicembre), è il primo pezzo
      giorno: int(pezzi[2]), // da 1 a 31, è l'ultimo pezzo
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
      /* mantiene solo gli incidenti che soddisfano le condizioni di anno e rotta scelti
      e somma le vittime di questi incidenti per mostrarle in alto a destra */
    }
  }

  // qui dopo aver preso gli incidenti, dispongo le bolle
  disponiBolle();
}

// grandezza e posto di ogni bolla, in misure pensate per 1440 x 900
function disponiBolle() {
  // prima le più grandi, così prendono il loro posto e le piccole si spostano
  bolle.sort((a, b) => b.vittime - a.vittime); 
  randomSeed(99); // così le bolle stanno sempre negli stessi punti

  let messe = []; // bolle già messe al loro posto
  for (let b of bolle) {
    // i pallini dentro la bolla (calcolo anche quanto spazio occupano)
    b.pallini = preparaPallini(b);
    // l'area cresce come le vittime, per questo la radice quadrata;
    // se i pallini non ci stanno (succede negli incidenti piccoli), la bolla diventa grande quanto basta
    b.diametro = max(diametroMinimo, 3.036 * sqrt(b.vittime), 2 * (b.raggioPallini + margineBolla));
    b.y = yGiorno(b.giorno);

    // x un po' a caso vicino al centro del mese, per questo aggiungo random
    let partenza = xMese(b.mese) + random(-sparsa, sparsa); // quindi è centro del mese più o meno 22 px a destra o a sinistra
    // bordi della colonna del mese, la bolla non può uscire
    let sinistra = inizioMese + b.mese * larghezzaMese + b.diametro / 2 + spazio;
    let destraMese = inizioMese + (b.mese + 1) * larghezzaMese - b.diametro / 2 - spazio;
    partenza = constrain(partenza, sinistra, destraMese);
    /* la funzione CONSTRAIN() limita un numero tra minimo e massimo nel restituire il valore,
    qui mi serve perché avendo aggiunto un fattore random devo assicurarmi comunque che la
    bolla non esca dai bordi della colonna */

    // se tocca un'altra bolla si sposta di lato,
    // se nella colonna non c'è posto la sposto anche un pochino in alto o in basso
    let giorno = yGiorno(b.giorno);
    b.x = -1;
    for (let passo = 0; passo < 120 && b.x == -1; passo++) {
      // 0, poi +1, -1, +2, -2...
      let su = ceil(passo / 2);
      if (passo % 2 == 0) {
        su = -su;
      }
      b.y = giorno + su;
      b.x = postoLibero(b, partenza, messe, sinistra, destraMese);
    }
    // se proprio non trova posto resta al centro del mese
    if (b.x == -1) {
      b.x = xMese(b.mese);
      b.y = giorno;
    }
    messe.push(b);
    /* ho posizionato tutte le bolle scure, quindi ora pusho tutto in un array
    dato che sopra ho let messe prima di disporre i pallini dentro alle bolle scure
    in modo da poterli disegnare dopo, una volta già posizionate */
  }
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
      p.x = random(-raggio, raggio); // ovviamente la posizione è random entro i limiti del raggio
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
    pallini.push({ grande: grande, morto: morto, x: 0, y: 0 }); // quindi ora abbiamo anche la posizione di ogni pallino, che sarà calcolata dopo
  }
}

// la x più vicina alla partenza dove la bolla non tocca quelle già messe
// e resta dentro la colonna del suo mese (tra sinistra e destra), se non c'è restituisce -1
function postoLibero(b, partenza, messe, sinistra, destra) {
  // le bolle abbastanza vicine in altezza da poterla toccare
  let vicine = [];
  for (let v of messe) {
    if (abs(v.y - b.y) < (v.diametro + b.diametro) / 2 + spazio) {
      vicine.push(v); 
    }
  }

  // posti possibili: la partenza, oppure appoggiata a destra o a sinistra di una vicina
  let posti = [partenza];
  for (let v of vicine) {
    let distanza = (v.diametro + b.diametro) / 2 + spazio;
    let dy = v.y - b.y;
    let dx = sqrt(distanza * distanza - dy * dy);
    posti.push(v.x - dx);
    posti.push(v.x + dx);
  }
  posti.sort((p, q) => abs(p - partenza) - abs(q - partenza)); // dal più vicino alla partenza

  // il primo posto dentro la colonna in cui non tocca nessuna vicina
  for (let p of posti) {
    if (p >= sinistra && p <= destra) { // dentro la colonna, quindi maggiore di sx e minore di dx
      let libero = true; // assume che il posto sia libero, poi lo verifica
      for (let v of vicine) {
        let distanza = (v.diametro + b.diametro) / 2 + spazio;
        let dx = v.x - p;
        let dy = v.y - b.y;
        if (dx * dx + dy * dy < distanza * distanza - 0.01) {
          libero = false; // se tocca una vicina, non è libero e passa al prossimo posto
        }
      }
      if (libero) {
        return p; // se è libero lo restituisce e smette di cercare
      }
    }
  }
  return -1; // se non trova posto libero restituisce -1
}

// un cerchio scuro per ogni incidente, con dentro i suoi pallini
function disegnaBolle() {
  let s = scala();
  for (let b of bolle) {
    noStroke();
    fill(bolla);
    circle(px(b.x), py(b.y), b.diametro * s); // cerchio scuro per l'incidente
    // i pallini sono spostati rispetto al centro della bolla
    for (let p of b.pallini) {
      disegnaPallino(p, px(b.x) + p.x * s, py(b.y) + p.y * s, s);
    }
  }
}

// rosso = confirmed dead, bianco semitrasparente = assumed to be dead
function disegnaPallino(p, x, y, s) {
  let colore = biancoDispersi;
  if (p.morto) {
    colore = rosso;
  }
  let diametro = diametroPiccolo;
  if (p.grande) {
   diametro = diametroGrande;
  }
    noStroke();
    fill(colore);
    circle(x, y, diametro * s);
}

// finestra bianca con i dati della bolla sotto il mouse, come nel livello 1
function disegnaFinestra() {
  let s = scala();
  let m = width * 0.0278; // margine 

  // cerco la bolla sotto il mouse
  bollaSopra = null;
  for (let b of bolle) {
    if (dist(mouseX, mouseY, px(b.x), py(b.y)) < (b.diametro * s) / 2 + 2) {
      bollaSopra = b;
    }
  }
  if (bollaSopra == null) {
    return;
  }
  let b = bollaSopra;

  // la bolla sotto il mouse ha un bordo bianco
  noFill();
  stroke(bianco);
  strokeWeight(1.5);
  circle(px(b.x), py(b.y), b.diametro * s);
  noStroke();

  // testi della finestra
  let quando = b.giorno + " " + nomi_mesi[b.mese] + " " + b.anno;
  let vittime = conVirgola(b.vittime) + " victims";
  let morti = conVirgola(b.morti) + " confirmed dead";
  let dispersi = conVirgola(b.dispersi) + " assumed to be dead";

  // larghezza: la scritta più lunga + 16 di margine a sinistra e 16 a destra, massimo 260
  textStyle(NORMAL);
  textSize(23 * s);
  let lunghezza = textWidth(vittime);
  textSize(12 * s);
  lunghezza = max(lunghezza, textWidth(dispersi));
  let larghezzaF = max(lunghezza + 32 * s, 200 * s);
  larghezzaF = min(larghezzaF, 260 * s);
  let larghezzaTesto = larghezzaF - 32 * s;

  // il luogo può essere lungo e va a capo: conto più o meno quante righe occupa
  textSize(11 * s);
  let righeLuogo = ceil(textWidth(b.luogo) / (larghezzaTesto * 0.9));
  let altezzaF = (114 + righeLuogo * 14) * s;

  // la finestra segue il mouse fino ad un certo punto, poi resta ferma per non uscire dalla finestra
  let xF = mouseX + 15 * s;
  let yF = mouseY + 15 * s;

  // se esce a destra o in basso, si sposta dall'altra parte del mouse
  if (xF + larghezzaF > width - m) {
    xF = mouseX - 15 * s - larghezzaF;
  }
  if (yF + altezzaF > height) {
    yF = mouseY - 15 * s - altezzaF;
  }

  // riquadro bianco
  fill(bianco);
  rect(xF, yF, larghezzaF, altezzaF, 8 * s);

  let xT = xF + 16 * s;
  textAlign(LEFT, TOP);

  // COSA C'È SCRITTO DENTRO AL RIQUADRO?
  fill(grigioScuro); // data
  textSize(11 * s);
  text(quando, xT, yF + 13 * s);

  fill(scuro); // vittime
  textSize(23 * s);
  text(vittime, xT, yF + 31 * s);

  textSize(12 * s); // confirmed dead e assumed to be dead
  text(morti, xT, yF + 65 * s);
  text(dispersi, xT, yF + 81 * s);

  fill(grigioScuro); // luogo, va a capo se è troppo lungo
  textSize(11 * s);
  text(b.luogo, xT, yF + 101 * s, larghezzaTesto);
}

// legenda in basso: a sinistra cosa è una bolla, a destra cosa sono i pallini
function disegnaLegenda() {
  let s = scala();
  let y = py(864); // linea di base dei testi
  let ySimboli = y - 4 * s; // i pallini a metà altezza del testo

  textSize(max(12 * s, 10)); // minimo 10 px
  textStyle(NORMAL);
  noStroke();

  // a sinistra
  textAlign(LEFT, BASELINE);
  fill(chiaro);
  text("Each bubble is one incident, sized by its victims", px(40), y);

  // a destra: parto dal margine e vado verso sinistra, prima i due colori poi le due grandezze
  textAlign(RIGHT, BASELINE);
  let x = px(destra);

  // assumed to be dead: pallino bianco
  fill(chiaro);
  text("assumed to be dead", x, y);
  x = x - textWidth("assumed to be dead") - 8 * s; // mi sposto a sinistra del testo
  fill(biancoDispersi);
  circle(x, ySimboli, diametroGrande * s);
  x = x - 22 * s; // spazio prima della voce dopo

  // confirmed dead: pallino rosso
  fill(chiaro);
  text("confirmed dead", x, y);
  x = x - textWidth("confirmed dead") - 8 * s;
  fill(rosso);
  circle(x, ySimboli, diametroGrande * s);
  x = x - 22 * s - 16 * s; // qui un po' più di spazio, x staccare i colori dalle grandezze

  // 10 people: pallino GRANDE
  fill(chiaro);
  text("10 people", x, y);
  x = x - textWidth("10 people") - 8 * s;
  fill(biancoDispersi);
  circle(x, ySimboli, diametroGrande * s);
  x = x - 22 * s;

  // 1 person: pallino PICCOLO
  fill(chiaro);
  text("1 person", x, y);
  x = x - textWidth("1 person") - 8 * s;
  fill(biancoDispersi);
  circle(x, ySimboli, diametroPiccolo * s);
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
  let s = min(width / 1440, height / 900); // scala
  let x = width * 0.0278; // margine sinistro come l'header
  let y = altezza_header + 26 * s; // sotto l'header, che non cambia altezza

  textSize(max(12 * s, 10)); // minimo 10 px
  textStyle(NORMAL);
  textAlign(LEFT, BASELINE);
  noStroke();

  // link al livello 1
  let link = "← All routes";
  let larghezzaLink = textWidth(link);
  fill(bianco);
  text(link, x, y);
  rect(x, y + 2 * s, larghezzaLink, 1); // sottolineatura

  // controllo se il mouse è sul link
  linkSopra = mouseX > x && mouseX < x + larghezzaLink && mouseY > y - 12 * s && mouseY < y + 4 * s;

  // rotta e anno
  fill(chiaro);
  text("/  " + rotta + "  /  " + anno, x + larghezzaLink + 6 * s, y);
}

// numeri grandi: incidenti a sinistra, vittime a destra
function disegnaNumeri() {
  let s = scala();
  let m = width * 0.0278; // margine come l'header

  // dalla linea di base, come nel livello 1
  textStyle(NORMAL);
  fill(bianco);

  textAlign(LEFT, BASELINE);
  textSize(92 * s);
  text(conVirgola(bolle.length), m, py(170));
  textSize(22 * s);
  text("incidents", m, py(212));

  textAlign(RIGHT, BASELINE);
  textSize(92 * s);
  text(conVirgola(totaleVittime), width - m, py(170));
  textSize(22 * s);
  text("victims", width - m, py(212));
}

// le tre rotte restano ferme, quella scelta si illumina e si ingrandisce
function disegnaRotte() {
  let s = scala();
  rottaSopra = -1; // nessuna rotta sotto il mouse

  textAlign(CENTER, BASELINE);
  textStyle(NORMAL);
  for (let i = 0; i < rotte.length; i++) {
    let x = px(720 + (i - 1) * 454); // ovest a sinistra, centrale al centro, est a destra

    if (rotte[i] == rotta) {
      fill(bianco); // la rotta scelta è bianca e più grande
      textSize(31.8 * s);
    } else {
      fill(255, 255, 255, 87); // bianco al 34%
      textSize(22 * s);
    }

    // mouse sopra questa rotta?
    let meta = textWidth(rotte[i]) / 2;
    if (mouseX > x - meta && mouseX < x + meta && mouseY > py(261.2) - 26 * s && mouseY < py(261.2) + 6 * s) {
      rottaSopra = i;
    }

    text(rotte[i], x, py(261.2));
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

    // mouse sopra questo anno?
    if (mouseX > x - px(larghezzaAnno) / 2 && mouseX < x + px(larghezzaAnno) / 2 && mouseY > py(300) && mouseY < py(326)) {
      annoSopra = annoColonna;
    }

    if (annoColonna == anno) {
      fill(bianco);
      textSize(19 * s); // l'anno scelto è un po' più grande
    } else {
      fill(255, 255, 255, 89); // bianco al 35%
      textSize(16 * s);
    }
    text(annoColonna, x, py(319.2));
  }

  // linea della superficie
  fill(255, 255, 255, 191); // bianco al 75%
  rect(0, py(328.9), width, 1.5);
}

// griglia con le colonne dei mesi, le linee dei giorni e le etichette
function disegnaGriglia() {
  let s = scala(); // così è tutto proporzionale alla finestra
  noStroke();

  // linee dei giorni del mese 1, 10, 20 e 31 per capire quando avvengono gli incidenti
  fill(255, 255, 255, 50); // colore bianco trasparente
  for (let i = 0; i < giorniGriglia.length; i++) {
    rect(px(inizioMese), // rettangolo che inizia da sotto la prima x del mese
    py(yGiorno(giorniGriglia[i])) - 0.5, px(destra) - px(inizioMese), 1);
  }

  // linee divisori dei mesi
  fill(255, 255, 255, 50); // colore bianco trasparente
  // disegna fino a quando i mesi sono 12
  for (let mese = 0; mese <= 12; mese++) {
    rect(px(inizioMese + mese * larghezzaMese) - 0.5, py(340), 1, py(836) - py(340));
  }

  // disegna la scritta"DAY" e i numeri dei giorni, prima della griglia
  textAlign(RIGHT, BASELINE);
  textSize(max(11 * s, 10)); // minimo 10 px
  textStyle(NORMAL);
  fill(chiaro);
  text("DAY", px(70), py(365.4));
  for (let i = 0; i < giorniGriglia.length; i++) {
    text(giorniGriglia[i], px(70), py(yGiorno(giorniGriglia[i]) + 12.4));
    // disegna i numeri dei giorni a sx della griglia, scendendo ogni volta
  }

  // nomi dei mesi in alto della griglia
  textAlign(CENTER, BASELINE);
  textSize(max(12 * s, 10)); // minimo 10 px
  textStyle(NORMAL);
  fill(chiaro);
  for (let mese = 0; mese < 12; mese++) {
    text(mesi[mese], px(xMese(mese)), py(359.5));
  }
}

// in larghezza seguo la finestra; in altezza solo lo spazio sotto l'header
function scalaX() {
  return width / 1440;
}

function scalaY() {
  return (height - altezza_header) / (900 - altezza_header);
}

// testi e bolle: la più piccola delle due, così non si deformano
function scala() {
  return min(scalaX(), scalaY());
}

// da x e y pensate per 1440 x 900 a x e y della finestra
function px(x) {
  return x * scalaX();
}

function py(y) {
  return altezza_header + (y - altezza_header) * scalaY();
}

// y di un giorno del mese, il giorno 1 sta a 382 e ogni giorno scende di 14.533
function yGiorno(giorno) {
  return 382 + (giorno - 1) * 14.533;
}

// x del centro della colonna di un mese
function xMese(mese) {
  return inizioMese + (mese + 0.5) * larghezzaMese;
}

// scrive un numero con la virgola delle migliaia: 2526 --> "2,526" (come nel livello 1)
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