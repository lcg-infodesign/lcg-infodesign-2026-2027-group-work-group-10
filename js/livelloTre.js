let data; // tabella del CSV
let inc = null; // l'incidente scelto (null = non trovato)
let maxVittime = 1; // incidente più grande del dataset

let vista = 0; // 0 = confirmed / assumed dead, 1 = age, 2 = sex
let NOMI_VISTE = ["Confirmed and assumed dead", "Age", "Sex"];

// cosa c'è sotto il mouse
let schedaSopra = -1;
let linkSopra = -1; // 0 = All routes, 1 = rotta e anno

// misure su una finestra di 1440 x 900
let y_griglia = 252; // inizio del disco
let y_schede = 236; // linea sotto le schede
let misuraLuogo = 22; // misura del testo del luogo
let righeLuogo = 1; // il luogo può andare su più righe
let y_fine_griglia = 880; // fine del disco

// colori
let bianco = "#ffffff"; // bianco pieno
let chiaro = "#ffffff"; // bianco pieno
let rosso = "#a3232c"; // confirmed dead
let rosa = "#d98ca6"; // children
let lilla = "#b9a3d9"; // females
let salvia = "#9fb89a"; // males
let nonRegistrato = "#3a4d6e"; // età o sesso non registrati

// font del sito
let font_sito = "Sora";

// variabili per le dimensioni del testo
let testoHeader = 56; // numeri grandi
let testoPrincipale = 22; // parole sotto i numeri grandi
let testoSecondario = 14; // scritte piccole
let testoTitolo = 36; // data

async function setup() {
  createCanvas(windowWidth, windowHeight);
  data = await loadTable("assets/mediterraneo.csv", ",", "header");

  let parametri = getURLParams();
  let id = parametri.id || "2023.MMP0097";

  // cerco l'incidente e intanto l'incidente più grande del dataset
  let riga = -1;
  for (let i = 0; i < data.getRowCount(); i++) {
    maxVittime = max(maxVittime, data.getNum(i, "total number of dead and missing"));
    if (data.getString(i, "main id") == id) {
      riga = i;
    }
  }
  if (riga == -1) {
    return;
  }
  inc = leggiIncidente(riga);
}

// i dati dell'incidente usati nella pagina
function leggiIncidente(i) {
  let vittime = data.getNum(i, "total number of dead and missing");
  let morti = min(numeroDa(i, "number of dead"), vittime); // in 3 righe i dispersi sono negativi
  let parti = data.getString(i, "incident date").split("-");
  return {
    data: int(parti[2]) + " " + data.getString(i, "month") + " " + parti[0],
    anno: parti[0],
    rotta: data.getString(i, "migration route"),
    luogo: data.getString(i, "location of incident"),
    paese: data.getString(i, "country of incident"),
    causa: data.getString(i, "cause of death"),
    origine: data.getString(i, "country of origin"),
    vittime: vittime,
    morti: morti,
    dispersi: vittime - morti,
    // campo vuoto = 0; nel csv a volte i bambini, o donne + uomini, superano il totale delle vittime,
    // quindi li limito così i pallini colorati non sono più delle vittime
    bambini: min(numeroDa(i, "number of children"), vittime),
    donne: min(numeroDa(i, "number of females"), vittime),
    uomini: min(numeroDa(i, "number of males"), vittime - min(numeroDa(i, "number of females"), vittime)),
  };
}

function draw() {
  disegnaSfondo();
  noStroke();
  textFont(font_sito);
  textAlign(LEFT, TOP);
  if (!inc) {
    fill(bianco);
    textSize(testoTitolo * scala());
    textAlign(LEFT, BASELINE);
    text("Incident not found", margine(), yPagina(100) + 28 * scala());
    return;
  }

  sistemaLuogo();
  trovaSottoMouse();
  disegnaPannello();
  disegnaTitolo();
  disegnaSchede();
  disegnaGriglia();

  if (schedaSopra >= 0 || linkSopra >= 0) {
    cursor(HAND);
  } else {
    cursor(ARROW);
  }
}

