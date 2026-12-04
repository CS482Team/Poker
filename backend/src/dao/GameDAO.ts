import type { GameState } from "../../../shared/GameState"

// Keeps live games in memory between requests, keyed by GameState.id
// (no database: match rows are saved separately through the DAOs)
// TODO persist games w/ db
export interface GameDAO {
  save(game: GameState): void // add a game, or replace it with its newer state
  get(gameId: string): GameState | null // null when there's no such game
  findByTable(tableId: string): GameState | null // the game running at a table, if any
  delete(gameId: string): void
}

export function createGameDAO(): GameDAO {
  const games = new Map<string, GameState>()
  const byTable = new Map<string, string>()

  return {
    save(game) {
      games.set(game.id, game)
      byTable.set(game.tableId, game.id)
    },
    get(gameId) {
      return games.get(gameId) ?? null
    },
    findByTable(tableId) {
      const gameId = byTable.get(tableId)
      return gameId ? games.get(gameId) ?? null : null
    },
    delete(gameId) {
      const game = games.get(gameId)
      if (game && byTable.get(game.tableId) === gameId) byTable.delete(game.tableId)
      games.delete(gameId)
    },
  }
}

// The one store the running server uses
export const gameDAO = createGameDAO()
