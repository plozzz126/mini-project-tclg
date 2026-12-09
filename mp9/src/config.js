// Личный вариант. Номер варианта = номер в журнале (если больше 20 — минус 20).
export const VARIANT = 1

// Вариант 1: вещество — аспирин (aspirin, C9H8O4), соль-гидрат — медный купорос (CuSO4·5H2O).
// Задача варианта: режим «Раствор» — масса вещества по объёму и молярной концентрации, m = C × V × M.
export const VARIANT_SUBSTANCES = Object.freeze([
  Object.freeze({ name: 'aspirin', title: 'Аспирин', formula: 'C9H8O4' }),
  Object.freeze({ name: 'copper sulfate pentahydrate', title: 'Медный купорос', formula: 'CuSO4·5H2O' }),
])