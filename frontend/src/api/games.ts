import { apiClient } from './client'
import type {
  Game,
  Review,
  CreateGameRequest,
  CreateReviewRequest,
} from '@/types/game'

export const gamesApi = {
  async getGames(genre?: string): Promise<Game[]> {
    const response = await apiClient.get<Game[]>('/api/games', {
      params: genre ? { genre } : {},
    })
    return response.data
  },

  async getGame(id: string): Promise<Game> {
    const response = await apiClient.get<Game>(
      `/api/games/${encodeURIComponent(id)}`,
    )
    return response.data
  },

  async createGame(data: CreateGameRequest): Promise<Game> {
    const response = await apiClient.post<Game>('/api/games', data)
    return response.data
  },

  async updateDiscount(id: string, discount: number): Promise<Game> {
    const response = await apiClient.patch<Game>(
      `/api/games/${encodeURIComponent(id)}/discount`,
      { discount },
    )
    return response.data
  },

  async deleteGame(id: string): Promise<void> {
    await apiClient.delete(`/api/games/${encodeURIComponent(id)}`)
  },

  async getReviews(gameId: string): Promise<Review[]> {
    const response = await apiClient.get<Review[]>(
      `/api/games/${encodeURIComponent(gameId)}/reviews`,
    )
    return response.data
  },

  async createReview(
    gameId: string,
    data: CreateReviewRequest,
  ): Promise<Review> {
    const response = await apiClient.post<Review>(
      `/api/games/${encodeURIComponent(gameId)}/reviews`,
      data,
    )
    return response.data
  },

  async deleteReview(reviewId: string): Promise<void> {
    await apiClient.delete(
      `/api/reviews/${encodeURIComponent(reviewId)}`,
    )
  },
}
