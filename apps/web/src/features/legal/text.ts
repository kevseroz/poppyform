import type { Locale } from '@poppyform/shared'

/**
 * The Privacy and Terms pages in every language. They load only with those pages, so the
 * rest of the app doesn't carry them. In the text, **bold** is bold and {mail} is the
 * contact address as a link.
 */

export type LegalSection = {
  title: string
  /** Paragraphs, shown first. */
  text?: string[]
  /** A bulleted list. */
  list?: string[]
  /** A paragraph after the list. */
  after?: string
}

export type LegalPageText = { title: string; intro: string; sections: LegalSection[] }

export type LegalText = {
  /** "Last updated {date}" */
  updated: string
  /** Shown on translations: the English version is the one that applies. */
  translationNote?: string
  privacy: LegalPageText
  terms: LegalPageText
}

/** When the text last changed (ISO date), shown in each language's date format. */
export const UPDATED = '2026-12-04'

const en: LegalText = {
  updated: 'Last updated {date}',
  privacy: {
    title: 'Privacy',
    intro:
      'Poppyform collects as little as it can: what it needs to give you an account and keep your forms and their answers. No ads, no tracking, and nothing is sold.',
    sections: [
      {
        title: 'What we collect',
        list: [
          '**Your account:** your name, email address, password and the language you chose. The password is stored only as a one-way hash, so nobody can read it, including us.',
          '**Your forms:** the questions, settings and designs you create, and the responses they receive.',
          '**When someone fills in a form:** their answers, when they started and finished, and whether they used a phone or a computer. We don’t store their IP address, name or email unless the form asks for it.',
          '**Technical data:** to stop abuse, your IP address is checked for a short time against limits on sign-ins and submissions. It is kept in memory, not saved. Our hosting providers may keep short request logs.',
        ],
      },
      {
        title: 'Cookies and browser storage',
        list: [
          'One cookie keeps you logged in. It’s needed for the site to work, so there is no cookie banner.',
          'Your browser remembers light or dark mode and your language. While you fill in a form, your answers are kept in that browser tab so a refresh doesn’t lose them, and they’re gone when the tab closes.',
          'No analytics, advertising or tracking cookies.',
        ],
      },
      {
        title: 'Why we use it',
        text: [
          'Only to run Poppyform: to log you in, save your forms, collect responses and show you your results. We don’t send marketing emails and don’t sell or share your data. Poppyform runs on trusted hosting providers that store and process the data for us, under their own data protection terms; some of them are outside Turkey.',
        ],
      },
      {
        title: 'How long we keep it',
        list: [
          'Your account and forms: until you delete them. Deleting your account (account menu → Delete account) removes your forms and all their responses straight away.',
          'Demo accounts: deleted automatically after 24 hours.',
          'Deleted data can stay for a short time in the database provider’s automatic backups, then disappears.',
        ],
      },
      {
        title: 'If you filled in someone’s form',
        text: [
          'The person who made the form decides what it asks and what happens to the answers. Poppyform only stores them on their behalf. To see, change or delete your answers, contact the form’s owner. If you can’t reach them, write to {mail}.',
        ],
      },
      {
        title: 'Your rights',
        text: [
          'You can see, correct, export or delete your data. Most of it is in your account; for anything else, write to {mail} and we’ll answer within 30 days. You can also complain to your data protection authority (in Turkey, KVKK; in the EU, your country’s authority).',
        ],
      },
      {
        title: 'Children',
        text: [
          'Poppyform isn’t meant for children under 16, and they shouldn’t create an account.',
        ],
      },
      {
        title: 'Changes',
        text: [
          'If this page changes, the date at the top changes too. For a big change, we’ll say so on the site first.',
        ],
      },
      { title: 'Contact', text: ['Questions about privacy: {mail}.'] },
    ],
  },
  terms: {
    title: 'Terms',
    intro:
      'The short version: Poppyform is free, provided as it is, and you’re responsible for the forms you make and how you use the answers.',
    sections: [
      {
        title: 'Using Poppyform',
        list: [
          'You need to be at least 16 to create an account.',
          'Keep your password to yourself. You’re responsible for what happens in your account.',
          'You can stop using Poppyform and delete your account at any time.',
        ],
      },
      {
        title: 'Your content',
        text: [
          'Your forms and the responses they collect belong to you. We store and show them only to run the service. If you collect answers from people, tell them what you’re collecting and why, and follow the privacy laws that apply to you.',
        ],
      },
      {
        title: 'Not allowed',
        list: [
          'Asking for passwords, bank card numbers or other login or payment details.',
          'Pretending to be another person or company, phishing, spam or scams.',
          'Illegal, hateful or harassing content.',
          'Collecting sensitive information (such as health data) without the person’s clear permission.',
          'Attacking, overloading or trying to break into the service.',
        ],
        after: 'Forms or accounts that break these rules can be removed without notice.',
      },
      {
        title: 'No guarantees',
        text: [
          'Poppyform is free and provided “as is”. We do our best to keep it running and your data safe, but we can’t promise it will always be available or free of errors. Keep your own copy of anything important (responses can be downloaded as CSV). As far as the law allows, we aren’t responsible for losses caused by using or not being able to use the service. The service may change or end; if it ends, we’ll give notice on the site so you can download your data.',
        ],
      },
      {
        title: 'Changes',
        text: [
          'If these terms change, the date at the top changes too. Using Poppyform after that means you accept the new version.',
        ],
      },
      { title: 'Contact', text: ['Questions: {mail}.'] },
    ],
  },
}

