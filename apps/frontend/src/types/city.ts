export interface City {
  id: string
  name: string
  country: string
  displayName?: string | null
  lat: number
  lon: number
}

export interface CityPlace {
  id?: string | null
  name: string
  displayName: string | null
  country: string
  lat: number
  lon: number
}
