import * as steppers from '@/lib/steppers/dinamikus-tablak.js'
import { AlgorithmStepper, type Stepper, type StepperCase } from '../algorithm-stepper'

export function TableStepper({ name, examples }: { name: keyof typeof steppers; examples?: StepperCase[] }) {
  return <AlgorithmStepper stepper={steppers[name] as Stepper} examples={examples} />
}
