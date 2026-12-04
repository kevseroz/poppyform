import {
  date,
  dropdown,
  email,
  formContent,
  longText,
  multi,
  number,
  rating,
  rule,
  shortText,
  single,
  yesNo,
} from './build'
import { END, type DraftContent } from './content'
import { DEFAULT_LOCALE, LOCALES, type Locale } from './locales'

/**
 * Ready-made forms to start from. Picking one creates an ordinary draft with a copy of
 * its content, so everything in it can be changed. Templates with `months` are seasonal:
 * they're shown first while in season and with the rest otherwise.
 *
 * Every text is written once per language, side by side (`tx(english, turkish, spanish, arabic)`), so a
 * template can't exist in one language and be missing in another. Ids are the same in
 * every language.
 */
export type FormTemplate = {
  id: string
  title: string
  description: string
  /** Months (1–12) when the template is in season. Absent: useful all year. */
  months?: number[]
  content: DraftContent
}

type Tx = (en: string, tr: string, es: string, ar: string) => string

function build(tx: Tx, locale: Locale): FormTemplate[] {
  /** The same list in each language. */
  const list = (en: string[], tr: string[], es: string[], ar: string[]) =>
    en.map((text, i) => tx(text, tr[i]!, es[i]!, ar[i]!))

  // --- In season around December and the New Year --------------------------------------

  const rsvp = {
    name: shortText(
      'rsvpname',
      tx('What’s your name?', 'Adın ne?', '¿Cómo te llamas?', 'ما اسمك؟'),
    ),
    coming: yesNo(
      'rsvpcome',
      tx('Can you make it?', 'Gelebiliyor musun?', '¿Puedes venir?', 'هل ستتمكن من الحضور؟'),
    ),
    guests: number(
      'rsvpguest',
      tx(
        'How many guests are you bringing?',
        'Yanında kaç misafir getireceksin?',
        '¿Cuántos acompañantes traes?',
        'كم ضيفًا ستُحضر معك؟',
      ),
      {
        description: tx(
          'Not counting you. Enter 0 if it’s just you.',
          'Sen hariç. Sadece sen geliyorsan 0 yaz.',
          'Sin contarte a ti. Escribe 0 si vienes solo.',
          'من دونك. أدخل 0 إن كنت ستأتي وحدك.',
        ),
        min: 0,
        max: 5,
        integer: true,
      },
    ),
    food: multi(
      'rsvpfood',
      tx(
        'Any dietary needs?',
        'Yemekle ilgili özel bir ihtiyacın var mı?',
        '¿Alguna necesidad alimentaria?',
        'هل لديك احتياجات غذائية خاصة؟',
      ),
      list(
        ['None', 'Vegetarian', 'Vegan', 'Gluten-free', 'Nut allergy'],
        ['Yok', 'Vejetaryen', 'Vegan', 'Glutensiz', 'Kuruyemiş alerjisi'],
        ['Ninguna', 'Vegetariana', 'Vegana', 'Sin gluten', 'Alergia a los frutos secos'],
        ['لا شيء', 'نباتي', 'نباتي صرف', 'خالٍ من الغلوتين', 'حساسية من المكسرات'],
      ),
      { allowOther: true },
    ),
    song: shortText(
      'rsvpsong',
      tx(
        'One song that has to be on the playlist?',
        'Çalma listesinde mutlaka olması gereken bir şarkı?',
        '¿Una canción que no puede faltar en la lista?',
        'أغنية واحدة يجب أن تكون في قائمة التشغيل؟',
      ),
      {
        required: false,
        placeholder: tx(
          'Artist – song',
          'Sanatçı – şarkı',
          'Artista – canción',
          'الفنان – الأغنية',
        ),
      },
    ),
    email: email(
      'rsvpmail',
      tx(
        'Your email, for the reminder',
        'Hatırlatma için e-postan',
        'Tu correo, para el recordatorio',
        'بريدك الإلكتروني، لإرسال التذكير',
      ),
    ),
  }

  const holidayParty: FormTemplate = {
    id: 'holiday-party-rsvp',
    title: tx(
      'Holiday party RSVP',
      'Yılbaşı partisi LCV',
      'Confirmación para la fiesta de fin de año',
      'تأكيد حضور حفل نهاية العام',
    ),
    description: tx(
      'Who’s coming, how many guests, food needs and a song for the playlist.',
      'Kimler geliyor, kaç misafir, yemek tercihleri ve çalma listesi için bir şarkı.',
      'Quién viene, cuántos acompañantes, necesidades alimentarias y una canción para la lista.',
      'من سيحضر، وعدد الضيوف، والاحتياجات الغذائية، وأغنية لقائمة التشغيل.',
    ),
    months: [11, 12],
    content: formContent(
      Object.values(rsvp),
      // Can't come: nothing else to ask.
      [rule('rsvpnope', rsvp.coming.id, { operator: 'is', value: false }, END)],
      'poppy',
      {
        welcome: {
          enabled: true,
          title: tx(
            'You’re invited to our holiday party',
            'Yılbaşı partimize davetlisin',
            'Estás invitado a nuestra fiesta de fin de año',
            'أنت مدعو إلى حفل نهاية العام',
          ),
          description: tx(
            'Food, music and good company to close out the year. Let us know if you can make it.',
            'Yılı yemek, müzik ve güzel bir sohbetle kapatıyoruz. Gelip gelemeyeceğini bize bildir.',
            'Comida, música y buena compañía para cerrar el año. Dinos si puedes venir.',
            'طعام وموسيقى وصحبة طيبة لنختم بها العام. أخبرنا إن كنت ستتمكن من الحضور.',
          ),
          buttonLabel: tx('RSVP', 'Cevap ver', 'Confirmar', 'أكّد حضورك'),
        },
        thankYou: {
          title: tx(
            'Thanks for letting us know!',
            'Haber verdiğin için teşekkürler!',
            '¡Gracias por avisarnos!',
            'شكرًا لإخبارنا!',
          ),
          description: tx(
            'If you’re coming, we’ll email the details a week before.',
            'Geliyorsan, ayrıntıları bir hafta önceden e-postayla göndereceğiz.',
            'Si vienes, te enviaremos los detalles por correo una semana antes.',
            'إن كنت ستحضر، سنرسل لك التفاصيل بالبريد قبل أسبوع.',
          ),
        },
      },
      locale,
    ),
  }

  const santa = {
    name: shortText('santaname', tx('Your name', 'Adın', 'Tu nombre', 'اسمك')),
    email: email('santamail', tx('Your email', 'E-postan', 'Tu correo', 'بريدك الإلكتروني'), {
      description: tx(
        'This is where your match arrives.',
        'Eşleşmen buraya gelecek.',
        'Aquí recibirás a quién te toca regalar.',
        'هنا سيصلك اسم من ستهديه.',
      ),
    }),
    budget: single(
      'santabudget',
      tx(
        'What budget feels right?',
        'Hangi bütçe sana uygun?',
        '¿Qué presupuesto te parece bien?',
        'ما الميزانية المناسبة لك؟',
      ),
      list(
        ['Up to $15', '$15–25', '$25–40'],
        ['500 ₺’ye kadar', '500–1.000 ₺', '1.000–1.500 ₺'],
        ['Hasta 15 €', '15–25 €', '25–40 €'],
        ['حتى 15 دولارًا', '15–25 دولارًا', '25–40 دولارًا'],
      ),
    ),
    likes: longText(
      'santalike',
      tx(
        'A few things you love',
        'Sevdiğin birkaç şey',
        'Algunas cosas que te encantan',
        'بعض الأشياء التي تحبها',
      ),
      {
        description: tx(
          'Hobbies, colours, snacks, books: anything that helps your Secret Santa.',
          'Hobiler, renkler, atıştırmalıklar, kitaplar: sana hediye alacak kişiye yardımcı olacak her şey.',
          'Aficiones, colores, snacks, libros: cualquier cosa que ayude a tu amigo invisible.',
          'هوايات، ألوان، وجبات خفيفة، كتب: أي شيء يساعد من سيهديك.',
        ),
      },
    ),
    nope: longText(
      'santanope',
      tx(
        'Anything you’d rather not get?',
        'Almak istemeyeceğin bir şey var mı?',
        '¿Algo que prefieras no recibir?',
        'هل هناك شيء تفضّل ألا تحصل عليه؟',
      ),
      { required: false },
    ),
  }

  const secretSanta: FormTemplate = {
    id: 'secret-santa',
    title: tx(
      'Secret Santa sign-up',
      'Yılbaşı çekilişi kaydı',
      'Inscripción al amigo invisible',
      'التسجيل في تبادل الهدايا السري',
    ),
    description: tx(
      'Names, a budget everyone agrees on, and gift ideas for whoever draws you.',
      'İsimler, herkesin anlaştığı bir bütçe ve seni çekecek kişi için hediye fikirleri.',
      'Nombres, un presupuesto en el que todos estén de acuerdo e ideas de regalo para quien te toque.',
      'الأسماء، وميزانية يتفق عليها الجميع، وأفكار هدايا لمن يقع عليك الاختيار.',
    ),
    months: [11, 12],
    content: formContent(
      Object.values(santa),
      [],
      'rose',
      {
        welcome: {
          enabled: true,
          title: tx(
            'Secret Santa is on',
            'Yılbaşı çekilişi başlıyor',
            'Empieza el amigo invisible',
            'تبادل الهدايا السري بدأ',
          ),
          description: tx(
            'Sign up and we’ll draw names next week. Everyone gets an email with their match.',
            'Kaydol, isimleri gelecek hafta çekeceğiz. Herkes eşleşmesini e-postayla alacak.',
            'Apúntate y haremos el sorteo la próxima semana. Cada uno recibirá un correo con su pareja.',
            'سجّل وسنجري القرعة الأسبوع المقبل. سيصل كل شخص بريد باسم من سيهديه.',
          ),
          buttonLabel: tx('Join in', 'Katıl', 'Apuntarme', 'انضم'),
        },
        thankYou: {
          title: tx('You’re in!', 'Sen de varsın!', '¡Ya estás dentro!', 'تم تسجيلك!'),
          description: tx(
            'Watch your inbox for your match, and keep it a secret.',
            'Eşleşmen için gelen kutunu takip et ve bunu sır olarak sakla.',
            'Revisa tu correo para saber a quién te toca, y guarda el secreto.',
            'راقب بريدك لتعرف من ستهديه، واحتفظ بالسر.',
          ),
        },
      },
      locale,
    ),
  }

  const notLikely = tx('Not likely', 'Pek olası değil', 'Poco probable', 'غير مرجّح')
  const veryLikely = tx('Very likely', 'Çok olası', 'Muy probable', 'مرجّح جدًا')

  const team = {
    year: rating(
      'teamyear',
      tx(
        'How would you rate this year at work overall?',
        'Bu yılı iş açısından genel olarak nasıl değerlendirirsin?',
        '¿Cómo valorarías este año en el trabajo en general?',
        'كيف تقيّم هذا العام في العمل بشكل عام؟',
      ),
      'stars',
    ),
    load: single(
      'teamload',
      tx(
        'How was your workload most of the year?',
        'Yılın çoğunda iş yükün nasıldı?',
        '¿Cómo fue tu carga de trabajo la mayor parte del año?',
        'كيف كان حجم عملك معظم العام؟',
      ),
      list(
        ['Too light', 'About right', 'Too heavy'],
        ['Çok hafif', 'Yerindeydi', 'Çok ağır'],
        ['Demasiado ligera', 'Adecuada', 'Demasiado pesada'],
        ['قليل جدًا', 'مناسب', 'كثير جدًا'],
      ),
    ),
    keep: longText(
      'teamkeep',
      tx(
        'What’s one thing we should keep doing?',
        'Yapmaya devam etmemiz gereken bir şey ne?',
        '¿Qué deberíamos seguir haciendo?',
        'ما الشيء الذي يجب أن نستمر في فعله؟',
      ),
    ),
    change: longText(
      'teamchange',
      tx(
        'What’s one thing we should change next year?',
        'Gelecek yıl değiştirmemiz gereken bir şey ne?',
        '¿Qué deberíamos cambiar el próximo año?',
        'ما الشيء الذي يجب أن نغيّره العام المقبل؟',
      ),
    ),
    enps: rating(
      'teamenps',
      tx(
        'How likely are you to recommend working here to a friend?',
        'Burada çalışmayı bir arkadaşına tavsiye etme olasılığın nedir?',
        '¿Qué probabilidad hay de que recomiendes trabajar aquí a un amigo?',
        'ما مدى احتمال أن تنصح صديقًا بالعمل هنا؟',
      ),
      'nps',
      { lowLabel: notLikely, highLabel: veryLikely },
    ),
    more: longText(
      'teammore',
      tx(
        'Anything else on your mind?',
        'Aklında başka bir şey var mı?',
        '¿Algo más que quieras contarnos?',
        'هل هناك شيء آخر يشغل بالك؟',
      ),
      {
        required: false,
      },
    ),
  }

  const teamFeedback: FormTemplate = {
    id: 'year-end-team-feedback',
    title: tx(
      'Year-end team check-in',
      'Yıl sonu ekip değerlendirmesi',
      'Balance de fin de año del equipo',
      'تقييم الفريق لنهاية العام',
    ),
    description: tx(
      'An anonymous look back: workload, what to keep, what to change, team NPS.',
      'İsimsiz bir geriye bakış: iş yükü, devam edilecekler, değişecekler, ekip NPS’i.',
      'Una mirada anónima al año: carga de trabajo, qué mantener, qué cambiar y el NPS del equipo.',
      'نظرة مجهولة الهوية إلى الوراء: حجم العمل، وما نحافظ عليه، وما نغيّره، ومؤشر NPS للفريق.',
    ),
    months: [11, 12, 1],
    content: formContent(
      Object.values(team),
      [],
      'sage',
      {
        welcome: {
          enabled: true,
          title: tx(
            'How was this year for you?',
            'Bu yıl senin için nasıl geçti?',
            '¿Qué tal ha sido este año para ti?',
            'كيف كان هذا العام بالنسبة لك؟',
          ),
          description: tx(
            'Six short questions about the year behind us. It’s anonymous: we don’t ask your name.',
            'Geride bıraktığımız yılla ilgili altı kısa soru. İsimsiz: adını sormuyoruz.',
            'Seis preguntas breves sobre el año que dejamos atrás. Es anónimo: no te pedimos el nombre.',
            'ستة أسئلة قصيرة عن العام الذي مضى. مجهول الهوية: لا نسأل عن اسمك.',
          ),
          buttonLabel: tx('Start', 'Başla', 'Empezar', 'ابدأ'),
        },
        thankYou: {
          title: tx(
            'Thank you for being honest',
            'Dürüstlüğün için teşekkürler',
            'Gracias por tu sinceridad',
            'شكرًا على صراحتك',
          ),
          description: tx(
            'We’ll share what we learned, and what we’ll change, in January.',
            'Öğrendiklerimizi ve neyi değiştireceğimizi ocak ayında paylaşacağız.',
            'En enero compartiremos lo que aprendimos y lo que vamos a cambiar.',
            'سنشارك ما تعلمناه وما سنغيّره في يناير.',
          ),
        },
      },
      locale,
    ),
  }

  const goals = {
    areas: multi(
      'goalarea',
      tx(
        'Which parts of life do you want to focus on?',
        'Hayatının hangi alanlarına odaklanmak istiyorsun?',
        '¿En qué áreas de tu vida quieres centrarte?',
        'على أي جوانب حياتك تريد التركيز؟',
      ),
      list(
        ['Health', 'Career', 'Learning', 'Relationships', 'Money', 'Creativity', 'Rest'],
        ['Sağlık', 'Kariyer', 'Öğrenme', 'İlişkiler', 'Para', 'Yaratıcılık', 'Dinlenme'],
        ['Salud', 'Carrera', 'Aprendizaje', 'Relaciones', 'Dinero', 'Creatividad', 'Descanso'],
        ['الصحة', 'المسيرة المهنية', 'التعلّم', 'العلاقات', 'المال', 'الإبداع', 'الراحة'],
      ),
      {
        description: tx(
          'Pick up to three.',
          'En fazla üç tane seç.',
          'Elige hasta tres.',
          'اختر ثلاثة على الأكثر.',
        ),
        maxSelected: 3,
      },
    ),
    main: longText(
      'goalmain',
      tx(
        'What’s your main goal for next year?',
        'Gelecek yıl için ana hedefin ne?',
        '¿Cuál es tu objetivo principal para el próximo año?',
        'ما هدفك الرئيسي للعام المقبل؟',
      ),
      {
        description: tx(
          'Make it specific: “run a 10k” beats “get fit”.',
          'Somut ol: “10 km koşmak”, “forma girmek”ten iyidir.',
          'Sé concreto: «correr 10 km» es mejor que «ponerme en forma».',
          'كن محددًا: «الجري 10 كم» أفضل من «تحسين لياقتي».',
        ),
      },
    ),
    block: longText(
      'goalblock',
      tx(
        'What could get in the way?',
        'Yoluna ne çıkabilir?',
        '¿Qué podría interponerse?',
        'ما الذي قد يعترض طريقك؟',
      ),
    ),
    plan: longText(
      'goalplan',
      tx(
        'And what will you do when it does?',
        'Çıktığında ne yapacaksın?',
        '¿Y qué harás cuando ocurra?',
        'وماذا ستفعل حين يحدث ذلك؟',
      ),
    ),
    sure: rating(
      'goalsure',
      tx(
        'How confident do you feel right now?',
        'Şu an kendinden ne kadar eminsin?',
        '¿Cuánta confianza tienes ahora mismo?',
        'ما مدى ثقتك الآن؟',
      ),
      'stars',
      {
        lowLabel: tx('Not yet', 'Henüz değil', 'Todavía poca', 'ليس بعد'),
        highLabel: tx('Very', 'Çok', 'Mucha', 'كثيرًا'),
      },
    ),
    check: date(
      'goalcheck',
      tx(
        'When will you check in on your progress?',
        'İlerlemene ne zaman bakacaksın?',
        '¿Cuándo revisarás tu progreso?',
        'متى ستراجع تقدّمك؟',
      ),
    ),
  }

  const newYearGoals: FormTemplate = {
    id: 'new-year-goals',
    title: tx(
      'New Year goals',
      'Yeni yıl hedefleri',
      'Propósitos de Año Nuevo',
      'أهداف العام الجديد',
    ),
    description: tx(
      'A guided page for next year’s goals, what could stop you and a check-in date.',
      'Gelecek yılın hedefleri, önüne çıkabilecek engeller ve bir kontrol tarihi için rehberli bir sayfa.',
      'Una página guiada para los objetivos del próximo año, lo que podría frenarte y una fecha para revisarlos.',
      'صفحة موجّهة لأهداف العام المقبل، وما قد يعيقك، وموعد للمراجعة.',
    ),
    months: [12, 1],
    content: formContent(
      Object.values(goals),
      [],
      'lilac',
      {
        welcome: {
          enabled: true,
          title: tx(
            'Plan your next year',
            'Gelecek yılını planla',
            'Planifica tu próximo año',
            'خطّط لعامك المقبل',
          ),
          description: tx(
            'Write your goals down and pick a day to check in. That alone puts you ahead.',
            'Hedeflerini yaz ve kontrol için bir gün seç. Sadece bu bile seni öne geçirir.',
            'Escribe tus objetivos y elige un día para revisarlos. Solo con eso ya vas por delante.',
            'اكتب أهدافك واختر يومًا للمراجعة. هذا وحده يضعك في المقدمة.',
          ),
          buttonLabel: tx('Let’s plan', 'Planlayalım', 'Planifiquemos', 'لنخطّط'),
        },
        thankYou: {
          title: tx(
            'Here’s to a good year',
            'İyi bir yıla',
            'Por un buen año',
            'نتمنى لك عامًا طيبًا',
          ),
          description: tx(
            'Come back on your check-in day and see how far you’ve come.',
            'Kontrol gününde geri gel ve ne kadar yol aldığını gör.',
            'Vuelve el día de la revisión y mira cuánto has avanzado.',
            'عُد في يوم المراجعة وانظر إلى أي مدى تقدّمت.',
          ),
        },
      },
      locale,
    ),
  }

  const cs = {
    nps: rating(
      'csnps',
      tx(
        'How likely are you to recommend us to a friend?',
        'Bizi bir arkadaşına tavsiye etme olasılığın nedir?',
        '¿Qué probabilidad hay de que nos recomiendes a un amigo?',
        'ما مدى احتمال أن تنصح صديقًا بنا؟',
      ),
      'nps',
      { lowLabel: notLikely, highLabel: veryLikely },
    ),
    wrong: longText(
      'cswrong',
      tx(
        'Sorry to hear that. What went wrong?',
        'Bunu duyduğumuza üzüldük. Ne ters gitti?',
        'Lamentamos oír eso. ¿Qué salió mal?',
        'يؤسفنا ذلك. ما الذي لم يسر على ما يرام؟',
      ),
      { required: false },
    ),
    good: multi(
      'csgood',
      tx(
        'What did we do well this year?',
        'Bu yıl neyi iyi yaptık?',
        '¿Qué hicimos bien este año?',
        'ما الذي أحسنّا فعله هذا العام؟',
      ),
      list(
        ['Product quality', 'Customer support', 'Prices', 'Delivery', 'Communication'],
        ['Ürün kalitesi', 'Müşteri desteği', 'Fiyatlar', 'Teslimat', 'İletişim'],
        ['Calidad del producto', 'Atención al cliente', 'Precios', 'Envíos', 'Comunicación'],
        ['جودة المنتج', 'دعم العملاء', 'الأسعار', 'التوصيل', 'التواصل'],
      ),
      { allowOther: true },
    ),
    wish: longText(
      'cswish',
      tx(
        'What’s one thing you’d like from us next year?',
        'Gelecek yıl bizden istediğin bir şey ne?',
        '¿Qué te gustaría que hiciéramos el próximo año?',
        'ما الشيء الذي تتمناه منا العام المقبل؟',
      ),
      { required: false },
    ),
    email: email(
      'csmail',
      tx(
        'Your email, if you’d like a reply',
        'Cevap almak istersen e-postan',
        'Tu correo, si quieres una respuesta',
        'بريدك الإلكتروني، إن أردت ردًا',
      ),
      { required: false },
    ),
  }

  const customerSurvey: FormTemplate = {
    id: 'year-end-customer-survey',
    title: tx(
      'Year-end customer survey',
      'Yıl sonu müşteri anketi',
      'Encuesta de fin de año para clientes',
      'استبيان العملاء لنهاية العام',
    ),
    description: tx(
      'NPS with a follow-up only for unhappy customers, plus wishes for next year.',
      'Sadece memnun olmayan müşterilere ek soru soran NPS, artı gelecek yıl için dilekler.',
      'NPS con una pregunta extra solo para clientes insatisfechos, y deseos para el próximo año.',
      'مؤشر NPS مع سؤال إضافي للعملاء غير الراضين فقط، وأمنيات للعام المقبل.',
    ),
    months: [11, 12, 1],
    content: formContent(
      Object.values(cs),
      // Happy customers skip "what went wrong".
      [rule('cshappy', cs.nps.id, { operator: 'gte', value: 7 }, cs.good.id)],
      'bloom',
      {
        welcome: {
          enabled: true,
          title: tx(
            'Thanks for a great year',
            'Harika bir yıl için teşekkürler',
            'Gracias por un gran año',
            'شكرًا على عام رائع',
          ),
          description: tx(
            'Help us make next year even better. Five questions, about two minutes.',
            'Gelecek yılı daha da iyi yapmamıza yardım et. Beş soru, yaklaşık iki dakika.',
            'Ayúdanos a que el próximo año sea aún mejor. Cinco preguntas, unos dos minutos.',
            'ساعدنا لنجعل العام المقبل أفضل. خمسة أسئلة، نحو دقيقتين.',
          ),
          buttonLabel: tx('Start', 'Başla', 'Empezar', 'ابدأ'),
        },
        thankYou: {
          title: tx('Thank you!', 'Teşekkürler!', '¡Gracias!', 'شكرًا لك!'),
          description: tx(
            'We read every answer. Happy holidays from all of us.',
            'Her cevabı okuyoruz. Hepimizden mutlu yıllar.',
            'Leemos todas las respuestas. Felices fiestas de parte de todo el equipo.',
            'نقرأ كل إجابة. أطيب التمنيات بالأعياد منا جميعًا.',
          ),
        },
      },
      locale,
    ),
  }

  // --- Useful all year -------------------------------------------------------------------

  const ef = {
    stars: rating(
      'efstar',
      tx(
        'How would you rate the event overall?',
        'Etkinliği genel olarak nasıl değerlendirirsin?',
        '¿Cómo valorarías el evento en general?',
        'كيف تقيّم الفعالية بشكل عام؟',
      ),
      'stars',
    ),
    better: longText(
      'efbetter',
      tx(
        'What could we have done better?',
        'Neyi daha iyi yapabilirdik?',
        '¿Qué podríamos haber hecho mejor?',
        'ما الذي كان بإمكاننا فعله بشكل أفضل؟',
      ),
      { required: false },
    ),
    liked: multi(
      'efliked',
      tx(
        'What did you enjoy most?',
        'En çok neyi beğendin?',
        '¿Qué es lo que más te gustó?',
        'ما أكثر ما استمتعت به؟',
      ),
      list(
        ['The talks', 'Meeting people', 'The venue', 'Food and drinks', 'Workshops'],
        ['Konuşmalar', 'Yeni insanlarla tanışmak', 'Mekân', 'Yiyecek ve içecekler', 'Atölyeler'],
        ['Las charlas', 'Conocer gente', 'El lugar', 'La comida y la bebida', 'Los talleres'],
        ['المحاضرات', 'التعرّف على الناس', 'المكان', 'الطعام والمشروبات', 'ورش العمل'],
      ),
      { allowOther: true },
    ),
    again: yesNo(
      'efagain',
      tx(
        'Would you come to our next event?',
        'Bir sonraki etkinliğimize gelir misin?',
        '¿Vendrías a nuestro próximo evento?',
        'هل ستحضر فعاليتنا القادمة؟',
      ),
    ),
    more: longText(
      'efmore',
      tx(
        'Any other thoughts?',
        'Başka düşüncen var mı?',
        '¿Algún otro comentario?',
        'هل لديك أفكار أخرى؟',
      ),
      {
        required: false,
      },
    ),
  }

  const eventFeedback: FormTemplate = {
    id: 'event-feedback',
    title: tx(
      'Event feedback',
      'Etkinlik geri bildirimi',
      'Opinión sobre el evento',
      'تقييم الفعالية',
    ),
    description: tx(
      'A star rating, what people enjoyed, and a follow-up only for low ratings.',
      'Yıldızlı bir puan, en çok neyin beğenildiği ve sadece düşük puanlara ek bir soru.',
      'Una valoración con estrellas, lo que más gustó y una pregunta extra solo para las notas bajas.',
      'تقييم بالنجوم، وما استمتع به الناس، وسؤال إضافي للتقييمات المنخفضة فقط.',
    ),
    content: formContent(
      Object.values(ef),
      // Four or five stars: skip "what could we have done better".
      [rule('efgood', ef.stars.id, { operator: 'gte', value: 4 }, ef.liked.id)],
      'sunflower',
      {
        thankYou: {
          title: tx(
            'Thanks for coming!',
            'Geldiğin için teşekkürler!',
            '¡Gracias por venir!',
            'شكرًا لحضورك!',
          ),
          description: tx(
            'Your feedback shapes the next one.',
            'Geri bildirimin bir sonrakini şekillendirecek.',
            'Tu opinión da forma al próximo.',
            'رأيك يشكّل الفعالية القادمة.',
          ),
        },
      },
      locale,
    ),
  }

  const contact = {
    name: shortText('ctname', tx('What’s your name?', 'Adın ne?', '¿Cómo te llamas?', 'ما اسمك؟')),
    email: email('ctmail', tx('Your email', 'E-postan', 'Tu correo', 'بريدك الإلكتروني'), {
      description: tx(
        'So we can reply.',
        'Sana cevap verebilmemiz için.',
        'Para poder responderte.',
        'لنتمكن من الرد عليك.',
      ),
    }),
    topic: dropdown(
      'cttopic',
      tx('What’s it about?', 'Konu ne?', '¿De qué se trata?', 'ما الموضوع؟'),
      list(
        ['A question', 'Feedback', 'Billing', 'Partnership', 'Something else'],
        ['Bir soru', 'Geri bildirim', 'Ödeme', 'İş birliği', 'Başka bir şey'],
        ['Una pregunta', 'Comentarios', 'Facturación', 'Colaboraciones', 'Otra cosa'],
        ['سؤال', 'ملاحظات', 'الفواتير', 'شراكة', 'شيء آخر'],
      ),
    ),
    message: longText('ctmsg', tx('Your message', 'Mesajın', 'Tu mensaje', 'رسالتك')),
  }

  const contactForm: FormTemplate = {
    id: 'contact-form',
    title: tx('Contact form', 'İletişim formu', 'Formulario de contacto', 'نموذج تواصل'),
    description: tx(
      'Name, email, topic and message. The classic, done nicely.',
      'Ad, e-posta, konu ve mesaj. Klasik, ama özenle.',
      'Nombre, correo, tema y mensaje. El clásico, bien hecho.',
      'الاسم والبريد والموضوع والرسالة. النموذج الكلاسيكي، بإتقان.',
    ),
    content: formContent(
      Object.values(contact),
      [],
      'ocean',
      {
        thankYou: {
          title: tx('Message sent', 'Mesajın gönderildi', 'Mensaje enviado', 'تم إرسال الرسالة'),
          description: tx(
            'We usually reply within two working days.',
            'Genellikle iki iş günü içinde cevap veriyoruz.',
            'Solemos responder en un plazo de dos días laborables.',
            'نرد عادةً خلال يومي عمل.',
          ),
        },
      },
      locale,
    ),
  }

  const ws = {
    name: shortText('wsname', tx('What’s your name?', 'Adın ne?', '¿Cómo te llamas?', 'ما اسمك؟')),
    email: email('wsmail', tx('Your email', 'E-postan', 'Tu correo', 'بريدك الإلكتروني'), {
      description: tx(
        'We’ll send the details here.',
        'Ayrıntıları buraya göndereceğiz.',
        'Te enviaremos los detalles aquí.',
        'سنرسل التفاصيل إلى هنا.',
      ),
    }),
    session: single(
      'wssession',
      tx(
        'Which session works for you?',
        'Hangi oturum sana uygun?',
        '¿Qué sesión te viene mejor?',
        'أي جلسة تناسبك؟',
      ),
      list(
        ['Tuesday morning', 'Wednesday afternoon', 'Saturday morning'],
        ['Salı sabahı', 'Çarşamba öğleden sonra', 'Cumartesi sabahı'],
        ['Martes por la mañana', 'Miércoles por la tarde', 'Sábado por la mañana'],
        ['صباح الثلاثاء', 'ظهر الأربعاء', 'صباح السبت'],
      ),
    ),
    level: single(
      'wslevel',
      tx(
        'How much experience do you have?',
        'Ne kadar deneyimin var?',
        '¿Cuánta experiencia tienes?',
        'ما مقدار خبرتك؟',
      ),
      list(
        ['None yet', 'A little', 'Quite a lot'],
        ['Henüz yok', 'Biraz', 'Epey'],
        ['Ninguna todavía', 'Un poco', 'Bastante'],
        ['لا توجد بعد', 'قليلة', 'كثيرة'],
      ),
    ),
    access: yesNo(
      'wsaccess',
      tx(
        'Do you need any accessibility support?',
        'Erişilebilirlikle ilgili bir desteğe ihtiyacın var mı?',
        '¿Necesitas algún apoyo de accesibilidad?',
        'هل تحتاج إلى أي دعم يخص إمكانية الوصول؟',
      ),
    ),
    help: longText(
      'wshelp',
      tx(
        'What would help you take part?',
        'Katılmanı ne kolaylaştırır?',
        '¿Qué te ayudaría a participar?',
        'ما الذي يساعدك على المشاركة؟',
      ),
    ),
    topics: longText(
      'wstopic',
      tx(
        'Anything you’d like the host to cover?',
        'Eğitmenin değinmesini istediğin bir konu var mı?',
        '¿Algún tema que te gustaría que tratara el ponente?',
        'هل هناك موضوع تودّ أن يتناوله المقدّم؟',
      ),
      { required: false },
    ),
  }

  const workshopSignup: FormTemplate = {
    id: 'workshop-signup',
    title: tx('Workshop sign-up', 'Atölye kaydı', 'Inscripción al taller', 'التسجيل في ورشة عمل'),
    description: tx(
      'Pick a session and a level; support needs get a follow-up question.',
      'Bir oturum ve seviye seç; destek ihtiyacı olanlara ek bir soru sorulur.',
      'Elige una sesión y un nivel; quien necesite apoyo recibe una pregunta extra.',
      'اختر جلسة ومستوى؛ ومن يحتاج إلى دعم يُسأل سؤالًا إضافيًا.',
    ),
    content: formContent(
      Object.values(ws),
      // No support needed: skip "what would help".
      [rule('wsnohelp', ws.access.id, { operator: 'is', value: false }, ws.topics.id)],
      'daisy',
      {
        welcome: {
          enabled: true,
          title: tx('Save your seat', 'Yerini ayırt', 'Reserva tu plaza', 'احجز مقعدك'),
          description: tx(
            'Spots are limited. Tell us a little about you and pick a session.',
            'Kontenjan sınırlı. Bize biraz kendinden bahset ve bir oturum seç.',
            'Las plazas son limitadas. Cuéntanos un poco sobre ti y elige una sesión.',
            'المقاعد محدودة. أخبرنا قليلًا عن نفسك واختر جلسة.',
          ),
          buttonLabel: tx('Sign up', 'Kaydol', 'Inscribirme', 'سجّل'),
        },
        thankYou: {
          title: tx('See you there!', 'Orada görüşürüz!', '¡Nos vemos allí!', 'نراك هناك!'),
          description: tx(
            'We’ll email you the details and a calendar invite.',
            'Ayrıntıları ve bir takvim davetini e-postayla göndereceğiz.',
            'Te enviaremos por correo los detalles y una invitación para el calendario.',
            'سنرسل لك التفاصيل ودعوة تقويم بالبريد.',
          ),
        },
      },
      locale,
    ),
  }

  const job = {
    name: shortText('jobname', tx('Full name', 'Ad soyad', 'Nombre completo', 'الاسم الكامل')),
    email: email('jobmail', tx('Email', 'E-posta', 'Correo electrónico', 'البريد الإلكتروني')),
    where: single(
      'jobwhere',
      tx(
        'Where would you like to work?',
        'Nerede çalışmak istersin?',
        '¿Dónde te gustaría trabajar?',
        'أين تفضّل أن تعمل؟',
      ),
      list(
        ['Remote', 'Hybrid', 'In the office'],
        ['Uzaktan', 'Hibrit', 'Ofiste'],
        ['En remoto', 'Híbrido', 'En la oficina'],
        ['عن بُعد', 'هجين', 'في المكتب'],
      ),
    ),
    years: number(
      'jobyears',
      tx(
        'How many years of relevant experience do you have?',
        'Kaç yıllık ilgili deneyimin var?',
        '¿Cuántos años de experiencia relevante tienes?',
        'كم سنة من الخبرة ذات الصلة لديك؟',
      ),
      { min: 0, max: 50, integer: true },
    ),
    start: date(
      'jobstart',
      tx(
        'Earliest start date',
        'En erken başlama tarihi',
        'Fecha de incorporación más temprana',
        'أقرب تاريخ لبدء العمل',
      ),
    ),
    link: shortText(
      'joblink',
      tx(
        'Link to your CV, portfolio or LinkedIn',
        'Özgeçmişine, portfolyona ya da LinkedIn profiline bağlantı',
        'Enlace a tu CV, portafolio o LinkedIn',
        'رابط سيرتك الذاتية أو معرض أعمالك أو LinkedIn',
      ),
      { placeholder: 'https://' },
    ),
    why: longText(
      'jobwhy',
      tx(
        'Why do you want to join us?',
        'Neden bize katılmak istiyorsun?',
        '¿Por qué quieres unirte a nosotros?',
        'لماذا تريد الانضمام إلينا؟',
      ),
    ),
  }

  const jobApplication: FormTemplate = {
    id: 'job-application',
    title: tx('Job application', 'İş başvurusu', 'Solicitud de empleo', 'طلب توظيف'),
    description: tx(
      'Contact details, experience, start date, a link and a short motivation.',
      'İletişim bilgileri, deneyim, başlama tarihi, bir bağlantı ve kısa bir motivasyon.',
      'Datos de contacto, experiencia, fecha de incorporación, un enlace y una breve motivación.',
      'بيانات التواصل، والخبرة، وتاريخ البدء، ورابط، ودافع قصير.',
    ),
    content: formContent(
      Object.values(job),
      [],
      'plum',
      {
        welcome: {
          enabled: true,
          title: tx(
            'Join our team',
            'Ekibimize katıl',
            'Únete a nuestro equipo',
            'انضم إلى فريقنا',
          ),
          description: tx(
            'It takes about five minutes, and we read every application.',
            'Yaklaşık beş dakika sürer ve her başvuruyu okuyoruz.',
            'Se tarda unos cinco minutos y leemos todas las solicitudes.',
            'يستغرق نحو خمس دقائق، ونقرأ كل طلب.',
          ),
          buttonLabel: tx('Apply', 'Başvur', 'Enviar solicitud', 'قدّم الطلب'),
        },
        thankYou: {
          title: tx(
            'Application received',
            'Başvurun alındı',
            'Solicitud recibida',
            'تم استلام طلبك',
          ),
          description: tx(
            'We reply to everyone within two weeks.',
            'Herkese iki hafta içinde dönüş yapıyoruz.',
            'Respondemos a todos en un plazo de dos semanas.',
            'نرد على الجميع خلال أسبوعين.',
          ),
        },
      },
      locale,
    ),
  }

  const fr = {
    what: longText(
      'frwhat',
      tx(
        'What would you like us to build?',
        'Ne yapmamızı istersin?',
        '¿Qué te gustaría que creáramos?',
        'ما الذي تريد منا أن نبنيه؟',
      ),
    ),
    why: longText(
      'frwhy',
      tx(
        'What problem would it solve for you?',
        'Bu senin için hangi sorunu çözer?',
        '¿Qué problema te resolvería?',
        'ما المشكلة التي سيحلّها لك؟',
      ),
      { required: false },
    ),
    need: single(
      'frneed',
      tx(
        'How important is it to you?',
        'Bu senin için ne kadar önemli?',
        '¿Qué importancia tiene para ti?',
        'ما مدى أهميته بالنسبة لك؟',
      ),
      list(
        ['Nice to have', 'Important', 'I can’t work without it'],
        ['Olsa güzel olur', 'Önemli', 'Onsuz çalışamam'],
        ['Estaría bien', 'Importante', 'No puedo trabajar sin ello'],
        ['من الجيد وجوده', 'مهم', 'لا أستطيع العمل بدونه'],
      ),
    ),
    contact: yesNo(
      'frcontact',
      tx(
        'Can we contact you about it?',
        'Bu konuda seninle iletişime geçebilir miyiz?',
        '¿Podemos contactarte sobre esto?',
        'هل يمكننا التواصل معك بشأنه؟',
      ),
    ),
    email: email(
      'frmail',
      tx('What’s your email?', 'E-postan ne?', '¿Cuál es tu correo?', 'ما بريدك الإلكتروني؟'),
    ),
  }

  const featureRequest: FormTemplate = {
    id: 'feature-request',
    title: tx('Feature request', 'Özellik isteği', 'Solicitud de funcionalidad', 'طلب ميزة'),
    description: tx(
      'What to build, why it matters, and an email only if they want a reply.',
      'Ne yapılmalı, neden önemli, ve sadece cevap isterlerse bir e-posta.',
      'Qué crear, por qué importa y un correo solo si quieren respuesta.',
      'ما الذي يُبنى، ولماذا يهم، وبريد إلكتروني فقط إن أرادوا ردًا.',
    ),
    content: formContent(
      Object.values(fr),
      // No contact wanted: don't ask for an email.
      [rule('frnomail', fr.contact.id, { operator: 'is', value: false }, END)],
      'iris',
      {
        thankYou: {
          title: tx(
            'Thanks for the idea!',
            'Fikrin için teşekkürler!',
            '¡Gracias por la idea!',
            'شكرًا على الفكرة!',
          ),
          description: tx(
            'Every request is read by the people who build the product.',
            'Her isteği ürünü yapan kişiler okuyor.',
            'Cada solicitud la leen las personas que construyen el producto.',
            'كل طلب يقرؤه الأشخاص الذين يبنون المنتج.',
          ),
        },
      },
      locale,
    ),
  }

  return [
    holidayParty,
    secretSanta,
    teamFeedback,
    newYearGoals,
    customerSurvey,
    eventFeedback,
    contactForm,
    workshopSignup,
    jobApplication,
    featureRequest,
  ]
}

const pickers: Record<Locale, Tx> = {
  en: (en) => en,
  tr: (_, tr) => tr,
  es: (_, __, es) => es,
  ar: (_, __, ___, ar) => ar,
}

const BY_LOCALE = Object.fromEntries(
  LOCALES.map((locale) => [locale, build(pickers[locale], locale)]),
) as Record<Locale, FormTemplate[]>

/** Every template, written in this language. */
export const formTemplates = (locale: Locale = DEFAULT_LOCALE) => BY_LOCALE[locale]

export const findTemplate = (id: string, locale: Locale = DEFAULT_LOCALE) =>
  formTemplates(locale).find((t) => t.id === id)

/** Templates for a given day: the ones in season first, then everything else. */
export function templatesFor(day: Date, locale: Locale = DEFAULT_LOCALE) {
  const month = day.getMonth() + 1
  const inSeason = (t: FormTemplate) => !!t.months?.includes(month)
  const all = formTemplates(locale)
  return { season: all.filter(inSeason), rest: all.filter((t) => !inSeason(t)) }
}
