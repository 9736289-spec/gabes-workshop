const express = require('express')
const cors = require('cors')
const fs = require('node:fs/promises')
const path = require('node:path')
const { randomUUID } = require('node:crypto')

const app = express()
const PORT = 3000

app.use(cors())
app.use(express.json())

const dataDir = path.join(__dirname, 'data')
const gamesFile = path.join(dataDir, 'games.json')
const reviewsFile = path.join(dataDir, 'reviews.json')

async function readData(file) {
  const content = await fs.readFile(file, 'utf8')
  return JSON.parse(content)
}

async function writeData(file, data) {
  await fs.writeFile(
    file,
    JSON.stringify(data, null, 2),
    'utf8',
  )
}

function validText(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function getRating(game, reviews) {
  const gameReviews = reviews.filter(
    (review) => review.game_id === game.id,
  )

  const review_count = gameReviews.length
  const positiveCount = gameReviews.filter(
    (review) => review.is_recommended,
  ).length

  const positive_percentage = review_count
    ? Math.round((positiveCount / review_count) * 100)
    : 0

  let rating_status = 'No Reviews'

  if (review_count > 0) {
    if (positive_percentage >= 95) {
      rating_status = 'Overwhelmingly Positive'
    } else if (positive_percentage >= 75) {
      rating_status = 'Positive'
    } else if (positive_percentage >= 40) {
      rating_status = 'Mixed'
    } else {
      rating_status = 'Negative'
    }
  }

  return {
    ...game,
    review_count,
    positive_percentage,
    rating_status,
  }
}

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

// GET /api/games — каталог ігор
app.get('/api/games', asyncRoute(async (req, res) => {
  const games = await readData(gamesFile)
  const reviews = await readData(reviewsFile)

  const genre = req.query.genre

  const filtered = genre
    ? games.filter(
        (game) =>
          game.genre.toLowerCase() ===
          String(genre).toLowerCase(),
      )
    : games

  res.json(filtered.map((game) => getRating(game, reviews)))
}))

// GET /api/games/:id — деталі гри
app.get('/api/games/:id', asyncRoute(async (req, res) => {
  const games = await readData(gamesFile)
  const reviews = await readData(reviewsFile)

  const game = games.find(
    (item) => item.id === req.params.id,
  )

  if (!game) {
    return res.status(404).json({
      message: 'Гру не знайдено',
    })
  }

  res.json(getRating(game, reviews))
}))

// POST /api/games — створення гри
app.post('/api/games', asyncRoute(async (req, res) => {
  const {
    title,
    genre,
    price,
    discount = 0,
    developer = '',
    image_url = '',
    description = '',
  } = req.body || {}

  if (
    !validText(title) ||
    !validText(genre) ||
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isInteger(discount) ||
    discount < 0 ||
    discount > 90 ||
    typeof developer !== 'string' ||
    typeof image_url !== 'string' ||
    typeof description !== 'string'
  ) {
    return res.status(400).json({
      message: 'Некоректні дані гри',
    })
  }

  const games = await readData(gamesFile)

  const game = {
    id: randomUUID(),
    title: title.trim(),
    genre: genre.trim(),
    price,
    discount,
    developer: developer.trim(),
    image_url: image_url.trim(),
    description: description.trim(),
  }

  games.push(game)
  await writeData(gamesFile, games)

  res.status(201).json(getRating(game, []))
}))

// PATCH /api/games/:id/discount — зміна знижки
app.patch('/api/games/:id/discount', asyncRoute(async (req, res) => {
  const { discount } = req.body || {}

  if (
    !Number.isInteger(discount) ||
    discount < 0 ||
    discount > 90
  ) {
    return res.status(400).json({
      message: 'Знижка має бути від 0 до 90%',
    })
  }

  const games = await readData(gamesFile)
  const index = games.findIndex(
    (game) => game.id === req.params.id,
  )

  if (index === -1) {
    return res.status(404).json({
      message: 'Гру не знайдено',
    })
  }

  games[index].discount = discount
  await writeData(gamesFile, games)

  const reviews = await readData(reviewsFile)
  res.json(getRating(games[index], reviews))
}))

// DELETE /api/games/:id — каскадне видалення
app.delete('/api/games/:id', asyncRoute(async (req, res) => {
  const games = await readData(gamesFile)

  const exists = games.some(
    (game) => game.id === req.params.id,
  )

  if (!exists) {
    return res.status(404).json({
      message: 'Гру не знайдено',
    })
  }

  const reviews = await readData(reviewsFile)

  await writeData(
    gamesFile,
    games.filter((game) => game.id !== req.params.id),
  )

  await writeData(
    reviewsFile,
    reviews.filter(
      (review) => review.game_id !== req.params.id,
    ),
  )

  res.json({
    message: 'Гру та пов’язані відгуки видалено',
  })
}))

// GET /api/games/:id/reviews — відгуки гри
app.get('/api/games/:id/reviews', asyncRoute(async (req, res) => {
  const games = await readData(gamesFile)

  if (!games.some((game) => game.id === req.params.id)) {
    return res.status(404).json({
      message: 'Гру не знайдено',
    })
  }

  const reviews = await readData(reviewsFile)

  res.json(
    reviews.filter(
      (review) => review.game_id === req.params.id,
    ),
  )
}))

// POST /api/games/:id/reviews — новий відгук
app.post('/api/games/:id/reviews', asyncRoute(async (req, res) => {
  const games = await readData(gamesFile)

  if (!games.some((game) => game.id === req.params.id)) {
    return res.status(404).json({
      message: 'Гру не знайдено',
    })
  }

  const {
    author,
    text,
    is_recommended,
    hours_played,
  } = req.body || {}

  if (
    !validText(author) ||
    !validText(text) ||
    typeof is_recommended !== 'boolean' ||
    typeof hours_played !== 'number' ||
    !Number.isFinite(hours_played) ||
    hours_played < 0
  ) {
    return res.status(400).json({
      message: 'Некоректні дані відгуку',
    })
  }

  const reviews = await readData(reviewsFile)

  const review = {
    id: randomUUID(),
    game_id: req.params.id,
    author: author.trim(),
    is_recommended,
    hours_played,
    text: text.trim(),
    created_at: new Date().toISOString(),
  }

  reviews.push(review)
  await writeData(reviewsFile, reviews)

  res.status(201).json(review)
}))

// DELETE /api/reviews/:review_id — видалення відгуку
app.delete('/api/reviews/:review_id', asyncRoute(async (req, res) => {
  const reviews = await readData(reviewsFile)

  const exists = reviews.some(
    (review) => review.id === req.params.review_id,
  )

  if (!exists) {
    return res.status(404).json({
      message: 'Відгук не знайдено',
    })
  }

  await writeData(
    reviewsFile,
    reviews.filter(
      (review) => review.id !== req.params.review_id,
    ),
  )

  res.json({ message: 'Відгук видалено' })
}))

app.use((req, res) => {
  res.status(404).json({
    message: 'Маршрут не знайдено',
  })
})

app.use((error, req, res, next) => {
  console.error(error)

  res.status(500).json({
    message: 'Внутрішня помилка сервера',
  })
})

app.listen(PORT, () => {
  console.log(`Сервер запущено: http://localhost:${PORT}`)
})
