<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  Gamepad2,
  Plus,
  Search,
  Trash2,
  Star,
  ThumbsUp,
  ThumbsDown,
  ArrowLeft,
  Percent,
  Clock3,
  X,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from 'lucide-vue-next'
import { useGamesStore } from '@/stores/games'
import type { CreateGameRequest, CreateReviewRequest, Game } from '@/types/game'

const store = useGamesStore()

const search = ref('')
const showGameModal = ref(false)
const showReviewModal = ref(false)
const discountValues = reactive<Record<string, number>>({})
const toast = ref('')
const toastError = ref(false)
let toastTimer: ReturnType<typeof setTimeout> | undefined

const gameForm = reactive<CreateGameRequest>({
  title: '',
  genre: '',
  price: 100,
  discount: 0,
  developer: '',
  image_url: '',
  description: '',
})

const reviewForm = reactive<CreateReviewRequest>({
  author: '',
  is_recommended: true,
  hours_played: 0,
  text: '',
})

const visibleGames = computed(() =>
  store.filteredGames.filter((game) =>
    `${game.title} ${game.developer} ${game.genre}`
      .toLowerCase()
      .includes(search.value.toLowerCase()),
  ),
)

const genres = computed(() =>
  [...new Set(store.games.map((game) => game.genre))].sort(),
)

function notify(message: string, error = false) {
  toast.value = message
  toastError.value = error

  if (toastTimer) clearTimeout(toastTimer)

  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 3500)
}

function priceWithDiscount(game: Game) {
  return (game.price * (1 - game.discount / 100)).toFixed(2)
}

function ratingClass(status: Game['rating_status']) {
  if (status === 'Overwhelmingly Positive') return 'badge-success'
  if (status === 'Positive') return 'badge-info'
  if (status === 'Mixed') return 'badge-warning'
  if (status === 'Negative') return 'badge-error'
  return 'badge-ghost'
}

function errorMessage() {
  return store.error || 'Сталася помилка'
}

async function loadGames() {
  try {
    await store.loadGames()

    for (const game of store.games) {
      discountValues[game.id] = game.discount
    }
  } catch {
    notify(errorMessage(), true)
  }
}

async function openGame(id: string) {
  try {
    await store.selectGame(id)
  } catch {
    notify(errorMessage(), true)
  }
}

async function addGame() {
  if (
    !gameForm.title.trim() ||
    !gameForm.genre.trim() ||
    !Number.isFinite(gameForm.price) ||
    gameForm.price <= 0 ||
    !Number.isInteger(gameForm.discount) ||
    gameForm.discount < 0 ||
    gameForm.discount > 90
  ) {
    notify('Перевірте назву, жанр, ціну та знижку', true)
    return
  }

  try {
    const game = await store.createGame({ ...gameForm })
    discountValues[game.id] = game.discount

    showGameModal.value = false

    Object.assign(gameForm, {
      title: '',
      genre: '',
      price: 100,
      discount: 0,
      developer: '',
      image_url: '',
      description: '',
    })

    notify('Гру успішно додано')
  } catch {
    notify(errorMessage(), true)
  }
}

async function changeDiscount(game: Game) {
  const discount = Number(discountValues[game.id])

  if (!Number.isInteger(discount) || discount < 0 || discount > 90) {
    notify('Знижка має бути від 0 до 90%', true)
    return
  }

  try {
    await store.updateDiscount(game.id, discount)
    notify('Знижку оновлено')
  } catch {
    notify(errorMessage(), true)
  }
}

async function removeGame(game: Game) {
  if (!confirm(`Видалити гру "${game.title}" разом з усіма відгуками?`)) {
    return
  }

  try {
    await store.deleteGame(game.id)
    notify('Гру та її відгуки видалено')
  } catch {
    notify(errorMessage(), true)
  }
}

