import { PASSWORD_MIN } from './auth'
import { FORM_TITLE_MAX } from './forms'
import { DEFAULT_LOCALE, intlLocale, type Locale } from './locales'

/**
 * The messages both sides share: answer checks, publish problems, logic
 * warnings, field errors and API errors. Checks return a key (plus values), never a sentence,
 * so the browser and the API can each show it in the reader's language.
 */

const en = {
  answer: {
    text: 'Type your answer as text.',
    tooLong: 'Keep it under {{max}} characters.',
    number: 'Enter a number.',
    wholeNumber: 'Enter a whole number.',
    min: 'Enter {{min}} or more.',
    max: 'Enter {{max}} or less.',
    date: 'Pick a date.',
    realDate: 'Pick a real date.',
    required: 'This question needs an answer.',
    email: 'Enter an email like name@example.com.',
    pickOne: 'Pick one option.',
    pickOneOf: 'Pick one of the options.',
    pickFrom: 'Pick from the options.',
    pickOnce: 'Pick each option once.',
    otherTooLong: 'Keep “Other” under 500 characters.',
    atLeast: 'Choose at least {{count}}.',
    atMost: 'Choose at most {{count}}.',
    score: 'Pick a score from {{min}} to {{max}}.',
    yesNo: 'Pick yes or no.',
    unknownQuestion: 'This question is not in the form.',
  },
  publish: {
    noQuestions: 'Add at least one question.',
    ruleOn: 'A logic rule on question {{n}}: {{problem}}',
    rule: 'A logic rule: {{problem}}',
    noTitle: 'Question {{n}} needs a title.',
    emptyOption: 'Question {{n}} has an empty option.',
    sameOption: 'Question {{n}} has the same option twice.',
  },
  logic: {
    questionDeleted: 'Its question was deleted.',
    typeChanged: 'The question’s type changed. Pick the condition again.',
    optionDeleted: 'Pick an option (the one it used was deleted).',
    noValue: 'Fill in the value.',
    targetDeleted: 'The question it jumps to was deleted.',
    backwards: 'It jumps backwards. Pick a later question.',
    skipsNothingEnd: 'This rule skips nothing: the form ends after this question anyway.',
    skipsNothing:
      'This rule skips nothing: question {{n}} comes right after anyway. Did questions move? Pick where it should jump.',
  },
  theme: {
    hex: 'Use a color like #1a2b3c.',
    textContrast: 'The text is hard to read on this background. Make one lighter or darker.',
    accentContrast: 'The accent color is hard to see on this background.',
    buttonContrast: 'Button text is hard to read on the accent color.',
  },
  fields: {
    email: 'Enter an email like name@example.com.',
    nameRequired: 'Tell us your name.',
    nameTooLong: 'Keep your name under 80 characters.',
    passwordShort: `Use at least ${PASSWORD_MIN} characters.`,
    passwordLong: 'That password is too long.',
    passwordRequired: 'Enter your password.',
    titleRequired: 'Give the form a title.',
    titleTooLong: `Keep the title under ${FORM_TITLE_MAX} characters.`,
    invalidId: 'Invalid id.',
    duplicateId: 'Duplicate id.',
    maxBelowMin: 'Max must be at least min.',
    nothingToChange: 'Send at least one field to change.',
    draftNeedsRevision: 'Send draftContent and baseRevision together.',
  },
  errors: {
    invalidFields: 'Some fields are not valid.',
    notFound: 'Not found',
    sendJson: 'Send JSON.',
    badJson: 'The request body is not valid JSON.',
    server: 'Something went wrong. Try again.',
    emailTaken: 'An account with this email already exists.',
    emailTakenField: 'An account with this email already exists. Log in instead.',
    wrongLogin: 'Email or password is wrong.',
    loginRequired: 'Log in to continue.',
    demoNoDelete: 'Demo accounts delete themselves after 24 hours.',
    wrongPassword: 'That password is wrong.',
    tooManyAttempts: 'Too many attempts. Wait a few minutes and try again.',
    tooManyDemos: 'Too many demo accounts from your network. Try again later.',
    unknownTemplate: 'That template doesn’t exist.',
    unknownTemplateField: 'Unknown template.',
    changedElsewhere:
      'This form was changed somewhere else (another tab?). Reload to get the latest version.',
    draftUnreadable: 'This draft can’t be published. Reload the builder.',
    fixBeforePublish: 'Fix these before publishing.',
    publishing: 'This form is already being published. Try again in a moment.',
    closed: 'This form isn’t accepting responses right now.',
    formUpdated: 'This form was just updated. Reload the page to get the new version.',
    alreadySent: 'These answers were already sent.',
    answersInvalid: 'Some answers need another look.',
  },
  /** Answers as text: the responses table, the response detail and the CSV. */
  answers: {
    other: 'Other',
    otherText: 'Other: {{text}}',
    yes: 'Yes',
    no: 'No',
    deletedOption: '(deleted option)',
  },
  /** Names the API gives new forms. */
  forms: {
    untitled: 'Untitled form',
    copyOf: 'Copy of {{title}}',
  },
  csv: {
    submittedAt: 'Submitted at (UTC)',
    version: 'Version',
    device: 'Device',
    removed: '{{title}} (removed)',
  },
}

