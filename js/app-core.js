// app-core.js: constantes, Firebase, persistencia, confirmaciones/avisos
// TEAM_NAME y CATEGORIES ya NO son fijos: se rellenan al entrar en un club (ver app-auth.js)
let TEAM_NAME = '';
let CATEGORIES = [];
let currentClub = null; // {id, name, categories, code, role} — el club en el que se ha entrado
const POSITIONS = ['Portero','Lateral izq.','Lateral der.','Central','Extremo izq.','Extremo der.','Pivote'];
const STORE_KEY = 'balonmano-db';

// Cada stat es un lanzamiento o accion durante el partido.
// Las jugadoras de campo anotan goles; las porteras (posicion "Portero") registran paradas en su lugar;
// los entrenadores/as (role:'entrenador') solo registran sanciones disciplinarias.
const STAT_FIELDS_OUTFIELD = [
  {key:'goles6m', label:'Gol 6m'},
  {key:'fallos6m', label:'Fallo 6m'},
  {key:'goles9m', label:'Gol 9m'},
  {key:'fallos9m', label:'Fallo 9m'},
  {key:'penaltis', label:'Penalti'},
  {key:'fallosPenalti', label:'Fallo penalti'},
  {key:'contraataques', label:'Contra'},
  {key:'fallosContra', label:'Fallo contra'},
  {key:'amarillas', label:'Amarilla'},
  {key:'rojas', label:'Roja'},
  {key:'recuperaciones', label:'Recup.'},
  {key:'perdidas', label:'Pérdida'},
  {key:'exclusiones', label:"Exclus. 2'"},
];

const STAT_FIELDS_GK = [
  {key:'paradas6m', label:'Parada 6m'},
  {key:'paradas9m', label:'Parada 9m'},
  {key:'paradasPenalti', label:'Parada pen.'},
  {key:'paradasContra', label:'Parada contra'},
  {key:'amarillas', label:'Amarilla'},
  {key:'rojas', label:'Roja'},
  {key:'recuperaciones', label:'Recup.'},
  {key:'perdidas', label:'Pérdida'},
  {key:'exclusiones', label:"Exclus. 2'"},
];

const STAT_FIELDS_COACH = [
  {key:'amarillas', label:'Amarilla'},
  {key:'exclusiones', label:"Exclus. 2'"},
  {key:'rojas', label:'Roja'},
];

function getStatFields(p){
  if(p && p.role === 'entrenador') return STAT_FIELDS_COACH;
  return (p && p.position === 'Portero') ? STAT_FIELDS_GK : STAT_FIELDS_OUTFIELD;
}

// Todas las claves posibles combinadas (para el ranking de temporada y la exportacion a Excel)
const ALL_STAT_FIELDS = [
  ...STAT_FIELDS_OUTFIELD.filter(f=>!['amarillas','rojas','recuperaciones','perdidas','exclusiones'].includes(f.key)),
  ...STAT_FIELDS_GK.filter(f=>!['amarillas','rojas','recuperaciones','perdidas','exclusiones'].includes(f.key)),
  {key:'amarillas', label:'Amarilla'},
  {key:'rojas', label:'Roja'},
  {key:'recuperaciones', label:'Recup.'},
  {key:'perdidas', label:'Pérdida'},
  {key:'exclusiones', label:"Exclus. 2'"},
];

// Estadisticas que cuentan como gol anotado (jugadoras de campo), parada (porteras) o sancion (cualquiera)
const GOAL_KEYS = ['goles6m','goles9m','penaltis','contraataques'];
const GOAL_LABELS = {goles6m:'Gol 6m', goles9m:'Gol 9m', penaltis:'Penalti', contraataques:'Contra'};
const SAVE_KEYS = ['paradas6m','paradas9m','paradasPenalti','paradasContra'];
const SANCTION_KEYS = ['amarillas','exclusiones','rojas'];

function sortRoster(list){
  return [...list].sort((a,b)=>{
    const aCoach = a.role === 'entrenador', bCoach = b.role === 'entrenador';
    if(aCoach !== bCoach) return aCoach ? 1 : -1;
    if(aCoach) return a.name.localeCompare(b.name);
    return (a.number||0) - (b.number||0);
  });
}


let state = null;
let view = 'partidos'; // partidos | jugadores | resumen
let activeCategory = null; // se fija al entrar en un club, ver app-auth.js
let catScrollLeft = 0; // posicion del scroll horizontal de categorias, se restaura en cada repintado
let mainScrollTop = 0; // posicion del scroll vertical del contenido, se restaura en cada repintado
let theme = 'dark'; // 'dark' | 'light', preferencia personal
let openMatchId = null;
let pistaMatchId = null; // navegacion local de la pestaña Pista, no se comparte
let pistaSelScrollLeft = 0; // posicion del scroll del selector de partido en Pista
let modal = null;
let sortStat = 'totalGoles';
let sortScrollLeft = 0; // posicion del scroll de filtros de Resumen, se restaura en cada repintado
let toastTimer = null;

function uid(){ return Math.random().toString(36).slice(2,10) + Date.now().toString(36); }

function defaultState(){
  return { players: [], matches: [] };
}

// ============================================================
// CONFIGURACIÓN DE FIREBASE — PEGA
