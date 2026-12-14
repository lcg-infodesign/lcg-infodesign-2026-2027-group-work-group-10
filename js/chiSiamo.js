
let nomi = ["Beatrice", "Marta", "Marco", "Filippo", "Cristian", "Chiara"];
let cognomi = ["Biella", "Boioli", "Frasson", "Marini", "Moretti", "Sorarù"];

let persone = []; // una per ogni bolla

//misure pag
let altezza_header = 57; 

let raggioBolla = 85;
let ampiezza = 6; // quanto si allontana ogni pallino dal suo posto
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

async function setup() {
  createCanvas(windowWidth, windowHeight);
  angleMode(DEGREES);

  await document.fonts.load('400 16px "Sora"');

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
  let velocita = random(1, 3); // velocità massima dei pallini di questa bolla

  for (let i = 0; i < tentativi; i++) {
    // punto a caso dentro la bolla direzione distanza dal centro
    let raggio = random(3, 10);
    let angolo = random(360);
    let distanza = random(raggioBolla - raggio - ampiezza - 4);

    let pallino = {
      raggio: raggio,
      x: cos(angolo) * distanza, // x e y partono dal centro della bolla
      y: sin(angolo) * distanza,
      fase: random(360), // da che punto del giro parte
      velocita: random(-velocita, velocita), // negativa = gira al contrario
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
    // ampiezza * 2 => lo spazio che serve a tutti e due per muoversi senza toccarsi
    if (dist(nuovo.x, nuovo.y, p.x, p.y) < nuovo.raggio + p.raggio + ampiezza * 2) {
      return false;
    }
  }
  return true;
}

// titolo
function disegnaTitolo() {
  let s = scala();
  fill(255);
  textAlign(CENTER, BASELINE);
  textSize(testoTitolo * s);
  text("About us", width / 2, py(128));

  for (let i = 0; i < righe.length; i++) {
  
    textSize(testoSecondario * s);
    let correzione = (larghezzaTesto * s) / textWidth(righe[i]);
    textSize(testoSecondario * s * correzione);
    text(righe[i], width / 2, py(128) + (38 + i * 22) * s);
  }
}

// la bolla con i pallini e, di fianco, nome e cognome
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
    // ogni pallino fa un piccolo giro intorno al suo posto
    let giro = frameCount * p.velocita + p.fase;
    let xPallino = p.x + cos(giro) * ampiezza;
    let yPallino = p.y + sin(giro) * ampiezza;
    circle(x + xPallino * s, y + yPallino * s, p.raggio * 2 * s);
  }

  // nome e cognome partono 24 dopo il bordo della bolla
  let xNome = x + (raggioBolla + 24) * s;
  fill(255);
  textAlign(LEFT, BASELINE);
  textSize(testoPrincipale * s);
  text(persona.nome, xNome, y - 8 * s);
  text(persona.cognome, xNome, y + 24 * s); // 32 più sotto, quindi il cognome sta su una seconda riga
}


function scalaY() {
  return (height - altezza_header) / (900 - altezza_header);
}

// lebolle non si defromano
function scala() {
  return min(width / 1440, scalaY());
}

function py(y) {
  return altezza_header + (y - altezza_header) * scalaY();
}
