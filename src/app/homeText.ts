/** Words for the front page. It promises only what the app does. */
import type { Alert } from './alerts.ts';
import type { Lang } from './text.ts';

export interface ProofTexts {
  findings: string;
  severity: string;
  total: string;
  ofTrip: (percent: string) => string;
  overLimit: (average: string) => string;
  when: string;
  stage: string;
  support: string;
  supportHelp: string;
  documents: { have: string; missing: string; bill: string; calibration: string; survey: string; pulp: string };
  audit: string;
  auditHelp: string;
  air: {
    outside: string; during: string; result: (supply: string | null, back: string) => string; outsideBody: (setpoint: string) => string;
    steady: string; unmatched: (count: string) => string; duringBody: string; none: string; noneBody: string;
  };
  defrost: { title: string; result: (count: string, every: string) => string; body: (longest: string) => string; none: string };
  received: { title: string; result: (temp: string) => string; inRange: string; outOfRange: string; ask: string };
  gap: { title: string; result: (hours: string) => string; covered: (since: string) => string; open: (since: string) => string; none: string };
  drift: { title: string; stable: string; possible: string; body: (change: string) => string; none: string };
}

interface HomeTexts {
  nav: { samples: string; analyze: string; login: string; mine: string; menu: string };
  hook: string;
  voyage: { title: string; help: string; note: string; from: string; ocean: string; to: string; play: string; resume: string; pause: string; again: string; slider: string; day: (n: string) => string; custody: (who: string) => string; stages: Record<string, string>; hot: string; ended: (hours: string) => string; open: string };
  title: string;
  lead: string;
  start: string;
  see: string;
  noAccount: string;
  formats: string;
  proofTitle: string;
  proofHelp: string;
  openThis: string;
  proof: ProofTexts;
  clockTitle: string;
  clockBody: string;
  clock: { when: string; what: string; law: string }[];
  stepsTitle: string;
  steps: { title: string; body: string }[];
  linkTitle: string;
  linkBody: string;
  linkNow: string;
  linkSee: string;
  carriers: { name: string; body: string }[];
  linkNote: string;
  findTitle: string;
  findBody: string;
  finds: Record<Alert, { title: string; body: string }>;
  open: (container: string) => string;
  trustTitle: string;
  trust: { title: string; body: string }[];
  foodTitle: string;
  foodBody: (products: number) => string;
  endTitle: string;
  endBody: string;
  create: string;
  small: string;
  missing: { title: string; body: string; samples: string; home: string };
  builtWith: string;
  loginTitle: string;
  loginBody: string;
  signupBody: string;
}

