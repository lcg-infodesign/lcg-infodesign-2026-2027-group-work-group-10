
//VARIABILI PER LE ANIMAZIONI LISTA

let data; // tabella del CSV: una riga = un incidente
let bolle = []; // lista con un oggetto per ogni incidente

// I QUATTRO NUMERI GRANDI CHE CRESCONO DA SOLI
let obiettivi = [41, 92, 12924, 22768]; // fin dove sale il numero
let simboli = ["%", "%", "", ""]; // cosa scrivo dopo il numero mentre sale
let finali = ["41%", "92%", "12,924", "22,768"]; // come lo scrivo quando ha finito
let schermate = [2, 2, 3, 3]; // in quale schermata sta 
let colonne = [0.06, 0.56, 0.06, 0.56]; // a che punto della larghezza sta
let arrivi = [-1, -1, -1, -1]; // in che fotogramma sono arrivata alla schermata (-1 = non ancora)
let scritte = []; // 4 fotogtsmmi

let durataConta = 72; // quanti fotogrammi dura il conteggio -->  a 60 al secondo
let scorrimento = 0; // quante schermate ho scorso --> 0 = la prima, 4 = l'ultima


// SET UP  - PREPARAZIONE
async function setup() {
  createCanvas(windowWidth, windowHeight);
  angleMode(DEGREES); // gli angoli sono in gradi

  // creo i quattro numeri nella pagina
  for (let i = 0; i < obiettivi.length; i++) {
    let scritta = createElement("p", "0");
    scritte.push(scritta);
  }

  data = await loadTable("assets/mediterraneo.csv", ",", "header");

  randomSeed(7); // così le posizioni "a caso" sono sempre le stesse

  for (let rowNumber = 0; rowNumber < data.getRowCount(); rowNumber++) {
    let bolla = { //il for crea una bolla con posto a caso
      x: random(1), // posizione tra 0 e 1 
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
  clear(); 

  // 1. Calcola quanto ho scorso la pagina
  // window.scrollY = quanti pixel ho scorso -->un valore del browser

  scorrimento = window.scrollY / height;
  let pagina = map(scorrimento, 0, 4, 0, 1); 
  if (pagina < 0) {
    pagina = 0;
  }
  if (pagina > 1) {
    pagina = 1;
  }

 
  aggiornaNumeri();
  // funzione per far salire i numeri ogni volta che viene richiamata all'interno di draw

  //BOLLE - ANIMAZIONE
  
  // all'inizio della pagina le bolle sono il 15% alla fine tutte
  let quante = map(pagina, 0, 1, 0.15, 1);

  // dimensioni: sqrt --> così l'AREA della bolla è proporzionale alle vittime
  let scala = (min(width, height) * 0.1) / sqrt(1022); // 1022 = vittime dell'incidente più grande

  // DISEGNO LE BOLLE
  // colore: all'inizio chiaro, scorrendo diventa blu scuro
  let rosso = map(pagina, 0, 1, 188, 24);
  let verde = map(pagina, 0, 1, 201, 41);
  let blu = map(pagina, 0, 1, 216, 74);
  //Uso map per trasformare la posizione dello scroll nei valori colore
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

      fill(rosso, verde, blu, trasparenza);
      noStroke(); // niente bordo
      circle(x, y, d);
    }
  }
}


// ANIMAZIONE DEI NUMERI

// COUNT-UP: i numeri crescono DA SOLI da 0 al loro valore quando arrivo alla loro schermata.
// FRAMECOUNT (reference p5) = contatore fotogrammi il numero sale da solo
//https://p5js.org/reference/p5/frameCount/
//https://inorganik.github.io/countUp.js/ esempi
//https://github.com/inorganik/countUp.js codice
function aggiornaNumeri() { // fa salire i numeri, la richiamo nel draw
  for (let i = 0; i < obiettivi.length; i++) {
    // obiettivi[i] = il numero di cui mi sto occupando in questo giro del for

    // metto il numero al suo posto
    let altezzaNumero = min(150, width * 0.09) * 1.1;
    scritte[i].position(width * colonne[i], height * (schermate[i] + 0.53) - altezzaNumero);

    // quanto sono lontano dalla schermata del numero --> 0 = ci sono, 1 = una schermata di distanza
    let distanza = scorrimento - schermate[i];

    // arrivo alla schermata
    if (distanza > -0.25 && distanza < 0.25 && arrivi[i] == -1) {
      arrivi[i] = frameCount;
    }
    // sono andata via dalla schermata --> torno a -1, così se ci ritorno il conteggio riparte
    if (distanza < -1 || distanza > 1) {
      arrivi[i] = -1;
    }

    // quanto è andato avanti il numero a salire  0 = non partito, 1 = finito (72 fotogrammi)
    let quanto = 0;
    if (arrivi[i] != -1) {
      quanto = (frameCount - arrivi[i]) / durataConta;
      if (quanto > 1) {
        quanto = 1;
      }
    }

    // EASE OUT cubic ( curva "outCubic" di CountUp.js): veloce all'inizio, lento alla fine,
    // così le ultime cifre si leggono
    //https://inorganik.github.io/countUp.js/
    let resto = 1 - quanto;
    quanto = 1 - resto * resto * resto; //per rendere il movimento dell'alzata del numero più smooth

    // ceil arrotonda per eccesso;
    // .html() cambia il testo del numero
    scritte[i].html(ceil(obiettivi[i] * quanto) + simboli[i]);
    // quando ha finito di salire scrivo il numero finale, con la virgola
    if (quanto == 1) {
      scritte[i].html(finali[i]);
    }
  }
}


function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}