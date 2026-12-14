/* ============================================================
   BUS 16 - languages (English / العربية / Français).
   Every page loads this file as a normal <script> inside <head>, BEFORE anything else:
       <script src="i18n.js"></script>
   The choice is remembered on the phone (localStorage, and a cookie as backup).
   To change a sentence, edit it below in all three blocks (en, ar, fr).
   In HTML:  data-i18n="key"  data-i18n-html="key"  data-i18n-ph="key" (placeholder)
             data-i18n-aria="key" (aria-label)  data-i18n-title="key" (title)
   In JS:    I18N.t('key', { n: 5 })      ({n} in the sentence is replaced)
   ============================================================ */
(function () {
  'use strict';
  var LANGS = ['en', 'ar', 'fr'], KEY = 'bus16_lang';

  var en = {
    'lang.name': 'English', 'lang.label': 'Language',
    /* ----- login ----- */
    'l.tagline': 'Know exactly when your bus arrives',
    'l.notcfg': "Sign-in isn't connected yet. Open <b>firebase-config.js</b> and paste your Firebase settings.",
    'l.signin': 'Sign in',
    'l.google': 'Continue with Google',
    'l.name': 'Full name', 'l.name.ph': 'Your full name',
    'l.username': 'Username', 'l.username.ph': 'e.g. mike_16',
    'l.username.help': 'Username: 3 to 20 letters (a-z), numbers or _, starting with a letter.',
    'l.wait': 'Please wait…',
    'l.other': 'Use a different account',
    'l.u.title': 'Choose a username', 'l.u.sub': 'This is how you appear in Bus 16.',
    'l.si.title': 'Sign in to play', 'l.si.sub': 'Bus 16 works without an account. You only need one to play games and collect Bus Points.', 'l.later': 'Not now',
    'l.continue': 'Continue', 'l.saving': 'Saving…',
    'l.err.name': 'Enter your full name.',
    'l.err.taken': 'That username is taken. Try another one.', 'l.err.taken2': 'That username was just taken. Try another one.',
    'l.err.load': 'We couldn’t load your account.', 'l.err.reload': 'Reload the page and try again.',
    'e.perm': 'The database isn’t ready yet (Firebase > Realtime Database > Rules).',
    'e.net': 'No connection. Check your internet and try again.',
    'e.popup': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
    'e.exists': 'This email is already registered with a different sign-in method.',
    'e.disabled': 'This account has been disabled.',
    'e.notallowed': 'This sign-in method isn’t switched on yet in Firebase (Authentication > Sign-in method).',
    'e.domain': 'This website address isn’t approved in Firebase yet (Authentication > Settings > Authorized domains).',
    'e.generic': 'Something went wrong. Please try again.',
    'g.fail': 'Can’t reach the sign-in service.\nCheck your connection and reload the page.',
    /* ----- profile ----- */
    'p.doc': 'Complete your profile · Bus 16',
    'p.back': 'Back', 'p.title': 'Complete your profile',
    'p.lead': 'Everything here is optional. It helps tailor your Bus 16 experience to you.',
    'p.photo': 'Profile photo', 'p.optional': 'Optional', 'p.add': 'Add photo', 'p.change': 'Change photo', 'p.remove': 'Remove',
    'p.dob': 'Date of birth',
    'p.country': 'Country', 'p.lebanon': 'Lebanon', 'p.other': 'Other country',
    'p.countryname': 'Country name', 'p.countryname.ph': 'Your country',
    'p.district': 'District', 'p.district.sel': 'Select your district',
    'p.districttxt': 'District / region', 'p.districttxt.ph': 'Your district or region',
    'p.city': 'City / town', 'p.city.ph': 'e.g. Kornayel',
    'p.phone': 'Phone number', 'p.phone.ph': '03 123 456',
    'p.phone.help': 'Optional. Outside Lebanon, start with + and your country code.',
    'p.save': 'Save profile', 'p.saving': 'Saving…', 'p.saved': 'Saved.',
    'p.err.photo': 'We couldn’t use that picture. Try a JPG or PNG.',
    'p.err.dob': 'Enter your date of birth (you must be at least 13).', 'p.err.country': 'Enter your country.',
    'p.err.districttxt': 'Enter your district or region.', 'p.err.district': 'Choose your district.',
    'p.err.city': 'Enter your city or town.', 'p.err.phone': 'Enter a valid phone number, for example 03 123 456.',
    'p.err.perm': 'We couldn’t save. The database rules may not be published yet.',
    /* ----- home ----- */
    'h.doc': 'Bus 16', 'h.brand': 'Bus 16', 'h.beta': 'Demo version',
    'h.account': 'My account', 'h.cp': 'Complete your profile', 'h.cp.sub': 'To tailor your app experience',
    'h.ad': 'Ad', 'h.ad.aria': 'Shops on the line: offers',
    'h.breaking': 'Alert', 'h.news.aria': 'Latest news on the route',
    'h.game': 'Game 16', 'h.game.sub': 'Collect points and win', 'h.game.aria': 'Game 16: all games',
    'h.bp.aria': 'Bus Points: {n} BP. Open', 'h.bp.title': 'Bus Points', 'h.bp.bal': 'Your balance', 'h.bp.lead': 'BP are your Bus 16 points. Spin the daily wheel in Game 16 to win more. Other ways to earn and spend them are coming soon.', 'h.bp.go': 'Go to the daily spin',
    'h.where': 'Where is it?', 'h.where.aria': 'Where is the bus? Open the map',
    'h.spin.label': 'Daily spin', 'h.spin.aria': 'Daily spin: spin the wheel for free Bus Points', 'sp.pull': 'Pull the handbrake to stop the wheel', 'sp.brake': 'Pull the handbrake', 'sp.brake.aria': 'Handbrake. Press or drag up to stop the wheel', 'sp.try': 'Try again', 'sp.try.msg': 'No prize this time. Spin again, it is free.', 'sp.again': 'Spin again', 'sp.won': 'You won', 'sp.collect': 'Collect', 'sp.next': 'Next spin in {t}', 'sp.back': 'Come back tomorrow', 'sp.back.lead': 'The wheel resets every day at midnight, Beirut time.', 'sp.err': 'Could not save your spin. Check your connection and try again.', 'sp.sound': 'Sound', 'sp.close': 'Close', 'sp.wheel.aria': 'Prize wheel on the front tyre of the bus',
    'h.spin.sub': 'Win up to 100 BP', 'rc.title': 'Bus 16 Race', 'rc.close': 'Back', 'rc.sound': 'Sound', 'rc.lead': 'One minute, up to four buses. Be the one in front when the clock hits zero.', 'rc.how.title': 'How to play', 'rc.how1': 'FAST (red): hammer your own gas pedal. The more you tap, the faster you go.', 'rc.how2': 'SLOW (blue): every pedal becomes a brake. Brake the other buses, usually the leader. Each press takes 1 km/h off.', 'rc.how3': 'Watch for the 0.5 second warning before every switch. Braking your own bus slows YOU down.', 'rc.practice': 'Practice', 'rc.practice.sub': 'Free. Against skilled computer drivers. No BP at stake.', 'rc.bots': 'Opponents', 'rc.n2': '1 bot', 'rc.n3': '2 bots', 'rc.n4': '3 bots', 'rc.lvl': 'Drivers', 'rc.easy': 'Easy', 'rc.pro': 'Pro', 'rc.legend': 'Legend', 'rc.start': 'Start', 'rc.pvp': 'Play for BP', 'rc.pvp.sub': 'The winner takes the whole pot.', 'rc.mode2': '1 v 1', 'rc.mode3': '1 v 1 v 1', 'rc.mode4': '1 v 1 v 1 v 1', 'rc.entry': 'Entry {n}', 'rc.win': 'Win {n}', 'rc.play': 'Play', 'rc.locked.guest': 'Sign in to play for BP.', 'rc.locked.soon': 'Online PvP opens soon. Practice is open to everyone.', 'rc.need': 'You need {n} to enter. Spin the daily wheel to earn some.', 'rc.test': 'Test mode: the other players are simulated and BP stays on this phone.', 'rc.you': 'You', 'rc.waiting': 'Waiting for a player…', 'rc.search': 'Finding players…', 'rc.found': 'Match found!', 'rc.cancel': 'Cancel', 'rc.entryPaid': 'Entry fee paid: −{n}', 'rc.bot1': 'Abou Ali', 'rc.bot2': 'Hajj Nabil', 'rc.bot3': 'Abou Charbel', 'rc.startline': 'START', 'rc.gas': 'GAS', 'rc.brake': 'BRAKE', 'rc.warn.fast': 'FAST next!', 'rc.warn.slow': 'SLOW next!', 'rc.sim': 'simulated', 'rc.pos': 'Position', 'rc.kmh': 'km/h', 'rc.quit': 'Quit the race?', 'rc.quit.yes': 'Quit', 'rc.quit.no': 'Keep racing', 'rc.quit.pvp': 'If you leave now you lose your {n} entry.', 'rc.quit.free': 'Your practice race will end.', 'rc.fast': 'FAST!', 'rc.slow': 'SLOW!', 'rc.fast.hint': 'Tap YOUR gas pedal!', 'rc.slow.hint': 'Brake THEIR pedals!', 'rc.time': 'Time!', 'rc.won': 'You won!', 'rc.p1': '1st', 'rc.p2': '2nd', 'rc.p3': '3rd', 'rc.p4': '4th', 'rc.place': 'Place {p} of {n}', 'rc.km': 'km', 'rc.prize': 'Prize', 'rc.lost': 'You lost {n}', 'rc.kept': 'Practice: no BP at stake', 'rc.tps': 'taps/sec', 'rc.top': 'top km/h', 'rc.hits': 'good hits', 'rc.again': 'Race again', 'rc.menu': 'Menu', 'gm.race.sub': '1 minute · win BP', 'rn.title': 'Route Runner', 'gm.run.sub': 'Drive the line · pass the time', 'rn.lead': 'Drive a Bus 16 along the road, pick up passengers and earn the real fares. Made to pass the time on the bus.', 'rn.how1': 'Swipe left or right on the road to change lane (3 lanes). Arrow keys work on a computer.', 'rn.how2': 'Hold the BRAKE pedal to slow down and let go to speed up again. A short hold slows you a little, keep holding to stop completely.', 'rn.how3': 'At a bus stop on the right, stop completely. Passengers get off when they asked to (the STOP light turns on), then new ones get in. You are paid when they get off: 100k to 300k LBP, the longer the ride the more.', 'rn.how4': 'Watch for stopped and slow cars, barriers, potholes, speed bumps, diesel spills, ice, pedestrians and red lights. A crash ends the run. The longer you drive, the faster and busier it gets.', 'rn.start': 'Start driving', 'rn.best': 'Best', 'rn.km': 'km', 'rn.kmh': 'km/h', 'rn.lbp': 'LBP', 'rn.fares': 'Fares', 'rn.left': 'Left', 'rn.right': 'Right', 'rn.brake': 'HOLD TO BRAKE', 'rn.quit': 'End this run?', 'rn.quit.body': 'The run ends here.', 'rn.quit.yes': 'End run', 'rn.quit.no': 'Keep driving', 'rn.ready': 'Ready…', 'rn.go': 'GO!', 'rn.tip': 'Swipe to change lane · hold the pedal to brake', 'rn.warn.ice': 'ICE AHEAD · no steering, weak brakes', 'rn.warn.bump': 'SPEED BUMP · brake before it!', 'rn.warn.zebra': 'PEDESTRIAN CROSSING', 'rn.warn.light': 'TRAFFIC LIGHT', 'rn.warn.stop': 'BUS STOP · right lane, hold the brake until you stop', 'rn.onice': 'On ice: no steering', 'rn.pothole': 'Pothole!', 'rn.bump': 'Hard bump!', 'rn.missed1': 'Missed the passengers', 'rn.r.car': 'You hit a stopped car.', 'rn.r.barrier': 'You hit a barrier.', 'rn.r.pedestrian': 'You hit a pedestrian.', 'rn.r.light': 'You ran a red light.', 'rn.drop': 'Dropped off', 'rn.m': 'M', 'rn.k': 'k', 'rn.total': 'Total earned', 'rn.newbestkm': 'New best', 'rn.bestscore': 'Best score', 'rn.req': 'A passenger wants to get off · stop at the next bus stop', 'rn.lamp': 'STOP', 'rn.slip': 'Slippery!', 'rn.r.diesel': 'You slid on spilled diesel.', 'rn.warn.diesel': 'DIESEL ON THE ROAD · slow down or change lane!', 'rn.swipe': 'Swipe', 'rn.r.bump': 'You hit a speed bump too fast.', 'rn.over': 'Run over', 'rn.ended': 'Run ended', 'rn.newbest': 'New best', 'rn.dist': 'Distance', 'rn.pax': 'Passengers', 'rn.missed': 'Missed stops', 'rn.top': 'Top km/h', 'rn.again': 'Drive again', 'rn.bp.test': 'Test mode: you earn 1 BP per 400 m and per passenger dropped off, up to {n} BP a day, kept on this phone.', 'rn.bp.soon': 'Best scores are saved on this phone. BP prizes for this game open with online mode.', 'rn.bp.got': '+{n} BP', 'rn.bp.cap': 'Daily limit of {n} BP reached', 'gm.lead': 'All the Bus 16 games in one place. Play and collect Bus Points.', 'gm.sub': 'Spin for free BP', 'gm.go': 'Spin', 'u.h': 'h', 'u.m': 'min', 'u.s': 's', 'gm.wait': 'Done today', 'gm.more': 'More games are coming soon.',
    'h.under.aria': 'Next bus',
    'h.cardA.aria': 'Bus times from Kornayel to Bhamdoun', 'h.cardB.aria': 'Bus times from Bhamdoun to Kornayel',
    'h.next': 'Next bus in',
    'h.price': 'Price list', 'h.price.from': 'From {p} LBP',
    'h.shops': 'Shops on the line', 'h.village': 'Our village', 'h.nav.aria': 'Sections', 'h.close': 'Close',
    'h.demo.offer': 'Sample offer to explain the idea.', 'h.allshops': 'All shops on the line',
    'h.shops.lead': 'Shops along the Bus 16 road from Kornayel to Bhamdoun.',
    'h.shops.join': 'Have a shop on the line? Soon you’ll be able to join and appear on the bus screen.',
    'h.news.title': 'Route news', 'h.news.lead': 'Road news from Bus 16 drivers.',
    'h.news.soon': 'Coming soon: drivers will send news from the app and it will appear here instantly.',
    'h.ago.min': '{n} min ago', 'h.ago.hr': '{n} h ago',
    'h.soon': 'Coming soon',
    'h.g1': 'Collect points every time you ride the bus.', 'h.g2': 'Swap your points for a free ride.', 'h.g3': 'The game is being prepared.',
    'h.v.count': '{n} towns', 'h.v.search': 'Search for your town', 'h.v.empty': 'More towns coming soon',
    'h.v.info': 'Info and events for {name} are coming soon.', 'h.v.back': 'Back to towns',
    'h.starts': 'Departs {t}', 'h.tomorrow': 'tomorrow', 'h.then': 'then {t}',
    'h.times.lead': 'Bus 16 departure times. Upcoming times in yellow.',
    'h.times.note': 'Sample times to explain the idea. They will be replaced with the real times after we talk to the bus manager.',
    'h.price.lead': 'The fare depends on where you get off.', 'h.price.note': 'Prices are in Lebanese pounds (LBP).', 'h.cur': 'LBP',
    'h.service': 'Service',
    'h.me': 'My account', 'pay.unknown': 'This item is not available.', 'pay.signin': 'Sign in to continue.', 'pay.store_only': 'This can only be bought inside the Bus 16 app.', 'pay.use_web': 'Business plans are managed on our website.', 'pay.disabled': 'Payments are not open yet.', 'pay.unavailable': 'Purchases aren’t available right now. Try again later.', 'pay.cancelled': 'Purchase cancelled.', 'pay.failed': 'Something went wrong with the payment. Please try again.', 'pay.ok': 'Thank you! Your purchase is active.', 'pay.restore': 'Restore purchases', 'dev.title': 'Developer mode', 'dev.lead': 'You are testing without a login. Points and the daily spin are saved only on this phone, not in the database.', 'dev.reset': 'Reset today’s spin (spin again)', 'dev.zero': 'Reset my points to 0', 'dev.off': 'Test the real app (with Google login)', 'dev.on': 'Developer mode: spin without login', 'h.guest.lead': 'Sign in with Google and pick a username to spin the daily wheel and collect Bus Points. Everything else works without an account.', 'h.bp.guest': 'BP are your Bus 16 points. Sign in to start collecting them with the daily wheel.', 'h.edit': 'Edit profile', 'h.signout': 'Sign out',
    /* ----- places ----- */
    'place.kornayel': 'Kornayel', 'place.bhamdoun': 'Bhamdoun', 'place.kola': 'Kola',
    /* ----- map ----- */
    'm.doc': 'Map · Bus 16', 'm.back': 'Back',
    'm.rider': 'Rider', 'm.setup': 'Setup',
    'm.toKola': 'To Kola', 'm.toKorn': 'To Kornayel',
    'm.iam': 'I am at', 'm.myloc': '📍 My location', 'm.nostopsopt': 'No stops yet',
    'm.demo': 'Demo mode', 'm.demo.desc': '(fast-forward time to show the buses moving)',
    'm.startat': 'Start at', 'm.speed': 'Speed',
    'm.sample': 'The times are the real Bus 16 departure times. Bus positions on the map are a simulation until live GPS is on.',
    'm.partial': 'The map only shows the road from Kornayel to Bhamdoun for now. The rest of the way to Kola is coming soon.',
    'm.offmap': '🚌 Already left at {t} · not on the drawn road yet · reaches {stop} at {t2}',
    'm.how1': 'Find Kornayel on the map (or type it below).',
    'm.how2': 'Tap <b>Draw route</b>, then click along the bus road <b>from Kornayel to Kola</b>. Zoom in and click often on curves.',
    'm.how3': 'Tap <b>Add stop</b>, click on the route where a stop is, type its name.',
    'm.how4': 'Tap <b>Copy route code</b> and paste it in <b>map.html</b>, replacing the line that starts with <b>const SAVED_ROUTE</b>.',
    'm.search.ph': 'Search a place, e.g. Bhamdoun', 'm.go': 'Go',
    'm.draw': '✏️ Draw route', 'm.addstop': '📌 Add stop', 'm.undo': '↩️ Undo last', 'm.clear': '🗑 Clear all', 'm.copy': 'Copy route code',
    'm.info': '{p} route points, {s} stops, {k} km',
    'm.noroute.t': 'No route yet.', 'm.noroute.s': 'Open the <b>Setup</b> tab and draw the route first.',
    'm.nostops.t': 'No stops yet.', 'm.nostops.s': 'Open the <b>Setup</b> tab and add a few stops.',
    'm.nomore.t': 'No more buses today', 'm.nomore.s': 'Last bus to {dest} has passed {stop}.',
    'm.next': 'Next bus to {dest}', 'm.now': 'Arriving now', 'm.min': '{n} min',
    'm.onroad': '🟢 On the road, {km} km away · reaches {stop} at {t}',
    'm.notleft': '⏳ Not left yet · departs at {t} · reaches {stop} at {t2}',
    'm.bustip': 'Bus {t} · to {dest}', 'm.demo.clock': 'DEMO',
    'm.a.drawfirst': 'Draw the route and add stops first.', 'm.a.noloc': 'Location is not available on this device.',
    'm.a.locfail': 'Could not get your location.', 'm.a.routefirst': 'Draw the route first.',
    'm.prompt.stop': 'Stop name?', 'm.confirm.clear': 'Delete the whole route and all stops?',
    'm.copied': 'Copied! Now paste it in map.html, replacing the line that starts with const SAVED_ROUTE.',
    'm.copy.manual': 'Select the text in the box below and copy it manually.',
    'm.nf': 'Not found. Try another spelling.', 'm.sfail': 'Search failed. Check your internet.'
  };

  var ar = {
    'lang.name': 'العربية', 'lang.label': 'اللغة',
    'l.tagline': 'اعرف بالضبط متى بيوصل الباص',
    'l.notcfg': 'تسجيل الدخول مش مربوط بعد. افتح <b>firebase-config.js</b> والصق إعدادات Firebase.',
    'l.signin': 'تسجيل الدخول',
    'l.google': 'المتابعة مع Google',
    'l.name': 'الاسم الكامل', 'l.name.ph': 'اسمك الكامل',
    'l.username': 'اسم المستخدم', 'l.username.ph': 'مثال: mike_16',
    'l.username.help': 'اسم المستخدم: من 3 إلى 20 حرفاً لاتينياً (a-z) أو رقماً أو _ ويبدأ بحرف.',
    'l.wait': 'الرجاء الانتظار…',
    'l.other': 'استعمل حساباً آخر',
    'l.u.title': 'اختر اسم مستخدم', 'l.u.sub': 'هيك بتظهر ببـاص 16.',
    'l.si.title': 'سجّل دخولك لتلعب', 'l.si.sub': 'باص 16 بيشتغل بدون حساب. بتحتاج حساب بس لتلعب وتجمع نقاط الباص.', 'l.later': 'مش هلّق',
    'l.continue': 'متابعة', 'l.saving': 'جاري الحفظ…',
    'l.err.name': 'اكتب اسمك الكامل.',
    'l.err.taken': 'اسم المستخدم مأخوذ. جرّب اسماً آخر.', 'l.err.taken2': 'اسم المستخدم انأخد هلّق. جرّب اسماً آخر.',
    'l.err.load': 'ما قدرنا نحمّل حسابك.', 'l.err.reload': 'أعد تحميل الصفحة وجرّب مرة ثانية.',
    'e.perm': 'قاعدة البيانات مش جاهزة بعد (Firebase > Realtime Database > Rules).',
    'e.net': 'ما في اتصال. تأكّد من الإنترنت وجرّب مرة ثانية.',
    'e.popup': 'المتصفح منع نافذة Google. اسمح بالنوافذ المنبثقة لهالموقع وجرّب مرة ثانية.',
    'e.exists': 'هالبريد الإلكتروني مسجّل بطريقة دخول مختلفة.',
    'e.disabled': 'هالحساب معطّل.',
    'e.notallowed': 'طريقة الدخول هاي مش مفعّلة بعد بـ Firebase (Authentication > Sign-in method).',
    'e.domain': 'عنوان هالموقع مش معتمد بعد بـ Firebase (Authentication > Settings > Authorized domains).',
    'e.generic': 'صار خطأ. جرّب مرة ثانية.',
    'g.fail': 'ما قدرنا نوصل لخدمة تسجيل الدخول.\nتأكّد من الاتصال وأعد تحميل الصفحة.',
    'p.doc': 'أكمل ملفك الشخصي · باص 16',
    'p.back': 'رجوع', 'p.title': 'أكمل ملفك الشخصي',
    'p.lead': 'كل شي هون اختياري. بيساعدنا نخصّص تجربتك ببـاص 16 على ذوقك.',
    'p.photo': 'الصورة الشخصية', 'p.optional': 'اختياري', 'p.add': 'إضافة صورة', 'p.change': 'تغيير الصورة', 'p.remove': 'إزالة',
    'p.dob': 'تاريخ الميلاد',
    'p.country': 'البلد', 'p.lebanon': 'لبنان', 'p.other': 'بلد آخر',
    'p.countryname': 'اسم البلد', 'p.countryname.ph': 'بلدك',
    'p.district': 'القضاء', 'p.district.sel': 'اختر قضاءك',
    'p.districttxt': 'القضاء / المنطقة', 'p.districttxt.ph': 'قضاؤك أو منطقتك',
    'p.city': 'المدينة / البلدة', 'p.city.ph': 'مثال: قرنايل',
    'p.phone': 'رقم الهاتف', 'p.phone.ph': '03 123 456',
    'p.phone.help': 'اختياري. برّا لبنان، ابدأ بـ + ورمز بلدك.',
    'p.save': 'حفظ الملف الشخصي', 'p.saving': 'جاري الحفظ…', 'p.saved': 'تم الحفظ.',
    'p.err.photo': 'ما قدرنا نستعمل هالصورة. جرّب صورة JPG أو PNG.',
    'p.err.dob': 'اكتب تاريخ ميلادك (لازم يكون عمرك 13 سنة أو أكثر).', 'p.err.country': 'اكتب بلدك.',
    'p.err.districttxt': 'اكتب قضاءك أو منطقتك.', 'p.err.district': 'اختر قضاءك.',
    'p.err.city': 'اكتب مدينتك أو بلدتك.', 'p.err.phone': 'اكتب رقم هاتف صحيح، مثلاً 03 123 456.',
    'p.err.perm': 'ما قدرنا نحفظ. يمكن قواعد قاعدة البيانات لسا ما اننشرت.',
    'h.doc': 'باص 16', 'h.brand': 'باص 16', 'h.beta': 'نسخة تجريبية',
    'h.account': 'حسابي', 'h.cp': 'أكمل ملفك الشخصي', 'h.cp.sub': 'لتناسب تجربتك بالتطبيق',
    'h.ad': 'إعلان', 'h.ad.aria': 'محلات على الخط: عروض',
    'h.breaking': 'خبر عاجل', 'h.news.aria': 'آخر الأخبار على الخط',
    'h.game': 'لعبة 16', 'h.game.sub': 'اجمع النقاط واربح', 'h.game.aria': 'لعبة 16: كل الألعاب',
    'h.bp.aria': 'نقاط الباص: {n} BP. افتح', 'h.bp.title': 'نقاط الباص', 'h.bp.bal': 'رصيدك', 'h.bp.lead': 'BP هي نقاطك على باص 16. لفّ دولاب اليوم بلعبة 16 لتربح أكتر. في طرق تانية لتربح وتصرف النقاط جاية قريباً.', 'h.bp.go': 'روح على دولاب اليوم',
    'h.where': 'وين صار؟', 'h.where.aria': 'وين صار؟ افتح الخريطة',
    'h.spin.label': 'دولاب اليوم', 'h.spin.aria': 'دولاب اليوم: لفّ الدولاب واربح نقاط الباص', 'sp.pull': 'ارفع فرام الإيد لتوقف الدولاب', 'sp.brake': 'ارفع فرام الإيد', 'sp.brake.aria': 'فرام الإيد. اضغط أو اسحب لفوق لتوقف الدولاب', 'sp.try': 'جرّب مرة تانية', 'sp.try.msg': 'ما في جايزة هالمرة. لفّ مرة تانية، ببلاش.', 'sp.again': 'لفّ مرة تانية', 'sp.won': 'ربحت', 'sp.collect': 'استلم', 'sp.next': 'اللفّة الجاية بعد {t}', 'sp.back': 'ارجع بكرا', 'sp.back.lead': 'الدولاب بيرجع يشتغل كل يوم عند منتصف الليل، بتوقيت بيروت.', 'sp.err': 'ما قدرنا نحفظ لفّتك. تأكد من الاتصال وجرّب مرة تانية.', 'sp.sound': 'الصوت', 'sp.close': 'سكّر', 'sp.wheel.aria': 'دولاب الجوائز على الدولاب الأمامي للباص',
    'h.spin.sub': 'اربح لحد 100 BP', 'rc.title': 'سباق ال١٦', 'rc.close': 'رجوع', 'rc.sound': 'الصوت', 'rc.lead': 'دقيقة وحدة ولحد ٤ بوسطات. كون إنت اللي قدّام لما يخلص الوقت.', 'rc.how.title': 'كيف بتلعب', 'rc.how1': 'سريع (أحمر): دقّ ع دعسة البنزين تبعك بأسرع ما فيك. كل ما تدقّ أكتر بتسرّع أكتر.', 'rc.how2': 'بطيء (أزرق): كل الدواسات صارت فرامل. فرمل البوسطات التانية، وغالباً اللي قدّام. كل دقّة بتنقص ١ كم/س.', 'rc.how3': 'انتبه للتحذير نص ثانية قبل كل تبديل. إذا فرملت بوستك إنت، بتبطّئ حالك.', 'rc.practice': 'تمرين', 'rc.practice.sub': 'ببلاش. ضد سواقين كمبيوتر شاطرين. ما في نقاط بالرهان.', 'rc.bots': 'الخصوم', 'rc.n2': 'سواق واحد', 'rc.n3': 'سواقين', 'rc.n4': '٣ سواقين', 'rc.lvl': 'السواقين', 'rc.easy': 'سهل', 'rc.pro': 'محترف', 'rc.legend': 'أسطورة', 'rc.start': 'ابدأ', 'rc.pvp': 'العب عالنقاط', 'rc.pvp.sub': 'الفايز بياخد كل الجايزة.', 'rc.mode2': '١ ضد ١', 'rc.mode3': '١ ضد ١ ضد ١', 'rc.mode4': '١ ضد ١ ضد ١ ضد ١', 'rc.entry': 'الدخول {n}', 'rc.win': 'اربح {n}', 'rc.play': 'العب', 'rc.locked.guest': 'سجّل دخولك لتلعب عالنقاط.', 'rc.locked.soon': 'اللعب أونلاين رح يفتح قريباً. التمرين مفتوح للكل.', 'rc.need': 'بدك {n} لتدخل. لفّ دولاب اليوم لتجمع شوي.', 'rc.test': 'وضع تجريبي: اللاعبين التانيين وهميين والنقاط بتضل عهالتلفون.', 'rc.you': 'إنت', 'rc.waiting': 'عم نستنى لاعب…', 'rc.search': 'عم ندوّر على لاعبين…', 'rc.found': 'لقينا لاعبين!', 'rc.cancel': 'إلغاء', 'rc.entryPaid': 'انحسب الدخول: −{n}', 'rc.bot1': 'أبو علي', 'rc.bot2': 'الحاج نبيل', 'rc.bot3': 'أبو شربل', 'rc.startline': 'البداية', 'rc.gas': 'بنزين', 'rc.brake': 'فرامل', 'rc.warn.fast': 'سريع بعد شوي!', 'rc.warn.slow': 'بطيء بعد شوي!', 'rc.sim': 'وهمي', 'rc.pos': 'ترتيبك', 'rc.kmh': 'كم/س', 'rc.quit': 'بدك تطلع من السباق؟', 'rc.quit.yes': 'اطلع', 'rc.quit.no': 'كمّل', 'rc.quit.pvp': 'إذا طلعت هلق بتخسر {n} الدخول.', 'rc.quit.free': 'رح يخلص سباق التمرين.', 'rc.fast': 'سريع!', 'rc.slow': 'بطيء!', 'rc.fast.hint': 'دقّ ع دعسة البنزين تبعك!', 'rc.slow.hint': 'فرمل دواساتهم!', 'rc.time': 'خلص الوقت!', 'rc.won': 'ربحت!', 'rc.p1': 'الأول', 'rc.p2': 'التاني', 'rc.p3': 'التالت', 'rc.p4': 'الرابع', 'rc.place': 'المركز {p} من {n}', 'rc.km': 'كم', 'rc.prize': 'الجايزة', 'rc.lost': 'خسرت {n}', 'rc.kept': 'تمرين: ما في نقاط بالرهان', 'rc.tps': 'دقة/ثانية', 'rc.top': 'أعلى سرعة', 'rc.hits': 'ضربات صح', 'rc.again': 'سباق تاني', 'rc.menu': 'القائمة', 'gm.race.sub': 'دقيقة · اربح BP', 'rn.title': 'مشوار ال١٦', 'gm.run.sub': 'سوق عالخط · اقطع وقتك', 'rn.lead': 'سوق بوسطة ال١٦ عالطريق، شيل الركاب واكسب الأجرة الحقيقية. مصنوعة لتقطع الوقت وإنت بالبوسطة.', 'rn.how1': 'بدّل بين ٣ خطوط بالسحب يمين أو يسار عالطريق (أو بأسهم الكيبورد عالكمبيوتر).', 'rn.how2': 'ثبّت إصبعك عدواسة الفرامل لتبطّئ، وفلّت لتسرّع من جديد. تثبيت قصير بيبطّئ شوي، وكمّل تثبيت لتوقف تماماً.', 'rn.how3': 'عند موقف عاليمين، وقّف تماماً. الركاب بينزلوا لما يطلبوا (بيضوّي ضو نزّلني)، وبعدها بيطلعوا ركاب جداد. بتقبض لما ينزلوا: من ١٠٠ ألف لـ ٣٠٠ ألف ليرة، وكل ما طوّلت المشوار بتزيد.', 'rn.how4': 'انتبه من السيارات الواقفة والبطيئة والحواجز والحفر والمطبّات والمازوت عالأرض والجليد وعبور المشاة والإشارة الحمرا. أي خبطة بتنهي الجولة، وكل ما كمّلت بتصير الطريق أسرع وأزحم.', 'rn.start': 'ابدأ السواقة', 'rn.best': 'أحسن نتيجة', 'rn.km': 'كم', 'rn.kmh': 'كم/س', 'rn.lbp': 'ل.ل', 'rn.fares': 'الأجرة', 'rn.left': 'يسار', 'rn.right': 'يمين', 'rn.brake': 'ثبّت لتفرمل', 'rn.quit': 'بدك تنهي الجولة؟', 'rn.quit.body': 'الجولة بتخلص هون.', 'rn.quit.yes': 'أنهي', 'rn.quit.no': 'كمّل سواقة', 'rn.ready': 'جاهز…', 'rn.go': 'يلا!', 'rn.tip': 'اسحب لتبدّل الخط · ثبّت عالدواسة لتفرمل', 'rn.warn.ice': 'جليد قدّامك · ما في توجيه والفرامل ضعيفة', 'rn.warn.bump': 'مطب · فرمل قبله!', 'rn.warn.zebra': 'عبور مشاة', 'rn.warn.light': 'إشارة سير', 'rn.warn.stop': 'موقف باص · عاليمين وثبّت عالفرامل لتوقف', 'rn.onice': 'عالجليد: ما في توجيه', 'rn.pothole': 'حفرة!', 'rn.bump': 'مطب قوي!', 'rn.missed1': 'فاتك الركاب', 'rn.r.car': 'خبّطت سيارة واقفة.', 'rn.r.barrier': 'خبّطت حاجز.', 'rn.r.pedestrian': 'خبّطت ماشي.', 'rn.r.light': 'قطعت الإشارة الحمرا.', 'rn.drop': 'نزّلت', 'rn.m': ' مليون', 'rn.k': ' ألف', 'rn.total': 'مجموع ما ربحت', 'rn.newbestkm': 'رقم جديد', 'rn.bestscore': 'أفضل نتيجة', 'rn.req': 'في راكب بدّو ينزل · وقّف عالموقف الجاي', 'rn.lamp': 'نزّلني', 'rn.slip': 'زحلقة!', 'rn.r.diesel': 'زحلقت عالمازوت.', 'rn.warn.diesel': 'مازوت عالطريق · خفّف أو بدّل الخط!', 'rn.swipe': 'اسحب', 'rn.r.bump': 'مرّيت عالمطب بسرعة كبيرة.', 'rn.over': 'خلصت الجولة', 'rn.ended': 'انتهت الجولة', 'rn.newbest': 'رقم جديد', 'rn.dist': 'المسافة', 'rn.pax': 'الركاب', 'rn.missed': 'مواقف فاتتك', 'rn.top': 'أعلى سرعة', 'rn.again': 'سوق من جديد', 'rn.bp.test': 'وضع تجريبي: بتاخد ١ BP عن كل ٤٠٠ متر وعن كل راكب نزّلتو، لحد {n} BP باليوم، وبتضل عهالتلفون.', 'rn.bp.soon': 'أحسن نتيجة بتنحفظ عهالتلفون. جوايز BP لهاللعبة رح تفتح مع اللعب أونلاين.', 'rn.bp.got': '\u2066+{n} BP\u2069', 'rn.bp.cap': 'وصلت للحد اليومي \u2066{n} BP\u2069', 'gm.lead': 'كل ألعاب باص 16 بمكان واحد. العب واجمع نقاط الباص.', 'gm.sub': 'لفّ واربح نقاط ببلاش', 'gm.go': 'لفّ', 'u.h': 'س', 'u.m': 'د', 'u.s': 'ث', 'gm.wait': 'خلصت لليوم', 'gm.more': 'ألعاب تانية جاية قريباً.',
    'h.under.aria': 'الباص الجاي',
    'h.cardA.aria': 'أوقات الباص من قرنايل إلى بحمدون', 'h.cardB.aria': 'أوقات الباص من بحمدون إلى قرنايل',
    'h.next': 'الباص الجاي بعد',
    'h.price': 'قائمة الأسعار', 'h.price.from': 'من {p} ل.ل',
    'h.shops': 'محلات عالخط', 'h.village': 'ضيعتنا', 'h.nav.aria': 'أقسام', 'h.close': 'إغلاق',
    'h.demo.offer': 'عرض تجريبي لشرح الفكرة.', 'h.allshops': 'كل المحلات على الخط',
    'h.shops.lead': 'المحلات اللي على طريق باص 16 من قرنايل لبحمدون.',
    'h.shops.join': 'عندك محل على الخط؟ قريباً بتقدر تنضم وتطلع على شاشة الباص.',
    'h.news.title': 'أخبار الخط', 'h.news.lead': 'أخبار الطريق من سواقين باص 16.',
    'h.news.soon': 'قريباً: السواقين بيبعتوا الخبر من التطبيق وبيطلع هون مباشرة.',
    'h.ago.min': 'قبل {n} دقيقة', 'h.ago.hr': 'قبل {n} ساعة',
    'h.soon': 'قريباً',
    'h.g1': 'اجمع نقاط كل ما تركب الباص.', 'h.g2': 'بدّل نقاطك وفوز بمشوار مجاني.', 'h.g3': 'اللعبة قيد التحضير.',
    'h.v.count': '{n} ضيعة', 'h.v.search': 'ابحث عن ضيعتك', 'h.v.empty': 'المزيد من الضيع قريباً',
    'h.v.info': 'معلومات وفعاليات {name} قريباً.', 'h.v.back': 'رجوع للضيع',
    'h.starts': 'ينطلق {t}', 'h.tomorrow': 'بكرا', 'h.then': 'وبعده {t}',
    'h.times.lead': 'أوقات انطلاق باص 16. الأوقات الجاية بالأصفر.',
    'h.times.note': 'أوقات تجريبية لشرح الفكرة. بتتبدّل بالأوقات الحقيقية بعد ما نحكي مع المسؤول عن الباصات.',
    'h.price.lead': 'الأجرة بتختلف حسب وين بتنزل.', 'h.price.note': 'الأسعار بالليرة اللبنانية.', 'h.cur': 'ل.ل',
    'h.service': 'سرفيس',
    'h.me': 'حسابي', 'pay.unknown': 'هيدا الشي مش متاح.', 'pay.signin': 'سجّل دخولك لتكمّل.', 'pay.store_only': 'هيدا بينشرى بس من جوّا تطبيق باص 16.', 'pay.use_web': 'خطط الأعمال بتنداره من موقعنا.', 'pay.disabled': 'الدفع لسا مش مفتوح.', 'pay.unavailable': 'الشراء مش متاح هلق. جرّب بعد شوي.', 'pay.cancelled': 'انلغى الشراء.', 'pay.failed': 'صار في مشكلة بالدفع. جرّب مرة تانية.', 'pay.ok': 'شكراً! اشتراكك صار فعّال.', 'pay.restore': 'استرجاع المشتريات', 'dev.title': 'وضع المطوّر', 'dev.lead': 'أنت عم تجرّب بدون تسجيل دخول. النقاط ودولاب اليوم بينحفظوا بس عهالتلفون، مش بقاعدة البيانات.', 'dev.reset': 'رجّع دولاب اليوم (لفّ مرة تانية)', 'dev.zero': 'صفّر نقاطي', 'dev.off': 'جرّب التطبيق الحقيقي (مع تسجيل الدخول بـ Google)', 'dev.on': 'وضع المطوّر: لفّ الدولاب بدون تسجيل دخول', 'h.guest.lead': 'سجّل دخولك بحساب Google واختر اسم مستخدم لتلفّ دولاب اليوم وتجمع نقاط الباص. باقي التطبيق بيشتغل بدون حساب.', 'h.bp.guest': 'BP هي نقاطك على باص 16. سجّل دخولك لتبلّش تجمعها من دولاب اليوم.', 'h.edit': 'تعديل الملف الشخصي', 'h.signout': 'تسجيل الخروج',
    'place.kornayel': 'قرنايل', 'place.bhamdoun': 'بحمدون', 'place.kola': 'كولا',
    'm.doc': 'الخريطة · باص 16', 'm.back': 'رجوع',
    'm.rider': 'راكب', 'm.setup': 'الإعداد',
    'm.toKola': 'إلى كولا', 'm.toKorn': 'إلى قرنايل',
    'm.iam': 'أنا عند', 'm.myloc': '📍 موقعي', 'm.nostopsopt': 'ما في محطات بعد',
    'm.demo': 'وضع العرض', 'm.demo.desc': '(تسريع الوقت لعرض حركة الباصات)',
    'm.startat': 'ابدأ عند', 'm.speed': 'السرعة',
    'm.sample': 'الأوقات هي مواعيد انطلاق باص 16 الحقيقية. مواقع الباصات عالخريطة محاكاة لحد ما يشتغل التتبع المباشر.',
    'm.partial': 'الخريطة بتعرض هلّق بس الطريق من قرنايل لبحمدون. باقي الطريق لكولا قريباً.',
    'm.offmap': '🚌 طلع الساعة {t} · لسا مش على الطريق المرسوم · بيوصل {stop} الساعة {t2}',
    'm.how1': 'دوّر على قرنايل بالخريطة (أو اكتبها تحت).',
    'm.how2': 'اضغط <b>رسم المسار</b> وبعدين اضغط على طول طريق الباص <b>من قرنايل إلى كولا</b>. قرّب الخريطة واضغط كتير عالمنعطفات.',
    'm.how3': 'اضغط <b>إضافة محطة</b>، اضغط على المسار مطرح المحطة، واكتب اسمها.',
    'm.how4': 'اضغط <b>نسخ كود المسار</b> والصقه بالملف <b>map.html</b> مكان السطر اللي بيبلش بـ <b>const SAVED_ROUTE</b>.',
    'm.search.ph': 'ابحث عن مكان، مثلاً بحمدون', 'm.go': 'اذهب',
    'm.draw': '✏️ رسم المسار', 'm.addstop': '📌 إضافة محطة', 'm.undo': '↩️ تراجع', 'm.clear': '🗑 مسح الكل', 'm.copy': 'نسخ كود المسار',
    'm.info': '{p} نقطة مسار، {s} محطات، {k} كم',
    'm.noroute.t': 'ما في مسار بعد.', 'm.noroute.s': 'افتح تبويب <b>الإعداد</b> وارسم المسار أولاً.',
    'm.nostops.t': 'ما في محطات بعد.', 'm.nostops.s': 'افتح تبويب <b>الإعداد</b> وأضف كم محطة.',
    'm.nomore.t': 'ما في باصات بعد اليوم', 'm.nomore.s': 'آخر باص إلى {dest} فات على {stop}.',
    'm.next': 'الباص الجاي إلى {dest}', 'm.now': 'واصل هلّق', 'm.min': '{n} دقيقة',
    'm.onroad': '🟢 عالطريق، على بعد {km} كم · بيوصل {stop} الساعة {t}',
    'm.notleft': '⏳ لسا ما طلع · بينطلق الساعة {t} · بيوصل {stop} الساعة {t2}',
    'm.bustip': 'باص {t} · إلى {dest}', 'm.demo.clock': 'عرض',
    'm.a.drawfirst': 'ارسم المسار وأضف المحطات أولاً.', 'm.a.noloc': 'خدمة الموقع مش متوفرة عهالجهاز.',
    'm.a.locfail': 'ما قدرنا نحدد موقعك.', 'm.a.routefirst': 'ارسم المسار أولاً.',
    'm.prompt.stop': 'اسم المحطة؟', 'm.confirm.clear': 'بدك تمسح المسار كله وكل المحطات؟',
    'm.copied': 'تم النسخ! هلّق الصقه بالملف map.html مكان السطر اللي بيبلش بـ const SAVED_ROUTE.',
    'm.copy.manual': 'حدّد النص بالمربع تحت وانسخه يدوياً.',
    'm.nf': 'ما انلقى. جرّب إملاء تاني.', 'm.sfail': 'فشل البحث. تأكّد من الإنترنت.'
  };

  var fr = {
    'lang.name': 'Français', 'lang.label': 'Langue',
    'l.tagline': 'Sachez exactement quand votre bus arrive',
    'l.notcfg': 'La connexion n’est pas encore configurée. Ouvrez <b>firebase-config.js</b> et collez vos paramètres Firebase.',
    'l.signin': 'Se connecter',
    'l.google': 'Continuer avec Google',
    'l.name': 'Nom complet', 'l.name.ph': 'Votre nom complet',
    'l.username': 'Nom d’utilisateur', 'l.username.ph': 'ex. mike_16',
    'l.username.help': 'Nom d’utilisateur : de 3 à 20 lettres (a-z), chiffres ou _, commençant par une lettre.',
    'l.wait': 'Veuillez patienter…',
    'l.other': 'Utiliser un autre compte',
    'l.u.title': 'Choisissez un nom d’utilisateur', 'l.u.sub': 'C’est ainsi que vous apparaîtrez dans Bus 16.',
    'l.si.title': 'Connectez-vous pour jouer', 'l.si.sub': 'Bus 16 fonctionne sans compte. Il n’en faut un que pour jouer et gagner des Bus Points.', 'l.later': 'Pas maintenant',
    'l.continue': 'Continuer', 'l.saving': 'Enregistrement…',
    'l.err.name': 'Saisissez votre nom complet.',
    'l.err.taken': 'Ce nom d’utilisateur est déjà pris. Essayez-en un autre.', 'l.err.taken2': 'Ce nom d’utilisateur vient d’être pris. Essayez-en un autre.',
    'l.err.load': 'Nous n’avons pas pu charger votre compte.', 'l.err.reload': 'Rechargez la page et réessayez.',
    'e.perm': 'La base de données n’est pas encore prête (Firebase > Realtime Database > Rules).',
    'e.net': 'Pas de connexion. Vérifiez votre internet puis réessayez.',
    'e.popup': 'Votre navigateur a bloqué la fenêtre Google. Autorisez les pop-ups pour ce site puis réessayez.',
    'e.exists': 'Cet e-mail est déjà enregistré avec une autre méthode de connexion.',
    'e.disabled': 'Ce compte a été désactivé.',
    'e.notallowed': 'Cette méthode de connexion n’est pas encore activée dans Firebase (Authentication > Sign-in method).',
    'e.domain': 'L’adresse de ce site n’est pas encore autorisée dans Firebase (Authentication > Settings > Authorized domains).',
    'e.generic': 'Une erreur s’est produite. Veuillez réessayer.',
    'g.fail': 'Impossible de joindre le service de connexion.\nVérifiez votre connexion et rechargez la page.',
    'p.doc': 'Complétez votre profil · Bus 16',
    'p.back': 'Retour', 'p.title': 'Complétez votre profil',
    'p.lead': 'Tout est facultatif. Cela nous aide à personnaliser votre expérience Bus 16.',
    'p.photo': 'Photo de profil', 'p.optional': 'Facultatif', 'p.add': 'Ajouter une photo', 'p.change': 'Changer la photo', 'p.remove': 'Supprimer',
    'p.dob': 'Date de naissance',
    'p.country': 'Pays', 'p.lebanon': 'Liban', 'p.other': 'Autre pays',
    'p.countryname': 'Nom du pays', 'p.countryname.ph': 'Votre pays',
    'p.district': 'District', 'p.district.sel': 'Choisissez votre district',
    'p.districttxt': 'District / région', 'p.districttxt.ph': 'Votre district ou région',
    'p.city': 'Ville / village', 'p.city.ph': 'ex. Kornayel',
    'p.phone': 'Numéro de téléphone', 'p.phone.ph': '03 123 456',
    'p.phone.help': 'Facultatif. Hors du Liban, commencez par + et l’indicatif de votre pays.',
    'p.save': 'Enregistrer le profil', 'p.saving': 'Enregistrement…', 'p.saved': 'Enregistré.',
    'p.err.photo': 'Nous n’avons pas pu utiliser cette image. Essayez un JPG ou un PNG.',
    'p.err.dob': 'Saisissez votre date de naissance (13 ans minimum).', 'p.err.country': 'Saisissez votre pays.',
    'p.err.districttxt': 'Saisissez votre district ou région.', 'p.err.district': 'Choisissez votre district.',
    'p.err.city': 'Saisissez votre ville ou village.', 'p.err.phone': 'Saisissez un numéro de téléphone valide, par exemple 03 123 456.',
    'p.err.perm': 'Enregistrement impossible. Les règles de la base de données ne sont peut-être pas encore publiées.',
    'h.doc': 'Bus 16', 'h.brand': 'Bus 16', 'h.beta': 'Version démo',
    'h.account': 'Mon compte', 'h.cp': 'Complétez votre profil', 'h.cp.sub': 'Pour personnaliser votre expérience',
    'h.ad': 'Pub', 'h.ad.aria': 'Commerces sur la ligne : offres',
    'h.breaking': 'Alerte', 'h.news.aria': 'Dernières infos sur la ligne',
    'h.game': 'Jeu 16', 'h.game.sub': 'Cumulez et gagnez', 'h.game.aria': 'Jeu 16 : tous les jeux',
    'h.bp.aria': 'Points Bus : {n} BP. Ouvrir', 'h.bp.title': 'Points Bus', 'h.bp.bal': 'Votre solde', 'h.bp.lead': 'Les BP sont vos points Bus 16. Tournez la roue du jour dans Jeu 16 pour en gagner. D’autres façons d’en gagner et d’en dépenser arrivent bientôt.', 'h.bp.go': 'Aller à la roue du jour',
    'h.where': 'Il est où\u00a0?', 'h.where.aria': 'Où est le bus ? Ouvrir la carte',
    'h.spin.label': 'Roue du jour', 'h.spin.aria': 'Roue du jour : tournez la roue pour gagner des Points Bus', 'sp.pull': 'Tirez le frein à main pour arrêter la roue', 'sp.brake': 'Tirez le frein à main', 'sp.brake.aria': 'Frein à main. Appuyez ou glissez vers le haut pour arrêter la roue', 'sp.try': 'Réessayer', 'sp.try.msg': 'Pas de prix cette fois. Relancez, c’est gratuit.', 'sp.again': 'Relancer', 'sp.won': 'Vous gagnez', 'sp.collect': 'Récupérer', 'sp.next': 'Prochain tour dans {t}', 'sp.back': 'Revenez demain', 'sp.back.lead': 'La roue se remet à zéro chaque jour à minuit, heure de Beyrouth.', 'sp.err': 'Impossible d’enregistrer votre tour. Vérifiez la connexion et réessayez.', 'sp.sound': 'Son', 'sp.close': 'Fermer', 'sp.wheel.aria': 'Roue des prix sur le pneu avant du bus',
    'h.spin.sub': 'Gagnez jusqu’à 100 BP', 'rc.title': 'Course du 16', 'rc.close': 'Retour', 'rc.sound': 'Son', 'rc.lead': 'Une minute, jusqu’à quatre bus. Soyez en tête quand le chrono tombe à zéro.', 'rc.how.title': 'Comment jouer', 'rc.how1': 'VITE (rouge) : martelez votre pédale d’accélérateur. Plus vous tapez, plus vous allez vite.', 'rc.how2': 'LENT (bleu) : chaque pédale devient un frein. Freinez les autres bus, souvent le leader. Chaque appui retire 1 km/h.', 'rc.how3': 'Surveillez l’alerte une demi-seconde avant chaque changement. Freiner votre propre bus vous ralentit.', 'rc.practice': 'Entraînement', 'rc.practice.sub': 'Gratuit. Contre des chauffeurs ordinateur habiles. Aucun BP en jeu.', 'rc.bots': 'Adversaires', 'rc.n2': '1 bot', 'rc.n3': '2 bots', 'rc.n4': '3 bots', 'rc.lvl': 'Chauffeurs', 'rc.easy': 'Facile', 'rc.pro': 'Pro', 'rc.legend': 'Légende', 'rc.start': 'Démarrer', 'rc.pvp': 'Jouer pour des BP', 'rc.pvp.sub': 'Le gagnant remporte toute la cagnotte.', 'rc.mode2': '1 v 1', 'rc.mode3': '1 v 1 v 1', 'rc.mode4': '1 v 1 v 1 v 1', 'rc.entry': 'Entrée {n}', 'rc.win': 'Gagnez {n}', 'rc.play': 'Jouer', 'rc.locked.guest': 'Connectez-vous pour jouer pour des BP.', 'rc.locked.soon': 'Le PvP en ligne ouvre bientôt. L’entraînement est ouvert à tous.', 'rc.need': 'Il faut {n} pour entrer. Tournez la roue du jour pour en gagner.', 'rc.test': 'Mode test : les autres joueurs sont simulés et les BP restent sur ce téléphone.', 'rc.you': 'Vous', 'rc.waiting': 'En attente d’un joueur…', 'rc.search': 'Recherche de joueurs…', 'rc.found': 'Adversaires trouvés !', 'rc.cancel': 'Annuler', 'rc.entryPaid': 'Entrée payée : −{n}', 'rc.bot1': 'Abou Ali', 'rc.bot2': 'Hajj Nabil', 'rc.bot3': 'Abou Charbel', 'rc.startline': 'DÉPART', 'rc.gas': 'GAZ', 'rc.brake': 'FREIN', 'rc.warn.fast': 'VITE dans un instant !', 'rc.warn.slow': 'LENT dans un instant !', 'rc.sim': 'simulé', 'rc.pos': 'Position', 'rc.kmh': 'km/h', 'rc.quit': 'Quitter la course ?', 'rc.quit.yes': 'Quitter', 'rc.quit.no': 'Continuer', 'rc.quit.pvp': 'Si vous partez maintenant, vous perdez vos {n} d’entrée.', 'rc.quit.free': 'Votre course d’entraînement s’arrêtera.', 'rc.fast': 'VITE !', 'rc.slow': 'LENT !', 'rc.fast.hint': 'Tapez VOTRE pédale !', 'rc.slow.hint': 'Freinez LEURS pédales !', 'rc.time': 'Temps !', 'rc.won': 'Vous avez gagné !', 'rc.p1': '1er', 'rc.p2': '2e', 'rc.p3': '3e', 'rc.p4': '4e', 'rc.place': 'Place {p} sur {n}', 'rc.km': 'km', 'rc.prize': 'Gain', 'rc.lost': 'Vous avez perdu {n}', 'rc.kept': 'Entraînement : aucun BP en jeu', 'rc.tps': 'taps/s', 'rc.top': 'vitesse max', 'rc.hits': 'bons coups', 'rc.again': 'Rejouer', 'rc.menu': 'Menu', 'gm.race.sub': '1 minute · gagnez des BP', 'rn.title': 'Trajet du 16', 'gm.run.sub': 'Conduisez la ligne · passez le temps', 'rn.lead': 'Conduisez un bus 16 sur la route, prenez des passagers et gagnez les vrais tarifs. Fait pour passer le temps dans le bus.', 'rn.how1': 'Changez de voie (3 voies) en balayant à gauche ou à droite sur la route. Les flèches du clavier marchent sur ordinateur.', 'rn.how2': 'Maintenez la pédale FREIN pour ralentir, relâchez pour réaccélérer. Un appui court ralentit un peu, gardez appuyé pour vous arrêter complètement.', 'rn.how3': 'À un arrêt à droite, arrêtez-vous complètement. Les passagers descendent quand ils le demandent (le voyant ARRÊT s’allume), puis d’autres montent. Vous êtes payé à la descente : de 100k à 300k LBP, plus le trajet est long plus c’est payé.', 'rn.how4': 'Attention aux voitures arrêtées ou lentes, barrières, nids-de-poule, ralentisseurs, gasoil sur la route, verglas, piétons et feux rouges. Une collision met fin à la course. Plus vous roulez, plus c’est rapide et chargé.', 'rn.start': 'Démarrer', 'rn.best': 'Record', 'rn.km': 'km', 'rn.kmh': 'km/h', 'rn.lbp': 'LBP', 'rn.fares': 'Recette', 'rn.left': 'Gauche', 'rn.right': 'Droite', 'rn.brake': 'MAINTENIR POUR FREINER', 'rn.quit': 'Terminer la course ?', 'rn.quit.body': 'La course s’arrête ici.', 'rn.quit.yes': 'Terminer', 'rn.quit.no': 'Continuer', 'rn.ready': 'Prêt…', 'rn.go': 'GO !', 'rn.tip': 'Balayez pour changer de voie · maintenez la pédale pour freiner', 'rn.warn.ice': 'VERGLAS · pas de direction, freins faibles', 'rn.warn.bump': 'RALENTISSEUR · freinez avant !', 'rn.warn.zebra': 'PASSAGE PIÉTONS', 'rn.warn.light': 'FEU TRICOLORE', 'rn.warn.stop': 'ARRÊT DE BUS · voie de droite, gardez le frein jusqu’à l’arrêt', 'rn.onice': 'Sur le verglas : pas de direction', 'rn.pothole': 'Nid-de-poule !', 'rn.bump': 'Gros choc !', 'rn.missed1': 'Passagers ratés', 'rn.r.car': 'Vous avez heurté une voiture arrêtée.', 'rn.r.barrier': 'Vous avez heurté une barrière.', 'rn.r.pedestrian': 'Vous avez heurté un piéton.', 'rn.r.light': 'Vous avez grillé un feu rouge.', 'rn.drop': 'Déposés', 'rn.m': 'M', 'rn.k': 'k', 'rn.total': 'Total gagné', 'rn.newbestkm': 'Nouveau record', 'rn.bestscore': 'Meilleur score', 'rn.req': 'Un passager veut descendre · arrêtez-vous au prochain arrêt', 'rn.lamp': 'ARRÊT', 'rn.slip': 'Ça glisse !', 'rn.r.diesel': 'Vous avez glissé sur du gasoil.', 'rn.warn.diesel': 'GASOIL SUR LA ROUTE · ralentissez ou changez de voie !', 'rn.swipe': 'Balayez', 'rn.r.bump': 'Vous avez passé le ralentisseur trop vite.', 'rn.over': 'Course terminée', 'rn.ended': 'Course arrêtée', 'rn.newbest': 'Nouveau record', 'rn.dist': 'Distance', 'rn.pax': 'Passagers', 'rn.missed': 'Arrêts ratés', 'rn.top': 'Vitesse max', 'rn.again': 'Reconduire', 'rn.bp.test': 'Mode test : 1 BP par 400 m et par passager déposé, jusqu’à {n} BP par jour, gardés sur ce téléphone.', 'rn.bp.soon': 'Les records sont gardés sur ce téléphone. Les gains de BP pour ce jeu ouvrent avec le mode en ligne.', 'rn.bp.got': '+{n} BP', 'rn.bp.cap': 'Limite de {n} BP par jour atteinte', 'gm.lead': 'Tous les jeux Bus 16 au même endroit. Jouez et cumulez des Points Bus.', 'gm.sub': 'Tournez pour des BP gratuits', 'gm.go': 'Tourner', 'u.h': 'h', 'u.m': 'min', 'u.s': 's', 'gm.wait': 'Fait aujourd’hui', 'gm.more': 'D’autres jeux arrivent bientôt.',
    'h.under.aria': 'Prochain bus',
    'h.cardA.aria': 'Horaires du bus de Kornayel à Bhamdoun', 'h.cardB.aria': 'Horaires du bus de Bhamdoun à Kornayel',
    'h.next': 'Prochain bus dans',
    'h.price': 'Tarifs', 'h.price.from': 'À partir de {p} LBP',
    'h.shops': 'Commerces sur la ligne', 'h.village': 'Notre village', 'h.nav.aria': 'Sections', 'h.close': 'Fermer',
    'h.demo.offer': 'Offre d’exemple pour expliquer l’idée.', 'h.allshops': 'Tous les commerces de la ligne',
    'h.shops.lead': 'Les commerces sur le trajet du bus 16, de Kornayel à Bhamdoun.',
    'h.shops.join': 'Vous avez un commerce sur la ligne ? Bientôt, vous pourrez nous rejoindre et apparaître sur l’écran du bus.',
    'h.news.title': 'Infos de la ligne', 'h.news.lead': 'Les infos de la route par les conducteurs du bus 16.',
    'h.news.soon': 'Bientôt : les conducteurs enverront les infos depuis l’application et elles apparaîtront ici instantanément.',
    'h.ago.min': 'il y a {n} min', 'h.ago.hr': 'il y a {n} h',
    'h.soon': 'Bientôt',
    'h.g1': 'Cumulez des points à chaque trajet en bus.', 'h.g2': 'Échangez vos points contre un trajet gratuit.', 'h.g3': 'Le jeu est en préparation.',
    'h.v.count': '{n} villages', 'h.v.search': 'Rechercher votre village', 'h.v.empty': 'D’autres villages arrivent bientôt',
    'h.v.info': 'Les infos et événements de {name} arrivent bientôt.', 'h.v.back': 'Retour aux villages',
    'h.starts': 'Départ {t}', 'h.tomorrow': 'demain', 'h.then': 'puis {t}',
    'h.times.lead': 'Horaires de départ du bus 16. Les prochains sont en jaune.',
    'h.times.note': 'Horaires d’exemple pour expliquer l’idée. Ils seront remplacés par les vrais horaires après discussion avec le responsable des bus.',
    'h.price.lead': 'Le tarif dépend de l’endroit où vous descendez.', 'h.price.note': 'Les prix sont en livres libanaises (LBP).', 'h.cur': 'LBP',
    'h.service': 'Service',
    'h.me': 'Mon compte', 'pay.unknown': 'Cet article n’est pas disponible.', 'pay.signin': 'Connectez-vous pour continuer.', 'pay.store_only': 'Cet achat n’est possible que dans l’application Bus 16.', 'pay.use_web': 'Les offres professionnelles se gèrent sur notre site web.', 'pay.disabled': 'Les paiements ne sont pas encore ouverts.', 'pay.unavailable': 'Les achats ne sont pas disponibles pour le moment. Réessayez plus tard.', 'pay.cancelled': 'Achat annulé.', 'pay.failed': 'Un problème est survenu lors du paiement. Réessayez.', 'pay.ok': 'Merci ! Votre achat est actif.', 'pay.restore': 'Restaurer les achats', 'dev.title': 'Mode développeur', 'dev.lead': 'Vous testez sans connexion. Les points et la roue du jour sont enregistrés uniquement sur ce téléphone, pas dans la base de données.', 'dev.reset': 'Réinitialiser la roue du jour (tourner à nouveau)', 'dev.zero': 'Remettre mes points à 0', 'dev.off': 'Tester la vraie application (avec connexion Google)', 'dev.on': 'Mode développeur : tourner la roue sans connexion', 'h.guest.lead': 'Connectez-vous avec Google et choisissez un nom d’utilisateur pour tourner la roue du jour et gagner des Bus Points. Tout le reste fonctionne sans compte.', 'h.bp.guest': 'Les BP sont vos points Bus 16. Connectez-vous pour commencer à en gagner avec la roue du jour.', 'h.edit': 'Modifier le profil', 'h.signout': 'Se déconnecter',
    'place.kornayel': 'Kornayel', 'place.bhamdoun': 'Bhamdoun', 'place.kola': 'Kola',
    'm.doc': 'Carte · Bus 16', 'm.back': 'Retour',
    'm.rider': 'Passager', 'm.setup': 'Configuration',
    'm.toKola': 'Vers Kola', 'm.toKorn': 'Vers Kornayel',
    'm.iam': 'Je suis à', 'm.myloc': '📍 Ma position', 'm.nostopsopt': 'Aucun arrêt pour l’instant',
    'm.demo': 'Mode démo', 'm.demo.desc': '(accélère le temps pour montrer les bus en mouvement)',
    'm.startat': 'Début à', 'm.speed': 'Vitesse',
    'm.sample': 'Les horaires sont les vrais départs du Bus 16. Les positions sur la carte sont une simulation en attendant le GPS en direct.',
    'm.partial': 'Pour l’instant, la carte ne montre que la route de Kornayel à Bhamdoun. La suite jusqu’à Kola arrive bientôt.',
    'm.offmap': '🚌 Parti à {t} · pas encore sur la route tracée · arrive à {stop} à {t2}',
    'm.how1': 'Trouvez Kornayel sur la carte (ou tapez-le ci-dessous).',
    'm.how2': 'Touchez <b>Tracer le trajet</b>, puis cliquez le long de la route du bus <b>de Kornayel à Kola</b>. Zoomez et cliquez souvent dans les virages.',
    'm.how3': 'Touchez <b>Ajouter un arrêt</b>, cliquez sur le trajet à l’endroit de l’arrêt et tapez son nom.',
    'm.how4': 'Touchez <b>Copier le code du trajet</b> et collez-le dans <b>map.html</b>, à la place de la ligne qui commence par <b>const SAVED_ROUTE</b>.',
    'm.search.ph': 'Chercher un lieu, ex. Bhamdoun', 'm.go': 'OK',
    'm.draw': '✏️ Tracer le trajet', 'm.addstop': '📌 Ajouter un arrêt', 'm.undo': '↩️ Annuler', 'm.clear': '🗑 Tout effacer', 'm.copy': 'Copier le code du trajet',
    'm.info': '{p} points de trajet, {s} arrêts, {k} km',
    'm.noroute.t': 'Pas encore de trajet.', 'm.noroute.s': 'Ouvrez l’onglet <b>Configuration</b> et tracez d’abord le trajet.',
    'm.nostops.t': 'Pas encore d’arrêts.', 'm.nostops.s': 'Ouvrez l’onglet <b>Configuration</b> et ajoutez quelques arrêts.',
    'm.nomore.t': 'Plus de bus aujourd’hui', 'm.nomore.s': 'Le dernier bus vers {dest} est déjà passé à {stop}.',
    'm.next': 'Prochain bus vers {dest}', 'm.now': 'Arrive maintenant', 'm.min': '{n} min',
    'm.onroad': '🟢 En route, à {km} km · arrive à {stop} à {t}',
    'm.notleft': '⏳ Pas encore parti · départ à {t} · arrive à {stop} à {t2}',
    'm.bustip': 'Bus {t} · vers {dest}', 'm.demo.clock': 'DÉMO',
    'm.a.drawfirst': 'Tracez d’abord le trajet et ajoutez des arrêts.', 'm.a.noloc': 'La localisation n’est pas disponible sur cet appareil.',
    'm.a.locfail': 'Impossible d’obtenir votre position.', 'm.a.routefirst': 'Tracez d’abord le trajet.',
    'm.prompt.stop': 'Nom de l’arrêt ?', 'm.confirm.clear': 'Supprimer tout le trajet et tous les arrêts ?',
    'm.copied': 'Copié ! Collez-le maintenant dans map.html, à la place de la ligne qui commence par const SAVED_ROUTE.',
    'm.copy.manual': 'Sélectionnez le texte dans la case ci-dessous et copiez-le manuellement.',
    'm.nf': 'Introuvable. Essayez une autre orthographe.', 'm.sfail': 'La recherche a échoué. Vérifiez votre internet.'
  };

  var D = { en: en, ar: ar, fr: fr };
  /* ---------- remembered choice ---------- */
  function readStored() {
    var v = null;
    try { v = localStorage.getItem(KEY); } catch (e) {}
    if (LANGS.indexOf(v) < 0) { var m = /(?:^|;\s*)bus16_lang=(en|ar|fr)/.exec(document.cookie || ''); v = m ? m[1] : null; }
    return LANGS.indexOf(v) >= 0 ? v : null;
  }
  var chosen = readStored();
  var lang = chosen || 'en';
  var root = document.documentElement;
  function setDir() { root.setAttribute('lang', lang); root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr'); }
  setDir();

  function t(k, v) {
    var s = D[lang] && D[lang][k];
    if (s == null) s = en[k];
    if (s == null) return k;
    if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; });
    return s;
  }

  function apply(scope) {
    scope = scope || document;
    var q = function (attr, fn) {
      var list = scope.querySelectorAll('[' + attr + ']');
      for (var i = 0; i < list.length; i++) fn(list[i], t(list[i].getAttribute(attr)));
    };
    q('data-i18n', function (e, s) { e.textContent = s; });
    q('data-i18n-html', function (e, s) { e.innerHTML = s; });
    q('data-i18n-ph', function (e, s) { e.setAttribute('placeholder', s); });
    q('data-i18n-aria', function (e, s) { e.setAttribute('aria-label', s); });
    q('data-i18n-title', function (e, s) { e.setAttribute('title', s); });
    var tt = document.querySelector('title[data-i18n-doc]');
    if (tt) document.title = t(tt.getAttribute('data-i18n-doc'));
  }

  function set(l) {
    if (LANGS.indexOf(l) < 0) return;
    lang = chosen = l;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    try { document.cookie = 'bus16_lang=' + l + '; max-age=31536000; path=/; SameSite=Lax'; } catch (e) {}
    setDir();
    apply(document);
    try { window.dispatchEvent(new CustomEvent('bus16:lang', { detail: l })); } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', function () { apply(document); });

  window.I18N = {
    LANGS: LANGS, D: D, t: t, apply: apply, set: set,
    get lang() { return lang; },
    get chosen() { return !!chosen; },
    get rtl() { return lang === 'ar'; },
    place: function (k) { return t('place.' + k); },
    // "Kornayel → Bhamdoun" (and "قرنايل ← بحمدون" in Arabic, where the arrow points the other way)
    route: function (a, b) { return t('place.' + a) + (lang === 'ar' ? ' ← ' : ' → ') + t('place.' + b); },
    num: function (n) { return Number(n).toLocaleString('en-US'); },
    // pick the right text from { ar:'..', en:'..', fr:'..' }
    pick: function (o) { return o == null ? '' : (typeof o === 'string' ? o : (o[lang] != null ? o[lang] : o.en)); }
  };
})();