const en: HomeTexts = {
  nav: { samples: 'Examples', analyze: 'Analyze', login: 'Sign in', mine: 'My containers', menu: 'Main' },
  hook: 'One trip. Two records. Who had the cargo when it warmed up?',
  voyage: {
    title: 'One container, from truck to truck', help: 'A sample trip with cherries, from San Antonio to Shanghai. The line below is what its recorder measured.',
    note: 'Illustrative video made with AI, satellite signal included. The dates and temperatures are those of the sample trip.',
    from: 'San Antonio, Chile', ocean: 'Pacific Ocean', to: 'Shanghai, China', play: 'Start the trip', pause: 'Pause', resume: 'Continue', again: 'Start again', slider: 'Moment of the trip',
    day: (n) => `Day ${n}.`, custody: (who) => `${who}’s custody`,
    stages: {
      transit: 'A truck takes the container to the port. The exporter still has it.', port: 'The crane loads it on the ship. The carrier has it now.', sea: 'At sea, in the carrier’s custody. The cargo is in range.',
      arrival: 'The crane unloads it. The carrier has it until delivery.', inland: 'Another truck takes it away. The buyer has it now.',
    },
    hot: 'The cargo is out of range, and the carrier has it.', ended: (h) => `Delivered. The cargo spent ${h} out of range, and the records show when and with whom.`, open: 'Open the analysis of this trip',
  },
  title: 'Technical cold chain evidence for exporters, carriers and insurers',
  lead: 'Compare the cargo recorder with the container’s log, identify temperature deviations or data gaps, and produce a technical report that can be verified.',
  start: 'Analyze a container',
  see: 'See a finished analysis',
  noAccount: 'You need no account to analyze. Your files stay in your browser until you choose to save them.',
  formats: 'Works with .csv and .xlsx files from portable data loggers and container logs (supply/return air).',
  proofTitle: 'One trip, two readings',
  proofHelp: 'The same data serves whoever prepares a claim and whoever audits it. Switch roles to see what each one reviews.',
  openThis: 'Open the full analysis',
  proof: {
    findings: 'Findings',
    severity: 'Thermal severity',
    total: 'Total time out of range',
    ofTrip: (p) => `${p} of the recorded trip`,
    overLimit: (a) => `${a} over the limit on average`,
    when: 'Highest reading',
    stage: 'Stage and custody',
    support: 'Support for the notice of claim',
    supportHelp: 'State of the file in this example.',
    documents: { have: 'In the file', missing: 'To collect', bill: 'Bill of lading (B/L)', calibration: 'Recorder’s calibration certificate', survey: 'Surveyor’s report or joint inspection', pulp: 'Pulp temperature at destination' },
    audit: 'Technical audit',
    auditHelp: 'The condition of the unit and of the portable recorder, taken from their readings.',
    air: {
      outside: 'Unit outside the event', during: 'Unit during the event', result: (s, r) => (s ? `Supply ${s}, return ${r}` : `Return ${r}`),
      outsideBody: (s) => `Usual readings under the carrier’s custody, without defrost cycles. The set point was ${s}.`,
      steady: 'The return air shows no other lasting deviation.', unmatched: (n) => `The return air left the range ${n} more ${n === '1' ? 'time' : 'times'}, while the cargo recorder did not.`,
      duringBody: 'Usual readings while the cargo recorder was out of range.',
      none: 'No container log', noneBody: 'Without it, the condition of the unit cannot be reviewed.',
    },
    defrost: { title: 'Defrost cycles', result: (n, e) => `${n} cycles, one every ${e}`, body: (l) => `They last up to ${l} and the return air recovers. They do not count as a deviation.`, none: 'No regular cycle found in the container’s log.' },
    received: { title: 'Pre-cooling at origin', result: (c) => `${c} on receipt`, inRange: 'The cargo was in range from loading to gate-in.', outOfRange: 'The cargo left its range before gate-in.', ask: 'The container’s own pre-cooling is proven with its pre-trip inspection (PTI).' },
    gap: { title: 'Data gaps', result: (h) => `${h} without readings`, covered: (s) => `From ${s} UTC. The container’s log covers that period and shows no lasting deviation.`, open: (s) => `From ${s} UTC. The container’s log does not rule out a deviation in that period.`, none: 'The cargo recorder has no gaps.' },
    drift: { title: 'Drift of the portable recorder', stable: 'No sign of drift', possible: 'Possible drift', body: (c) => `The difference from the return air changed ${c} between the first and last days. This does not replace the calibration certificate.`, none: 'There are not enough readings to compare both sensors.' },
  },
  clockTitle: 'The clock starts at delivery',
  clockBody: 'Without written notice of damage in time, the law presumes that the cargo was delivered as documented, unless you prove otherwise. Without notice of delay, the right to compensation lapses. The app counts the days and writes the draft.',
  clock: [
    { when: 'Next working day', what: 'Damage you can see', law: 'Chilean Commercial Code, article 1027' },
    { when: '15 days', what: 'Damage you cannot see', law: 'Chilean Commercial Code, article 1027' },
    { when: '60 days', what: 'Losses caused by delay', law: 'Chilean Commercial Code, article 1029' },
  ],
  stepsTitle: 'From two files to a technical file',
  steps: [
    { title: 'Upload the records', body: 'The recorder that travelled with the cargo and, if you have it, the container’s log. As .csv or .xlsx files, with the dates and documents of the shipment.' },
    { title: 'Review both readings', body: 'See what the records establish, what is still open to question and which documents are missing.' },
    { title: 'Notify, estimate and share', body: 'Complete the notice, compare your loss with the legal limits, and send the sealed evidence with a link that only its recipient can open.' },
  ],
  linkTitle: 'Ready to integrate with your carrier’s API',
  linkBody: 'If your company has contracted container telemetry from the carrier, Reefer Witness can be integrated with that API to receive the readings without uploading the log by hand.',
  linkNow: 'The connection is set up for each client, with the access that the carrier gives you. No carrier is connected in this version: meanwhile, upload the log as .csv or .xlsx.',
  linkSee: 'See a trip with simulated messages',
  carriers: [
    { name: 'Maersk', body: 'Captain Peter, in its package with API integration.' },
    { name: 'Hapag-Lloyd', body: 'Hapag-Lloyd LIVE, in its API packages.' },
    { name: 'MSC', body: 'iReefer, in its package with a direct connection by API.' },
  ],
  linkNote: 'Services published by each carrier. Reefer Witness is not affiliated with them.',
  findTitle: 'Four alerts worth a look',
  findBody: 'Each one opens a sample container, with invented shipments and the published limits of each food.',
  finds: {
    temperature: { title: 'Temperature out of range', body: 'When it happened, for how long, and who had the cargo.' },
    delay: { title: 'Late delivery', body: 'Against the booked departure, the agreed arrival or the transit in the contract.' },
    sensors: { title: 'Sensors that disagree', body: 'The cargo recorder warms up and the container’s log does not. Position and calibration need checking.' },
    data: { title: 'Missing readings', body: 'Periods without a record, which limit what the file can prove.' },
  },
  open: (c) => `See it in ${c}`,
  trustTitle: 'Evidence that can be checked',
  trust: [
    { title: 'Fixed rules, no guesses', body: 'The analysis does not use a language model. The same files always give the same answer, and every finding points to its readings.' },
    { title: 'Sealed when you save', body: 'The database dates each file and computes its fingerprint. If one character changes, the fingerprint no longer matches.' },
    { title: 'Private by default', body: 'Only your account sees your saved cases. A link opens a single case, only with a PIN sent to its recipient. It expires after 90 days and can be disabled earlier.' },
  ],
  foodTitle: 'For the refrigerated food chain',
  foodBody: (n) => `Fruit, vegetables, meat, fish and seafood, dairy and frozen food: ${n} products with their published temperature. The limits of the contract always come first.`,
  endTitle: 'Do you have a container to review?',
  endBody: 'Start with its temperature file. Create an account only when you want to save and seal the case.',
  create: 'Create an account',
  small: 'Reefer Witness organizes evidence and prepares drafts under Chilean law. It does not prove what caused the damage and is not legal advice.',
  missing: { title: 'We could not find that page', body: 'Check the address. If it ends with a container number, it must be one of the examples: your own containers open from “Analyze”.', samples: 'See the examples', home: 'Go to the front page' },
  builtWith: 'Built with AWS Amplify.',
  loginTitle: 'Your containers and cases',
  loginBody: 'Sign in to open your sealed cases, search them by alert and share them.',
  signupBody: 'Create an account to save and seal your cases, search them by alert and share them.',
};

