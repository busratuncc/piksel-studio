import { describe, expect, it } from 'vitest'
import { isValidEmail, validateRegistration, type RegistrationValidationInput } from './validation'

const validRegistration: RegistrationValidationInput = {firstName:'Büşra',lastName:'Tunç',email:'busra@example.com',phoneValid:true,password:'Strong123!',confirmation:'Strong123!',termsAccepted:true,privacyAccepted:true,emailAlreadyExists:false}

describe('registration validation',()=>{
  it('accepts a valid email and complete registration',()=>{
    expect(isValidEmail('  busra@example.com ')).toBe(true)
    expect(validateRegistration(validRegistration)).toBeNull()
  })

  it.each([
    [{firstName:'B',lastName:'Tunç'},'Ad ve soyad en az 2 karakter olmalı.'],
    [{email:'invalid'},'Geçerli bir e-posta adresi yaz.'],
    [{phoneValid:false},'Bu ülke kodu için geçerli bir telefon numarası gir.'],
    [{password:'short'},'Parolan en az 8 karakter olmalı.'],
    [{confirmation:'Different123!'},'Parola tekrarı eşleşmiyor.'],
    [{termsAccepted:false},'Devam etmek için kullanım koşullarını ve gizlilik metnini onaylamalısın.'],
    [{privacyAccepted:false},'Devam etmek için kullanım koşullarını ve gizlilik metnini onaylamalısın.'],
    [{emailAlreadyExists:true},'Bu e-posta adresiyle bir demo hesabı zaten bulunuyor. Giriş yapmayı deneyebilirsin.'],
  ] as Array<[Partial<RegistrationValidationInput>,string]>)('rejects invalid registration input', (overrides, message)=>{
    expect(validateRegistration({...validRegistration,...overrides})).toBe(message)
  })
})
