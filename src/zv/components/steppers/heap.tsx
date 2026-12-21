import * as steppers from '@/lib/steppers/kupac.js'
import { AlgorithmStepper, type Stepper, type StepperCase } from '../algorithm-stepper'

export function HeapStepper({ name, examples }: { name: keyof typeof steppers; examples?: StepperCase[] }) {
  return <AlgorithmStepper stepper={steppers[name] as Stepper} examples={examples} />
}
