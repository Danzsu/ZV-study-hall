import { storageExercises } from '@/lib/database-practice/storage'
import { costs, rewrite, views } from '@/lib/database-practice/query'
import { algebra, er, levels, mapping, normal } from '@/lib/database-practice/relations'
import { transactions } from '@/lib/database-practice/transactions'
import { DatabaseExercise } from './database-exercise'

const topics = {
  storage: storageExercises, sql: [views], plans: [rewrite, costs], transactions,
  schemas: [levels], er: [er], algebra: [algebra], mapping: [mapping], normal: [normal],
}
export function DatabasePractice({ topic }: { topic: keyof typeof topics }) {
  return <>{topics[topic].map(item => <DatabaseExercise key={item.name} item={item} />)}</>
}
