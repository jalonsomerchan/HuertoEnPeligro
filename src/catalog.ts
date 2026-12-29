export const worlds = [
  "Huerto soleado",
  "Huerto nocturno",
  "Charca",
  "Invernadero brumoso",
  "Huerto en terrazas",
];
export const terrain = [
  "Recoge los soles antes de que desaparezcan.",
  "Sin sol natural. Las rocas ocultan plagas.",
  "Usa nenúfares en los dos canales centrales.",
  "La linterna despeja la niebla. El centro es húmedo.",
  "Coloca macetas en los escalones altos. Usa disparos en arco.",
];
export const games = [
  "Semillas al azar",
  "Reserva limitada",
  "Plantas gigantes",
  "Invasión rápida",
  "Huellas invisibles",
  "Último surco",
  "Bolos de calabaza",
  "Parejas del huerto",
  "Columnas",
  "Helada",
  "Portales",
  "Dos frentes",
  "Cosecha exprés",
  "Duelo real",
  "Sin aspersores",
  "Sol doble",
  "Raíces profundas",
  "Asedio aéreo",
  "Cinco coronas",
  "Mercado caro",
];
export const rules = [
  "La cinta reparte semillas gratis.",
  "Dispones de 1200 soles sin productores.",
  "Doble vida y daño, solo en casillas alternas.",
  "Las plagas corren el doble.",
  "Busca las sombras o usa una linterna.",
  "Defiende solo el carril central.",
  "Toca un carril para lanzar una calabaza.",
  "Encuentra las ocho parejas en 70 segundos.",
  "Una semilla llena toda la columna.",
  "Toca las plantas azules para descongelarlas.",
  "Al cruzar el centro cambian de carril.",
  "También llegan por detrás. Protege ambos extremos.",
  "Recoge 15 soles en 60 segundos.",
  "Vence al rey escarabajo.",
  "Un solo descuido y pierdes.",
  "Soles dobles contra una horda blindada.",
  "Sin pala. Cada decisión es definitiva.",
  "Solo vuelan. Prueba el cactus.",
  "Derrota a los cinco jefes.",
  "El precio sube con cada siembra.",
];
export const plants = `Girasol|50 120 0 0 10 4|Genera 50 soles
Trébol|25 65 0 0 6 3|Entrega 25 soles cuatro veces
Seta luminosa|0 65 0 0 12 10|Produce 50 de noche y 15 de día
Flor de luna|75 130 0 0 13 6|75 soles y frena de noche
Magnolia|125 180 0 2 14 8|Más sol por cada vecina
Tomate|75 140 23 10 1.3 2|Dispara semillas en línea
Tiraguisantes silvestre|125 110 18 10 1 4|Dos semillas por ráfaga
Pimiento|125 100 48 3 .9 5|Quema a corta distancia
Maíz|100 120 30 10 1.6 3|Arco y aturdimiento intermitente
Fresa|75 95 11 5 .5 3|Tiro rápido que recupera vida
Cactus|100 150 35 10 1.5 4|Prioriza vuelo y triplica daño aéreo
Mora|100 120 16 8 1.4 4|Veneno persistente
Frambuesa|150 115 20 9 1.3 5|Cubre tres carriles
Sandía|200 180 68 10 3 7|Arco con explosión amplia
Melón|175 140 42 10 2.5 6|Arco y hielo en área
Granada|150 115 55 8 2.2 5|Estalla en fragmentos en su carril
Alcachofa|125 180 44 7 1.7 5|Perfora coraza
Calabaza|50 900 0 0 0 6|Bloquea el paso
Col|75 550 0 0 3 6|Regenera sus hojas
Remolacha|75 470 85 1 0 6|Explota al caer
Bambú|75 480 0 0 0 5|Impide saltos y vuelo
Aloe|75 220 0 1 3 6|Cura a la vecina más débil
Hiedra|100 340 0 1 0 6|Reduce el daño a vecinas
Tronco|100 600 0 0 0 7|Potencia proyectiles que lo cruzan
Menta|100 105 13 9 1.4 4|Ralentiza a distancia
Cebolla|75 120 8 3 3 5|Aturde en área
Lavanda|100 110 0 2 6 6|Duerme a su alrededor
Ortiga|75 230 19 1 .6 4|Hiere al contacto en área
Enredadera|75 155 4 5 4 5|Inmoviliza al primero
Helecho|100 115 6 5 3 6|Empuja hacia atrás
Eucalipto|125 130 14 10 4 6|Frena todo el carril
Campanilla|75 105 0 1 0 5|Acelera ataques cercanos
Patata|25 85 350 1 5 7|Mina armada tras 5 segundos
Ajo|50 270 0 0 0 5|Desvía al atacante
Guindilla|150 80 500 10 1 14|Incendia todo el carril
Rábano|50 90 220 1 1 5|Trampa inmediata individual
Zanahoria|50 150 90 10 2 4|Desentierra excavadores
Piña|125 300 38 1 1 6|Pinchos en los carriles vecinos
Seta explosiva|150 80 420 2 2 12|Detona tras dos segundos
Nenúfar|25 90 0 0 0 1|Base para agua
Junco|75 140 26 9 1.2 2|Flota y duplica daño en agua
Espadaña|150 135 28 10 1 5|Flota y busca en todo el campo
Flor linterna|50 150 0 3 0 4|Revela niebla e invisibles
Maceta viva|25 150 0 0 0 1|Base para terrazas
Planta imán|100 120 0 4 4 5|Retira armadura cercana
Orquídea|100 110 0 1 0 6|Amplifica el daño vecino
Seto espinoso|100 660 28 1 0 6|Devuelve daño al contacto
Agave|125 270 46 2 1.5 5|Ataca en ambas direcciones
Flor curativa|125 120 0 2 5 7|Cura a todas las cercanas`
  .split("\n")
  .map((line, id) => {
    const [name, n, info] = line.split("|"),
      [cost, hp, damage, range, rate, cd] = n.split(" ").map(Number);
    return { id, name, info, cost, hp, damage, range, rate, cd };
  });