/** Same keys as English, any text. A missing Turkish message is a type error. */
type Catalog<T> = { [K in keyof T]: T[K] extends string ? string : Catalog<T[K]> }
export type Messages = Catalog<typeof en>

const tr: Messages = {
  answer: {
    text: 'Cevabını yazı olarak gir.',
    tooLong: '{{max}} karakterden kısa tut.',
    number: 'Bir sayı gir.',
    wholeNumber: 'Tam sayı gir.',
    min: '{{min}} ya da daha büyük bir sayı gir.',
    max: '{{max}} ya da daha küçük bir sayı gir.',
    date: 'Bir tarih seç.',
    realDate: 'Geçerli bir tarih seç.',
    required: 'Bu soru cevap bekliyor.',
    email: 'ad@ornek.com gibi bir e-posta gir.',
    pickOne: 'Bir seçenek seç.',
    pickOneOf: 'Seçeneklerden birini seç.',
    pickFrom: 'Seçeneklerden seç.',
    pickOnce: 'Her seçeneği bir kez seç.',
    otherTooLong: '“Diğer” cevabını 500 karakterden kısa tut.',
    atLeast: 'En az {{count}} tane seç.',
    atMost: 'En fazla {{count}} tane seç.',
    score: '{{min}} ile {{max}} arasında bir puan seç.',
    yesNo: 'Evet ya da hayır seç.',
    unknownQuestion: 'Bu soru formda yok.',
  },
  publish: {
    noQuestions: 'En az bir soru ekle.',
    ruleOn: '{{n}}. sorudaki bir mantık kuralı: {{problem}}',
    rule: 'Bir mantık kuralı: {{problem}}',
    noTitle: '{{n}}. sorunun başlığı yok.',
    emptyOption: '{{n}}. soruda boş bir seçenek var.',
    sameOption: '{{n}}. soruda aynı seçenek iki kez var.',
  },
  logic: {
    questionDeleted: 'Bağlı olduğu soru silindi.',
    typeChanged: 'Sorunun türü değişti. Koşulu yeniden seç.',
    optionDeleted: 'Bir seçenek seç (kullandığı seçenek silindi).',
    noValue: 'Değeri doldur.',
    targetDeleted: 'Atladığı soru silindi.',
    backwards: 'Geriye atlıyor. Daha sonraki bir soru seç.',
    skipsNothingEnd: 'Bu kural hiçbir şeyi atlamıyor: form bu sorudan sonra zaten bitiyor.',
    skipsNothing:
      'Bu kural hiçbir şeyi atlamıyor: {{n}}. soru zaten hemen sonra geliyor. Sorular yer mi değiştirdi? Nereye atlaması gerektiğini seç.',
  },
  theme: {
    hex: '#1a2b3c gibi bir renk kullan.',
    textContrast: 'Yazı bu arka planda zor okunuyor. Birini daha açık ya da daha koyu yap.',
    accentContrast: 'Vurgu rengi bu arka planda zor görünüyor.',
    buttonContrast: 'Buton yazısı vurgu renginin üstünde zor okunuyor.',
  },
  fields: {
    email: 'ad@ornek.com gibi bir e-posta gir.',
    nameRequired: 'Adını yaz.',
    nameTooLong: 'Adını 80 karakterden kısa tut.',
    passwordShort: `En az ${PASSWORD_MIN} karakter kullan.`,
    passwordLong: 'Bu şifre çok uzun.',
    passwordRequired: 'Şifreni gir.',
    titleRequired: 'Forma bir başlık ver.',
    titleTooLong: `Başlığı ${FORM_TITLE_MAX} karakterden kısa tut.`,
    invalidId: 'Geçersiz kimlik.',
    duplicateId: 'Aynı kimlik iki kez var.',
    maxBelowMin: 'En büyük değer en küçükten az olamaz.',
    nothingToChange: 'Değiştirilecek en az bir alan gönder.',
    draftNeedsRevision: 'draftContent ve baseRevision birlikte gönderilmeli.',
  },
  errors: {
    invalidFields: 'Bazı alanlar geçerli değil.',
    notFound: 'Bulunamadı',
    sendJson: 'JSON gönder.',
    badJson: 'İstek gövdesi geçerli bir JSON değil.',
    server: 'Bir şeyler ters gitti. Tekrar dene.',
    emailTaken: 'Bu e-postayla bir hesap zaten var.',
    emailTakenField: 'Bu e-postayla bir hesap zaten var. Onun yerine giriş yap.',
    wrongLogin: 'E-posta ya da şifre yanlış.',
    loginRequired: 'Devam etmek için giriş yap.',
    demoNoDelete: 'Demo hesaplar 24 saat sonra kendiliğinden silinir.',
    wrongPassword: 'Şifre yanlış.',
    tooManyAttempts: 'Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar dene.',
    tooManyDemos: 'Ağından çok fazla demo hesap açıldı. Daha sonra tekrar dene.',
    unknownTemplate: 'Böyle bir şablon yok.',
    unknownTemplateField: 'Bilinmeyen şablon.',
    changedElsewhere:
      'Bu form başka bir yerde değişti (başka bir sekmede mi?). En son hâlini almak için sayfayı yenile.',
    draftUnreadable: 'Bu taslak yayınlanamıyor. Düzenleyiciyi yenile.',
    fixBeforePublish: 'Yayınlamadan önce bunları düzelt.',
    publishing: 'Bu form şu anda yayınlanıyor. Birazdan tekrar dene.',
    closed: 'Bu form şu anda cevap kabul etmiyor.',
    formUpdated: 'Bu form az önce güncellendi. Yeni hâlini almak için sayfayı yenile.',
    alreadySent: 'Bu cevaplar zaten gönderildi.',
    answersInvalid: 'Bazı cevaplara bir daha bakmak gerekiyor.',
  },
  answers: {
    other: 'Diğer',
    otherText: 'Diğer: {{text}}',
    yes: 'Evet',
    no: 'Hayır',
    deletedOption: '(silinmiş seçenek)',
  },
  forms: {
    untitled: 'Adsız form',
    copyOf: '{{title}} (kopya)',
  },
  csv: {
    submittedAt: 'Gönderilme zamanı (UTC)',
    version: 'Sürüm',
    device: 'Cihaz',
    removed: '{{title}} (kaldırıldı)',
  },
}

