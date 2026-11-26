import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useId, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { CountryLabel } from '#/components/CountryLabel'
import { FormField, inputClassName } from '#/components/ui/FormField'
import { CITY_COMBINED_SEARCH, CREATE_CITY } from '#/graphql/cities'
import type { CitySearchResponse } from '#/graphql/cities'
import { graphqlFetch } from '#/graphql/client'
import { useDebounce } from '#/lib/use-debounce'
import type { City, CityPlace } from '#/types/city'

const DEBOUNCE_MS = 1000

interface CitySearchInputProps {
  value: City | null
  onChange: (city: City | null) => void
  label?: string
  /** Admin token used to save cities found outside the local database. */
  createCityToken?: string
}

function toExistingCity(place: CityPlace): City | null {
  if (!place.id) return null

  return {
    id: place.id,
    name: place.name,
    displayName: place.displayName,
    country: place.country,
    lat: place.lat,
    lon: place.lon,
  }
}

export function CitySearchInput({
  value,
  onChange,
  label = 'City',
  createCityToken,
}: CitySearchInputProps) {
  const inputId = useId()
  const listId = useId()

  const [term, setTerm] = useState('')
  const debouncedTerm = useDebounce(term.trim(), DEBOUNCE_MS)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [cityError, setCityError] = useState<string | null>(null)

  const queryClient = useQueryClient()

  useEffect(() => {
    if (value) {
      setTerm(value.name)
      setOpen(false)
    } else {
      setTerm('')
    }
    setCityError(null)
  }, [value])

  const { data, isFetching, isError, isPlaceholderData } = useQuery({
    queryKey: ['citySearch', debouncedTerm],
    queryFn: () =>
      graphqlFetch<CitySearchResponse>(
        CITY_COMBINED_SEARCH,
        { name: debouncedTerm },
        createCityToken,
      ),
    enabled: value === null && debouncedTerm.length > 0,
    placeholderData: keepPreviousData,
    retry: 1,
  })

  const { mutateAsync: createCity, isPending: isCreatingCity } = useMutation({
    mutationFn: (place: CityPlace) =>
      graphqlFetch<{ createCity: City }>(
        CREATE_CITY,
        {
          input: {
            name: place.name,
            displayName: place.displayName,
            country: place.country,
            lat: place.lat,
            lon: place.lon,
          },
        },
        createCityToken,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['search'] })
      void queryClient.invalidateQueries({ queryKey: ['citySearch'] })
    },
  })

  const waitingForDebounce = term.trim() !== debouncedTerm
  // Results from the previous term are hidden while the new one loads.
  const suggestions = isPlaceholderData ? [] : (data?.citySearch ?? [])
  const hasSuggestions = suggestions.length > 0
  const isSearching = waitingForDebounce || isFetching
  const searchFailed = !hasSuggestions && isError

  const activeSuggestion =
    activeIndex >= 0 && activeIndex < suggestions.length
      ? suggestions[activeIndex]
      : undefined

  function select(city: City) {
    onChange(city)
    setTerm(city.name)
    setOpen(false)
    setActiveIndex(-1)
    setCityError(null)
  }

  async function selectPlace(place: CityPlace) {
    if (isCreatingCity) return

    setCityError(null)

    try {
      const { createCity: createdCity } = await createCity(place)
      select(createdCity)
    } catch (error) {
      setCityError(
        error instanceof Error
          ? error.message
          : 'Could not add the city. Please try again.',
      )
    }
  }

  function choose(place: CityPlace) {
    if (isCreatingCity) return

    const existingCity = toExistingCity(place)

    if (existingCity) {
      select(existingCity)
      return
    }

    void selectPlace(place)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => Math.min(index + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, -1))
    } else if (event.key === 'Enter') {
      const suggestion = activeSuggestion ?? suggestions.at(0)

      if (suggestion) {
        event.preventDefault()
        choose(suggestion)
      }
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
    }
  }

  if (value) {
    return (
      <div className="grid gap-1.5">
        <span className="text-sm font-bold">{label}</span>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-(--chip-bg) px-3 py-2 text-sm">
          <span>
            <span className="block font-semibold">{value.name}</span>
            <CountryLabel
              country={value.country}
              className="block text-xs text-(--sea-ink-soft)"
            />
            {value.displayName && value.displayName !== value.name && (
              <span className="block text-xs text-(--sea-ink-soft)">
                {value.displayName}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              onChange(null)
              setTerm('')
              setCityError(null)
            }}
            className="rounded-lg px-2 py-0.5 text-xs font-bold text-(--sea-ink-soft) hover:bg-(--link-bg-hover) hover:text-(--sea-ink) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lagoon-deep)"
          >
            Change
          </button>
        </div>
      </div>
    )
  }

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      hint="Search for a city and click a result or press Enter. Cities outside the list are added automatically."
    >
      <div className="relative">
        <input
          id={inputId}
          type="search"
          value={term}
          onChange={(event) => {
            setTerm(event.target.value)
            setOpen(true)
            setActiveIndex(-1)
            setCityError(null)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeyDown}
          placeholder="e.g. Trondheim or Paris"
          autoComplete="off"
          role="combobox"
          aria-controls={listId}
          aria-expanded={open && term.trim().length > 0}
          aria-autocomplete="list"
          aria-busy={isCreatingCity}
          aria-activedescendant={
            activeSuggestion ? `${listId}-option-${activeIndex}` : undefined
          }
          className={inputClassName}
        />

        {open && term.trim().length > 0 && (
          <ul
            id={listId}
            role="listbox"
            className="absolute top-full right-0 left-0 z-10 mt-1 max-h-56 overflow-y-auto rounded-xl bg-(--surface-strong) p-1 shadow-lg"
          >
            {searchFailed && (
              <li className="px-2 py-1.5 text-sm text-(--sea-ink-soft)">
                City search is unavailable right now.
              </li>
            )}

            {!searchFailed &&
              !hasSuggestions &&
              (isSearching || isCreatingCity) && (
                <li className="px-2 py-1.5 text-sm text-(--sea-ink-soft)">
                  {isCreatingCity ? 'Adding city…' : 'Searching…'}
                </li>
              )}

            {!searchFailed &&
              !isSearching &&
              !isCreatingCity &&
              !hasSuggestions && (
                <li className="px-2 py-1.5 text-sm text-(--sea-ink-soft)">
                  No cities match “{debouncedTerm}”.
                </li>
              )}

            {!searchFailed &&
              suggestions.map((suggestion, index) => (
                <li
                  key={
                    suggestion.id ??
                    `place-${index}-${suggestion.lat}-${suggestion.lon}`
                  }
                  id={`${listId}-option-${index}`}
                  role="option"
                  aria-selected={activeIndex === index}
                >
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(suggestion)}
                    onMouseEnter={() => setActiveIndex(index)}
                    disabled={isCreatingCity}
                    className={`w-full rounded-lg px-2 py-1.5 text-left text-sm text-(--sea-ink) hover:bg-(--chip-bg) disabled:opacity-60 ${
                      activeIndex === index ? 'bg-(--chip-bg)' : ''
                    }`}
                  >
                    <span className="block">{suggestion.name}</span>
                    <CountryLabel
                      country={suggestion.country}
                      className="block text-xs text-(--sea-ink-soft)"
                    />
                    {suggestion.displayName &&
                      suggestion.displayName !== suggestion.name && (
                        <span className="block text-xs text-(--sea-ink-soft)">
                          {suggestion.displayName}
                        </span>
                      )}
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>

      {cityError && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-semibold text-(--sea-ink)"
        >
          {cityError}
        </p>
      )}
    </FormField>
  )
}
