export type SectionId = 'statics' | 'kinematics' | 'dynamics' | 'theory' | 'sopromat';

export type SolverStatus = 'ready' | 'planned';

export interface SectionMeta {
  id: SectionId;
  code: string;
  title: string;
  shortTitle: string;
  href: string;
  description: string;
  pdfRange: string;
  accentHex: string;
  badgeClass: string;
  borderClass: string;
  hoverBorderClass: string;
  bgSoftClass: string;
  textAccentClass: string;
  plannedChat?: string;
}

export interface SolverMeta {
  id: string;
  section: Exclude<SectionId, 'theory'>;
  slug: string;
  href: string;
  number: string;
  title: string;
  shortTitle: string;
  pdfRef: string;
  description: string;
  features: string[];
  keywords: string[];
  status: SolverStatus;
  stageLabel: string;
  relatedTheoryIds: string[];
}

export interface TheoryChapterMeta {
  id: string;
  section: 'statics' | 'kinematics' | 'dynamics';
  number: string;
  title: string;
  pdfPages: string;
  summary: string;
  formulaPreview: string;
  keywords: string[];
  relatedSolverId?: string;
  relatedSolverHref?: string;
}

export const SECTIONS: SectionMeta[] = [
  {
    id: 'statics',
    code: 'Раздел I',
    title: 'Статика',
    shortTitle: 'Статика',
    href: '/statics',
    description:
      'Равновесие твёрдых тел, сходящиеся силы, моменты, пары и приведение Пуансо, фермы, составные конструкции, трение и центр тяжести.',
    pdfRange: 'PDF с. 7–51 (§1–10)',
    accentHex: '#065F46',
    badgeClass: 'bg-emerald-50 text-[#065F46] border-emerald-200',
    borderClass: 'border-emerald-200',
    hoverBorderClass: 'hover:border-[#065F46]',
    bgSoftClass: 'bg-emerald-50/70',
    textAccentClass: 'text-[#065F46]',
  },
  {
    id: 'kinematics',
    code: 'Раздел II',
    title: 'Кинематика',
    shortTitle: 'Кинематика',
    href: '/kinematics',
    description:
      'Способы задания движения точки, годографы, вращение твёрдого тела, плоскопараллельное движение (МЦС, МЦУ) и теорема Кориолиса.',
    pdfRange: 'PDF с. 52–82 (§1–4)',
    accentHex: '#1D4ED8',
    badgeClass: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
    borderClass: 'border-blue-200',
    hoverBorderClass: 'hover:border-[#1D4ED8]',
    bgSoftClass: 'bg-blue-50/70',
    textAccentClass: 'text-[#1D4ED8]',
  },
  {
    id: 'dynamics',
    code: 'Раздел III',
    title: 'Динамика',
    shortTitle: 'Динамика',
    href: '/dynamics',
    description:
      'Прямая и обратная задачи динамики, гармонические колебания, относительное движение, моменты инерции, общие теоремы, работа, д’Аламбер и Лагранж.',
    pdfRange: 'PDF с. 83–117 (§1–10)',
    accentHex: '#B45309',
    badgeClass: 'bg-amber-50 text-[#B45309] border-amber-200',
    borderClass: 'border-amber-200',
    hoverBorderClass: 'hover:border-[#B45309]',
    bgSoftClass: 'bg-amber-50/70',
    textAccentClass: 'text-[#B45309]',
  },
  {
    id: 'theory',
    code: 'Справочник',
    title: 'Теория и формулы',
    shortTitle: 'Теория',
    href: '/theory',
    description:
      'Полный конспект 24 глав курса с формулами KaTeX, определениями, теоремами, примерами и быстрым переходом к нужному решебнику.',
    pdfRange: 'PDF с. 6–118 (весь курс)',
    accentHex: '#4338CA',
    badgeClass: 'bg-indigo-50 text-[#4338CA] border-indigo-200',
    borderClass: 'border-indigo-200',
    hoverBorderClass: 'hover:border-[#4338CA]',
    bgSoftClass: 'bg-indigo-50/70',
    textAccentClass: 'text-[#4338CA]',
  },
  {
    id: 'sopromat',
    code: 'САПР ПГС',
    title: 'Сопромат и Строймех',
    shortTitle: 'Сопромат',
    href: '/sopromat',
    description:
      'Готовая интерактивная платформа: балки (N, Q, M), плоские рамы 2D с шарниром C, ступенчатые стержни, кручение валов и сечения ГОСТ.',
    pdfRange: '5 готовых модулей',
    accentHex: '#0F172A',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    borderClass: 'border-slate-300',
    hoverBorderClass: 'hover:border-slate-700',
    bgSoftClass: 'bg-slate-100/80',
    textAccentClass: 'text-slate-900',
  },
];

