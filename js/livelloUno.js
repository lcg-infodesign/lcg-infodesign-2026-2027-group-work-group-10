let data; // tabella csv
let chiaro = "#ffffff";
let bluScuro = "#0b1626";
let bianco = "#ffffff";
let scuro = "#0b1626";
let grigioScuro = "#4a5a70";
let maxVittime = 0; //per la legenda vittime dell'incidente + grande
let totaleVittime = 0; //tutte le vittime di tutte le rotte
let totaliRotta = [0, 0, 0]; //vittime di ogni rotta
let bolle = [];
let disposte = false; //le bolle non sono sistemate all'inizio
let annoSopra = -1; //colonna dell'anno sotto il mouse
let rottaSopra = -1; //rotta sotto il mouse
let vittimeCella = []; //vittime di ogni casella (rotta + anno) 39 caselle
let incidentiCella = []; //quanti incidenti in ogni casella

// variabili per le dimensioni del testo
let testoHeader = 56; // numero grande degli incidenti
let testoPrincipale = 22; // titolo, "incidents", vittime totali, vittime nella finestrella
let testoSecondario = 14; // anni, rotte, totali, legenda, scritte piccole della finestrella
let testoTitolo = 36; // solo il titolo "Mediterranean Sea"

// ---------- bolle ----------
let scalaBolle = 1.1; // ingrandisce tutte le bolle nella stessa proporzione
let ampiezzaBolle = 1.2; // di quanti pixel al massimo una bolla si sposta a destra e a sinistra
let spazioSottoBolle = 30; // spazio tra il fondo di una striscia e la base del suo mucchio (più piccolo = bolle più in basso)

async function setup() {
  createCanvas(windowWidth, windowHeight);
  data = await loadTable("assets/mediterraneo.csv", ",", "header");

  //all'inizio ogni casella ha 0 vittime e 0 incidenti
  for (let c = 0; c < 39; c++) {
    vittimeCella.push(0);
    incidentiCella.push(0);
  }

  for (let i = 0; i < data.getRowCount(); i++) {
    //legge riga i
    let nomeRotta = data.getString(i, "migration route");
    let anno = data.getNum(i, "incident year");
    let vittime = data.getNum(i, "total number of dead and missing");

    let rotta; //la rotta diventa un numero
    if (nomeRotta == "Western Mediterranean") {
      rotta = 0;
    } else if (nomeRotta == "Central Mediterranean") {
      rotta = 1;
    } else if (nomeRotta == "Eastern Mediterranean") {
      rotta = 2;
    }

    //l'anno diventa il numero della colonna; in quale colonna della griglia va l'incidente (0 = 2014, 12 = 2026)
    let colonna = anno - 2014;

    //raggio della bolla: uso la radice delle vittime così l'AREA del cerchio cresce come le vittime: formula del diametro / 2 così diventa il raggio.
    let r = (sqrt(vittime) * 0.85 + 2) / 2;

    //creo un oggetto con le info dell'incidente: rotta, colonna e vittime
    //colonna è l'anno dell'incidente, scritto come posizione nella griglia;
    //r = raggio
    let bolla = {
      rotta: rotta,
      colonna: colonna,
      vittime: vittime,
      r: r,
      // animazione: ogni bolla parte da un punto a caso e ha una sua velocità a caso,
      // così non si muovono tutte insieme
      spostamento: random(-1, 1), // dove si trova ora: -1 = tutta a sinistra, 1 = tutta a destra
      velocita: random(-0.03, 0.03), // quanto si sposta a ogni fotogramma (negativa = verso sinistra)
    };

    if (vittime > maxVittime) {
      maxVittime = vittime;
    }

    //sommo le vittime di questo incidente al totale e al totale della sua rotta
    totaleVittime = totaleVittime + vittime;
    totaliRotta[rotta] = totaliRotta[rotta] + vittime;

    let cella = rotta * 13 + colonna;
    vittimeCella[cella] = vittimeCella[cella] + vittime;
    incidentiCella[cella] = incidentiCella[cella] + 1;

    //aggiungo l'oggetto in fondo all'array bolle, così alla fine ci sono tutti gli incidenti
    bolle.push(bolla);
  }
}