const tr: LegalText = {
  updated: 'Son güncelleme: {date}',
  translationNote:
    'Bu metin İngilizce aslının çevirisidir. Aralarında bir fark olursa İngilizce metin geçerlidir.',
  privacy: {
    title: 'Gizlilik',
    intro:
      'Poppyform olabildiğince az veri toplar: sana bir hesap vermek, formlarını ve cevaplarını saklamak için gerekenleri. Reklam yok, takip yok, hiçbir şey satılmaz.',
    sections: [
      {
        title: 'Ne topluyoruz',
        list: [
          '**Hesabın:** adın, e-posta adresin, şifren ve seçtiğin dil. Şifren yalnızca tek yönlü bir özet (hash) olarak saklanır; biz dahil kimse onu okuyamaz.',
          '**Formların:** oluşturduğun sorular, ayarlar ve tasarımlar ile formlarına gelen cevaplar.',
          '**Biri bir formu doldurduğunda:** cevapları, ne zaman başlayıp bitirdiği ve telefon mu bilgisayar mı kullandığı. Form sormadıkça IP adresini, adını ya da e-postasını saklamayız.',
          '**Teknik veriler:** kötüye kullanımı önlemek için IP adresin, giriş ve gönderim sınırlarına karşı kısa bir süre kontrol edilir. Bellekte tutulur, kaydedilmez. Barındırma sağlayıcılarımız kısa süreli istek kayıtları tutabilir.',
        ],
      },
      {
        title: 'Çerezler ve tarayıcı depolaması',
        list: [
          'Oturumunu açık tutan tek bir çerez var. Sitenin çalışması için gerekli olduğundan çerez bildirimi yok.',
          'Tarayıcın açık ya da koyu temayı ve dilini hatırlar. Bir formu doldururken cevapların o sekmede tutulur, böylece sayfayı yenilemek onları silmez; sekme kapanınca silinirler.',
          'Analiz, reklam ya da takip çerezi yok.',
        ],
      },
      {
        title: 'Neden kullanıyoruz',
        text: [
          'Sadece Poppyform’u çalıştırmak için: giriş yapmanı sağlamak, formlarını kaydetmek, cevapları toplamak ve sonuçlarını göstermek. Pazarlama e-postası göndermeyiz, verilerini satmayız ya da paylaşmayız. Poppyform, verileri bizim adımıza kendi veri koruma koşullarıyla saklayan ve işleyen güvenilir barındırma sağlayıcılarında çalışır; bunların bir kısmı Türkiye dışındadır.',
        ],
      },
      {
        title: 'Ne kadar süre saklıyoruz',
        list: [
          'Hesabın ve formların: sen silene kadar. Hesabını silmek (hesap menüsü → Hesabı sil) formlarını ve tüm cevaplarını hemen siler.',
          'Demo hesaplar: 24 saat sonra otomatik olarak silinir.',
          'Silinen veriler, veritabanı sağlayıcısının otomatik yedeklerinde kısa bir süre kalabilir, sonra yok olur.',
        ],
      },
      {
        title: 'Birinin formunu doldurduysan',
        text: [
          'Formun ne soracağına ve cevaplara ne olacağına formu hazırlayan kişi karar verir. Poppyform cevapları yalnızca onun adına saklar. Cevaplarını görmek, değiştirmek ya da silmek için formun sahibiyle iletişime geç. Ona ulaşamazsan {mail} adresine yaz.',
        ],
      },
      {
        title: 'Hakların',
        text: [
          'Verilerini görebilir, düzeltebilir, dışa aktarabilir ya da silebilirsin. Çoğu hesabında; geri kalanı için {mail} adresine yaz, 30 gün içinde cevap veririz. Veri koruma otoritesine de şikâyette bulunabilirsin (Türkiye’de KVKK, AB’de ülkenin otoritesi).',
        ],
      },
      {
        title: 'Çocuklar',
        text: ['Poppyform 16 yaşından küçükler için değildir; hesap oluşturmamalıdırlar.'],
      },
      {
        title: 'Değişiklikler',
        text: [
          'Bu sayfa değişirse en üstteki tarih de değişir. Büyük bir değişiklik olursa önce sitede duyururuz.',
        ],
      },
      { title: 'İletişim', text: ['Gizlilikle ilgili soruların için: {mail}.'] },
    ],
  },
  terms: {
    title: 'Kullanım koşulları',
    intro:
      'Kısaca: Poppyform ücretsizdir, olduğu gibi sunulur; oluşturduğun formlardan ve cevapları nasıl kullandığından sen sorumlusun.',
    sections: [
      {
        title: 'Poppyform’u kullanmak',
        list: [
          'Hesap oluşturmak için en az 16 yaşında olmalısın.',
          'Şifreni kimseyle paylaşma. Hesabında olanlardan sen sorumlusun.',
          'Poppyform’u istediğin zaman kullanmayı bırakabilir ve hesabını silebilirsin.',
        ],
      },
      {
        title: 'İçeriğin',
        text: [
          'Formların ve topladıkları cevaplar sana aittir. Onları yalnızca hizmeti çalıştırmak için saklar ve gösteririz. İnsanlardan cevap topluyorsan neyi neden topladığını onlara söyle ve sana uygulanan gizlilik yasalarına uy.',
        ],
      },
      {
        title: 'İzin verilmeyenler',
        list: [
          'Şifre, banka kartı numarası ya da başka giriş veya ödeme bilgileri istemek.',
          'Başka bir kişi ya da şirket gibi davranmak, oltalama (phishing), spam ya da dolandırıcılık.',
          'Yasa dışı, nefret içeren ya da taciz edici içerik.',
          'Hassas bilgileri (örneğin sağlık verileri) kişinin açık izni olmadan toplamak.',
          'Hizmete saldırmak, aşırı yük bindirmek ya da sızmaya çalışmak.',
        ],
        after: 'Bu kuralları çiğneyen formlar ya da hesaplar haber verilmeden kaldırılabilir.',
      },
      {
        title: 'Garanti yok',
        text: [
          'Poppyform ücretsizdir ve “olduğu gibi” sunulur. Çalışır durumda tutmak ve verilerini güvende tutmak için elimizden geleni yaparız, ama her zaman erişilebilir ya da hatasız olacağına söz veremeyiz. Önemli olan her şeyin bir kopyasını sakla (cevaplar CSV olarak indirilebilir). Yasaların izin verdiği ölçüde, hizmeti kullanmaktan ya da kullanamamaktan doğan kayıplardan sorumlu değiliz. Hizmet değişebilir ya da sona erebilir; sona ererse verilerini indirebilmen için sitede önceden duyururuz.',
        ],
      },
      {
        title: 'Değişiklikler',
        text: [
          'Bu koşullar değişirse en üstteki tarih de değişir. Bundan sonra Poppyform’u kullanmak yeni hâlini kabul ettiğin anlamına gelir.',
        ],
      },
      { title: 'İletişim', text: ['Soruların için: {mail}.'] },
    ],
  },
}

