import * as steppers from '@/lib/steppers/also-korlat-lada-radix.js'
import { AlgorithmStepper, type Stepper, type StepperCase } from '../algorithm-stepper'

export function BucketSortStepper({ name, examples }: { name: keyof typeof steppers; examples?: StepperCase[] }) {
  return <AlgorithmStepper stepper={steppers[name] as Stepper} examples={examples} />
}
