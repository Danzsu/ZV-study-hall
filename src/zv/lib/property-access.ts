// The Person example of the C# chapter: each statement goes through a property branch to the backing field.
export const propertyProgram = [
  'var p1 = new Person("Béla", 1980);',
  'p1.YearOfBirth = 1995;',
  'Console.WriteLine(p1.Age);',
  'p1.Age = 20;',
  'p1.YearOfBirth = 1000;',
] as const

// DateTime.Now.Year is fixed here so the computed age stays the same on every visit.
export const exampleYear = 2026

type Branch = 'get' | 'set' | null
type Outcome = 'ok' | 'compile-error' | 'exception' | null

export type PropertyFrame = {
  line: number
  title: string
  description: string
  property: 'YearOfBirth' | 'Age' | null
  branch: Branch
  value: string | null
  check: string | null
  field: number
  fieldChanged: boolean
  result: string | null
  outcome: Outcome
}

export function propertyTrace(): PropertyFrame[] {
  const frames: PropertyFrame[] = []
  let field = 1980
  const push = (frame: Omit<PropertyFrame, 'field' | 'fieldChanged'> & { write?: number }) => {
    const { write, ...rest } = frame
    const changed = write !== undefined && write !== field
    if (write !== undefined) field = write
    frames.push({ ...rest, field, fieldChanged: changed })
  }

  push({ line: 0, title: 'A konstruktor már lefutott', property: 'YearOfBirth', branch: 'set', value: '1980', check: '1800 ≤ 1980 ≤ 5000', result: null, outcome: 'ok',
    description: 'A konstruktor is a tulajdonságon át ír, ezért a validáció már itt lefut. A háttérmező értéke 1980.' })
  push({ line: 1, title: 'Értékadás: a set ág indul', property: 'YearOfBirth', branch: 'set', value: '1995', check: null, result: null, outcome: null,
    description: 'Az értékadás nem a mezőt írja, hanem meghívja a set ágat. A value kulcsszó értéke 1995.' })
  push({ line: 1, title: 'Validáció, majd mezőírás', property: 'YearOfBirth', branch: 'set', value: '1995', check: '1800 ≤ 1995 ≤ 5000', result: null, outcome: 'ok', write: 1995,
    description: 'Az érték a megengedett tartományban van, a set ág beírja a yearOfBirth mezőbe.' })
  push({ line: 2, title: 'Lekérdezés: a get ág számol', property: 'Age', branch: 'get', value: null, check: null, result: `${exampleYear} − 1995 = ${exampleYear - 1995}`, outcome: 'ok',
    description: 'Az Age-nek nincs saját mezője. A get ág minden lekérdezéskor a yearOfBirth-ből számolja az értéket.' })
  push({ line: 3, title: 'Fordítási hiba', property: 'Age', branch: null, value: '20', check: null, result: null, outcome: 'compile-error',
    description: 'Az Age csak olvasható, nincs set ága. A fordító elutasítja a sort, ez a kód el sem indul.' })
  push({ line: 4, title: 'Értékadás: a set ág indul', property: 'YearOfBirth', branch: 'set', value: '1000', check: null, result: null, outcome: null,
    description: 'A sor lefordul, hiszen van set ág. A value értéke most 1000.' })
  push({ line: 4, title: 'A validáció kivételt dob', property: 'YearOfBirth', branch: 'set', value: '1000', check: '1000 < 1800', result: 'ArgumentException', outcome: 'exception',
    description: 'A set ág a mezőírás előtt dob ArgumentException-t. A yearOfBirth értéke 1995 marad.' })
  return frames
}
