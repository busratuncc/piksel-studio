const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const isValidEmail = (email: string) => emailPattern.test(email.trim())

export type RegistrationValidationInput = {
  firstName: string
  lastName: string
  email: string
  phoneValid: boolean
  password: string
  confirmation: string
  termsAccepted: boolean
  privacyAccepted: boolean
  emailAlreadyExists: boolean
}

export function validateRegistration(input: RegistrationValidationInput): string | null {
  if(input.firstName.trim().length<2||input.lastName.trim().length<2)return 'Ad ve soyad en az 2 karakter olmalı.'
  if(!isValidEmail(input.email))return 'Geçerli bir e-posta adresi yaz.'
  if(!input.phoneValid)return 'Bu ülke kodu için geçerli bir telefon numarası gir.'
  if(input.password.length<8)return 'Parolan en az 8 karakter olmalı.'
  if(input.password!==input.confirmation)return 'Parola tekrarı eşleşmiyor.'
  if(!input.termsAccepted||!input.privacyAccepted)return 'Devam etmek için kullanım koşullarını ve gizlilik metnini onaylamalısın.'
  if(input.emailAlreadyExists)return 'Bu e-posta adresiyle bir demo hesabı zaten bulunuyor. Giriş yapmayı deneyebilirsin.'
  return null
}
