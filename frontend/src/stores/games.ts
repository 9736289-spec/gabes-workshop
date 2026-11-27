
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import axios from 'axios'
import { gamesApi } from '@/api/games'
import type {
  Game,
  Review,
  CreateGameRequest,
  CreateReviewRequest,
} from '@/types/game'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message
    if (typeof message === 'string') return message
    if (!error.response) return 'Немає з’єднання із сервером'
  }
  return 'Сталася помилка. Спробуйте ще раз.'
}

export const useGamesStore = defineStore('games', () => {
  const games = ref<Game[]>([])
  const selectedGame = ref<Game | null>(null)
  const reviews = ref<Review[]>([])
  const selectedGenre = ref('')
  const loading = ref(false)
  const error = ref('')

  const genres = computed(() =>
    [...new Set(games.value.map((game) => game.genre))].sort(),
  )

  const filteredGames = computed(() =>
    selectedGenre.value
      ? games.value.filter(
          (game) => game.genre === selectedGenre.value,
        )
      : games.value,
  )

  async function runAction<T>(action: () => Promise<T>): Promise<T> {
    loading.value = true
    error.value = ''

    try {
      return await action()
    } catch (caughtError) {
      error.value = getErrorMessage(caughtError)
      throw caughtError
    } finally {
      loading.value = false
    }
  }

  async function loadGames() {
    return runAction(async () => {
      games.value = await gamesApi.getGames()
    })
  }

  async function selectGame(id: string) {
    return runAction(async () => {
      const [game, gameReviews] = await Promise.all([
        gamesApi.getGame(id),
        gamesApi.getReviews(id),
      ])

      selectedGame.value = game
      reviews.value = gameReviews
    })
  }

  async function createGame(data: CreateGameRequest) {
    return runAction(async () => {
      const game = await gamesApi.createGame(data)
      games.value.push(game)
      return game
    })
  }

  async function updateDiscount(id: string, discount: number) {
    return runAction(async () => {
      const updated = await gamesApi.updateDiscount(id, discount)
      const index = games.value.findIndex((game) => game.id === id)

      if (index !== -1) games.value[index] = updated
      if (selectedGame.value?.id === id) selectedGame.value = updated

      return updated
    })
  }

  async function deleteGame(id: string) {
    return runAction(async () => {
      await gamesApi.deleteGame(id)
      games.value = games.value.filter((game) => game.id !== id)

      if (selectedGame.value?.id === id) {
        selectedGame.value = null
        reviews.value = []
      }
    })
  }

  async function createReview(gameId: string, data: CreateReviewRequest) {
    return runAction(async () => {
      const review = await gamesApi.createReview(gameId, data)
      reviews.value.push(review)

      const updated = await gamesApi.getGame(gameId)
      const index = games.value.findIndex((game) => game.id === gameId)

      if (index !== -1) games.value[index] = updated
      if (selectedGame.value?.id === gameId) selectedGame.value = updated

      return review
    })
  }

  async function deleteReview(reviewId: string) {
    return runAction(async () => {
      const gameId = selectedGame.value?.id
      await gamesApi.deleteReview(reviewId)

      reviews.value = reviews.value.filter(
        (review) => review.id !== reviewId,
      )

      if (gameId) {
        const updated = await gamesApi.getGame(gameId)
        const index = games.value.findIndex((game) => game.id === gameId)

        if (index !== -1) games.value[index] = updated
        selectedGame.value = updated
      }
    })
  }

  return {
    games,
    selectedGame,
    reviews,
    selectedGenre,
    loading,
    error,
    genres,
    filteredGames,
    loadGames,
    selectGame,
    createGame,
    updateDiscount,
    deleteGame,
    createReview,
    deleteReview,
  }
})
