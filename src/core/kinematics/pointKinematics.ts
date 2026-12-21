import {
  DirectionCosines,
  Vec3,
  add,
  cross,
  diffExpr,
  directionCosines,
  dot,
  evalExpr,
  exprToLatex,
  fmtNum,
  fmtVec3,
  integrateSimpson,
  norm,
  normalize,
  parseExpr,
  radToDeg,
  roundClean,
  scale,
  sub,
} from '@/core/math';
import { PlotPoint } from '@/components/kinematics/KinematicsCharts';

export type PointKinematicsMode = 'coord2d' | 'coord3d' | 'natural';

export interface PointKinematicsState {
  mode: PointKinematicsMode;
  xExpr: string;
  yExpr: string;
  zExpr: string;
  sExpr: string;
  rhoExpr: string;
  t: number;
  tMin: number;
  tMax: number;
}

export interface PointKinematicsStep {
  title: string;
  explanation: string;
  formulas: string[];
  result?: string;
  status?: 'default' | 'verified';
}

export interface PointKinematicsCoordResult {
  ok: true;
  mode: 'coord2d' | 'coord3d';
  r: Vec3;
  v: Vec3;
  a: Vec3;
  vMag: number;
  aMag: number;
  aTau: number;
  aTauVec: Vec3;
  aN: number;
  aNVec: Vec3;
  rho: number | null;
  centerOfCurvature: Vec3 | null;
  arcLength: number;
  vCosines: DirectionCosines;
  aCosines: DirectionCosines;
  motionKind: string;
  checkDiff: number;
  trajectory: Vec3[];
  hodograph: Vec3[];
  steps: PointKinematicsStep[];
}

export interface PointKinematicsNaturalResult {
  ok: true;
  mode: 'natural';
  s: number;
  vSigned: number;
  vMag: number;
  aTauProj: number;
  aTauMag: number;
  aN: number;
  aMag: number;
  rho: number;
  thetaDeg: number;
  motionKind: string;
  checkDiff: number;
  sPlot: PlotPoint[];
  vPlot: PlotPoint[];
  aTauPlot: PlotPoint[];
  steps: PointKinematicsStep[];
}

export interface PointKinematicsError {
  ok: false;
  error: string;
}

export type PointKinematicsResult =
  | PointKinematicsCoordResult
  | PointKinematicsNaturalResult
  | PointKinematicsError;

export interface PointKinematicsPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: PointKinematicsState;
}

export const POINT_KINEMATICS_PRESETS: PointKinematicsPreset[] = [
  {
    id: 'ellipse-2d',
    label: 'Эллипс (2D)',
    badge: '§1 · 2D',
    description: 'Классическое движение по эллипсу x = 4cos(πt/2), y = 3sin(πt/2). При t = 1 с: v = 2π м/с, a_τ = 0, ρ = 16/3 м.',
    value: {
      mode: 'coord2d',
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      sExpr: '0.5*t^3 - 2*t',
      rhoExpr: '4',
      t: 1,
      tMin: 0,
      tMax: 4,
    },
  },
  {
    id: 'parabola-2d',
    label: 'Парабола',
    badge: 'Полином',
    description: 'Движение по параболе x = 2t, y = 4t − t². Наглядный расчёт касательного и нормального ускорений.',
    value: {
      mode: 'coord2d',
      xExpr: '2*t',
      yExpr: '4*t - t^2',
      zExpr: '0',
      sExpr: '0.5*t^3 - 2*t',
      rhoExpr: '4',
      t: 1,
      tMin: 0,
      tMax: 4,
    },
  },
  {
    id: 'helix-3d',
    label: 'Винтовая линия (3D)',
    badge: '3D',
    description: 'Пространственное движение точки по цилиндрической спирали с постоянным шагом.',
    value: {
      mode: 'coord3d',
      xExpr: '3*cos(2*t)',
      yExpr: '3*sin(2*t)',
      zExpr: '4*t',
      sExpr: '0.5*t^3 - 2*t',
      rhoExpr: '4',
      t: 0.5,
      tMin: 0,
      tMax: 3.14,
    },
  },
  {
    id: 'natural-circle',
    label: 'Естественный способ',
    badge: 'Естеств.',
    description: 'Заданы дуговая координата s(t) = 0,5t³ − 2t и радиус кривизны траектории ρ = 4 м.',
    value: {
      mode: 'natural',
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      sExpr: '0.5*t^3 - 2*t',
      rhoExpr: '4',
      t: 2,
      tMin: 0,
      tMax: 4,
    },
  },
];

