import * as steppers from '@/lib/steppers/ketto-harom-fa.js'
import { AlgorithmStepper, type Stepper, type StepperCase } from '../algorithm-stepper'

export function TwoThreeTreeStepper({ name, examples }: { name: keyof typeof steppers; examples?: StepperCase[] }) {
  return <AlgorithmStepper stepper={steppers[name] as Stepper} examples={examples} />
}
