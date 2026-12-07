import { describe, it, expect } from 'vitest'
import { cleanNote, withNote, MAX_NOTE_LENGTH } from '../features.js'

// Personal feature #7: Order notes per item
const line = { item: { id: '2419247-my-1', name: 'Nasi Ayam Gepuk', price: 8 }, qty: 1, note: '' }

describe('order notes per item', () => {
  it('saves a normal note with its cart line, trimmed', () => {
    const updated = withNote(line, '  Ayam paha please  ')
    expect(updated.note).toBe('Ayam paha please')
    expect(updated.item).toBe(line.item)
    expect(updated.qty).toBe(1)
  })

  it('saves a note of only spaces as an empty note', () => {
    expect(withNote(line, '    ').note).toBe('')
  })

  it('cuts a long note to the maximum length', () => {
    const long = 'a'.repeat(250)
    expect(cleanNote(long)).toHaveLength(MAX_NOTE_LENGTH)
  })

  it('does not change the original cart line', () => {
    withNote(line, 'Extra sambal')
    expect(line.note).toBe('')
  })
})