const es: LegalText = {
  updated: 'Última actualización: {date}',
  translationNote:
    'Este texto es una traducción del original en inglés. Si hay alguna diferencia, prevalece la versión en inglés.',
  privacy: {
    title: 'Privacidad',
    intro:
      'Poppyform recoge lo mínimo posible: lo necesario para darte una cuenta y guardar tus formularios y sus respuestas. Sin anuncios, sin rastreo y sin vender nada.',
    sections: [
      {
        title: 'Qué recogemos',
        list: [
          '**Tu cuenta:** tu nombre, tu correo electrónico, tu contraseña y el idioma que elegiste. La contraseña se guarda solo como un hash de un solo sentido, así que nadie puede leerla, ni siquiera nosotros.',
          '**Tus formularios:** las preguntas, los ajustes y los diseños que creas, y las respuestas que reciben.',
          '**Cuando alguien rellena un formulario:** sus respuestas, cuándo empezó y terminó, y si usó un móvil o un ordenador. No guardamos su dirección IP, su nombre ni su correo salvo que el formulario los pida.',
          '**Datos técnicos:** para evitar abusos, tu dirección IP se comprueba durante poco tiempo frente a los límites de inicios de sesión y envíos. Se mantiene en memoria y no se guarda. Nuestros proveedores de alojamiento pueden conservar registros breves de las peticiones.',
        ],
      },
      {
        title: 'Cookies y almacenamiento del navegador',
        list: [
          'Una sola cookie mantiene tu sesión iniciada. Es necesaria para que el sitio funcione, por eso no hay aviso de cookies.',
          'Tu navegador recuerda el modo claro u oscuro y tu idioma. Mientras rellenas un formulario, tus respuestas se guardan en esa pestaña para que recargar no las borre, y desaparecen al cerrarla.',
          'Sin cookies de analítica, publicidad ni rastreo.',
        ],
      },
      {
        title: 'Para qué los usamos',
        text: [
          'Solo para que Poppyform funcione: para que inicies sesión, guardar tus formularios, recoger respuestas y mostrarte tus resultados. No enviamos correos de marketing ni vendemos o compartimos tus datos. Poppyform funciona sobre proveedores de alojamiento de confianza que guardan y tratan los datos por nosotros, con sus propias condiciones de protección de datos; algunos están fuera de Turquía.',
        ],
      },
      {
        title: 'Cuánto tiempo los guardamos',
        list: [
          'Tu cuenta y tus formularios: hasta que los elimines. Eliminar tu cuenta (menú de la cuenta → Eliminar cuenta) borra al instante tus formularios y todas sus respuestas.',
          'Cuentas de demostración: se eliminan automáticamente a las 24 horas.',
          'Los datos eliminados pueden permanecer poco tiempo en las copias de seguridad automáticas del proveedor de la base de datos y después desaparecen.',
        ],
      },
      {
        title: 'Si rellenaste el formulario de otra persona',
        text: [
          'Quien creó el formulario decide qué pregunta y qué pasa con las respuestas. Poppyform solo las guarda en su nombre. Para ver, cambiar o eliminar tus respuestas, contacta con el propietario del formulario. Si no puedes contactarlo, escribe a {mail}.',
        ],
      },
      {
        title: 'Tus derechos',
        text: [
          'Puedes ver, corregir, exportar o eliminar tus datos. La mayoría están en tu cuenta; para lo demás, escribe a {mail} y te responderemos en 30 días. También puedes reclamar ante tu autoridad de protección de datos (en Turquía, la KVKK; en la UE, la autoridad de tu país).',
        ],
      },
      {
        title: 'Menores',
        text: [
          'Poppyform no está pensado para menores de 16 años, y no deberían crear una cuenta.',
        ],
      },
      {
        title: 'Cambios',
        text: [
          'Si esta página cambia, también cambia la fecha de arriba. Si es un cambio importante, lo avisaremos antes en el sitio.',
        ],
      },
      { title: 'Contacto', text: ['Preguntas sobre privacidad: {mail}.'] },
    ],
  },
  terms: {
    title: 'Términos',
    intro:
      'En resumen: Poppyform es gratuito, se ofrece tal cual y tú eres responsable de los formularios que creas y de cómo usas las respuestas.',
    sections: [
      {
        title: 'Usar Poppyform',
        list: [
          'Necesitas tener al menos 16 años para crear una cuenta.',
          'No compartas tu contraseña. Eres responsable de lo que ocurra en tu cuenta.',
          'Puedes dejar de usar Poppyform y eliminar tu cuenta en cualquier momento.',
        ],
      },
      {
        title: 'Tu contenido',
        text: [
          'Tus formularios y las respuestas que recogen te pertenecen. Solo los guardamos y mostramos para prestar el servicio. Si recoges respuestas de otras personas, diles qué recoges y para qué, y cumple las leyes de privacidad que te correspondan.',
        ],
      },
      {
        title: 'No está permitido',
        list: [
          'Pedir contraseñas, números de tarjeta u otros datos de acceso o de pago.',
          'Hacerse pasar por otra persona o empresa, phishing, spam o estafas.',
          'Contenido ilegal, de odio o de acoso.',
          'Recoger información sensible (como datos de salud) sin el permiso claro de la persona.',
          'Atacar, sobrecargar o intentar entrar en el servicio.',
        ],
        after: 'Los formularios o cuentas que incumplan estas reglas pueden eliminarse sin aviso.',
      },
      {
        title: 'Sin garantías',
        text: [
          'Poppyform es gratuito y se ofrece “tal cual”. Hacemos lo posible para que funcione y tus datos estén seguros, pero no podemos prometer que esté siempre disponible o libre de errores. Guarda tu propia copia de lo importante (las respuestas se pueden descargar en CSV). En la medida en que lo permita la ley, no somos responsables de las pérdidas causadas por usar o no poder usar el servicio. El servicio puede cambiar o terminar; si termina, lo avisaremos en el sitio para que puedas descargar tus datos.',
        ],
      },
      {
        title: 'Cambios',
        text: [
          'Si estos términos cambian, también cambia la fecha de arriba. Seguir usando Poppyform después significa que aceptas la nueva versión.',
        ],
      },
      { title: 'Contacto', text: ['Preguntas: {mail}.'] },
    ],
  },
}

