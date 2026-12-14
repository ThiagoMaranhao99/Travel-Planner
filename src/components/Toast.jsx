import { useEffect, useRef } from 'react'
import { CircleCheck } from 'lucide-react'

export default function Toast({ message, onDone }) {
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })
  useEffect(() => {
    const t = setTimeout(() => done.current(), 2600)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="toast" role="status">
      <CircleCheck size={18} /> {message}
    </div>
  )
}