async function addReview() {
  const gameId = store.selectedGame?.id
  if (!gameId) return

  if (
    !reviewForm.author.trim() ||
    !reviewForm.text.trim() ||
    !Number.isFinite(reviewForm.hours_played) ||
    reviewForm.hours_played < 0
  ) {
    notify('Заповніть коректно всі поля відгуку', true)
    return
  }

  try {
    await store.createReview(gameId, { ...reviewForm })
    showReviewModal.value = false

    Object.assign(reviewForm, {
      author: '',
      is_recommended: true,
      hours_played: 0,
      text: '',
    })

    notify('Відгук опубліковано')
  } catch {
    notify(errorMessage(), true)
  }
}

async function removeReview(id: string) {
  if (!confirm('Видалити цей відгук?')) return

  try {
    await store.deleteReview(id)
    notify('Відгук видалено')
  } catch {
    notify(errorMessage(), true)
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('uk-UA')
}

onMounted(loadGames)
</script>

<template>
  <div data-theme="night" class="min-h-screen bg-base-300 text-base-content">
    <header class="navbar border-b border-base-content/10 bg-base-200 px-4 lg:px-10">
      <div class="flex-1">
        <div class="flex items-center gap-3">
          <div class="rounded-xl bg-primary p-2 text-primary-content">
            <Gamepad2 :size="28" />
          </div>
          <div>
            <h1 class="text-xl font-black tracking-tight">
              Gabe's <span class="text-primary">Workshop</span>
            </h1>
            <p class="text-xs opacity-60">Інді-ігри та відгуки гравців</p>
          </div>
        </div>
      </div>

      <button
        v-if="!store.selectedGame"
        class="btn btn-primary"
        @click="showGameModal = true"
      >
        <Plus :size="18" />
        Додати гру
      </button>
    </header>

    <main class="mx-auto max-w-7xl px-4 py-8 lg:px-8">
      <template v-if="!store.selectedGame">
        <div class="mb-8">
          <div class="badge badge-primary badge-outline mb-3">
            Каталог інді-ігор
          </div>

          <h2 class="mb-2 text-4xl font-black">
            Відкрий свою наступну пригоду
          </h2>

          <p class="text-base-content/60">
            Досліджуй ігри, переглядай оцінки та ділися враженнями.
          </p>
        </div>

        <div class="mb-7 flex flex-col gap-3 md:flex-row">
          <label class="input input-bordered flex w-full items-center gap-2 md:flex-1">
            <Search :size="18" class="opacity-60" />
            <input
              v-model="search"
              type="text"
              class="grow"
              placeholder="Пошук гри, жанру або розробника..."
            />
          </label>

          <select
            v-model="store.selectedGenre"
            class="select select-bordered w-full md:w-56"
          >
            <option value="">Усі жанри</option>
            <option v-for="genre in genres" :key="genre" :value="genre">
              {{ genre }}
            </option>
          </select>
        </div>

        <div class="mb-5 flex items-center justify-between">
          <h3 class="text-xl font-bold">Каталог ігор</h3>
          <span class="badge badge-ghost">
            {{ visibleGames.length }} ігор
          </span>
        </div>

        <div v-if="store.loading && !store.games.length" class="py-20 text-center">
          <span class="loading loading-spinner loading-lg text-primary"></span>
          <p class="mt-3 opacity-60">Завантаження каталогу...</p>
        </div>

        <div
          v-else-if="!visibleGames.length"
          class="rounded-2xl border border-base-content/10 p-12 text-center"
        >
          <Search :size="40" class="mx-auto mb-3 opacity-40" />
          <p>Ігор не знайдено</p>
        </div>

        <div v-else class="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="game in visibleGames"
            :key="game.id"
            class="card overflow-hidden border border-base-content/10 bg-base-200 shadow-xl transition hover:-translate-y-1"
          >
            <figure class="relative h-48 bg-base-300">
              <img
                v-if="game.image_url"
                :src="game.image_url"
                :alt="game.title"
                class="h-full w-full object-cover"
              />
              <Gamepad2 v-else :size="64" class="opacity-30" />

              <span
                v-if="game.discount > 0"
                class="badge badge-success absolute right-3 top-3 font-bold"
              >
                -{{ game.discount }}%
              </span>
            </figure>

            <div class="card-body gap-3 p-5">
              <div>
                <div class="mb-1 text-xs uppercase tracking-wide text-primary">
                  {{ game.genre }}
                </div>
                <h3 class="card-title">{{ game.title }}</h3>
                <p class="text-sm opacity-60">{{ game.developer }}</p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="badge gap-1"
                  :class="ratingClass(game.rating_status)"
                >
                  <Star :size="12" />
                  {{ game.rating_status }}
                </span>
                <span class="text-xs opacity-60">
                  {{ game.review_count }} відгуків
                </span>
              </div>

              <div class="flex items-end justify-between">
                <div>
                  <p
                    v-if="game.discount > 0"
                    class="text-sm text-base-content/50 line-through"
                  >
                    {{ game.price.toFixed(2) }} ₴
                  </p>
                  <p class="text-2xl font-black text-success">
                    {{ priceWithDiscount(game) }} ₴
                  </p>
                </div>

                <button
                  class="btn btn-primary btn-sm"
                  @click="openGame(game.id)"
                >
                  Детальніше
                </button>
              </div>

              <div class="divider my-0"></div>

              <div class="flex items-center gap-2">
                <Percent :size="17" class="shrink-0 opacity-60" />
                <input
                  v-model.number="discountValues[game.id]"
                  type="number"
                  min="0"
                  max="90"
                  step="1"
                  class="input input-bordered input-sm min-w-0 flex-1"
                  aria-label="Знижка у відсотках"
                />
                <button
                  class="btn btn-outline btn-sm"
                  :disabled="store.loading"
                  @click="changeDiscount(game)"
                >
                  Зберегти
                </button>
                <button
                  class="btn btn-error btn-outline btn-square btn-sm"
                  :disabled="store.loading"
                  :aria-label="`Видалити ${game.title}`"
                  @click="removeGame(game)"
                >
                  <Trash2 :size="16" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </template>

      <template v-else>
        <button
          class="btn btn-ghost mb-6"
          @click="store.selectedGame = null"
        >
          <ArrowLeft :size="18" />
          Назад до каталогу
        </button>

        <section class="overflow-hidden rounded-2xl bg-base-200 shadow-xl">
          <div class="relative h-56 bg-base-300 md:h-80">
            <img
              v-if="store.selectedGame.image_url"
              :src="store.selectedGame.image_url"
              :alt="store.selectedGame.title"
              class="h-full w-full object-cover"
            />
            <Gamepad2 v-else :size="80" class="mx-auto h-full opacity-30" />
            <div class="absolute inset-0 bg-gradient-to-t from-base-200 to-transparent"></div>
          </div>

          <div class="relative -mt-12 p-6 md:p-10">
            <span class="badge badge-primary mb-3">
              {{ store.selectedGame.genre }}
            </span>

            <h2 class="mb-2 text-4xl font-black">
              {{ store.selectedGame.title }}
            </h2>

            <p class="mb-5 opacity-60">
              Розробник: {{ store.selectedGame.developer }}
            </p>

            <p class="mb-6 max-w-3xl leading-relaxed">
              {{ store.selectedGame.description || 'Опис відсутній.' }}
            </p>

            <div class="flex flex-wrap items-center gap-4">
              <div>
                <p
                  v-if="store.selectedGame.discount > 0"
                  class="text-sm line-through opacity-50"
                >
                  {{ store.selectedGame.price.toFixed(2) }} ₴
                </p>
                <p class="text-3xl font-black text-success">
                  {{ priceWithDiscount(store.selectedGame) }} ₴
                </p>
              </div>

              <span
                v-if="store.selectedGame.discount > 0"
                class="badge badge-success"
              >
                -{{ store.selectedGame.discount }}%
              </span>

              <span
                class="badge gap-1"
                :class="ratingClass(store.selectedGame.rating_status)"
              >
                <Star :size="14" />
                {{ store.selectedGame.rating_status }}
              </span>
            </div>
          </div>
        </section>

        <section class="mt-10">
          <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-2xl font-bold">Відгуки гравців</h3>
              <p class="text-sm opacity-60">
                {{ store.selectedGame.review_count }} відгуків ·
                {{ store.selectedGame.positive_percentage }}% позитивних
              </p>
            </div>

            <button
              class="btn btn-primary"
              @click="showReviewModal = true"
            >
              <Plus :size="18" />
              Написати відгук
            </button>
          </div>

          <div v-if="!store.reviews.length" class="alert">
            <Star :size="20" />
            Поки немає відгуків. Будьте першими!
          </div>

          <div v-else class="grid gap-4">
            <div
              v-for="review in store.reviews"
              :key="review.id"
              class="rounded-xl border border-base-content/10 bg-base-200 p-5"
            >
              <div class="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p class="font-bold">{{ review.author }}</p>
                  <div class="mt-1 flex flex-wrap items-center gap-3 text-xs opacity-60">
                    <span>{{ formatDate(review.created_at) }}</span>
                    <span class="flex items-center gap-1">
                      <Clock3 :size="13" />
                      {{ review.hours_played }} год.
                    </span>
                  </div>
                </div>

                <div class="flex items-center gap-2">
                  <span
                    class="badge gap-1"
                    :class="review.is_recommended ? 'badge-success' : 'badge-error'"
                  >
                    <ThumbsUp v-if="review.is_recommended" :size="13" />
                    <ThumbsDown v-else :size="13" />
                    {{ review.is_recommended ? 'Рекомендую' : 'Не рекомендую' }}
                  </span>

                  <button
                    class="btn btn-ghost btn-square btn-sm text-error"
                    :disabled="store.loading"
                    aria-label="Видалити відгук"
                    @click="removeReview(review.id)"
                  >
                    <Trash2 :size="17" />
                  </button>
                </div>
              </div>

              <p class="whitespace-pre-wrap leading-relaxed">
                {{ review.text }}
              </p>
            </div>
          </div>
        </section>
      </template>
    </main>

    <div
      v-if="showGameModal"
      class="modal modal-open"
      role="dialog"
      aria-modal="true"
      aria-label="Додати гру"
    >
      <div class="modal-box max-w-xl">
        <div class="mb-5 flex items-center justify-between">
          <h3 class="text-2xl font-bold">Нова гра</h3>
          <button
            class="btn btn-ghost btn-square btn-sm"
            aria-label="Закрити"
            @click="showGameModal = false"
          >
            <X :size="20" />
          </button>
        </div>

        <form class="grid gap-4" @submit.prevent="addGame">
          <label class="form-control">
            <span class="label-text mb-1">Назва гри *</span>
            <input
              v-model="gameForm.title"
              class="input input-bordered w-full"
              required
              placeholder="Назва гри"
            />
          </label>

          <label class="form-control">
            <span class="label-text mb-1">Жанр *</span>
            <input
              v-model="gameForm.genre"
              class="input input-bordered w-full"
              required
              placeholder="Roguelike"
            />
          </label>

          <div class="grid grid-cols-2 gap-3">
            <label>
              <span class="label-text mb-1 block">Ціна, ₴ *</span>
              <input
                v-model.number="gameForm.price"
                type="number"
                min="0.01"
                step="0.01"
                required
                class="input input-bordered w-full"
              />
            </label>

            <label>
              <span class="label-text mb-1 block">Знижка, %</span>
              <input
                v-model.number="gameForm.discount"
                type="number"
                min="0"
                max="90"
                step="1"
                required
                class="input input-bordered w-full"
              />
            </label>
          </div>

          <label>
            <span class="label-text mb-1 block">Розробник</span>
            <input
              v-model="gameForm.developer"
              class="input input-bordered w-full"
              placeholder="Студія розробника"
            />
          </label>

          <label>
            <span class="label-text mb-1 block">URL обкладинки</span>
            <input
              v-model="gameForm.image_url"
              type="url"
              class="input input-bordered w-full"
              placeholder="https://..."
            />
          </label>

          <label>
            <span class="label-text mb-1 block">Опис</span>
            <textarea
              v-model="gameForm.description"
              class="textarea textarea-bordered w-full"
              rows="3"
            ></textarea>
          </label>

          <button
            type="submit"
            class="btn btn-primary mt-2"
            :disabled="store.loading"
          >
            <Plus :size="18" />
            Створити гру
          </button>
        </form>
      </div>

      <div class="modal-backdrop" @click="showGameModal = false"></div>
    </div>

    <div
      v-if="showReviewModal"
      class="modal modal-open"
      role="dialog"
      aria-modal="true"
      aria-label="Написати відгук"
    >
      <div class="modal-box">
        <div class="mb-5 flex items-center justify-between">
          <h3 class="text-2xl font-bold">Новий відгук</h3>
          <button
            class="btn btn-ghost btn-square btn-sm"
            aria-label="Закрити"
            @click="showReviewModal = false"
          >
            <X :size="20" />
          </button>
        </div>

        <form class="grid gap-4" @submit.prevent="addReview">
          <label>
            <span class="label-text mb-1 block">Ваш нікнейм *</span>
            <input
              v-model="reviewForm.author"
              class="input input-bordered w-full"
              required
            />
          </label>

          <div>
            <span class="label-text mb-2 block">Ваша оцінка</span>
            <div class="flex flex-wrap gap-3">
              <label class="flex cursor-pointer items-center gap-2">
                <input
                  v-model="reviewForm.is_recommended"
                  type="radio"
                  :value="true"
                  class="radio radio-success radio-sm"
                />
                <ThumbsUp :size="17" />
                Рекомендую
              </label>

              <label class="flex cursor-pointer items-center gap-2">
                <input
                  v-model="reviewForm.is_recommended"
                  type="radio"
                  :value="false"
                  class="radio radio-error radio-sm"
                />
                <ThumbsDown :size="17" />
                Не рекомендую
              </label>
            </div>
          </div>

          <label>
            <span class="label-text mb-1 block">Награно годин</span>
            <input
              v-model.number="reviewForm.hours_played"
              type="number"
              min="0"
              step="0.1"
              required
              class="input input-bordered w-full"
            />
          </label>

          <label>
            <span class="label-text mb-1 block">Текст відгуку *</span>
            <textarea
              v-model="reviewForm.text"
              class="textarea textarea-bordered w-full"
              rows="5"
              required
              placeholder="Поділіться враженнями від гри..."
            ></textarea>
          </label>

          <button
            type="submit"
            class="btn btn-primary"
            :disabled="store.loading"
          >
            <CheckCircle2 :size="18" />
            Опублікувати
          </button>
        </form>
      </div>

      <div class="modal-backdrop" @click="showReviewModal = false"></div>
    </div>

    <div v-if="toast" class="toast toast-end toast-bottom z-50">
      <div
        class="alert shadow-lg"
        :class="toastError ? 'alert-error' : 'alert-success'"
      >
        <AlertCircle v-if="toastError" :size="20" />
        <CheckCircle2 v-else :size="20" />
        <span>{{ toast }}</span>
      </div>
    </div>

    <div
      v-if="store.loading"
      class="pointer-events-none fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-xl bg-base-200 p-3 shadow-lg"
    >
      <LoaderCircle :size="18" class="animate-spin text-primary" />
      <span class="text-sm">Обробка...</span>
    </div>
  </div>
</template>