const es: Messages = {
  answer: {
    text: 'Escribe tu respuesta como texto.',
    tooLong: 'Usa menos de {{max}} caracteres.',
    number: 'Escribe un número.',
    wholeNumber: 'Escribe un número entero.',
    min: 'Escribe {{min}} o más.',
    max: 'Escribe {{max}} o menos.',
    date: 'Elige una fecha.',
    realDate: 'Elige una fecha válida.',
    required: 'Esta pregunta necesita una respuesta.',
    email: 'Escribe un correo como nombre@ejemplo.com.',
    pickOne: 'Elige una opción.',
    pickOneOf: 'Elige una de las opciones.',
    pickFrom: 'Elige entre las opciones.',
    pickOnce: 'Elige cada opción una sola vez.',
    otherTooLong: 'Usa menos de 500 caracteres en “Otra”.',
    atLeast: 'Elige al menos {{count}}.',
    atMost: 'Elige como máximo {{count}}.',
    score: 'Elige una puntuación del {{min}} al {{max}}.',
    yesNo: 'Elige sí o no.',
    unknownQuestion: 'Esta pregunta no está en el formulario.',
  },
  publish: {
    noQuestions: 'Añade al menos una pregunta.',
    ruleOn: 'Una regla lógica de la pregunta {{n}}: {{problem}}',
    rule: 'Una regla lógica: {{problem}}',
    noTitle: 'La pregunta {{n}} necesita un título.',
    emptyOption: 'La pregunta {{n}} tiene una opción vacía.',
    sameOption: 'La pregunta {{n}} tiene la misma opción dos veces.',
  },
  logic: {
    questionDeleted: 'Su pregunta se eliminó.',
    typeChanged: 'El tipo de la pregunta cambió. Vuelve a elegir la condición.',
    optionDeleted: 'Elige una opción (la que usaba se eliminó).',
    noValue: 'Rellena el valor.',
    targetDeleted: 'La pregunta a la que salta se eliminó.',
    backwards: 'Salta hacia atrás. Elige una pregunta posterior.',
    skipsNothingEnd:
      'Esta regla no se salta nada: el formulario termina después de esta pregunta de todos modos.',
    skipsNothing:
      'Esta regla no se salta nada: la pregunta {{n}} va justo después de todos modos. ¿Se movieron las preguntas? Elige adónde debe saltar.',
  },
  theme: {
    hex: 'Usa un color como #1a2b3c.',
    textContrast: 'El texto se lee mal sobre este fondo. Aclara u oscurece uno de los dos.',
    accentContrast: 'El color de acento se ve mal sobre este fondo.',
    buttonContrast: 'El texto de los botones se lee mal sobre el color de acento.',
  },
  fields: {
    email: 'Escribe un correo como nombre@ejemplo.com.',
    nameRequired: 'Dinos tu nombre.',
    nameTooLong: 'Usa menos de 80 caracteres en tu nombre.',
    passwordShort: `Usa al menos ${PASSWORD_MIN} caracteres.`,
    passwordLong: 'Esa contraseña es demasiado larga.',
    passwordRequired: 'Escribe tu contraseña.',
    titleRequired: 'Ponle un título al formulario.',
    titleTooLong: `Usa menos de ${FORM_TITLE_MAX} caracteres en el título.`,
    invalidId: 'Id no válido.',
    duplicateId: 'Id duplicado.',
    maxBelowMin: 'El máximo debe ser al menos el mínimo.',
    nothingToChange: 'Envía al menos un campo para cambiar.',
    draftNeedsRevision: 'Envía draftContent y baseRevision juntos.',
  },
  errors: {
    invalidFields: 'Algunos campos no son válidos.',
    notFound: 'No encontrado',
    sendJson: 'Envía JSON.',
    badJson: 'El cuerpo de la petición no es JSON válido.',
    server: 'Algo salió mal. Inténtalo de nuevo.',
    emailTaken: 'Ya existe una cuenta con este correo.',
    emailTakenField: 'Ya existe una cuenta con este correo. Inicia sesión.',
    wrongLogin: 'El correo o la contraseña no son correctos.',
    loginRequired: 'Inicia sesión para continuar.',
    demoNoDelete: 'Las cuentas de demostración se eliminan solas a las 24 horas.',
    wrongPassword: 'Esa contraseña no es correcta.',
    tooManyAttempts: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
    tooManyDemos: 'Demasiadas cuentas de demostración desde tu red. Inténtalo más tarde.',
    unknownTemplate: 'Esa plantilla no existe.',
    unknownTemplateField: 'Plantilla desconocida.',
    changedElsewhere:
      'Este formulario se cambió en otro lugar (¿otra pestaña?). Recarga para ver la última versión.',
    draftUnreadable: 'Este borrador no se puede publicar. Recarga el editor.',
    fixBeforePublish: 'Corrige esto antes de publicar.',
    publishing: 'Este formulario ya se está publicando. Inténtalo de nuevo en un momento.',
    closed: 'Este formulario no acepta respuestas en este momento.',
    formUpdated:
      'Este formulario se acaba de actualizar. Recarga la página para ver la nueva versión.',
    alreadySent: 'Estas respuestas ya se enviaron.',
    answersInvalid: 'Algunas respuestas necesitan otro vistazo.',
  },
  answers: {
    other: 'Otra',
    otherText: 'Otra: {{text}}',
    yes: 'Sí',
    no: 'No',
    deletedOption: '(opción eliminada)',
  },
  forms: {
    untitled: 'Formulario sin título',
    copyOf: 'Copia de {{title}}',
  },
  csv: {
    submittedAt: 'Enviado (UTC)',
    version: 'Versión',
    device: 'Dispositivo',
    removed: '{{title}} (eliminada)',
  },
}

