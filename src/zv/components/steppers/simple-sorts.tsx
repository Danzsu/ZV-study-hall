import * as steppers from '@/lib/steppers/kereses-egyszeru-rendezesek.js'
import { AlgorithmStepper, type Stepper, type StepperCase } from '../algorithm-stepper'

export function SearchSortStepper({ name, examples }: { name: keyof typeof steppers; examples?: StepperCase[] }) {
  return <AlgorithmStepper stepper={steppers[name] as Stepper} examples={examples} />
}
