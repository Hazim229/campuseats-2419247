// Personal feature #7: Order notes per item.
// Pure functions (no React, no Firebase), so they are easy to test.

export const MAX_NOTE_LENGTH = 100

// A note as it is saved with the order: no spaces at the ends, at most 100 characters.
export function cleanNote(note) {
  return (note ?? '').trim().slice(0, MAX_NOTE_LENGTH)
}

// Returns a NEW cart line with the cleaned note; the original line is not changed.
export function withNote(line, note) {
  return { ...line, note: cleanNote(note) }
}