export const SOLVERS: SolverMeta[] = [
  // =========================================================================
  // РАЗДЕЛ I. СТАТИКА (7 решебников — Чат 2)
  // =========================================================================
  {
    id: 'convergent-forces',
    section: 'statics',
    slug: 'convergent-forces',
    href: '/statics/convergent-forces',
    number: 'I.1',
    title: 'Система сходящихся сил (2D / 3D)',
    shortTitle: 'Сходящиеся силы',
    pdfRef: '§2, с. 14–17',
    description:
      'Сложение сил по проекциям, равнодействующая R, направляющие косинусы, уравновешивающая сила и силовой многоугольник.',
    features: ['Ввод модулем и углом или проекциями', '2D и 3D режим', 'SVG силовой многоугольник', 'Проверка равновесия ΣP = 0'],
    keywords: ['сходящиеся силы', 'равнодействующая', 'проекция силы', 'направляющие косинусы', 'силовой многоугольник', 'теорема трех сил'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-2'],
  },
  {
    id: 'moments-varignon',
    section: 'statics',
    slug: 'moments-varignon',
    href: '/statics/moments-varignon',
    number: 'I.2',
    title: 'Момент силы и теорема Вариньона',
    shortTitle: 'Моменты и Вариньон',
    pdfRef: '§3, с. 17–22',
    description:
      'Расчёт момента относительно точки, центра и оси, уравнение линии действия равнодействующей и кратчайшее плечо d.',
    features: ['Векторное произведение r × P', 'Теорема Вариньона', 'Уравнение линии действия R', 'Плечо d и чертёж'],
    keywords: ['момент силы', 'плечо', 'вариньон', 'теорема вариньона', 'линия действия равнодействующей', 'векторное произведение'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-3'],
  },
  {
    id: 'couples-reduction',
    section: 'statics',
    slug: 'couples-reduction',
    href: '/statics/couples-reduction',
    number: 'I.3',
    title: 'Пары сил и приведение Пуансо',
    shortTitle: 'Пары и приведение',
    pdfRef: '§4–§5, с. 22–31',
    description:
      'Сложение параллельных сил и пар, приведение произвольной системы сил к центру O с определением одного из 5 случаев Пуансо.',
    features: ['Главный вектор R* и главный момент M_O*', 'Классификация 5 случаев (включая динаму)', 'Сложение параллельных сил', 'Сложение пар сил'],
    keywords: ['пара сил', 'пуансо', 'главный вектор', 'главный момент', 'приведение к центру', 'силовой винт', 'динама'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-4', 'stat-5'],
  },
  {
    id: 'equilibrium-systems',
    section: 'statics',
    slug: 'equilibrium-systems',
    href: '/statics/equilibrium-systems',
    number: 'I.4',
    title: 'Равновесие систем, составные конструкции и рычаг',
    shortTitle: 'Равновесие и рычаг',
    pdfRef: '§1.3–1.4, §6, §8, с. 11–41',
    description:
      'Определение реакций опор балок/составных конструкций с шарниром C, 3 формы уравнений равновесия и устойчивость при опрокидывании.',
    features: ['Составные конструкции с шарниром C', 'Проверка по 3 формам равновесия', 'Коэффициент устойчивости k = Mуд/Mопр', 'Переход к расширенному редактору балок/рам'],
    keywords: ['равновесие', 'реакции опор', 'связи', 'составная конструкция', 'рычаг', 'опрокидывание', 'устойчивость', 'заделка'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-1', 'stat-6', 'stat-8'],
  },
  {
    id: 'truss-analysis',
    section: 'statics',
    slug: 'truss-analysis',
    href: '/statics/truss-analysis',
    number: 'I.5',
    title: 'Расчёт плоской фермы (нулевые стержни и Риттер)',
    shortTitle: 'Фермы',
    pdfRef: '§7, с. 36–38',
    description:
      'Проверка статической определимости k = 2m − 3, автоматический поиск нулевых стержней по 3 леммам, реакции опор и усилия в стержнях.',
    features: ['Пресеты типовых ферм (треугольная, с раскосами)', 'Подсветка нулевых стержней', 'Метод вырезания узлов и Риттера', 'Сжатие / растяжение в цвете'],
    keywords: ['ферма', 'нулевые стержни', 'леммы о нулевых стержнях', 'риттер', 'метод сечений', 'вырезание узлов', 'усилия в стержнях'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-7'],
  },
  {
    id: 'friction',
    section: 'statics',
    slug: 'friction',
    href: '/statics/friction',
    number: 'I.6',
    title: 'Трение скольжения и качения',
    shortTitle: 'Трение',
    pdfRef: '§9, с. 42–44',
    description:
      'Расчёт силы трения покоя и скольжения, угла и конуса трения, а также сравнение условий сдвига, качения и опрокидывания.',
    features: ['Наглядная наклонная плоскость / каток', 'Угол трения φ = arctg(f)', 'Сравнение δ/R и f', 'Проверка сдвига и опрокидывания'],
    keywords: ['трение', 'кулон', 'сцепление', 'угол трения', 'конус трения', 'трение качения', 'каток', 'коэффициент трения'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-9'],
  },
  {
    id: 'center-of-gravity',
    section: 'statics',
    slug: 'center-of-gravity',
    href: '/statics/center-of-gravity',
    number: 'I.7',
    title: 'Центр тяжести (разбиение и отрицательные площади)',
    shortTitle: 'Центр тяжести',
    pdfRef: '§10, с. 45–51',
    description:
      'Нахождение координат (x_C, y_C, z_C) составных плоских фигур с вырезами, ломаных линий и задачи определения центра тяжести взвешиванием.',
    features: ['Прямоугольник, круг, треугольник, полукруг', 'Отрицательные площади (отверстия)', 'SVG-чертёж с точкой C', 'Режим метода взвешивания'],
    keywords: ['центр тяжести', 'метод разбиения', 'отрицательные площади', 'метод симметрии', 'взвешивание', 'координаты центра'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-10'],
  },

  // =========================================================================
  // РАЗДЕЛ II. КИНЕМАТИКА (4 решебника — Чат 3)
  // =========================================================================
  {
    id: 'point-kinematics',
    section: 'kinematics',
    slug: 'point-kinematics',
    href: '/kinematics/point-kinematics',
    number: 'II.1',
    title: 'Кинематика точки (координатный и естественный способы)',
    shortTitle: 'Кинематика точки',
    pdfRef: '§1, с. 53–66',
    description:
      'Символьное дифференцирование x(t), y(t), z(t) или s(t), вычисление v, a, a_τ, a_n, радиуса кривизны ρ, построение траектории и годографа.',
    features: ['Парсер формул с производными', 'Скорость, полное/касательное/нормальное ускорение', 'Радиус кривизны ρ', 'SVG-траектория и годограф скорости'],
    keywords: ['кинематика точки', 'траектория', 'годограф', 'скорость', 'ускорение', 'нормальное ускорение', 'касательное ускорение', 'радиус кривизны'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['kin-1'],
  },
  {
    id: 'rigid-body-basic',
    section: 'kinematics',
    slug: 'rigid-body-basic',
    href: '/kinematics/rigid-body-basic',
    number: 'II.2',
    title: 'Поступательное и вращательное движение тела',
    shortTitle: 'Вращение тела',
    pdfRef: '§2, с. 66–70',
    description:
      'Расчёт угла поворота φ(t), угловой скорости ω, углового ускорения ε, линейной скорости и ускорений точки на расстоянии R от оси.',
    features: ['Символьные производные φ(t) → ω(t) → ε(t)', 'Автоопределение: ускоренное / замедленное', 'Графики φ(t), ω(t), ε(t)', 'Схема векторов v, a_τ, a_n, a'],
    keywords: ['вращательное движение', 'поступательное движение', 'угловая скорость', 'угловое ускорение', 'ускоренное вращение', 'замедленное вращение'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['kin-2'],
  },
  {
    id: 'planar-motion',
    section: 'kinematics',
    slug: 'planar-motion',
    href: '/kinematics/planar-motion',
    number: 'II.3',
    title: 'Плоскопараллельное движение (МЦС и МЦУ)',
    shortTitle: 'Плоское движение (МЦС/МЦУ)',
    pdfRef: '§3, с. 70–76',
    description:
      'Определение мгновенного центра скоростей (все 5 случаев), угловой скорости ω, скоростей точек, теоремы об ускорениях и положения МЦУ.',
    features: ['5 случаев положения МЦС', 'Качение колеса без скольжения', 'Угол μ = arctg(ε/ω²)', 'Расчёт точки МЦУ и ускорения точки B'],
    keywords: ['плоское движение', 'плоскопараллельное', 'мцс', 'мцу', 'мгновенный центр скоростей', 'мгновенный центр ускорений', 'качение'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['kin-3'],
  },
  {
    id: 'compound-motion',
    section: 'kinematics',
    slug: 'compound-motion',
    href: '/kinematics/compound-motion',
    number: 'II.4',
    title: 'Сложное движение точки и ускорение Кориолиса',
    shortTitle: 'Сложное движение',
    pdfRef: '§4, с. 76–82',
    description:
      'Теорема сложения скоростей (v_a = v_r + v_e) и ускорений Кориолиса (a_a = a_r + a_e + a_k) с правилом Жуковского.',
    features: ['Модуль и направление a_k', 'Правило Жуковского и векторное произведение', 'Разбор нулевого a_k', 'Схема векторов'],
    keywords: ['сложное движение', 'кориолис', 'кориолисово ускорение', 'правило жуковского', 'переносное движение', 'относительное движение'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['kin-4'],
  },

  // =========================================================================
  // РАЗДЕЛ III. ДИНАМИКА (7 решебников — Чаты 4–5)
  // =========================================================================
  {
    id: 'dynamics-main-tasks',
    section: 'dynamics',
    slug: 'dynamics-main-tasks',
    href: '/dynamics/dynamics-main-tasks',
    number: 'III.1',
    title: 'Основные задачи динамики точки (1-я и 2-я)',
    shortTitle: '1-я и 2-я задачи',
    pdfRef: '§1–§2, с. 83–88',
    description:
      'Прямая задача (по x(t), y(t), z(t) и m найти R) и обратная задача (4 случая интегрирования: const, P(t), P(x), P(v)).',
    features: ['Прямая задача с направляющими косинусами', '4 случая обратной задачи', 'Численное интегрирование и графики', 'Естественные проекции m·dv/dt, m·v²/ρ'],
    keywords: ['первая задача динамики', 'вторая задача динамики', 'прямая задача', 'обратная задача', 'ньютон', 'дифференциальное уравнение движения'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['dyn-1', 'dyn-2'],
  },
  {
    id: 'harmonic-oscillations',
    section: 'dynamics',
    slug: 'harmonic-oscillations',
    href: '/dynamics/harmonic-oscillations',
    number: 'III.2',
    title: 'Гармонические колебания точки',
    shortTitle: 'Колебания',
    pdfRef: '§3, с. 89–91',
    description:
      'Полный расчёт свободных колебаний по m, c, x₀, v₀: частота k, период T, амплитуда A, начальная фаза β и графики x(t), v(t).',
    features: ['Форма C₁cos(kt)+C₂sin(kt) и Asin(kt+β)', 'Интерактивный график колебаний', 'Анализ влияния m и c', 'Пошаговый вывод через ОДУ'],
    keywords: ['гармонические колебания', 'период', 'частота', 'амплитуда', 'начальная фаза', 'пружина', 'жесткость'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['dyn-3'],
  },
  {
    id: 'relative-dynamics',
    section: 'dynamics',
    slug: 'relative-dynamics',
    href: '/dynamics/relative-dynamics',
    number: 'III.3',
    title: 'Динамика относительного движения (6 случаев)',
    shortTitle: 'Относит. движение',
    pdfRef: '§4, с. 92–95',
    description:
      'Вычисление переносной Φ_e и кориолисовой Φ_k сил инерции и составление уравнения относительного движения или покоя для всех 6 случаев.',
    features: ['Переключатель 6 частных случаев', 'Расчёт Φ_e^τ, Φ_e^n, Φ_k', 'Режим относительного равновесия', 'Векторная схема сил инерции'],
    keywords: ['относительное движение', 'сила инерции', 'переносная сила инерции', 'кориолисова сила инерции', 'неинерциальная система', 'относительный покой'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['dyn-4'],
  },
  {
    id: 'inertia-moments',
    section: 'dynamics',
    slug: 'inertia-moments',
    href: '/dynamics/inertia-moments',
    number: 'III.4',
    title: 'Центр масс и моменты инерции (Гюйгенс–Штейнер)',
    shortTitle: 'Моменты инерции',
    pdfRef: '§5, с. 95–100',
    description:
      'Составные системы из стержней, дисков, цилиндров, колец и материальных точек: расчёт центра масс, осевого момента инерции J_z и радиуса инерции ρ.',
    features: ['Библиотека однородных тел из PDF', 'Теорема Гюйгенса–Штейнера', 'Осевой момент J_z и радиус инерции ρ', 'Классификация внешних/внутренних сил'],
    keywords: ['момент инерции', 'гюйгенс', 'штейнер', 'радиус инерции', 'центр масс', 'диск', 'цилиндр', 'стержень', 'кольцо'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['dyn-5'],
  },
  {
    id: 'general-theorems',
    section: 'dynamics',
    slug: 'general-theorems',
    href: '/dynamics/general-theorems',
    number: 'III.5',
    title: 'Общие теоремы динамики (Q, K, вращение тела)',
    shortTitle: 'Общие теоремы',
    pdfRef: '§6, с. 101–106',
    description:
      'Теоремы о движении центра масс, изменении количества движения (импульса), кинетического момента и уравнение вращения J_z·ε = ΣM_z.',
    features: ['Импульс силы и изменение Q', 'Кинетический момент K_O и K_z', 'Уравнение вращения твёрдого тела', 'Законы сохранения'],
    keywords: ['количество движения', 'импульс силы', 'кинетический момент', 'момент количества движения', 'движение центра масс', 'вращение твердого тела'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['dyn-6'],
  },
  {
    id: 'work-energy',
    section: 'dynamics',
    slug: 'work-energy',
    href: '/dynamics/work-energy',
    number: 'III.6',
    title: 'Работа, мощность и кинетическая энергия',
    shortTitle: 'Работа и энергия',
    pdfRef: '§7, с. 106–112',
    description:
      'Вычисление работ силы тяжести, пружины, постоянной силы и момента, средней/мгновенной мощности и теоремы T − T₀ = ΣA.',
    features: ['Работа A = ±Gh, пружины c(λ₀²−λ²)/2, M(φ−φ₀)', 'Мощность поступательного и вращательного движения', 'Кинетическая энергия 3 видов движения', 'Проверка T − T₀ = ΣA'],
    keywords: ['работа силы', 'мощность', 'кинетическая энергия', 'работа пружины', 'работа силы тяжести', 'теорема об изменении кинетической энергии'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['dyn-7'],
  },
  {
    id: 'dalembert-lagrange',
    section: 'dynamics',
    slug: 'dalembert-lagrange',
    href: '/dynamics/dalembert-lagrange',
    number: 'III.7',
    title: 'Принцип д’Аламбера и возможных перемещений (Лагранж)',
    shortTitle: 'д’Аламбер и Лагранж',
    pdfRef: '§8–§10, с. 113–117',
    description:
      'Кинетостатика (силы и моменты инерции Φ = ma_C, M^Φ = J_C·ε) и расчёт равновесия/движения по ΣδA^a = 0 и Σ(δA^a + δA^Φ) = 0.',
    features: ['3 режима: поступательное, вращательное, плоское', 'Принцип возможных перемещений (рычаг, клин, полиспаст)', 'Общее уравнение динамики', 'Классификация связей'],
    keywords: ['даламбер', 'кинетостатика', 'принцип лагранжа', 'возможные перемещения', 'общее уравнение динамики', 'голономные связи', 'удерживающие связи'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['dyn-8', 'dyn-9', 'dyn-10'],
  },
];

export const SOPROMAT_MODULES: SolverMeta[] = [
  {
    id: 'sopromat-beams',
    section: 'sopromat',
    slug: 'beams',
    href: '/sopromat',
    number: 'С.1',
    title: 'Балки: эпюры N, Q, M и метод сечений',
    shortTitle: 'Балки (N, Q, M)',
    pdfRef: 'Сопромат',
    description: 'Интерактивный конструктор балок с реакциями опор, эпюрами N, Q, M, визиром сечений и полным РГР.',
    features: ['Распределённые и треугольные нагрузки', 'Визир сечений FBD', 'Вывод в KaTeX'],
    keywords: ['балка', 'эпюры', 'изгибающий момент', 'поперечная сила', 'сопромат'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-6', 'stat-8'],
  },
  {
    id: 'sopromat-frames',
    section: 'sopromat',
    slug: 'frames',
    href: '/sopromat',
    number: 'С.2',
    title: 'Плоские рамы 2D (с шарниром C)',
    shortTitle: 'Плоские рамы',
    pdfRef: 'Строймех',
    description: 'МКЭ-расчёт плоских рам с внутренними шарнирами, построением эпюр M, Q, N и подробным разбором.',
    features: ['Шарнир C', 'Интерактивный редактор', 'Эпюры по стержням'],
    keywords: ['рама', 'плоская рама', 'шарнир c', 'строймех'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-8'],
  },
  {
    id: 'sopromat-rods',
    section: 'sopromat',
    slug: 'stepped-rod',
    href: '/sopromat',
    number: 'С.3',
    title: 'Ступенчатые стержни (растяжение–сжатие)',
    shortTitle: 'Стержни',
    pdfRef: 'Сопромат',
    description: 'Расчёт продольных сил N, нормальных напряжений σ и перемещений Δl по участкам ступенчатого стержня.',
    features: ['Эпюры N, σ, Δl', 'Таблица участков', 'Пошаговое решение'],
    keywords: ['ступенчатый стержень', 'растяжение', 'сжатие', 'напряжения'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: [],
  },
  {
    id: 'sopromat-torsion',
    section: 'sopromat',
    slug: 'torsion-shaft',
    href: '/sopromat',
    number: 'С.4',
    title: 'Кручение ступенчатых валов',
    shortTitle: 'Кручение валов',
    pdfRef: 'Сопромат',
    description: 'Расчёт крутящих моментов, касательных напряжений и углов закручивания ступенчатого вала.',
    features: ['Пошаговый расчёт в KaTeX', 'Проверка прочности'],
    keywords: ['вал', 'кручение', 'крутящий момент', 'угол закручивания'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: [],
  },
  {
    id: 'sopromat-sections',
    section: 'sopromat',
    slug: 'cross-section',
    href: '/sopromat',
    number: 'С.5',
    title: 'Геометрические характеристики сечений (ГОСТ)',
    shortTitle: 'Сечения (ГОСТ)',
    pdfRef: 'Сопромат',
    description: 'Центр тяжести, осевые и центробежные моменты инерции, главные оси и главные моменты составного сечения.',
    features: ['I_z, I_y, I_zy', 'Угол α₀', 'I_max и I_min'],
    keywords: ['сечение', 'гост', 'момент инерции сечения', 'главные оси'],
    status: 'ready',
    stageLabel: 'Готово',
    relatedTheoryIds: ['stat-10', 'dyn-5'],
  },
];

// =========================================================================
// 24 ГЛАВЫ СПРАВОЧНИКА ТЕОРИИ (индекс из PDF)
// =========================================================================
export const THEORY_CHAPTERS: TheoryChapterMeta[] = [
  // Статика (10)
  {
    id: 'stat-1',
    section: 'statics',
    number: 'I.1',
    title: 'Основные понятия, аксиомы и виды связей',
    pdfPages: 'с. 7–13',
    summary: 'Сила, эквивалентные системы, 6 аксиом статики, 9 видов связей без трения и распределённые нагрузки.',
    formulaPreview: 'Q = ql, \\quad Q = \\tfrac{1}{2}q_{\\max}l',
    keywords: ['аксиомы статики', 'связи', 'реакция связи', 'шарнир', 'заделка', 'распределенная нагрузка'],
    relatedSolverId: 'equilibrium-systems',
    relatedSolverHref: '/statics/equilibrium-systems',
  },
  {
    id: 'stat-2',
    section: 'statics',
    number: 'I.2',
    title: 'Система сходящихся сил',
    pdfPages: 'с. 14–17',
    summary: 'Силовой многоугольник, теорема о равновесии трёх непараллельных сил, проекции и аналитические условия равновесия.',
    formulaPreview: 'R = \\sqrt{\\left(\\sum P_{ix}\\right)^2 + \\left(\\sum P_{iy}\\right)^2 + \\left(\\sum P_{iz}\\right)^2}',
    keywords: ['сходящиеся силы', 'проекция', 'направляющие косинусы', 'три силы'],
    relatedSolverId: 'convergent-forces',
    relatedSolverHref: '/statics/convergent-forces',
  },
  {
    id: 'stat-3',
    section: 'statics',
    number: 'I.3',
    title: 'Момент силы относительно центра, точки и оси',
    pdfPages: 'с. 17–22',
    summary: 'Векторное и алгебраическое определение момента, теорема Вариньона и уравнение линии действия равнодействующей.',
    formulaPreview: '\\bar{M}_O(\\bar{P}) = \\bar{r} \\times \\bar{P}, \\quad R_y x - R_x y - M_O = 0',
    keywords: ['момент силы', 'плечо', 'вариньон', 'линия действия'],
    relatedSolverId: 'moments-varignon',
    relatedSolverHref: '/statics/moments-varignon',
  },
  {
    id: 'stat-4',
    section: 'statics',
    number: 'I.4',
    title: 'Теория пар сил',
    pdfPages: 'с. 22–25',
    summary: 'Сложение параллельных сил, момент пары сил, свойства пар и сложение пар в пересекающихся плоскостях.',
    formulaPreview: '\\bar{M} = \\sum \\bar{M}_i = 0',
    keywords: ['пара сил', 'параллельные силы', 'момент пары'],
    relatedSolverId: 'couples-reduction',
    relatedSolverHref: '/statics/couples-reduction',
  },
  {
    id: 'stat-5',
    section: 'statics',
    number: 'I.5',
    title: 'Приведение системы сил к данному центру (Пуансо)',
    pdfPages: 'с. 26–31',
    summary: 'Теорема Пуансо о параллельном переносе силы, главный вектор и главный момент, 5 случаев приведения (включая динаму).',
    formulaPreview: '\\bar{R}^* = \\sum \\bar{P}_i, \\quad \\bar{M}_O^* = \\sum \\bar{M}_O(\\bar{P}_i)',
    keywords: ['пуансо', 'главный вектор', 'главный момент', 'силовой винт', 'динама'],
    relatedSolverId: 'couples-reduction',
    relatedSolverHref: '/statics/couples-reduction',
  },
  {
    id: 'stat-6',
    section: 'statics',
    number: 'I.6',
    title: 'Аналитические условия равновесия систем сил',
    pdfPages: 'с. 32–35',
    summary: '6 уравнений для 3D, 3 формы уравнений равновесия для плоской произвольной системы и 2 формы для параллельных сил.',
    formulaPreview: '\\sum P_{ix}=0, \\; \\sum P_{iy}=0, \\; \\sum M_O=0',
    keywords: ['условия равновесия', 'три формы', 'пространственная система', 'плоская система'],
    relatedSolverId: 'equilibrium-systems',
    relatedSolverHref: '/statics/equilibrium-systems',
  },
  {
    id: 'stat-7',
    section: 'statics',
    number: 'I.7',
    title: 'Ферма и леммы о нулевых стержнях',
    pdfPages: 'с. 36–38',
    summary: 'Статическая определимость фермы, допущения расчёта, методы расчёта и 3 леммы о нулевых стержнях.',
    formulaPreview: 'k = 2m - 3',
    keywords: ['ферма', 'нулевые стержни', 'риттер', 'вырезание узлов', 'максвелл-кремона'],
    relatedSolverId: 'truss-analysis',
    relatedSolverHref: '/statics/truss-analysis',
  },
  {
    id: 'stat-8',
    section: 'statics',
    number: 'I.8',
    title: 'Статически определимые задачи, составные конструкции и рычаг',
    pdfPages: 'с. 38–41',
    summary: 'Расчленение составных конструкций, реакции внутренних шарниров, равновесие рычага и устойчивость при опрокидывании.',
    formulaPreview: 'k = \\dfrac{M_{\\text{уд}}}{M_{\\text{опр}}}',
    keywords: ['составные конструкции', 'рычаг', 'опрокидывание', 'коэффициент устойчивости'],
    relatedSolverId: 'equilibrium-systems',
    relatedSolverHref: '/statics/equilibrium-systems',
  },
  {
    id: 'stat-9',
    section: 'statics',
    number: 'I.9',
    title: 'Трение скольжения и качения',
    pdfPages: 'с. 42–44',
    summary: 'Закон Кулона, сцепление, угол и конус трения, коэффициент трения качения δ и условие начала качения.',
    formulaPreview: 'F_{\\text{тр}}^{\\max} = fN, \\quad \\operatorname{tg}\\varphi = f, \\quad P > \\dfrac{\\delta N}{R}',
    keywords: ['трение', 'кулон', 'угол трения', 'конус трения', 'качение'],
    relatedSolverId: 'friction',
    relatedSolverHref: '/statics/friction',
  },
  {
    id: 'stat-10',
    section: 'statics',
    number: 'I.10',
    title: 'Центр тяжести. Методы определения координат',
    pdfPages: 'с. 45–51',
    summary: 'Центр параллельных сил, тела, плоской фигуры и линии; методы симметрии, разбиения, отрицательных площадей, подвешивания и взвешивания.',
    formulaPreview: 'x_C = \\dfrac{\\sum x_i F_i}{\\sum F_i}, \\quad y_C = \\dfrac{\\sum y_i F_i}{\\sum F_i}',
    keywords: ['центр тяжести', 'отрицательные площади', 'разбиение', 'взвешивание'],
    relatedSolverId: 'center-of-gravity',
    relatedSolverHref: '/statics/center-of-gravity',
  },

  // Кинематика (4)
  {
    id: 'kin-1',
    section: 'kinematics',
    number: 'II.1',
    title: 'Способы задания движения точки',
    pdfPages: 'с. 53–66',
    summary: 'Векторный, координатный и естественный способы, годограф скорости, касательное и нормальное ускорения, связь способов.',
    formulaPreview: 'a_\\tau = \\dfrac{\\vec{v}\\cdot\\vec{a}}{v}, \\quad a_n = \\dfrac{v^2}{\\rho}',
    keywords: ['способы задания движения', 'годограф', 'дуговая координата', 'касательное', 'нормальное'],
    relatedSolverId: 'point-kinematics',
    relatedSolverHref: '/kinematics/point-kinematics',
  },
  {
    id: 'kin-2',
    section: 'kinematics',
    number: 'II.2',
    title: 'Простейшие движения твёрдого тела',
    pdfPages: 'с. 66–70',
    summary: 'Поступательное движение и вращение вокруг неподвижной оси: угол φ, ω, ε, линейные скорость и ускорения.',
    formulaPreview: 'v = \\omega R, \\quad a_\\tau = \\varepsilon R, \\quad a_n = \\omega^2 R',
    keywords: ['поступательное', 'вращательное', 'угловая скорость', 'угловое ускорение'],
    relatedSolverId: 'rigid-body-basic',
    relatedSolverHref: '/kinematics/rigid-body-basic',
  },
  {
    id: 'kin-3',
    section: 'kinematics',
    number: 'II.3',
    title: 'Плоскопараллельное движение тела',
    pdfPages: 'с. 70–76',
    summary: 'Теорема о скоростях, 5 случаев нахождения МЦС, теорема об ускорениях и мгновенный центр ускорений (МЦУ).',
    formulaPreview: '\\omega = \\dfrac{v_A}{AP}, \\quad \\operatorname{tg}\\mu = \\dfrac{\\varepsilon}{\\omega^2}',
    keywords: ['плоское движение', 'мцс', 'мцу', 'теорема об ускорениях'],
    relatedSolverId: 'planar-motion',
    relatedSolverHref: '/kinematics/planar-motion',
  },
  {
    id: 'kin-4',
    section: 'kinematics',
    number: 'II.4',
    title: 'Сложное движение точки',
    pdfPages: 'с. 76–82',
    summary: 'Относительное, переносное и абсолютное движения, сложение скоростей, теорема Кориолиса и правило Жуковского.',
    formulaPreview: '\\bar{v}_a = \\bar{v}_r + \\bar{v}_e, \\quad \\bar{a}_k = 2(\\bar{\\omega}_e \\times \\bar{v}_r)',
    keywords: ['сложное движение', 'кориолис', 'правило жуковского'],
    relatedSolverId: 'compound-motion',
    relatedSolverHref: '/kinematics/compound-motion',
  },

  // Динамика (10)
  {
    id: 'dyn-1',
    section: 'dynamics',
    number: 'III.1',
    title: 'Законы динамики материальной точки',
    pdfPages: 'с. 83–85',
    summary: 'Закон инерции, основной закон динамики ma = R, закон действия и противодействия и принцип независимости действия сил.',
    formulaPreview: 'm\\bar{a} = \\bar{R}',
    keywords: ['законы ньютона', 'инерция', 'масса', 'независимость сил'],
    relatedSolverId: 'dynamics-main-tasks',
    relatedSolverHref: '/dynamics/dynamics-main-tasks',
  },
  {
    id: 'dyn-2',
    section: 'dynamics',
    number: 'III.2',
    title: 'Дифференциальные уравнения и основные задачи динамики',
    pdfPages: 'с. 85–88',
    summary: 'Декартова и естественная формы ОДУ, прямая и обратная задачи динамики и 4 случая интегрирования прямолинейного движения.',
    formulaPreview: 'm\\ddot{x} = R_x, \\quad m\\dfrac{dv}{dt} = R_\\tau, \\quad m\\dfrac{v^2}{\\rho} = R_n',
    keywords: ['прямая задача', 'обратная задача', 'интегрирование', 'оду'],
    relatedSolverId: 'dynamics-main-tasks',
    relatedSolverHref: '/dynamics/dynamics-main-tasks',
  },
  {
    id: 'dyn-3',
    section: 'dynamics',
    number: 'III.3',
    title: 'Колебательное движение. Гармонические колебания',
    pdfPages: 'с. 89–91',
    summary: 'Классификация колебаний, дифференциальное уравнение гармонических колебаний, частота, период, амплитуда и фаза.',
    formulaPreview: '\\ddot{x} + k^2 x = 0, \\quad T = 2\\pi\\sqrt{\\dfrac{m}{c}}',
    keywords: ['колебания', 'гармонические', 'амплитуда', 'период', 'фаза'],
    relatedSolverId: 'harmonic-oscillations',
    relatedSolverHref: '/dynamics/harmonic-oscillations',
  },
  {
    id: 'dyn-4',
    section: 'dynamics',
    number: 'III.4',
    title: 'Относительное движение материальной точки',
    pdfPages: 'с. 92–95',
    summary: 'Основное уравнение в неинерциальной системе отсчёта, переносная и кориолисова силы инерции, 6 частных случаев.',
    formulaPreview: 'm\\bar{a}_r = \\bar{P}^a + \\bar{N} + \\bar{\\Phi}_e + \\bar{\\Phi}_k',
    keywords: ['относительное движение', 'силы инерции', 'неинерциальная система'],
    relatedSolverId: 'relative-dynamics',
    relatedSolverHref: '/dynamics/relative-dynamics',
  },
  {
    id: 'dyn-5',
    section: 'dynamics',
    number: 'III.5',
    title: 'Динамика механической системы и моменты инерции',
    pdfPages: 'с. 95–100',
    summary: 'Классификация сил, центр масс, осевые моменты инерции, радиус инерции, теорема Гюйгенса–Штейнера и формулы для однородных тел.',
    formulaPreview: 'J_z = J_{z_C} + md^2, \\quad J_{\\text{диск}} = \\dfrac{mR^2}{2}',
    keywords: ['момент инерции', 'гюйгенс', 'штейнер', 'центр масс', 'внутренние силы'],
    relatedSolverId: 'inertia-moments',
    relatedSolverHref: '/dynamics/inertia-moments',
  },
  {
    id: 'dyn-6',
    section: 'dynamics',
    number: 'III.6',
    title: 'Общие теоремы динамики',
    pdfPages: 'с. 101–106',
    summary: 'Теоремы о движении центра масс, изменении количества движения, момента количества движения и уравнение вращения тела.',
    formulaPreview: '\\dfrac{d\\bar{Q}}{dt} = \\sum \\bar{P}_i^e, \\quad J_z\\varepsilon = \\sum M_z(\\bar{P}_i^e)',
    keywords: ['общие теоремы', 'количество движения', 'кинетический момент', 'импульс'],
    relatedSolverId: 'general-theorems',
    relatedSolverHref: '/dynamics/general-theorems',
  },
  {
    id: 'dyn-7',
    section: 'dynamics',
    number: 'III.7',
    title: 'Работа, мощность и кинетическая энергия',
    pdfPages: 'с. 106–112',
    summary: 'Работа постоянной силы, силы тяжести, упругости и момента; мощность; кинетическая энергия и теорема о её изменении.',
    formulaPreview: 'T - T_0 = \\sum A_i^e + \\sum A_i^j, \\quad T = \\dfrac{mv_C^2}{2} + \\dfrac{J_C\\omega^2}{2}',
    keywords: ['работа', 'мощность', 'кинетическая энергия', 'пружина'],
    relatedSolverId: 'work-energy',
    relatedSolverHref: '/dynamics/work-energy',
  },
  {
    id: 'dyn-8',
    section: 'dynamics',
    number: 'III.8',
    title: 'Принцип д’Аламбера (кинетостатика)',
    pdfPages: 'с. 113–114',
    summary: 'Условные силы и моменты инерции для поступательного, вращательного и плоскопараллельного движения.',
    formulaPreview: '\\Phi = ma_C, \\quad M^\\Phi = J_C\\varepsilon',
    keywords: ['даламбер', 'кинетостатика', 'сила инерции'],
    relatedSolverId: 'dalembert-lagrange',
    relatedSolverHref: '/dynamics/dalembert-lagrange',
  },
  {
    id: 'dyn-9',
    section: 'dynamics',
    number: 'III.9',
    title: 'Принцип возможных перемещений (Лагранжа)',
    pdfPages: 'с. 115–117',
    summary: 'Классификация связей (стационарные, удерживающие, идеальные, голономные) и принцип виртуальных работ.',
    formulaPreview: '\\sum \\delta A_i^a = 0',
    keywords: ['лагранж', 'возможные перемещения', 'связи', 'голономные'],
    relatedSolverId: 'dalembert-lagrange',
    relatedSolverHref: '/dynamics/dalembert-lagrange',
  },
  {
    id: 'dyn-10',
    section: 'dynamics',
    number: 'III.10',
    title: 'Общее уравнение динамики (д’Аламбера–Лагранжа)',
    pdfPages: 'с. 117',
    summary: 'Объединение принципа д’Аламбера и принципа возможных перемещений для механических систем с идеальными связями.',
    formulaPreview: '\\sum \\delta A_i^a + \\sum \\delta A_i^\\Phi = 0',
    keywords: ['общее уравнение динамики', 'даламбер-лагранж'],
    relatedSolverId: 'dalembert-lagrange',
    relatedSolverHref: '/dynamics/dalembert-lagrange',
  },
];

export function getSectionMeta(id: SectionId): SectionMeta {
  return SECTIONS.find((s) => s.id === id) ?? SECTIONS[0];
}

export function getSolversBySection(section: Exclude<SectionId, 'theory'>): SolverMeta[] {
  if (section === 'sopromat') return SOPROMAT_MODULES;
  return SOLVERS.filter((s) => s.section === section);
}

export function getTheoryBySection(section: 'statics' | 'kinematics' | 'dynamics'): TheoryChapterMeta[] {
  return THEORY_CHAPTERS.filter((t) => t.section === section);
}

export function getTheoryById(id: string): TheoryChapterMeta | undefined {
  return THEORY_CHAPTERS.find((t) => t.id === id);
}

export function getTheoryForSolverNumber(solverNumber: string): TheoryChapterMeta[] {
  const solver = [...SOLVERS, ...SOPROMAT_MODULES].find((s) => s.number === solverNumber);
  if (!solver) return [];
  return solver.relatedTheoryIds
    .map((id) => getTheoryById(id))
    .filter((ch): ch is TheoryChapterMeta => Boolean(ch));
}

export function getSolversByTheoryId(theoryId: string): SolverMeta[] {
  return [...SOLVERS, ...SOPROMAT_MODULES].filter((s) =>
    s.relatedTheoryIds.includes(theoryId)
  );
}

export interface SearchItem {
  id: string;
  kind: 'solver' | 'sopromat' | 'theory';
  section: SectionId;
  code: string;
  title: string;
  subtitle: string;
  href: string;
  searchText: string;
}

export function getAllSearchItems(): SearchItem[] {
  const cheatSheetItem: SearchItem = {
    id: 'theory-cheat-sheet',
    kind: 'theory',
    section: 'theory',
    code: 'A4',
    title: 'Шпаргалка формул для печати A4 (весь курс)',
    subtitle: '4 компактные страницы: Статика, Кинематика, Динамика, таблицы ЦТ и моментов инерции',
    href: '/theory/cheat-sheet',
    searchText: [
      'шпаргалка',
      'печать',
      'a4',
      'а4',
      'pdf',
      'справочник формул',
      'все формулы',
      'экзамен',
      'таблица моментов инерции',
      'конспект',
    ].join(' '),
  };

  const solverItems: SearchItem[] = SOLVERS.map((s) => ({
    id: `solver-${s.id}`,
    kind: 'solver',
    section: s.section,
    code: s.number,
    title: s.title,
    subtitle: `${s.pdfRef} · ${s.status === 'ready' ? 'Готово' : s.stageLabel}`,
    href: s.href,
    searchText: [s.title, s.shortTitle, s.description, s.pdfRef, ...s.keywords, ...s.features]
      .join(' ')
      .toLowerCase(),
  }));

  const sopromatItems: SearchItem[] = SOPROMAT_MODULES.map((s) => ({
    id: `sopromat-${s.id}`,
    kind: 'sopromat',
    section: 'sopromat',
    code: s.number,
    title: s.title,
    subtitle: `${s.pdfRef} · Готово`,
    href: s.href,
    searchText: [s.title, s.shortTitle, s.description, ...s.keywords, ...s.features]
      .join(' ')
      .toLowerCase(),
  }));

  const theoryItems: SearchItem[] = THEORY_CHAPTERS.map((t) => ({
    id: `theory-${t.id}`,
    kind: 'theory',
    section: t.section,
    code: t.number,
    title: t.title,
    subtitle: `Теория · PDF ${t.pdfPages}`,
    href: `/theory#${t.id}`,
    searchText: [t.title, t.summary, t.pdfPages, ...t.keywords].join(' ').toLowerCase(),
  }));

  return [cheatSheetItem, ...sopromatItems, ...solverItems, ...theoryItems];
}
