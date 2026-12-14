
let nomi = ["Beatrice", "Marta", "Marco", "Filippo", "Cristian", "Chiara"];
let cognomi = ["Biella", "Boioli", "Frasson", "Marini", "Moretti", "Sorarù"];

let persone = []; // una per ogni bolla


let altezza_header = 57; 

let raggioBolla = 85;
let ampiezza = 4; // quanto si allontana al massimo ogni pallino dal suo posto
let distanzaColonne = 410; // distanza calcolata al centro tra una bolla e l'altra
let larghezzaGruppo = 1100; // dal bordo della prima bolla alla fine dei nomi della terza colonna

// testi
let testoTitolo = 36; 
let testoPrincipale = 22;
let testoSecondario = 14; 

//testo giustificato
let righe = [
  "We are six second-year Communication Design students at Politecnico di Milano, and we made The",
  "Unfinished Journey for the course Computer Graphics for Information Design. We chose this topic",
  "because thousands of migrants have died or gone missing in the Mediterranean, close to where we",
  "live, and we tend to underestimate how many they are. We wanted to draw attention to the victims.",
];
let larghezzaTesto = 696; // tutte le righe vengono larghe così

function setup() {
  createCanvas(windowWidth, windowHeight);
  angleMode(DEGREES);

  for (let i = 0; i < nomi.length; i++) {
    persone.push(creaPersona(nomi[i], cognomi[i]));
  }
}

function draw() {
  clear(); 
  textFont("Sora");
  noStroke();

  disegnaTitolo();
  for (let i = 0; i < persone.length; i++) {
    disegnaPersona(persone[i], i);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// nome, cognome e pallini
function creaPersona(nome, cognome) {
  let persona = { nome: nome, cognome: cognome, pallini: [] };
  let tentativi = random(10, 200); // più tentativi = più pallini
  let velocita = random(0.02, 0.06); // velocità massima dei pallini di questa bolla

  for (let i = 0; i < tentativi; i++) {
    // punto a caso dentro la bolla: direzione e distanza dal centro
    let raggio = random(3, 10);
    let angolo = random(360);
    let distanza = random(raggioBolla - raggio - ampiezza - 4);

    let pallino = {
      raggio: raggio,
      x: cos(angolo) * distanza, // x e y partono dal centro della bolla
      y: sin(angolo) * distanza,
      spostamentoX: random(-1, 1), // dove si trova ora: -1 = tutto a sinistra, 1 = tutto a destra
      spostamentoY: random(-1, 1), // -1 = tutto in alto, 1 = tutto in basso
      velocitaX: random(-velocita, velocita), // quanto si sposta a ogni fotogramma (negativa = verso sinistra)
      velocitaY: random(-velocita, velocita), // (negativa = verso l'alto)
    };

    // lo tengo solo se il posto è libero
    if (postoLibero(pallino, persona.pallini)) {
      persona.pallini.push(pallino);
    }
  }
  return persona;
}

// controllo che il pallino nuovo sia abbastanza lontano da tutti quelli già messi
function postoLibero(nuovo, pallini) {
  for (let p of pallini) {
    let distanzaX = nuovo.x - p.x;
    let distanzaY = nuovo.y - p.y;
    let distanza = sqrt(distanzaX * distanzaX + distanzaY * distanzaY);

    // ampiezza * 3 => lo spazio che serve a tutti e due per muoversi senza toccarsi
    if (distanza < nuovo.raggio + p.raggio + ampiezza * 3) {
      return false;
    }
  }
  return true;
}

// titolo
function disegnaTitolo() {
  let s = scala();
  push(); 
  fill(255);
  textAlign(CENTER);
  textSize(testoTitolo * s);
  text("About us", width / 2, py(128));

  for (let i = 0; i < righe.length; i++) {
  
    textSize(testoSecondario * s);
    let correzione = (larghezzaTesto * s) / textWidth(righe[i]);
    textSize(testoSecondario * s * correzione);
    text(righe[i], width / 2, py(128) + (38 + i * 22) * s);
  }
  pop();
}

// la bolla con i pallini e di fianco nome e cognome
function disegnaPersona(persona, i) {
  let s = scala();

  // tre persone per riga
  let colonna = i % 3; 
  let riga = floor(i / 3); 

  // centro della bolla: parto da metà pagina e vado a sinistra di metà gruppo, così il gruppo è centrato
  let x = width / 2 + (-larghezzaGruppo / 2 + raggioBolla + colonna * distanzaColonne) * s;
  let y = py(445 + riga * 235);

  fill(255, 255, 255, 45); // bolla chiara e trasparente
  circle(x, y, raggioBolla * 2 * s);

  fill("#0b1626"); // pallini blu scuro
  for (let p of persona.pallini) {
    // a ogni fotogramma il pallino si sposta un pochino dal suo posto
    muoviPallino(p);
    let xPallino = p.x + p.spostamentoX * ampiezza;
    let yPallino = p.y + p.spostamentoY * ampiezza;
    circle(x + xPallino * s, y + yPallino * s, p.raggio * 2 * s);
  }

  // nome e cognome partono 24 dopo il bordo della bolla
  let xNome = x + (raggioBolla + 24) * s;
  fill(255);
  textSize(testoPrincipale * s);
  text(persona.nome, xNome, y - 8 * s);
  text(persona.cognome, xNome, y + 24 * s); // 32 più sotto, quindi il cognome sta su una seconda riga
}

//  ogni fotogramma il pallino si sposta un poco con la sua velocità
function muoviPallino(p) { //sposta un pallino alla volta
  p.spostamentoX = p.spostamentoX + p.velocitaX;
  p.spostamentoY = p.spostamentoY + p.velocitaY;

  if (p.spostamentoX > 1) {
    p.spostamentoX = 1;
    p.velocitaX = -p.velocitaX;
  }
  if (p.spostamentoX < -1) {
    p.spostamentoX = -1;
    p.velocitaX = -p.velocitaX;
  }
  if (p.spostamentoY > 1) {
    p.spostamentoY = 1;
    p.velocitaY = -p.velocitaY;
  }
  if (p.spostamentoY < -1) {
    p.spostamentoY = -1;
    p.velocitaY = -p.velocitaY;
  }
}

function scalaY() {
  return (height - altezza_header) / (900 - altezza_header);
}

// le bolle non si deformano
function scala() {
  return min(width / 1440, scalaY());
}

function py(y) {
  return altezza_header + (y - altezza_header) * scalaY();
}