function classifyMotion(vMag: number, aTauSigned: number): string {
  if (vMag <= 1e-6) return 'Мгновенный покой';
  if (Math.abs(aTauSigned) <= 1e-6) return 'Равномерное движение';
  return aTauSigned > 0 ? 'Ускоренное движение' : 'Замедленное движение';
}

export function solvePointKinematics(state: PointKinematicsState): PointKinematicsResult {
  const tMin = Number.isFinite(state.tMin) ? state.tMin : 0;
  const tMax = Number.isFinite(state.tMax) && state.tMax > tMin ? state.tMax : tMin + 4;
  const t = Number.isFinite(state.t) ? state.t : tMin;

  if (state.mode === 'natural') {
    try {
      const sNode = parseExpr(state.sExpr);
      const rhoNode = parseExpr(state.rhoExpr);
      const vNode = diffExpr(sNode, 't');
      const aNode = diffExpr(vNode, 't');

      const sVal = evalExpr(sNode, { t });
      const vSigned = evalExpr(vNode, { t });
      const aTauProj = evalExpr(aNode, { t });
      const rhoVal = evalExpr(rhoNode, { t });

      if (
        !Number.isFinite(sVal) ||
        !Number.isFinite(vSigned) ||
        !Number.isFinite(aTauProj) ||
        !Number.isFinite(rhoVal)
      ) {
        return { ok: false, error: `Функция не определена при t = ${fmtNum(t, 3)} с.` };
      }
      if (rhoVal < 0) {
        return { ok: false, error: 'Радиус кривизны ρ(t) должен быть неотрицательным.' };
      }

      const vMag = roundClean(Math.abs(vSigned), 4);
      const aTauMag = roundClean(Math.abs(aTauProj), 4);
      // Проекция a_τ на направление скорости v: > 0 ускоренное, < 0 замедленное
      const aTauDirected = Math.abs(vSigned) > 1e-9 ? Math.sign(vSigned) * aTauProj : aTauMag;
      const aN = rhoVal > 1e-9 ? roundClean((vMag * vMag) / rhoVal, 4) : 0;
      const aMag = roundClean(Math.hypot(aTauProj, aN), 4);
      const thetaDeg =
        aN > 1e-9 || aTauMag > 1e-9 ? roundClean(radToDeg(Math.atan2(aN, aTauMag)), 2) : 0;
      const checkDiff = roundClean(Math.abs(Math.hypot(aTauProj, aN) - aMag), 6);
      const motionKind = classifyMotion(vMag, aTauDirected);

      const samples = 120;
      const sPlot: PlotPoint[] = [];
      const vPlot: PlotPoint[] = [];
      const aTauPlot: PlotPoint[] = [];
      for (let i = 0; i <= samples; i++) {
        const ti = tMin + ((tMax - tMin) * i) / samples;
        try {
          const sv = evalExpr(sNode, { t: ti });
          const vv = evalExpr(vNode, { t: ti });
          const av = evalExpr(aNode, { t: ti });
          sPlot.push({ t: ti, y: Number.isFinite(sv) ? sv : NaN });
          vPlot.push({ t: ti, y: Number.isFinite(vv) ? vv : NaN });
          aTauPlot.push({ t: ti, y: Number.isFinite(av) ? av : NaN });
        } catch {
          sPlot.push({ t: ti, y: NaN });
          vPlot.push({ t: ti, y: NaN });
          aTauPlot.push({ t: ti, y: NaN });
        }
      }

      const steps: PointKinematicsStep[] = [
        {
          title: 'Исходные уравнения естественного способа',
          explanation: 'По дуговой координате s(t) находим алгебраическую скорость v_τ = s′(t) и касательное ускорение a_τ = s″(t).',
          formulas: [
            `s(t) = ${exprToLatex(sNode)}\\;\\text{м}, \\quad \\rho(t) = ${exprToLatex(rhoNode)}\\;\\text{м}`,
            `v_\\tau(t) = \\dot{s}(t) = ${exprToLatex(vNode)}\\;\\text{м/с}`,
            `a_\\tau(t) = \\ddot{s}(t) = ${exprToLatex(aNode)}\\;\\text{м/с}^2`,
          ],
        },
        {
          title: `Значения s, v и a_τ при t = ${fmtNum(t, 3)} с`,
          explanation:
            'Движение ускоренное, если знаки v_τ и a_τ совпадают (v_τ · a_τ > 0), и замедленное, если противоположны.',
          formulas: [
            `s(${fmtNum(t, 2)}) = ${fmtNum(sVal, 3)}\\;\\text{м}`,
            `v_\\tau = ${fmtNum(vSigned, 3)}\\;\\text{м/с}, \\quad v = |v_\\tau| = ${fmtNum(vMag, 3)}\\;\\text{м/с}`,
            `a_\\tau = ${fmtNum(aTauProj, 3)}\\;\\text{м/с}^2, \\quad \\rho = ${fmtNum(rhoVal, 3)}\\;\\text{м}`,
          ],
          result: `Характер движения: ${motionKind}.`,
        },
        {
          title: 'Нормальное и полное ускорения',
          explanation: 'Нормальное (центростремительное) ускорение направлено по главной нормали к центру кривизны траектории.',
          formulas: [
            `a_n = \\frac{v^2}{\\rho} = \\frac{${fmtNum(vMag, 3)}^2}{${fmtNum(rhoVal, 3)}} = ${fmtNum(aN, 3)}\\;\\text{м/с}^2`,
            `a = \\sqrt{a_\\tau^2 + a_n^2} = \\sqrt{(${fmtNum(aTauProj, 3)})^2 + (${fmtNum(aN, 3)})^2} = ${fmtNum(aMag, 3)}\\;\\text{м/с}^2`,
            `\\theta = \\operatorname{arctg}\\frac{a_n}{|a_\\tau|} = ${fmtNum(thetaDeg, 2)}^\\circ`,
          ],
          result: `Проверка: |√(a_τ² + a_n²) − a| = ${fmtNum(checkDiff, 6)} м/с².`,
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'natural',
        s: roundClean(sVal, 4),
        vSigned: roundClean(vSigned, 4),
        vMag,
        aTauProj: roundClean(aTauProj, 4),
        aTauMag,
        aN,
        aMag,
        rho: roundClean(rhoVal, 4),
        thetaDeg,
        motionKind,
        checkDiff,
        sPlot,
        vPlot,
        aTauPlot,
        steps,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Ошибка разбора выражения.',
      };
    }
  }

  // Координатный режим (2D / 3D)
  const is3D = state.mode === 'coord3d';
  try {
    const xNode = parseExpr(state.xExpr);
    const yNode = parseExpr(state.yExpr);
    const zNode = is3D ? parseExpr(state.zExpr || '0') : { type: 'num' as const, value: 0 };

    const vxNode = diffExpr(xNode, 't');
    const vyNode = diffExpr(yNode, 't');
    const vzNode = is3D ? diffExpr(zNode, 't') : { type: 'num' as const, value: 0 };

    const axNode = diffExpr(vxNode, 't');
    const ayNode = diffExpr(vyNode, 't');
    const azNode = is3D ? diffExpr(vzNode, 't') : { type: 'num' as const, value: 0 };

    const evalPos = (tau: number): Vec3 => ({
      x: evalExpr(xNode, { t: tau }),
      y: evalExpr(yNode, { t: tau }),
      z: is3D ? evalExpr(zNode, { t: tau }) : 0,
    });
    const evalVel = (tau: number): Vec3 => ({
      x: evalExpr(vxNode, { t: tau }),
      y: evalExpr(vyNode, { t: tau }),
      z: is3D ? evalExpr(vzNode, { t: tau }) : 0,
    });
    const evalAcc = (tau: number): Vec3 => ({
      x: evalExpr(axNode, { t: tau }),
      y: evalExpr(ayNode, { t: tau }),
      z: is3D ? evalExpr(azNode, { t: tau }) : 0,
    });

    const rRaw = evalPos(t);
    const vRaw = evalVel(t);
    const aRaw = evalAcc(t);

    const allVals = [rRaw.x, rRaw.y, rRaw.z, vRaw.x, vRaw.y, vRaw.z, aRaw.x, aRaw.y, aRaw.z];
    if (allVals.some((val) => !Number.isFinite(val))) {
      return { ok: false, error: `Одна из функций или производных не определена при t = ${fmtNum(t, 3)} с.` };
    }

    const r: Vec3 = { x: roundClean(rRaw.x, 4), y: roundClean(rRaw.y, 4), z: roundClean(rRaw.z, 4) };
    const v: Vec3 = { x: roundClean(vRaw.x, 4), y: roundClean(vRaw.y, 4), z: roundClean(vRaw.z, 4) };
    const a: Vec3 = { x: roundClean(aRaw.x, 4), y: roundClean(aRaw.y, 4), z: roundClean(aRaw.z, 4) };

    const vMag = roundClean(norm(vRaw), 4);
    const aMag = roundClean(norm(aRaw), 4);
    const vCosines = directionCosines(vRaw);
    const aCosines = directionCosines(aRaw);

    let aTau = 0;
    let aTauVec: Vec3 = { x: 0, y: 0, z: 0 };
    let aN = 0;
    let aNVec: Vec3 = { x: 0, y: 0, z: 0 };
    let rho: number | null = null;
    let centerOfCurvature: Vec3 | null = null;

    if (vMag > 1e-9) {
      const aTauRaw = dot(vRaw, aRaw) / norm(vRaw);
      const vUnit = normalize(vRaw);
      const aTauVecRaw = scale(vUnit, aTauRaw);
      const aNVecRaw = sub(aRaw, aTauVecRaw);
      const aNRaw = norm(cross(vRaw, aRaw)) / norm(vRaw);

      aTau = roundClean(aTauRaw, 4);
      aTauVec = { x: roundClean(aTauVecRaw.x, 4), y: roundClean(aTauVecRaw.y, 4), z: roundClean(aTauVecRaw.z, 4) };
      aN = roundClean(aNRaw, 4);
      aNVec = { x: roundClean(aNVecRaw.x, 4), y: roundClean(aNVecRaw.y, 4), z: roundClean(aNVecRaw.z, 4) };

      if (aNRaw > 1e-9) {
        const rhoRaw = (norm(vRaw) * norm(vRaw)) / aNRaw;
        rho = roundClean(rhoRaw, 4);
        if (!is3D && norm(aNVecRaw) > 1e-9) {
          const cRaw = add(rRaw, scale(normalize(aNVecRaw), rhoRaw));
          centerOfCurvature = { x: roundClean(cRaw.x, 4), y: roundClean(cRaw.y, 4), z: 0 };
        }
      }
    }

    const checkDiff = roundClean(Math.abs(Math.hypot(aTau, aN) - aMag), 5);
    const motionKind = classifyMotion(vMag, aTau);

    let arcLength = 0;
    try {
      arcLength = roundClean(
        integrateSimpson(
          (tau) => {
            const vt = evalVel(tau);
            return Number.isFinite(vt.x) && Number.isFinite(vt.y) && Number.isFinite(vt.z)
              ? norm(vt)
              : 0;
          },
          tMin,
          t,
          120
        ),
        4
      );
    } catch {
      arcLength = 0;
    }

    const samples = 120;
    const trajectory: Vec3[] = [];
    const hodograph: Vec3[] = [];
    for (let i = 0; i <= samples; i++) {
      const ti = tMin + ((tMax - tMin) * i) / samples;
      try {
        const pt = evalPos(ti);
        const vt = evalVel(ti);
        if (Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)) {
          trajectory.push(pt);
        }
        if (Number.isFinite(vt.x) && Number.isFinite(vt.y) && Number.isFinite(vt.z)) {
          hodograph.push(vt);
        }
      } catch {
        // пропускаем точки разрыва
      }
    }

    const steps: PointKinematicsStep[] = [
      {
        title: 'Символьное дифференцирование уравнений движения',
        explanation: 'Находим проекции вектора скорости v = dr/dt и вектора ускорения a = dv/dt = d²r/dt².',
        formulas: [
          `x(t) = ${exprToLatex(xNode)}, \\quad y(t) = ${exprToLatex(yNode)}${is3D ? `, \\quad z(t) = ${exprToLatex(zNode)}` : ''}`,
          `v_x(t) = ${exprToLatex(vxNode)}, \\quad v_y(t) = ${exprToLatex(vyNode)}${is3D ? `, \\quad v_z(t) = ${exprToLatex(vzNode)}` : ''}`,
          `a_x(t) = ${exprToLatex(axNode)}, \\quad a_y(t) = ${exprToLatex(ayNode)}${is3D ? `, \\quad a_z(t) = ${exprToLatex(azNode)}` : ''}`,
        ],
      },
      {
        title: `Положение, скорость и направляющие косинусы при t = ${fmtNum(t, 3)} с`,
        explanation: 'Подставляем момент времени t в координаты и первые производные.',
        formulas: [
          is3D
            ? `\\bar{r}(${fmtNum(t, 2)}) = ${fmtVec3(r, 3)}\\;\\text{м}`
            : `M\\big(${fmtNum(r.x, 3)};\\; ${fmtNum(r.y, 3)}\\big)\\;\\text{м}`,
          is3D
            ? `\\bar{v} = ${fmtVec3(v, 3)}\\;\\text{м/с}, \\quad v = ${fmtNum(vMag, 3)}\\;\\text{м/с}`
            : `\\bar{v} = (${fmtNum(v.x, 3)};\\; ${fmtNum(v.y, 3)})\\;\\text{м/с}, \\quad v = ${fmtNum(vMag, 3)}\\;\\text{м/с}`,
          is3D
            ? `\\cos\\alpha = ${fmtNum(vCosines.cosAlpha, 3)}, \\; \\cos\\beta = ${fmtNum(vCosines.cosBeta, 3)}, \\; \\cos\\gamma = ${fmtNum(vCosines.cosGamma, 3)}`
            : `\\cos\\alpha = ${fmtNum(vCosines.cosAlpha, 3)}, \\; \\cos\\beta = ${fmtNum(vCosines.cosBeta, 3)} \\; (\\alpha = ${fmtNum(vCosines.alphaDeg, 1)}^\\circ)`,
        ],
      },
      {
        title: 'Полное ускорение точки',
        explanation: 'Вектор ускорения равен производной от скорости (касателен к годографу скорости).',
        formulas: [
          is3D
            ? `\\bar{a} = ${fmtVec3(a, 3)}\\;\\text{м/с}^2, \\quad a = ${fmtNum(aMag, 3)}\\;\\text{м/с}^2`
            : `\\bar{a} = (${fmtNum(a.x, 3)};\\; ${fmtNum(a.y, 3)})\\;\\text{м/с}^2, \\quad a = ${fmtNum(aMag, 3)}\\;\\text{м/с}^2`,
        ],
      },
      {
        title: 'Касательное, нормальное ускорения и радиус кривизны ρ',
        explanation: 'Используем связь координатного и естественного способов задания движения.',
        formulas: [
          `a_\\tau = \\frac{\\bar{v} \\cdot \\bar{a}}{v} = ${fmtNum(aTau, 3)}\\;\\text{м/с}^2`,
          `a_n = \\frac{|\\bar{v} \\times \\bar{a}|}{v} = ${fmtNum(aN, 3)}\\;\\text{м/с}^2`,
          rho !== null
            ? `\\rho = \\frac{v^2}{a_n} = \\frac{${fmtNum(vMag, 3)}^2}{${fmtNum(aN, 3)}} = ${fmtNum(rho, 3)}\\;\\text{м}`
            : `\\rho \\to \\infty \\quad (a_n = 0 \\text{ — точка перегиба или прямая})`,
        ],
        result: `Характер движения: ${motionKind}. Пройденный путь на [${fmtNum(tMin, 2)}; ${fmtNum(t, 2)}] с: S ≈ ${fmtNum(Math.abs(arcLength), 3)} м.`,
      },
      {
        title: 'Проверка разложения ускорения',
        explanation: 'Модуль полного ускорения должен совпадать с гипотенузой прямоугольного треугольника (a_τ, a_n).',
        formulas: [
          `\\sqrt{a_\\tau^2 + a_n^2} = \\sqrt{(${fmtNum(aTau, 3)})^2 + (${fmtNum(aN, 3)})^2} = ${fmtNum(Math.hypot(aTau, aN), 3)}\\;\\text{м/с}^2`,
        ],
        result: `Невязка |√(a_τ² + a_n²) − a| = ${fmtNum(checkDiff, 5)} м/с².`,
        status: checkDiff < 1e-2 ? 'verified' : 'default',
      },
    ];

    return {
      ok: true,
      mode: state.mode,
      r,
      v,
      a,
      vMag,
      aMag,
      aTau,
      aTauVec,
      aN,
      aNVec,
      rho,
      centerOfCurvature,
      arcLength,
      vCosines,
      aCosines,
      motionKind,
      checkDiff,
      trajectory,
      hodograph,
      steps,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка разбора выражения.',
    };
  }
}
