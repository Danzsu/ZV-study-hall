export type PageDiagram = {
  levels: string[][]
  links: [string, string][]
  active?: string
  directed?: boolean
}
export type Frame = { title: string; why: string; state: [string, string][]; diagram?: PageDiagram; reads?: number; writes?: number }
export type Branch = { name: string; frames: Frame[] }
export type Exercise = { name: string; input: string; branches: Branch[]; question: string; answer: string }

export function frame(title: string, why: string, ...state: [string, string][]): Frame {
  return { title, why, state }
}
export function branch(name: string, ...frames: Frame[]): Branch { return { name, frames } }
export function exercise(name: string, input: string, branches: Branch[], question: string, answer: string): Exercise {
  return { name, input, branches, question, answer }
}
