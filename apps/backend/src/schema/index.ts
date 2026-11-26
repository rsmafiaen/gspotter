import { builder } from '../builder.js'

// Importing these modules registers their GraphQL types and fields on the
// shared Pothos builder. Order matters for shared refs and inputs.
import './shared/enums.js'
import './shared/inputs.js'

import './types/opening-hours.js'
import './types/price-sighting.js'
import './types/review.js'
import './types/city.js'
import './types/venue.js'
import './types/search-result.js'

import './queries/venues.js'
import './queries/cities.js'
import './queries/search.js'

import './mutations/venues.js'
import './mutations/cities.js'
import './mutations/reviews.js'
import './mutations/price-sightings.js'

builder.queryType({})
builder.mutationType({})
