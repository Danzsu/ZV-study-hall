export const operands = ['A', 'B', 'C'] as const
export type Operand = typeof operands[number]
export type Inputs = Record<Operand, boolean>

type Frame = {
  current?: Operand
  reason: string
  result?: boolean
}

export function shortCircuitTrace(values: Inputs, eager: boolean) {
  const steps: Frame[] = [{
    reason: 'Először a VAGY bal oldalát, A értékét vizsgáljuk.',
  }]
  const a = values.A
  if (a && !eager) {
    steps.push({current:'A', reason:'A igaz, így a VAGY eredménye már biztos. B és C kimarad.', result:true})
    return steps
  }
  steps.push({ current:'A', reason: a
    ? 'A igaz, így a döntés már biztos. Teljes kiértékeléskor a jobb oldalt is kiszámítjuk.'
    : 'A hamis, így a döntés a jobb oldali ÉS értékétől függ.' })
  const b = values.B
  if (!b && !eager) {
    steps.push({current:'B', reason:'B hamis, így az ÉS is hamis. C kimarad, és A sem volt igaz.', result:false})
    return steps
  }
  steps.push({ current:'B', reason: b
    ? 'B igaz, ezért az ÉS eredménye C értékétől függ.'
    : 'B hamis, így az ÉS már biztosan hamis. Teljes kiértékeléskor C is sorra kerül.' })
  const c = values.C
  const right = b && c
  steps.push({ current:'C', result: a || right,
    reason: a ? 'A igaz, ezért a jobb oldal értékétől függetlenül a VAGY igaz.'
      : !b ? 'B hamis, ezért az ÉS hamis marad. A értéke is hamis, így a VAGY hamis.'
        : right ? 'B és C is igaz, így a jobb oldal önmagában elég az engedélyezéshez.'
          : 'C hamis, ezért az ÉS hamis. A értéke is hamis, így egyik ág sem engedélyez.' })
  return steps
}
