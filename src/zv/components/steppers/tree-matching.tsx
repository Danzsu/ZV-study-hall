import * as steppers from '@/lib/steppers/feszitofa-parositas.js'
import { AlgorithmStepper, type Stepper, type StepperCase } from '../algorithm-stepper'

export function TreeMatchingStepper({ name, examples }: { name: keyof typeof steppers; examples?: StepperCase[] }) {
  return <AlgorithmStepper stepper={steppers[name] as Stepper} examples={examples} />
}