const es: HomeTexts = {
  nav: { samples: 'Ejemplos', analyze: 'Analizar', login: 'Ingresar', mine: 'Mis contenedores', menu: 'Principal' },
  hook: 'Un viaje. Dos registros. ¿Quién tenía la carga cuando se calentó?',
  voyage: {
    title: 'Un contenedor, de camión a camión', help: 'Un viaje de ejemplo con cerezas, de San Antonio a Shanghái. La línea de abajo es lo que midió su sensor.',
    note: 'Video ilustrativo creado con IA, incluida la señal al satélite. Las fechas y temperaturas son las del viaje de ejemplo.',
    from: 'San Antonio, Chile', ocean: 'Océano Pacífico', to: 'Shanghái, China', play: 'Iniciar el viaje', pause: 'Pausar', resume: 'Continuar', again: 'Ver de nuevo', slider: 'Momento del viaje',
    day: (n) => `Día ${n}.`, custody: (who) => `En manos de: ${who}`,
    stages: {
      transit: 'Un camión lleva el contenedor al puerto. Todavía lo tiene el exportador.', port: 'La grúa lo carga en el barco. Ahora lo tiene la naviera.', sea: 'En el mar, bajo custodia de la naviera. La carga está en rango.',
      arrival: 'La grúa lo descarga. La naviera lo tiene hasta la entrega.', inland: 'Otro camión lo retira del puerto. Ahora lo tiene el comprador.',
    },
    hot: 'La carga está fuera de rango, y la tiene la naviera.', ended: (h) => `Entregado. La carga estuvo ${h} fuera de rango, y los registros muestran cuándo y con quién.`, open: 'Abrir el análisis de este viaje',
  },
  title: 'Evidencia técnica de cadena de frío para exportadores, navieras y aseguradoras',
  lead: 'Compara el sensor de carga con el registro del contenedor, identifica quiebres térmicos o brechas de datos, y genera un informe técnico verificable.',
  start: 'Analizar un contenedor',
  see: 'Ver un análisis terminado',
  noAccount: 'Analizar no requiere cuenta. Tus archivos se quedan en tu navegador hasta que decidas guardarlos.',
  formats: 'Compatible con archivos .csv y .xlsx de data loggers portátiles y registros de contenedor (supply/return air).',
  proofTitle: 'Un viaje, dos lecturas',
  proofHelp: 'Los mismos datos sirven a quien prepara un reclamo y a quien lo audita. Cambia de rol para ver qué revisa cada uno.',
  openThis: 'Abrir el análisis completo',
  proof: {
    findings: 'Hallazgos',
    severity: 'Severidad térmica',
    total: 'Tiempo total fuera de rango',
    ofTrip: (p) => `${p} del viaje registrado`,
    overLimit: (a) => `${a} sobre el límite en promedio`,
    when: 'Lectura más alta',
    stage: 'Etapa y custodia',
    support: 'Respaldos para el Notice of Claim',
    supportHelp: 'Estado del expediente en este ejemplo.',
    documents: { have: 'En el expediente', missing: 'Por reunir', bill: 'Conocimiento de embarque (BL)', calibration: 'Certificado de calibración del sensor', survey: 'Informe de surveyor o inspección conjunta', pulp: 'Temperatura de pulpa en destino' },
    audit: 'Auditoría técnica',
    auditHelp: 'Estado del equipo y del sensor portátil, según sus propias lecturas.',
    air: {
      outside: 'Equipo fuera del evento', during: 'Equipo durante el evento', result: (s, r) => (s ? `Impulsión ${s}, retorno ${r}` : `Retorno ${r}`),
      outsideBody: (s) => `Lecturas habituales bajo custodia de la naviera, sin desescarches. El setpoint era de ${s}.`,
      steady: 'El aire de retorno no muestra otra desviación sostenida.', unmatched: (n) => `El aire de retorno salió de rango ${n} ${n === '1' ? 'vez' : 'veces'} más, sin que lo hiciera el sensor de la carga.`,
      duringBody: 'Lecturas habituales mientras el sensor de la carga estuvo fuera de rango.',
      none: 'Sin registro del contenedor', noneBody: 'Sin él no se puede revisar el estado del equipo.',
    },
    defrost: { title: 'Ciclos de desescarche', result: (n, e) => `${n} ciclos, uno cada ${e}`, body: (l) => `Duran hasta ${l} y el aire de retorno se recupera. No cuentan como quiebre térmico.`, none: 'No se detecta un ciclo regular en el registro del contenedor.' },
    received: { title: 'Pre-enfriamiento en origen', result: (c) => `${c} al recibir la carga`, inRange: 'La carga estuvo en rango desde que se cargó hasta el gate-in.', outOfRange: 'La carga salió de rango antes del gate-in.', ask: 'El pre-enfriamiento del contenedor se acredita con su inspección previa al viaje (PTI).' },
    gap: { title: 'Brechas de datos', result: (h) => `${h} sin lecturas`, covered: (s) => `Desde el ${s} UTC. El registro del contenedor cubre ese período y no muestra desviaciones sostenidas.`, open: (s) => `Desde el ${s} UTC. El registro del contenedor no permite descartar una desviación en ese período.`, none: 'El sensor de la carga no tiene brechas.' },
    drift: { title: 'Deriva del sensor portátil', stable: 'Sin indicios de deriva', possible: 'Posible deriva', body: (c) => `La diferencia con el aire de retorno cambió ${c} entre los primeros y los últimos días. No reemplaza el certificado de calibración.`, none: 'No hay lecturas suficientes para comparar ambos sensores.' },
  },
  clockTitle: 'El plazo corre desde la entrega',
  clockBody: 'Sin aviso escrito del daño a tiempo, la ley presume que la carga se entregó como dicen los documentos, salvo que pruebes lo contrario. Sin aviso del atraso, se pierde el derecho a indemnización. La app cuenta los días y redacta el borrador.',
  clock: [
    { when: 'Día hábil siguiente', what: 'Daño visible', law: 'Código de Comercio de Chile, artículo 1027' },
    { when: '15 días', what: 'Daño no visible', law: 'Código de Comercio de Chile, artículo 1027' },
    { when: '60 días', what: 'Perjuicios por el atraso', law: 'Código de Comercio de Chile, artículo 1029' },
  ],
  stepsTitle: 'De dos archivos a un expediente técnico',
  steps: [
    { title: 'Sube los registros', body: 'El sensor que viajó con la carga y, si lo tienes, el registro del contenedor. En .csv o .xlsx, junto con las fechas y los documentos del embarque.' },
    { title: 'Revisa las dos lecturas', body: 'Mira qué acreditan los registros, qué sigue siendo discutible y qué documentos faltan.' },
    { title: 'Avisa, calcula y comparte', body: 'Completa el aviso, compara tu pérdida con los límites legales y envía la evidencia sellada con un enlace que solo abre su destinatario.' },
  ],
  linkTitle: 'Preparada para integrarse con la API de tu naviera',
  linkBody: 'Si tu empresa tiene contratada la telemetría de los contenedores con la naviera, Reefer Witness se puede integrar a esa API para recibir las lecturas sin subir el registro a mano.',
  linkNow: 'La conexión se configura para cada cliente, con el acceso que le entrega su naviera. Esta versión no tiene ninguna naviera conectada: mientras tanto, sube el registro en .csv o .xlsx.',
  linkSee: 'Ver un viaje con mensajes simulados',
  carriers: [
    { name: 'Maersk', body: 'Captain Peter, en su paquete con integración por API.' },
    { name: 'Hapag-Lloyd', body: 'Hapag-Lloyd LIVE, en sus paquetes de API.' },
    { name: 'MSC', body: 'iReefer, en su paquete con conexión directa por API.' },
  ],
  linkNote: 'Servicios publicados por cada naviera. Reefer Witness no está afiliada a ellas.',
  findTitle: 'Cuatro alertas que conviene revisar',
  findBody: 'Cada una abre un contenedor de ejemplo, con embarques inventados y los límites publicados para cada alimento.',
  finds: {
    temperature: { title: 'Temperatura fuera de rango', body: 'Cuándo ocurrió, cuánto duró y quién tenía la carga.' },
    delay: { title: 'Entrega atrasada', body: 'Frente al zarpe reservado, la llegada acordada o el tránsito del contrato.' },
    sensors: { title: 'Sensores en desacuerdo', body: 'El sensor de la carga se calienta y el registro del contenedor no. Conviene revisar ubicación y calibración.' },
    data: { title: 'Faltan lecturas', body: 'Períodos sin registro, que limitan lo que el archivo puede acreditar.' },
  },
  open: (c) => `Verla en ${c}`,
  trustTitle: 'Evidencia que se puede comprobar',
  trust: [
    { title: 'Reglas fijas, sin adivinar', body: 'El análisis no usa un modelo de lenguaje. Los mismos archivos dan siempre la misma respuesta, y cada argumento apunta a sus lecturas.' },
    { title: 'Sellada al guardar', body: 'La base de datos pone la fecha y calcula la huella de cada archivo. Si cambia un solo carácter, la huella deja de coincidir.' },
    { title: 'Privada desde el inicio', body: 'Solo tu cuenta ve tus casos guardados. Un enlace abre un único caso y solo con un PIN enviado a su destinatario. Vence a los 90 días y puedes desactivarlo antes.' },
  ],
  foodTitle: 'Para la cadena de alimentos refrigerados',
  foodBody: (n) => `Fruta, verduras, carnes, pescados y mariscos, lácteos y congelados: ${n} productos con su temperatura publicada. Los límites del contrato siempre mandan.`,
  endTitle: '¿Tienes un contenedor por revisar?',
  endBody: 'Empieza con su archivo de temperatura. Crea una cuenta solo cuando quieras guardar y sellar el caso.',
  create: 'Crear una cuenta',
  small: 'Reefer Witness ordena evidencia y prepara borradores según la ley chilena. No prueba qué causó el daño ni es asesoría legal.',
  missing: { title: 'No encontramos esa página', body: 'Revisa la dirección. Si termina en un número de contenedor, debe ser uno de los ejemplos: los tuyos se abren desde «Analizar».', samples: 'Ver los ejemplos', home: 'Ir a la portada' },
  builtWith: 'Desarrollada con AWS Amplify.',
  loginTitle: 'Tus contenedores y casos',
  loginBody: 'Ingresa para abrir tus casos sellados, buscarlos por alerta y compartirlos.',
  signupBody: 'Crea una cuenta para guardar y sellar tus casos, buscarlos por alerta y compartirlos.',
};

export const homeTexts: Record<Lang, HomeTexts> = { en, es };