export const bugs =
  "Hormiga obrera,Hormiga veloz,Hormiga soldado,Reina menor,Escarabajo,Escarabajo acorazado,Escarabajo gigante,Caracol,Babosa,Babosa pegajosa,Oruga,Gusano excavador,Topo,Ratón,Saltamontes,Grillo,Pulgón,Pulgón alado,Avispa,Mosca,Mosquito,Libélula,Cangrejo,Rana,Araña,Ciempiés,Don Coraza,Polilla lunar,Capitán Tenazas,Viuda de vapor,Barón Roedor"
    .split(",")
    .map((name, id) => {
      const [hp, speed, damage, armor] = [
        [90, 16, 20],
        [60, 32, 14],
        [165, 15, 34, 40],
        [240, 11, 22],
        [160, 14, 30, 30],
        [190, 13, 35, 150],
        [420, 10, 75, 90],
        [130, 8, 15, 120],
        [110, 18, 18],
        [145, 15, 21],
        [185, 17, 26],
        [88, 20, 20],
        [140, 19, 45],
        [100, 29, 30],
        [115, 23, 27],
        [95, 25, 24],
        [70, 18, 12],
        [75, 20, 18],
        [125, 24, 28],
        [55, 38, 12],
        [90, 24, 20],
        [120, 31, 23],
        [175, 16, 38, 65],
        [145, 19, 29],
        [150, 18, 18],
        [265, 21, 36],
      ][id] ?? [850 + 100 * (id - 26), 7, 55, 120];
      const fly = [17, 18, 19, 20, 21, 27].includes(id);
      return {
        name,
        id,
        hp,
        speed: speed / 100,
        damage,
        armor: armor || 0,
        fly,
        info: "Marcha en grupo|Corre|Escudo frontal|Llama obreras|Caparazón|Doble placa|Derriba muros|Resiste hielo|Se divide|Frena ataques|Muda y acelera|Excava medio campo|Excava hasta la retaguardia|Roba energía|Salta una planta|Salta dos veces|Dispara a distancia|Vuela y dispara|Picado aéreo|Vuelo rápido|Drena vida|Vuelo resistente al hielo|Tenazas rompebarreras|Salto anfibio|Lanza telarañas|Se fragmenta|Carga y llama soldados|Invoca moscas y congela|Coraza creciente y cangrejos|Teje niebla y arañas|Roba sol y libera topos".split(
          "|",
        )[id],
        counter: fly
          ? "Cactus y bambú"
          : armor
            ? "Imán o alcachofa"
            : [11, 12].includes(id)
              ? "Zanahoria"
              : [14, 15, 23].includes(id)
                ? "Bambú"
                : "Menta y daño en área",
      };
    });
export const unlock = [
  5, 0, 17, 32, 24, 6, 1, 7, 18, 9, 10, 25, 2, 3, 36, 8, 11, 20, 26, 19, 33, 12,
  39, 40, 41, 21, 13, 28, 14, 27, 34, 22, 42, 30, 29, 31, 37, 44, 15, 38, 45,
  46, 43, 16, 23, 47, 48, 4, 35,
];