const ar: LegalText = {
  updated: 'آخر تحديث: {date}',
  translationNote:
    'هذا النص ترجمة للأصل الإنجليزي. إذا وُجد أي اختلاف، فالنسخة الإنجليزية هي المعتمدة.',
  privacy: {
    title: 'الخصوصية',
    intro:
      'يجمع Poppyform أقل قدر ممكن من البيانات: ما يحتاجه ليمنحك حسابًا ويحفظ نماذجك وإجاباتها. لا إعلانات، ولا تتبّع، ولا بيع لأي شيء.',
    sections: [
      {
        title: 'ما الذي نجمعه',
        list: [
          '**حسابك:** اسمك وبريدك الإلكتروني وكلمة المرور واللغة التي اخترتها. تُحفظ كلمة المرور فقط كتجزئة أحادية الاتجاه، فلا يستطيع أحد قراءتها، بما في ذلك نحن.',
          '**نماذجك:** الأسئلة والإعدادات والتصاميم التي تنشئها، والإجابات التي تتلقاها.',
          '**عندما يملأ شخص ما نموذجًا:** إجاباته، ومتى بدأ وانتهى، وهل استخدم هاتفًا أم حاسوبًا. لا نحفظ عنوان IP الخاص به ولا اسمه ولا بريده إلا إذا طلبها النموذج.',
          '**البيانات التقنية:** لمنع إساءة الاستخدام، يُفحص عنوان IP الخاص بك لفترة قصيرة مقابل حدود تسجيل الدخول والإرسال. يُحفظ في الذاكرة ولا يُخزَّن. قد يحتفظ مزودو الاستضافة لدينا بسجلات قصيرة للطلبات.',
        ],
      },
      {
        title: 'ملفات تعريف الارتباط وتخزين المتصفح',
        list: [
          'ملف تعريف ارتباط واحد يبقيك مسجّل الدخول. وهو ضروري لعمل الموقع، لذلك لا توجد لافتة لملفات تعريف الارتباط.',
          'يتذكر متصفحك الوضع الفاتح أو الداكن ولغتك. أثناء تعبئة نموذج تُحفظ إجاباتك في علامة التبويب تلك حتى لا تضيع عند إعادة التحميل، وتختفي عند إغلاقها.',
          'لا ملفات تعريف ارتباط للتحليلات أو الإعلانات أو التتبّع.',
        ],
      },
      {
        title: 'لماذا نستخدمها',
        text: [
          'فقط لتشغيل Poppyform: لتسجيل دخولك، وحفظ نماذجك، وجمع الإجابات، وعرض نتائجك. لا نرسل رسائل تسويقية ولا نبيع بياناتك أو نشاركها. يعمل Poppyform لدى مزودي استضافة موثوقين يخزنون البيانات ويعالجونها نيابةً عنا وفق شروطهم الخاصة لحماية البيانات؛ وبعضهم خارج تركيا.',
        ],
      },
      {
        title: 'مدة الاحتفاظ بها',
        list: [
          'حسابك ونماذجك: حتى تحذفها. حذف حسابك (قائمة الحساب ← حذف الحساب) يزيل نماذجك وكل إجاباتها فورًا.',
          'الحسابات التجريبية: تُحذف تلقائيًا بعد 24 ساعة.',
          'قد تبقى البيانات المحذوفة لفترة قصيرة في النسخ الاحتياطية التلقائية لمزود قاعدة البيانات، ثم تختفي.',
        ],
      },
      {
        title: 'إذا ملأت نموذج شخص آخر',
        text: [
          'الشخص الذي أنشأ النموذج هو من يقرر ما يسأله وما يحدث للإجابات. يحفظها Poppyform نيابةً عنه فقط. لرؤية إجاباتك أو تغييرها أو حذفها، تواصل مع صاحب النموذج. وإن لم تستطع الوصول إليه، فاكتب إلى {mail}.',
        ],
      },
      {
        title: 'حقوقك',
        text: [
          'يمكنك رؤية بياناتك أو تصحيحها أو تصديرها أو حذفها. معظمها موجود في حسابك؛ ولأي شيء آخر اكتب إلى {mail} وسنرد خلال 30 يومًا. يمكنك أيضًا تقديم شكوى إلى سلطة حماية البيانات (في تركيا KVKK، وفي الاتحاد الأوروبي سلطة بلدك).',
        ],
      },
      {
        title: 'الأطفال',
        text: ['Poppyform غير مخصص للأطفال دون 16 عامًا، ولا ينبغي لهم إنشاء حساب.'],
      },
      {
        title: 'التغييرات',
        text: [
          'إذا تغيّرت هذه الصفحة يتغيّر التاريخ في الأعلى أيضًا. وإذا كان التغيير كبيرًا فسنعلن عنه في الموقع أولًا.',
        ],
      },
      { title: 'التواصل', text: ['أسئلة حول الخصوصية: {mail}.'] },
    ],
  },
  terms: {
    title: 'الشروط',
    intro:
      'باختصار: Poppyform مجاني ويُقدَّم كما هو، وأنت مسؤول عن النماذج التي تنشئها وعن طريقة استخدامك للإجابات.',
    sections: [
      {
        title: 'استخدام Poppyform',
        list: [
          'يجب أن يكون عمرك 16 عامًا على الأقل لإنشاء حساب.',
          'احتفظ بكلمة المرور لنفسك. أنت مسؤول عمّا يحدث في حسابك.',
          'يمكنك التوقف عن استخدام Poppyform وحذف حسابك في أي وقت.',
        ],
      },
      {
        title: 'محتواك',
        text: [
          'نماذجك والإجابات التي تجمعها ملك لك. نحفظها ونعرضها فقط لتشغيل الخدمة. إذا جمعت إجابات من الناس، فأخبرهم بما تجمعه ولماذا، والتزم بقوانين الخصوصية التي تنطبق عليك.',
        ],
      },
      {
        title: 'غير مسموح',
        list: [
          'طلب كلمات المرور أو أرقام البطاقات المصرفية أو أي بيانات دخول أو دفع أخرى.',
          'انتحال صفة شخص أو شركة أخرى، أو التصيّد الاحتيالي، أو الرسائل المزعجة، أو الاحتيال.',
          'المحتوى غير القانوني أو المحرّض على الكراهية أو المسيء.',
          'جمع معلومات حساسة (مثل البيانات الصحية) دون إذن واضح من الشخص.',
          'مهاجمة الخدمة أو إثقالها أو محاولة اختراقها.',
        ],
        after: 'قد تُزال النماذج أو الحسابات التي تخالف هذه القواعد دون إشعار.',
      },
      {
        title: 'لا ضمانات',
        text: [
          'Poppyform مجاني ويُقدَّم “كما هو”. نبذل قصارى جهدنا لإبقائه يعمل وبياناتك آمنة، لكن لا يمكننا أن نعد بأنه سيكون متاحًا دائمًا أو خاليًا من الأخطاء. احتفظ بنسختك الخاصة من كل ما هو مهم (يمكن تنزيل الإجابات بصيغة CSV). وبالقدر الذي يسمح به القانون، لسنا مسؤولين عن الخسائر الناتجة عن استخدام الخدمة أو تعذّر استخدامها. قد تتغير الخدمة أو تنتهي؛ وإن انتهت فسنعلن ذلك في الموقع مسبقًا لتتمكن من تنزيل بياناتك.',
        ],
      },
      {
        title: 'التغييرات',
        text: [
          'إذا تغيّرت هذه الشروط يتغيّر التاريخ في الأعلى أيضًا. واستمرارك في استخدام Poppyform بعد ذلك يعني قبولك للنسخة الجديدة.',
        ],
      },
      { title: 'التواصل', text: ['للأسئلة: {mail}.'] },
    ],
  },
}

export const LEGAL: Record<Locale, LegalText> = { en, tr, es, ar }
