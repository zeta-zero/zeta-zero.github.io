// Keep each tile's identity when sliding, independent of the viewport size.
let nextId = 0

export function addNewTile(board) {
  const empty = []
  board.forEach((tile, index) => {
    if (!tile) empty.push(index)
  })
  if (!empty.length) return
  const index = empty[Math.floor(Math.random() * empty.length)]
  const chance = Math.random()
  // Preserve the original game's 2, 4 and occasional 8.
  board[index] = { id: nextId++, value: chance < .7 ? 2 : chance < .998 ? 4 : 8 }
}

export function resetGame() {
  const board = Array(16).fill(null)
  addNewTile(board)
  addNewTile(board)
  return board
}

export function canMove(board) {
  return board.some((tile, i) => !tile ||
    (i % 4 !== 3 && tile.value === board[i + 1]?.value) ||
    (i < 12 && tile.value === board[i + 4]?.value))
}

const position = {
  up: (line, step) => line + step * 4,
  down: (line, step) => line + (3 - step) * 4,
  left: (line, step) => line * 4 + step,
  right: (line, step) => line * 4 + 3 - step,
}

export function moveTile(board, direction) {
  const cell = position[direction]
  const next = Array(16).fill(null)
  let points = 0

  // Scan each row or column from the destination end. Consume both inputs
  // on a match so a new tile cannot merge twice during the same move.
  for (let line = 0; line < 4; line++) {
    const tiles = [0, 1, 2, 3].map(step => board[cell(line, step)]).filter(Boolean)
    let target = 0
    for (let i = 0; i < tiles.length; i++) {
      let tile = tiles[i]
      if (tile.value === tiles[i + 1]?.value) {
        tile = { ...tile, value: tile.value * 2 }
        points += tile.value
        i++
      }
      next[cell(line, target++)] = tile
    }
  }
  const changed = next.some((tile, i) => tile !== board[i])
  return { board: next, points, changed }
}
