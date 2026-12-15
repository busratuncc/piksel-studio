import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js'

const countryNames = new Intl.DisplayNames(['tr'], { type: 'region' })
const flagFor = (country: string) => String.fromCodePoint(...country.toUpperCase().split('').map(char => 127397 + char.charCodeAt(0)))

export const phoneCountries = getCountries().map((country: CountryCode) => ({
  iso: country,
  name: countryNames.of(country) || country,
  dialCode: `+${getCountryCallingCode(country)}`,
  flag: flagFor(country),
})).sort((a, b) => a.name.localeCompare(b.name, 'tr'))

export const defaultPhoneCountry = phoneCountries.find(country => country.iso === 'TR') || phoneCountries[0]
