/*
 * Liwa365 website in Arabic. Optional and self-contained: the app itself is written in English;
 * this file swaps OUR fixed wording for Arabic on screen when Arabic is chosen (js/lang.js), and
 * puts it back when English is chosen. It never changes data, numbers or logic.
 *
 * - Only exact, known sentences (and a few patterns around live numbers, dates and city names)
 *   are translated. Anything not in this list stays in English, so a missing entry can never
 *   break the page. Product names, producer names, stories and pickup points are shown exactly
 *   as entered, except the fictional DEMO data, which has Arabic names in demo mode.
 * - Producer console: headings, tabs, labels and buttons are translated; detailed analysis
 *   sentences (recommendations, breakdowns, Fair Share notes) and the pilot set-up form stay in
 *   English in this version.
 * - The Arabic was written with an AI assistant: have a native speaker check it before relying
 *   on it publicly.
 * Switch off: delete the <script src="js/i18n-site.js"> line (the site stays English), or link
 * with ?lang=en.
 */
(function (root) {
  'use strict';
  const LG = root.LiwaLang; if (!LG || !LG.enabled) return;

  const CITY = { 'Abu Dhabi': 'أبوظبي', 'Al Ain': 'العين', 'Dubai': 'دبي', 'Sharjah / Northern Emirates': 'الشارقة / الإمارات الشمالية', 'Ruwais / Madinat Zayed': 'الرويس / مدينة زايد' };
  const city = c => CITY[c] || c;
  const DAY = { Mon: 'الاثنين', Tue: 'الثلاثاء', Wed: 'الأربعاء', Thu: 'الخميس', Fri: 'الجمعة', Sat: 'السبت', Sun: 'الأحد' };
  const MON = { Jan: 'يناير', Feb: 'فبراير', Mar: 'مارس', Apr: 'أبريل', May: 'مايو', Jun: 'يونيو', Jul: 'يوليو', Aug: 'أغسطس', Sep: 'سبتمبر', Oct: 'أكتوبر', Nov: 'نوفمبر', Dec: 'ديسمبر',
    January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };
  const dates = s => String(s).replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun), (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/g, (m, d, n, mo, y) => `${DAY[d]}، ${n} ${MON[mo]} ${y}`);
  const n = (k, one, many) => (k === 1 ? one : many); // used only where Arabic wording stays correct

  /* Run and reservation statuses, harvest calendar, categories: same keys as the app. */
  const STATUS = {
    'Taking reservations': 'تقبل الحجوزات', 'Almost enough orders to go ahead': 'اقتربت الطلبات من العدد الكافي للانطلاق',
    'Estimated target reached · awaiting producer review': 'تم بلوغ الهدف التقديري · بانتظار مراجعة المنتج', 'Awaiting producer review': 'بانتظار مراجعة المنتج',
    'Waiting for buyers to reconfirm': 'بانتظار إعادة تأكيد العملاء', 'Approved · awaiting schedule': 'تمت الموافقة · بانتظار تحديد الموعد', 'Scheduled': 'تمت الجدولة',
    'Completed': 'اكتملت', 'Cancelled': 'أُلغيت',
    'Customers asked to reconfirm': 'طُلب من العملاء إعادة التأكيد', 'Approved by the organiser': 'وافق المنظم',
    'Scheduled for delivery': 'مجدولة للتوصيل',
    'Submitted, not yet confirmed': 'مُرسَل، غير مؤكد بعد', 'submitted, not yet confirmed': 'مُرسَل، غير مؤكد بعد', 'Reconfirmed by you': 'أعدتَ تأكيده', 'reconfirmed': 'أُعيد تأكيده', 'cancelled': 'ملغى', 'Not found': 'غير موجود', 'unknown': 'غير معروف',
    'Interest registered · not an order': 'اهتمام مسجّل · وليس طلبًا', 'Withdrawn': 'مسحوب', 'Turned into a reservation': 'تحوّل إلى حجز', 'Not found in the current data': 'غير موجود في البيانات الحالية'
  };
  const STAGE = { Winter: 'الشتاء', Spring: 'الربيع', 'Early summer': 'بداية الصيف', Harvest: 'الحصاد', Fulfilment: 'التوصيل' };
  const STAGE_T = { 'Discover and register interest': 'اكتشف وسجّل اهتمامك', 'Pollination and fruit set': 'التلقيح وعقد الثمار', 'Fruit grows and colours': 'نمو الثمار وتلوّنها', 'Rutab ripens; producers confirm': 'نضج الرطب وتأكيد المنتجين', 'Shared city runs': 'رحلات مشتركة إلى المدن' };
  const st = s => STATUS[s] || s;

  const EXACT = Object.assign({}, STATUS, STAGE, STAGE_T, CITY, {
    /* header, modes, navigation */
    'Skip to content': 'انتقل إلى المحتوى', 'Liwa365 home': 'الصفحة الرئيسية لليوا365', 'Data mode': 'وضع البيانات', 'Demo': 'تجريبي', 'Pilot': 'مباشر',
    'Producers': 'المنتجون', 'For producers': 'للمنتجين', 'Visitor app': 'تطبيق الزوار', 'Back to the visitor app': 'العودة إلى تطبيق الزوار', 'Visitor': 'الزوار', 'Main': 'القائمة الرئيسية',
    'Discover': 'اكتشف', 'Runs': 'الرحلات', 'My Box': 'صندوقي', 'Liwa': 'ليوا',
    'DEMO MODE · fictional producers, prices and orders · not real demand': 'الوضع التجريبي · منتجون وأسعار وطلبات خيالية · ليس طلبًا حقيقيًا',
    'PILOT MODE · real test data · shared database': 'وضع التجربة الحية · بيانات اختبار حقيقية · قاعدة بيانات مشتركة',
    'PILOT MODE · real test data · saved on this device only (shared database not set up)': 'وضع التجربة الحية · بيانات اختبار حقيقية · محفوظة على هذا الجهاز فقط (قاعدة البيانات المشتركة غير مُعدّة)',
    'Liwa365 · One visit. A lasting connection.': 'ليوا365 · زيارة واحدة. صلة دائمة.',
    'Listen': 'استمع', 'Stop': 'إيقاف', 'Listen to the story': 'استمع إلى القصة', 'Back': 'رجوع', 'Continue': 'متابعة', 'Cancel': 'إلغاء', 'Withdraw': 'سحب', 'View run': 'عرض الرحلة',
    /* discover */
    'From the oases of Liwa · Al Dhafra': 'من واحات ليوا · الظفرة', 'A little piece of Liwa, wherever you are.': 'قطعة صغيرة من ليوا، أينما كنت.',
    'Together, bring Liwa to your city. One shared delivery, many local producers.': 'معًا، أحضروا ليوا إلى مدينتكم. توصيل مشترك واحد، ومنتجون محليون كثيرون.',
    'One visit. A lasting connection.': 'زيارة واحدة. صلة دائمة.',
    'Reserve dates, honey and crafts from': 'احجز التمور والعسل والحِرف من', 'several Liwa family producers in one box': 'عدة منتجين من عائلات ليوا في صندوق واحد',
    '. Instead of one costly delivery per order, neighbours in your city': '. بدلًا من توصيل مكلف لكل طلب، يقوم جيرانك في مدينتك', 'unlock one shared trip together': 'بفتح رحلة مشتركة واحدة معًا',
    ', and it only goes ahead when the numbers work for the producer.': '، ولا تتم إلا عندما تكون الأرقام مجدية للمنتج.',
    'Find the run to your city': 'ابحث عن رحلة مدينتك', "Reserve next summer's rutab": 'سجّل اهتمامك برطب الصيف', 'Register interest in summer rutab': 'سجّل اهتمامك برطب الصيف', 'Tasted it in Liwa? Pick it up in your city.': 'تذوّقته في ليوا؟ استلمه في مدينتك.', 'See all city runs': 'كل رحلات المدن', 'Your city': 'مدينتك', 'Where should Liwa come?': 'إلى أين تأتي ليوا؟', 'Choose your city': 'اختر مدينتك',
    'Choose your city to see its run, or tell Liwa what you would like.': 'اختر مدينتك لترى رحلتها، أو أخبر ليوا بما تريد.',
    'No run to your city yet?': 'لا توجد رحلة إلى مدينتك بعد؟', 'What should Liwa bring to your city?': 'ماذا تُحضر ليوا إلى مدينتك؟',
    'Tell producers what you would like. Interest is not a reservation and costs nothing; enough of it can lead to a proposed run.': 'أخبر المنتجين بما تريده. الاهتمام ليس حجزًا ولا يكلّف شيئًا؛ وإذا كان كافيًا قد يؤدي إلى رحلة مقترحة.',
    'Tell Liwa what you want': 'أخبر ليوا بما تريد', 'Not a shop. A shared journey.': 'ليس متجرًا. بل رحلة مشتركة.', 'How a shared run works': 'كيف تعمل الرحلة المشتركة',
    'Fill a Liwa Box': 'املأ صندوق ليوا', 'Mix products from different producers in one reservation. Nothing to pay now.': 'اجمع منتجات من منتجين مختلفين في حجز واحد. لا شيء تدفعه الآن.',
    "Unlock your city's run": 'افتح رحلة مدينتك', 'Each reservation moves the run closer to covering the real cost of the trip from Liwa.': 'كل حجز يقرّب الرحلة من تغطية التكلفة الحقيقية للرحلة من ليوا.',
    'Producer decides, you reconfirm': 'المنتج يقرر، وأنت تعيد التأكيد', 'Reaching the target is not a promise. The producer checks stock, then everyone reconfirms.': 'بلوغ الهدف ليس وعدًا. يتحقق المنتج من المخزون، ثم يعيد الجميع التأكيد.',
    'One trip, one pickup': 'رحلة واحدة، نقطة استلام واحدة', 'One shared run, one pickup point in your city, pay the producer on pickup.': 'رحلة مشتركة واحدة، ونقطة استلام واحدة في مدينتك، وتدفع للمنتج عند الاستلام.',
    'Upcoming city runs': 'رحلات المدن القادمة', 'All runs': 'كل الرحلات', 'Build a box for this run': 'جهّز صندوقًا لهذه الرحلة', 'View this run': 'اعرض هذه الرحلة', 'Invite your city': 'ادعُ مدينتك',
    'From palm to home': 'من النخلة إلى البيت', 'Fresh rutab ripens in summer, six months after the festival. Tell producers now what you would like, and follow the palm through the year.': 'ينضج الرطب الطازج في الصيف، بعد ستة أشهر من المهرجان. أخبر المنتجين الآن بما تريده، وتابع النخلة على مدار العام.',
    'Follow the harvest': 'تابع الحصاد', 'The producers': 'المنتجون', 'Meet the producer': 'تعرّف على المنتج',
    'Demo producers are fictional placeholders, drawn as monograms. Real producers appear only in pilot mode, with their permission.': 'المنتجون في الوضع التجريبي خياليون، ومرسومون بالأحرف الأولى. يظهر المنتجون الحقيقيون في وضع التجربة الحية فقط، وبإذنهم.',
    'Producers who agreed to take part in the pilot.': 'منتجون وافقوا على المشاركة في التجربة.',
    'Living Oasis': 'الواحة الحية', 'Every producer, a palm': 'لكل منتج نخلة', 'Living Oasis: one palm per producer': 'الواحة الحية: نخلة لكل منتج',
    "Each palm grows with real participation in this app: reservations that include the producer's products and interest registered for them. Tap a palm to meet the producer.": 'تنمو كل نخلة بالمشاركة الحقيقية في هذا التطبيق: الحجوزات التي تتضمن منتجات المنتج والاهتمام المسجّل لها. اضغط على نخلة لتتعرف على المنتج.',
    'How Liwa365 works, and what it does not do': 'كيف يعمل ليوا365، وما الذي لا يفعله',
    'Illustration: a Liwa date farm at golden hour, dunes and a road leading to a distant city': 'رسم توضيحي: مزرعة نخيل في ليوا وقت الغروب، وكثبان وطريق يؤدي إلى مدينة بعيدة',
    'Illustration: palms of a Liwa oasis, dunes and a road leading to a distant city': 'رسم توضيحي: نخيل واحة في ليوا وكثبان وطريق يؤدي إلى مدينة بعيدة',
    'No runs yet.': 'لا توجد رحلات بعد.', 'Switch to Demo to see how runs work.': 'انتقل إلى الوضع التجريبي لترى كيف تعمل الرحلات.',
    'A producer or organiser adds real runs in the producer console first.': 'يضيف المنتج أو المنظم الرحلات الحقيقية أولًا في لوحة المنتجين.',
    'In pilot mode, a producer or organiser must add real products and a run first (Producers → Pilot setup).': 'في وضع التجربة الحية، يجب على المنتج أو المنظم إضافة منتجات حقيقية ورحلة أولًا (المنتجون ← إعداد التجربة).',
    'No producers yet.': 'لا يوجد منتجون بعد.', 'In pilot mode, producers are added in the producer console, only with their permission.': 'في وضع التجربة الحية، يُضاف المنتجون في لوحة المنتجين، وبإذنهم فقط.',
    'summer': 'صيفي',
    /* runs */
    'Liwa Runs': 'رحلات ليوا', 'Unlock the journey to your city': 'افتح الطريق إلى مدينتك',
    'The van moves as reservations cover the estimated cost of the trip. Reaching the gate is not a delivery promise: the producer reviews, then everyone reconfirms.': 'تتقدم الشاحنة كلما غطّت الحجوزات التكلفة التقديرية للرحلة. الوصول إلى البوابة ليس وعدًا بالتوصيل: يراجع المنتج، ثم يعيد الجميع التأكيد.',
    'More reservations are needed before the producer can review this run.': 'نحتاج إلى حجوزات أكثر قبل أن يراجع المنتج هذه الرحلة.',
    'The producer still has to check stock and decide. Nothing is confirmed yet.': 'لا يزال على المنتج التحقق من المخزون واتخاذ القرار. لا شيء مؤكد بعد.',
    'Customers are being asked to reconfirm. Only reconfirmed orders count for approval.': 'يُطلب من العملاء إعادة التأكيد. الطلبات المؤكدة فقط تُحتسب للموافقة.',
    'Approved by the organiser. A date, driver and pickup point still have to be scheduled.': 'وافق المنظم. لا يزال يجب تحديد الموعد والسائق ونقطة الاستلام.',
    'Scheduled. Pay on pickup at the pickup point.': 'تمت الجدولة. الدفع عند الاستلام في نقطة الاستلام.', 'This run has been completed.': 'اكتملت هذه الرحلة.', 'This run was cancelled. Nothing is owed.': 'أُلغيت هذه الرحلة. لا يوجد أي مبلغ مستحق.',
    'Build your': 'جهّز', 'Liwa Box': 'صندوق ليوا', 'Illustration. Product drawings are not photos of the real products.': 'رسم توضيحي. رسومات المنتجات ليست صورًا للمنتجات الحقيقية.',
    'Total to pay on pickup': 'المجموع المدفوع عند الاستلام', 'only if the run goes ahead': 'فقط إذا تمت الرحلة', 'Submit reservation': 'أرسل الحجز', 'Submitting…': 'جارٍ الإرسال…',
    'Retry submission (safe, no duplicate)': 'أعد الإرسال (آمن، دون تكرار)',
    'A reservation is a request, not a confirmed order. No name, phone number or payment is collected.': 'الحجز طلب مبدئي، وليس طلبًا مؤكدًا. لا يُجمع أي اسم أو رقم هاتف أو دفعة.',
    'of the estimated target': 'من الهدف التقديري', 'reservations so far': 'حجوزات حتى الآن', 'reservation so far': 'حجز حتى الآن', 'Needed': 'مطلوب', 'Done': 'تم', 'producer approval': 'موافقة المنتج', 'customer reconfirmation': 'إعادة تأكيد العملاء',
    'The van shows': 'تُظهر الشاحنة', 'financial progress': 'التقدم المالي', 'toward the estimated cost of the trip. It is not a vehicle location.': 'نحو التكلفة التقديرية للرحلة. وليست موقع مركبة.',
    'Estimated target': 'الهدف التقديري', 'Producer review': 'مراجعة المنتج', 'You reconfirm': 'إعادة تأكيدك', 'Approved': 'تمت الموافقة', 'Milestones': 'المراحل',
    'Share link': 'شارك الرابط', 'Copy link': 'انسخ الرابط', 'Link copied.': 'تم نسخ الرابط.', 'items': 'قطع', 'item': 'قطعة', 'producers': 'منتجين', 'producer': 'منتج', 'estimate': 'تقديري',
    'Review & submit': 'راجع وأرسل', 'Your Liwa Box is empty': 'صندوق ليوا فارغ', 'Add products below': 'أضف المنتجات أدناه', 'No products on this run yet.': 'لا توجد منتجات في هذه الرحلة بعد.',
    'This run is no longer taking new reservations.': 'هذه الرحلة لم تعد تقبل حجوزات جديدة.', 'This run is no longer taking reservations.': 'هذه الرحلة لم تعد تقبل حجوزات.',
    'Add at least one product.': 'أضف منتجًا واحدًا على الأقل.', 'One reservation can hold at most 30 items. Larger orders: contact the producer directly.': 'يمكن أن يضم الحجز الواحد 30 قطعة كحد أقصى. للطلبات الأكبر: تواصل مع المنتج مباشرة.',
    'Already received. Nothing was added twice.': 'تم الاستلام مسبقًا. لم يُضف شيء مرتين.',
    /* receipt and seal */
    'Community participation receipt': 'إيصال المشاركة المجتمعية', 'Your box is on the journey': 'صندوقك في الطريق', 'Reservation submitted.': 'تم إرسال الحجز.', 'Code': 'الرمز', '. Status:': '. الحالة:',
    'Run': 'الرحلة', 'In your box': 'في صندوقك', 'Producers you are supporting': 'المنتجون الذين تدعمهم', 'Potential purchase value': 'قيمة الشراء المحتملة',
    'paid on pickup only if the run goes ahead. It is not income for any producer until the run is completed.': 'تُدفع عند الاستلام فقط إذا تمت الرحلة. ليست دخلًا لأي منتج حتى تكتمل الرحلة.',
    'The run now': 'الرحلة الآن', 'Next: the producer reviews the run. If it goes ahead you will be asked to reconfirm in “My Box”. Nothing is sent to you automatically, so keep your code.': 'التالي: يراجع المنتج الرحلة. إذا تمت سيُطلب منك إعادة التأكيد في "صندوقي". لا يُرسل إليك شيء تلقائيًا، لذا احتفظ برمزك.',
    'Share reservation via WhatsApp': 'شارك الحجز عبر واتساب', 'Invite others to this run': 'ادعُ آخرين إلى هذه الرحلة', 'Add tentative calendar entry': 'أضف موعدًا مبدئيًا إلى التقويم',
    'Pack · Seal · Join': 'اجمع · اختم · انضم', 'Your box is sealed': 'تم ختم صندوقك', 'Skip animation': 'تخطَّ الحركة', ', saved as reservation': '، محفوظ كحجز',
    'Your reservation has brought Liwa a little closer to your city.': 'حجزك قرّب ليوا قليلًا من مدينتك.', 'Make a postcard': 'اصنع بطاقة بريدية', 'Save picture': 'احفظ الصورة', 'Your postcard shows no reservation code or private link. It is a keepsake, not a confirmation.': 'لا تُظهر بطاقتك رمز الحجز ولا الرابط الخاص. إنها تذكار وليست تأكيدًا.', 'The sealed box means your reservation is saved. Nothing has been packed, paid for or sent.': 'الصندوق المختوم يعني أن حجزك محفوظ. لم يُجهَّز أو يُدفع أو يُرسل أي شيء.', 'The estimated target is reached.': 'تم بلوغ الهدف التقديري.',
    'This is not a confirmed delivery yet: the producer must review and confirm stock, then everyone reconfirms and the organiser approves.': 'هذا ليس توصيلًا مؤكدًا بعد: يجب أن يراجع المنتج ويؤكد المخزون، ثم يعيد الجميع التأكيد ويوافق المنظم.',
    /* harvest */
    'Follow next summer\'s harvest': 'تابع حصاد الصيف القادم', 'Now': 'الآن', 'Sep – Jan': 'سبتمبر – يناير', 'Feb – Apr': 'فبراير – أبريل', 'May': 'مايو', 'Jun': 'يونيو', 'Jul – Aug': 'يوليو – أغسطس',
    'Festival season. You meet producers and say what you would like from the next harvest. Palms rest after the last harvest and are pruned and cleaned.': 'موسم المهرجان. تلتقي بالمنتجين وتخبرهم بما تريده من الحصاد القادم. ترتاح النخيل بعد آخر حصاد وتُقلَّم وتُنظَّف.',
    'Farmers pollinate the female palms by hand, usually in February and March. Small green fruit (hababouk, then kimri) starts to form.': 'يلقّح المزارعون النخيل الأنثى يدويًا، عادةً في فبراير ومارس. تبدأ الثمار الخضراء الصغيرة (الحبابوك ثم الكمري) بالتكوّن.',
    'Bunches are thinned and supported. Fruit swells and turns yellow or red (the khalal stage).': 'تُخفَّف العذوق وتُسنَد. تكبر الثمار وتتحول إلى الأصفر أو الأحمر (مرحلة الخلال).',
    'Fruit softens into rutab, starting with early varieties. Only now can a producer confirm what they will actually have, and at what price.': 'تلين الثمار وتصبح رطبًا، بدءًا بالأصناف المبكرة. الآن فقط يستطيع المنتج تأكيد ما سيتوفر لديه فعلًا وبأي سعر.',
    'If enough people reconfirm, a shared run can carry fresh rutab to your city. The Liwa Dates Festival usually takes place in July.': 'إذا أعاد عدد كافٍ من الناس التأكيد، يمكن لرحلة مشتركة أن تحمل الرطب الطازج إلى مدينتك. يُقام مهرجان ليوا للرطب عادةً في يوليو.',
    ', by the calendar,': '، حسب التقويم،',
    '. Estimated rutab harvest window: roughly late June to August, depending on variety and farm.': '. موعد حصاد الرطب التقديري: تقريبًا من أواخر يونيو إلى أغسطس، حسب الصنف والمزرعة.',
    'The timeline follows the typical UAE date-palm calendar. It is general information,': 'يتبع هذا الخط الزمني التقويم المعتاد للنخيل في الإمارات. إنها معلومات عامة،', 'not a report from a specific farm': 'وليست تقريرًا من مزرعة بعينها',
    '. Farm-specific updates are not available in this version.': '. تحديثات المزارع غير متاحة في هذه النسخة.',
    'Register interest in the summer harvest': 'سجّل اهتمامك بحصاد الصيف',
    'Non-binding and anonymous. It helps producers see demand by city before the harvest. It is': 'غير ملزم ومجهول الهوية. يساعد المنتجين على رؤية الطلب حسب المدينة قبل الحصاد. إنه', 'not': 'ليس',
    'an order; prices and availability can change, and you will be asked to confirm later. No reminders are sent: save your reference to come back.': 'طلبًا؛ قد تتغير الأسعار والتوفر، وسيُطلب منك التأكيد لاحقًا. لا تُرسل تذكيرات: احفظ رقمك المرجعي لتعود لاحقًا.',
    'Product': 'المنتج', 'Boxes': 'الصناديق', 'City': 'المدينة', 'Register interest': 'سجّل الاهتمام', 'Your harvest journeys': 'رحلات حصادك',
    'No harvest interest from this phone yet. Register below, then come back here or look up your reference in My Box.': 'لا يوجد اهتمام بالحصاد من هذا الهاتف بعد. سجّل أدناه، ثم عد إلى هنا أو ابحث عن رقمك المرجعي في صندوقي.',
    'Your saved producers': 'المنتجون المحفوظون', "Farm facts come from the producer's own profile. The timeline above is the general calendar.": 'معلومات المزرعة من الملف الشخصي للمنتج نفسه. الخط الزمني أعلاه هو التقويم العام.',
    'Save a producer from their profile to keep them here: their harvest window, open runs and any updates they publish.': 'احفظ منتجًا من ملفه ليبقى هنا: موعد حصاده، والرحلات المفتوحة، وأي تحديثات ينشرها.',
    'Interest so far': 'الاهتمام حتى الآن', 'Boxes of interest': 'صناديق الاهتمام', 'Interest only. Not orders.': 'اهتمام فقط. وليست طلبات.', 'No interest registered yet.': 'لم يُسجَّل أي اهتمام بعد.',
    'Choose a product.': 'اختر منتجًا.', 'Choose between 1 and 10 boxes.': 'اختر بين 1 و10 صناديق.', 'No summer products have been added by a producer yet.': 'لم يُضف أي منتج صيفي بعد.',
    'Producer updates: none. This version has no farm update feature; prices and quantities are confirmed only at harvest.': 'تحديثات المنتج: لا توجد. لا تتضمن هذه النسخة تحديثات المزارع؛ تُؤكَّد الأسعار والكميات عند الحصاد فقط.',
    'Open My Box': 'افتح صندوقي', 'View profile': 'اعرض الملف', 'No season information yet.': 'لا توجد معلومات عن المواسم بعد.',
    /* my box */
    'Your reservations and harvest interest': 'حجوزاتك واهتمامك بالحصاد', 'On this device': 'على هذا الجهاز', 'Your box is empty.': 'صندوقك فارغ.',
    'Reservations and harvest interest made on this phone appear here.': 'تظهر هنا الحجوزات والاهتمام بالحصاد المسجّلة من هذا الهاتف.', 'Find a run': 'ابحث عن رحلة',
    'If you clear your browser data you can no longer cancel from this device.': 'إذا مسحت بيانات المتصفح فلن تتمكن من الإلغاء من هذا الجهاز.', 'Look up a reference': 'ابحث برقم مرجعي',
    'Check the current status of any reservation or harvest interest by its 8-character reference. Looking up does not let you change it; only the phone that made it can.': 'تحقق من الحالة الحالية لأي حجز أو اهتمام بالحصاد عبر رقمه المرجعي المكوّن من 8 أحرف. البحث لا يسمح لك بتغييره؛ وحده الهاتف الذي أنشأه يستطيع ذلك.',
    'Reference': 'الرقم المرجعي', 'Look up': 'ابحث', 'e.g. 3F9A1C2B': 'مثال: \u20683F9A1C2B\u2069', 'City wish': 'أمنية مدينة', 'Harvest interest': 'اهتمام بالحصاد',
    'The producer has reviewed this run. Please reconfirm if you still want your box, or cancel.': 'راجع المنتج هذه الرحلة. يرجى إعادة التأكيد إن كنت لا تزال تريد صندوقك، أو الإلغاء.',
    'Reconfirm: I still want this': 'إعادة التأكيد: ما زلت أريده', 'Enter all 8 characters of the reference.': 'أدخل الأحرف الثمانية كاملة للرقم المرجعي.', 'Open the harvest journey': 'افتح رحلة الحصاد',
    'Reservation cancelled.': 'تم إلغاء الحجز.', 'Reservation reconfirmed.': 'تمت إعادة تأكيد الحجز.', 'Interest withdrawn.': 'تم سحب الاهتمام.', 'That change is not possible at this stage.': 'هذا التغيير غير ممكن في هذه المرحلة.',
    'Saved on this phone.': 'تم الحفظ على هذا الهاتف.', 'Removed from saved producers.': 'تمت الإزالة من المنتجين المحفوظين.',
    /* wish */
    'No run needed. Producers see the total interest per city and can propose a run when the numbers work.': 'لا حاجة إلى رحلة. يرى المنتجون مجموع الاهتمام لكل مدينة ويمكنهم اقتراح رحلة عندما تكون الأرقام مجدية.',
    'Interest is not a reservation': 'الاهتمام ليس حجزًا', ': nothing is ordered, nothing is paid, and you will be asked to reserve or reconfirm later. Anonymous; no name or phone number.': ': لا شيء يُطلب ولا شيء يُدفع، وسيُطلب منك الحجز أو إعادة التأكيد لاحقًا. مجهول الهوية؛ دون اسم أو رقم هاتف.',
    'What would you like?': 'ماذا تريد؟', 'Dates': 'التمور', 'Fresh rutab': 'الرطب الطازج', 'Honey': 'العسل', 'Date syrup (dibs)': 'دبس التمر', 'Crafts': 'الحِرف اليدوية', 'Other local products': 'منتجات محلية أخرى',
    'A specific product (optional)': 'منتج محدد (اختياري)', 'Any producer': 'أي منتج', 'How many boxes': 'كم صندوقًا', 'When': 'متى', 'As soon as possible': 'في أقرب وقت ممكن', 'Summer harvest': 'حصاد الصيف', 'Any time': 'في أي وقت',
    'What would you expect to pay per box? (optional, AED)': 'كم تتوقع أن تدفع للصندوق؟ (اختياري، بالدرهم)', 'Only producers and the organiser see price expectations, as a city median.': 'المنتجون والمنظم فقط يرون توقعات الأسعار، كوسيط لكل مدينة.',
    'Send my interest': 'أرسل اهتمامي', 'What your city has asked for': 'ما طلبته مدينتك',
    'Interest only, not orders. Price expectations are not shown publicly.': 'اهتمام فقط، وليست طلبات. توقعات الأسعار لا تُعرض علنًا.', 'Interest only, not orders. Price expectations are not shown publicly. Demo interest is fictional.': 'اهتمام فقط، وليست طلبات. توقعات الأسعار لا تُعرض علنًا. الاهتمام في الوضع التجريبي خيالي.',
    'Enter an amount from 1 to 5,000, or leave it empty.': 'أدخل مبلغًا من 1 إلى 5,000، أو اتركه فارغًا.', 'Choose what you would like (a category or a product).': 'اختر ما تريده (فئة أو منتجًا).', 'Check the price you expect.': 'تحقق من السعر الذي تتوقعه.',
    /* profile */
    'Seasons:': 'المواسم:', 'Save this producer': 'احفظ هذا المنتج', 'Saved on this phone': 'محفوظ على هذا الهاتف', 'Saving keeps the producer on this phone only. Liwa365 does not send messages.': 'الحفظ يُبقي المنتج على هذا الهاتف فقط. لا يرسل ليوا365 رسائل.',
    'Available now': 'متوفر الآن', 'Add these to a shared box on an open run:': 'أضف هذه إلى صندوق مشترك في رحلة مفتوحة:', 'Next harvest': 'الحصاد القادم', 'Estimated prices, confirmed at harvest.': 'أسعار تقديرية، تُؤكَّد عند الحصاد.',
    'Live in a city without a run?': 'تعيش في مدينة بلا رحلة؟', 'Demo: this producer, story and prices are fictional.': 'تجريبي: هذا المنتج وقصته وأسعاره خيالية.', 'Nothing listed for now.': 'لا شيء معروض حاليًا.',
    'This producer has not added their story yet.': 'لم يُضف هذا المنتج قصته بعد.', 'Producer not found.': 'المنتج غير موجود.', 'Liwa producer': 'منتج من ليوا', 'Other': 'أخرى',
    /* about */
    'How Liwa365 works': 'كيف يعمل ليوا365', 'Winter:': 'الشتاء:', 'festival visitors reserve products for a city run, or register interest in the summer harvest.': 'يحجز زوار المهرجان منتجات لرحلة مدينة، أو يسجلون اهتمامهم بحصاد الصيف.',
    'Planning:': 'التخطيط:', 'the producer sees, per city, whether the orders cover the real cost of the trip (fuel, time, packaging, no-shows).': 'يرى المنتج، لكل مدينة، ما إذا كانت الطلبات تغطي التكلفة الحقيقية للرحلة (الوقود والوقت والتغليف وعدم الحضور).',
    'Approval:': 'الموافقة:',
    'only when the numbers work and the producer confirms stock, customers are asked to reconfirm. The organiser approves only if the reconfirmed orders still cover the trip, even if some people do not turn up, and the app checks this again before scheduling. If people cancel later, the run goes back to review.': 'فقط عندما تكفي الأرقام ويؤكد المنتج توفر الكمية، يُطلب من العملاء إعادة التأكيد. يوافق المنظم فقط إذا ظلت الطلبات المؤكدة تغطي تكلفة الرحلة حتى لو لم يحضر بعض الأشخاص، ويتحقق التطبيق من ذلك مرة أخرى قبل تحديد الموعد. وإذا ألغى أشخاص لاحقًا، تعود الرحلة إلى المراجعة.',
    'The van\'s position is the run\'s expected contribution divided by its break-even target, from the same calculation the producer sees. Visitors see the percentage and the number of reservations, never costs or margins. At 100 % the van stops at the gate: only producer review, customer reconfirmation and scheduling move it on to the city.': 'موقع الشاحنة هو المساهمة المتوقعة للرحلة مقسومة على هدف التعادل، من الحساب نفسه الذي يراه المنتج. يرى الزوار النسبة وعدد الحجوزات فقط، ولا يرون التكاليف أو الهوامش أبدًا. عند 100% تتوقف الشاحنة عند البوابة: لا يحركها نحو المدينة إلا مراجعة المنتج وإعادة تأكيد العملاء وتحديد الموعد.', 'Delivery:': 'التوصيل:', 'one trip, one pickup point, pay on pickup.': 'رحلة واحدة، نقطة استلام واحدة، والدفع عند الاستلام.', 'What the journey shows': 'ماذا تُظهر الرحلة',
    'What this prototype does not do': 'ما لا يفعله هذا النموذج الأولي', 'No payments, no delivery fleet, no warehouse.': 'لا مدفوعات، ولا أسطول توصيل، ولا مستودع.',
    'No automatic WhatsApp, SMS or push messages. “Share” only opens a message you send yourself.': 'لا رسائل واتساب أو SMS أو إشعارات تلقائية. "شارك" يفتح فقط رسالة ترسلها بنفسك.',
    'No farm-specific harvest updates; the harvest timeline is a general calendar.': 'لا تحديثات حصاد خاصة بالمزارع؛ الخط الزمني للحصاد تقويم عام.', 'Pilot mode shares data across phones only after the Supabase setup in': 'يشارك وضع التجربة الحية البيانات بين الهواتف فقط بعد إعداد Supabase في',
    'Illustrations are original artwork, not photos of real producers or products. Open source, MIT licence.': 'الرسومات أعمال فنية أصلية، وليست صورًا لمنتجين أو منتجات حقيقية. مفتوح المصدر، رخصة MIT.', 'Plan': 'الخطة', 'Source': 'المصدر',
    /* producer console: headings, tabs, labels, buttons */
    'Producer and organiser console': 'لوحة المنتج والمنظم', 'What is worth doing next': 'ما الذي يستحق العمل عليه تاليًا', 'Producer console sections': 'أقسام لوحة المنتج',
    'Overview': 'نظرة عامة', 'Intelligence': 'التحليل الذكي', 'Finance': 'المالية', 'Operations': 'العمليات', 'Cities at a glance': 'المدن في لمحة',
    'Evidence side by side: reservations are stronger than interest. No single score.': 'الأدلة جنبًا إلى جنب: الحجوزات أقوى من الاهتمام. لا توجد درجة واحدة.',
    'Smart Rescue for this run': 'الإنقاذ الذكي لهذه الرحلة', 'Liwa Intelligence': 'تحليل ليوا', 'Transparent rules, not AI. Each recommendation shows why, its assumptions and what is missing.': 'قواعد شفافة، وليس ذكاءً اصطناعيًا. كل توصية تُظهر السبب والافتراضات وما ينقصها.',
    'What visitors asked Liwa to bring': 'ما طلب الزوار من ليوا إحضاره', 'Is this run viable? Full breakdown': 'هل هذه الرحلة مجدية؟ التفاصيل الكاملة', 'Edit trip costs and fulfilment options': 'عدّل تكاليف الرحلة وخيارات التوصيل',
    'One-way distance (km)': 'المسافة ذهابًا (كم)', 'Vehicle cost per km (AED)': 'تكلفة المركبة لكل كم (درهم)', 'Other fixed costs (AED)': 'تكاليف ثابتة أخرى (درهم)', 'Handling per order (AED)': 'المناولة لكل طلب (درهم)',
    'Safety margin (%)': 'هامش الأمان (%)', 'No-show / cancellation (%)': 'عدم الحضور / الإلغاء (%)', 'Existing producer journey (only if the producer confirms it)': 'رحلة قائمة للمنتج (فقط إذا أكدها المنتج)',
    'The producer has confirmed they already drive to this city on or near this date': 'أكد المنتج أنه يتوجه إلى هذه المدينة في هذا الموعد أو قريبًا منه', 'Extra detour (km, one way)': 'انعطاف إضافي (كم، ذهابًا)',
    'Extra cost of the journey option (AED, optional)': 'التكلفة الإضافية لخيار الرحلة (درهم، اختياري)', 'Orders the vehicle can carry (optional)': 'عدد الطلبات التي تتسع لها المركبة (اختياري)', 'Note (e.g. which trip)': 'ملاحظة (مثلًا أي رحلة)',
    'Courier (only a real quote)': 'شركة توصيل (بعرض سعر حقيقي فقط)', 'Courier price per order (AED)': 'سعر التوصيل لكل طلب (درهم)', 'Save trip costs': 'احفظ تكاليف الرحلة', 'Trip costs saved.': 'تم حفظ تكاليف الرحلة.',
    'Fair Share: who carries the shared cost?': 'الحصة العادلة: من يتحمل التكلفة المشتركة؟', 'Lifecycle': 'مراحل الرحلة', 'Packing list': 'قائمة التعبئة', 'Download packing list (CSV)': 'نزّل قائمة التعبئة (CSV)',
    'Festival QR cards': 'بطاقات QR للمهرجان', 'Print card': 'اطبع البطاقة', 'Download card (SVG)': 'نزّل البطاقة (SVG)', 'Pilot setup': 'إعداد التجربة', 'Summer harvest planning': 'تخطيط حصاد الصيف',
    'Next best action': 'أفضل خطوة تالية', 'What opportunity?': 'ما الفرصة؟', 'Is it worthwhile?': 'هل تستحق؟', 'What next?': 'ما التالي؟', 'Before it can proceed': 'قبل أن تمضي قدمًا',
    'active orders': 'طلبات نشطة', 'expected contribution': 'المساهمة المتوقعة', 'break-even target': 'هدف التعادل', 'fulfilment cost': 'تكلفة التوصيل', 'still needed (A)': 'المتبقي المطلوب (A)', 'Not viable yet': 'غير مجدية بعد',
    'Reserved': 'محجوز', 'Interest': 'اهتمام', 'Better alternative available': 'يتوفر بديل أفضل', 'Seasonal opportunity': 'فرصة موسمية', 'Developing demand': 'طلب ينمو',
    'Dedicated trip': 'رحلة مخصصة', 'Existing producer journey': 'رحلة قائمة للمنتج', 'Courier': 'شركة توصيل', 'Wait for more demand': 'انتظر طلبًا أكثر', 'Covers its target': 'تغطي هدفها', 'Short of its target': 'لا تبلغ هدفها',
    'Equal split': 'تقسيم متساوٍ', 'By contribution': 'حسب المساهمة', 'By number of items': 'حسب عدد القطع', 'By weight': 'حسب الوزن', 'Manually agreed': 'متفق عليه يدويًا', 'Split method': 'طريقة التقسيم',
    'Producer': 'المنتج', 'Variable cost': 'التكلفة المتغيرة', 'Contribution': 'المساهمة', 'Allocated cost': 'التكلفة الموزعة', 'Remaining': 'المتبقي', 'Total': 'المجموع',
    'Submitted + reconfirmed': 'مُرسَل + مؤكد', 'Reconfirmed (prepare)': 'مؤكد (جهّز)', 'Cancel this run': 'ألغِ هذه الرحلة', 'Reset demo data': 'أعد ضبط البيانات التجريبية', 'Demo data reset.': 'تمت إعادة ضبط البيانات التجريبية.',
    'Demo data is fictional and fixed. You can reset it to the original state.': 'البيانات التجريبية خيالية وثابتة. يمكنك إعادة ضبطها إلى حالتها الأصلية.',
    'What': 'ماذا', 'People': 'الأشخاص', 'Price hint (median)': 'السعر المتوقع (الوسيط)', 'Propose a run from this demand': 'اقترح رحلة من هذا الطلب', 'Proposed date': 'الموعد المقترح',
    'One-way km (approximate)': 'كم ذهابًا (تقريبي)', 'Pickup point': 'نقطة الاستلام', 'Create proposed run': 'أنشئ رحلة مقترحة', 'Private': 'خاص', 'Unlock the producer view': 'افتح عرض المنتج',
    'Assumed share of interest that becomes real orders (%)': 'النسبة المفترضة من الاهتمام التي تصبح طلبات حقيقية (%)', 'Purchase': 'اهتمام', 'interest': 'الشراء',
    'Run cancelled.': 'أُلغيت الرحلة.',
    /* v0.7 product page (stall QR) */
    'This product is not available here.': 'هذا المنتج غير متاح هنا.', 'Look in Pilot mode': 'ابحث في وضع التجربة', 'Look in Demo mode': 'ابحث في الوضع التجريبي',
    'Made by': 'المنتِج', 'Pack': 'العبوة', 'Price': 'السعر', 'As in the product name': 'كما في اسم المنتج', 'Liwa product': 'منتج من ليوا',
    'Demo: fictional product, maker and price.': 'تجريبي: المنتج والمنتِج والسعر خيالية.', 'Pilot: test data entered by the organiser.': 'تجربة: بيانات اختبار أدخلها المنظم.',
    'Reservation submitted': 'تم إرسال الحجز', 'Your reference:': 'رقمك المرجعي:', 'Status:': 'الحالة:', 'Find it again in': 'تجده مرة أخرى في',
    ' on this phone, where you can also cancel it, or type the reference under “Find my reservation”. Nothing is sent to you automatically, so keep the reference.': ' على هذا الهاتف، حيث يمكنك أيضًا إلغاؤه، أو اكتب الرقم المرجعي في "ابحث عن حجزي". لا يُرسل إليك شيء تلقائيًا، لذا احتفظ بالرقم المرجعي.',
    'on this phone, where you can also cancel it, or type the reference under “Find my reservation”. Nothing is sent to you automatically, so keep the reference.': 'على هذا الهاتف، حيث يمكنك أيضًا إلغاؤه، أو اكتب الرقم المرجعي في "ابحث عن حجزي". لا يُرسل إليك شيء تلقائيًا، لذا احتفظ بالرقم المرجعي.',
    'View the run': 'اعرض الرحلة', 'Reserve for pickup': 'احجز للاستلام', 'Pickup city': 'مدينة الاستلام', 'Quantity': 'الكمية', 'Total': 'المجموع',
    'paid to the producer on pickup, only if the run goes ahead': 'تُدفع للمنتج عند الاستلام، فقط إذا تمت الرحلة', 'Pickup place': 'مكان الاستلام', 'Location not yet confirmed': 'المكان لم يُؤكَّد بعد',
    'Date': 'الموعد', 'Run status now': 'حالة الرحلة الآن', '(proposed, not confirmed)': '(مقترح، غير مؤكد)', 'Not a payment.': 'ليس دفعًا.', 'Nothing is paid in the app.': 'لا يُدفع شيء في التطبيق.',
    'Not a pickup confirmation.': 'ليس تأكيدًا للاستلام.', 'No name, phone number or payment is collected.': 'لا يُجمع أي اسم أو رقم هاتف أو دفعة.', 'Add other products to the same run': 'أضف منتجات أخرى إلى الرحلة نفسها',
    'This phone already has reservation': 'لدى هذا الهاتف الحجز', ' on this run. To change it, cancel it in My Box first, or add products to it from the run page.': ' في هذه الرحلة. لتغييره، ألغِه أولًا من صندوقي.',
    'on this run. To change it, cancel it in My Box first, or add products to it from the run page.': 'في هذه الرحلة. لتغييره، ألغِه أولًا من صندوقي.',
    'Next summer’s harvest': 'حصاد الصيف القادم', 'No run is taking reservations right now': 'لا توجد رحلة تقبل الحجوزات حاليًا',
    'This product is picked in summer, so it cannot be reserved yet. Register interest so the producer sees demand before the harvest. Interest is not an order and not a reservation, and nobody contacts you automatically.': 'يُقطف هذا المنتج في الصيف، لذا لا يمكن حجزه بعد. سجّل اهتمامك ليرى المنتج الطلب قبل الحصاد. الاهتمام ليس طلبًا ولا حجزًا، ولن يتواصل معك أحد تلقائيًا.',
    'You cannot reserve this item today. Register interest so producers see demand in your city; enough interest can lead to a proposed run. Interest is not an order and not a reservation, and nobody contacts you automatically.': 'لا يمكنك حجز هذا المنتج اليوم. سجّل اهتمامك ليرى المنتجون الطلب في مدينتك؛ وإذا كان الاهتمام كافيًا قد يؤدي إلى رحلة مقترحة. الاهتمام ليس طلبًا ولا حجزًا، ولن يتواصل معك أحد تلقائيًا.',
    'Retry reservation (safe, no duplicate)': 'أعد الحجز (آمن، دون تكرار)',
    'Review & reserve': 'راجِع واحجز', 'Cancel this reservation?': 'إلغاء هذا الحجز؟', 'The producer will no longer count it.': 'لن يحسبه المنتج بعد الآن.',
    'Yes, cancel': 'نعم، ألغِ الحجز', 'Keep it': 'أبقِه',
    'This run is no longer taking reservations. Nothing was reserved. Reload the page to see the runs that are open now, or register interest.': 'هذه الرحلة لم تعد تقبل حجوزات. لم يُحجز شيء. أعد تحميل الصفحة لترى الرحلات المفتوحة الآن، أو سجّل اهتمامك.',
    'Tasted it here? Get it again in your city.': 'تذوقته هنا؟ احصل عليه مجددًا في مدينتك.', 'Scan to reserve for pickup in your city. Nothing to pay now.': 'امسح الرمز لتحجز للاستلام في مدينتك. لا شيء تدفعه الآن.',
    'DEMO · fictional product': 'تجريبي · منتج خيالي', 'QR code to the product page': 'رمز QR لصفحة المنتج'
    ,
    /* v0.8: keep a reservation across browsers, pickup card, reconfirm wording, the box that makes the trip possible */
    'Reserve now. No payment today. If the run goes ahead, you’ll be asked to reconfirm.': 'احجز الآن. لا دفع اليوم. إذا انطلقت الرحلة، سيُطلب منك إعادة التأكيد.',
    'No name or phone number is collected.': 'لا يُجمع أي اسم أو رقم هاتف.',
    'Demo run · optional': 'رحلة تجريبية · اختياري', 'Demo run · simulation': 'رحلة تجريبية · محاكاة',
    'This honey could make the trip possible': 'هذا العسل قد يجعل الرحلة ممكنة', 'These dates could make the trip possible': 'هذه التمور قد تجعل الرحلة ممكنة',
    'This date syrup could make the trip possible': 'دبس التمر هذا قد يجعل الرحلة ممكنة', 'This craft piece could make the trip possible': 'هذه القطعة الحرفية قد تجعل الرحلة ممكنة',
    'This rutab could make the trip possible': 'هذا الرطب قد يجعل الرحلة ممكنة', 'This item could make the trip possible': 'هذا المنتج قد يجعل الرحلة ممكنة',
    'With it': 'مع إضافته', 'Your total now': 'مجموعك الآن', 'New total if you add it': 'المجموع الجديد إذا أضفته',
    'Your reservation stays as it is unless you tap Add. Pickup isn’t confirmed until the organiser approves it. No payment today.': 'يبقى حجزك كما هو ما لم تضغط "أضفه". الاستلام غير مؤكد حتى يوافق المنظم. لا دفع اليوم.',
    'Add it to my box': 'أضفه إلى صندوقي', 'No thanks': 'لا، شكرًا',
    'Pickup isn’t confirmed until the organiser approves it. No payment today.': 'الاستلام غير مؤكد حتى يوافق المنظم. لا دفع اليوم.',
    'Demo only: fictional makers and numbers, and no real van. In the pilot, a reservation cannot be changed this way yet.': 'تجريبي فقط: منتجون وأرقام خيالية، ولا توجد شاحنة حقيقية. في التجربة الحية لا يمكن تعديل الحجز بهذه الطريقة بعد.',
    'This suggestion no longer applies. Nothing was changed.': 'هذا الاقتراح لم يعد ينطبق. لم يتغير شيء.',
    'That change is not possible at this stage. Nothing was changed.': 'هذا التغيير غير ممكن في هذه المرحلة. لم يتغير شيء.',
    'You are in an app\'s own browser (Telegram, Instagram, WhatsApp…). Your box is saved only here. Copy your private link and open it in Safari or Chrome to keep it.': 'أنت في المتصفح الداخلي لتطبيق (تيليجرام أو إنستغرام أو واتساب…). صندوقك محفوظ هنا فقط. انسخ رابطك الخاص وافتحه في Safari أو Chrome لتحتفظ به.',
    'Copy your reference': 'انسخ رقمك المرجعي', 'Copy private link for Safari or Chrome': 'انسخ الرابط الخاص لفتحه في Safari أو Chrome', 'Private link': 'الرابط الخاص',
    'Opening the private link in another browser adds this to My Box there, so you can check, reconfirm or cancel it. Anyone with the link can do the same, so keep it to yourself.': 'فتح الرابط الخاص في متصفح آخر يضيف هذا إلى "صندوقي" هناك، لتتابعه أو تعيد تأكيده أو تلغيه. أي شخص لديه الرابط يستطيع فعل ذلك، فاحتفظ به لنفسك.',
    'Reference copied.': 'تم نسخ الرقم المرجعي.', 'Private link copied. Paste it in Safari or Chrome.': 'تم نسخ الرابط الخاص. الصقه في Safari أو Chrome.',
    'Copying is blocked here. The text is selected: press and hold, then Copy.': 'النسخ محظور هنا. النص محدد: اضغط مطولًا ثم اختر نسخ.',
    'Added to My Box (view only).': 'أُضيف إلى صندوقي (للمتابعة فقط).',
    'This private link is not for a reservation in the current data. Nothing was added.': 'هذا الرابط الخاص لا يخص حجزًا في البيانات الحالية. لم يُضف شيء.',
    'This private link is incomplete. Copy the whole link again.': 'هذا الرابط الخاص غير مكتمل. انسخ الرابط كاملًا مرة أخرى.',
    'View only. To reconfirm or cancel in this browser, open your private link here.': 'للمتابعة فقط. لإعادة التأكيد أو الإلغاء من هذا المتصفح، افتح رابطك الخاص هنا.',
    'Pickup card': 'بطاقة الاستلام', 'Where': 'أين', 'What to collect': 'ماذا تستلم', 'Confirmed?': 'مؤكَّد؟',
    'Listed on the phone that made the reservation.': 'مذكورة على الهاتف الذي أجرى الحجز.',
    'Copy reference or open in another browser': 'انسخ الرقم المرجعي أو افتحه في متصفح آخر',
    'You cancelled this reservation. Nothing to collect and nothing to pay.': 'ألغيت هذا الحجز. لا شيء لتستلمه ولا شيء لتدفعه.',
    'This run was cancelled. Nothing to collect and nothing to pay.': 'أُلغيت هذه الرحلة. لا شيء لتستلمه ولا شيء لتدفعه.',
    'This run is completed.': 'اكتملت هذه الرحلة.',
    'Yes. Your pickup is confirmed. Come to the place and time above and pay on pickup.': 'نعم. استلامك مؤكد. تعال إلى المكان والموعد أعلاه وادفع عند الاستلام.',
    'The run is scheduled, but you did not reconfirm, so your box may not be packed. Ask the organiser.': 'الرحلة مجدولة، لكنك لم تُعد التأكيد، لذا قد لا يُجهَّز صندوقك. اسأل المنظم.',
    'Almost. The organiser approved the run and is setting the final time.': 'اقتربنا. وافق المنظم على الرحلة ويحدد الموعد النهائي.',
    'Not for you yet: you did not reconfirm in time.': 'ليس لك بعد: لم تُعد التأكيد في الوقت المحدد.',
    'Not yet. You reconfirmed. Now the organiser approves the run.': 'ليس بعد. أعدتَ التأكيد. الآن يوافق المنظم على الرحلة.',
    'Not yet. Your turn: the run is going ahead, so please reconfirm below.': 'ليس بعد. دورك الآن: الرحلة ستنطلق، فأعد التأكيد أدناه.',
    'Not yet. The run still needs enough orders and the producer\'s approval. If it goes ahead, you will be asked to reconfirm.': 'ليس بعد. ما زالت الرحلة تحتاج إلى طلبات كافية وموافقة المنتج. إذا انطلقت، سيُطلب منك إعادة التأكيد.',
    'Unknown. This run is not in the current data.': 'غير معروف. هذه الرحلة ليست في البيانات الحالية.',
    'My Box lives in this browser. Opened the link in Telegram, Instagram or WhatsApp? Use “Copy private link” on your reservation and open it in Safari or Chrome. If you clear your browser data, you need that link to cancel.': 'صندوقي محفوظ في هذا المتصفح. هل فتحت الرابط من تيليجرام أو إنستغرام أو واتساب؟ استخدم "انسخ الرابط الخاص" في حجزك وافتحه في Safari أو Chrome. إذا مسحت بيانات المتصفح، ستحتاج إلى هذا الرابط للإلغاء.',
    'Find my reservation': 'ابحث عن حجزي', 'Find': 'ابحث', 'Reference or private link': 'الرقم المرجعي أو الرابط الخاص',
    'Type your 8-character reference to see the status and pickup details. Paste your private link instead to reconfirm or cancel in this browser.': 'اكتب رقمك المرجعي المكوّن من 8 خانات لترى الحالة وتفاصيل الاستلام. أو الصق رابطك الخاص لتعيد التأكيد أو تلغي من هذا المتصفح.',
    'This reservation is already in My Box in this browser.': 'هذا الحجز موجود في "صندوقي" في هذا المتصفح.',
    'To reconfirm or cancel from this browser, paste your private link above instead of the reference. Without it you can only follow the status.': 'لإعادة التأكيد أو الإلغاء من هذا المتصفح، الصق رابطك الخاص أعلاه بدل الرقم المرجعي. من دونه يمكنك متابعة الحالة فقط.',
    'Follow it in My Box (view only)': 'تابعه في صندوقي (للمتابعة فقط)',
    /* v0.8.1 */
    'Orders close tomorrow': 'تُغلق الطلبات غدًا', 'Orders close today at 23:59': 'تُغلق الطلبات اليوم الساعة 23:59',
    'Order deadline passed. The organiser decides whether late reservations still count.': 'انتهى آخر موعد للطلب. يقرر المنظم إن كانت الحجوزات المتأخرة تُحتسب.',
    'Order deadline': 'آخر موعد للطلب', 'Pickup in': 'الاستلام في', 'Summer harvest: register interest now': 'حصاد الصيف: سجّل اهتمامك الآن', 'No run open right now': 'لا توجد رحلة مفتوحة حاليًا',
    'Illustration, not a photo of the product': 'رسم توضيحي، وليس صورة للمنتج', 'Photo of this product from the maker': 'صورة هذا المنتج من صاحبه',
    'Remind me when rutab is in season': 'ذكّرني عندما يحين موسم الرطب',
    'Liwa365 does not collect phone numbers or send messages. Save the reminder on your own phone instead: a calendar alert on 1 July, or a WhatsApp note to yourself.': 'لا يجمع ليوا365 أرقام الهواتف ولا يرسل رسائل. احفظ التذكير على هاتفك بدلًا من ذلك: تنبيه في التقويم يوم 1 يوليو، أو ملاحظة لنفسك على واتساب.',
    'Add to my calendar (1 July)': 'أضف إلى تقويمي (1 يوليو)', 'Send myself a WhatsApp note': 'أرسل لنفسي ملاحظة على واتساب',
    'Calendar reminder saved. Open the file to add it to your calendar.': 'تم حفظ التذكير. افتح الملف لإضافته إلى تقويمك.'
  });


  /* v1.0: loading/offline states, privacy page link, organiser numbers, A6 card button */
  Object.assign(EXACT, {
    'Privacy and pilot terms': 'الخصوصية وشروط التجربة', 'Loading the latest runs…': 'جارٍ تحميل أحدث الرحلات…',
    'You are offline. What is on screen stays; changes need internet.': 'أنت غير متصل. ما يظهر على الشاشة يبقى؛ التغييرات تحتاج إلى الإنترنت.',
    'Back online.': 'عاد الاتصال.',
    'You are offline. Connect to the internet to see the runs. Your My Box list is still saved on this phone.': 'أنت غير متصل. اتصل بالإنترنت لرؤية الرحلات. قائمة "صندوقي" ما زالت محفوظة على هذا الهاتف.',
    'Pilot numbers': 'أرقام التجربة', 'Print A6 card (Arabic + English)': 'اطبع بطاقة A6 (عربي + إنجليزي)',
    'Demo: fictional sample data, plus anything added on this device. Do not quote these as real numbers.': 'تجريبي: بيانات نموذجية خيالية، مع ما أُضيف على هذا الجهاز. لا تستشهد بها كأرقام حقيقية.',
    'Pilot: live counts from the shared database, at the moment this page loaded.': 'التجربة الحية: أعداد مباشرة من قاعدة البيانات المشتركة لحظة تحميل هذه الصفحة.',
    'Pilot on this device only (no shared database set up).': 'تجربة على هذا الجهاز فقط (لم تُعدّ قاعدة بيانات مشتركة).',
    'reservations made': 'حجوزات أُجريت', 'active now': 'نشطة الآن',
    'items in active reservations': 'قطع في الحجوزات النشطة', 'harvest interests': 'اهتمامات بالحصاد', 'city wishes': 'رغبات المدن',
    'QR scans': 'مسح رموز QR', 'link visits': 'زيارات الروابط', 'runs': 'الرحلات', 'producers': 'المنتجون',
    'unlock to see': 'افتح القفل للعرض', 'counted only in the shared pilot': 'تُحسب فقط في التجربة المشتركة', 'one per phone per visit': 'مرة لكل هاتف في كل زيارة',
    'product and profile links': 'روابط المنتجات والملفات',
    'Download reservations (CSV)': 'نزّل الحجوزات (CSV)', 'Download these numbers (CSV)': 'نزّل هذه الأرقام (CSV)',
    'The reservations file has no names or phone numbers, because Liwa365 never collects them.': 'ملف الحجوزات لا يحتوي أسماء أو أرقام هواتف، لأن ليوا365 لا يجمعها أبدًا.',
    'Items and amounts are only included after the organiser PIN is checked.': 'لا تُضمَّن القطع والمبالغ إلا بعد التحقق من رمز المنظم.',
    'Liwa365 home': 'الصفحة الرئيسية لليوا365'
  });


  /* v1.0 Trip Receipt */
  const TRCAT = { 'Dates': 'التمر', 'Date syrup': 'دبس التمر', 'Honey': 'العسل', 'Sadu craft': 'السدو', 'Rutab': 'الرطب', 'Your box': 'صندوقك' };
  Object.assign(EXACT, {
    'Demo · fictional makers and numbers': 'تجريبي · منتجون وأرقام خيالية', 'Trip receipt': 'إيصال الرحلة', BOX: 'صندوق',
    'Your maker': 'منتِج طلبك', 'Another Liwa maker': 'منتِج آخر من ليوا', 'One pickup point': 'نقطة استلام واحدة',
    'Target reached. Awaiting producer review.': 'تم بلوغ الهدف. بانتظار مراجعة المنتِج.',
    'One purchase from one Liwa maker can help another maker’s order reach the city.': 'شراء واحد من منتِج في ليوا قد يساعد طلب منتِج آخر على الوصول إلى المدينة.',
    'Kept as it is. Nothing was added.': 'بقي كما هو. لم يُضَف شيء.', 'Keep my box as it is': 'أبقِ صندوقي كما هو'
  });


  /* v1.0.2 producer console in Arabic: sentences with live numbers use templates ('#' = a number, '@' = a city),
   * filled in order (#1, #2, ...). Same figures as the English; only the words change. */
  const TPL = {
    "A dedicated trip needs AED # but the # orders are expected to contribute AED # (AED # short).": "الرحلة المخصصة تحتاج #1 درهم، والطلبات (#2) يُتوقع أن تساهم بـ #3 درهم (ينقص #4 درهم).",
    "An existing producer journey needs AED # but the # orders are expected to contribute AED # (AED # short).": "الرحلة القائمة للمنتج تحتاج #1 درهم، والطلبات (#2) يُتوقع أن تساهم بـ #3 درهم (ينقص #4 درهم).",
    "A courier needs AED # but the # orders are expected to contribute AED # (AED # short).": "شركة التوصيل تحتاج #1 درهم، والطلبات (#2) يُتوقع أن تساهم بـ #3 درهم (ينقص #4 درهم).",
    "Not as planned, but a confirmed alternative works. Existing producer journey: fulfilment AED #, leaving AED # after fulfilment, which meets its #% safety margin.": "ليست كما خُطط لها، لكن يوجد بديل مؤكد ينجح. الرحلة القائمة للمنتج: تكلفة التوصيل #1 درهم، ويتبقى #2 درهم بعد التوصيل، وهذا يحقق هامش الأمان #3%.",
    "Not as planned, but a confirmed alternative works. Courier: fulfilment AED #, leaving AED # after fulfilment, which meets its #% safety margin.": "ليست كما خُطط لها، لكن يوجد بديل مؤكد ينجح. شركة التوصيل: تكلفة التوصيل #1 درهم، ويتبقى #2 درهم بعد التوصيل، وهذا يحقق هامش الأمان #3%.",
    "Existing producer journey: fulfilment AED #, leaving AED # after fulfilment, which meets its #% safety margin.": "الرحلة القائمة للمنتج: تكلفة التوصيل #1 درهم، ويتبقى #2 درهم بعد التوصيل، وهذا يحقق هامش الأمان #3%.",
    "Courier: fulfilment AED #, leaving AED # after fulfilment, which meets its #% safety margin.": "شركة التوصيل: تكلفة التوصيل #1 درهم، ويتبقى #2 درهم بعد التوصيل، وهذا يحقق هامش الأمان #3%.",
    "Dedicated trip: fulfilment AED #, leaving AED # after fulfilment, which meets its #% safety margin.": "الرحلة المخصصة: تكلفة التوصيل #1 درهم، ويتبقى #2 درهم بعد التوصيل، وهذا يحقق هامش الأمان #3%.",
    "# more recommendations on the": "#1 توصيات أخرى في",
    "# more recommendation on the": "توصية أخرى في",
    "AED # of contribution still needed, about # more similar orders. Do not promise delivery.": "ما زالت هناك حاجة إلى #1 درهم من المساهمة، أي نحو #2 طلبات مشابهة إضافية. لا تَعِد بالتوصيل بعد.",
    "#% of the break-even target (all active orders, scenario A). The marker is #%.": "#1% من هدف التعادل (كل الطلبات النشطة، السيناريو أ). العلامة عند #2%.",
    "@aria-label: Contribution AED #; fulfilment AED #; safety AED #": "المساهمة #1 درهم؛ التوصيل #2 درهم؛ هامش الأمان #3 درهم",
    "Contribution AED #; fulfilment AED #; safety AED #": "المساهمة #1 درهم؛ التوصيل #2 درهم؛ هامش الأمان #3 درهم",
    "Safety margin (#%)": "هامش الأمان (#1%)",
    "Needs a driver and vehicle for the full round trip (about # km).": "تحتاج سائقًا وسيارة للرحلة كاملة ذهابًا وإيابًا (نحو #1 كم).",
    "Space for about # orders.": "تتسع لنحو #1 طلبات.",
    "Door delivery needs each customer's address. Liwa# does not collect addresses, so customers share them with the producer directly.": "التوصيل إلى الباب يحتاج عنوان كل عميل. ليوا365 لا تجمع العناوين، لذلك يشاركها العملاء مع المنتج مباشرة.",
    "About # more similar orders for the current option. Visitors may lose interest while waiting; do not promise a date.": "نحو #1 طلبات مشابهة إضافية للخيار الحالي. قد يفقد الزوار اهتمامهم أثناء الانتظار؛ لا تَعِد بموعد.",
    "Assumptions (#)": "الافتراضات (#1)",
    "Missing information (#)": "معلومات ناقصة (#1)",
    "no-shows #%": "عدم الحضور للاستلام #1%",
    "safety margin #%": "هامش الأمان #1%",
    "vehicle cost AED #/km": "تكلفة السيارة #1 درهم/كم",
    "# boxes of interest in summer produce for @.": "#1 صناديق من الاهتمام بمنتجات الصيف في @1.",
    "# box of interest in summer produce for @.": "صندوق واحد من الاهتمام بمنتجات الصيف في @1.",
    "At #% conversion this does not yet cover a dedicated trip (AED # vs AED #).": "بنسبة تحويل #1% لا يغطي هذا رحلة مخصصة بعد (#2 درهم مقابل #3 درهم).",
    "At #% conversion this could cover a dedicated trip (AED # vs AED #).": "بنسبة تحويل #1% قد يغطي هذا رحلة مخصصة (#2 درهم مقابل #3 درهم).",
    "#% of interest becomes real orders (your assumption)": "#1% من الاهتمام يتحول إلى طلبات فعلية (افتراضك)",
    "approximate distance # km one way": "مسافة تقريبية #1 كم في اتجاه واحد",
    "Open interest in @: dates (#), honey (#), date syrup (dibs) (#) boxes. Interest is not an order.": "اهتمام مفتوح في @1: تمور (#1)، عسل (#2)، دبس التمر (#3) صناديق. الاهتمام ليس طلبًا.",
    "At #% conversion that is about # order and AED # contribution against a AED # dedicated-trip target.": "بنسبة تحويل #1% يعني ذلك نحو طلب واحد (#2) ومساهمة #3 درهم مقابل هدف رحلة مخصصة #4 درهم.",
    "At #% conversion that is about # orders and AED # contribution against a AED # dedicated-trip target.": "بنسبة تحويل #1% يعني ذلك نحو #2 طلبات ومساهمة #3 درهم مقابل هدف رحلة مخصصة #4 درهم.",
    "# orders: #% of the AED # target for a dedicated trip. About # more similar orders needed.": "#1 طلبات: #2% من هدف #3 درهم لرحلة مخصصة. نحتاج نحو #4 طلبات مشابهة إضافية.",
    "# order: #% of the AED # target for a dedicated trip. About # more similar orders needed.": "طلب واحد (#1): #2% من هدف #3 درهم لرحلة مخصصة. نحتاج نحو #4 طلبات مشابهة إضافية.",
    "as soon as possible #, any time #, spring #": "في أقرب وقت #1، في أي وقت #2، الربيع #3",
    "any time #": "في أي وقت #1",
    "as soon as possible #": "في أقرب وقت #1",
    "spring #": "الربيع #1",
    "summer harvest #": "حصاد الصيف #1",
    "Expected collected revenue (#% no-shows)": "الإيرادات المتوقع تحصيلها (#1% لا يحضرون للاستلام)",
    "Fulfilment cost (dedicated trip: # km × AED # + AED #)": "تكلفة التوصيل (رحلة مخصصة: #1 كم × #2 درهم + #3 درهم)",
    "Fulfilment cost (existing journey: detour # km × AED # + AED #)": "تكلفة التوصيل (رحلة قائمة: انحراف #1 كم × #2 درهم + #3 درهم)",
    "Reconfirmed orders: # · expected contribution (B)": "الطلبات المعاد تأكيدها: #1 · المساهمة المتوقعة (ب)",
    "(dedicated trip AED # plus handling for orders expected to be collected).": "(رحلة مخصصة #1 درهم، مع تكلفة المناولة للطلبات المتوقع استلامها).",
    "(existing producer journey AED # plus handling for orders expected to be collected).": "(رحلة قائمة للمنتج #1 درهم، مع تكلفة المناولة للطلبات المتوقع استلامها).",
    "(courier AED # plus handling for orders expected to be collected).": "(شركة توصيل #1 درهم، مع تكلفة المناولة للطلبات المتوقع استلامها).",
    "Allocated total AED # = shared cost AED # (rounded to the fils, remainder given to the largest fractions).": "المجموع الموزَّع #1 درهم = التكلفة المشتركة #2 درهم (مقرّبة إلى الفلس، ويذهب الباقي إلى أكبر الكسور).",
    "A printable A# card for each product on a producer's stall. The QR code opens that product's page. Only total scans per day are counted, never who scanned.": "بطاقة A6 قابلة للطباعة لكل منتج على بسطة المنتج. رمز QR يفتح صفحة ذلك المنتج. يُحسب فقط مجموع مرات المسح يوميًا، ولا يُعرف أبدًا من قام بالمسح.",
    "#. Non-binding interest (summer pledges)": "#1. اهتمام غير مُلزِم (تعهدات الصيف)",
    "#. Planning estimate at #% conversion (assumption)": "#1. تقدير للتخطيط بنسبة تحويل #2% (افتراض)",
    "#. Reconfirmed orders (all runs)": "#1. طلبات أُعيد تأكيدها (كل الرحلات)",
    "#. Approved or scheduled runs": "#1. رحلات معتمدة أو مجدولة",
    "#. Completed runs": "#1. رحلات مكتملة",
    "# boxes": "#1 صناديق",
    "# box": "صندوق واحد",
    "# boxes (#)": "#1 صناديق (#2)",
    "# box (#)": "صندوق واحد (#2)",
    "Only step # is real activity, and payment happens outside the app, so completed sales are not recorded here. Interest and estimates are not revenue.": "الخطوة #1 وحدها نشاط فعلي، والدفع يتم خارج التطبيق، لذلك لا تُسجَّل المبيعات المكتملة هنا. الاهتمام والتقديرات ليست إيرادات.",
    "(at #% conversion, approximate distances):": "(بنسبة تحويل #1%، ومسافات تقريبية):",
    "@: about # orders, estimated contribution AED # vs trip target AED # → not enough interest yet": "@1: نحو #1 طلبات، مساهمة تقديرية #2 درهم مقابل هدف الرحلة #3 درهم ← الاهتمام غير كافٍ بعد",
    "@: about # orders, estimated contribution AED # vs trip target AED # → could cover a trip": "@1: نحو #1 طلبات، مساهمة تقديرية #2 درهم مقابل هدف الرحلة #3 درهم ← قد يغطي رحلة"
    };
  Object.assign(EXACT, {
    "Compare and switch to existing producer journey": "قارن وانتقل إلى الرحلة القائمة للمنتج",
    "Compare and switch to courier": "قارن وانتقل إلى شركة التوصيل",
    "Compare and switch to dedicated trip": "قارن وانتقل إلى الرحلة المخصصة",
    "Intelligence tab": "تبويب التحليل الذكي",
    "Next stage: Awaiting producer review.": "المرحلة التالية: بانتظار مراجعة المنتج.",
    "Ready when you are (Operations tab).": "جاهز متى شئت (تبويب العمليات).",
    "Reserved = active reservations. Interest = boxes of non-binding interest (harvest pledges and city wishes).": "محجوز = حجوزات نشطة. اهتمام = صناديق من الاهتمام غير المُلزِم (تعهدات الحصاد ورغبات المدن).",
    "Compares only the options entered or confirmed for this run. Revenue is not profit; every figure is an estimate from the costs entered.": "يقارن فقط الخيارات المُدخلة أو المؤكدة لهذه الرحلة. الإيرادات ليست ربحًا؛ وكل رقم تقدير مبني على التكاليف المُدخلة.",
    "The current option does not cover its target. Existing producer journey does, with its safety margin.": "الخيار الحالي لا يغطي هدفه. الرحلة القائمة للمنتج تغطيه مع هامش الأمان.",
    "The current option does not cover its target. Courier does, with its safety margin.": "الخيار الحالي لا يغطي هدفه. شركة التوصيل تغطيه مع هامش الأمان.",
    "The current option does not cover its target. Dedicated trip does, with its safety margin.": "الخيار الحالي لا يغطي هدفه. الرحلة المخصصة تغطيه مع هامش الأمان.",
    "fulfilment": "التوصيل",
    "safety margin": "هامش الأمان",
    "left after both": "المتبقي بعد الاثنين",
    "shortfall": "العجز",
    "Current · Short of its target": "الحالي · أقل من هدفه",
    "Current · Covers its target": "الحالي · يغطي هدفه",
    "Short of its target": "أقل من هدفه",
    "Covers its target": "يغطي هدفه",
    "Expected revenue": "الإيرادات المتوقعة",
    "Production, packaging, handling": "الإنتاج والتغليف والمناولة",
    "Contribution before fulfilment": "المساهمة قبل التوصيل",
    "Fulfilment cost": "تكلفة التوصيل",
    "Left after fulfilment": "المتبقي بعد التوصيل",
    "Fulfilment cost per collected order": "تكلفة التوصيل لكل طلب يُستلم",
    "More similar orders needed": "طلبات مشابهة إضافية مطلوبة",
    "none": "لا شيء",
    "not possible": "غير ممكن",
    "Switch to existing producer journey": "انتقل إلى الرحلة القائمة للمنتج",
    "Switch to courier": "انتقل إلى شركة التوصيل",
    "Switch to dedicated trip": "انتقل إلى الرحلة المخصصة",
    "No cost now": "لا تكلفة الآن",
    "Options appear only when they have been entered for this run: an existing journey only when the producer confirms it, a courier only with a real quote. Courier cost assumes every active order is shipped.": "تظهر الخيارات فقط عند إدخالها لهذه الرحلة: الرحلة القائمة فقط عندما يؤكدها المنتج، وشركة التوصيل فقط مع عرض سعر حقيقي. تكلفة شركة التوصيل تفترض شحن كل طلب نشط.",
    "fulfilment by dedicated trip": "التوصيل برحلة مخصصة",
    "fulfilment by existing producer journey": "التوصيل برحلة قائمة للمنتج",
    "fulfilment by courier": "التوصيل عبر شركة توصيل",
    "Harvest size and prices are unknown until June: reconfirm with customers then.": "حجم الحصاد والأسعار غير معروفة حتى يونيو: أعد التأكيد مع العملاء حينها.",
    "Open harvest planning": "افتح تخطيط الحصاد",
    "Watch this demand": "راقب هذا الطلب",
    "Compare other options": "قارن خيارات أخرى",
    "No other fulfilment option has been entered, so a rescue cannot be checked.": "لم يُدخَل خيار توصيل آخر، لذلك لا يمكن التحقق من إنقاذ الرحلة.",
    "No existing journey entered. Add one only if you or another producer already drives to this city.": "لم تُدخَل رحلة قائمة. أضف واحدة فقط إذا كنت أنت أو منتج آخر تذهبون بالسيارة إلى هذه المدينة أصلًا.",
    "Enter a journey or courier quote": "أدخل رحلة أو عرض سعر شركة توصيل",
    "Interest from “What should Liwa bring to your city?”. Interest is not a reservation and nobody has paid.": "اهتمام من \"ماذا تُحضر ليوا إلى مدينتك؟\". الاهتمام ليس حجزًا ولم يدفع أحد شيئًا.",
    "A proposed run starts collecting real reservations. It still needs producer review, customer reconfirmation and approval. Interest does not become a reservation automatically.": "الرحلة المقترحة تبدأ بجمع حجوزات حقيقية. وما زالت تحتاج مراجعة المنتج وإعادة تأكيد العملاء والموافقة. الاهتمام لا يتحول إلى حجز تلقائيًا.",
    "Contribution = price − production cost − packaging − handling, after expected no-shows. Revenue is not profit.": "المساهمة = السعر − تكلفة الإنتاج − التغليف − المناولة، بعد احتساب من يُتوقع ألا يحضروا. الإيرادات ليست ربحًا.",
    "Not at break-even yet. Keep collecting interest; do not promise delivery.": "لم تبلغ نقطة التعادل بعد. استمر في جمع الاهتمام؛ ولا تَعِد بالتوصيل.",
    "Active reservations (submitted + reconfirmed)": "الحجوزات النشطة (المُرسلة + المعاد تأكيدها)",
    "Sales revenue if every order is collected (not profit)": "إيرادات المبيعات إذا استُلم كل طلب (ليست ربحًا)",
    "Variable costs (production, packaging, handling)": "التكاليف المتغيرة (الإنتاج، التغليف، المناولة)",
    "Contribution margin (revenue − variable costs)": "هامش المساهمة (الإيرادات − التكاليف المتغيرة)",
    "Expected contribution, A: drop-outs cancel before preparation": "المساهمة المتوقعة، أ: المنسحبون يلغون قبل التحضير",
    "Expected contribution, B: no-shows after preparation (conservative)": "المساهمة المتوقعة، ب: عدم الحضور بعد التحضير (تقدير متحفظ)",
    "Break-even target (fulfilment cost + safety margin)": "هدف التعادل (تكلفة التوصيل + هامش الأمان)",
    "Still needed to reach the target (scenario A)": "المتبقي لبلوغ الهدف (السيناريو أ)",
    "Expected contribution per order (current orders)": "المساهمة المتوقعة لكل طلب (الطلبات الحالية)",
    "Minimum viable similar orders (A)": "أقل عدد من الطلبات المشابهة لتنجح الرحلة (أ)",
    "Estimated net contribution after fulfilment (A; not guaranteed profit)": "صافي المساهمة التقديري بعد التوصيل (أ؛ ليس ربحًا مضمونًا)",
    "Fulfilment cost per order expected to be collected": "تكلفة التوصيل لكل طلب يُتوقع استلامه",
    "Courier quote per order (entered)": "عرض سعر شركة التوصيل لكل طلب (مُدخل)",
    "Scenario A is used to decide whether to ask customers to reconfirm. Approval and scheduling use scenario B with reconfirmed orders only. These are estimates from the costs entered; they are not guaranteed profit. The cost is not split between producers automatically: agree a split under Fair Share before approving.": "يُستخدم السيناريو أ لتقرير ما إذا كان يُطلب من العملاء إعادة التأكيد. أما الموافقة والجدولة فتستخدمان السيناريو ب مع الطلبات المعاد تأكيدها فقط. هذه تقديرات من التكاليف المُدخلة، وليست ربحًا مضمونًا. لا تُقسَم التكلفة بين المنتجين تلقائيًا: اتفقوا على التقسيم في \"القسمة العادلة\" قبل الموافقة.",
    "Distances are approximate road distances from Liwa; check them before relying on the result. Example figures in demo mode are invented.": "المسافات تقريبية بالطريق من ليوا؛ تحقق منها قبل الاعتماد على النتيجة. الأرقام في الوضع التجريبي مُختلَقة كمثال.",
    "Private to producers and the organiser. No method is fair by default: agree one before approving. Shared cost = fulfilment plus handling for orders expected to be collected.": "خاص بالمنتجين والمنظم. لا توجد طريقة عادلة تلقائيًا: اتفقوا على طريقة قبل الموافقة. التكلفة المشتركة = التوصيل مع المناولة للطلبات المتوقع استلامها.",
    "Shared cost to divide:": "التكلفة المشتركة المطلوب تقسيمها:",
    "Figures use expected no-shows (scenario A).": "الأرقام تحتسب عدم الحضور المتوقع (السيناريو أ).",
    "Submitted and reconfirmed reservations only (cancelled ones are left out).": "الحجوزات المُرسلة والمعاد تأكيدها فقط (الملغاة مستبعدة).",
    "Prepare only the “reconfirmed” quantities. “Submitted” is demand that has not been reconfirmed yet.": "حضّر فقط الكميات \"المعاد تأكيدها\". \"المُرسَل\" طلب لم يُعَد تأكيده بعد.",
    "Each card opens that product's page. Scans counted: only in the shared pilot (this device does not count visits).": "كل بطاقة تفتح صفحة ذلك المنتج. احتساب المسح: فقط في التجربة المشتركة (هذا الجهاز لا يحسب الزيارات).",
    "Purchase interest, not sales. Use a cautious conversion rate: in December nobody knows July prices, yields or who will still want a box.": "اهتمام بالشراء، وليس مبيعات. استخدم نسبة تحويل حذرة: في ديسمبر لا أحد يعرف أسعار يوليو أو حجم المحصول أو من سيظل يريد صندوقًا.",
    "Planning estimate": "تقدير للتخطيط",
    "Value at today's estimated price": "القيمة بالسعر التقديري اليوم",
    "Possible summer runs": "رحلات صيفية محتملة",
    "December interest does not become July revenue automatically. Harvest size, product availability, prices, food-safety packaging, no-shows, courier options and trips the producer already plans all change the picture. Reconfirm in June before planning any run.": "اهتمام ديسمبر لا يتحول تلقائيًا إلى إيرادات في يوليو. حجم الحصاد وتوفر المنتج والأسعار وتغليف سلامة الغذاء وعدم الحضور وخيارات شركات التوصيل والرحلات التي يخطط لها المنتج أصلًا كلها تغيّر الصورة. أعد التأكيد في يونيو قبل التخطيط لأي رحلة.",
    "No entered option covers its target. Enter a confirmed journey or a courier quote to compare more options.": "لا يوجد خيار مُدخل يغطي هدفه. أدخل رحلة مؤكدة أو عرض سعر شركة توصيل لمقارنة خيارات أكثر.",
    "Not entered": "غير مُدخل",
    "Enter this option": "أدخل هذا الخيار",
    "more orders do not help: each loses money": "مزيد من الطلبات لا يفيد: كل طلب يخسر مالًا",
    "Depends on the existing journey happening as planned.": "يعتمد على أن تتم الرحلة القائمة كما هو مخطط.",
    "No separate costs entered for the journey, so the run's other fixed costs are used.": "لم تُدخَل تكاليف منفصلة للرحلة، لذلك تُستخدم التكاليف الثابتة الأخرى للرحلة."
    });
  Object.assign(TPL, {"AED # of contribution still needed, about # more similar order. Do not promise delivery.": "ما زالت هناك حاجة إلى #1 درهم من المساهمة، أي نحو طلب مشابه إضافي (#2). لا تَعِد بالتوصيل بعد.", "About # more similar order for the current option. Visitors may lose interest while waiting; do not promise a date.": "نحو طلب مشابه إضافي (#1) للخيار الحالي. قد يفقد الزوار اهتمامهم أثناء الانتظار؛ لا تَعِد بموعد.", "# boxes of open interest for @ in \"What should Liwa bring?\". Those visitors have not reserved yet.": "#1 صناديق من الاهتمام المفتوح في @1 ضمن \"ماذا تُحضر ليوا؟\". هؤلاء الزوار لم يحجزوا بعد.", "# box of open interest for @ in \"What should Liwa bring?\". Those visitors have not reserved yet.": "صندوق واحد من الاهتمام المفتوح في @1 ضمن \"ماذا تُحضر ليوا؟\". هؤلاء الزوار لم يحجزوا بعد.", "Liwa to @: #% of the estimated target reached. Completed.": "ليوا إلى @1: تم بلوغ #1% من الهدف التقديري. اكتملت.", "Possibly later: it depends on the harvest and reconfirmation. At #% conversion this does not yet cover a dedicated trip (AED # vs AED #).": "ربما لاحقًا: يعتمد ذلك على الحصاد وإعادة التأكيد. بنسبة تحويل #1% لا يغطي هذا رحلة مخصصة بعد (#2 درهم مقابل #3 درهم).", "Possibly later: it depends on the harvest and reconfirmation. At #% conversion this could cover a dedicated trip (AED # vs AED #).": "ربما لاحقًا: يعتمد ذلك على الحصاد وإعادة التأكيد. بنسبة تحويل #1% قد يغطي هذا رحلة مخصصة (#2 درهم مقابل #3 درهم)."});
  Object.assign(EXACT, {"Close to the target": "قريبة من الهدف", "Invite more customers": "ادعُ مزيدًا من العملاء", "No option covers its target yet. Waiting for more demand is the honest choice.": "لا يوجد خيار يغطي هدفه بعد. انتظار مزيد من الطلب هو الخيار الصادق.", "Next stage: Customers asked to reconfirm.": "المرحلة التالية: طُلب من العملاء إعادة التأكيد.", "Next stage: Approved by the organiser.": "المرحلة التالية: وافق المنظم.", "Next stage: Scheduled for delivery.": "المرحلة التالية: مجدولة للتوصيل.", "Next stage: Completed.": "المرحلة التالية: اكتملت.", "Estimated break-even has not been reached.": "لم تُبلغ نقطة التعادل التقديرية بعد.", "I (producer) confirm these products will be available in these quantities": "أنا (المنتج) أؤكد توفر هذه المنتجات بهذه الكميات", "Cancellations or cost changes mean the estimate no longer reaches break-even. Returned to producer review.": "بسبب إلغاءات أو تغير في التكاليف لم يعد التقدير يبلغ نقطة التعادل. أُعيدت الرحلة إلى مراجعة المنتج.", "Orders no longer cover the trip. Returned to producer review.": "لم تعد الطلبات تغطي الرحلة. أُعيدت إلى مراجعة المنتج.", "Run completed": "اكتملت الرحلة", "Run cancelled": "أُلغيت الرحلة", "No further decisions for this run.": "لا قرارات أخرى لهذه الرحلة.", "Waiting for the first producer": "بانتظار أول منتج", "An empty oasis waiting for its first producer": "واحة فارغة تنتظر أول منتج", "This link may be from demo mode, or the producer has left the pilot.": "قد يكون هذا الرابط من الوضع التجريبي، أو أن المنتج غادر التجربة.", "Setup progress": "تقدم الإعداد"});
  Object.assign(EXACT, Object.fromEntries(Object.entries({"A reservation is a request, not a purchase. A run only goes ahead if enough people join, the producer approves and confirms stock, you reconfirm, and the organiser approves.": "الحجز طلب وليس شراءً. لا تتم الرحلة إلا إذا انضم عدد كافٍ من الناس، ووافق المنتج وأكد توفر الكميات، وأعدتَ أنت التأكيد، ووافق المنظم.", "Add a producer first.": "أضف منتجًا أولًا.", "Add another producer": "أضف منتجًا آخر", "Add run": "أضف رحلة", "Allow pop-ups to print the card.": "اسمح بالنوافذ المنبثقة لطباعة البطاقة.", "An illustration of activity in this app: no real trees are planted.": "رسم يوضح النشاط في هذا التطبيق: لا تُزرع أشجار حقيقية.", "Cancelled before preparation (costs avoided)": "أُلغي قبل التحضير (لا تكاليف)", "Check your internet connection and try again.": "تحقق من اتصالك بالإنترنت وحاول مرة أخرى.", "Choose a date in the future.": "اختر تاريخًا في المستقبل.", "Choose a date.": "اختر تاريخًا.", "Choose a product or a category.": "اختر منتجًا أو فئة.", "Choose a proposed date.": "اختر تاريخًا مقترحًا.", "Copy this link:": "انسخ هذا الرابط:", "Copy this:": "انسخ هذا:", "Costs and availability": "التكاليف والتوفر", "Costs stay private to producers and the organiser. Visitors only see the price.": "تبقى التكاليف خاصة بالمنتجين والمنظم. الزوار يرون السعر فقط.", "Costs, margins and packing lists are private. They are only sent by the database after the organiser PIN is checked.": "التكاليف والهوامش وقوائم التعبئة خاصة. لا ترسلها قاعدة البيانات إلا بعد التحقق من رمز المنظم.", "Could not load data:": "تعذّر تحميل البيانات:", "Create a run under Operations → Pilot setup, or propose one from visitor demand on the Intelligence tab.": "أنشئ رحلة من العمليات ← إعداد التجربة، أو اقترح واحدة من طلب الزوار في تبويب التحليل الذكي.", "Create or join a run": "أنشئ رحلة أو انضم إليها", "Demand could support a run": "الطلب قد يكفي لرحلة", "Demo interest is fictional.": "الاهتمام في الوضع التجريبي خيالي.", "Demo: producers and participants are fictional.": "تجريبي: المنتجون والمشاركون خياليون.", "Driver, vehicle, cool storage and pickup point are arranged": "تم ترتيب السائق والسيارة والتبريد ونقطة الاستلام", "Courier booking, packaging and customer addresses are arranged": "تم ترتيب حجز شركة التوصيل والتغليف وعناوين العملاء", "The existing journey is confirmed, with space, cool storage and the pickup point arranged": "الرحلة القائمة مؤكدة، مع ترتيب المساحة والتبريد ونقطة الاستلام", "Enter a pickup point.": "أدخل نقطة الاستلام.", "Enter a product name.": "أدخل اسم المنتج.", "Enter the producer's name.": "أدخل اسم المنتج (البائع).", "Explore demand": "استكشف الطلب", "First product": "المنتج الأول", "Fulfilment updated.": "تم تحديث طريقة التوصيل.", "Keep collecting interest": "واصل جمع الاهتمام", "Main category": "الفئة الرئيسية", "Missing information": "معلومات ناقصة", "No action needed.": "لا حاجة لأي إجراء.", "No active orders yet, so there is nothing to split.": "لا توجد طلبات نشطة بعد، فلا شيء لتقسيمه.", "No producers have joined this pilot yet.": "لم ينضم أي منتج إلى هذه التجربة بعد.", "No recommendation": "لا توصية", "No runs yet": "لا توجد رحلات بعد", "No-show after preparation (costs already paid)": "عدم حضور بعد التحضير (التكاليف دُفعت)", "No: prices do not cover costs.": "لا: الأسعار لا تغطي التكاليف.", "Not as planned, but a confirmed alternative works.": "ليست كما خُطط لها، لكن يوجد بديل مؤكد ينجح.", "Not confirmed. The run only happens if the producer approves it and you reconfirm.": "غير مؤكدة. لا تتم الرحلة إلا إذا وافق عليها المنتج وأعدتَ أنت التأكيد.", "Not unlocked.": "غير مفتوح.", "Not viable: each order loses money": "غير مجدية: كل طلب يخسر مالًا", "Not yet.": "ليس بعد.", "One-way km": "كم في اتجاه واحد", "Only available in demo mode.": "متاح في الوضع التجريبي فقط.", "Open Intelligence": "افتح التحليل الذكي", "Organiser PIN": "رمز المنظم", "Packaging per item (AED)": "التغليف لكل قطعة (درهم)", "Packed weight (g, optional)": "الوزن بعد التعبئة (غرام، اختياري)", "Pickup point is required.": "نقطة الاستلام مطلوبة.", "Pilot data on this device deleted.": "حُذفت بيانات التجربة من هذا الجهاز.", "Pilot on this device only. To share across phones, set up Supabase (docs/supabase-setup.md).": "تجربة على هذا الجهاز فقط. لمشاركتها بين الهواتف، أعدّ Supabase ‏(docs/supabase-setup.md).", "Pilot on this device only. To share across phones, set up Supabase (docs/supabase-setup.md). Add only real details, with the producer's permission. Unfinished entries are kept on this device so you can resume.": "تجربة على هذا الجهاز فقط. لمشاركتها بين الهواتف، أعدّ Supabase ‏(docs/supabase-setup.md). أضف تفاصيل حقيقية فقط، وبإذن المنتج. تُحفظ الإدخالات غير المكتملة على هذا الجهاز لتكمل لاحقًا.", "Pilot terms": "شروط التجربة", "Possibly later: it depends on the harvest and reconfirmation.": "ربما لاحقًا: يعتمد ذلك على الحصاد وإعادة التأكيد.", "Price to customers (AED)": "السعر للعملاء (درهم)", "Prices do not cover costs": "الأسعار لا تغطي التكاليف", "Producer or business name": "اسم المنتج أو النشاط التجاري", "Producer profile": "ملف المنتج", "Producer saved.": "حُفظ المنتج.", "Product saved.": "حُفظ المنتَج.", "Production cost per item (AED)": "تكلفة الإنتاج لكل قطعة (درهم)", "Proposed date: not confirmed.": "التاريخ المقترح: غير مؤكد.", "Proposed run created. Share it so visitors can reserve.": "أُنشئت الرحلة المقترحة. شاركها ليتمكن الزوار من الحجز.", "Read-aloud uses your phone's own voices. Nothing is sent by Liwa365.": "القراءة بصوت عالٍ تستخدم أصوات هاتفك. ليوا365 لا ترسل شيئًا.", "Ready for approval": "جاهزة للموافقة", "Ready for review": "جاهزة للمراجعة", "Ready to schedule": "جاهزة للجدولة", "Reconfirmed orders do not cover the trip yet": "الطلبات المعاد تأكيدها لا تغطي الرحلة بعد", "Run added. Check its costs on the Finance tab.": "أُضيفت الرحلة. راجع تكاليفها في تبويب المالية.", "Run details are missing.": "تفاصيل الرحلة ناقصة.", "Runs, dates and pickup points can change or be cancelled. If a run is cancelled, nothing is owed by anyone.": "قد تتغير الرحلات والمواعيد ونقاط الاستلام أو تُلغى. إذا أُلغيت رحلة، فلا يدين أحد بشيء.", "Save producer": "احفظ المنتج", "Save product": "احفظ المنتَج", "Saved. The selected option was removed, so the run uses a dedicated trip again.": "تم الحفظ. أُزيل الخيار المحدد، فعادت الرحلة إلى رحلة مخصصة.", "Scan to reserve for pickup in your city. No payment today.": "امسح الرمز واحجز للاستلام في مدينتك. لا دفع اليوم.", "Scan to reserve for pickup. Nothing to pay now.": "امسح الرمز واحجز للاستلام. لا شيء تدفعه الآن.", "Scheduled pickup. Pay on pickup.": "استلام مجدول. الدفع عند الاستلام.", "Seasons (from the producer):": "المواسم (من المنتج):", "Seasons (optional, e.g. \"Rutab in July\")": "المواسم (اختياري، مثل \"رطب في يوليو\")", "See what visitors asked Liwa to bring and which cities look promising on the Intelligence tab.": "اطّلع في تبويب التحليل الذكي على ما طلبه الزوار وعلى المدن الواعدة.", "Shared pilot (unlocked).": "التجربة المشتركة (مفتوحة).", "Shared pilot data cannot be reset from the app.": "لا يمكن إعادة ضبط بيانات التجربة المشتركة من التطبيق.", "Start with the guided setup under Operations.": "ابدأ بالإعداد الموجَّه في العمليات.", "Tap again to cancel the run": "اضغط مرة أخرى لإلغاء الرحلة", "Tap again to delete all pilot data on this device": "اضغط مرة أخرى لحذف كل بيانات التجربة من هذا الجهاز", "Tap again: back to review, reconfirmations reset": "اضغط مرة أخرى: عودة إلى المراجعة وإلغاء إعادات التأكيد", "The estimated target is reached, but this is not a confirmed delivery yet.": "تم بلوغ الهدف التقديري، لكن هذا ليس توصيلًا مؤكدًا بعد.", "Their story, in their own words (optional)": "قصتهم بكلماتهم (اختياري)", "This browser could not save data (storage full or blocked).": "تعذّر على هذا المتصفح حفظ البيانات (المساحة ممتلئة أو محظورة).", "This browser could not save the reservation key (storage full or blocked). Nothing was sent.": "تعذّر على هذا المتصفح حفظ مفتاح الحجز (المساحة ممتلئة أو محظورة). لم يُرسل شيء.", "This browser is blocking storage (private mode?). Data may not be saved.": "هذا المتصفح يمنع الحفظ (وضع التصفح الخاص؟). قد لا تُحفظ البيانات.", "This interest ID is already used.": "رقم هذا الاهتمام مستخدم مسبقًا.", "This pledge ID is already used.": "رقم هذا التعهد مستخدم مسبقًا.", "This reservation ID is already used.": "رقم هذا الحجز مستخدم مسبقًا.", "This product is picked in summer, so it cannot be reserved yet. Register interest so the producer sees demand before the harvest.": "هذا المنتج يُجنى في الصيف، لذلك لا يمكن حجزه بعد. سجّل اهتمامك ليرى المنتج الطلب قبل الحصاد.", "This run is closed.": "هذه الرحلة مغلقة.", "Tick the confirmation under Operations → Lifecycle.": "ضع علامة التأكيد في العمليات ← مراحل الرحلة.", "Unknown product.": "منتج غير معروف.", "Unknown run.": "رحلة غير معروفة.", "Unknown summer product.": "منتج صيفي غير معروف.", "Unlock producer view": "افتح عرض المنتج", "Unlock the producer view with the organiser PIN first.": "افتح عرض المنتج برمز المنظم أولًا.", "Viable on reconfirmed orders": "مجدية بالطلبات المعاد تأكيدها", "Waiting for reconfirmations": "بانتظار إعادة التأكيد", "Weight uses each product's packed weight as entered.": "الوزن يعتمد على وزن كل منتج بعد التعبئة كما أُدخل.", "Wrong organiser PIN, or locked for 15 minutes after 5 wrong attempts.": "رمز المنظم خاطئ، أو القفل مفعّل 15 دقيقة بعد 5 محاولات خاطئة.", "Yes, on the current estimate.": "نعم، وفق التقدير الحالي.", "You can cancel at any time before the run is completed, from My Box.": "يمكنك الإلغاء في أي وقت قبل اكتمال الرحلة، من صندوقي.", "You pay the producer directly at pickup, and only if the run goes ahead. Prices are set by each producer.": "تدفع للمنتج مباشرة عند الاستلام، وفقط إذا تمت الرحلة. كل منتج يحدد أسعاره.", "Your last submission may not have reached the database. Tap “Retry submission”: it reuses the same reservation code, so nothing is added twice.": "ربما لم يصل آخر إرسال إلى قاعدة البيانات. اضغط \"أعد الإرسال\": يُستخدم رقم الحجز نفسه، فلا يُضاف شيء مرتين.", "Getting started": "البداية", "Set up your first producer": "أعدّ أول منتج", "Five short steps: profile, first product, costs and availability, explore demand, then create or join a run. Your progress is saved on this device.": "خمس خطوات قصيرة: الملف، أول منتج، التكاليف والتوفر، استكشاف الطلب، ثم إنشاء رحلة أو الانضمام إليها. يُحفظ تقدمك على هذا الجهاز.", "Start the guided setup": "ابدأ الإعداد الموجَّه", "No city has runs or interest yet.": "لا توجد رحلات أو اهتمام في أي مدينة بعد.", "No recommendations yet: there are no active runs or visitor interest.": "لا توصيات بعد: لا توجد رحلات نشطة أو اهتمام من الزوار.", "No visitor has asked for anything yet.": "لم يطلب أي زائر شيئًا بعد.", "Add a producer and a product first.": "أضف منتجًا ومنتَجًا أولًا.", "Place (e.g. Liwa, Mezaira'a)": "المكان (مثل ليوا، مزيرعة)", "Available": "متوفر", "Time": "الوقت", "To join a run another producer already has, add your products and tell the organiser; the box lets visitors mix producers on the same run.": "للانضمام إلى رحلة لمنتج آخر، أضف منتجاتك وأخبر المنظم؛ فالصندوق يتيح للزوار الجمع بين منتجين في الرحلة نفسها.", "Delete all pilot data on this device": "احذف كل بيانات التجربة من هذا الجهاز", "No harvest interest yet.": "لا يوجد اهتمام بالحصاد بعد.", "PRODUCER": "منتِج", "PRODUCERS": "منتجون", "Calendar reminder saved. Open the file to add it to your calendar.": "حُفظ تذكير التقويم. افتح الملف لإضافته إلى تقويمك.", "Copying is blocked here. The text is selected: press and hold, then Copy.": "النسخ محظور هنا. النص محدد: اضغط مطولًا ثم اختر نسخ.", "Demo data reset.": "أُعيد ضبط البيانات التجريبية.", "Link copied.": "تم نسخ الرابط.", "Run cancelled.": "أُلغيت الرحلة.", "Trip costs saved.": "حُفظت تكاليف الرحلة.", "Added to My Box (view only).": "أُضيف إلى صندوقي (للعرض فقط).", "Already received. Nothing was added twice.": "تم الاستلام مسبقًا. لم يُضَف شيء مرتين.", "That change is not possible at this stage. Nothing was changed.": "هذا التغيير غير ممكن في هذه المرحلة. لم يتغير شيء.", "This suggestion no longer applies. Nothing was changed.": "هذا الاقتراح لم يعد ينطبق. لم يتغير شيء."}).filter(([k]) => !(k in EXACT))));
  const CITY_RE = new RegExp(Object.keys(CITY).sort((a, b) => b.length - a.length).map(c => c.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&')).join('|'), 'g');
  Object.assign(EXACT, { // v1.0.2 Stay connected
    'Remind me to check this run': 'ذكّرني بمراجعة هذه الرحلة',
    'Add pickup to my calendar': 'أضف موعد الاستلام إلى تقويمي',
    'No pickup date goes in your calendar yet: the run is tentative until the producer approves it and you reconfirm. Liwa365 sends no messages.': 'لن يُضاف موعد استلام إلى تقويمك بعد: الرحلة مبدئية حتى يوافق المنتج وتؤكّد حجزك. ليوا365 لا ترسل رسائل.',
    'Next: nothing to do now. Check back here. Liwa365 sends no messages.': 'الخطوة التالية: لا شيء مطلوب الآن. عُد إلى هنا لاحقًا. ليوا365 لا ترسل رسائل.',
    'Next: reconfirm below, or cancel.': 'الخطوة التالية: أكّد حجزك أدناه، أو ألغِه.',
    'Next: the organiser is setting the exact time and place. Check back here.': 'الخطوة التالية: المنظّم يحدّد الوقت والمكان بالضبط. عُد إلى هنا لاحقًا.',
    'Next: you did not reconfirm, so your box may not be packed. Ask the organiser.': 'الخطوة التالية: لم تؤكّد حجزك، لذلك قد لا يُجهَّز صندوقك. اسأل المنظّم.',
    'Pickup saved to a calendar file. Open it to add it to your calendar.': 'تم حفظ موعد الاستلام في ملف تقويم. افتحه لإضافته إلى تقويمك.'
  });

  Object.assign(EXACT, {"Ready to schedule": "جاهزة للجدولة", "Ready for approval": "جاهزة للموافقة", "Ready for review": "جاهزة للمراجعة", "Prices do not cover costs": "الأسعار لا تغطي التكاليف", "Waiting for reconfirmations": "بانتظار تأكيد الحجوزات", "Demand could support a run": "قد يكفي الطلب لتسيير رحلة", "Compare other options": "قارن خيارات أخرى", "Keep collecting interest": "استمر في جمع الاهتمام", "Scheduled": "مجدولة", "Review approval": "راجع الموافقة", "Arrange and schedule": "رتّب وجدول", "Open packing list": "افتح قائمة التجهيز", "The current option covers its target. No change needed.": "الخيار الحالي يغطي هدفه. لا حاجة إلى تغيير.", "This run is past producer review. Switching changes the terms customers agreed to, so it goes back to producer review and every reconfirmation is reset.": "تجاوزت هذه الرحلة مرحلة مراجعة المنتج. التبديل يغيّر الشروط التي وافق عليها العملاء، لذلك تعود الرحلة إلى مراجعة المنتج وتُلغى كل التأكيدات.", "The estimate reaches break-even and the pooled trip costs less per collected order than the courier quote entered. Ready for producer review. This is an estimate, not guaranteed profit.": "التقدير يبلغ نقطة التعادل، والرحلة المشتركة أقل تكلفة لكل طلب مُستلَم من عرض سعر شركة التوصيل المُدخَل. جاهزة لمراجعة المنتج. هذا تقدير وليس ربحًا مضمونًا.", "a run may be possible; reconfirm demand in June": "قد تكون الرحلة ممكنة؛ أعد تأكيد الطلب في يونيو", "not enough interest yet": "الاهتمام غير كافٍ بعد", "Arrange driver, vehicle, cool storage and pickup point, then schedule.": "رتّب السائق والمركبة والتخزين المبرّد ونقطة الاستلام، ثم جدول الرحلة.", "Demo data can never schedule a real delivery. Switch to pilot mode.": "البيانات التجريبية لا يمكنها أبدًا جدولة توصيل حقيقي. انتقل إلى الوضع المباشر.", "Demo runs can never be scheduled.": "لا يمكن أبدًا جدولة الرحلات التجريبية.", "Demo data cannot be completed.": "لا يمكن إكمال البيانات التجريبية.", "Scheduled by the organiser. Prepare the reconfirmed quantities on the packing list.": "جدولها المنظّم. جهّز الكميات المؤكَّدة الموجودة في قائمة التجهيز.", "Yes, on the current estimate.": "نعم، حسب التقدير الحالي.", "Not yet.": "ليس بعد."});
  Object.assign(TPL, {"# of # orders reconfirmed. Expected contribution AED # covers the AED # target in the conservative case.": "تم تأكيد #1 من #2 طلبات. المساهمة المتوقعة #3 درهم تغطي الهدف #4 درهم في الحالة المتحفظة.", "# reconfirmed of # active orders. Expected contribution if no-shows happen after preparation: AED # of AED # needed.": "#1 مؤكَّدة من #2 طلبات نشطة. المساهمة المتوقعة إذا تغيّب بعض العملاء بعد التجهيز: #3 درهم من #4 درهم مطلوبة.", "Reconfirmed: # of # active orders · expected contribution if no-shows happen after preparation AED # of AED # needed.": "المؤكَّدة: #1 من #2 طلبات نشطة · المساهمة المتوقعة إذا تغيّب بعض العملاء بعد التجهيز #3 درهم من #4 درهم مطلوبة.", "#% of the break-even target (reconfirmed orders, conservative scenario B). The marker is #%.": "#1% من هدف نقطة التعادل (الطلبات المؤكَّدة، السيناريو المتحفظ ب). المؤشر عند #2%.", "At #% conversion a July run could cover a dedicated trip (AED # vs AED #).": "بنسبة تحويل #1% قد تغطي رحلة يوليو رحلةً مخصصة (#2 درهم مقابل #3 درهم).", "@: about # orders, estimated contribution AED # vs trip target AED # →": "@1: نحو #1 طلبات، مساهمة تقديرية #2 درهم مقابل هدف الرحلة #3 درهم ←", "@: about # order, estimated contribution AED # vs trip target AED # →": "@1: نحو طلب واحد (#1)، مساهمة تقديرية #2 درهم مقابل هدف الرحلة #3 درهم ←", "# reconfirmed orders cover the AED # target even if no-shows happen after preparation (expected AED #).": "#1 طلبات مؤكَّدة تغطي الهدف #2 درهم حتى لو تغيّب بعض العملاء بعد التجهيز (المتوقع #3 درهم).", "# reconfirmed order cover the AED # target even if no-shows happen after preparation (expected AED #).": "#1 طلب مؤكَّد يغطي الهدف #2 درهم حتى لو تغيّب بعض العملاء بعد التجهيز (المتوقع #3 درهم).", "# of # order reconfirmed. Expected contribution AED # covers the AED # target in the conservative case.": "تم تأكيد #1 من #2 طلب. المساهمة المتوقعة #3 درهم تغطي الهدف #4 درهم في الحالة المتحفظة."});

  function tpl(s, attr) {
    const nums = [], cities = [];
    let k = s.replace(CITY_RE, m => { cities.push(m); return '@'; }).replace(/\d+(?:[.,]\d+)*/g, m => { nums.push(m); return '#'; });
    const t = TPL[k] || (attr ? TPL['@aria-label: ' + k] : null); if (t == null) return null;
    return t.replace(/#(\d+)/g, (m, i) => nums[i - 1] != null ? nums[i - 1] : m).replace(/@(\d+)/g, (m, i) => cities[i - 1] != null ? city(cities[i - 1]) : m);
  }

  const PATTERNS = [
    [/^([^\d][^·]*?) · (Ready to schedule|Ready for approval|Ready for review|Prices do not cover costs|Waiting for reconfirmations|Demand could support a run|Close to the target|Compare other options|Keep collecting interest|Scheduled)$/, m => `${city(m[1])} · ${EXACT[m[2]]}`],
    [/^Propose a run to (.+)$/, m => `اقترح رحلة إلى ${city(m[1])}`],
    [/^(Yes, on the current estimate\.|Not yet\.|Not as planned, but a confirmed alternative works\.|No: prices do not cover costs\.|Possibly later: it depends on the harvest and reconfirmation\.) (.+)$/, m => { const a = tr(m[1]), b2 = tr(m[2]); return a != null && b2 != null ? `${a} ${b2}` : null; }],
    [/^Next: orders close on ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4})\. Come back that evening to see if the run reached its target\.$/, m => `الخطوة التالية: تُغلق الطلبات ${dates(m[1])}. عُد في ذلك المساء لترى إن وصلت الرحلة إلى هدفها.`],
    [/^Next: collect your box on ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4}) · (\d\d:\d\d)\.$/, m => `الخطوة التالية: استلم صندوقك ${dates(m[1])} · ${m[2]}.`],
    [/^(\d+)\. (Producer profile|First product|Costs and availability|Explore demand|Create or join a run)$/, m => `${m[1]}. ${EXACT[m[2]]}`],
    [/^(\d+)–(\d+)\. Add a product with its costs$/, m => `${m[1]}–${m[2]}. أضف منتجًا مع تكاليفه`],
    [/^Product name and size \(e\.g\. "Khalas dates, (\d+) kg"\)$/, m => `اسم المنتج وحجمه (مثل "تمر خلاص، ${m[1]} كغ")`],
    [/^Could not load data: (.+)$/, m => `تعذّر تحميل البيانات: ${m[1]}`],
    [/^Database (read|write) failed \((.+)$/, m => `فشلت ${m[1] === 'read' ? 'القراءة من' : 'الكتابة في'} قاعدة البيانات (${m[2]}`],
    [/^Current · (.+)$/, m => (EXACT[m[1]] ? `الحالي · ${EXACT[m[1]]}` : null)],
    [/^(\d+) orders?: (\d+)% of the (AED [\d.,]+) target for an? (dedicated trip|existing producer journey|courier)\.(?: About (\d+) more similar orders? needed\.)?$/, m => `${m[1]} ${m[1] === '1' ? 'طلب' : 'طلبات'}: ${m[2]}% من هدف ${m[3]} لـ${{ 'dedicated trip': 'رحلة مخصصة', 'existing producer journey': 'رحلة قائمة للمنتج', courier: 'شركة توصيل' }[m[4]]}.${m[5] ? ` نحتاج نحو ${m[5]} ${m[5] === '1' ? 'طلب مشابه إضافي' : 'طلبات مشابهة إضافية'}.` : ''}`],
    [/^Open interest in ([^:]+): (.+) boxes?\. Interest is not an order\.$/, m => { const W = { dates: 'تمور', honey: 'عسل', 'date syrup (dibs)': 'دبس التمر', crafts: 'حِرف', rutab: 'رطب', other: 'أخرى' }; const parts = m[2].split(', ').map(x => { const q = /^(.+) \((\d+)\)$/.exec(x); return q && W[q[1]] ? `${W[q[1]]} (${q[2]})` : null; }); return parts.every(Boolean) ? `اهتمام مفتوح في ${city(m[1])}: ${parts.join('، ')} صناديق. الاهتمام ليس طلبًا.` : null; }],
    [/^With this split, (.+) would carry more cost than their products contribute\. Discuss before approving; another method or a manual agreement may suit better\.$/, m => `بهذا التقسيم، سيتحمّل ${m[1].split(' and ').join(' و')} تكلفة أكبر مما تساهم به منتجاتهم. ناقشوا ذلك قبل الموافقة؛ فقد تناسبكم طريقة أخرى أو اتفاق يدوي.`],
    [/^With this split, (.+) would carry more cost than its products contribute\. Discuss before approving; another method or a manual agreement may suit better\.$/, m => `بهذا التقسيم، سيتحمّل ${m[1]} تكلفة أكبر مما تساهم به منتجاته. ناقشوا ذلك قبل الموافقة؛ فقد تناسبكم طريقة أخرى أو اتفاق يدوي.`],
    [/^Depends on the existing journey: (.+)$/, m => `يعتمد على الرحلة القائمة: ${m[1]}`],
    [/^Keep my (.+) only$/, m => { const k = Object.keys(TRCAT).find(x => x.toLowerCase() === m[1]); return k ? `أكتفي ب${TRCAT[k]} فقط` : null; }],
    [/^Add (.+) to my box$/, m => (/[\u0600-\u06FF]/.test(m[1]) ? `أضف ${m[1]} إلى صندوقي` : null)],
    [/^(Dates|Date syrup|Honey|Sadu craft|Rutab|Your box) only$/, m => `${TRCAT[m[1]]} فقط`],
    [/^(Dates|Date syrup|Honey|Sadu craft|Rutab|Your box) \+ (.+)$/, m => `${TRCAT[m[1]]} + ${m[2]}`],
    [/^(.+) run at (\d+)%$/, m => (CITY[m[1]] ? `رحلة ${CITY[m[1]]} عند ${m[2]}%` : null)],
    [/^No connection to the shared database\. Showing what this phone last loaded \((\d{1,2}) (\w{3}),? (\d\d:\d\d), UAE time\)\. Reserving, cancelling and reconfirming need internet\.$/, m => `لا يوجد اتصال بقاعدة البيانات المشتركة. نعرض آخر ما حمّله هذا الهاتف (${m[1]} ${MON[m[2]] || m[2]}، ${m[3]} بتوقيت الإمارات). الحجز والإلغاء وإعادة التأكيد تحتاج إلى الإنترنت.`],
    [/^AED (-?[\d.,]+)$/, m => `${m[1][0] === '-' ? '\u2066' + m[1] + '\u2069' : m[1]} درهم`],
    [/^· (.+)$/, m => (isDemo() && DEMO_EXACT[m[1]] ? '· ' + DEMO_EXACT[m[1]] : (EXACT[m[1]] ? '· ' + EXACT[m[1]] : null))],
    [/^Orders close in (\d+) days$/, m => `تُغلق الطلبات بعد ${m[1]} ${+m[1] <= 10 ? 'أيام' : 'يومًا'}`],
    [/^Orders close (\d+) days before the run, so producers have time to pick, pack and confirm stock\.$/, m => `تُغلق الطلبات قبل الرحلة بـ ${m[1]} أيام، ليتسع للمنتجين وقت القطف والتعبئة وتأكيد المخزون.`],
    [/^Photo from (.+)$/, m => `صورة من ${m[1]}`],
    [/^Add 1 × (.+) from (.+), another Liwa maker, to bring this run to its minimum\.$/, m => `أضف 1 × ${m[1]} من ${m[2]}، وهو منتج آخر من ليوا، لتصل هذه الرحلة إلى حدها الأدنى.`],
    [/^Added: 1 × (.+)\.$/, m => `تمت الإضافة: 1 × ${m[1]}.`],
    [/^(\d+)% → (\d+)% of the estimated target$/, m => `${m[1]}% ← ${m[2]}% من الهدف التقديري`],
    [/^Pay on pickup: (AED [\d.,]+)$/, m => `الدفع عند الاستلام: ${m[1]}`],
    [/^Reservation (\w+) is now in My Box in this browser\. You can check, reconfirm or cancel it here\.$/, m => `أصبح الحجز ${m[1]} في "صندوقي" في هذا المتصفح. يمكنك متابعته أو إعادة تأكيده أو إلغاؤه من هنا.`],
    [/^Reservation (\w+) is already in My Box in this browser\.$/, m => `الحجز ${m[1]} موجود مسبقًا في "صندوقي" في هذا المتصفح.`],
    [/^Liwa → ([^,·]+?)( \(proposed\))?$/, m => `ليوا ← ${city(m[1])}${m[2] ? ' (مقترحة)' : ''}`],
    [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), .* · (\d\d:\d\d)$/, m => dates(m[0])],
    [/^of the estimated target · (\d+) reservations?$/, m => `من الهدف التقديري · عدد الحجوزات ${m[1]}`],
    [/^(Not a confirmed delivery\.|Scheduled by the organiser\.)\s*(?:Pickup: (.*))?$/, m => (m[1][0] === 'N' ? 'ليس توصيلًا مؤكدًا.' : 'جدولها المنظم.') + (m[2] != null ? ` نقطة الاستلام: ${m[2]}` : '')],
    [/^Pickup: (.+)\. Submitting is not a purchase\. The run only goes ahead after producer approval and your reconfirmation\. Percentages are estimates from the producer's costs, which stay private\.$/, m => `نقطة الاستلام: ${m[1]}. الإرسال ليس شراءً. لا تتم الرحلة إلا بعد موافقة المنتج وإعادة تأكيدك. النسب تقديرات من تكاليف المنتج، التي تبقى خاصة.`],
    [/^ 100% means the estimated target only: producer approval, stock and your reconfirmation are still needed\.$/, () => ' 100% تعني الهدف التقديري فقط: لا تزال موافقة المنتج والمخزون وإعادة تأكيدك مطلوبة.'],
    [/^Proposed run:$/, () => 'رحلة مقترحة:'],
    [/^date and pickup are not agreed yet\. Pickup: (.*)$/, m => `الموعد ونقطة الاستلام غير متفق عليهما بعد. نقطة الاستلام: ${m[1]}`],
    [/^Now, by the calendar: (.+) · (.+)$/, m => `الآن، حسب التقويم: ${STAGE[m[1]] || m[1]} · ${STAGE_T[m[2]] || m[2]}`],
    [/^(\d+) producers? · (\d+) active reservations? · (\d+) harvest interests? · (\d+) city wish(?:es)?\. (Demo: producers and participants are fictional\. )?An illustration of activity in this app: no real trees are planted\.$/,
      m => `عدد المنتجين ${m[1]} · الحجوزات النشطة ${m[2]} · الاهتمام بالحصاد ${m[3]} · أمنيات المدن ${m[4]}. ${m[5] ? 'تجريبي: المنتجون والمشاركون خياليون. ' : ''}رسم توضيحي للنشاط في هذا التطبيق: لا تُزرع أشجار حقيقية.`],
    [/^No producers have joined this pilot yet\. (Demo: producers and participants are fictional\. )?An illustration of activity in this app: no real trees are planted\.$/, () => 'لم ينضم أي منتج إلى هذه التجربة بعد. رسم توضيحي للنشاط في هذا التطبيق: لا تُزرع أشجار حقيقية.'],
    [/^About (\d+) more similar orders? would reach the estimated target\. Then the producer reviews it\.$/, m => `نحتاج إلى نحو ${m[1]} من الطلبات المماثلة الإضافية لبلوغ الهدف التقديري. بعدها يراجع المنتج الرحلة.`],
    [/^Run Liwa to (.+)$/, m => `رحلة ليوا إلى ${city(m[1])}`],
    [/^Liwa to (.+?): (\d+)% of the estimated target reached\. (.+?)\.(?: (Not a confirmed delivery\.|.*))?$/, m => `ليوا إلى ${city(m[1])}: تم بلوغ ${m[2]}% من الهدف التقديري. ${st(m[3])}.${m[4] == null ? '' : ' ' + (m[4] === 'Not a confirmed delivery.' ? 'ليس توصيلًا مؤكدًا.' : m[4])}`],
    [/^(AED [\d.,]+) · available for this run$/, m => `${m[1]} · متاح لهذه الرحلة`],
    [/^(AED [\d.,]+) · run closed to new reservations$/, m => `${m[1]} · الرحلة مغلقة أمام الحجوزات الجديدة`],
    [/^Fewer (.+)$/, m => `أقل: ${m[1]}`, 'attr'], [/^More (.+)$/, m => `أكثر: ${m[1]}`, 'attr'], [/^Quantity of (.+)$/, m => `الكمية: ${m[1]}`, 'attr'],
    [/^(items?|producers?) ·$/, m => (m[1][0] === 'i' ? 'قطع ·' : 'منتجين ·')],
    [/^Your Liwa Box: (\d+) items? \((\d+) products?\) from (\d+) producers?$/, m => `صندوق ليوا: عدد القطع ${m[1]} (عدد المنتجات ${m[2]}) من عدد المنتجين ${m[3]}`],
    [/^Liwa → (.+?), ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4})(?: · (.*))?$/, m => `ليوا ← ${city(m[1])}، ${dates(m[2])}${m[3] != null ? ' · ' + m[3] : ''}`],
    [/^(\d+)% of the estimated target · (.+)$/, m => `${m[1]}% من الهدف التقديري · ${st(m[2])}`],
    [/^· Liwa → (.+?)(?:, ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4}))?(?: · (\d+) items?)?$/, m => `· ليوا ← ${city(m[1])}${m[2] ? '، ' + dates(m[2]) : ''}${m[3] ? ' · عدد القطع ' + m[3] : ''}`],
    [/^Your reservation: (.+?)( · WhatsApp share opened)? · Run: (.+)$/, m => `حجزك: ${st(m[1])}${m[2] ? ' · تم فتح المشاركة عبر واتساب' : ''} · الرحلة: ${st(m[3])}`],
    [/^· (\d+) × (.+) · (.+)$/, m => `· ${m[1]} × ${m[2]} · ${city(m[3])}`],
    [/^· interest sent \(not a reservation\)$/, () => '· تم إرسال الاهتمام (ليس حجزًا)'], [/^· Status: interest registered \(not an order\)$/, () => '· الحالة: اهتمام مسجّل (ليس طلبًا)'],
    [/^· (.+)$/, m => (STATUS[m[1]] ? '· ' + STATUS[m[1]] : null)],
    [/^Pack · Seal · Join · reference (\w+)$/, m => `اجمع · اختم · انضم · الرقم المرجعي ${m[1]}`],
    [/^(\d+) items? from (\d+) producers?$/, m => `عدد القطع ${m[1]} من عدد المنتجين ${m[2]}`],
    [/^(\d+)% → (\d+)% of the estimated target\.$/, m => `${m[1]}% ← ${m[2]}% من الهدف التقديري.`],
    [/^Sealed Liwa Box, reference (\w+), (\d+) producers?$/, m => `صندوق ليوا مختوم، الرقم المرجعي ${m[1]}، عدد المنتجين ${m[2]}`],
    [/^Tell Liwa what you would like from (.+)\.$/, m => `أخبر ليوا بما تريده من ${m[1]}.`],
    [/^estimated (AED [\d.,]+)$/, m => `تقديري ${m[1]}`],
    [/^(.+) · (.+) · estimated (AED [\d.,]+), confirmed at harvest$/, m => `${m[1]} · ${m[2]} · سعر تقديري ${m[3]}، يُؤكَّد عند الحصاد`],
    [/^(.+?) · summer$/, m => `${m[1]} · صيفي`],
    [/^(Abu Dhabi|Al Ain|Dubai|Sharjah \/ Northern Emirates|Ruwais \/ Madinat Zayed):$/, m => city(m[1]) + ':'],
    [/^· (\d+) box(?:es)? from (\d+) (?:person|people)$/, m => `· عدد الصناديق ${m[1]} من عدد الأشخاص ${m[2]}`],
    [/^Nobody in (.+) has asked yet\. Be the first\.$/, m => `لم يطلب أحد في ${city(m[1])} بعد. كن الأول.`],
    [/^No run to (.+) yet\.$/, m => `لا توجد رحلة إلى ${city(m[1])} بعد.`],
    [/^Tell producers what you want\. When enough people in (.+) ask, a producer can propose a run\.$/, m => `أخبر المنتجين بما تريده. عندما يطلب عدد كافٍ من الناس في ${city(m[1])}، يمكن للمنتج اقتراح رحلة.`],
    [/^What should Liwa bring to (.+)\?$/, m => `ماذا تُحضر ليوا إلى ${city(m[1])}؟`],
    [/^Invite others in (.+)$/, m => `ادعُ آخرين في ${city(m[1])}`],
    [/^Interest sent: (\d+) × (.+) for (.+?)\. Reference$/, m => `تم إرسال الاهتمام: ${m[1]} × ${EXACT[m[2]] || m[2]} إلى ${city(m[3])}. الرقم المرجعي`],
    [/^\. This is not a reservation; you can withdraw it in My Box\.$/, () => '. هذا ليس حجزًا؛ يمكنك سحبه من صندوقي.'],
    [/^Interest registered: (\d+) × (.+) for (.+?)\. This is not an order\. You can withdraw it in My Box\.$/, m => `تم تسجيل الاهتمام: ${m[1]} × ${m[2]} إلى ${city(m[3])}. هذا ليس طلبًا. يمكنك سحبه من "صندوقي".`],
    [/^Today, (\d{1,2}) (\w+) (\d{4}): by the calendar,$/, m => `اليوم، ${m[1]} ${MON[m[2]] || m[2]} ${m[3]}: حسب التقويم،`],
    [/^Previewing: (.+)$/, m => `معاينة: ${STAGE[m[1]] || m[1]}`],
    [/^Calendar stage (\d) of 5$/, m => `مرحلة التقويم ${m[1]} من 5`],
    [/^Progress went down from (\d+)% to (\d+)% since you last looked, because of cancellations or a change in the producer's costs or delivery option\.$/, m => `انخفض التقدم من ${m[1]}% إلى ${m[2]}% منذ آخر زيارة لك، بسبب إلغاءات أو تغيير في تكاليف المنتج أو خيار التوصيل.`],
    [/^This phone already has reservation (\w+) on this run\. To change it, cancel it in My Box first\.$/, m => `لدى هذا الهاتف حجز ${m[1]} في هذه الرحلة. لتغييره، ألغِه أولًا من "صندوقي".`],
    [/^This phone already registered interest for this product and city\. Withdraw it in My Box to change the amount\.$/, () => 'سجّل هذا الهاتف اهتمامًا بهذا المنتج وهذه المدينة مسبقًا. اسحبه من "صندوقي" لتغيير الكمية.'],
    [/^· reservation · (.+)$/, m => `· حجز · ${st(m[1])}`], [/^· harvest interest · (.+)$/, m => `· اهتمام بالحصاد · ${st(m[1])}`],
    [/^(\d+) × (.+) · (.+) · calendar stage now: (.+)$/, m => `${m[1]} × ${m[2]} · ${city(m[3])} · مرحلة التقويم الآن: ${STAGE[m[4]] || m[4]}`],
    [/^No reservation or harvest interest with that reference in the current (demo|pilot) data\.$/, m => `لا يوجد حجز أو اهتمام بالحصاد بهذا الرقم المرجعي في بيانات ${m[1] === 'demo' ? 'الوضع التجريبي' : 'التجربة الحية'} الحالية.`],
    [/^You have (\d+) reservations? to reconfirm\.$/, m => `لديك حجوزات تحتاج إلى إعادة تأكيد: ${m[1]}.`],
    [/^Open runs you could add their products to: (.+) · Producer updates: none published in this version\.$/, m => `رحلات مفتوحة يمكنك إضافة منتجاتهم إليها: ${m[1] === 'none right now' ? 'لا توجد حاليًا' : m[1].split(', ').map(city).join('، ')} · تحديثات المنتج: لم يُنشر شيء في هذه النسخة.`],
    [/^Photo approved by (.+)$/, m => `صورة وافق عليها ${m[1]}`],
    [/^(.+): (\d+) participations?\. Open profile$/, m => `${m[1]}: المشاركات ${m[2]}. افتح الملف`],
    [/^Illustration of a date palm in the (.+) stage$/, m => `رسم توضيحي لنخلة في مرحلة ${STAGE[m[1].replace(/^./, c => c.toUpperCase())] || m[1]}`],
    [/^(.+)\. Your reservation code is kept on this phone; tap “Retry submission” when you have signal\. It will not be added twice\.$/, m => `${EXACT[m[1] + '.'] || m[1] + '.'} رمز حجزك محفوظ على هذا الهاتف؛ اضغط "أعد الإرسال" عند توفر الشبكة. لن يُضاف مرتين.`],
    [/^It is not in the current (demo|pilot) data\. The link may be for (demo|pilot) mode, or the producer may have removed the product\. Nothing was reserved\.$/, m => `ليس ضمن بيانات ${m[1] === 'demo' ? 'الوضع التجريبي' : 'التجربة'} الحالية. قد يكون الرابط لوضع ${m[2] === 'demo' ? 'التجريبي' : 'التجربة'}، أو ربما أزال المنتج هذا المنتج. لم يُحجز شيء.`],
    [/^About (\d+) g packed \(size as in the product name\)$/, m => `نحو ${m[1]} غرام بعد التعبئة (الحجم كما في اسم المنتج)`],
    [/^About (\d+) g packed$/, m => `نحو ${m[1]} غرام بعد التعبئة`],
    [/^(\d+(?:[.,]\d+)?) (kg|g|ml|l)$/, m => `${m[1]} ${{ kg: 'كغ', g: 'غرام', ml: 'مل', l: 'لتر' }[m[2]]}`],
    [/^estimated (AED [\d.,]+), confirmed at harvest$/, m => `سعر تقديري ${m[1]}، يُؤكَّد عند الحصاد`],
    [/^\. (\d+) × (.+) · (AED [\d.,]+) to pay on pickup, only if the run goes ahead\.$/, m => `. ${m[1]} × ${m[2]} · ${m[3]} تُدفع عند الاستلام، فقط إذا تمت الرحلة.`],
    [/^Liwa → ([^·]+?) · (\d+)% of the estimated target · (.+)$/, m => `ليوا ← ${city(m[1])} · ${m[2]}% من الهدف التقديري · ${st(m[3])}`],
    [/^Liwa → ([^·]+?) · ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4})( \(proposed\))?$/, m => `ليوا ← ${city(m[1])} · ${dates(m[2])}${m[3] ? ' (مقترحة)' : ''}`],
    [/^((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4})(?: · (\d\d:\d\d))?$/, m => dates(m[1]) + (m[2] ? ' · ' + m[2] : '')],
    [/^(.+) · (\d+)% of the estimated target$/, m => (STATUS[m[1]] ? `${STATUS[m[1]]} · ${m[2]}% من الهدف التقديري` : null)],
    [/^(.+?) If it goes ahead, you reconfirm in My Box\.$/, m => `${EXACT[m[1]] || (tr(m[1]) || m[1]).trim()} إذا تمت، تعيد التأكيد في صندوقي.`],
    /* producer console patterns (short ones only) */
    [/^Liwa → (.+?) · (.+?) · (Dedicated trip|Existing producer journey|Courier)$/, m => `ليوا ← ${city(m[1])} · ${st(m[2])} · ${EXACT[m[3]]}`],
    [/^Move to: (.+)$/, m => `انقل إلى: ${st(m[1])}`], [/^Run moved to: (.+)$/, m => `نُقلت الرحلة إلى: ${st(m[1])}`],
    [/^(.+) · (Better alternative available|Seasonal opportunity|Developing demand)$/, m => `${city(m[1])} · ${EXACT[m[2]]}`],
    [/^(\d+)% of the break-even target$/, m => `${m[1]}% من هدف التعادل`]
  ];


  /* Demo mode only: the FICTIONAL demo producers, products and pickup points (data/demo.js) in Arabic, so the
   * Arabic demo reads as finished. Real pilot data is never touched: producer data stays as the producer typed it. */
  const DEMO_SUB = {
    'Date farm A (fictional)': 'مزرعة التمور أ (خيالية)', 'Home kitchen B (fictional)': 'المطبخ المنزلي ب (خيالي)',
    'Sidr apiary C (fictional)': 'منحل السدر ج (خيالي)', 'Sadu weaver D (fictional)': 'نسّاجة السدو د (خيالية)',
    'Khalas dates, 1 kg box': 'تمر خلاص، علبة 1 كغ', 'Almond-stuffed dates, 500 g': 'تمر محشو باللوز، 500 غرام',
    'Dibs (date syrup), 500 ml': 'دبس التمر، 500 مل', 'Sidr honey, 250 g': 'عسل السدر، 250 غرام', 'Sadu-woven key holder': 'علّاقة مفاتيح بنسيج السدو',
    'Fresh rutab, 2 kg (July harvest)': 'رطب طازج، 2 كغ (حصاد يوليو)', 'Fresh rutab, 5 kg (July harvest)': 'رطب طازج، 5 كغ (حصاد يوليو)',
    'Khalifa City pickup point (fictional)': 'نقطة استلام مدينة خليفة (خيالية)', 'Al Jimi pickup point (fictional)': 'نقطة استلام الجيمي (خيالية)',
    'Al Barsha pickup point (fictional)': 'نقطة استلام البرشاء (خيالية)',
    "Liwa, Mezaira'a": 'ليوا، مزيرعة', 'Liwa, Hameem': 'ليوا، حميم',
    'Khalas dates': 'تمر خلاص', 'Almond-stuffed dates': 'تمر محشو باللوز', 'Dibs (date syrup)': 'دبس التمر', 'Sidr honey': 'عسل السدر', 'Fresh rutab': 'رطب طازج',
    'Fictional example: producer already drives to Abu Dhabi that weekend': 'مثال خيالي: المنتج يذهب إلى أبوظبي بسيارته في عطلة نهاية الأسبوع نفسها',
    'Fictional example: the farm already drives to Dubai that day for a family visit': 'مثال خيالي: أهل المزرعة يذهبون إلى دبي في ذلك اليوم لزيارة عائلية'
  };
  const DEMO_EXACT = {
    DF: 'ت', HK: 'د', SA: 'ع', SW: 'س', // initials on the drawn producer badges
    "Liwa, Mezaira'a": 'ليوا، مزيرعة', 'Liwa, Hameem': 'ليوا، حميم', 'Madinat Zayed': 'مدينة زايد',
    'Dates all year; fresh rutab in July': 'تمور طوال العام؛ رطب طازج في يوليو', 'All year': 'طوال العام',
    'Sidr honey after the autumn flowering': 'عسل السدر بعد إزهار الخريف', 'All year, made to order': 'طوال العام، حسب الطلب',
    'Fictional example. A family date farm would describe here, in its own words, which palms it grows and how the dates are picked and packed.': 'مثال خيالي. هنا تصف مزرعة تمور عائلية، بكلماتها، أي النخيل تزرع وكيف تُجنى التمور وتُعبّأ.',
    'Fictional example. A home kitchen would explain here how its date syrup is made and which licence it holds.': 'مثال خيالي. هنا يشرح مطبخ منزلي كيف يُصنع دبس التمر لديه وما الترخيص الذي يحمله.',
    'Fictional example. A beekeeper would describe here where the hives are and when the honey is harvested.': 'مثال خيالي. هنا يصف النحّال مكان الخلايا وموعد جني العسل.',
    'Fictional example. A weaver would describe here the Sadu patterns and how long each piece takes.': 'مثال خيالي. هنا تصف النسّاجة نقوش السدو والوقت الذي تستغرقه كل قطعة.'
  };
  const DEMO_KEYS = Object.keys(DEMO_SUB).sort((a, b) => b.length - a.length);
  const isDemo = () => { const b = document.getElementById('modebar'); return !!(b && b.classList.contains('demo')); };
  function demoSub(s) { let o = s; for (const k of DEMO_KEYS) if (o.indexOf(k) >= 0) o = o.split(k).join(DEMO_SUB[k]); return o; }

  /* v1.0.3: the shared pilot's clearly labelled TEST rows (entered in Supabase in English, 13 Dec). In Arabic they read as
   * Arabic and stay labelled as test data. Only these exact labels: anything a real producer types is shown as written. */
  const PILOT_SUB = {
    'TEST Producer A (not a real business)': 'منتج تجريبي أ (ليس نشاطًا حقيقيًا)',
    'TEST Producer B (not a real business)': 'منتج تجريبي ب (ليس نشاطًا حقيقيًا)',
    'TEST pickup point (proposed, not real)': 'نقطة استلام تجريبية (مقترحة، ليست حقيقية)',
    'Khalas dates, 1 kg (test)': 'تمر خلاص، 1 كغ (تجريبي)',
    'Sidr honey, 250 g (test)': 'عسل السدر، 250 غرام (تجريبي)',
    'Date syrup, 500 ml (test)': 'دبس التمر، 500 مل (تجريبي)',
    'Fresh rutab, 2 kg (test, summer)': 'رطب طازج، 2 كغ (تجريبي)',
    'Fresh rutab, 5 kg (test, summer)': 'رطب طازج، 5 كغ (تجريبي)',
    'Liwa (test)': 'ليوا (تجريبي)'
  };
  const PILOT_KEYS = Object.keys(PILOT_SUB).sort((a, b) => b.length - a.length);
  function pilotSub(s) { let o = s; for (const k of PILOT_KEYS) if (o.indexOf(k) >= 0) o = o.split(k).join(PILOT_SUB[k]); return o; }

  /* ---------- v1.2: The Missing Piece, Invisible Passenger, Liwa Time Capsule ---------- */
  Object.assign(EXACT, {
    // The Missing Piece
    'The missing piece': 'القطعة الناقصة', 'What would bring this run to its target?': 'ما الذي يوصل هذه الرحلة إلى هدفها؟', 'Other ways to close the gap': 'طرق أخرى لسدّ الفجوة',
    "Any one of these would bring the run to its estimated target. Each was checked against the run's full numbers.": 'أيٌّ من هذه الخيارات يكفي لإيصال الرحلة إلى هدفها التقديري. تم التحقق من كل خيار بأرقام الرحلة كاملة.',
    "Any one of these, added to your reservation, would also bring the run to its estimated target. Each was checked against the run's full numbers.": 'أيٌّ من هذه الخيارات، إذا أُضيف إلى حجزك، يوصل الرحلة أيضًا إلى هدفها التقديري. تم التحقق من كل خيار بأرقام الرحلة كاملة.',
    "No small addition from this run's products closes the gap right now. Sharing the run with others is the honest way forward.": 'لا توجد إضافة صغيرة من منتجات هذه الرحلة تسدّ الفجوة الآن. مشاركة الرحلة مع آخرين هي الطريق الصادق للمضي قدمًا.',
    'That is a large addition. Inviting others to the run is usually the better way.': 'هذه إضافة كبيرة. دعوة آخرين إلى الرحلة هي غالبًا الطريقة الأفضل.',
    'Extra': 'الإضافة', 'Your reservation': 'حجزك', 'Your box': 'صندوقك', 'The run would be at': 'ستصل الرحلة إلى', 'Makers new to your box': 'منتجون جدد في صندوقك',
    'Preview': 'معاينة', 'Add to my box': 'أضف إلى صندوقي', 'Add to my reservation': 'أضف إلى حجزي',
    'It is still an estimate: the producer reviews the run before anything is confirmed. Nothing is added unless you tap Add.': 'ما زال هذا تقديرًا: يراجع المنتج الرحلة قبل تأكيد أي شيء. لا يُضاف شيء إلا إذا ضغطت "أضف".',
    'Keep my current box': 'أبقِ صندوقي كما هو', 'Invite someone to this run': 'ادعُ شخصًا إلى هذه الرحلة',
    'Preview only. Nothing has been added.': 'معاينة فقط. لم تتم إضافة أي شيء.', 'This suggestion no longer applies. Nothing was changed.': 'هذا الاقتراح لم يعد ينطبق. لم يتغير شيء.',
    'Added to your box. Review it, then submit when you are ready.': 'أُضيف إلى صندوقك. راجعه ثم أرسله عندما تكون جاهزًا.', 'Kept as it is. Nothing was added.': 'بقي كما هو. لم تتم إضافة أي شيء.',
    'That change is not possible at this stage. Nothing more was changed.': 'هذا التغيير غير ممكن في هذه المرحلة. لم يتغير شيء آخر.',
    // Invisible Passenger
    'Invisible Passenger': 'الراكب الخفي', 'A journey was already happening. Could it carry this run?': 'رحلة كانت ستحدث على أي حال. هل يمكنها أن تحمل هذه الرحلة؟',
    'Declare an existing journey': 'سجّل رحلة قائمة', 'A · Dedicated trip': 'أ · رحلة مخصصة', 'B · Existing journey': 'ب · رحلة قائمة', 'C · Courier': 'ج · شركة توصيل', 'D · Wait': 'د · الانتظار',
    'Trip cost': 'تكلفة الرحلة', 'With safety margin': 'مع هامش الأمان', 'Result': 'النتيجة', 'Extra cost only': 'التكلفة الإضافية فقط',
    'Not entered': 'لم يُدخل', 'not entered': 'لم يُدخل', 'Blocked': 'غير ممكن', 'Covers its target': 'يغطي هدفه',
    'Striped bar: cost including the safety margin. Green bar: expected contribution from the reservations so far.': 'الشريط المخطط: التكلفة مع هامش الأمان. الشريط الأخضر: المساهمة المتوقعة من الحجوزات حتى الآن.',
    'Cost difference': 'فرق التكلفة', 'Same cost as a dedicated trip': 'التكلفة نفسها كالرحلة المخصصة', 'Expected contribution now': 'المساهمة المتوقعة الآن', 'Space on the journey': 'المساحة في الرحلة',
    'more similar orders would not close the gap': 'طلبات مشابهة إضافية لن تسدّ الفجوة', 'Blocks this journey': 'ما يمنع هذه الرحلة', 'Still to confirm': 'ما زال بحاجة إلى تأكيد',
    'All journey details entered.': 'تم إدخال كل تفاصيل الرحلة.', 'Next step:': 'الخطوة التالية:',
    'Review the existing journey option below and switch if the producer agrees.': 'راجع خيار الرحلة القائمة أدناه وانتقل إليه إذا وافق المنتج.',
    'The run is planned on the existing journey. Keep checking that it still happens.': 'الرحلة مخطط لها على الرحلة القائمة. استمر في التحقق من أنها ما زالت ستحدث.',
    'Planned on the existing journey. Confirm the missing details before approval.': 'مخطط لها على الرحلة القائمة. أكّد التفاصيل الناقصة قبل الموافقة.',
    'Fix what blocks the journey, or use another option.': 'عالج ما يمنع الرحلة، أو استخدم خيارًا آخر.', 'The existing journey costs more than a dedicated trip here. Keep the dedicated trip unless the producer has another reason.': 'الرحلة القائمة هنا أغلى من الرحلة المخصصة. أبقِ الرحلة المخصصة ما لم يكن لدى المنتج سبب آخر.',
    'Even with the journey the run is short. Wait for more reservations or invite others.': 'حتى مع الرحلة القائمة لا تكفي الحجوزات. انتظر حجوزات أكثر أو ادعُ آخرين.',
    'A planned journey is never treated as guaranteed. Only its extra costs count, and only because it happens anyway. Visitors never see its date, cost or details.': 'لا تُعامل الرحلة المخطط لها على أنها مضمونة أبدًا. تُحسب تكاليفها الإضافية فقط، ولأنها تحدث على أي حال. لا يرى الزوار تاريخها أو تكلفتها أو تفاصيلها.',
    'A planned journey is never treated as guaranteed. Only its extra costs count, and only because it happens anyway. Visitors never see its date, cost or details; they see one line saying an existing journey may help.': 'لا تُعامل الرحلة المخطط لها على أنها مضمونة أبدًا. تُحسب تكاليفها الإضافية فقط، ولأنها تحدث على أي حال. لا يرى الزوار تاريخها أو تكلفتها أو تفاصيلها؛ يرون سطرًا واحدًا يقول إن رحلة قائمة قد تساعد.',
    'Edit journey details': 'عدّل تفاصيل الرحلة', 'The journey is no longer happening': 'الرحلة لم تعد ستحدث', 'Tap again to remove the journey and re-check the run': 'اضغط مرة أخرى لإزالة الرحلة وإعادة فحص الرحلة',
    'Journey removed. The run was re-checked with the remaining options.': 'أُزيلت الرحلة القائمة. أُعيد فحص الرحلة بالخيارات المتبقية.',
    'No existing journey has been declared for this run.': 'لم تُسجَّل أي رحلة قائمة لهذه الرحلة.', 'How many orders the vehicle can carry.': 'كم طلبًا تستطيع المركبة حمله.',
    'The extra costs of using the journey (fuel for the detour, time, collection).': 'التكاليف الإضافية لاستخدام الرحلة (وقود التحويلة، الوقت، الاستلام).', 'The extra detour distance.': 'مسافة التحويلة الإضافية.',
    'The departure date of the journey.': 'تاريخ انطلاق الرحلة.', "The journey leaves after the run's pickup date.": 'الرحلة تنطلق بعد موعد الاستلام.',
    'Fresh products need cool transport, and this vehicle has none.': 'المنتجات الطازجة تحتاج إلى نقل مبرّد، وهذه المركبة لا توفّره.', 'Whether the vehicle can keep fresh products cool.': 'هل تستطيع المركبة إبقاء المنتجات الطازجة باردة.',
    'Departure date of the journey': 'تاريخ انطلاق الرحلة', 'Can the vehicle keep fresh products cool?': 'هل تستطيع المركبة إبقاء المنتجات الطازجة باردة؟', 'Not confirmed yet': 'لم يُؤكَّد بعد', 'Yes': 'نعم', 'No': 'لا',
    'Only a journey that happens anyway, with or without Liwa365, counts. Then only its extra costs (the detour and any extra time or collection) are used. No personal travel details are needed.': 'لا تُحتسب إلا رحلة تحدث على أي حال، مع ليوا365 أو بدونه. وعندها تُستخدم تكاليفها الإضافية فقط (التحويلة وأي وقت أو استلام إضافي). لا حاجة إلى أي تفاصيل سفر شخصية.',
    'Let visitors see one line: "An existing journey may help bring this run to your city." (no date, cost or details)': 'اسمح للزوار برؤية سطر واحد: "قد تساعد رحلة قائمة في إيصال هذه الرحلة إلى مدينتك." (بدون تاريخ أو تكلفة أو تفاصيل)',
    'An existing journey may help bring this run to your city. It is not a confirmed delivery.': 'قد تساعد رحلة قائمة في إيصال هذه الرحلة إلى مدينتك. هذا ليس توصيلًا مؤكدًا.',
    // Liwa Time Capsule
    'Add a Time Capsule note (optional)': 'أضف ملاحظة إلى الكبسولة الزمنية (اختياري)', 'A note to yourself for next summer': 'ملاحظة لنفسك للصيف القادم',
    'Stays only in this browser. Liwa365 never uploads or sends it, and needs no account, email or phone. Clearing your browser data deletes it.': 'تبقى في هذا المتصفح فقط. لا يرفعها ليوا365 ولا يرسلها أبدًا، ولا يحتاج إلى حساب أو بريد إلكتروني أو هاتف. مسح بيانات المتصفح يحذفها.',
    'Seal it without registering interest': 'اختمها دون تسجيل اهتمام', 'Liwa Time Capsule': 'كبسولة ليوا الزمنية', 'Notes you sealed for the rutab season': 'ملاحظات ختمتها لموسم الرطب',
    'No capsule yet. Add a note when you register interest above, or seal one on its own. It stays on this phone until the season.': 'لا توجد كبسولة بعد. أضف ملاحظة عند تسجيل اهتمامك أعلاه، أو اختم واحدة وحدها. تبقى على هذا الهاتف حتى الموسم.',
    'A product no longer listed': 'منتج لم يعد معروضًا', 'Open: the rutab season has started.': 'مفتوحة: بدأ موسم الرطب.', 'Open it early': 'افتحها مبكرًا', 'No note written.': 'لم تُكتب ملاحظة.',
    'General season: fresh rutab is usually picked from late June to August. This is the UAE calendar, not a report from a farm.': 'الموسم العام: يُقطف الرطب الطازج عادةً من أواخر يونيو إلى أغسطس. هذا تقويم الإمارات، وليس تقريرًا من مزرعة.',
    'The producer lists this product for the summer harvest. Price and quantity are confirmed only at harvest.': 'يعرض المنتج هذا المنتج لحصاد الصيف. السعر والكمية يُؤكَّدان عند الحصاد فقط.',
    'No producer lists this product for the summer right now.': 'لا يعرض أي منتج هذا المنتج للصيف حاليًا.',
    'No interest registered. This capsule is only on your phone; producers do not see it.': 'لم يُسجَّل اهتمام. هذه الكبسولة على هاتفك فقط؛ ولا يراها المنتجون.',
    'Your interest was not found in the current data.': 'لم يُعثر على اهتمامك في البيانات الحالية.', 'You withdrew your interest.': 'سحبت اهتمامك.', 'Your interest became a reservation.': 'تحوّل اهتمامك إلى حجز.',
    'You registered non-binding interest. It is not an order.': 'سجّلت اهتمامًا غير ملزم. هذا ليس طلبًا.',
    'You have a reservation for this product on this phone.': 'لديك حجز لهذا المنتج على هذا الهاتف.', 'No reservation yet. Nothing is reserved for you.': 'لا يوجد حجز بعد. لم يُحجز لك شيء.',
    'No purchase. Liwa365 takes no payment; you pay the producer only at pickup.': 'لا يوجد شراء. لا يأخذ ليوا365 أي دفعة؛ تدفع للمنتج عند الاستلام فقط.',
    'Remind me to open it': 'ذكّرني بفتحها', 'Delete this capsule': 'احذف هذه الكبسولة', 'Tap again to delete it for good': 'اضغط مرة أخرى لحذفها نهائيًا',
    'Time capsules live only in this browser: no account, email or phone, and nothing is uploaded. Clearing browser data or using private browsing removes them. The reminder file holds no note and no reference.': 'الكبسولات الزمنية تعيش في هذا المتصفح فقط: بلا حساب أو بريد إلكتروني أو هاتف، ولا يُرفع أي شيء. مسح بيانات المتصفح أو التصفح الخاص يزيلها. ملف التذكير لا يحتوي على الملاحظة ولا على أي مرجع.',
    'Interest registered and your capsule is sealed on this phone.': 'سُجّل اهتمامك وخُتمت كبسولتك على هذا الهاتف.', 'Capsule sealed on this phone. No interest was registered.': 'خُتمت الكبسولة على هذا الهاتف. لم يُسجَّل أي اهتمام.',
    'Capsule deleted from this phone.': 'حُذفت الكبسولة من هذا الهاتف.', 'Reminder saved. Open the file to add it to your calendar.': 'حُفظ التذكير. افتح الملف لإضافته إلى تقويمك.',
    'Write a short note first.': 'اكتب ملاحظة قصيرة أولًا.', 'Choose your city.': 'اختر مدينتك.', 'This browser could not save the capsule (storage full or blocked).': 'تعذّر على هذا المتصفح حفظ الكبسولة (التخزين ممتلئ أو محظور).',
    'Illustration: a clay jar sealed with a palm-frond lid': 'رسم توضيحي: جرّة فخارية مختومة بغطاء من سعف النخيل', 'Illustration: an opened clay jar': 'رسم توضيحي: جرّة فخارية مفتوحة'
  });
  Object.assign(TPL, {
    'Sometimes a producer or a trusted partner already drives to @ for another reason. Then only the extra costs of the detour count, not a whole trip.': 'أحيانًا يقود منتج أو شريك موثوق إلى @1 لسبب آخر. عندها تُحتسب التكاليف الإضافية للتحويلة فقط، وليس رحلة كاملة.',
    'A dedicated trip for this run is estimated at AED # before the safety margin. Declare a journey only if it will happen anyway.': 'تُقدَّر الرحلة المخصصة لهذه الرحلة بـ #1 درهم قبل هامش الأمان. سجّل رحلة فقط إذا كانت ستحدث على أي حال.',
    'AED # short of its target': 'ينقصه #1 درهم للوصول إلى هدفه', 'AED # less than a dedicated trip': 'أقل من الرحلة المخصصة بـ #1 درهم', 'AED # more than a dedicated trip': 'أكثر من الرحلة المخصصة بـ #1 درهم',
    '# of # orders used, # left': 'استُخدم #1 من #2 طلبات، ويتبقى #3', 'about # more similar orders': 'نحو #1 طلبات مشابهة إضافية', 'about # more similar order': 'نحو طلب مشابه إضافي واحد',
    '# orders, but the journey has space for #.': '#1 طلبات، لكن الرحلة تتسع لـ #2 فقط.',
    '@aria-label: Dedicated trip: cost with safety margin AED #; expected contribution AED #': 'رحلة مخصصة: التكلفة مع هامش الأمان #1 درهم؛ المساهمة المتوقعة #2 درهم',
    '@aria-label: Existing journey: cost with safety margin AED #; expected contribution AED #': 'رحلة قائمة: التكلفة مع هامش الأمان #1 درهم؛ المساهمة المتوقعة #2 درهم',
    'This phone already holds # time capsules. Delete one first.': 'يحتوي هذا الهاتف على #1 كبسولات زمنية بالفعل. احذف واحدة أولًا.'
  });
  Object.assign(EXACT, {
    // Contribution visualised
    'What your box changes': 'ما الذي يغيّره صندوقك', 'Show the run': 'اعرض الرحلة', 'With my box': 'مع صندوقي', 'Without my box': 'بدون صندوقي',
    'Your box does not change the percentage of the estimated target.': 'صندوقك لا يغيّر نسبة الهدف التقديري.',
    'The same estimate the producer sees. Reaching the target is not a delivery promise.': 'التقدير نفسه الذي يراه المنتج. بلوغ الهدف ليس وعدًا بالتوصيل.',
    // What if? simulator
    'What if? · Simulation only': 'ماذا لو؟ · محاكاة فقط', 'Try changes without touching the real run': 'جرّب تغييرات دون المساس بالرحلة الحقيقية',
    'Simulation only. Nothing is saved, shared or sent, and visitors never see it. It uses the same break-even engine as the live numbers.': 'محاكاة فقط. لا يُحفظ أو يُشارك أو يُرسل أي شيء، ولا يراها الزوار أبدًا. تستخدم محرك نقطة التعادل نفسه المستخدم في الأرقام الحالية.',
    'Extra similar orders:': 'طلبات مشابهة إضافية:', 'Price change for every product': 'تغيير السعر لكل منتج', 'More assumptions': 'افتراضات أخرى', 'Fulfilment': 'التوصيل',
    'Existing journey': 'رحلة قائمة', 'Reset to the live numbers': 'العودة إلى الأرقام الحالية', 'Live': 'الحالي', 'Simulated': 'المحاكاة',
    'Estimated target reached': 'المبلغ من الهدف التقديري', 'Orders': 'الطلبات', 'Expected contribution': 'المساهمة المتوقعة', 'Cost with safety margin': 'التكلفة مع هامش الأمان',
    'Not available for this run': 'غير متاح لهذه الرحلة', 'Back to the live numbers. Nothing was changed.': 'عدنا إلى الأرقام الحالية. لم يتغير شيء.',
    'A simulation is not a forecast: real orders, prices and costs decide.': 'المحاكاة ليست توقعًا: الطلبات والأسعار والتكاليف الحقيقية هي التي تقرر.',
    "Extra orders repeat this run's own reservations in turn. A simulation is not a forecast: real orders, prices and costs decide.": 'الطلبات الإضافية تكرر حجوزات هذه الرحلة بالتناوب. المحاكاة ليست توقعًا: الطلبات والأسعار والتكاليف الحقيقية هي التي تقرر.'
  });
  Object.assign(TPL, {
    'Without your box this run was at #%. With it, it reaches its estimated target. The producer still reviews it before anything is confirmed.': 'بدون صندوقك كانت هذه الرحلة عند #1%. ومعه تبلغ هدفها التقديري. ما زال المنتج يراجعها قبل تأكيد أي شيء.',
    'This run was already at its estimated target without your box (#%). Your box adds to what Liwa makers sell on this trip, but it did not decide whether the trip pays.': 'كانت هذه الرحلة قد بلغت هدفها التقديري بدون صندوقك (#1%). صندوقك يضيف إلى ما يبيعه منتجو ليوا في هذه الرحلة، لكنه لم يحسم إن كانت الرحلة مجدية.',
    'Your box moves this run from #% to #% of its estimated target.': 'صندوقك ينقل هذه الرحلة من #1% إلى #2% من هدفها التقديري.'
  });
  PATTERNS.push(
    [/^Sealed until ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4}), the usual start of the rutab season \((\d+) days? left\)\.$/, m => `مختومة حتى ${dates(m[1])}، وهو البداية المعتادة لموسم الرطب (${m[2] === '1' ? 'بقي يوم واحد' : 'بقي ' + m[2] + ' يومًا'}).`],
    [/^(\d+) × (.+)$/, m => { const n = tr(m[2]); return n != null ? `${m[1]} × ${n}` : null; }]
  );

  /* v1.3 final release: homepage, product grid, Two families, producer glance, tour */
  Object.assign(EXACT, {
    'Family producers of Liwa · Al Dhafra': 'أسر منتِجة من ليوا · الظفرة',
    'Reserve now and pay the producer at pickup. Your box travels with other orders on one shared trip to your city.': 'احجز الآن وادفع للمنتِج عند الاستلام. يسافر صندوقك مع طلبات أخرى في رحلة مشتركة واحدة إلى مدينتك.',
    'See all city runs': 'اعرض كل رحلات المدن', 'Take a 60-second tour': 'جولة في 60 ثانية',
    'From Liwa, with love': 'من ليوا، مع الحب',
    'Made by family producers in Liwa and around Al Dhafra. Open any product to see its maker and the next trip to your city.': 'من صنع أسر منتِجة في ليوا وأنحاء الظفرة. افتح أي منتج لتتعرّف على صانعه والرحلة القادمة إلى مدينتك.',
    'Not a shop. A shared journey.': 'ليس متجرًا. بل رحلة مشتركة.',
    'Choose your favourites': 'اختر ما تحب', 'Mix products from different Liwa families in one box.': 'اجمع منتجات من أسر مختلفة في ليوا في صندوق واحد.',
    'Join the trip to your city': 'انضم إلى الرحلة إلى مدينتك', 'Reserve for free. Your box joins other orders on one shared trip.': 'احجز مجانًا. ينضم صندوقك إلى طلبات أخرى في رحلة مشتركة واحدة.',
    'Collect when it is confirmed': 'استلم عندما تتأكد الرحلة', 'The producer confirms, you reconfirm, then you pay at pickup.': 'يؤكد المنتِج، ثم تعيد أنت التأكيد، ثم تدفع عند الاستلام.',
    'Why reserve this way, and what is not promised': 'لماذا تحجز بهذه الطريقة، وما الذي لا نعد به',
    'Get the same product you tasted, from the same family, again.': 'احصل مرة أخرى على المنتج نفسه الذي تذوقته، من الأسرة نفسها.',
    'Combine several Liwa producers in one box and one pickup.': 'اجمع عدة منتِجين من ليوا في صندوق واحد واستلام واحد.',
    'No payment today. You pay the producer only at pickup.': 'لا دفع اليوم. تدفع للمنتِج عند الاستلام فقط.',
    'Come back for seasonal products like summer rutab.': 'عُد من أجل المنتجات الموسمية مثل رطب الصيف.',
    'A trip from Liwa costs real money, so many small orders share one trip. A run only goes ahead when the reservations cover that cost. Reaching the target is not a delivery promise: the producer checks stock, then everyone reconfirms. Prices are set by each producer; Liwa365 does not claim they are lower than elsewhere.': 'الرحلة من ليوا لها تكلفة حقيقية، لذلك تتشارك طلبات صغيرة كثيرة رحلة واحدة. لا تنطلق الرحلة إلا عندما تغطي الحجوزات تلك التكلفة. بلوغ الهدف ليس وعدًا بالتوصيل: يتحقق المنتِج من المخزون، ثم يعيد الجميع التأكيد. يحدد كل منتِج أسعاره؛ ولا يدّعي ليوا365 أنها أقل من غيرها.',
    'One visit. A lasting connection.': 'زيارة واحدة. وصلة تدوم.',
    'See the producers as a living oasis': 'شاهد المنتِجين كواحة حيّة',
    'Come back for the summer harvest': 'عُد في حصاد الصيف',
    'Fresh rutab ripens in summer, six months after the festival. Register interest now, at no cost, and follow the palm through the year.': 'ينضج الرطب الطازج في الصيف، بعد ستة أشهر من المهرجان. سجّل اهتمامك الآن بلا تكلفة، وتابع النخلة على مدار العام.',
    'Tell producers what you would like. It is not a reservation and costs nothing.': 'أخبر المنتِجين بما تريده. ليس حجزًا ولا يكلف شيئًا.',
    'A festival may last a few weeks. The opportunity it creates for a Liwa family should last all 365 days.': 'قد يستمر المهرجان بضعة أسابيع. لكن الفرصة التي يصنعها لأسرة من ليوا يجب أن تدوم 365 يومًا.',
    'Summer harvest · register interest': 'حصاد الصيف · سجّل اهتمامك', 'No trip open right now': 'لا توجد رحلة مفتوحة الآن', 'estimated': 'تقديري',
    'No products yet.': 'لا توجد منتجات بعد.', 'Products appear here once a producer adds them, with their permission.': 'تظهر المنتجات هنا عندما يضيفها منتِج، بإذنه.', 'Switch to Demo to see example products.': 'انتقل إلى الوضع التجريبي لترى منتجات مثالية.',
    'Two families. One journey.': 'أسرتان. رحلة واحدة.',
    'This journey at a glance': 'هذه الرحلة في لمحة', 'Reservations': 'الحجوزات', 'To prepare': 'للتجهيز', 'Worth the trip?': 'هل تستحق الرحلة؟', 'What is holding it back': 'ما الذي يؤخرها', 'Nothing yet': 'لا شيء بعد',
    'No reservations yet, so there is nothing to compare.': 'لا توجد حجوزات بعد، فلا شيء للمقارنة.',
    'Nothing on the numbers. It needs your review of stock.': 'لا شيء في الأرقام. تحتاج إلى مراجعتك للمخزون.',
    'At these prices more orders would not cover the trip. Check costs or another transport option.': 'بهذه الأسعار لن تغطي طلبات إضافية الرحلة. راجع التكاليف أو خيار نقل آخر.',
    'Waiting for your decision on stock.': 'بانتظار قرارك بشأن المخزون.', 'It needs a date, time and pickup point before it can be scheduled.': 'تحتاج إلى تاريخ ووقت ونقطة استلام قبل جدولتها.',
    'Nothing. It is scheduled.': 'لا شيء. إنها مجدولة.', 'This run is finished.': 'انتهت هذه الرحلة.', 'This run was cancelled.': 'أُلغيت هذه الرحلة.',
    'Wait for more reservations, or compare transport options.': 'انتظر حجوزات أكثر، أو قارن خيارات النقل.', 'Compare transport options': 'قارن خيارات النقل',
    'Prepare the boxes from the packing list.': 'جهّز الصناديق من قائمة التعبئة.', 'Open the packing list': 'افتح قائمة التعبئة',
    'Check who has reconfirmed, then approve if the numbers still work.': 'تحقق ممن أعاد التأكيد، ثم وافق إذا كانت الأرقام ما زالت مجدية.', 'Open operations': 'افتح العمليات',
    'Schedule the run with a pickup time and place.': 'جدول الرحلة بوقت ومكان للاستلام.', 'Check stock and decide whether the run goes ahead.': 'تحقق من المخزون وقرّر إن كانت الرحلة ستنطلق.',
    'How this is worked out': 'كيف تُحسب هذه الأرقام', 'What customers would pay': 'ما سيدفعه العملاء', 'Product, packaging and handling': 'المنتج والتغليف والمناولة',
    'Left to cover the trip (contribution)': 'المتبقي لتغطية الرحلة (المساهمة)', 'Transport cost': 'تكلفة النقل', 'Safety margin': 'هامش الأمان', 'Target': 'الهدف',
    'Across all runs · next best action': 'عبر كل الرحلات · أفضل خطوة تالية'
  });
  Object.assign(TPL, {
    'Products from two Liwa families can now travel together to @, subject to the producer\'s review and your reconfirmation.': 'يمكن الآن لمنتجات من أسرتين في ليوا أن تسافر معًا إلى @1، بشرط مراجعة المنتِج وإعادة تأكيدك.',
    'On # open trips': 'ضمن #1 رحلات مفتوحة', 'On # open trip': 'ضمن رحلة مفتوحة واحدة',
    'Yes, on current estimates: AED # above the target, safety margin included.': 'نعم، وفق التقديرات الحالية: أعلى من الهدف بـ #1 درهم، مع احتساب هامش الأمان.',
    'Not yet: AED # short of the target.': 'ليس بعد: ينقصها #1 درهم للوصول إلى الهدف.',
    'About # more similar orders are needed.': 'تحتاج إلى نحو #1 طلبات مشابهة إضافية.', 'About # more similar order is needed.': 'تحتاج إلى طلب مشابه إضافي واحد.',
    'Waiting for customers to reconfirm (# of #).': 'بانتظار إعادة تأكيد العملاء (#1 من #2).',
    '(# reconfirmed)': '(#1 مؤكَّدة)', '+# more': '+#1 أخرى',
    'Using the existing journey entered for this run would cost AED # less than a dedicated trip.': 'استخدام الرحلة القائمة المسجلة لهذه الرحلة سيكلف أقل من رحلة مخصصة بـ #1 درهم.',
    'Expected figures already allow for #% no-shows. None of this is income until the run is completed and customers have paid at pickup.': 'الأرقام المتوقعة تحتسب مسبقًا نسبة تغيّب #1%. لا شيء من هذا دخل حتى تكتمل الرحلة ويدفع العملاء عند الاستلام.'
  });
  PATTERNS.push(
    [/^Next trip to (.+?): ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} \w{3} \d{4})$/, m => `الرحلة القادمة إلى ${city(m[1])}: ${dates(m[2])}`]
  );

  Object.assign(EXACT, { 'Estimate only. Confirm stock before customers are asked to reconfirm.': 'تقدير فقط. أكّد المخزون قبل أن يُطلب من العملاء إعادة التأكيد.', 'Confirm stock and ask to reconfirm': 'أكّد المخزون واطلب إعادة التأكيد', 'Viable on the current estimate': 'مجدية وفق التقدير الحالي' });
  Object.assign(TPL, {
    '# active orders: expected contribution AED # covers the AED # dedicated trip cost plus the #% safety margin (AED #).': '#1 طلبات نشطة: المساهمة المتوقعة #2 درهم تغطي تكلفة الرحلة المخصصة #3 درهم مع هامش أمان #4% (#5 درهم).',
    '# active orders: expected contribution AED # covers the AED # existing producer journey cost plus the #% safety margin (AED #).': '#1 طلبات نشطة: المساهمة المتوقعة #2 درهم تغطي تكلفة الرحلة القائمة للمنتج #3 درهم مع هامش أمان #4% (#5 درهم).',
    '# active orders: expected contribution AED # covers the AED # courier cost plus the #% safety margin (AED #).': '#1 طلبات نشطة: المساهمة المتوقعة #2 درهم تغطي تكلفة شركة التوصيل #3 درهم مع هامش أمان #4% (#5 درهم).',
    'Expected contribution AED # covers the AED # target (fulfilment cost plus #% safety margin). An estimate, not guaranteed profit.': 'المساهمة المتوقعة #1 درهم تغطي الهدف #2 درهم (تكلفة التوصيل مع هامش أمان #3%). هذا تقدير وليس ربحًا مضمونًا.'
  });
  Object.assign(EXACT, {
    'Discover a Liwa product': 'اكتشف منتجًا من ليوا',
    'A visitor tasted Khalas dates at the festival and scanned the stall card. This is the same product, from the same family.': 'تذوّق زائر تمر الخلاص في المهرجان ومسح بطاقة الكشك. هذا هو المنتج نفسه، من الأسرة نفسها.',
    'Reserve for pickup in Dubai': 'احجز للاستلام في دبي',
    'Choose the Dubai trip and reserve. Nothing is paid today: you pay the producer at pickup, only if the trip goes ahead.': 'اختر رحلة دبي واحجز. لا دفع اليوم: تدفع للمنتِج عند الاستلام، فقط إذا انطلقت الرحلة.',
    'Reserve for me': 'احجز عني', 'The Missing Piece': 'القطعة الناقصة',
    'The app checks what this trip still needs and suggests the cheapest real products that would close the gap. Nothing is added unless you tap.': 'يتحقق التطبيق مما تحتاجه هذه الرحلة بعد، ويقترح أرخص المنتجات الحقيقية التي تسد النقص. لا يُضاف شيء ما لم تضغط.',
    'One more product from another Liwa family can bring the Dubai trip to its estimated target. Keeping only your dates is an equal choice.': 'منتج إضافي واحد من أسرة أخرى في ليوا قد يوصل رحلة دبي إلى هدفها التقديري. والاكتفاء بتمرك خيار مساوٍ تمامًا.',
    'What the producer sees': 'ما يراه المنتِج',
    'Five answers first: reservations, what to prepare, whether the trip is worth it, what holds it back, and the next step. The transport comparison shows the Invisible Passenger: an existing journey costs only its detour.': 'خمس إجابات أولًا: الحجوزات، وما يجب تجهيزه، وهل تستحق الرحلة، وما الذي يؤخرها، والخطوة التالية. وتُظهر مقارنة النقل «الراكب الخفي»: الرحلة القائمة لا تكلّف إلا تحويلتها.',
    'See the Invisible Passenger': 'اعرض الراكب الخفي',
    'Register interest in summer rutab at no cost, and seal a note in a time capsule that opens on 1 July on this phone.': 'سجّل اهتمامك برطب الصيف بلا تكلفة، واختم ملاحظة في كبسولة زمنية تُفتح في 1 يوليو على هذا الهاتف.',
    'Previous': 'السابق', 'Next': 'التالي', 'Finish': 'إنهاء', 'Restart demonstration': 'أعد العرض التجريبي من البداية',
    'Tap again to erase your demo changes on this phone': 'اضغط مرة أخرى لمسح تغييراتك التجريبية على هذا الهاتف',
    'Demo only: fictional producers and numbers. Nothing is paid or sent.': 'تجريبي فقط: منتِجون وأرقام خيالية. لا يُدفع ولا يُرسل أي شيء.',
    'Demonstration restarted. The demo data is back to its original state.': 'أُعيد العرض التجريبي. عادت البيانات التجريبية إلى حالتها الأصلية.',
    'Exit the tour': 'إنهاء الجولة', '60-second tour': 'جولة في 60 ثانية'
  });
  Object.assign(TPL, { 'Step # of #': 'الخطوة #1 من #2' });
  Object.assign(EXACT, { 'More options': 'خيارات أخرى', 'Cancel reservation': 'ألغِ الحجز' });
  Object.assign(EXACT, { // v1.3.1 tour state check
    'Before the tour': 'قبل الجولة', 'This demo already has changes': 'هذا العرض التجريبي فيه تغييرات بالفعل',
    'The demo data on this phone is missing the Dubai trip or the Khalas dates.': 'البيانات التجريبية على هذا الهاتف تنقصها رحلة دبي أو تمر الخلاص.',
    'This phone already has a reservation on the Dubai trip, so the tour cannot show a new one being made.': 'يوجد على هذا الهاتف حجز في رحلة دبي بالفعل، لذلك لا تستطيع الجولة أن تعرض إنشاء حجز جديد.',
    'The Dubai trip is already at its estimated target, so the tour cannot show how one more product helps it get there.': 'رحلة دبي بلغت هدفها التقديري بالفعل، لذلك لا تستطيع الجولة أن تعرض كيف يساعدها منتج إضافي على الوصول إليه.',
    'The Dubai trip is no longer taking reservations in this demo.': 'رحلة دبي لم تعد تقبل الحجوزات في هذا العرض التجريبي.',
    'Restart the demonstration to follow the tour from the start. This erases only your demo changes on this phone. Pilot data is never touched.': 'أعد العرض التجريبي من البداية لتتابع الجولة من أولها. هذا يمسح تغييراتك التجريبية على هذا الهاتف فقط، ولا يمس بيانات التجربة الحية أبدًا.',
    'Keep my demo and exit': 'احتفظ بعرضي واخرج',
    'Your Dubai reservation is made. Nothing was paid: you pay the producer at pickup, only if the trip goes ahead.': 'تم حجزك في رحلة دبي. لم يُدفع شيء: تدفع للمنتِج عند الاستلام، فقط إذا انطلقت الرحلة.',
    'With your box the Dubai trip already reaches its estimated target, so there is no missing piece to suggest. The producer still reviews it before anything is confirmed.': 'مع صندوقك تبلغ رحلة دبي هدفها التقديري بالفعل، فلا توجد قطعة ناقصة لاقتراحها. ما زال المنتِج يراجعها قبل تأكيد أي شيء.',
    'No second product is suggested here, because the Dubai trip already reaches its estimated target with the boxes it has.': 'لا يُقترح هنا منتج ثانٍ، لأن رحلة دبي تبلغ هدفها التقديري بالفعل بالصناديق التي لديها.',
    'The reservation did not go through, so the tour stays on this step. The message on the page says why.': 'لم يتم الحجز، لذلك تبقى الجولة في هذه الخطوة. الرسالة على الصفحة توضح السبب.'
  });
  function tr(s, attr) {
    const mm = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); const core = mm[2].replace(/\s+/g, ' ');
    if (!core || !/[A-Za-z]/.test(core)) return null;
    let out = EXACT[core];
    let c = core;
    if (out == null && isDemo()) { out = DEMO_EXACT[core]; if (out == null) { c = demoSub(core); if (c !== core) out = EXACT[c]; } }
    else if (out == null) { c = pilotSub(core); if (c !== core) out = EXACT[c]; }
    if (out == null) out = tpl(c, attr);
    if (out == null) for (const [re, f, only] of PATTERNS) { if (only === 'attr' && !attr) continue; const m = re.exec(c); if (m) { out = f(m); if (out != null) break; } }
    if (out == null && c !== core) out = c;
    if (out != null) out = out.replace(/AED ?(-?\d[\d.,]*)/g, (m, n) => `${n[0] === '-' ? '\u2066' + n + '\u2069' : n} درهم`);
    return out == null ? null : mm[1] + out + mm[3];
  }

  /** Wrap each run of Latin text (product names, "AED 90", "250 g") in Unicode isolates (FSI…PDI), so an English
   *  name inside an Arabic sentence keeps its own order instead of being scattered. Display only; already isolated text is left alone. */
  const LATIN_RUN = /[A-Za-z0-9][A-Za-z0-9 .,'’&()\/+-]*[A-Za-z0-9)]|[A-Za-z]/g;
  function isolate(x) {
    if (!/[\u0600-\u06FF]/.test(x) || /[\u2066-\u2069]/.test(x)) return x;
    return x.replace(LATIN_RUN, r => /[A-Za-z]/.test(r) ? '\u2068' + r + '\u2069' : r);
  }

  /* ---------- applying it to the page, and undoing it ---------- */
  const SKIP = '#askPanel, #askFab, script, style, textarea, [data-noi18n], .code';
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const origText = new WeakMap(), wroteText = new WeakMap(), origAttr = new WeakMap();
  const isAr = () => LG.site() === 'ar';
  function doText(t) {
    const p = t.parentElement; if (!p || p.closest(SKIP)) return;
    const v = t.nodeValue;
    if (isAr()) {
      if (wroteText.get(t) === v) return;
      let x = tr(v); if (x == null) return; x = isolate(x); if (x === v) return;
      origText.set(t, v); wroteText.set(t, x); t.nodeValue = x;
    } else if (origText.has(t) && wroteText.get(t) === v) { t.nodeValue = origText.get(t); origText.delete(t); wroteText.delete(t); }
  }
  function doAttrs(el) {
    if (el.closest(SKIP)) return;
    let o = origAttr.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const v = el.getAttribute(a);
      if (isAr()) {
        if (o && o[a] && o[a].w === v) continue;
        const x = tr(v, true); if (x == null || x === v) continue;
        if (!o) { o = {}; origAttr.set(el, o); } o[a] = { e: v, w: x }; el.setAttribute(a, x);
      } else if (o && o[a] && o[a].w === v) { el.setAttribute(a, o[a].e); delete o[a]; }
    }
  }
  function walk(node) {
    if (node.nodeType === 3) return doText(node);
    if (node.nodeType !== 1) return;
    if (node.matches(SKIP)) return;
    doAttrs(node);
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  let titleEn = document.title;
  function all() {
    walk(document.body);
    if (isAr()) { if (document.title !== EXACT[titleEn]) titleEn = document.title; document.title = EXACT[titleEn] || document.title; } else document.title = titleEn;
    const b = document.getElementById('langBtn');
    if (b) { const ar = isAr(); b.textContent = ar ? 'English' : 'عربي'; b.lang = ar ? 'en' : 'ar'; b.setAttribute('aria-label', ar ? 'Switch to English' : 'التبديل إلى العربية'); }
    const pn = document.getElementById('langNoteProd'); if (pn) pn.hidden = !isAr();
  }
  const mo = new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'childList') r.addedNodes.forEach(walk);
      else if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'attributes') doAttrs(r.target);
    }
  });
  function addSwitch() {
    const top = document.querySelector('.top-r'); if (!top || document.getElementById('langBtn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'langBtn'; b.className = 'lang-btn'; b.setAttribute('data-noi18n', '');
    b.addEventListener('click', () => LG.set(isAr() ? 'en' : 'ar', { from: 'site' }));
    top.insertBefore(b, top.firstChild);
    const pc = document.getElementById('v-producer');
    if (pc) { const p = document.createElement('p'); p.id = 'langNoteProd'; p.className = 'fine lang-note'; p.lang = 'ar'; p.setAttribute('data-noi18n', '');
      p.textContent = 'لوحة المنتج بالعربية، والأرقام نفسها كما في الإنجليزية. أسماء المنتجين والمنتجات تظهر كما أدخلها أصحابها.'; pc.insertBefore(p, pc.firstChild); }
  }
  addSwitch(); all();
  document.documentElement.classList.remove('i18n-pending');
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  LG.on(() => all());
  root.LiwaSite = { t: s => (isAr() ? (tr(s) || s) : s), tr, apply: all };
})(window);