const ar: Messages = {
  answer: {
    text: 'اكتب إجابتك نصًا.',
    tooLong: 'اجعلها أقل من {{max}} حرف.',
    number: 'أدخل رقمًا.',
    wholeNumber: 'أدخل عددًا صحيحًا.',
    min: 'أدخل {{min}} أو أكثر.',
    max: 'أدخل {{max}} أو أقل.',
    date: 'اختر تاريخًا.',
    realDate: 'اختر تاريخًا صحيحًا.',
    required: 'هذا السؤال يحتاج إلى إجابة.',
    email: 'أدخل بريدًا إلكترونيًا مثل name@example.com.',
    pickOne: 'اختر خيارًا واحدًا.',
    pickOneOf: 'اختر أحد الخيارات.',
    pickFrom: 'اختر من بين الخيارات.',
    pickOnce: 'اختر كل خيار مرة واحدة.',
    otherTooLong: 'اجعل إجابة “أخرى” أقل من 500 حرف.',
    atLeast: 'اختر {{count}} على الأقل.',
    atMost: 'اختر {{count}} على الأكثر.',
    score: 'اختر درجة من {{min}} إلى {{max}}.',
    yesNo: 'اختر نعم أو لا.',
    unknownQuestion: 'هذا السؤال غير موجود في النموذج.',
  },
  publish: {
    noQuestions: 'أضف سؤالًا واحدًا على الأقل.',
    ruleOn: 'قاعدة منطقية في السؤال {{n}}: {{problem}}',
    rule: 'قاعدة منطقية: {{problem}}',
    noTitle: 'السؤال {{n}} يحتاج إلى عنوان.',
    emptyOption: 'في السؤال {{n}} خيار فارغ.',
    sameOption: 'في السؤال {{n}} الخيار نفسه مرتين.',
  },
  logic: {
    questionDeleted: 'سؤالها حُذف.',
    typeChanged: 'تغيّر نوع السؤال. اختر الشرط مرة أخرى.',
    optionDeleted: 'اختر خيارًا (الخيار الذي كانت تستخدمه حُذف).',
    noValue: 'املأ القيمة.',
    targetDeleted: 'السؤال الذي تنتقل إليه حُذف.',
    backwards: 'تنتقل إلى الخلف. اختر سؤالًا لاحقًا.',
    skipsNothingEnd: 'هذه القاعدة لا تتخطى شيئًا: النموذج ينتهي بعد هذا السؤال على أي حال.',
    skipsNothing:
      'هذه القاعدة لا تتخطى شيئًا: السؤال {{n}} يأتي مباشرة بعده على أي حال. هل تغيّر ترتيب الأسئلة؟ اختر إلى أين تنتقل.',
  },
  theme: {
    hex: 'استخدم لونًا مثل ‎#1a2b3c.',
    textContrast: 'النص صعب القراءة على هذه الخلفية. اجعل أحدهما أفتح أو أغمق.',
    accentContrast: 'لون التمييز صعب الرؤية على هذه الخلفية.',
    buttonContrast: 'نص الأزرار صعب القراءة على لون التمييز.',
  },
  fields: {
    email: 'أدخل بريدًا إلكترونيًا مثل name@example.com.',
    nameRequired: 'أخبرنا باسمك.',
    nameTooLong: 'اجعل اسمك أقل من 80 حرفًا.',
    passwordShort: `استخدم ${PASSWORD_MIN} أحرف على الأقل.`,
    passwordLong: 'كلمة المرور هذه طويلة جدًا.',
    passwordRequired: 'أدخل كلمة المرور.',
    titleRequired: 'أعطِ النموذج عنوانًا.',
    titleTooLong: `اجعل العنوان أقل من ${FORM_TITLE_MAX} حرفًا.`,
    invalidId: 'معرّف غير صالح.',
    duplicateId: 'معرّف مكرر.',
    maxBelowMin: 'يجب ألا يقل الحد الأقصى عن الحد الأدنى.',
    nothingToChange: 'أرسل حقلًا واحدًا على الأقل لتغييره.',
    draftNeedsRevision: 'أرسل draftContent وbaseRevision معًا.',
  },
  errors: {
    invalidFields: 'بعض الحقول غير صالحة.',
    notFound: 'غير موجود',
    sendJson: 'أرسل JSON.',
    badJson: 'محتوى الطلب ليس JSON صالحًا.',
    server: 'حدث خطأ ما. حاول مرة أخرى.',
    emailTaken: 'يوجد حساب بهذا البريد الإلكتروني بالفعل.',
    emailTakenField: 'يوجد حساب بهذا البريد الإلكتروني بالفعل. سجّل الدخول بدلًا من ذلك.',
    wrongLogin: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    loginRequired: 'سجّل الدخول للمتابعة.',
    demoNoDelete: 'الحسابات التجريبية تحذف نفسها بعد 24 ساعة.',
    wrongPassword: 'كلمة المرور غير صحيحة.',
    tooManyAttempts: 'محاولات كثيرة جدًا. انتظر بضع دقائق ثم حاول مرة أخرى.',
    tooManyDemos: 'حسابات تجريبية كثيرة جدًا من شبكتك. حاول لاحقًا.',
    unknownTemplate: 'هذا القالب غير موجود.',
    unknownTemplateField: 'قالب غير معروف.',
    changedElsewhere:
      'تغيّر هذا النموذج في مكان آخر (علامة تبويب أخرى؟). أعد التحميل لترى أحدث نسخة.',
    draftUnreadable: 'لا يمكن نشر هذه المسودة. أعد تحميل المحرر.',
    fixBeforePublish: 'أصلح هذه قبل النشر.',
    publishing: 'هذا النموذج قيد النشر الآن. حاول مرة أخرى بعد قليل.',
    closed: 'هذا النموذج لا يستقبل إجابات الآن.',
    formUpdated: 'تم تحديث هذا النموذج للتو. أعد تحميل الصفحة لترى النسخة الجديدة.',
    alreadySent: 'تم إرسال هذه الإجابات بالفعل.',
    answersInvalid: 'بعض الإجابات تحتاج إلى مراجعة.',
  },
  answers: {
    other: 'أخرى',
    otherText: 'أخرى: {{text}}',
    yes: 'نعم',
    no: 'لا',
    deletedOption: '(خيار محذوف)',
  },
  forms: {
    untitled: 'نموذج بلا عنوان',
    copyOf: 'نسخة من {{title}}',
  },
  csv: {
    submittedAt: 'وقت الإرسال (UTC)',
    version: 'النسخة',
    device: 'الجهاز',
    removed: '{{title}} (محذوف)',
  },
}

