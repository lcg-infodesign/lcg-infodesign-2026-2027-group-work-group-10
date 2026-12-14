// le sezioni della pagina, nello stesso ordine dell'indice
let sezioni = ["source", "counted", "dead", "gaps", "choices", "glossary", "data"];

function setup() {
  noCanvas(); // qui non disegno niente, mi serve solo draw
}

function draw() {
  // la sezione attiva è l'ultima il cui titolo è già salito sopra metà finestra
  let attiva = sezioni[0];
  for (let id of sezioni) {
    let sopra = select("#" + id).position().y - window.scrollY;
    if (sopra < windowHeight / 2) {
      attiva = id;
    }
  }

  // in fondo alla pagina accendo l'ultima, anche se è corta
  let altezzaPagina = select("body").size().height;
  if (window.scrollY + windowHeight >= altezzaPagina - 2) {
    attiva = sezioni[sezioni.length - 1];
  }

  // illumino la voce attiva, le altre tornano come nel css
  for (let id of sezioni) {
    let voce = select("#voce-" + id);
    if (id == attiva) {
      voce.style("color", "#ffffff");
      voce.style("border-left-color", "#ffffff");
      voce.style("font-weight", "600");
    } else {
      voce.style("color", "");
      voce.style("border-left-color", "");
      voce.style("font-weight", "");
    }
  }
}