function draw() {
  clear();
  textFont("Sora");

  //l'header è alto 57 px e non cambia, quindi in altezza si adatta solo lo spazio sotto l'header (vedi la funzione py in fondo)
  let s = min(width / 1440, (height - 57) / (900 - 57));
  let m = width * 0.0278;
  let larghezzaAnno = (width - 2 * m) / 13; //larghezza meno 2 margini, diviso in 13 parti uguali, cioè le colonne degli anni
  let yAnni = py(222); // linea di base degli anni: 64 sotto il blocco dei numeri, così si capisce che è un gruppo separato
  let yLinea = py(232); // linea orizzontale sotto gli anni
  let yInizioGrafico = py(242); // inizio del grafico
  let yFineGrafico = py(832); // fine del grafico 
  let altezzaFascia = (yFineGrafico - yInizioGrafico) / 3; // è quanto è alta una striscia, tutto il grafico / 3.

  // la prima volta che draw parte, sistemo le bolle; dalle volte dopo non lo rifaccio
  if (disposte == false) {
    disponiBolle(s, m, larghezzaAnno);
    disposte = true;
  }

  // ---------- mouse ----------
  annoSopra = -1;
  rottaSopra = -1;

  if (
    mouseX > m &&
    mouseX < width - m &&
    mouseY > yInizioGrafico &&
    mouseY < yFineGrafico
  ) {
    annoSopra = floor((mouseX - m) / larghezzaAnno); // quante colonne ho saltato dal margine
    rottaSopra = floor((mouseY - yInizioGrafico) / altezzaFascia); // quante fasce ho saltato dall'inizio del grafico
  }

  //riga degli anni
  noStroke();
  fill(255, 255, 255, 191); // bianco trasparente
  textAlign(CENTER, BASELINE); // dalla linea di base
  textSize(testoSecondario * s);
  textStyle(NORMAL);
  for (let i = 0; i < 13; i++) {
    // quando i è 0 viene 2014, quando i è 1 viene 2015..
    let x = m + i * larghezzaAnno + larghezzaAnno / 2;
    // per trovare la x di ogni anno, parto dal margine(m), mi sposto di i colonne (i * larghezzaAnno)
    // e poi di mezza colonna (larghezzaAnno / 2). Così arrivo al centro della colonna. e poi textAlign(CENTER, ...) così si centra su quella x.
    text(2014 + i, x, yAnni); //la riga degli anni poggia su yAnni
  }
  // linea orizzontale sotto gli anni
  stroke(255, 255, 255, 191);
  strokeWeight(1.5);
  line(0, yLinea, width, yLinea);
  strokeWeight(1); 

  stroke(233, 238, 245, 45);
  for (let i = 0; i < 14; i++) {
    let x = m + i * larghezzaAnno;
    line(x, yInizioGrafico, x, yFineGrafico);
  }

  noStroke();
  // ripete per ogni bolla dell'array (bolle.length = quante bolle ci sono)
  for (let i = 0; i < bolle.length; i++) {
    let b = bolle[i];

    // se la bolla è nella casella sotto il mouse (stessa rotta e stesso anno) diventa bianca, sennò blu scuro
    if (b.rotta == rottaSopra && b.colonna == annoSopra) {
      fill(bianco);
    } else {
      fill(bluScuro);
    }

    // animazione: a ogni fotogramma la bolla si sposta un po'
    b.spostamento = b.spostamento + b.velocita;
    // quando arriva al bordo (1 o -1) torna indietro, come una pallina che rimbalza
    if (b.spostamento > 1) {
      b.spostamento = 1;
      b.velocita = -b.velocita;
    }
    if (b.spostamento < -1) {
      b.spostamento = -1;
      b.velocita = -b.velocita;
    }

    // X: la x calcolata in disponiBolle + il piccolo spostamento dell'animazione
    let x = b.x + b.spostamento * ampiezzaBolle * s;

    // Y: la bolla va sul fondo della fascia della sua rotta; parte dall'inizio del grafico e scende di (b.rotta + 1) fasce:
    // rotta 0 --> 1 fascia, rotta 1 --> 2 fasce, rotta 2 --> 3 fasce
    // risale di spazioSottoBolle per lo spazio sotto; e poi sale di b.y (negativa = sopra il fondo), calcolata in disponiBolle
    let y = yInizioGrafico + (b.rotta + 1) * altezzaFascia - spazioSottoBolle * s + b.y;

    // diametro: raggio in pixel (b.raggio, calcolato in disponiBolle) per 2
    let diametro = b.raggio * 2;
    circle(x, y, diametro);
  }

  // ---------- scritte ----------
  noStroke();
  // numeri grandi e parole sotto sono posizionati dalla linea di base (BASELINE), cioè la riga su cui poggiano le lettere:
  // così la distanza tra numero e parola è uguale su tutti i computer (con TOP dipende da come il browser misura il font)
  textAlign(LEFT, BASELINE);

  // il blocco in alto ha tre parti, ognuna su due righe:
  // a sinistra il titolo, al centro gli incidenti, a destra le vittime.
  // la seconda riga di tutte e tre poggia sulla stessa linea di base (yNumeri)
  let yNumeri = py(168);
  fill(bianco);
  textStyle(NORMAL);

  //titolo a sx 
  textAlign(LEFT, BASELINE);
  textSize(testoTitolo * s);
  text("Mediterranean", m, yNumeri - 40 * s);
  text("Sea", m, yNumeri);

  // al centro numero incidenti
  textAlign(CENTER, BASELINE);
  textSize(testoHeader * s);
  text(conVirgola(bolle.length), width / 2, yNumeri - 32 * s);
  textSize(testoPrincipale * s);
  text("incidents", width / 2, yNumeri);

  //a dx numero vittime 
  textAlign(RIGHT, BASELINE);
  textSize(testoTitolo * s);
  text(conVirgola(totaleVittime), width - m, yNumeri - 32 * s);
  textSize(testoPrincipale * s);
  text("victims", width - m, yNumeri);

  // nome e totale di ogni rotta
  let nomiRotte = [
    "WESTERN MEDITERRANEAN",
    "CENTRAL MEDITERRANEAN",
    "EASTERN MEDITERRANEAN",
  ];
  textAlign(LEFT, TOP);
  textSize(testoSecondario * s);
  textStyle(NORMAL);

  // la x dei totali è uguale per tutte le rotte, partono dal nome più lungo, + 10 di spazio
  let xTotali = m + max(textWidth(nomiRotte[0]), textWidth(nomiRotte[1]), textWidth(nomiRotte[2])) + 10 * s;

  for (let rotta = 0; rotta < 3; rotta++) {
    let yRotta = yInizioGrafico + rotta * altezzaFascia + 10 * s;
    fill(bianco);
    text(nomiRotte[rotta], m, yRotta);

    fill(chiaro);
    text(
      conVirgola(totaliRotta[rotta]) + " victims",
      xTotali,
      yRotta,
    );
  }

  // ---------- legenda ----------
  let yRigaLegenda = py(868); //scritte e cerchi stanno sulla stessa y (a metà tra la fine del grafico e il fondo)
  textSize(testoSecondario * s);
  textStyle(NORMAL);

  fill(bluScuro);
  circle(m + 7 * s, yRigaLegenda, 14 * s);
  fill(bianco);
  textAlign(LEFT, CENTER);
  text(
    "Each circle is one incident, sized by its victims",
    m + 24 * s,
    yRigaLegenda,
  );

  let rPiccolo = ((sqrt(1) * 0.85 + 2) / 2) * scalaBolle * s;
  let rGrande = ((sqrt(maxVittime) * 0.85 + 2) / 2) * scalaBolle * s;
  let etichettaGrande = conVirgola(maxVittime) + " victims";

  textAlign(RIGHT, CENTER);
  fill(bianco);
  text(etichettaGrande, width - m, yRigaLegenda);
  let xGrande = width - m - textWidth(etichettaGrande) - 14 * s - rGrande;
  fill(bluScuro);
  circle(xGrande, yRigaLegenda, rGrande * 2);
  let xUno = xGrande - rGrande - 18 * s;
  fill(bianco);
  text("1", xUno, yRigaLegenda);
  fill(bluScuro);
  circle(xUno - textWidth("1") - 12 * s - rPiccolo, yRigaLegenda, rPiccolo * 2);

  // ---------- hover ----------
  // la mostro solo se il mouse è su una casella che ha almeno un incidente
  if (annoSopra >= 0 && incidentiCella[rottaSopra * 13 + annoSopra] > 0) {
    let cella = rottaSopra * 13 + annoSopra;
    // x la larghezza del riquadro quanto è lunga la scritta più lunga (la rotta o le vittime) + 16 di margine a sinistra e 16 a destra
    textSize(testoSecondario * s);
    textStyle(BOLD);
    let lunghezzaRotta = textWidth(nomiRotte[rottaSopra]);
    textSize(testoPrincipale * s);
    textStyle(NORMAL);
    let lunghezzaVittime = textWidth(
      conVirgola(vittimeCella[cella]) + " victims",
    );
    let larghezzaF = max(lunghezzaRotta, lunghezzaVittime) + 32 * s;
    // x l'altezza stesso spazio vuoto sopra la prima scritta e sotto l'ultima
    let altezzaF = 116 * s;

    // la finestra segue il mouse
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
    noStroke();
    fill(bianco);
    rect(xF, yF, larghezzaF, altezzaF, 8 * s);

    // testi dentro la finestra
    let xT = xF + 16 * s;
    textAlign(LEFT, TOP);

    textStyle(NORMAL);

    fill(grigioScuro); // anno
    textSize(testoSecondario * s);
    text(2014 + annoSopra, xT, yF + 14 * s);

    fill(scuro); // nome della rotta
    textSize(testoSecondario * s);
    textStyle(BOLD); // solo la rotta in grassetto
    text(nomiRotte[rottaSopra], xT, yF + 34 * s);
    textStyle(NORMAL);

    textSize(testoPrincipale * s); // vittime della casella
    text(conVirgola(vittimeCella[cella]) + " victims", xT, yF + 56 * s);

    fill(grigioScuro); // incidenti della casella
    textSize(testoSecondario * s);
    text(incidentiCella[cella] + " incidents", xT, yF + 88 * s);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  disposte = false; // quando cambia la finestra le bolle vanno risistemate con le misure nuove
}

function disponiBolle(s, m, larghezzaAnno) {
  let spazio = 2.5 * s; //spazio vuoto tra una bolla e l'altra
  //pesi quanto spazio occupano le bolle di ogni casella (3 rotte x 13anni = 39 caselle), all'inizio tutte a 0
  let pesi = [];
  for (let c = 0; c < 39; c++) {
    pesi.push(0);
  }

  // per ogni bolla calcolo il raggio in pixel e aggiungo il suo spazio al peso della sua casella
  for (let i = 0; i < bolle.length; i++) {
    let b = bolle[i];

    // salva dentro la bolla il raggio in pixel
    b.raggio = b.r * scalaBolle * s;

    // numero della casella ogni rotta salta 13 caselle (gli anni della rotta prima)
    // es. Central 2016 → 1 * 13 + 2 = 15
    let cella = b.rotta * 13 + b.colonna;

    // spazio occupato dalla bolla (raggio + spazio) al quadrato, perché l'area dipende dal raggio al quadrato
    let raggioConSpazio = b.raggio + spazio;
    pesi[cella] = pesi[cella] + raggioConSpazio * raggioConSpazio;
  }

  // ---------- caduta bolle una alla volta ----------
  for (let i = 0; i < bolle.length; i++) {
    let b = bolle[i];

    // cerco le bolle già cadute (quelle prima di i) nella stessa casella: stessa rotta e stessa colonna
    let vicine = [];
    for (let j = 0; j < i; j++) {
      let altra = bolle[j];
      if (altra.rotta == b.rotta && altra.colonna == b.colonna) {
        vicine.push(altra);
      }
    }

    //numero della casella della bolla
    let cella = b.rotta * 13 + b.colonna;

    //la bolla può stare solo dentro il suo anno, con mezzo spazio dai bordi, così nn tocca le bolle dell'anno vicino
    let xSinistra = m + b.colonna * larghezzaAnno + b.raggio + spazio / 2;
    let xDestra = m + (b.colonna + 1) * larghezzaAnno - b.raggio - spazio / 2;

    //per trovare la posizione più vuota
    let punteggioMigliore = 100000;

    // provo tutte le x dell'anno, un pixel alla volta
    for (let x = xSinistra; x <= xDestra; x = x + 1) {
      // fin dove scende? appoggiata sul fondo (il centro è un raggio sopra)
      let y = -b.raggio;

      // se tocca una bolla già caduta, si appoggia sopra di lei
      for (let k = 0; k < vicine.length; k++) {
        let v = vicine[k];
        let dx = x - v.x; // distanza orizzontale tra i due centri
        let minima = v.raggio + b.raggio + spazio; // i centri devono stare almeno a questa distanza
        if (dx * dx < minima * minima) {
          // uso Pitagora il lato lungo è minima, quello in basso è dx, quello verticale è quanto sta più in alto
          let ySopra = v.y - sqrt(minima * minima - dx * dx);
          // se ci sono più vicine sotto, si ferma su quella più alta (y più piccola = più in alto)
          if (ySopra < y) {
            y = ySopra;
          }
        }
      }

      //onda quanto dovrebbe essere alto il mucchio in quel punto.
      //posizione = a che punto sono rispetto ai centri degli anni: 0 = centro del 2014, 1 centro del 2015...
      let posizione = (x - m - larghezzaAnno / 2) / larghezzaAnno;

      //di base l'onda è il peso del suo anno
      let onda = pesi[cella];

      //tra il centro di un anno e quello dopo, l'onda passa piano dal peso dell'uno a quello dell'altro
      if (posizione > 0 && posizione < 12) {
        let annoPrima = floor(posizione); //l'anno a sx floor toglie la virgola
        onda = map(
          posizione,
          annoPrima,
          annoPrima + 1,
          pesi[b.rotta * 13 + annoPrima],
          pesi[b.rotta * 13 + annoPrima + 1],
        );
      }

      //punteggio quanto è già pieno questo punto rispetto all'onda
      //altezza del mucchio se metto qui la bolla diviso quanto dovrebbe essere alto + 1 cosi non si divide mai x 0
      let punteggio = (-y + b.raggio) / (onda + 1);

      if (punteggio < punteggioMigliore) {
        punteggioMigliore = punteggio;
        b.x = x;
        b.y = y;
      }
    }
  }
}

// scrive un numero con la virgola delle migliaia: 35692 --> "35,692"
function conVirgola(n) {
  if (n < 1000) {
    return n; // sotto mille non serve la virgola
  }
  let migliaia = floor(n / 1000); // 35692 --> 35
  let resto = n - migliaia * 1000; // 35692 - 35000 = 692
  // se il resto è piccolo mancano gli zeri davanti: 35045 deve diventare "35,045" e non "35,45"
  let zeri = "";
  if (resto < 100) {
    zeri = "0";
  }
  if (resto < 10) {
    zeri = "00";
  }
  return migliaia + "," + zeri + resto;
}

//click per aprire livello 2
function mousePressed() {
  if (annoSopra >= 0 && incidentiCella[rottaSopra * 13 + annoSopra] > 0) {
    // nomi delle rotte scritti come nel CSV, perché il livello 2 li confronta con quelli
    let nomiCSV = [
      "Western Mediterranean",
      "Central Mediterranean",
      "Eastern Mediterranean",
    ];
    window.location.href =
      "livello-2.html?rotta=" +
      nomiCSV[rottaSopra] +
      "&anno=" +
      (2014 + annoSopra);
  }
}

// x decidere a che altezza mettere le cose quando la finestra non è alta 900
function py(y) {
  return 57 + ((y - 57) * (height - 57)) / (900 - 57);
}
