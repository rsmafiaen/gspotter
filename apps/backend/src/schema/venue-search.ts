import { Prisma, prisma } from '@t09-project-2/db'
import type { GlassSize } from '@t09-project-2/db'
import { GraphQLError } from 'graphql'

type SearchVenueRow = {
  id: string
  distance_km: number | null
  average_rating: number | null
  review_count: number
  price_sighting_id: string | null
  total_count?: number
}

type VenueFilters = {
  term: string | null
  cityId: string | null
  lat: number | null
  lon: number | null
  maxDistanceKm: number | null
  minPrice: number | null
  maxPrice: number | null
  sizes: GlassSize[]
  minRating: number | null
}

type VenueQueryOptions = {
  orderByDistance?: boolean
  limit?: number | null
  cursor?: string | null
  withTotalCount?: boolean
}

/**
 * A cursor is the id of the last venue on the previous page. We look up that
 * venue to recover its sort key, then continue after the `(sort key, id)` pair
 * in Postgres. This keeps the existing default name ordering intact and gives
 * venues with equal names a deterministic order.
 */
async function findCursorVenue(cursor: string) {
  const venue = await prisma.venue.findUnique({
    where: { id: cursor },
    select: { id: true, name: true, lat: true, lon: true },
  })

  if (!venue) {
    throw new GraphQLError('Venue cursor does not exist', {
      extensions: { code: 'BAD_USER_INPUT' },
    })
  }

  return venue
}

/**
 * Applies every venue filter in Postgres so the client never has to download
 * and filter the full data set. Price filters look at the latest regular
 * (unrestricted) sighting for each serving size, which is also the price the
 * result cards display.
 */
export async function findFilteredVenues(
  filters: VenueFilters,
  options: VenueQueryOptions = {},
) {
  const sizes = [...new Set(filters.sizes)]
  const minPrice =
    filters.minPrice != null && filters.minPrice >= 0 ? filters.minPrice : null
  const maxPrice =
    filters.maxPrice != null && filters.maxPrice >= 0 ? filters.maxPrice : null
  const minRating =
    filters.minRating == null
      ? null
      : Math.min(5, Math.max(0, filters.minRating))

  const hasPriceFilter =
    sizes.length > 0 || minPrice != null || maxPrice != null

  const conditions: Prisma.Sql[] = []

  if (filters.term) {
    const contains = `%${filters.term}%`

    conditions.push(
      Prisma.sql`(v.name ILIKE ${contains} OR v.address ILIKE ${contains})`,
    )
  }

  if (filters.cityId) {
    conditions.push(Prisma.sql`v.city_id = ${filters.cityId}::uuid`)
  }

  if (
    filters.lat != null &&
    filters.lon != null &&
    filters.maxDistanceKm != null
  ) {
    const maxDistanceMeters = Math.max(0, filters.maxDistanceKm) * 1000

    conditions.push(
      Prisma.sql`haversine_distance(${filters.lat}::double precision, ${filters.lon}::double precision, v.lat, v.lon) <= ${maxDistanceMeters}::double precision`,
    )
  }

  if (minRating != null) {
    conditions.push(Prisma.sql`ratings.average_rating >= ${minRating}`)
  }

  const priceConditions: Prisma.Sql[] = []

  if (sizes.length > 0) {
    priceConditions.push(Prisma.sql`lp.size::text IN (${Prisma.join(sizes)})`)
  }

  if (minPrice != null) {
    priceConditions.push(Prisma.sql`lp.price >= ${minPrice}`)
  }

  if (maxPrice != null) {
    priceConditions.push(Prisma.sql`lp.price <= ${maxPrice}`)
  }

  if (hasPriceFilter) {
    conditions.push(Prisma.sql`matching_prices.id IS NOT NULL`)
  }

  const matchingPriceWhere =
    priceConditions.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(priceConditions, ' AND ')}`
      : Prisma.empty

  const orderByDistance =
    options.orderByDistance === true &&
    filters.lat != null &&
    filters.lon != null

  const distanceExpression =
    filters.lat != null && filters.lon != null
      ? Prisma.sql`haversine_distance(${filters.lat}::double precision, ${filters.lon}::double precision, v.lat, v.lon) / 1000`
      : Prisma.sql`NULL::double precision`

  if (options.cursor) {
    const cursorVenue = await findCursorVenue(options.cursor)

    conditions.push(
      orderByDistance && filters.lat != null && filters.lon != null
        ? Prisma.sql`(${distanceExpression}, v.name, v.id) > (
            haversine_distance(${filters.lat}::double precision, ${filters.lon}::double precision, ${cursorVenue.lat}, ${cursorVenue.lon}) / 1000,
            ${cursorVenue.name},
            ${cursorVenue.id}::uuid
          )`
        : Prisma.sql`(v.name, v.id) > (${cursorVenue.name}, ${cursorVenue.id}::uuid)`,
    )
  }

  const orderBy = orderByDistance
    ? Prisma.sql`distance_km ASC, v.name ASC, v.id ASC`
    : Prisma.sql`v.name ASC, v.id ASC`
  const limit = options.limit == null ? null : Math.max(0, options.limit)

  return prisma.$queryRaw<SearchVenueRow[]>(Prisma.sql`
    WITH latest_regular_prices AS (
      SELECT DISTINCT ON (ps.venue_id, ps.size, ps.size_ml)
        ps.id,
        ps.venue_id,
        ps.size,
        ps.size_ml,
        ps.price,
        ps.time_sighted
      FROM price_sighting ps
      WHERE cardinality(ps.limitation) = 0
      ORDER BY ps.venue_id, ps.size, ps.size_ml, ps.time_sighted DESC
    ),
    matching_prices AS (
      SELECT DISTINCT ON (lp.venue_id)
        lp.venue_id,
        lp.id
      FROM latest_regular_prices lp
      ${matchingPriceWhere}
      ORDER BY lp.venue_id, lp.time_sighted DESC
    ),
    ratings AS (
      SELECT
        r.venue_id,
        AVG(r.rating)::double precision AS average_rating,
        COUNT(*)::integer AS review_count
      FROM review r
      GROUP BY r.venue_id
    )
    SELECT
      v.id,
      ${distanceExpression} AS distance_km,
      ratings.average_rating,
      COALESCE(ratings.review_count, 0) AS review_count,
      matching_prices.id AS price_sighting_id
      ${
        options.withTotalCount
          ? Prisma.sql`, COUNT(*) OVER ()::integer AS total_count`
          : Prisma.empty
      }
    FROM venue v
    LEFT JOIN ratings ON ratings.venue_id = v.id
    LEFT JOIN matching_prices ON matching_prices.venue_id = v.id
    ${
      conditions.length > 0
        ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`
        : Prisma.empty
    }
    ORDER BY ${orderBy}
    LIMIT ${limit}::integer
  `)
}

/** Counts the same filtered set the venue query would return. */
export async function countFilteredVenues(filters: VenueFilters) {
  const rows = await findFilteredVenues(filters, {
    limit: 1,
    withTotalCount: true,
  })

  return rows.at(0)?.total_count ?? 0
}