export const MESSAGES: Record<Locale, Messages> = { en, tr, es, ar }

/** Every message key, like "answer.required". */
type Keys<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Keys<T[K]>}`
}[keyof T & string]
export type MsgKey = Keys<Messages>

/** A message to show later, in whatever language the reader uses. */
export type Msg = { key: MsgKey; values?: Record<string, string | number | Msg> }

export const msg = (key: MsgKey, values?: Msg['values']): Msg => ({ key, values })

function lookup(locale: Locale, key: string): string | undefined {
  let node: unknown = MESSAGES[locale]
  for (const part of key.split('.')) node = (node as Record<string, unknown> | undefined)?.[part]
  return typeof node === 'string' ? node : undefined
}

/**
 * The message as text. A plain string that is a key (Zod messages are keys) is translated
 * too; any other string, like one of Zod's own messages, comes back as it is.
 */
export function translate(locale: Locale, message: Msg | string): string {
  if (typeof message === 'string') return lookup(locale, message) ?? message
  const text = lookup(locale, message.key) ?? lookup(DEFAULT_LOCALE, message.key) ?? message.key
  return text.replace(/\{\{(\w+)\}\}/g, (whole, name: string) => {
    const value = message.values?.[name]
    if (value === undefined) return whole
    if (typeof value === 'number') return value.toLocaleString(intlLocale(locale))
    return typeof value === 'string' ? value : translate(locale, value)
  })
}
