// app-auth.js: inicio de sesión, creación/unión a club, invitaciones y el interruptor
// que decide qué pantalla mostrar (login -> elegir/crear club -> app normal).

let currentUser = null;      // objeto de Firebase Auth, o null si no hay sesión
let userClubs = [];          // [{id, name, role}] — clubes a los que pertenece esta persona
let authMode = 'login';      // 'login' | 'signup' — qué formulario se ve
let authError = '';
let authBusy = false;
let clubSetupMode = 'choose'; // 'choose' | 'create' | 'join'
let editingMemberUid = null;  // uid de la fila del cuerpo técnico que se está editando ahora mismo
let cachedMembers = null;     // lista de miembros ya pedida, para no repetir la llamada en cada acción del panel
let accessStatus = null;      // null (sin comprobar) | 'trial' | 'active' | 'expired' — del club en el que estás
let trialMsLeft = 0;          // milisegundos que le quedan a la prueba del club actual
let trialAlreadyUsed = null;  // null (sin comprobar) | true | false — si esta persona ya gastó su prueba gratis

// ---- Prueba gratuita y activación manual ----
// Cada club nuevo tiene TRIAL_HOURS horas de prueba (72 h = un fin de semana largo).
// Cuando un club te paga, abres su documento en Firebase (Firestore → clubs → el club) y pones
// en el campo "paidUntil" la fecha hasta la que ha pagado (p. ej. 30/06/2027). Nada más.
const TRIAL_HOURS = 72;
const CONTACT_EMAIL = 'agarreta2@gmail.com'; // el correo al que te escribirán para pagar
const PRICE_TEXT = '29€/temporada';

// (Stripe ya no se usa: el pago es manual. Se deja la función startCheckout por si lo recuperas más adelante.)
// TODO: pega aquí el ID del precio (recurrente, "por temporada"/anual) que crees en Stripe.
// Lo encuentras en Stripe Dashboard → Productos → tu producto → el precio → "API ID" (empieza por "price_").
const STRIPE_PRICE_ID = 'price_1UJZz39G6vW7PGgwF9sQmd6M';
let newClubCategories = ['']; // filas del formulario de categorías al crear un club

function