// sfondo sfumato
function disegnaSfondo() {
  noStroke();
  for (let y = 0; y < height; y = y + 2) {
    //dal blu in alto (17, 38, 74) al blu quasi nero in basso (5, 12, 27)
    let r = map(y, 0, height, 17, 5);
    let g = map(y, 0, height, 38, 12);
    let b = map(y, 0, height, 74, 27);
    fill(r, g, b);
    rect(0, y, width, 2);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function mousePressed() {
  trovaSottoMouse();
  if (schedaSopra >= 0) {
    vista = schedaSopra;
  } else if (linkSopra == 0) {
    window.location.href = "livello-1.html";
  } else if (linkSopra == 1) {
    window.location.href = "livello-2.html?rotta=" + inc.rotta + "&anno=" + inc.anno;
  }
}

// misure

function scala() {
  return min(width / 1440, (height - 57) / (900 - 57));
}

//scalo solo lo spazio sotto l'header, che è sempre alto 57
function yPagina(valore) {
  return 57 + (valore - 57) * (height - 57) / (900 - 57);
}

function margine() {
  return width * 0.0278;
}

// riga su cui poggia il breadcrumb
function yBreadcrumb() {
  return 57 + 20 * scala();
}

// inizio del pannello a destra
function xPannello() {
  let s = scala();
  return margine() + (width - 2 * margine() - 32 * s) * 1.6 / 2.6 + 32 * s;
}

// larghezza della colonna di sinistra
function larghezzaGriglia() {
  return xPannello() - 32 * scala() - margine();
}

// disco dei pallini
// le posizioni dei pallini sono in passi (distanza tra due pallini), poi le moltiplico per il passo in pixel

let punti = null; // posizioni dei pallini
let raggioPallino = 5 / 13; // raggio di un pallino, in passi

// movimento dei pallini, come nel livello 1 e 2
let movimenti = null; // un movimento per ogni pallino: dove si trova ora e quanto veloce va
let ampiezzaMovimento = 1.2; // di quanti pixel al massimo un pallino si sposta dal suo posto (come nel livello 1)
let velocitaMovimento = 0.03; // velocità massima a ogni fotogramma: più è alto, più va veloce

// centro del disco
function centroDisco() {
  let x = margine() + larghezzaGriglia() / 2;
  let y = (yPagina(y_griglia) + yPagina(y_fine_griglia)) / 2;
  return [x, y];
}

// raggio del disco di n persone
function raggioDisco(n) {
  return sqrt(n / PI) * 1.3 + 1;
}

// passo in pixel, uguale per tutti: lo scelgo in modo che ci stia anche l'incidente più grande
function passo() {
  let spazio = min(larghezzaGriglia(), yPagina(y_fine_griglia) - yPagina(y_griglia)) / 2;
  return spazio / raggioDisco(maxVittime);
}

// pallini sparsi nel disco senza toccarsi
// per ogni pallino provo punti a caso e tengo il primo abbastanza lontano dagli altri
function calcolaPunti(n) {
  if (n <= 1) {
    return [[0, 0]];
  }
  randomSeed(7); //così il disegno è sempre uguale
  let raggioUtile = raggioDisco(n) - raggioPallino;
  let minima = 2 * raggioPallino + 0.15; //distanza minima tra due pallini
  let lista = [];
  for (let i = 0; i < n; i++) {
    let migliore = [0, 0];
    let distanzaMigliore = -1;
    let prova = 0;
    while (prova < 100 && distanzaMigliore < minima) {
      //punto a caso nel disco
      let angolo = random(0, 2 * PI);
      let d = sqrt(random(0, 1)) * raggioUtile;
      let x = cos(angolo) * d;
      let y = sin(angolo) * d;
      //quanto è lontano dal pallino più vicino
      let vicino = 1000000;
      for (let k = 0; k < lista.length; k++) {
        let distanza = dist(x, y, lista[k][0], lista[k][1]); //https://p5js.org/reference/p5/dist/
        if (distanza < vicino) {
          vicino = distanza;
        }
      }
      if (vicino > distanzaMigliore) {
        distanzaMigliore = vicino;
        migliore = [x, y];
      }
      prova = prova + 1;
    }
    lista.push(migliore);
  }

  //metto in ordine i pallini dal centro verso fuori
  for (let i = 0; i < lista.length; i++) {
    let piuVicino = i;
    for (let j = i + 1; j < lista.length; j++) {
      if (dist(0, 0, lista[j][0], lista[j][1]) < dist(0, 0, lista[piuVicino][0], lista[piuVicino][1])) {
        piuVicino = j;
      }
    }
    let scambio = lista[i];
    lista[i] = lista[piuVicino];
    lista[piuVicino] = scambio;
  }
  return lista;
}

// movimento dei pallini, come nel livello 1:
// ogni pallino parte da un punto a caso e ha una sua velocità a caso, così non si muovono tutti insieme
function preparaMovimenti(n) {
  let lista = [];
  for (let i = 0; i < n; i++) {
    lista.push({
      spostamentoX: random(-1, 1), // dove si trova ora in orizzontale: -1 = tutto a sinistra, 1 = tutto a destra
      spostamentoY: random(-1, 1), // dove si trova ora in verticale: -1 = tutto in alto, 1 = tutto in basso
      velocitaX: random(-velocitaMovimento, velocitaMovimento), // quanto si sposta a ogni fotogramma
      velocitaY: random(-velocitaMovimento, velocitaMovimento),
    });
  }
  return lista;
}

// a ogni fotogramma ogni pallino si sposta un poco con la sua velocità;
// quando arriva al bordo (1 o -1) torna indietro, come una pallina che rimbalza
function muoviPallini() {
  for (let mov of movimenti) {
    mov.spostamentoX = mov.spostamentoX + mov.velocitaX;
    mov.spostamentoY = mov.spostamentoY + mov.velocitaY;
    if (mov.spostamentoX > 1) {
      mov.spostamentoX = 1;
      mov.velocitaX = -mov.velocitaX;
    }
    if (mov.spostamentoX < -1) {
      mov.spostamentoX = -1;
      mov.velocitaX = -mov.velocitaX;
    }
    if (mov.spostamentoY > 1) {
      mov.spostamentoY = 1;
      mov.velocitaY = -mov.velocitaY;
    }
    if (mov.spostamentoY < -1) {
      mov.spostamentoY = -1;
      mov.velocitaY = -mov.velocitaY;
    }
  }
}

// dati

//campo vuoto = 0
function numeroDa(i, colonna) {
  if (data.getString(i, colonna) == "") {
    return 0;
  }
  return data.getNum(i, colonna);
}

function oppure(testo, alternativa) {
  if (testo == "") {
    return alternativa;
  }
  return testo;
}

// gruppi della vista scelta: quanti pallini colorare e di che colore, nell'ordine
function gruppi() {
  let ombra = nonRegistrato; // non registrato
  if (vista == 0) {
    return [
      { n: inc.morti, legenda: "Confirmed dead", colore: rosso },
      { n: inc.dispersi, legenda: "Assumed to be dead", colore: "#ffffff64" }, // bianco trasparente
    ];
  }
  if (vista == 1) {
    return [
      { n: inc.bambini, legenda: "Children", colore: rosa },
      { n: inc.vittime - inc.bambini, legenda: "Not recorded", colore: ombra },
    ];
  }
  return [
    { n: inc.donne, legenda: "Females", colore: lilla },
    { n: inc.uomini, legenda: "Males", colore: salvia },
    { n: inc.vittime - inc.donne - inc.uomini, legenda: "Not recorded", colore: ombra },
  ];
}

//il luogo come nel CSV, se è vuoto scrivo il paese
function luogoIncidente() {
  return oppure(inc.luogo, inc.paese);
}

// mouse

function trovaSottoMouse() {
  let s = scala();
  schedaSopra = -1;
  linkSopra = -1;

  // schede
  textSize(testoSecondario * s);
  for (let i = 0; i < NOMI_VISTE.length; i++) {
    let x = xScheda(i);
    if (mouseX > x && mouseX < x + textWidth(NOMI_VISTE[i]) && mouseY > yPagina(y_schede - 46) && mouseY < yPagina(y_schede)) {
      schedaSopra = i;
    }
  }

  // breadcrumb
  let pezzi = pezziBreadcrumb();
  textSize(max(testoSecondario * s, 10));
  for (let i = 0; i < pezzi.length; i++) {
    if (pezzi[i].link >= 0 && mouseX > pezzi[i].x && mouseX < pezzi[i].x + pezzi[i].w && mouseY > yBreadcrumb() - 12 * scala() && mouseY < yBreadcrumb() + 4 * scala()) {
      linkSopra = pezzi[i].link;
    }
  }
}

// disegno

// pezzi del breadcrumb: ← All routes / Central Mediterranean / 2023
function pezziBreadcrumb() {
  let s = scala();
  let testi = ["← All routes", "/", inc.rotta + "  /  " + inc.anno];
  let link = [0, -1, 1];
  let pezzi = [];
  let x = margine();
  let spazio = 5 * s; //spazio prima e dopo le barre del breadcrumb, lo aggiungo a mano perché textWidth non conta gli spazi all'inizio e alla fine del testo
  for (let i = 0; i < testi.length; i++) {
    textSize(max(testoSecondario * s, 10));
    if (link[i] >= 0) {
    } else {
      x += spazio;
    }
    let w = textWidth(testi[i]);
    pezzi.push({ testo: testi[i], x: x, w: w, link: link[i] });
    x += w;
    if (link[i] < 0) {
      x += spazio;
    }
  }
  return pezzi;
}

function disegnaTitolo() {
  let s = scala();
  let m = margine();

  let pezzi = pezziBreadcrumb();
  textSize(max(testoSecondario * s, 10));
  textAlign(LEFT, BASELINE); // il testo poggia sulla riga
  for (let i = 0; i < pezzi.length; i++) {
    let p = pezzi[i];
    if (p.link >= 0) {
      fill(bianco);
      text(p.testo, p.x, yBreadcrumb());
      // sottolineatura 2 sotto la riga, più spessa se il mouse è sopra
      let spessore = 1;
      if (linkSopra == p.link) {
        spessore = 2;
      }
      rect(p.x, yBreadcrumb() + 2 * s, p.w, spessore);
    } else {
      fill(chiaro);
      text(p.testo, p.x, yBreadcrumb());
    }
  }

  textAlign(LEFT, BASELINE);
  fill(bianco);
  textSize(testoTitolo * s);
  text(inc.data, m, yPagina(104) + 28 * s);

  textAlign(LEFT, TOP);
  fill(255, 255, 255, 168); // bianco trasparente
  textSize(misuraLuogo * s);
  textLeading(misuraLuogo * 1.4 * s);
  text(luogoIncidente(), m, yPagina(158), larghezzaGriglia(), righeLuogo * misuraLuogo * 1.4 * s + 2 * s);
}

// se il luogo è troppo lungo lo rimpicciolisco,
// se non ci sta lo stesso va a capo e abbasso le schede
function sistemaLuogo() {
  let s = scala();
  textFont(font_sito);
  misuraLuogo = testoPrincipale;
  textSize(misuraLuogo * s);
  while (misuraLuogo > testoSecondario && textWidth(luogoIncidente()) > larghezzaGriglia()) {
    misuraLuogo = misuraLuogo - 1;
    textSize(misuraLuogo * s);
  }
  righeLuogo = 1;
  if (textWidth(luogoIncidente()) > larghezzaGriglia()) {
    righeLuogo = min(ceil(textWidth(luogoIncidente()) / (larghezzaGriglia() * 0.9)), 3);
  }
  y_schede = 236 + (righeLuogo - 1) * 20;
  y_griglia = 252 + (righeLuogo - 1) * 20;
}

function xScheda(i) {
  let s = scala();
  let x = margine();
  textSize(testoSecondario * s);
  for (let j = 0; j < i; j++) {
    x += textWidth(NOMI_VISTE[j]) + 26 * s;
  }
  return x;
}

// schede, con la linea sotto quella scelta
function disegnaSchede() {
  let s = scala();
  // linea sotto le schede
  fill(255, 255, 255, 191); // bianco trasparente
  rect(margine(), yPagina(y_schede), larghezzaGriglia(), 1.5);

  textSize(testoSecondario * s);
  textAlign(LEFT, BASELINE); // i nomi poggiano sulla loro linea di base
  for (let i = 0; i < NOMI_VISTE.length; i++) {
    let x = xScheda(i);
    if (i == vista || i == schedaSopra) {
      fill(bianco);
    } else {
      fill(255, 255, 255, 89); // schede non scelte più trasparenti
    }
    text(NOMI_VISTE[i], x, yPagina(y_schede - 28) + 11 * s);
    if (i == vista) {
      fill(bianco);
      rect(x, yPagina(y_schede) - 1, textWidth(NOMI_VISTE[i]), 2);
    }
  }
}

// un pallino per persona; cambiando scheda cambia solo il colore
function disegnaGriglia() {
  if (punti == null) {
    punti = calcolaPunti(inc.vittime);
    movimenti = preparaMovimenti(punti.length); // dopo i punti, così i punti restano dove erano
  }
  muoviPallini(); // a ogni fotogramma i pallini si spostano un poco
  let ampiezza = ampiezzaMovimento * scala(); // spostamento massimo in pixel
  let p = passo();
  let c = centroDisco();
  let d = 2 * raggioPallino * p; // diametro del pallino

  // cerchio scuro grande quanto i pallini
  let lontano = 0;
  for (let i = 0; i < punti.length; i++) {
    lontano = max(lontano, dist(0, 0, punti[i][0], punti[i][1]));
  }
  fill(2, 6, 15, 77);
  stroke(255, 255, 255, 26);
  strokeWeight(1);
  circle(c[0], c[1], 2 * ((lontano + raggioPallino) * p + 10 * p / 13));

  let lista = gruppi();
  noStroke();
  let k = 0; // numero del pallino, da 0 a vittime - 1
  for (let g = 0; g < lista.length; g++) {
    fill(lista[g].colore);
    for (let i = 0; i < lista[g].n; i++) {
      if (k < punti.length) {
        // il posto del pallino nel disco + il piccolo spostamento del movimento
        let x = c[0] + punti[k][0] * p + movimenti[k].spostamentoX * ampiezza;
        let y = c[1] + punti[k][1] * p + movimenti[k].spostamentoY * ampiezza;
        circle(x, y, d);
      }
      k++;
    }
  }
  noStroke();
}

//numeri, legenda e informazioni
function disegnaPannello() {
  let s = scala();
  let x = xPannello();
  let larghezza = width - margine() - x;
  let soft = bianco; // testi secondari
  let filetto = "#ffffff24"; // linee sottili, bianco trasparente
  let y = yPagina(124);
  textAlign(LEFT, BASELINE); // numeri e parole poggiano sulla loro linea di base
  let yNumeri = y + 43 * s; // linea di base dei numeri grandi
  let yParole = yNumeri + 34 * s; // linea di base delle parole sotto i numeri

  // i due numeri grandi con la parola sotto
  let cifre = [
    [conVirgole(inc.morti), "confirmed dead"],
    [conVirgole(inc.dispersi), "assumed to be dead"],
  ];
  let xc = x;
  for (let i = 0; i < cifre.length; i++) {
    fill(bianco);
    textSize(testoHeader * s);
    text(cifre[i][0], xc, yNumeri);
    let w = textWidth(cifre[i][0]);
    fill(soft);
    textSize(testoPrincipale * s);
    text(cifre[i][1], xc, yParole);
    w = max(w, textWidth(cifre[i][1]));
    xc += w + 28 * s;
  }
  // prima linea allineata a quella sotto le schede
  y = yPagina(y_schede);

  // informazioni sull'incidente
  fill(filetto);
  rect(x, y, larghezza, 1);
  y += 16 * s;
  let righe = [
    ["Cause of death", oppure(inc.causa, "Not recorded")],
    ["Country of origin", oppure(conSpazi(inc.origine), "Not recorded")],
  ];
  for (let r = 0; r < righe.length; r++) {
    fill(255, 255, 255, 168);
    textSize(testoSecondario * s);
    textAlign(LEFT, BASELINE);
    text(righe[r][0], x, y + 11 * s); // titolo della riga
    fill(bianco);
    textAlign(LEFT, TOP);
    //quante righe occupa il testo, al massimo 3
    let righeTesto = min(ceil(textWidth(righe[r][1]) / (larghezza * 0.9)), 3);
    textLeading(21 * s); //distanza tra una riga e l'altra
    text(righe[r][1], x, y + 21 * s, larghezza, righeTesto * 21 * s);
    y += 21 * s + righeTesto * 21 * s + 14 * s;
  }
  y += 2 * s;

  // legenda
  fill(filetto);
  rect(x, y, larghezza, 1);
  y += 16 * s;
  let lista = gruppi();
  textSize(testoSecondario * s);
  for (let i = 0; i < lista.length; i++) {
    let yRiga = y + 6 * s + i * 27 * s; // centro della riga
    fill(lista[i].colore);
    circle(x + 7 * s, yRiga, 14 * s);
    fill(bianco);
    textAlign(LEFT, CENTER);
    text(lista[i].legenda, x + 24 * s, yRiga);
    if (vista > 0) {
      // in Age e Sex scrivo anche quanti sono
      let xNumero = x + 24 * s + textWidth(lista[i].legenda) + 8 * s;
      text(conVirgole(lista[i].n), xNumero, yRiga);
    }
  }
  textAlign(LEFT, BASELINE);
  y += lista.length * 27 * s;
  fill(soft);
  text("One dot is one person", x, y + 11 * s);
}

// testi

// "a,b,c" -> "a, b, c"
function conSpazi(testo) {
  let pezzi = testo.split(",");
  let risultato = pezzi[0];
  for (let i = 1; i < pezzi.length; i++) {
    if (pezzi[i] != "") {
      risultato += ", " + pezzi[i];
    }
  }
  return risultato;
}

// 1022 -> "1,022"
function conVirgole(n) {
  if (n < 1000) {
    return "" + n;
  }
  let migliaia = floor(n / 1000);
  let resto = "" + (n % 1000);
  while (resto.length < 3) {
    resto = "0" + resto;
  }
  return migliaia + "," + resto;
}