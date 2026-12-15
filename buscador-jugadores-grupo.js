/* Índice independiente de consulta de jugadores del grupo.
   Solo nombres y equipos: no almacena números de identidad ni modifica la base principal. */
(() => {
  "use strict";
  const NOMINAS_GRUPO = [
    { equipo: "Varona", jugadores: [
      "Heriberto Hernández Ávila","Osmani Díaz Córdova","Dunie Ayala Cabreja","Yordanis Suárez",
      "Mario Luis Gavilán Camejo","Andy M. Gual Díaz","Roberto Vidal Blanco","Félix Pedroso",
      "Yosmar Cárdenas Guzmán","Ismel Díaz López","Nilson Armando Pérez Salas","Alexis Díaz Martínez",
      "Vladimir Silva Pavón","Giorbis Bravo Torres","Reinier Hernández Campos","Ernesto Iglesias Blanco",
      "Leandro Castillo Pinillo","Yuleixi Aponte Mendoza","Julio César Salazar","Rolando García Mauri",
      "Yúnior Rosabal Álvarez","Ramón Figueredo Manreza","Reinel Leon","Magdiel Gutiérrez García",
      "Adrián González","Antonio Betancourt Falcón","Adrian Cobas Zamora"
    ]},
    { equipo: "Guardianes", jugadores: [
      "Alexander Flores Rivero","Lirdo Flores Almor","Omar Flores Almor","Yunier Stugar Flores",
      "Lesnier Linares Lopez","David Rodriguez Lopez","Jose Rene Castillo","Alberto Reyes Delgado",
      "Lester Bongo Cremet","Daniel Bermada Castro","Raimel Chirino Martínez","Wualfrido Isas Suarez",
      "Osmar Arzuaga Bernal","Mauro Elias Baldo Flores","Pablo Francisco Luis Simón","Malcon Duarte Lobaina",
      "Isley Tamayo Del Pino","Jose Lopez Bertot","Alejandro Malgrad Castañeda","Carlos Ravelo Cola",
      "Michel Alejandro Valdés","Leonel chaveco Despaigne","Anthony Rafael Fonseca","Luis Miguel Ramires Iglesias"
    ]},
    { equipo: "Tigres de Marianao BC", jugadores: [
      "Eduardo R. Rodríguez Bet","Víctor Machín Aranzola","José A Estrada Ramírez","Yadel Ferrales Pérez",
      "Óscar Martínez Mendoza","Yubiskyi Cabrera Espinoza","Hilier Cutiño Perdomo","Orlando Marrero García",
      "Leonel Romero Vazquez","Yusnier Blanco Espinosa","Juan C García Velázquez","Keiber Ramírez Pérez",
      "Yoilan Sánchez Hechavarría","Leonardo J Leonard Cedeño","Matius González Araujo","Maykol Hernández Garcés",
      "Siomelis Calderin Veliz","Abel A Jauregui Cue","Misael Milan Martines","Carlos Enrique Gonzalez Serrano"
    ]},
    { equipo: "Habana Vieja", jugadores: [
      "Hamley Jesús Lopez Parada","Frank Maikel Rodriguez Seuludis","Brian Carlos Noa Martínez",
      "Osbel Mendosa Nuñez","Maikel Kindelan Hechevarria","Luis Lázaro Días Gomes","Yordan Cantero Emerson",
      "Miguel Alfredo Tabares","Jorge Luis Silva Martínez","Rey David Ricardo Peña","Juan José Martínez Campos",
      "Carlos Michel Pelayo","Alejandro Antunez Cárdenas","Yasser García Cabrejas","Antonio Miguel Suarez Milian",
      "Edgar Hernandez Arias","Miguel Herrera Lopez","Rene Negret Sarrano","Johan Queralta Morales",
      "Jansel Sotomayor Balanque","Ruslan Dominguez Dela torre","Yusiel Rodríguez Miranda"
    ]},
    { equipo: "Calle 13", jugadores: [
      "Leunan Lazo Acosta","Yoanis González León","Luis Delgado Marrero","Reinier Avila Domingues",
      "Yosbel Pérez Jerez","Miguel Pérez Peñalver","Reynier Estrada González","Landy Marin Cuesta",
      "Niobel De La Osa Fuentes","Ernesto Miguel Torres","Andre Pitaluga Valera","Yasmel Romero Cue",
      "Jorge Parada Rodriguez","Yosniel Abramonte Barrieto","Yusuan Rodriguez","jorge Felix Hernández",
      "Alber Zaldivar","Yusniel Hodelin Daniels","Janiel Martínez Veliz","Ariel Valle Baez",
      "Caslos de la torre Lafita","Aleski Zalasar","Sandy Osorio Blanco","Yoandys Campos Piñero",
      "Eddy Zamora Perez","Ailier Oyazabar Sanchez","Amauri Zalasar del Toro","David Ruben Pluma Morejon"
    ]},
    { equipo: "La Unión", jugadores: [
      "Yaniel Calviño Cruz","Alexander Lugones","Álvaro Luis Maceo","Yiosdanni Díaz Morales",
      "Yusnier estrada Domínguez","Daniel Salgado Guevara","Yosvani Triguero Rodriguez","José Antonio martinez",
      "Arturo Ferrer","Mauricio salabarria Rodríguez","Joaquin Lara Castro","Raciel Batista Martiatu",
      "Angel Gonzalez Hernandez","Angel Andrés Lopez Torres","Juan León González","Yoel Mestre Reyes",
      "Andy de Armas","Eduardo Bass","Cesar Cera Ruano","Rey Yaniel Oxamendi","Julio Raizan Montesino",
      "Ariel Sánchez sobredo","José Angel Fuentes","Yasel Mesa Mayolino","Arquimedes Hernández Garcia",
      "Yorgenis Same Sanchez","Reinier Rivero Suárez"
    ]},
    { equipo: "La Familia", jugadores: [
      "Misael Banasco","Yadiel Carlos","Jorge Carlos Cespa","Adrian Banasco","Lazaro Jesús Banasco",
      "Dayron Hidalgo","Roiner Torres Llanes","Jose Armando Pérez","Maykel Hernández Ramires",
      "Jesus Fernández Valdés","Alien Martínez","Maykel Pedroso Pineda","Lazaro Ricardo García",
      "Yael Flores","Erick Vladimir Hernández","Felix Alberto Suarez","Deibi Sata","Adrian Santiesteban",
      "Stayler Hernández","Gerardo Sanchez","Jorge Luis Arena","Jordin Rodríguez Baez","Dariel Torres Cordova"
    ]},
    { equipo: "Carlos P.S.", jugadores: [
      "Osiel Perez Pedrasa","Gilberto Enrique Iglesias","Luis Michel Cordobés","Luis Orlando Arteaga",
      "Holmis Gonzales Camacho","Raul Villarino Llanuza","Ebbert Sosa Carbajal","Lazaro Perez Padilla",
      "Kelly Ríos Fulleda","Lazaro Blanco Bravet","Yojanssy Batista Rivero","Yuniel de la Cuesta",
      "Michael Carlos Gracias","Yusniel Gutierres Vazquez","Yoendrys Pérez Beltran","Yordan Wuilian Bustamante",
      "Jesus Azahares Acosta","Gerli vicet Guerra","Alejandro Espichicoque Mestre","Alejabdro Infante Rodriguez",
      "Gustavo Diaz González","Eduar Guillen","Alfredo Alejandro Borrero","Kevin Gonzales"
    ]},
    { equipo: "Los Piratas", jugadores: [
      "Alberto Rivera","Jordan Ramires","Ernesto Benites Hidalgo","Octavio lopez Medero",
      "Antonio Céspedes Sanchez","Manuel Lara Álvarez","Adrian Martínez Chaviano","Carlos Martínez Fasneda",
      "Frangel Garcia Quintero","Dariel Reyes Valdés","Anyelo Gomez Pino","Elson Fuentes Trejo",
      "Noel Reyes Valdés","Jorge .L.Socarras","Lazaro Ramires Gerez","Jefferson Hernández Ceballos",
      "Manuel Garcia","Enrrique Hall Urra","Gabriel Arecez Perez","Joel Martínez","Alain Martínez Borges",
      "Gielser Romero salazar","Ernesto Zarate Trujillo","Francisco Mora Vicet","Alejandro Rodriguez Blanco",
      "Edson Suarez"
    ]},
    { equipo: "Santa Felicia", jugadores: [
      "Jorge Luis Rivero Pozo","Alexander Martínez Pelegrin","Luis Nestor Mendez Calcedo","Fran Kiala Mendez",
      "Yordan Rivero Pozo","Vicente Gonzalez Fonseca","Juan Manuel de Leon Gonzalez","Cristian Morales Rodriguez",
      "Jose Angel More Mendieta","Frank Dueñas Graces","Yoset Oceguera Vega"
    ]},

    { equipo: "La Hermandad", jugadores: [
      "Lazaro Livan Basulta La Rosa","Angel Rolando Rodriguez Arevalo","Yariel Mozo Pita",
      "Yordanis Portales Rodriguez","Angel Felix Fernandez Despaigne","Rolando Pedro Herrera Adan",
      "Jairon Padron Barrios","Yosette Barbaro Hernandez Negrete","Amed Daniel Chinicle Olivera",
      "Edisbel Aldana Riera","Yan Pablo Marichal Izaguirre","Ramses Josvany Gonzales Villalon",
      "Alejandro Naranjo Medina","Luis Angel Silva Bravo","Frank Roberto Ferrer Perez",
      "Josue Manuel Curbelo Portela","Ramon Irochy Zuñiga","Yuriesny Romero Ricano",
      "Jonathan Brook","Cristian Adriano Hernandez Gutierrez"
    ]},
    { equipo: "Royals del Cerro", jugadores: [
      "José Jarvey Riesgo Padrón","David Quiala Roa","William Galdo Gonzalez","Alejandro Boza Batista",
      "Pablo Rodríguez Amado","Nolan Guerra Fernández","Abraham Rodríguez Barnet","Diovis Figueredo Gonzalez",
      "José Carlos Martínez","Hugo Fajardo Hernández","Yasiel Rodríguez Valdez","Leandro Valdez Herrera",
      "Lester David Balón Villalon","Yohany Farres Núñez","Vince Torres Serra","Alexeis Linares Zaldivar",
      "Yoasan Guillen Roowok","Oreste Miranda González","Lázaro Torres Mons","Hector Alvarez Lesesma",
      "Luis Addiel Batle Pasilla","Hansel Peres Escalona","Freddy Santana González",
      "Miguel Ángel Muñiz Morales","Liosbel Figueroa Delgado","Raudel Goicochea Menéndez",
      "Yadiel Pérez Martínez","Ángel Alexander Díaz Matos"
    ]},
    { equipo: "Guerreros de Centro Habana", jugadores: [
      "Geovanni González Soliva","Luis Alberto Lopez","Rafael Alfonzo García","Cristian Lopez García",
      "Lázaro G Mesa Domínguez","Alexander Navas Rodríguez","Reinier Domínguez Martínez",
      "Yosniel Vizcaino González","Yoandy Masamuto Pérez","Yosbani Carvajal Matamoros",
      "Raicel Hernerson Armenteros","Gabriel Pérez Díaz","Yilber Guerrero Céspedes",
      "Reymi Jiménez Fundora","Amirka E Sevillana","Jorge Luiz Echevarría García",
      "Marlon Andrez Rodriguez","Hinley Pérez Pérez","Ruben Dariel Jr Milhet Labori",
      "Naychell Valentin Quiñones","Sergio Castillo Domínguez","Edson Rodriguez Berrios",
      "Maikel Caldozo Alfonzo","Jhoan Cristian Limonta Martinez",
      "Juhannier Díaz Santiesteban","Roibel Escobar Rodriguez","Yimi Oliver Dorticos",
      "Juan Xavier Peñalver A","Yasser Julio González Castro A","Yunior Alayo Alvarez"
    ]},
    { equipo: "Titanes", jugadores: [
      "Osvaldo Brismat Remedios","Guillermo González Morales","Gelbis Flores Valdés",
      "Yorelsi Córdoba Ramires","Julio Cesar Yero Tomes","Raul Abdel González","Rafael Enrique",
      "Yosbel Chao Leyva","Lazaro Suarez Ramires","Alejandro Marcos Ralcon","Fidel Lopez Quintana",
      "Arian Álvarez de Armas","Jose Antonio Pillo","Eddy Dariel Rodriguez","Javier Milanes Aguila",
      "Adriel Figueredo Torres","Sean Rangel Garcia","Yosmani Cordero Perera","Alejandro Chang Piedra",
      "Leonardo Rene Monteagudo","Alexis Calderin Columbie","Antonio Cabrera Rodriguez",
      "Franco Fabelo Fernández","Olaf Hernández Estrada","Anthoni Marrero Velasquez",
      "Daniel Baez Camacho","Alexis Pineda Pita","Victor Manuel Menendez Fernández"
    ]},
    { equipo: "Tiburones", jugadores: [
      "Ernesto Armando Romero","Maykel Arzola Erasti","Yoensi Blondin","Yoan Valdés",
      "Jorge Luis Pereira","Julio Company","Yoan Sotolongo","Miguel Guerra","Yusniel Veliz",
      "Jose Carlos Garzon","Yasmany Vital","Alfredo Aballi","Ismel Cardenas","Roylan Pedroso",
      "Leonel Peralta","Kike Hernández","Lazaro Baguer","Yuriel Lagart Román","Manuel",
      "Rafael Arias Puebla","Osciel Oscar Flores","Alejandro Pacheco Prieto"
    ]},
    { equipo: "Juveniles", jugadores: [
      "Pedro Daniel Remolar León","Yosami Lopez Jimenes","Yunier Vera Guiarte","Cristian González",
      "Rolando Ruiz Abrante","Issac Saleros León","Cesar Moran González","Yasiel Bicet Palido",
      "Gerardo Arias Gusman","Alexei Torres Faure","Miguel Carreras","Josue Hernandez",
      "Oslay Luis Pie Díaz","Randy Álvarez Mulgado","Estarlen Ascuy","Eddy Guillén Rodriguez",
      "Yamil Rayes","Onabis Sosa","Oslay Jorge Pie Díaz","Yaniel Suarez Hernández",
      "Alejandro Guerrero Guerrero Reyes","Sandy Daniel Capote","Eduardo Edil Izquierdo Sosa",
      "Ariel Mayari","Michel Muñoz"
    ]},
    { equipo: "La Farándula", jugadores: [
      "Edian David Castro","Yordan David Castro","Yanloy Smith De Armas","Xavier González Rodriguez",
      "Yarrizon Iglesias Reyes","Miguel Alejandro SanLias","Lazaro Ramos Cartaya","Heriberto Reyes Campos",
      "Jesus Alejandro Rodriguez","Yael Díaz Ofarrie","Etian Madrazo Lafecte","Leroy Ramires Arzola",
      "Julio Rodriguez Duran","Yariel Garcia Morejon","Sariel Prieto Rodriguez","Ronal Benites Rodriguez",
      "Manuel Jasan Roca","Reinol Reinosa Gonzales","Leonardo Valdés Rodriguez","Yoelkis Fuentes Díaz",
      "Osmani Angel Castro","Leonardo Rodriguez Damas","Yunier Alejandro Tejo Viera",
      "Luis Cabrera Alfonso","Alejandro Reyes Nuñez","Sergio Rodriguez Herrera",
      "Carlos Alberto Luben Pacheco","Luis Adrian Vega Enriquez","Joandre Arnaldo Morejon Lopez",
      "Humberto Jorge Sandoval"
    ]},
    { equipo: "Indios", jugadores: [
      "Leonardo Antonio Figueroa Rivero","Pablo Cárdenas Bottino","Oslien Sosa Pérez",
      "Luis Pérez Cordoba","Arisdel Oses Amey","Carlos Ali Valdés Fleites","Daniel Castro Ferrer",
      "Ariel Hechevarria Calvo","Orlando Terry Agramonte","Julio Antonio Fernández Leal",
      "Yankiel Diaz","Rudi Navarro Marin","Bryan Javier Gonzalez Baños","Eryk Javier Garcia Saez",
      "Pedro Pablo Pompa Leyva","Overlandy Martínez Villa","Oscar Padron Lopez",
      "Arturo Lázaro Valdez Madariaga","Piter Gamez Medero","Wilfredo Cordovi Bazan",
      "Renier Leyva Lopez","Richard Orlando Luis Castro","Yusiel Rodriguez","Marlon Veitia Urrutia",
      "Lirdo Alejandro Flores","Daniel Mojena Viña","Guillermo Cuevas","Gardy Daniel Nuñez Roque",
      "Jesús Betancourt Iturralde","Oscar Bencomo Rodríguez"
    ]},
    { equipo: "SwuinHavana", jugadores: [
      "Denys Rodríguez Iglesias","Reynier Hechavarria Montalvo","Jhannier Diaz Santiesteban",
      "Hamsell Bravo Quintero","Jandy Pineda Manso","Alain Julio Pérez Pedro","Leonel Romero Vazquez",
      "Lazaro Vallin Martinez","Kevin Enrique Acosta López","Raydel Feliciano Herrera",
      "Raynier Fraga Ceballos","Michel Goas Pineda","Ariel Alcalá Olivera",
      "Juan Gilberto Navarro Torres","Alien Rouseaux Matos","Emilio Peraza González",
      "Luís Angel Cerulia Campos","Fabio Martínez","Carlos Ariel Navarro Torres"
    ]},
  ];

  function normalizar(valor) {
    return String(valor || "").toLocaleLowerCase("es").normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function escapar(valor) {
    return String(valor).replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
  }
  window.inicializarBuscadorGrupo = function(contenedor) {
    if (!contenedor || contenedor.querySelector("#buscadorGrupoJugadores")) return;
    const seccion = document.createElement("section");
    seccion.id = "buscadorGrupoJugadores";
    seccion.innerHTML = `
      <hr>
      <h3>Equipos del grupo</h3>
      <div class="directorio-equipos-grupo">
        ${NOMINAS_GRUPO.map(grupo => `<article class="resultado-reglamento"><b>${escapar(grupo.equipo)}</b><p>${grupo.jugadores.length} jugadores en el índice de consulta</p></article>`).join("")}
      </div>
      <h3>Buscador de jugadores del grupo</h3>
      <p>Consulta por nombre, apellido o parte del nombre. Índice disponible sin conexión.</p>
      <label for="consultaJugadorGrupo">Nombre y/o apellido del jugador</label>
      <input id="consultaJugadorGrupo" type="search" placeholder="Ej.: Juan Pérez" autocomplete="off">
      <p id="estadoJugadorGrupo" aria-live="polite">Base de consulta: ${NOMINAS_GRUPO.length} equipos.</p>
      <div id="resultadosJugadorGrupo" aria-live="polite"></div>
    `;
    contenedor.appendChild(seccion);
    const entrada = seccion.querySelector("#consultaJugadorGrupo");
    const estado = seccion.querySelector("#estadoJugadorGrupo");
    const resultados = seccion.querySelector("#resultadosJugadorGrupo");
    const indice = NOMINAS_GRUPO.flatMap(grupo => grupo.jugadores.map(nombre => ({
      nombre, equipo: grupo.equipo, normalizado: normalizar(nombre)
    })));
    entrada.addEventListener("input", () => {
      const consulta = normalizar(entrada.value);
      if (!consulta) {
        estado.textContent = "Base de consulta: " + NOMINAS_GRUPO.length + " equipos · " +
          indice.length + " jugadores. Escribe un nombre o apellido.";
        resultados.innerHTML = "";
        return;
      }
      const palabras = consulta.split(" ");
      const encontrados = indice.filter(j =>
        palabras.every(palabra => j.normalizado.includes(palabra))
      );
      estado.textContent = encontrados.length
        ? encontrados.length + (encontrados.length === 1 ? " coincidencia encontrada." : " coincidencias encontradas.")
        : "No se encontró ese nombre en las nóminas cargadas.";
      resultados.innerHTML = encontrados.map(j =>
        "<article class='resultado-reglamento'><b>" + escapar(j.nombre) +
        "</b><p>Equipo: " + escapar(j.equipo) + "</p></article>"
      ).join("");
    });
  };
  window.NOMINAS_GRUPO_CONSULTA = NOMINAS_GRUPO.map(g => ({
    equipo: g.equipo, cantidad: g.jugadores.length
  }));
  window.TigresNominasGrupoPublicacion = () => NOMINAS_GRUPO.map(g => ({
    equipo: g.equipo, jugadores: [...g.jugadores]
  }));
})();
