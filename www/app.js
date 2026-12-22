const DB_NAME = 'DailyBoxAppDB';
const DB_VERSION = 3;
let db;
let currentLang = 'fa';
let currentView = 'view-home';
let currentBoxId = null;
let editingTaskId = null;
let editingTplTask = null;
let catPickerMode = 'none'; // 'none' | 'categories' | 'tasks'
let catPickerSelectedCatId = null;
let rollingTasksEnabled = false;
let currentStatsPeriod = 'week';
let pendingRestoreData = null;
let pendingConfirmAction = null;
let isSubmitting = false;
let toastTimer = null;

let editingNoteId = null;
let editorNoteCatId = null;
let pendingNoteCatId = null;
let noteEditorReadOnly = false;
let noteEditorInitialState = { title: '', text: '', categoryId: null };
let pendingCancelAction = null;
const NOTE_DRAFT_KEY = 'nox_note_draft';
let notesSearchOpen = false;
let notesSearchQuery = '';
let activeNoteCatFilter = null;

let openedCategoryId = null;

let selectedOnboardingLang = 'fa';
let selectedOnboardingTheme = 'dark';
let spotlightPhase = null;
let lastCardPosition = 'pos-top';
let liftedState = null;

let guideDemoSwitchOn = false;
let firstBoxHintSeen = false;

const MIN_SPLASH_MS = 1300;
const MAX_SPLASH_MS = 2600;
let videoPlayStartedAt = null;
let appReady = false;
let splashHidden = false;
let splashHideTimer = null;

function forceDismissSplash() {
  if (splashHidden) return;
  splashHidden = true;
  clearTimeout(splashHideTimer);
  const overlay = document.getElementById('splash-overlay');
  if (!overlay) return;
  const vid = document.getElementById('splash-video');
  overlay.classList.add('hide');
  setTimeout(() => {
    if (vid) {
      try { vid.pause(); } catch {}
      vid.removeAttribute('src');
      vid.load();
    }
    overlay.remove();
  }, 340);
}

// تایمر اطمینان مطلق: تحت هیچ شرایطی صفحه لودینگ بیشتر از ۲.۶ ثانیه باز نمی‌ماند
setTimeout(forceDismissSplash, MAX_SPLASH_MS);

const I18N = {
  fa: {
    offlineFooter: 'آفلاین و سبک',
    next: 'بعدی',
    skip: 'رد کردن',
    done: 'تمام',
    back: 'بازگشت',
    save: 'ذخیره',
    edit: 'ویرایش',
    cancel: 'لغو',
    create: 'ساخت',
    close: 'بستن',
    confirm: 'تایید',
    yesDelete: 'بله، پاک کن',
    no: 'نه',
    nope: 'خیر',
    optional: 'اختیاری',
    optionalSection: 'بخش اختیاری',
    safePractice: 'تمرین امن',
    all: 'همه',

    langTitle: 'زبان برنامه رو انتخاب کن',
    langSub: 'بعداً از بخش تنظیمات هر وقت خواستی عوضش کن.',
    welcomeTitle: 'به NOX خوش اومدی',
    welcomeSub: 'ساده، آفلاین و بدون حاشیه.',
    welcomeLine: 'روزت رو به بازه‌های مشخص تقسیم کن و فقط روی همین الان تمرکز کن.',
    welcomeMuted: '',
    themeTitle: 'تم برنامه رو انتخاب کن',
    themeSub: 'بعداً از منوی تنظیمات هر وقت خواستی عوضش کن.',
    themeDark: 'تاریک',
    themeDarkDesc: 'پس‌زمینه تیره و کم‌فشار برای چشم',
    themeLight: 'روشن',
    themeLightDesc: 'فضای روشن، ساده و تمیز',
    aboutTitle: 'NOX چیه؟',
    aboutSub: 'یک فضای جمع‌وجور برای کارهای روزانه و یادداشت‌های سریع.',
    aboutLine: 'روزت به سه بازه ۹ تا ۱۵، ۱۵ تا ۲۱ و ۲۱ تا ۰۰ تقسیم می‌شه تا فقط روی همین الان تصمیم بگیری.',
    aboutMuted: 'یادداشت‌ها، دسته‌بندی و آمار هم همه‌جا در دسترس‌اند؛ ساده، اختیاری و بدون مزاحمت.',

    heroPhrases: [
      { title: 'روزت رو بساز', sub: 'سه بازه مشخص، برای یک روز متمرکز.' },
      { title: 'روزت رو ساده کن', sub: 'کمتر پراکنده شو، بیشتر پیش برو.' },
      { title: 'آروم پیش برو', sub: 'لازم نیست همه‌چیز رو یک‌جا انجام بدی.' },
      { title: 'ذهنت رو آزاد کن', sub: 'برنامه‌هات رو مشخص کن و با خیال راحت پیش برو.' },
      { title: 'با هدف شروع کن', sub: 'بدون عجله، بدون فشار، فقط با تمرکز.' },
      { title: 'روی امروز تمرکز کن', sub: 'فقط سه بازه تا یک روز هدفمند.' }
    ],

    box1Title: 'باکس اول',
    box1Time: '۰۹:۰۰ تا ۱۵:۰۰',
    box2Title: 'باکس دوم',
    box2Time: '۱۵:۰۰ تا ۲۱:۰۰',
    box3Title: 'باکس سوم',
    box3Time: '۲۱:۰۰ تا ۰۰:۰۰',
    boxEnded: 'زمان بازه تموم شده',
    boxNotYet: 'هنوز وقت این بازه نرسیده',
    boxEmptyLocked: ' و تسکی براش ثبت نشده.',
    boxEmptyOpen: 'هنوز تسکی برای این بازه ننوشتی.<br>از دکمه «نوشتن تسک» پایین اضافه کن.',

    writeTask: 'نوشتن تسک',
    pickFromCat: 'انتخاب از دسته‌بندی',
    writeNew: 'نوشتن جدید',
    selectCat: 'انتخاب دسته‌بندی',
    selectTask: 'انتخاب تسک',
    taskNamePlaceholder: 'اسم تسک...',
    submitTask: 'ثبت تسک',
    firstBoxHintText: 'تسک‌هایی که همین‌جا می‌نویسی فقط برای امروزن و فردا پاک می‌شن. اگه می‌خوای آمار و سابقه‌ش برات بمونه، از «دسته‌بندی» انتخابش کن.',
    gotIt: 'متوجه شدم',
    noCatsForPick: 'هنوز دسته‌بندی‌ای نساختی. از منو وارد «دسته‌بندی‌ها» شو و بساز.',
    noTasksInCatForPick: 'هنوز تسکی تو این دسته‌بندی ننوشتی.',
    addToToday: '+ اضافه به امروز',
    toastTaskAddedToday: 'به امروز اضافه شد',
    editTaskTitle: 'ویرایش تسک',
    editTaskSub: 'نام جدید تسک رو بنویس.',
    toastTaskEdited: 'ویرایش شد',
    deleteTaskTitle: 'حذف تسک',
    deleteTaskDesc: 'مطمئنی می‌خوای این تسک رو پاک کنی؟',
    toastTaskDeleted: 'حذف شد',

    navHome: 'خانه',
    navNotes: 'یادداشت‌ها',
    newNoteBtn: 'یادداشت جدید',
    searchNotesPlaceholder: 'جستجو در موضوع یا متن یادداشت‌ها...',
    noNotesYet: 'هنوز یادداشتی نداری.<br>از دکمه پایین اولین یادداشتت رو بساز.',
    noNotesFound: 'یادداشتی با این فیلتر یا عبارت پیدا نشد.',
    untitledNote: 'بدون موضوع',
    noteTitlePlaceholder: 'موضوع یادداشت...',
    noteBodyPlaceholder: 'متن یادداشتت رو اینجا بنویس...',
    catOptional: 'دسته (اختیاری)',
    noCat: 'بدون دسته',
    noteCatTitle: 'دسته یادداشت',
    noteCatSub: 'اختیاریه؛ می‌تونی بدون دسته نگهش داری.',
    newCatPlaceholder: 'اسم دسته جدید...',
    deleteNoteTitle: 'حذف یادداشت',
    deleteNoteDesc: 'مطمئنی می‌خوای این یادداشت رو پاک کنی؟',
    unsavedNoteTitle: 'ذخیره تغییرات؟',
    unsavedNoteDesc: 'تغییرات این یادداشت هنوز ذخیره نشده. می‌خوای ذخیره‌ش کنی؟',
    discardNoteAction: 'ذخیره نکن',
    toastNoteDeleted: 'حذف شد',
    copyNoteLabel: 'کپی یادداشت',
    toastNoteCopied: 'کپی شد',
    deleteCatTitle: 'حذف دسته',
    deleteCatDesc: (name) => `مطمئنی می‌خوای دسته‌بندی «${name}» رو پاک کنی؟`,
    deleteNoteCatDesc: (name) => `مطمئنی می‌خوای دسته‌ی «${name}» رو پاک کنی؟ فقط خودِ دسته حذف می‌شه و یادداشت‌های داخلش می‌رن تو «بدون دسته».`,
    deleteTaskCatDesc: (name) => `مطمئنی می‌خوای دسته‌بندی «${name}» رو پاک کنی؟ با حذف این دسته، سابقه و آمار عملکرد مربوط بهش هم از بخش آمار پاک می‌شه.`,
    toastCatDeleted: 'دسته حذف شد',

    menuTheme: 'انتخاب تم',
    menuCategories: 'دسته‌بندی‌ها',
    menuStats: 'آمار عملکرد',
    menuGuide: 'آموزش استفاده',
    menuSettings: 'تنظیمات',
    drawerFooter: 'NOX - کاملاً آفلاین و متن‌باز',

    newCatPagePlaceholder: 'اسم دسته‌بندی جدید...',
    noCatsYet: 'هنوز دسته‌بندی نساختی.',
    catTasksSub: 'تسک‌های آماده برای انتخاب سریع.',
    catDockPlaceholder: 'یه تسک برای این دسته بنویس...',
    catEmptySpace: 'هنوز تسکی تو این دسته نیست.<br>از کادر بالا اولین تسک رو بنویس.',
    catCountLabel: (n) => `${toFaNum(n)} تسک`,
    emptyLabel: 'خالی',
    deleteTplTaskTitle: 'حذف تسک از دسته',
    deleteTplTaskDesc: 'مطمئنی می‌خوای این تسک رو از لیست دسته‌بندی پاک کنی؟',
    toastTplTaskDeleted: 'حذف شد',

    statsSub: 'برای جزئیات روی هر ستون یا آمار بالا بزن.',
    periodWeek: 'هفتگی',
    periodMonth: 'ماهانه',
    periodYear: 'سالانه',
    totalTasks: 'کل تسک‌ها',
    completedTasks: 'انجام شده',
    overallEfficiency: 'بازدهی کل',
    noCatsForStats: 'هنوز دسته‌ای نساختی. هر وقت خواستی از بخش «دسته‌بندی‌ها» اضافه کن.',
    noTasksSlot: 'بدون تسک',
    slotStatFormat: (done, total, pct) => `${toFaNum(done)} از ${toFaNum(total)} (${toFaNum(pct)}٪)`,
    doneTasksSection: 'انجام‌شده‌ها',
    undoneTasksSection: 'انجام‌نشده‌ها',
    noItemsInSection: 'موردی ثبت نشده.',
    allCategoriesOverview: 'عملکرد دسته‌بندی‌ها',
    overviewWeekTitle: 'عملکرد این هفته',
    overviewMonthTitle: 'عملکرد این ماه',
    overviewYearTitle: 'عملکرد امسال',
    moreTaskDetails: 'جزئیات تسک‌ها',
    itemCountLabel: (n) => `${toFaNum(n)} تسک`,

    settingsSub: 'تنظیمات باکس‌ها، زبان و داده‌ها.',
    rollingTitle: 'رولینگ تسک',
    rollingDesc: 'انتقال تسک‌های انجام‌نشده به باکس بعدی',
    langLabel: 'زبان برنامه',
    accentLabel: 'رنگ اصلی برنامه',
    accentNames: { purple: 'بنفش', orange: 'نارنجی', blue: 'آبی', emerald: 'سبز', rose: 'سرخابی', gold: 'طلایی' },
    appearanceHeading: 'انتخاب تم و رنگ',
    appearanceSub: 'تم کلی برنامه و رنگ اصلی بخش‌های فعال را تنظیم کن.',
    appearancePreviewTag: 'پیش‌نمایش زنده',
    appearancePreviewTitle: 'باکس فعال روز',
    appearanceThemeLabel: 'تم کلی برنامه',
    appearanceBgLabel: 'پس‌زمینه',
    bgVar1Label: 'پس‌زمینه ۱',
    bgVar2Label: 'پس‌زمینه ۲',
    appearanceAccentLabel: 'رنگ اصلی (Accent)',
    themeDarkShort: 'کم‌فشار و عمیق برای چشم',
    themeLightShort: 'گرم، ساده و تمیز',
    dataMgmtLabel: 'مدیریت داده‌ها',
    backupBtn: 'بکاپ',
    restoreBtn: 'بازیابی',
    purgeBtn: 'پاکسازی',
    restoreTitle: 'بازیابی اطلاعات',
    restoreDesc: (t, n) => `این بکاپ شامل ${toFaNum(t)} تسک و ${toFaNum(n)} یادداشت است. اطلاعات فعلی با این فایل جایگزین می‌شه.`,
    restoreAction: 'بازیابی',
    toastBackupSaved: 'بکاپ ذخیره شد',
    toastBackupReady: 'بکاپ آماده شد',
    toastBackupFailed: 'ذخیره بکاپ انجام نشد',
    toastInvalidBackup: 'فایل انتخاب‌شده بکاپ معتبر NOX نیست',
    toastBackupReadError: 'خطا در خواندن فایل بکاپ',
    toastRestoreSuccess: 'بازیابی انجام شد',
    toastRestoreError: 'خطا در بازیابی اطلاعات',
    purgeTitle: 'پاکسازی کامل اطلاعات',
    purgeDesc: 'مطمئنی می‌خوای همه چیو پاک کنی؟ این کار به معنای حذف تمام تسک‌ها، یادداشت‌ها، دسته‌بندی‌ها و آمار ثبت‌شده توسط تو تو برنامه‌ست و قابل برگشت نیست.',
    toastPurged: 'پاکسازی انجام شد',

    guidePill: 'پرسش و پاسخ',
    guideSub: 'روی هر سوال بزن تا جوابش باز شه.',
    guideQa: [
      {
        q: 'فلسفه‌ی NOX چیه و چرا ساخته شد؟',
        a: `<p>بیشتر اپ‌های برنامه‌ریزی یه لیست بی‌پایان از کارهای کلِ هفته می‌ذارن جلوت. اول صبح با ذوق ۲۰ تا کار می‌نویسی، ولی شب که می‌بینی نصفش مونده، فقط شلوغیِ ذهن و حسِ عقب‌موندن می‌مونه.</p>
<p>NOX روی یه اصلِ ساده ساخته شده: <strong>تو فقط می‌تونی تو همین بازه‌ی الان عمل کنی.</strong> به‌جای لیست‌های کش‌دار، روزت به چند بازه‌ی محدود (باکس) تقسیم می‌شه تا فقط به همین چند ساعتِ جلوت فکر کنی.</p>
<p>هدف NOX این نیست که همه‌ش مفید باشی یا بهت بگه چطور زندگی کنی؛ چه بخوای پروژه بزنی، چه سه ساعت فیلم ببینی و بخوابی، قضاوتی در کار نیست. فقط می‌خواد <strong>آگاهانه انتخاب کنی</strong>، نه اینکه روزت همین‌طوری بگذره.</p>
<p>باکس‌های آینده قفلن تا الکی برای بعداً خیال‌پردازی و شلوغ‌کاری نکنی، و هر شب ساعت <strong>۰۲:۰۰ بامداد</strong> روزت ریست می‌شه تا بدهی و عذاب‌وجدان دیروز نیاد تو فردا.</p>
<p>اینجا نه خبری از اکانت و کلود و تبلیغه، نه استریک و امتیاز و شعارهای انگیزشیِ فیک — فقط یه ابزار ساکت، سبک و آفلاین که از سر راهت کنار می‌ره.</p>`
      },
      {
        q: 'باکس‌ها چطور کار می‌کنن؟ (الان، گذشته، آینده)',
        a: `<p>تو <strong>باکسِ فعال (الان)</strong> همه‌چیز بازه: می‌تونی تسک اضافه کنی، ویرایش کنی، تیک بزنی، حذف کنی یا پین کنی.</p>
<p>تو <strong>باکس‌های گذشته</strong> فقط تیک‌زدن و حذف بازه (اگه کاری رو یادت رفت تیک بزنی یا خواستی پاکش کنی)، ولی نمی‌تونی تسک جدید به گذشته اضافه کنی.</p>
<p><strong>باکس‌های آینده</strong> تا وقتی ساعتشون نرسیده کامل قفلن.</p>`
      },
      {
        q: 'فرق تسکِ سریع با دسته‌بندی چیه؟ آمار چطور ثبت می‌شه؟',
        a: `<p>تسک‌هایی که مستقیم داخل یه باکس می‌نویسی (بدون دسته)، <strong>فقط برای امروزن</strong> و ساعت ۰۲:۰۰ بامداد کامل پاک می‌شن و هیچ سابقه‌ای ازشون نمی‌مونه تا راحت هر خُرده‌کاری خواستی بنویسی.</p>
<p>ولی اگه تسک‌های ثابت و مهمت رو تو بخش <strong>دسته‌بندی‌ها</strong> ذخیره کنی و از اونجا انتخابشون کنی، بعد از ساعت ۲ شب آرشیو می‌شن و تعداد دفعات انجام‌شدن و انجام‌نشدنشون تو <strong>آمار عملکرد</strong> (هفتگی، ماهانه و سالانه) ثبت می‌شه.</p>`
      },
      {
        q: 'پین کردن، رولینگ تسک و حالت پیشرفته چیه؟',
        a: `<p><strong>پین در نوتیفیکیشن:</strong> روی هر تسک تو باکسِ فعال نگه دار تا تو نوار اعلان گوشی پین شه و جلوی چشمت بمونه.</p>
<p><strong>رولینگ تسک:</strong> اگه از تنظیمات روشنش کنی، تسک‌های تیک‌نخورده وقتی ساعتِ باکسِ بعدی شروع شه، خودکار منتقل می‌شن به باکس جدید.</p>
<p><strong>حالت پیشرفته:</strong> تو تنظیمات می‌تونی تعداد باکس‌ها (۱ تا ۶) و ساعت شروع و پایان هر کدوم رو خودت بچینی. بازه‌ی ۰۰:۰۰ تا ۰۲:۰۰ بامداد همیشه برای ریست روزانه رزرو می‌مونه.</p>`
      },
      {
        q: 'یادداشت‌ها چطور کار می‌کنن؟ اگه وسط نوشتن اپ رو ببندم چی می‌شه؟',
        a: `<p>یادداشت‌های ذخیره‌شده تو حالت <strong>فقط‌خواندنی</strong> باز می‌شن تا راحت بخونی و کیبورد الکی بالا نپره؛ هر وقت خواستی تغییرش بدی دکمه‌ی «ویرایش» بالا رو بزن.</p>
<p>اگه وسط ویرایش دستت بخوره و دکمه بازگشت بزنی ازت می‌پرسه ذخیره کنه یا نه. اگه هم کلاً اپ رو از بیخ ببندی، پیش‌نویسش حفظ می‌شه و دفعه بعد خودکار ذخیره می‌شه.</p>`
      },
      {
        q: 'اطلاعاتم کجا ذخیره می‌شه؟ چطور بکاپ بگیرم؟',
        a: `<p>همه‌چیز ۱۰۰٪ <strong>آفلاین و فقط روی گوشی خودت</strong> ذخیره می‌شه و هیچ دیتایی جایی فرستاده نمی‌شه.</p>
<p>هر وقت خواستی گوشی عوض کنی یا یه نسخه پشتیبان داشته باشی، از <strong>تنظیمات ← بکاپ</strong> یه فایل خروجی بگیر و بعداً با «بازیابی» دقیقاً همه‌چیز رو برگردون.</p>`
      }
    ],
    replayTourBtn: 'پخش دوباره تور راهنما',

    tour1Step: '۱ از ۵',
    tour1Title: 'باکس‌های روز و پین تسک',
    tour1Desc: 'اینجا خبری از لیست‌های انباشته‌شده دیروز نیست؛ هر روز با باکس‌های تازه شروع می‌شه تا فقط روی همین امروز تمرکز کنی. روی هر تسک نگه داری تو نوتیفیکیشن پین می‌شه.',
    tour2Step: '۲ از ۵',
    tour2Title: 'یادداشت‌ها؛ ساده و بی‌حاشیه',
    tour2Desc: 'هر فکر یا ایده بلندتری رو اینجا می‌نویسی. یادداشت‌های ذخیره‌شده تو حالت فقط‌خواندنی باز می‌شن تا راحت بخونیشون، و دسته و جستجو هم اختیاریه.',
    tour3Step: '۳ از ۵',
    tour3Title: 'این سه خط بالا منوی NOX است',
    tour3Desc: 'روش بزن تا منو باز شه.',
    tour3Wait: 'روی دکمه منو بزن...',
    tourCatStep: '۴ از ۵',
    tourCatTitle: 'دسته‌بندی؛ انتخاب سریع و ثبت آمار',
    tourCatDesc: 'کارهای تکراری و مهمت رو اینجا بچین تا هم تو باکس‌ها سریع انتخابشون کنی، هم آمار عملکردت ثبت شه.',
    tour5Step: '۵ از ۵',
    tour5Title: 'حالا برو به تنظیمات',
    tour5Desc: 'روی گزینه «تنظیمات» بزن تا بخش شخصی‌سازی باکس‌ها رو ببینی.',
    tour5Wait: 'روی «تنظیمات» بزن...',
    tour6Step: 'تنظیمات • رولینگ تسک',
    tour6Title: 'رولینگ تسک چیه؟',
    tour6Desc: 'اگه روشن باشه، تسک‌های تیک‌نخورده وقتی وقت باکس تموم شه خودکار می‌رن باکس بعدی تا از دست نرن.',
    tourLangStep: 'تنظیمات • زبان',
    tourLangTitle: 'زبان برنامه',
    tourLangDesc: 'اینجا هر وقت بخوای می‌تونی زبان کل برنامه رو بین فارسی و انگلیسی عوض کنی.',
    tourAdvStep: 'تنظیمات • حالت پیشرفته',
    tourAdvTitle: 'شخصی‌سازی باکس‌ها',
    tourAdvDesc: 'با روشن کردن «حالت پیشرفته» می‌تونی تعداد باکس‌ها (۱ تا ۶) و ساعت شروع و پایان هر کدوم رو خودت تنظیم کنی.',
    tour7Step: 'تنظیمات • اطلاعات',
    tour7Title: 'بکاپ و پاکسازی',
    tour7Desc: 'با «بکاپ» می‌تونی از اطلاعاتت فایل بگیری، با «بازیابی» برشون گردونی و با «پاکسازی» همه داده‌های ثبت‌شده رو صفر کنی.',
    pinTaskTitle: 'پین در نوتیفیکیشن',
    pinTaskDesc: 'این تسک در نوتیفیکیشن گوشی پین شود؟',
    unpinTaskTitle: 'حذف از پین',
    unpinTaskDesc: 'این تسک از نوتیفیکیشن برداشته شود؟',
    pinAction: 'پین کن',
    unpinAction: 'بردار',
    toastPinned: 'پین شد',
    toastUnpinned: 'از پین خارج شد',
    pinnedNotifTitle: 'تسک‌ها',
    advLabel: 'حالت پیشرفته',
    advTitle: 'حالت پیشرفته',
    advDesc: 'تنظیم تعداد و ساعت باکس‌ها',
    toastAdvOn: 'حالت پیشرفته فعال شد',
    toastAdvOff: 'حالت پیشرفته غیرفعال شد',
    advDisableTitle: 'خاموش کردن حالت پیشرفته',
    advDisableDesc: 'چیدمان و ساعت باکس‌ها برمی‌گرده به ۳ بازه‌ی پیش‌فرض (۰۹ تا ۱۵، ۱۵ تا ۲۱، ۲۱ تا ۰۰) و تسک‌های باکس‌های اضافی منتقل می‌شن به باکس فعال. مطمئنی؟',
    advDisableConfirm: 'بله، برگردون',
    boxConfigLbl: 'تنظیم باکس‌ها',
    boxConfigSub: 'تعداد (۱ تا ۶) و بازه غیرهمپوشان هر باکس را مشخص کن.',
    boxCountLbl: 'تعداد باکس‌ها',
    boxStartLbl: 'شروع',
    boxEndLbl: 'پایان',
    colorModeLbl: 'رنگ:',
    autoColorLbl: 'خودکار',
    manualColorLbl: 'دستی',
    defaultBtn: 'پیش‌فرض',
    boxSameTimeErr: (name) => `تو ${name} ساعت شروع و پایان یکیه.`,
    boxOrderErr: (name) => `تو ${name} ساعت پایان از شروع زودتره.`,
    boxSeqErr: (cur, prev) => `ترتیب ساعت‌ها درست نیست؛ ${cur} زودتر از ${prev} شروع می‌شه.`,
    boxOverlapErr: (cur, prev) => `${cur} با ${prev} تداخل داره؛ باید از پایان ${prev} به بعد شروع شه.`,
    boxResetZoneErr: 'بازه ۰۰:۰۰ تا ۰۲:۰۰ بامداد برای ریست روزانه رزرو است و نمی‌تواند در باکس‌ها باشد.',
    toastBoxSaved: 'تنظیمات باکس‌ها ذخیره شد',
    toastBoxReset: 'به حالت پیش‌فرض برگشت',
    dynamicBoxNames: ['باکس اول', 'باکس دوم', 'باکس سوم', 'باکس چهارم', 'باکس پنجم', 'باکس ششم']
  },
  en: {
    offlineFooter: 'Offline & Lightweight',
    next: 'Next',
    skip: 'Skip',
    done: 'Done',
    back: 'Back',
    save: 'Save',
    edit: 'Edit',
    cancel: 'Cancel',
    create: 'Create',
    close: 'Close',
    confirm: 'Confirm',
    yesDelete: 'Yes, delete',
    no: 'No',
    nope: 'No',
    optional: 'Optional',
    optionalSection: 'Optional',
    safePractice: 'Safe Sandbox',
    all: 'All',

    langTitle: 'Choose your language',
    langSub: 'You can switch it anytime later in Settings.',
    welcomeTitle: 'Welcome to NOX',
    welcomeSub: 'Simple, offline, and distraction-free.',
    welcomeLine: 'Split your day into clear blocks and focus only on right now.',
    welcomeMuted: '',
    themeTitle: 'Pick your theme',
    themeSub: 'You can change this anytime from the menu.',
    themeDark: 'Dark',
    themeDarkDesc: 'Low-glare dark canvas easy on your eyes',
    themeLight: 'Light',
    themeLightDesc: 'Clean, bright, and minimal space',
    aboutTitle: 'What is NOX?',
    aboutSub: 'A compact space for daily tasks and quick notes.',
    aboutLine: 'Your day is divided into 09–15, 15–21, and 21–00 so you only decide what matters right now.',
    aboutMuted: 'Notes, categories, and stats are right there when you need them — simple, optional, and out of the way.',

    heroPhrases: [
      { title: 'Build your day', sub: 'Three clear blocks for a focused day.' },
      { title: 'Keep it simple', sub: 'Less scattering, more steady progress.' },
      { title: 'Take it easy', sub: 'You do not have to do everything at once.' },
      { title: 'Clear your head', sub: 'Set your block and move without pressure.' },
      { title: 'Start with intent', sub: 'No rush, no noise — just focus.' },
      { title: 'Focus on now', sub: 'Just three windows for a purposeful day.' }
    ],

    box1Title: 'Box One',
    box1Time: '09:00 to 15:00',
    box2Title: 'Box Two',
    box2Time: '15:00 to 21:00',
    box3Title: 'Box Three',
    box3Time: '21:00 to 00:00',
    boxEnded: 'Window ended',
    boxNotYet: 'Not open yet',
    boxEmptyLocked: ' and no tasks were logged here.',
    boxEmptyOpen: 'No tasks in this window yet.<br>Tap "Write Task" below to add one.',

    writeTask: 'Write Task',
    pickFromCat: 'Pick from Category',
    writeNew: 'Write New',
    selectCat: 'Choose Category',
    selectTask: 'Choose Task',
    taskNamePlaceholder: 'Task name...',
    submitTask: 'Add Task',
    firstBoxHintText: 'Tasks written directly here are for today only and clear tomorrow. To keep stats and history, pick them from a category.',
    gotIt: 'Got it',
    noCatsForPick: 'No categories yet. Open "Categories" from the menu to create one.',
    noTasksInCatForPick: 'No tasks saved in this category yet.',
    addToToday: '+ Add to today',
    toastTaskAddedToday: 'Added to today',
    editTaskTitle: 'Edit Task',
    editTaskSub: 'Enter the updated task name.',
    toastTaskEdited: 'Updated',
    deleteTaskTitle: 'Delete Task',
    deleteTaskDesc: 'Are you sure you want to delete this task?',
    toastTaskDeleted: 'Deleted',

    navHome: 'Home',
    navNotes: 'Notes',
    newNoteBtn: 'New Note',
    searchNotesPlaceholder: 'Search note titles or text...',
    noNotesYet: 'No notes yet.<br>Tap the button below to write your first note.',
    noNotesFound: 'No notes match your search or filter.',
    untitledNote: 'Untitled',
    noteTitlePlaceholder: 'Note title...',
    noteBodyPlaceholder: 'Write your note here...',
    catOptional: 'Category (optional)',
    noCat: 'No category',
    noteCatTitle: 'Note Category',
    noteCatSub: 'Optional — you can leave it uncategorized.',
    newCatPlaceholder: 'New category name...',
    deleteNoteTitle: 'Delete Note',
    deleteNoteDesc: 'Are you sure you want to delete this note?',
    unsavedNoteTitle: 'Save changes?',
    unsavedNoteDesc: 'You have unsaved changes in this note. Save before leaving?',
    discardNoteAction: 'Discard',
    toastNoteDeleted: 'Deleted',
    copyNoteLabel: 'Copy note',
    toastNoteCopied: 'Copied',
    deleteCatTitle: 'Delete Category',
    deleteCatDesc: (name) => `Are you sure you want to delete "${name}"?`,
    deleteNoteCatDesc: (name) => `Delete "${name}"? Only the category is removed—notes inside it will move to "No category".`,
    deleteTaskCatDesc: (name) => `Are you sure you want to delete "${name}"? Its history and performance stats will also be removed from Stats.`,
    toastCatDeleted: 'Category deleted',

    menuTheme: 'Theme',
    menuCategories: 'Categories',
    menuStats: 'Performance Stats',
    menuGuide: 'User Guide',
    menuSettings: 'Settings',
    drawerFooter: 'NOX - 100% Offline & Open Source',

    newCatPagePlaceholder: 'New category name...',
    noCatsYet: 'No categories created yet.',
    catTasksSub: 'Quick-pick tasks for your daily boxes.',
    catDockPlaceholder: 'Add a task to this category...',
    catEmptySpace: 'No tasks in this category yet.<br>Use the bar above to add your first one.',
    catCountLabel: (n) => `${n} ${n === 1 ? 'task' : 'tasks'}`,
    emptyLabel: 'Empty',
    deleteTplTaskTitle: 'Remove Task',
    deleteTplTaskDesc: 'Remove this task from the category list?',
    toastTplTaskDeleted: 'Removed',

    statsSub: 'Tap any bar or summary card for details.',
    periodWeek: 'Weekly',
    periodMonth: 'Monthly',
    periodYear: 'Yearly',
    totalTasks: 'Total Tasks',
    completedTasks: 'Completed',
    overallEfficiency: 'Efficiency',
    noCatsForStats: 'No categories yet. Create one anytime under "Categories".',
    noTasksSlot: 'No tasks',
    slotStatFormat: (done, total, pct) => `${done} of ${total} (${pct}%)`,
    doneTasksSection: 'Completed',
    undoneTasksSection: 'Not Completed',
    noItemsInSection: 'No items here.',
    allCategoriesOverview: 'Categories Breakdown',
    overviewWeekTitle: 'This Week Overview',
    overviewMonthTitle: 'This Month Overview',
    overviewYearTitle: 'This Year Overview',
    moreTaskDetails: 'Task Details',
    itemCountLabel: (n) => `${n} ${n === 1 ? 'task' : 'tasks'}`,

    settingsSub: 'Boxes, language, and offline data.',
    rollingTitle: 'Rolling Tasks',
    rollingDesc: 'Move unfinished tasks to the next box automatically',
    langLabel: 'Language',
    accentLabel: 'Accent Color',
    accentNames: { purple: 'Purple', orange: 'Orange', blue: 'Blue', emerald: 'Emerald', rose: 'Rose', gold: 'Gold' },
    appearanceHeading: 'Theme & Accent',
    appearanceSub: 'Customize the overall theme and primary accent color.',
    appearancePreviewTag: 'Live Preview',
    appearancePreviewTitle: 'Active Daily Box',
    appearanceThemeLabel: 'Overall Theme',
    appearanceBgLabel: 'Wallpaper',
    bgVar1Label: 'Wallpaper 1',
    bgVar2Label: 'Wallpaper 2',
    appearanceAccentLabel: 'Accent Color',
    themeDarkShort: 'Low-glare dark canvas',
    themeLightShort: 'Warm, clean & minimal',
    dataMgmtLabel: 'Data Management',
    backupBtn: 'Backup',
    restoreBtn: 'Restore',
    purgeBtn: 'Purge',
    restoreTitle: 'Restore Data',
    restoreDesc: (t, n) => `This backup contains ${t} tasks and ${n} notes. Your current data will be replaced.`,
    restoreAction: 'Restore',
    toastBackupSaved: 'Backup saved',
    toastBackupReady: 'Backup ready',
    toastBackupFailed: 'Could not save backup',
    toastInvalidBackup: 'Selected file is not a valid NOX backup',
    toastBackupReadError: 'Error reading backup file',
    toastRestoreSuccess: 'Restored',
    toastRestoreError: 'Error restoring data',
    purgeTitle: 'Purge All Data',
    purgeDesc: 'Are you sure you want to erase everything? This permanently deletes all your tasks, notes, categories, and stats.',
    toastPurged: 'Purged',

    guidePill: 'Q&A',
    guideSub: 'Tap any question to read the answer.',
    guideQa: [
      {
        q: 'What is the philosophy behind NOX?',
        a: `<p>Most productivity apps hand you an endless checklist of everything you wish you could do all week. By nightfall, half of it is still unchecked—leaving you with mental noise and guilt.</p>
<p>NOX is built on a simpler truth: <strong>you can only act in the present window.</strong> Instead of sprawling lists, your day is divided into clear time blocks (Boxes) so you only decide what matters in the current few hours.</p>
<p>NOX isn’t here to judge you or force you to be productive—whether you’re building a project or watching a movie for three hours, it just helps you <strong>choose consciously</strong> instead of letting the day drift by on autopilot.</p>
<p>Future boxes stay locked to stop over-planning, and every night at <strong>02:00 AM</strong> the day resets cleanly so yesterday’s unfinished clutter never leaks into tomorrow.</p>
<p>No accounts, no cloud, no streaks, and no motivational hype—just a fast, quiet offline tool that stays out of your way.</p>`
      },
      {
        q: 'How do Boxes work? (Active, Past, Future)',
        a: `<p><strong>Active box:</strong> Full access—add, edit, check off, delete, or pin tasks.</p>
<p><strong>Past boxes:</strong> Check off or delete only, in case you finished something late or want to clean it up.</p>
<p><strong>Future boxes:</strong> Fully locked until their start time arrives.</p>`
      },
      {
        q: 'Quick tasks vs. Categorized tasks & Stats',
        a: `<p>Tasks written directly in a box (without a category) are <strong>for today only</strong>. They are wiped completely at 02:00 AM with no history kept, so you can jot down small things freely.</p>
<p>Tasks picked from <strong>Categories</strong> are archived at 2 AM and tracked in <strong>Performance Stats</strong> across weekly, monthly, and yearly views.</p>`
      },
      {
        q: 'What are Pinning, Rolling Tasks, and Advanced Mode?',
        a: `<p><strong>Pin to Notification:</strong> Long-press any task in the active box to keep it visible in your notification shade.</p>
<p><strong>Rolling Tasks:</strong> When enabled in Settings, unfinished tasks automatically move to the next box once that box begins.</p>
<p><strong>Advanced Mode:</strong> Customize 1 to 6 boxes with your own hours in Settings. 00:00–02:00 AM always stays reserved for the daily reset.</p>`
      },
      {
        q: 'How do Notes work? What if I close the app mid-edit?',
        a: `<p>Saved notes open in <strong>Read-Only</strong> mode so the keyboard stays out of your way while reading. Tap <strong>Edit</strong> at the top whenever you want to make changes.</p>
<p>Pressing Back with unsaved changes asks whether to save or discard. If you force-close the app mid-edit, your draft is automatically saved the next time you open NOX.</p>`
      },
      {
        q: 'Where is my data stored? How does Backup work?',
        a: `<p>Everything is stored <strong>100% offline on your device</strong>—no servers, no login, no tracking.</p>
<p>Go to <strong>Settings → Backup</strong> anytime to export a single JSON file, and use <strong>Restore</strong> to bring everything back on a new device.</p>`
      }
    ],
    replayTourBtn: 'Replay Guided Tour',

    tour1Step: '1 of 5',
    tour1Title: 'Daily Boxes & Task Pinning',
    tour1Desc: 'No piled-up lists from yesterday—every day starts with fresh boxes so you only focus on today. Long-press any task to pin it in your notifications.',
    tour2Step: '2 of 5',
    tour2Title: 'Notes — Simple & Read-Only First',
    tour2Desc: 'Write longer thoughts or ideas here. Saved notes open in read-only mode so you can read comfortably, with optional categories and search.',
    tour3Step: '3 of 5',
    tour3Title: 'This Top Menu Opens NOX Tools',
    tour3Desc: 'Tap the menu icon to open it.',
    tour3Wait: 'Tap the menu button...',
    tourCatStep: '4 of 5',
    tourCatTitle: 'Categories — Quick Pick & Stats',
    tourCatDesc: 'Keep your recurring and important tasks here to pick them fast in any box and track your performance stats.',
    tour5Step: '5 of 5',
    tour5Title: 'Now Open Settings',
    tour5Desc: 'Tap "Settings" to see custom boxes.',
    tour5Wait: 'Tap "Settings"...',
    tour6Step: 'Settings • Rolling Tasks',
    tour6Title: 'What are Rolling Tasks?',
    tour6Desc: 'When enabled, unfinished tasks automatically move to the next box once the current window ends.',
    tourLangStep: 'Settings • Language',
    tourLangTitle: 'App Language',
    tourLangDesc: 'Switch the entire app between Persian and English anytime right here.',
    tourAdvStep: 'Settings • Advanced Mode',
    tourAdvTitle: 'Custom Boxes & Hours',
    tourAdvDesc: 'Enable "Advanced Mode" to customize how many boxes you have (1–6) and set your own start and end hours.',
    tour7Step: 'Settings • Data',
    tour7Title: 'Backup & Purge',
    tour7Desc: 'Export or restore a backup file anytime, or wipe all your logged data clean with Purge.',
    pinTaskTitle: 'Pin to Notification',
    pinTaskDesc: 'Keep this task pinned in your notification shade?',
    unpinTaskTitle: 'Unpin Task',
    unpinTaskDesc: 'Remove this task from your notifications?',
    pinAction: 'Pin',
    unpinAction: 'Unpin',
    toastPinned: 'Pinned',
    toastUnpinned: 'Unpinned',
    pinnedNotifTitle: 'Tasks',
    advLabel: 'Advanced Mode',
    advTitle: 'Advanced Mode',
    advDesc: 'Customize box count and hours',
    toastAdvOn: 'Advanced mode enabled',
    toastAdvOff: 'Advanced mode disabled',
    advDisableTitle: 'Disable Advanced Mode',
    advDisableDesc: 'Your boxes and hours will reset to the 3 default windows (09–15, 15–21, 21–00), and tasks from extra boxes will move to the active box. Continue?',
    advDisableConfirm: 'Yes, reset',
    boxConfigLbl: 'Configure Boxes',
    boxConfigSub: 'Set box count (1–6) and non-overlapping time windows.',
    boxCountLbl: 'Number of Boxes',
    boxStartLbl: 'Start',
    boxEndLbl: 'End',
    colorModeLbl: 'Color:',
    autoColorLbl: 'Auto',
    manualColorLbl: 'Manual',
    defaultBtn: 'Default',
    boxSameTimeErr: (name) => `${name} has the same start and end time.`,
    boxOrderErr: (name) => `In ${name}, end time is earlier than start time.`,
    boxSeqErr: (cur, prev) => `Wrong order: ${cur} starts earlier than ${prev}.`,
    boxOverlapErr: (cur, prev) => `${cur} overlaps with ${prev}; it must start after ${prev} ends.`,
    boxResetZoneErr: '00:00 to 02:00 AM is reserved for the daily reset and cannot be used.',
    toastBoxSaved: 'Boxes updated',
    toastBoxReset: 'Reset to default',
    dynamicBoxNames: ['Box One', 'Box Two', 'Box Three', 'Box Four', 'Box Five', 'Box Six']
  }
};

const t = (key, ...args) => {
  const dict = I18N[currentLang] || I18N.fa;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : val;
};

const toFaNum = (n) => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const fmtNum = (n) => currentLang === 'fa' ? toFaNum(n) : String(n);
const localDayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const localMonthKey = (d) => `${d.getFullYear()}-${d.getMonth()}`;
const getTaskCatIds = (task) => Array.isArray(task.categoryIds) ? task.categoryIds : (task.categoryId ? [task.categoryId] : []);
const normalizeStr = (s) => (s || '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').trim();

function waitImageDecode(img) {
  if (!img) return Promise.resolve();
  if (img.complete && img.naturalWidth > 0) {
    return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
  }
  return new Promise((resolve) => {
    const done = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(resolve);
      } else {
        resolve();
      }
    };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', resolve, { once: true });
  });
}

function getStoredThemeSync() {
  try {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function preloadPrimaryAssets(theme) {
  const activeTheme = theme === 'light' ? 'light' : 'dark';
  const primaryImg = new Image();
  primaryImg.decoding = 'sync';
  primaryImg.src = getCurrentWallpaperSrc(activeTheme);

  const fontReady = (document.fonts && typeof document.fonts.load === 'function')
    ? Promise.all([
        document.fonts.load('400 1rem Vazirmatn').catch(() => {}),
        document.fonts.load('700 1rem Vazirmatn').catch(() => {})
      ])
    : Promise.resolve();

  return Promise.all([waitImageDecode(primaryImg), fontReady]);
}

function preloadSecondaryWallpaperLast(activeTheme) {
  const secondarySrc = activeTheme === 'light' ? getCurrentWallpaperSrc('dark') : getCurrentWallpaperSrc('light');
  const loadSecondary = () => {
    const img = new Image();
    img.decoding = 'async';
    img.src = secondarySrc;
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(loadSecondary, { timeout: 2000 });
  } else {
    setTimeout(loadSecondary, 400);
  }
}


function setupSplashVideo() {
  const vid = document.getElementById('splash-video');
  if (!vid) return;

  const onFrameReady = () => {
    if (!videoPlayStartedAt) {
      videoPlayStartedAt = Date.now();
    }
    if (!splashHidden) vid.classList.add('ready');
    maybeHideSplash();
  };

  vid.addEventListener('loadeddata', onFrameReady, { once: true });
  vid.addEventListener('playing', onFrameReady, { once: true });
  vid.addEventListener('error', () => {
    if (!videoPlayStartedAt) videoPlayStartedAt = Date.now();
    maybeHideSplash();
  }, { once: true });

  const playPromise = vid.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      if (!videoPlayStartedAt) videoPlayStartedAt = Date.now();
      maybeHideSplash();
    });
  }
}

function maybeHideSplash() {
  if (!appReady || splashHidden) return;
  const startTime = videoPlayStartedAt || Date.now();
  const remaining = MIN_SPLASH_MS - (Date.now() - startTime);
  if (remaining > 0) {
    clearTimeout(splashHideTimer);
    splashHideTimer = setTimeout(maybeHideSplash, remaining);
    return;
  }
  requestAnimationFrame(() => {
    requestAnimationFrame(forceDismissSplash);
  });
}

setupSplashVideo();

const CAT_COLORS = ['#f7c96e', '#a855f7', '#5ec4ff', '#10b981', '#f43f7e', '#fb923c', '#818cf8'];

// 4 فاز نوری روز: صبح (طلایی)، ظهر/بعدازظهر (فیروزه‌ای شفاف)، عصر (بنفش برند)، شب (آبی تیره)
const AUTO_TIME_PALETTES = [
  { id: 'morning',   minHour: 5,  maxHour: 12, colorVar: 'var(--box1)', rimVar: 'var(--box1-rim)', glowVar: 'var(--box1-glow)', iconType: 'sun' },
  { id: 'afternoon', minHour: 12, maxHour: 17, colorVar: 'var(--box2)', rimVar: 'var(--box2-rim)', glowVar: 'var(--box2-glow)', iconType: 'sun' },
  { id: 'evening',   minHour: 17, maxHour: 21, colorVar: 'var(--box3)', rimVar: 'var(--box3-rim)', glowVar: 'var(--box3-glow)', iconType: 'halfsun' },
  { id: 'night',     minHour: 21, maxHour: 29, colorVar: 'var(--box4)', rimVar: 'var(--box4-rim)', glowVar: 'var(--box4-glow)', iconType: 'moon' }
];

const DEFAULT_BOX_CONFIG = [
  { id: 'box1', startHour: 9,  endHour: 15 },
  { id: 'box2', startHour: 15, endHour: 21 },
  { id: 'box3', startHour: 21, endHour: 24 }
];

let advancedModeEnabled = false;
let activeBoxConfig = DEFAULT_BOX_CONFIG.map(x => ({ ...x }));
let draftBoxConfig = [];

function formatHourLabel(h) {
  const safeH = ((h % 24) + 24) % 24;
  const str = `${String(safeH).padStart(2, '0')}:00`;
  return currentLang === 'fa' ? toFaNum(str) : str;
}

function getAutoPaletteForHour(startHour) {
  const h = ((startHour % 24) + 24) % 24;
  if (h >= 5 && h < 12) return AUTO_TIME_PALETTES[0];
  if (h >= 12 && h < 17) return AUTO_TIME_PALETTES[1];
  if (h >= 17 && h < 21) return AUTO_TIME_PALETTES[2];
  return AUTO_TIME_PALETTES[3];
}

function updateTimelineRailGradient(dateObj = new Date()) {
  const rail = document.querySelector('#home-boxes-stage .timeline-rail');
  if (!rail) return;
  const count = activeBoxConfig.length;
  if (count === 0) {
    rail.style.background = 'transparent';
    return;
  }
  const allActiveInTour = Boolean(spotlightPhase);
  const stops = ['transparent 0%'];
  activeBoxConfig.forEach((cfg, idx) => {
    const vis = resolveBoxVisuals(cfg);
    const locked = allActiveInTour ? false : getBoxLockState(cfg.id, dateObj).locked;
    const pct = count === 1 ? 50 : Math.round(16 + (idx / (count - 1)) * 68);
    const alphaPct = locked ? 26 : 62;
    stops.push(`color-mix(in srgb, ${vis.hex} ${alphaPct}%, transparent) ${pct}%`);
  });
  stops.push('transparent 100%');
  rail.style.background = `linear-gradient(180deg, ${stops.join(', ')})`;
}

function resolveBoxVisuals(cfg) {
  const autoPal = getAutoPaletteForHour(cfg.startHour);
  let icon = '';
  if (autoPal.iconType === 'moon') {
    icon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
  } else if (autoPal.iconType === 'halfsun') {
    icon = `<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 15a4.5 4.5 0 0 1 9 0" fill="currentColor"></path><line x1="12" y1="5.2" x2="12" y2="7.2"></line><line x1="5.8" y1="8.8" x2="7.2" y2="10.2"></line><line x1="18.2" y1="8.8" x2="16.8" y2="10.2"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="6.5" y1="18.3" x2="17.5" y2="18.3" opacity="0.55"></line></svg>`;
  } else {
    icon = `<svg width="27" height="27" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"></circle><line x1="12" y1="2.4" x2="12" y2="4.6"></line><line x1="12" y1="19.4" x2="12" y2="21.6"></line><line x1="4.93" y1="4.93" x2="6.45" y2="6.45"></line><line x1="17.55" y1="17.55" x2="19.07" y2="19.07"></line><line x1="2.4" y1="12" x2="4.6" y2="12"></line><line x1="19.4" y1="12" x2="21.6" y2="12"></line><line x1="4.93" y1="19.07" x2="6.45" y2="17.55"></line><line x1="17.55" y1="6.45" x2="19.07" y2="4.93"></line></svg>`;
  }

  return {
    hex: autoPal.colorVar,
    rim: autoPal.rimVar,
    glow: autoPal.glowVar,
    icon
  };
}

function getBoxMeta(boxId) {
  const idx = Math.max(0, activeBoxConfig.findIndex(x => x.id === boxId));
  const cfg = activeBoxConfig[idx] || DEFAULT_BOX_CONFIG[0];
  const names = t('dynamicBoxNames') || ['باکس اول', 'باکس دوم', 'باکس سوم'];
  const title = names[idx] || `${currentLang === 'fa' ? 'باکس' : 'Box'} ${fmtNum(idx + 1)}`;
  const time = `${formatHourLabel(cfg.startHour)} ${currentLang === 'fa' ? 'تا' : 'to'} ${formatHourLabel(cfg.endHour)}`;
  const vis = resolveBoxVisuals(cfg);
  return {
    title,
    time,
    colorVar: vis.hex,
    rimVar: vis.rim,
    glowVar: vis.glow,
    icon: vis.icon
  };
}

function isBoxExpired(boxId, dateObj = new Date()) {
  const cfg = activeBoxConfig.find(x => x.id === boxId);
  if (!cfg) return false;
  const h = dateObj.getHours();
  // بازه 00:00 تا 02:00 قبل از ریست روزانه: تمام باکس‌های روزِ جاری NOX به پایان رسیده‌اند
  if (h < 2) return true;
  return h >= cfg.endHour;
}

function getBoxLockState(boxId, dateObj = new Date()) {
  const cfg = activeBoxConfig.find(x => x.id === boxId);
  if (!cfg) return { locked: false, reason: '' };
  const h = dateObj.getHours();
  if (h < 2 || h >= cfg.endHour) {
    return { locked: true, reason: t('boxEnded') };
  }
  if (h < cfg.startHour) {
    return { locked: true, reason: t('boxNotYet') };
  }
  return { locked: false, reason: '' };
}

function getBoxAccess(boxId, dateObj = new Date()) {
  const lockState = getBoxLockState(boxId, dateObj);
  const isActive = !lockState.locked;
  const isPast = !isActive && isBoxExpired(boxId, dateObj);
  const isFuture = !isActive && !isPast;
  return {
    lockState,
    isActive,
    isPast,
    isFuture,
    canAdd: isActive,
    canEdit: isActive,
    canPin: isActive,
    canToggle: isActive || isPast,
    canDelete: isActive || isPast
  };
}

const activeLiquidState = new WeakMap();

function pickNextLiquidTarget(cur) {
  // Pick random points including corners and varied non-square angles
  const corners = [
    { x: 26, y: -22 },
    { x: -26, y: -22 },
    { x: -26, y: 22 },
    { x: 26, y: 22 }
  ];
  const useCorner = Math.random() < 0.65;
  let tx, ty;
  if (useCorner) {
    const c = corners[Math.floor(Math.random() * corners.length)];
    tx = c.x + (Math.random() * 8 - 4);
    ty = c.y + (Math.random() * 8 - 4);
  } else {
    tx = Math.random() * 52 - 26;
    ty = Math.random() * 44 - 22;
  }
  const tsx = 0.82 + Math.random() * 0.44;
  const tsy = 0.82 + Math.random() * 0.44;
  const topVal = 0.76 + Math.random() * 0.24;
  return { tx, ty, tsx, tsy, top: topVal };
}

let lastLiquidFrameTs = 0;
let liquidRafId = null;

function ensureLiquidLoopRunning() {
  if (liquidRafId !== null) return;
  if (document.hidden || currentView !== 'view-home') return;
  lastLiquidFrameTs = 0;
  liquidRafId = requestAnimationFrame(stepActiveLiquidCards);
}

function stepActiveLiquidCards(ts) {
  liquidRafId = null;
  if (document.hidden || currentView !== 'view-home') {
    lastLiquidFrameTs = 0;
    return;
  }
  const cards = document.querySelectorAll('.box-row:not(.inactive-window) .box-card');
  if (cards.length === 0) {
    lastLiquidFrameTs = 0;
    return;
  }
  if (!lastLiquidFrameTs) lastLiquidFrameTs = ts;
  const dt = Math.min(0.06, Math.max(0.001, (ts - lastLiquidFrameTs) / 1000));
  lastLiquidFrameTs = ts;
  cards.forEach(card => {
    let st = activeLiquidState.get(card);
    if (!st) {
      st = {
        x: Math.random() * 40 - 20,
        y: Math.random() * 32 - 16,
        sx: 1,
        sy: 1,
        op: 0.88,
        tx: 0,
        ty: 0,
        tsx: 1.05,
        tsy: 0.95,
        top: 0.92
      };
      const nxt = pickNextLiquidTarget(st);
      Object.assign(st, nxt);
      activeLiquidState.set(card, st);
    }

    const dx = st.tx - st.x;
    const dy = st.ty - st.y;
    const dist = Math.hypot(dx, dy);
    // Steady slow speed (% per second)
    const speed = 7.5;
    const stepDist = speed * dt;

    if (dist <= stepDist || dist < 0.15) {
      st.x = st.tx;
      st.y = st.ty;
      const nxt = pickNextLiquidTarget(st);
      st.tx = nxt.tx;
      st.ty = nxt.ty;
      st.tsx = nxt.tsx;
      st.tsy = nxt.tsy;
      st.top = nxt.top;
    } else {
      st.x += (dx / dist) * stepDist;
      st.y += (dy / dist) * stepDist;
    }

    const scaleRate = Math.min(1, dt * 0.45);
    st.sx += (st.tsx - st.sx) * scaleRate;
    st.sy += (st.tsy - st.sy) * scaleRate;
    st.op += (st.top - st.op) * scaleRate;

    card.style.setProperty('--liq-x', `${st.x.toFixed(2)}%`);
    card.style.setProperty('--liq-y', `${st.y.toFixed(2)}%`);
    card.style.setProperty('--liq-sx', st.sx.toFixed(3));
    card.style.setProperty('--liq-sy', st.sy.toFixed(3));
    card.style.setProperty('--liq-op', st.op.toFixed(3));
  });

  liquidRafId = requestAnimationFrame(stepActiveLiquidCards);
}
ensureLiquidLoopRunning();

function renderHomeBoxesDOM() {
  const container = document.querySelector('#home-boxes-stage .boxes-container');
  if (!container) return;
  const names = t('dynamicBoxNames') || ['باکس اول', 'باکس دوم', 'باکس سوم'];
  container.innerHTML = activeBoxConfig.map((cfg, idx) => {
    const meta = getBoxMeta(cfg.id);
    const title = names[idx] || meta.title;
    return `
      <div class="box-row" id="box-row-${cfg.id}" style="--box-color: ${meta.colorVar};">
        <div class="box-card" style="--box-color: ${meta.colorVar}; --box-rim: ${meta.rimVar}; --box-glow: ${meta.glowVar};" onclick="openBox('${cfg.id}')">
          <div class="box-left">
            <div class="chevron-pill">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
            </div>
            <div class="box-progress-wrap">
              <span class="box-badge" id="badge-${cfg.id}">${fmtNum(0)}/${fmtNum(0)}</span>
              <div class="box-progress-track">
                <div class="box-progress-fill" id="progress-fill-${cfg.id}" style="width: 0%;"></div>
              </div>
            </div>
          </div>
          <div class="box-right">
            <div class="box-info">
              <div class="box-name-row"><div class="box-name">${escapeHtml(title)}</div></div>
              <div class="box-time">${escapeHtml(meta.time)}</div>
            </div>
            <div class="box-icon">${meta.icon}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
  updateTimelineRailGradient();
}

function openConfirmModal({ title, desc, okText, cancelText, onConfirm, onCancel }) {
  if (window.getSelection) {
    try { window.getSelection().removeAllRanges(); } catch {}
  }
  pendingConfirmAction = onConfirm;
  pendingCancelAction = onCancel || null;
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-desc').textContent = desc;
  document.getElementById('confirm-modal-ok').textContent = okText || t('confirm');
  const cancelBtn = document.getElementById('confirm-modal-cancel');
  cancelBtn.textContent = cancelText || t('no');
  cancelBtn.onclick = async () => {
    const fn = pendingCancelAction;
    closeConfirmModal();
    if (typeof fn === 'function') await fn();
  };
  document.getElementById('confirm-modal').classList.add('show');
}

function closeConfirmModal() {
  pendingConfirmAction = null;
  pendingCancelAction = null;
  document.getElementById('confirm-modal').classList.remove('show');
}

async function runConfirmModal() {
  const fn = pendingConfirmAction;
  closeConfirmModal();
  if (typeof fn === 'function') await fn();
}

function animateRemoveElement(selector) {
  return new Promise((resolve) => {
    const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!el) return resolve();
    el.style.maxHeight = `${el.offsetHeight}px`;
    el.offsetHeight; // force reflow
    el.classList.add('item-removing');
    setTimeout(resolve, 240);
  });
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function hslToHex(h, s, l) {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function getCategoryColor(index) {
  if (index < CAT_COLORS.length) return CAT_COLORS[index];
  const hue = Math.round(((index * 137.508) + 38) % 360);
  return hslToHex(hue, 76, 66);
}

function getNoxDayKey(dateObj = new Date()) {
  const shifted = new Date(dateObj.getTime() - 2 * 60 * 60 * 1000);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}-${String(shifted.getDate()).padStart(2, '0')}`;
}

const DATE_FORMATTERS = {
  faFullDate: new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long', year: 'numeric' }),
  enFullDate: new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' }),
  faWeekdayLong: new Intl.DateTimeFormat('fa-IR', { weekday: 'long' }),
  enWeekdayLong: new Intl.DateTimeFormat('en-US', { weekday: 'long' }),
  faWeekdayShort: new Intl.DateTimeFormat('fa-IR', { weekday: 'short' }),
  enWeekdayShort: new Intl.DateTimeFormat('en-US', { weekday: 'short' }),
  faDayFull: new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' }),
  enDayFull: new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long' }),
  faMonthDay: new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long' }),
  enMonthDay: new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long' }),
  faMonthName: new Intl.DateTimeFormat('fa-IR', { month: 'long' }),
  enMonthName: new Intl.DateTimeFormat('en-US', { month: 'long' }),
  faMonthYear: new Intl.DateTimeFormat('fa-IR', { month: 'long', year: 'numeric' }),
  enMonthYear: new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
};

function getLocale() {
  return currentLang === 'fa' ? 'fa-IR' : 'en-US';
}

function formatNumericJalaliDate(dateObj) {
  const d = new Date(dateObj);
  const j = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const mm = String(j.jm).padStart(2, '0');
  const dd = String(j.jd).padStart(2, '0');
  return toFaNum(`${j.jy}/${mm}/${dd}`);
}

function formatLocalDate(dateObj) {
  if (currentLang === 'fa') {
    return formatNumericJalaliDate(dateObj);
  }
  return DATE_FORMATTERS.enFullDate.format(dateObj);
}

function formatReadableDate(dateObj) {
  return (currentLang === 'fa' ? DATE_FORMATTERS.faFullDate : DATE_FORMATTERS.enFullDate).format(dateObj);
}

function setRandomHeroPhrase() {
  const phrases = t('heroPhrases');
  let lastIdx = -1;
  try { lastIdx = parseInt(localStorage.getItem('nox_last_phrase'), 10); } catch {}
  let idx;
  do {
    idx = Math.floor(Math.random() * phrases.length);
  } while (idx === lastIdx && phrases.length > 1);
  try { localStorage.setItem('nox_last_phrase', String(idx)); } catch {}
  const picked = phrases[idx];
  document.getElementById('hero-title-text').textContent = picked.title;
  document.getElementById('hero-sub-text').textContent = picked.sub;
}

function updateDeviceDate() {
  const deviceNow = new Date();
  document.getElementById('date-num').textContent = formatLocalDate(deviceNow);
  document.getElementById('date-day').textContent = (currentLang === 'fa' ? DATE_FORMATTERS.faWeekdayLong : DATE_FORMATTERS.enWeekdayLong).format(deviceNow);
}

// ==================== اعمال کامل زبان در کل رابط کاربری ====================
function applyLanguageUI(lang) {
  currentLang = (lang === 'en') ? 'en' : 'fa';
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'fa' ? 'rtl' : 'ltr';

  // دکمه‌های سوییچ زبان در تنظیمات و صفحه ورود
  const btnFa = document.getElementById('lang-btn-fa');
  const btnEn = document.getElementById('lang-btn-en');
  if (btnFa) {
    btnFa.textContent = 'پارسی';
    btnFa.classList.toggle('active', currentLang === 'fa');
  }
  if (btnEn) btnEn.classList.toggle('active', currentLang === 'en');

  const cardFa = document.getElementById('fts-card-fa');
  const cardEn = document.getElementById('fts-card-en');
  if (cardFa) {
    cardFa.classList.toggle('selected', currentLang === 'fa');
    const faTitle = cardFa.querySelector('.fts-opt-title');
    if (faTitle) faTitle.textContent = 'پارسی';
  }
  if (cardEn) cardEn.classList.toggle('selected', currentLang === 'en');

  // صفحه انتخاب زبان (مرحله ۰)
  document.getElementById('lang-screen-title').textContent = t('langTitle');
  document.getElementById('lang-screen-sub').textContent = t('langSub');
  document.getElementById('lang-screen-next').textContent = t('next');
  document.getElementById('lang-screen-footer').textContent = t('offlineFooter');

  // صفحه خوش‌آمدگویی (مرحله ۱)
  const wScreen = document.getElementById('welcome-screen');
  wScreen.querySelector('h1').textContent = t('welcomeTitle');
  wScreen.querySelector('.fts-sub').textContent = t('welcomeSub');
  wScreen.querySelector('.fts-editorial-line').textContent = t('welcomeLine');
  const wMuted = wScreen.querySelector('.fts-editorial-muted');
  if (wMuted) {
    const mText = t('welcomeMuted');
    wMuted.textContent = mText;
    wMuted.style.display = mText ? '' : 'none';
  }
  wScreen.querySelector('.fts-next-btn').textContent = t('next');
  wScreen.querySelector('.fts-footer').textContent = t('offlineFooter');

  // صفحه انتخاب تم (مرحله ۲)
  const tScreen = document.getElementById('theme-screen');
  tScreen.querySelector('h1').textContent = t('themeTitle');
  tScreen.querySelector('.fts-sub').textContent = t('themeSub');
  document.querySelector('#fts-card-dark .fts-opt-title').textContent = t('themeDark');
  document.querySelector('#fts-card-dark .fts-opt-desc').textContent = t('themeDarkDesc');
  document.querySelector('#fts-card-light .fts-opt-title').textContent = t('themeLight');
  document.querySelector('#fts-card-light .fts-opt-desc').textContent = t('themeLightDesc');
  tScreen.querySelector('.fts-next-btn').textContent = t('next');
  tScreen.querySelector('.fts-footer').textContent = t('offlineFooter');

  // صفحه معرفی (مرحله ۳)
  const aScreen = document.getElementById('about-screen');
  aScreen.querySelector('.fts-skip-btn').textContent = t('skip');
  aScreen.querySelector('h1').textContent = t('aboutTitle');
  aScreen.querySelector('.fts-sub').textContent = t('aboutSub');
  aScreen.querySelector('.fts-editorial-line').textContent = t('aboutLine');
  aScreen.querySelector('.fts-editorial-muted').textContent = t('aboutMuted');
  aScreen.querySelector('.fts-next-btn').textContent = t('next');
  aScreen.querySelector('.fts-footer').textContent = t('offlineFooter');

  // تور راهنما
  document.querySelector('.tour-card-skip').textContent = t('skip');

  // خانه و باکس‌ها
  setRandomHeroPhrase();
  updateDeviceDate();

  renderHomeBoxesDOM();

  // دکمه‌های بازگشت
  const backIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>`;
  document.querySelectorAll('.back-btn').forEach(btn => {
    btn.innerHTML = `${backIconSvg} ${t('back')}`;
  });

  // دکمه‌های شناور و نوار پایین
  document.querySelector('#fab-new-task span').textContent = t('writeTask');
  document.querySelector('#fab-new-note span').textContent = t('newNoteBtn');
  document.querySelector('#nav-home span').textContent = t('navHome');
  document.querySelector('#nav-notes span').textContent = t('navNotes');

  // صفحه یادداشت‌ها و ادیتور
  document.querySelector('#view-notes .page-heading').textContent = t('navNotes');
  document.getElementById('notes-search-input').placeholder = t('searchNotesPlaceholder');
  document.getElementById('editor-edit-btn').textContent = t('edit');
  const copyBtnEl = document.getElementById('editor-copy-btn');
  if (copyBtnEl) copyBtnEl.setAttribute('aria-label', t('copyNoteLabel'));
  document.getElementById('editor-save-btn').textContent = t('save');
  document.getElementById('editor-note-title').placeholder = t('noteTitlePlaceholder');
  document.getElementById('editor-note-body').placeholder = t('noteBodyPlaceholder');

  // صفحه دسته‌بندی‌ها
  document.querySelector('#cat-list-mode .page-heading').textContent = t('menuCategories');
  document.getElementById('page-new-cat-input').placeholder = t('newCatPagePlaceholder');
  document.querySelector('#cat-list-mode .btn-small').textContent = t('create');
  document.querySelector('#cat-detail-mode .cat-space-sub').textContent = t('catTasksSub');
  document.getElementById('cat-template-task-input').placeholder = t('catDockPlaceholder');

  // صفحه آمار
  document.querySelector('#view-stats .optional-pill').textContent = t('optionalSection');
  document.querySelector('#view-stats .page-heading').textContent = t('menuStats');
  document.querySelector('#view-stats .page-sub').textContent = t('statsSub');
  document.querySelector('.period-btn[data-period="week"]').textContent = t('periodWeek');
  document.querySelector('.period-btn[data-period="month"]').textContent = t('periodMonth');
  document.querySelector('.period-btn[data-period="year"]').textContent = t('periodYear');

  // صفحه آموزش استفاده
  renderGuideView();

  // صفحه تنظیمات
  document.querySelector('#view-settings .page-heading').textContent = t('menuSettings');
  document.querySelector('#view-settings .page-sub').textContent = t('settingsSub');
  document.getElementById('settings-rolling-title').textContent = t('rollingTitle');
  document.getElementById('settings-rolling-desc').textContent = t('rollingDesc');
  document.getElementById('settings-lang-label').textContent = t('langLabel');
  const appHead = document.getElementById('appearance-heading');
  if (appHead) appHead.textContent = t('appearanceHeading');
  const appSub = document.getElementById('appearance-sub');
  if (appSub) appSub.textContent = t('appearanceSub');
  const appTag = document.getElementById('appearance-preview-tag');
  if (appTag) appTag.textContent = t('appearancePreviewTag');
  const appPrevTitle = document.getElementById('appearance-preview-title');
  if (appPrevTitle) appPrevTitle.textContent = t('appearancePreviewTitle');
  const appPrevSub = document.getElementById('appearance-preview-sub');
  if (appPrevSub) appPrevSub.textContent = t('box1Time');
  const appThemeLbl = document.getElementById('appearance-theme-label');
  if (appThemeLbl) appThemeLbl.textContent = t('appearanceThemeLabel');
  const appBgLbl = document.getElementById('appearance-bg-label');
  if (appBgLbl) appBgLbl.textContent = t('appearanceBgLabel');
  const bg1Lbl = document.getElementById('bg-var-1-lbl');
  if (bg1Lbl) bg1Lbl.textContent = t('bgVar1Label');
  const bg2Lbl = document.getElementById('bg-var-2-lbl');
  if (bg2Lbl) bg2Lbl.textContent = t('bgVar2Label');
  const appAccLbl = document.getElementById('appearance-accent-label');
  if (appAccLbl) appAccLbl.textContent = t('appearanceAccentLabel');
  const tcDarkTitle = document.getElementById('theme-card-dark-title');
  if (tcDarkTitle) tcDarkTitle.textContent = t('themeDark');
  const tcDarkDesc = document.getElementById('theme-card-dark-desc');
  if (tcDarkDesc) tcDarkDesc.textContent = t('themeDarkShort');
  const tcLightTitle = document.getElementById('theme-card-light-title');
  if (tcLightTitle) tcLightTitle.textContent = t('themeLight');
  const tcLightDesc = document.getElementById('theme-card-light-desc');
  if (tcLightDesc) tcLightDesc.textContent = t('themeLightShort');
  renderAccentSwatches();
  document.getElementById('settings-data-label').textContent = t('dataMgmtLabel');
  document.getElementById('settings-backup-btn').lastChild.textContent = ' ' + t('backupBtn');
  document.getElementById('settings-restore-btn').lastChild.textContent = ' ' + t('restoreBtn');
  document.getElementById('settings-purge-btn').lastChild.textContent = ' ' + t('purgeBtn');
  document.getElementById('settings-adv-label').textContent = t('advLabel');
  document.getElementById('settings-adv-title').textContent = t('advTitle');
  document.getElementById('settings-adv-desc').textContent = t('advDesc');
  document.getElementById('settings-box-config-lbl').textContent = t('boxConfigLbl');
  document.getElementById('box-config-heading').textContent = t('boxConfigLbl');
  document.getElementById('box-config-sub').textContent = t('boxConfigSub');
  document.getElementById('box-count-label').textContent = t('boxCountLbl');
  document.getElementById('box-config-reset-btn').textContent = t('defaultBtn');
  document.getElementById('box-config-save-btn').textContent = t('save');

  // منوی همبرگری
  document.getElementById('drawer-theme-lbl').textContent = t('menuTheme');
  updateAppearanceMetaUI();
  document.getElementById('drawer-cat-lbl').textContent = t('menuCategories');
  document.getElementById('drawer-cat-tag').textContent = t('optional');
  document.getElementById('drawer-stats-lbl').textContent = t('menuStats');
  document.getElementById('drawer-stats-tag').textContent = t('optional');
  document.getElementById('drawer-guide-lbl').textContent = t('menuGuide');
  document.getElementById('drawer-settings-lbl').textContent = t('menuSettings');
  document.querySelector('.drawer-footer').textContent = t('drawerFooter');

  // مودال‌ها
  document.querySelector('#restore-confirm-modal h2').textContent = t('restoreTitle');
  document.querySelector('#restore-confirm-modal .btn-modal-cancel').textContent = t('no');
  document.querySelector('#restore-confirm-modal .btn-modal-confirm').textContent = t('restoreAction');

  document.getElementById('new-task-name-input').placeholder = t('taskNamePlaceholder');
  const fbhText = document.getElementById('first-box-hint-text');
  const fbhBtn = document.getElementById('first-box-hint-btn');
  if (fbhText) fbhText.textContent = t('firstBoxHintText');
  if (fbhBtn) fbhBtn.textContent = t('gotIt');
  document.querySelector('#new-task-create-form .btn-modal-cancel').textContent = t('cancel');
  document.querySelector('#new-task-create-form .btn-modal-confirm').textContent = t('submitTask');
  document.querySelector('#new-task-cat-picker-form .btn-modal-cancel').textContent = t('back');

  document.querySelector('#edit-task-modal h2').textContent = t('editTaskTitle');
  document.querySelector('#edit-task-modal p').textContent = t('editTaskSub');
  document.getElementById('edit-task-name-input').placeholder = t('taskNamePlaceholder');
  document.querySelector('#edit-task-modal .btn-modal-cancel').textContent = t('cancel');
  document.querySelector('#edit-task-modal .btn-modal-confirm').textContent = t('save');

  document.querySelector('#note-cat-modal h2').textContent = t('noteCatTitle');
  document.querySelector('#note-cat-modal p').textContent = t('noteCatSub');
  document.getElementById('new-note-cat-input').placeholder = t('newCatPlaceholder');
  document.querySelector('#note-cat-modal .btn-small').textContent = t('create');
  const noteCatConfirmBtn = document.querySelector('#note-cat-modal .modal-done-btn');
  if (noteCatConfirmBtn) {
    noteCatConfirmBtn.textContent = t('confirm');
    noteCatConfirmBtn.classList.add('btn-modal-confirm');
    noteCatConfirmBtn.onclick = confirmNoteCatSelection;
  }
}

async function setLanguage(lang) {
  const safeLang = (lang === 'en') ? 'en' : 'fa';
  applyLanguageUI(safeLang);
  await dbPut('settings', { key: 'language', value: safeLang });
  renderBadges();
  renderNotes();
  if (currentView === 'view-box-detail' && currentBoxId) {
    const meta = getBoxMeta(currentBoxId);
    document.getElementById('detail-title').textContent = meta.title;
    document.getElementById('detail-time').textContent = meta.time;
    renderCurrentBoxTasks();
  }
  if (currentView === 'view-categories') renderCategoriesView();
  if (currentView === 'view-stats') renderStatsView();
  if (currentView === 'view-note-editor') {
    await updateEditorCatTriggerUI();
    if (editingNoteId !== null) {
      const note = await dbGet('notes', editingNoteId);
      if (note) await renderNoteReadonlyView(note);
    } else {
      document.getElementById('editor-note-date').textContent = formatReadableDate(new Date());
    }
  }
}

function initDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'key' });
      if (!d.objectStoreNames.contains('tasks')) d.createObjectStore('tasks', { keyPath: 'id', autoIncrement: true });
      if (!d.objectStoreNames.contains('notes')) d.createObjectStore('notes', { keyPath: 'id', autoIncrement: true });
      if (!d.objectStoreNames.contains('categories')) d.createObjectStore('categories', { keyPath: 'id', autoIncrement: true });
      if (!d.objectStoreNames.contains('noteCategories')) d.createObjectStore('noteCategories', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = (e) => { db = e.target.result; resolve(db); };
    req.onerror = (e) => reject(e.target.error);
  });
}

const dbOp = (store, mode, fn) => new Promise((resolve, reject) => {
  const tx = db.transaction(store, mode);
  let reqResult;
  const req = fn(tx.objectStore(store));
  req.onsuccess = () => {
    reqResult = req.result;
    if (mode === 'readonly') resolve(reqResult);
  };
  req.onerror = () => reject(req.error);
  if (mode !== 'readonly') {
    tx.oncomplete = () => resolve(reqResult);
  }
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
});

const dbGet = (s, k) => dbOp(s, 'readonly', st => st.get(k));
const dbGetAll = (s) => dbOp(s, 'readonly', st => st.getAll());
const dbPut = (s, d) => dbOp(s, 'readwrite', st => st.put(d));
const dbAdd = (s, d) => dbOp(s, 'readwrite', st => st.add(d));
const dbDelete = (s, k) => dbOp(s, 'readwrite', st => st.delete(k));
const dbClear = (s) => dbOp(s, 'readwrite', st => st.clear());

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==================== ورود اولیه با ترنزیشن روان ====================
let onboardingAnimTimer = null;

function dismissOnboardingScreen(el) {
  if (!el || !el.classList.contains('show')) return;
  el.classList.remove('fts-entering', 'fts-animating', 'fts-under');
  el.classList.add('fts-leaving');
  setTimeout(() => {
    el.classList.remove('show', 'fts-leaving');
  }, 320);
}

function transitionOnboardingScreen(fromId, toId) {
  clearTimeout(onboardingAnimTimer);
  const fromEl = document.getElementById(fromId);
  const toEl = document.getElementById(toId);
  if (fromEl && fromEl.classList.contains('show')) {
    fromEl.classList.remove('fts-entering', 'fts-animating', 'fts-leaving');
    fromEl.classList.add('fts-under');
  }
  if (toEl) {
    toEl.classList.remove('fts-leaving', 'fts-under', 'fts-animating');
    toEl.classList.add('fts-entering', 'show');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toEl.classList.add('fts-animating');
        toEl.classList.remove('fts-entering');
        onboardingAnimTimer = setTimeout(() => {
          toEl.classList.remove('fts-animating');
          if (fromEl) {
            fromEl.classList.remove('show', 'fts-under', 'fts-entering', 'fts-animating', 'fts-leaving');
          }
        }, 360);
      });
    });
  }
}

function previewOnboardingLang(lang) {
  const safeLang = (lang === 'en') ? 'en' : 'fa';
  if (selectedOnboardingLang === safeLang && currentLang === safeLang) return;
  selectedOnboardingLang = safeLang;
  applyLanguageUI(selectedOnboardingLang);
  renderBadges();
}

function goToOnboardingWelcomeStep() {
  syncOnboardingThemeCards(selectedOnboardingTheme);
  transitionOnboardingScreen('lang-screen', 'theme-screen');
  dbPut('settings', { key: 'language', value: selectedOnboardingLang }).catch(() => {});
}

function syncOnboardingThemeCards(theme) {
  document.getElementById('fts-card-dark').classList.toggle('selected', theme === 'dark');
  document.getElementById('fts-card-light').classList.toggle('selected', theme === 'light');
}

function previewOnboardingTheme(theme) {
  const safeTheme = normalizeTheme(theme);
  if (selectedOnboardingTheme === safeTheme) return;
  selectedOnboardingTheme = safeTheme;
  applyThemeUI(selectedOnboardingTheme);
  syncOnboardingThemeCards(selectedOnboardingTheme);
}

function goToOnboardingThemeStep() {
  syncOnboardingThemeCards(selectedOnboardingTheme);
  transitionOnboardingScreen('welcome-screen', 'theme-screen');
}

async function goToOnboardingAboutStep() {
  const safeLang = (selectedOnboardingLang === 'en') ? 'en' : 'fa';
  const safeTheme = normalizeTheme(selectedOnboardingTheme);
  if (currentLang !== safeLang) applyLanguageUI(safeLang);
  if (getStoredThemeSync() !== safeTheme) applyThemeUI(safeTheme);

  await Promise.all([
    dbPut('settings', { key: 'language', value: safeLang }),
    dbPut('settings', { key: 'theme', value: safeTheme }),
    dbPut('settings', { key: 'onboardingDone', value: true })
  ]);

  const aScreen = document.getElementById('about-screen');
  if (aScreen) aScreen.classList.remove('show', 'fts-under', 'fts-entering', 'fts-animating', 'fts-leaving');

  startSpotlightPhase('boxes');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      dismissOnboardingScreen(document.getElementById('theme-screen'));
    });
  });
}

async function skipOnboardingFlow() {
  const safeLang = (selectedOnboardingLang === 'en') ? 'en' : 'fa';
  const safeTheme = normalizeTheme(selectedOnboardingTheme);
  await Promise.all([
    dbPut('settings', { key: 'language', value: safeLang }),
    dbPut('settings', { key: 'theme', value: safeTheme }),
    dbPut('settings', { key: 'onboardingDone', value: true })
  ]);
  ['lang-screen', 'welcome-screen', 'theme-screen', 'about-screen'].forEach(id => {
    dismissOnboardingScreen(document.getElementById(id));
  });
  endSpotlightTour();
}

async function finishOnboardingIntoApp() {
  await goToOnboardingAboutStep();
}

async function replaySpotlightTourFromGuide() {
  await switchTab('home');
  startSpotlightPhase('boxes');
}

function restoreLiftedElement() {
  const portal = document.getElementById('spotlight-portal');
  if (liftedState && liftedState.el) {
    const { el, originParent, originNextSibling, prevCssText, placeholder } = liftedState;
    el.style.cssText = prevCssText;
    el.classList.remove('lifted-el', 'lifted-interactive');
    if (placeholder && placeholder.parentNode === originParent) {
      originParent.insertBefore(el, placeholder);
      placeholder.remove();
    } else if (originNextSibling && originNextSibling.parentNode === originParent) {
      originParent.insertBefore(el, originNextSibling);
    } else {
      originParent.appendChild(el);
    }
  }
  liftedState = null;
  portal.innerHTML = '';
  portal.classList.remove('show');
}

function liftElementToSpotlight(el, interactive = false) {
  restoreLiftedElement();
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const cs = window.getComputedStyle(el);
  const portal = document.getElementById('spotlight-portal');

  const placeholder = document.createElement('div');
  placeholder.style.width = `${Math.round(rect.width)}px`;
  placeholder.style.height = `${Math.round(rect.height)}px`;
  placeholder.style.marginTop = cs.marginTop;
  placeholder.style.marginRight = cs.marginRight;
  placeholder.style.marginBottom = cs.marginBottom;
  placeholder.style.marginLeft = cs.marginLeft;
  placeholder.style.flexShrink = '0';
  placeholder.style.visibility = 'hidden';
  placeholder.style.pointerEvents = 'none';

  const originParent = el.parentNode;
  const originNextSibling = el.nextSibling;
  originParent.insertBefore(placeholder, el);

  liftedState = {
    el,
    originParent,
    originNextSibling,
    prevCssText: el.style.cssText,
    placeholder
  };

  el.classList.add('lifted-el');
  if (interactive) {
    el.classList.add('lifted-interactive');
  }

  el.style.position = 'fixed';
  el.style.top = `${Math.round(rect.top)}px`;
  el.style.left = `${Math.round(rect.left)}px`;
  el.style.width = `${Math.round(rect.width)}px`;
  el.style.height = `${Math.round(rect.height)}px`;
  el.style.margin = '0';
  el.style.zIndex = '66';

  portal.appendChild(el);
  requestAnimationFrame(() => {
    portal.classList.add('show');
  });
}

let tourTransitionTimer = null;

function animateFloatingCardTo(card, targetPosClass) {
  card.classList.remove('pos-top', 'pos-mid', 'pos-bottom');
  card.classList.add(targetPosClass);
  card.style.setProperty('--card-y', '10px');
  card.offsetHeight;
  requestAnimationFrame(() => {
    card.style.setProperty('--card-y', '0px');
    card.classList.add('show');
  });
  lastCardPosition = targetPosClass;
}

function applySpotlightPhaseNow(phase) {
  spotlightPhase = phase;
  updateBoxWindowsUI();
  restoreLiftedElement();
  document.body.classList.toggle('tour-boxes-mode', phase === 'boxes');

  const scrim = document.getElementById('tour-scrim');
  const card = document.getElementById('tour-floating-card');
  const stepEl = document.getElementById('tour-card-step');
  const titleEl = document.getElementById('tour-card-title');
  const descEl = document.getElementById('tour-card-desc');
  const footerEl = document.getElementById('tour-card-footer');

  if (!phase) {
    scrim.classList.remove('show');
    card.classList.remove('show');
    return;
  }

  scrim.classList.add('show');
  let targetPos = 'pos-top';

  if (phase === 'boxes') {
    requestAnimationFrame(() => {
      liftElementToSpotlight(document.getElementById('home-boxes-stage'), false);
    });
    targetPos = 'pos-top';
    stepEl.textContent = t('tour1Step');
    titleEl.textContent = t('tour1Title');
    descEl.textContent = t('tour1Desc');
    footerEl.innerHTML = `<button type="button" class="tour-card-next" onclick="startSpotlightPhase('notes')">${t('next')}</button>`;
  } else if (phase === 'notes') {
    liftElementToSpotlight(document.getElementById('nav-notes'), false);
    targetPos = 'pos-bottom';
    stepEl.textContent = t('tour2Step');
    titleEl.textContent = t('tour2Title');
    descEl.textContent = t('tour2Desc');
    footerEl.innerHTML = `<button type="button" class="tour-card-next" onclick="startSpotlightPhase('menu_wait')">${t('next')}</button>`;
  } else if (phase === 'menu_wait') {
    liftElementToSpotlight(document.getElementById('main-menu-btn'), true);
    targetPos = 'pos-mid';
    stepEl.textContent = t('tour3Step');
    titleEl.textContent = t('tour3Title');
    descEl.textContent = t('tour3Desc');
    footerEl.innerHTML = `<span class="tour-card-wait-hint">${t('tour3Wait')}</span>`;
  } else if (phase === 'cat_space') {
    liftElementToSpotlight(document.getElementById('drawer-cat-btn'), false);
    targetPos = 'pos-bottom';
    stepEl.textContent = t('tourCatStep');
    titleEl.textContent = t('tourCatTitle');
    descEl.textContent = t('tourCatDesc');
    footerEl.innerHTML = `<button type="button" class="tour-card-next" onclick="startSpotlightPhase('settings_wait')">${t('next')}</button>`;
  } else if (phase === 'settings_wait') {
    liftElementToSpotlight(document.getElementById('drawer-settings-btn'), true);
    targetPos = 'pos-top';
    stepEl.textContent = t('tour5Step');
    titleEl.textContent = t('tour5Title');
    descEl.textContent = t('tour5Desc');
    footerEl.innerHTML = `<span class="tour-card-wait-hint">${t('tour5Wait')}</span>`;
  } else if (phase === 'rolling') {
    liftElementToSpotlight(document.getElementById('settings-rolling-btn'), false);
    targetPos = 'pos-bottom';
    stepEl.textContent = t('tour6Step');
    titleEl.textContent = t('tour6Title');
    descEl.textContent = t('tour6Desc');
    footerEl.innerHTML = `<button type="button" class="tour-card-next" onclick="startSpotlightPhase('advanced')">${t('next')}</button>`;
  } else if (phase === 'advanced') {
    const advBtn = document.getElementById('settings-adv-btn');
    if (advBtn) advBtn.scrollIntoView({ block: 'center', behavior: 'instant' });
    liftElementToSpotlight(advBtn, false);
    targetPos = 'pos-top';
    stepEl.textContent = t('tourAdvStep');
    titleEl.textContent = t('tourAdvTitle');
    descEl.textContent = t('tourAdvDesc');
    footerEl.innerHTML = `<button type="button" class="tour-card-next" onclick="endSpotlightTour()">${t('done')}</button>`;
  }

  animateFloatingCardTo(card, targetPos);
}

function startSpotlightPhase(phase) {
  clearTimeout(tourTransitionTimer);
  const card = document.getElementById('tour-floating-card');
  const portal = document.getElementById('spotlight-portal');
  const isSwitching = Boolean(spotlightPhase && phase && card.classList.contains('show'));

  if (isSwitching) {
    card.style.setProperty('--card-y', '6px');
    card.classList.remove('show');
    portal.classList.remove('show');
    tourTransitionTimer = setTimeout(() => {
      applySpotlightPhaseNow(phase);
    }, 210);
  } else {
    applySpotlightPhaseNow(phase);
  }
}

async function endSpotlightTour() {
  clearTimeout(tourTransitionTimer);
  const wasInSubPage = (currentView !== 'view-home' && currentView !== 'view-notes');
  spotlightPhase = null;
  updateBoxWindowsUI();
  lastCardPosition = 'pos-top';
  document.body.classList.remove('tour-boxes-mode');
  restoreLiftedElement();
  document.getElementById('tour-scrim').classList.remove('show');
  document.getElementById('tour-floating-card').classList.remove('show');
  if (wasInSubPage || currentView !== 'view-home') {
    await switchTab('home');
  }
  requestAnimationFrame(() => {
    const slot = document.getElementById('boxes-stage-slot');
    if (slot) {
      slot.style.margin = 'auto 0';
    }
  });
}

function handleMenuButtonClick() {
  if (spotlightPhase === 'menu_wait') {
    restoreLiftedElement();
    toggleDrawer(true);
    setTimeout(() => startSpotlightPhase('cat_space'), 260);
    return;
  }
  if (spotlightPhase) return;
  toggleDrawer(true);
}

// ==================== صفحه آموزش و فلسفه NOX (Q&A + مودال GPU) ====================
function resetGuideDemos() {
  closeGuideQaModal();
}

function ensureGuideQaModal() {
  let overlay = document.getElementById('guide-qa-modal');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'guide-qa-modal';
  overlay.className = 'guide-qa-modal-overlay';
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeGuideQaModal();
  });
  overlay.innerHTML = `
    <div class="guide-qa-modal-card" role="dialog" aria-modal="true">
      <div class="guide-qa-modal-head">
        <div class="guide-qa-modal-title-row">
          <span class="guide-qa-modal-bar"></span>
          <h2 class="guide-qa-modal-title" id="guide-qa-modal-title"></h2>
        </div>
      </div>
      <div class="guide-qa-modal-body" id="guide-qa-modal-body"></div>
      <button type="button" class="guide-qa-modal-close" id="guide-qa-modal-close" onclick="closeGuideQaModal()"></button>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

function openGuideQaModal(idx) {
  const qaList = Array.isArray(t('guideQa')) ? t('guideQa') : [];
  const item = qaList[idx];
  if (!item) return;
  const overlay = ensureGuideQaModal();
  document.getElementById('guide-qa-modal-title').textContent = item.q;
  const bodyEl = document.getElementById('guide-qa-modal-body');
  bodyEl.innerHTML = item.a;
  bodyEl.scrollTop = 0;
  document.getElementById('guide-qa-modal-close').textContent = t('gotIt');
  requestAnimationFrame(() => {
    overlay.classList.add('show');
  });
}

function closeGuideQaModal() {
  const overlay = document.getElementById('guide-qa-modal');
  if (overlay) overlay.classList.remove('show');
}

function renderGuideView() {
  const pill = document.querySelector('#view-guide .optional-pill');
  if (pill) pill.textContent = t('guidePill');
  const wrap = document.querySelector('#view-guide .subpage-wrap');
  if (!wrap) return;
  const qaList = Array.isArray(t('guideQa')) ? t('guideQa') : [];
  const chevSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
  wrap.innerHTML = `
    <h1 class="page-heading">${escapeHtml(t('menuGuide'))}</h1>
    <p class="page-sub">${escapeHtml(t('guideSub'))}</p>

    <div class="guide-qa-list">
      ${qaList.map((item, idx) => `
        <button type="button" class="guide-qa-card" onclick="openGuideQaModal(${idx})">
          <span class="guide-qa-title-wrap">
            <span class="guide-qa-dot"></span>
            <span>${escapeHtml(item.q)}</span>
          </span>
          <span class="guide-qa-chev">${chevSvg}</span>
        </button>
      `).join('')}
    </div>

    <button type="button" class="guide-replay-btn" onclick="replaySpotlightTourFromGuide()">${escapeHtml(t('replayTourBtn'))}</button>
  `;
}

// ==================== بکاپ، بازیابی و پاکسازی ====================
async function exportBackup() {
  toggleDrawer(false);
  try {
    const [settings, tasks, notes, categories, noteCategories] = await Promise.all([
      dbGetAll('settings'),
      dbGetAll('tasks'),
      dbGetAll('notes'),
      dbGetAll('categories'),
      dbGetAll('noteCategories')
    ]);

    const payload = {
      app: 'NOX',
      version: 1,
      exportedAt: Date.now(),
      data: { settings, tasks, notes, categories, noteCategories }
    };

    const jsonStr = JSON.stringify(payload, null, 2);
    const d = new Date();
    const fileName = `NOX-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;

    const plugins = window.Capacitor && window.Capacitor.Plugins;
    if (plugins && plugins.Filesystem && plugins.Share) {
      const writeRes = await plugins.Filesystem.writeFile({
        path: fileName,
        data: jsonStr,
        directory: 'CACHE',
        encoding: 'utf8'
      });
      await plugins.Share.share({
        title: 'NOX Backup',
        url: writeRes.uri,
        dialogTitle: t('backupBtn')
      });
      return;
    }

    if (window.showSaveFilePicker) {
      const handle = await window.showSaveFilePicker({
        suggestedName: fileName,
        types: [{ description: 'NOX Backup', accept: { 'application/json': ['.json'] } }]
      });
      const writable = await handle.createWritable();
      await writable.write(jsonStr);
      await writable.close();
      showToast(t('toastBackupSaved'));
      return;
    }

    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('toastBackupReady'));
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    showToast(t('toastBackupFailed'));
  }
}

function triggerRestorePicker() {
  toggleDrawer(false);
  const input = document.getElementById('restore-file-input');
  input.value = '';
  input.click();
}

const BACKUP_STORES = ['settings', 'tasks', 'notes', 'categories', 'noteCategories'];
const CURRENT_BACKUP_VERSION = 1;
const ALLOWED_SETTING_KEYS = new Set([
  'theme', 'rollingTasks', 'onboardingDone', 'language',
  'advancedMode', 'boxConfig', 'accentColor', 'wallpaperVariant', 'firstBoxHintSeen'
]);

const isValidHexColor = (c) => typeof c === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(c.trim());
const isPositiveInt = (v) => typeof v === 'number' && Number.isInteger(v) && v > 0;
const isValidTimestamp = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const sanitizeBoxId = (id, idx) => (typeof id === 'string' && /^box[1-6]$/.test(id)) ? id : ('box' + (idx + 1));

function validateBoxConfig(boxes) {
  if (!Array.isArray(boxes) || boxes.length < 1 || boxes.length > 6) {
    return { ok: false, code: 'count' };
  }
  const seenBoxIds = new Set();
  const validBoxes = [];
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (!b || typeof b !== 'object' || Array.isArray(b)) {
      return { ok: false, code: 'invalid_item', index: i };
    }
    const bid = sanitizeBoxId(b.id, i);
    if (seenBoxIds.has(bid)) {
      return { ok: false, code: 'duplicate_id', index: i };
    }
    seenBoxIds.add(bid);

    const sh = Number(b.startHour);
    const eh = Number(b.endHour);
    if (!Number.isInteger(sh) || !Number.isInteger(eh) || sh < 0 || sh > 24 || eh < 0 || eh > 24) {
      return { ok: false, code: 'invalid_hour', index: i };
    }
    if (sh < 2) {
      return { ok: false, code: 'reset_zone', index: i };
    }
    if (sh === eh) {
      return { ok: false, code: 'same_time', index: i };
    }
    if (eh < sh) {
      return { ok: false, code: 'order', index: i };
    }
    if (i > 0) {
      const prev = validBoxes[i - 1];
      if (sh < prev.startHour) {
        return { ok: false, code: 'seq', index: i, prevIndex: i - 1 };
      }
      if (sh < prev.endHour) {
        return { ok: false, code: 'overlap', index: i, prevIndex: i - 1 };
      }
    }
    validBoxes.push({ id: bid, startHour: sh, endHour: eh });
  }
  return { ok: true, boxes: validBoxes };
}

function migrateBackupPayload(parsed) {
  // Controlled migration path for older backup versions when schema evolves
  let version = parsed.version;
  let data = parsed.data;
  if (version === CURRENT_BACKUP_VERSION) {
    return data;
  }
  return null;
}

function validateAndSanitizeBackup(parsed) {
  if (!parsed || typeof parsed !== 'object' || parsed.app !== 'NOX') return null;
  if (!Number.isInteger(parsed.version) || parsed.version < 1 || parsed.version > CURRENT_BACKUP_VERSION) return null;
  if (!parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data)) return null;

  const migratedData = migrateBackupPayload(parsed);
  if (!migratedData || typeof migratedData !== 'object') return null;

  const cleanData = {};
  for (const s of BACKUP_STORES) {
    const items = migratedData[s];
    if (!Array.isArray(items)) return null;
    const seenKeys = new Set();
    const cleanList = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;

      if (s === 'settings') {
        if (typeof item.key !== 'string' || !item.key.trim()) return null;
        const key = item.key.trim();
        if (seenKeys.has(key)) return null;
        seenKeys.add(key);

        let value = item.value;
        if (key === 'boxConfig') {
          const res = validateBoxConfig(value);
          if (!res.ok) return null;
          value = res.boxes;
        }
        if (ALLOWED_SETTING_KEYS.has(key)) {
          cleanList.push({ key, value });
        }
      } else {
        if (!isPositiveInt(item.id)) return null;
        if (seenKeys.has(item.id)) return null;
        seenKeys.add(item.id);

        if (s === 'tasks') {
          if (typeof item.text !== 'string') return null;
          const catIds = Array.isArray(item.categoryIds)
            ? item.categoryIds.filter(isPositiveInt)
            : (isPositiveInt(item.categoryId) ? [item.categoryId] : []);
          const cleanTask = {
            id: item.id,
            box: sanitizeBoxId(item.box, 0),
            text: item.text,
            done: Boolean(item.done),
            archived: Boolean(item.archived),
            pinned: Boolean(item.pinned),
            categoryIds: catIds,
            createdAt: isValidTimestamp(item.createdAt) ? item.createdAt : Date.now()
          };
          if (typeof item.noxDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.noxDay)) {
            cleanTask.noxDay = item.noxDay;
          }
          cleanList.push(cleanTask);
        } else if (s === 'notes') {
          if (item.title !== undefined && typeof item.title !== 'string') return null;
          if (item.text !== undefined && typeof item.text !== 'string') return null;
          const createdAt = isValidTimestamp(item.createdAt) ? item.createdAt : Date.now();
          cleanList.push({
            id: item.id,
            title: item.title || '',
            text: item.text || '',
            categoryId: isPositiveInt(item.categoryId) ? item.categoryId : null,
            createdAt,
            updatedAt: isValidTimestamp(item.updatedAt) ? item.updatedAt : createdAt
          });
        } else if (s === 'categories') {
          if (typeof item.name !== 'string' || !item.name.trim()) return null;
          const validTpl = [];
          if (Array.isArray(item.tasks)) {
            for (const tpl of item.tasks) {
              if (!tpl || typeof tpl !== 'object' || !isPositiveInt(tpl.id) || typeof tpl.text !== 'string') return null;
              validTpl.push({ id: tpl.id, text: tpl.text });
            }
          }
          cleanList.push({
            id: item.id,
            name: item.name.trim(),
            color: isValidHexColor(item.color) ? item.color.trim() : getCategoryColor(i),
            tasks: validTpl,
            createdAt: isValidTimestamp(item.createdAt) ? item.createdAt : Date.now()
          });
        } else if (s === 'noteCategories') {
          if (typeof item.name !== 'string' || !item.name.trim()) return null;
          cleanList.push({
            id: item.id,
            name: item.name.trim(),
            color: isValidHexColor(item.color) ? item.color.trim() : getCategoryColor(i),
            createdAt: isValidTimestamp(item.createdAt) ? item.createdAt : Date.now()
          });
        }
      }
    }
    cleanData[s] = cleanList;
  }

  const validCatIds = new Set(cleanData.categories.map(c => c.id));
  const validNoteCatIds = new Set(cleanData.noteCategories.map(c => c.id));
  for (const tsk of cleanData.tasks) {
    tsk.categoryIds = tsk.categoryIds.filter(id => validCatIds.has(id));
  }
  for (const n of cleanData.notes) {
    if (n.categoryId !== null && !validNoteCatIds.has(n.categoryId)) {
      n.categoryId = null;
    }
  }
  return cleanData;
}

document.getElementById('restore-file-input').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast(t('toastInvalidBackup'));
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const cleanData = validateAndSanitizeBackup(parsed);
      if (!cleanData) {
        showToast(t('toastInvalidBackup'));
        return;
      }
      pendingRestoreData = cleanData;
      const tCount = cleanData.tasks.length;
      const nCount = cleanData.notes.length;
      document.getElementById('restore-confirm-desc').textContent = t('restoreDesc', tCount, nCount);
      document.getElementById('restore-confirm-modal').classList.add('show');
    } catch {
      showToast(t('toastBackupReadError'));
    }
  };
  reader.readAsText(file);
});

function closeRestoreConfirmModal() {
  pendingRestoreData = null;
  document.getElementById('restore-confirm-modal').classList.remove('show');
}

async function confirmRestoreBackup() {
  if (!pendingRestoreData) return;
  const data = pendingRestoreData;
  closeRestoreConfirmModal();
  try {
    for (const s of BACKUP_STORES) {
      if (!Array.isArray(data[s])) {
        throw new Error('Invalid backup structure');
      }
    }
    await new Promise((resolve, reject) => {
      const tx = db.transaction(BACKUP_STORES, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Restore aborted'));
      for (const s of BACKUP_STORES) {
        const store = tx.objectStore(s);
        store.clear();
        for (const item of data[s]) {
          store.put(item);
        }
      }
    });

    await loadAndApplyAllSettings();
    clearNoteDraft();
    openedCategoryId = null;
    editingNoteId = null;
    editorNoteCatId = null;

    await migrateOrphanedTasks();
    await syncDayAndRolling();
    await syncPinnedNotification();
    switchTab('home');
    renderBadges();
    renderNotes();
    showToast(t('toastRestoreSuccess'));
  } catch {
    showToast(t('toastRestoreError'));
  }
}

function requestPurgeAll() {
  toggleDrawer(false);
  openConfirmModal({
    title: t('purgeTitle'),
    desc: t('purgeDesc'),
    okText: t('yesDelete'),
    cancelText: t('nope'),
    onConfirm: async () => {
      await Promise.all([
        dbClear('tasks'),
        dbClear('notes'),
        dbClear('categories'),
        dbClear('noteCategories')
      ]);
      notesSearchQuery = '';
      activeNoteCatFilter = null;
      openedCategoryId = null;
      editingNoteId = null;
      editorNoteCatId = null;
      document.getElementById('notes-search-input').value = '';
      await syncPinnedNotification();
      await switchTab('home');
      renderBadges();
      renderNotes();
      showToast(t('toastPurged'));
    }
  });
}

// ==================== ریست ساعت ۰۲:۰۰ و رولینگ تسک ====================
let syncInFlight = null;

function syncDayAndRolling() {
  if (!db) return Promise.resolve(false);
  if (syncInFlight) return syncInFlight;
  syncInFlight = _runSyncDayAndRolling().finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}

async function _runSyncDayAndRolling() {
  const now = new Date();
  const currentNoxDay = getNoxDayKey(now);
  const tasks = await dbGetAll('tasks');
  const toUpdate = [];
  const toDeleteIds = [];
  let changed = false;

  for (const tsk of tasks) {
    if (tsk.archived) continue;

    const taskDay = tsk.noxDay || getNoxDayKey(new Date(tsk.createdAt || now.getTime()));
    if (taskDay !== currentNoxDay) {
      if (getTaskCatIds(tsk).length === 0) {
        toDeleteIds.push(tsk.id);
      } else {
        tsk.archived = true;
        tsk.noxDay = taskDay;
        toUpdate.push(tsk);
      }
      changed = true;
      continue;
    }

    let dirty = false;
    if (!tsk.noxDay) {
      tsk.noxDay = taskDay;
      dirty = true;
    }

    if (rollingTasksEnabled && !tsk.done) {
      const curHour = now.getHours();
      const effectiveHour = curHour < 2 ? curHour + 24 : curHour;
      let targetBox = tsk.box;
      for (let i = 0; i < activeBoxConfig.length - 1; i++) {
        const bCfg = activeBoxConfig[i];
        const nextCfg = activeBoxConfig[i + 1];
        if (targetBox === bCfg.id && effectiveHour >= bCfg.endHour && effectiveHour >= nextCfg.startHour) {
          targetBox = nextCfg.id;
        }
      }
      if (targetBox !== tsk.box) {
        tsk.box = targetBox;
        dirty = true;
        changed = true;
      }
    }

    if (dirty) toUpdate.push(tsk);
  }

  if (toUpdate.length > 0 || toDeleteIds.length > 0) {
    await new Promise((resolve, reject) => {
      const tx = db.transaction('tasks', 'readwrite');
      const store = tx.objectStore('tasks');
      for (const item of toUpdate) store.put(item);
      for (const id of toDeleteIds) store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Sync aborted'));
    });
    await syncPinnedNotification();
  }

  return changed;
}

async function runPeriodicSync() {
  try {
    updateDeviceDate();
    updateBoxWindowsUI();
    const changed = await syncDayAndRolling();
    if (changed) {
      renderBadges();
      if (currentView === 'view-categories') renderCategoriesView();
    }
    if (currentView === 'view-box-detail' && currentBoxId) {
      renderCurrentBoxTasks();
    }
  } catch (err) {
    console.error('[NOX:Sync] Periodic sync failed:', err);
  }
}

window.addEventListener('focus', runPeriodicSync);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    syncNoteDraftToStorage();
  } else {
    runPeriodicSync();
    ensureLiquidLoopRunning();
  }
});
window.addEventListener('pagehide', () => {
  syncNoteDraftToStorage();
});
setInterval(runPeriodicSync, 30000);

function updateRollingToggleUI() {
  const sw = document.getElementById('rolling-toggle-switch');
  if (sw) { sw.classList.toggle('on', rollingTasksEnabled); sw.setAttribute('aria-checked', String(rollingTasksEnabled)); }
}

async function toggleRollingTasks() {
  rollingTasksEnabled = !rollingTasksEnabled;
  updateRollingToggleUI();
  await dbPut('settings', { key: 'rollingTasks', value: rollingTasksEnabled });
  if (rollingTasksEnabled) {
    const changed = await syncDayAndRolling();
    if (changed) {
      renderBadges();
      if (currentView === 'view-box-detail') renderCurrentBoxTasks();
      if (currentView === 'view-categories') renderCategoriesView();
    }
  }
}

// ==================== مدیریت دکمه Back ====================
function handleBackAction() {
  if (spotlightPhase) {
    endSpotlightTour();
    return true;
  }
  if (document.getElementById('guide-qa-modal') && document.getElementById('guide-qa-modal').classList.contains('show')) {
    closeGuideQaModal();
    return true;
  }
  if (document.getElementById('first-box-hint-overlay').classList.contains('show')) {
    dismissFirstBoxHint();
    return true;
  }
  if (document.getElementById('confirm-modal').classList.contains('show')) {
    closeConfirmModal();
    return true;
  }
  if (document.getElementById('restore-confirm-modal').classList.contains('show')) {
    closeRestoreConfirmModal();
    return true;
  }
  if (document.getElementById('edit-task-modal').classList.contains('show')) {
    closeEditTaskModal();
    return true;
  }
  if (document.getElementById('new-task-modal').classList.contains('show')) {
    if (catPickerMode !== 'none') {
      stepBackCatPicker();
      return true;
    }
    closeNewTaskModal();
    return true;
  }
  if (document.getElementById('note-cat-modal').classList.contains('show')) {
    closeNoteCatModal();
    return true;
  }
  if (document.getElementById('drawer').classList.contains('open')) {
    toggleDrawer(false);
    return true;
  }
  if (currentView === 'view-note-editor') {
    if (!noteEditorReadOnly && isNoteEditorDirty()) {
      openConfirmModal({
        title: t('unsavedNoteTitle'),
        desc: t('unsavedNoteDesc'),
        okText: t('save'),
        cancelText: t('discardNoteAction'),
        onConfirm: async () => {
          await saveNoteFromEditor();
        },
        onCancel: async () => {
          clearNoteDraft();
          if (editingNoteId !== null) {
            await openNoteEditor(editingNoteId);
          } else {
            editingNoteId = null;
            noteEditorReadOnly = false;
            await switchTab('notes');
          }
        }
      });
      return true;
    }
    clearNoteDraft();
    if (editingNoteId !== null && !noteEditorReadOnly) {
      openNoteEditor(editingNoteId);
      return true;
    }
    editingNoteId = null;
    noteEditorReadOnly = false;
    switchTab('notes');
    return true;
  }
  if (currentView === 'view-categories' && openedCategoryId !== null) {
    openedCategoryId = null;
    renderCategoriesView();
    return true;
  }
  if (currentView === 'view-notes' && notesSearchOpen) {
    closeNotesSearch();
    return true;
  }
  if (currentView === 'view-box-config') {
    showView('view-settings');
    return true;
  }
  if (currentView === 'view-stats-slot' || currentView === 'view-stats-overall') {
    statsOverallDetailsOpen = false;
    showView('view-stats');
    renderStatsView();
    return true;
  }
  if (currentView !== 'view-home') {
    currentBoxId = null;
    openedCategoryId = null;
    switchTab('home');
    return true;
  }
  return false;
}

function setupHardwareBackButton() {
  const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (capApp && typeof capApp.addListener === 'function') {
    capApp.addListener('backButton', () => {
      const handled = handleBackAction();
      if (!handled) {
        capApp.exitApp();
      }
    });
    capApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) runPeriodicSync();
    });
  }
}

function toggleDrawer(open) {
  document.getElementById('drawer').classList.toggle('open', open);
  document.getElementById('drawer-backdrop').classList.toggle('open', open);
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') handleBackAction();
});

const ACCENT_PRESETS = {
  purple:  { dark: '#a78bfa', light: '#6d28d9', hue: '0deg',    sat: '0.96' },
  orange:  { dark: '#fb923c', light: '#c2410c', hue: '112deg',  sat: '0.98' },
  blue:    { dark: '#60a5fa', light: '#1d4ed8', hue: '-68deg',  sat: '0.95' },
  emerald: { dark: '#34d399', light: '#047857', hue: '-128deg', sat: '0.92' },
  rose:    { dark: '#fb7185', light: '#be123c', hue: '64deg',   sat: '0.96' },
  gold:    { dark: '#facc15', light: '#a16207', hue: '138deg',  sat: '0.95' }
};
let currentAccent = 'purple';

function updateAppearanceMetaUI(themeOverride) {
  const activeTheme = themeOverride || getStoredThemeSync();
  const themeLabel = activeTheme === 'light' ? t('themeLight') : t('themeDark');
  const names = t('accentNames') || {};
  const accentLabel = names[currentAccent] || currentAccent;

  const drawerBadge = document.getElementById('drawer-theme-badge');
  if (drawerBadge) drawerBadge.textContent = themeLabel;

  const statusPill = document.getElementById('appearance-status-pill');
  if (statusPill) statusPill.textContent = `${themeLabel} • ${accentLabel}`;

  const prevMode = document.getElementById('appearance-preview-mode');
  if (prevMode) prevMode.textContent = themeLabel;

  const prevAccent = document.getElementById('appearance-preview-accent');
  if (prevAccent) prevAccent.textContent = accentLabel;
}

function renderAccentSwatches() {
  const listEl = document.getElementById('accent-swatch-list');
  const names = t('accentNames') || {};
  updateAppearanceMetaUI();
  if (!listEl) return;
  const isLight = getStoredThemeSync() === 'light';
  listEl.innerHTML = Object.entries(ACCENT_PRESETS).map(([key, cfg]) => {
    const swatchHex = isLight ? cfg.light : cfg.dark;
    const selected = key === currentAccent ? 'selected' : '';
    const label = names[key] || key;
    return `
      <button type="button" class="accent-card-btn ${selected}" onclick="setAccentColor('${key}')" aria-label="${escapeHtml(label)}">
        <span class="accent-card-dot" style="background:${swatchHex};"></span>
        <span class="accent-card-name">${escapeHtml(label)}</span>
      </button>
    `;
  }).join('');
}

function applyAccentUI(accentKey, themeOverride) {
  const safeKey = ACCENT_PRESETS[accentKey] ? accentKey : 'purple';
  currentAccent = safeKey;
  const preset = ACCENT_PRESETS[safeKey];
  const activeTheme = themeOverride || getStoredThemeSync();
  const hex = activeTheme === 'light' ? preset.light : preset.dark;
  const root = document.documentElement;
  root.style.setProperty('--accent', hex);
  root.style.setProperty('--accent-soft', `color-mix(in srgb, ${hex} 16%, transparent)`);
  root.style.setProperty('--wallpaper-hue', preset.hue);
  root.style.setProperty('--wallpaper-sat', preset.sat);
  renderAccentSwatches();
}

async function setAccentColor(accentKey) {
  applyAccentUI(accentKey);
  await dbPut('settings', { key: 'accentColor', value: currentAccent });
}

function normalizeTheme(theme) {
  return theme === 'light' ? 'light' : 'dark';
}

function applyThemeUI(theme) {
  const safeTheme = normalizeTheme(theme);
  document.documentElement.setAttribute('data-theme', safeTheme);
  document.querySelectorAll('.theme-mode-card').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.setTheme === safeTheme);
  });
  applyAccentUI(currentAccent, safeTheme);
  if (window.NoxNativePin && typeof window.NoxNativePin.setNavBarTheme === 'function') {
    try { window.NoxNativePin.setNavBarTheme(safeTheme === 'light'); } catch {}
  }
}

let currentWallpaperVariant = 1;

function getCurrentWallpaperSrc(themeOverride) {
  const activeTheme = normalizeTheme(themeOverride || getStoredThemeSync());
  if (activeTheme === 'light') {
    return currentWallpaperVariant === 2 ? './lightwarm2bg.png' : './lightwarmbg.png';
  }
  return currentWallpaperVariant === 2 ? './darkperp2bg.png' : './darkperpbg.png';
}

function applyWallpaperVariantUI(variantOverride) {
  const v = Number(variantOverride || currentWallpaperVariant) === 2 ? 2 : 1;
  currentWallpaperVariant = v;
  const root = document.documentElement;
  root.setAttribute('data-wp-var', String(v));
  root.style.setProperty('--dark-wallpaper', `url('${v === 2 ? './darkperp2bg.png' : './darkperpbg.png'}')`);
  root.style.setProperty('--light-wallpaper', `url('${v === 2 ? './lightwarm2bg.png' : './lightwarmbg.png'}')`);
  const b1 = document.getElementById('bg-var-1');
  const b2 = document.getElementById('bg-var-2');
  if (b1) b1.classList.toggle('selected', v === 1);
  if (b2) b2.classList.toggle('selected', v === 2);
}

async function setWallpaperVariant(variant) {
  applyWallpaperVariantUI(variant);
  await dbPut('settings', { key: 'wallpaperVariant', value: currentWallpaperVariant });
}

async function setTheme(theme) {
  const safeTheme = normalizeTheme(theme);
  applyThemeUI(safeTheme);
  await dbPut('settings', { key: 'theme', value: safeTheme });
  renderHomeBoxesDOM();
  renderBadges();
  if (currentView === 'view-box-config') renderBoxConfigPage();
}

function updateWallpapersState(viewId) {
  const darkWp = document.getElementById('wallpaper-dark');
  const lightWp = document.getElementById('wallpaper-light');
  const isHome = (viewId === 'view-home');
  const isNotes = (viewId === 'view-notes');

  [darkWp, lightWp].forEach(wp => {
    wp.classList.remove('dimmed', 'notes-mode');
    if (isNotes) {
      wp.classList.add('notes-mode');
    } else if (!isHome) {
      wp.classList.add('dimmed');
    }
  });
}

let viewAnimTimer = null;

function showView(viewId) {
  if (currentView === 'view-guide' && viewId !== 'view-guide') {
    resetGuideDemos();
  }
  currentView = viewId;
  clearTimeout(viewAnimTimer);
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active', 'view-entering', 'view-animating'));
  const targetView = document.getElementById(viewId);
  if (targetView) {
    targetView.classList.add('view-entering', 'active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (currentView !== viewId) return;
        targetView.classList.add('view-animating');
        targetView.classList.remove('view-entering');
        viewAnimTimer = setTimeout(() => {
          targetView.classList.remove('view-animating');
        }, 380);
      });
    });
  }
  const isMain = (viewId === 'view-home' || viewId === 'view-notes');
  updateWallpapersState(viewId);
  document.getElementById('main-top-bar').style.display = (viewId === 'view-home') ? 'flex' : 'none';
  document.getElementById('bottom-nav-wrap').classList.toggle('nav-hidden', !isMain);
  document.getElementById('fab-new-note').classList.toggle('visible', viewId === 'view-notes');
  const canAddTask = (viewId === 'view-box-detail' && currentBoxId && !getBoxLockState(currentBoxId).locked);
  document.getElementById('fab-new-task').classList.toggle('visible', canAddTask);
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (viewId === 'view-home') ensureLiquidLoopRunning();
}

async function switchTab(tab) {
  document.getElementById('bottom-nav').setAttribute('data-active', tab);
  document.getElementById('nav-home').classList.toggle('active', tab === 'home');
  document.getElementById('nav-notes').classList.toggle('active', tab === 'notes');
  if (tab === 'home') {
    currentBoxId = null;
    showView('view-home');
    renderBadges();
    syncDayAndRolling().then(changed => { if (changed) renderBadges(); });
  } else {
    showView('view-notes');
    renderNotes();
  }
}

async function openSubPage(page) {
  const wasWaitingForSettings = (spotlightPhase === 'settings_wait' && page === 'settings');
  if (wasWaitingForSettings) {
    restoreLiftedElement();
  }
  toggleDrawer(false);
  syncDayAndRolling();
  if (page === 'appearance') {
    applyThemeUI(getStoredThemeSync());
    showView('view-appearance');
  } else if (page === 'categories') {
    openedCategoryId = null;
    showView('view-categories');
    renderCategoriesView();
  } else if (page === 'stats') {
    showView('view-stats');
    renderStatsView();
  } else if (page === 'guide') {
    renderGuideView();
    showView('view-guide');
  } else if (page === 'settings') {
    updateRollingToggleUI();
    showView('view-settings');
    if (wasWaitingForSettings) {
      startSpotlightPhase('advanced');
    }
  }
}

function goBack() {
  handleBackAction();
}

async function openBox(boxId) {
  currentBoxId = boxId;
  const meta = getBoxMeta(boxId);
  const detailView = document.getElementById('view-box-detail');
  detailView.style.setProperty('--active-box-color', 'var(--accent)');
  detailView.style.setProperty('--active-box-rim', 'color-mix(in srgb, var(--accent) 45%, transparent)');
  detailView.style.setProperty('--active-box-glow', 'var(--accent-soft)');

  const fabTask = document.getElementById('fab-new-task');
  fabTask.style.setProperty('--fab-task-bg', 'var(--accent)');

  document.getElementById('detail-icon').innerHTML = meta.icon;
  document.getElementById('detail-title').textContent = meta.title;
  document.getElementById('detail-time').textContent = meta.time;
  showView('view-box-detail');
  renderCurrentBoxTasks();
  if (!firstBoxHintSeen && !spotlightPhase && !getBoxLockState(boxId).locked) {
    const ov = document.getElementById('first-box-hint-overlay');
    if (ov) ov.classList.add('show');
  }
  syncDayAndRolling().then(changed => { if (changed && currentBoxId === boxId) renderCurrentBoxTasks(); });
}

async function dismissFirstBoxHint() {
  const ov = document.getElementById('first-box-hint-overlay');
  if (ov) ov.classList.remove('show');
  if (!firstBoxHintSeen) {
    firstBoxHintSeen = true;
    try { await dbPut('settings', { key: 'firstBoxHintSeen', value: true }); } catch {}
  }
}

function updateBoxWindowsUI(dateObj = new Date()) {
  const allActiveInTour = Boolean(spotlightPhase);
  activeBoxConfig.forEach(cfg => {
    const row = document.getElementById('box-row-' + cfg.id);
    if (!row) return;
    const locked = allActiveInTour ? false : getBoxLockState(cfg.id, dateObj).locked;
    row.classList.toggle('inactive-window', locked);
  });
  updateTimelineRailGradient(dateObj);
}

async function renderBadges() {
  updateBoxWindowsUI();
  const tasks = (await dbGetAll('tasks')).filter(tsk => !tsk.archived);
  activeBoxConfig.forEach(cfg => {
    const list = tasks.filter(tsk => tsk.box === cfg.id);
    const done = list.filter(tsk => tsk.done).length;
    const badge = document.getElementById('badge-' + cfg.id);
    const fill = document.getElementById('progress-fill-' + cfg.id);
    if (badge) {
      badge.textContent = `${fmtNum(done)}/${fmtNum(list.length)}`;
      badge.classList.add('show');
    }
    if (fill) {
      const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
      fill.style.width = `${pct}%`;
    }
  });
}

async function renderCurrentBoxTasks() {
  if (!currentBoxId) return;
  const lockState = getBoxLockState(currentBoxId);
  const locked = lockState.locked;

  const statusPill = document.getElementById('detail-status-pill');
  statusPill.style.display = locked ? 'inline-flex' : 'none';
  if (locked) {
    statusPill.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>${escapeHtml(lockState.reason)}`;
  }

  if (currentView === 'view-box-detail') {
    document.getElementById('fab-new-task').classList.toggle('visible', !locked);
  }
  if (locked && document.getElementById('new-task-modal').classList.contains('show')) {
    closeNewTaskModal();
  }
  if (locked && document.getElementById('edit-task-modal').classList.contains('show')) {
    closeEditTaskModal();
  }

  const [allTasks, categories] = await Promise.all([dbGetAll('tasks'), dbGetAll('categories')]);
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]));
  const tasks = allTasks.filter(tsk => !tsk.archived && tsk.box === currentBoxId);
  const doneCount = tasks.filter(tsk => tsk.done).length;
  document.getElementById('detail-progress').textContent = `${fmtNum(doneCount)}/${fmtNum(tasks.length)}`;

  const listEl = document.getElementById('detail-task-list');
  if (tasks.length === 0) {
    listEl.innerHTML = locked
      ? `<li class="empty-msg">${escapeHtml(lockState.reason)}${t('boxEmptyLocked')}</li>`
      : `<li class="empty-msg">${t('boxEmptyOpen')}</li>`;
    return;
  }

  const access = getBoxAccess(currentBoxId);

  listEl.innerHTML = tasks.map(task => {
    const cats = getTaskCatIds(task).map(id => catMap[id]).filter(Boolean);
    const delIconSvg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path></svg>';
    const canEditThisTask = access.canEdit && getTaskCatIds(task).length === 0;
    let actionsHtml = '';
    if (canEditThisTask && access.canDelete) {
      actionsHtml = `
        <div class="task-actions">
          <button type="button" class="del-btn" onclick="event.stopPropagation(); openEditTaskModal(${task.id})" aria-label="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
          </button>
          <button type="button" class="del-btn" onclick="event.stopPropagation(); requestDeleteTask(${task.id})" aria-label="Delete">
            ${delIconSvg}
          </button>
        </div>
      `;
    } else if (access.canDelete) {
      const delStyle = access.isPast ? ' style="color: var(--danger); opacity: 1;"' : '';
      actionsHtml = `
        <div class="task-actions">
          <button type="button" class="del-btn"${delStyle} onclick="event.stopPropagation(); requestDeleteTask(${task.id})" aria-label="Delete">
            ${delIconSvg}
          </button>
        </div>
      `;
    }

    const toggleAttr = access.canToggle ? `onclick="toggleTask(${task.id}, ${!task.done})"` : '';
    return `
      <li class="task-item ${task.done ? 'done' : ''} ${access.isFuture ? 'task-locked-future' : ''}" data-task-id="${task.id}">
        <button type="button" class="check-btn" ${toggleAttr} ${access.canToggle ? '' : 'disabled'} aria-label="Check">
          ${task.done ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
        </button>
        <div class="task-content" ${toggleAttr}>
          <span class="task-text">${task.pinned ? '<span class="task-pin-icon" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M16 3a1 1 0 0 1 .71.29l4 4a1 1 0 0 1-.42 1.66l-3.79 1.08-3.09 3.09 1.3 4.54a1 1 0 0 1-1.67.97L9.5 15.09 4.71 19.88a1 1 0 0 1-1.42-1.42l4.79-4.79-3.54-3.54a1 1 0 0 1 .97-1.67l4.54 1.3 3.09-3.09 1.08-3.79A1 1 0 0 1 16 3z"/></svg></span>' : ''}${escapeHtml(task.text)}</span>
          ${cats.length ? `<div class="task-cat-tags">${cats.map(c => `<span class="task-cat-tag" style="color:${c.color}">${escapeHtml(c.name)}</span>`).join('')}</div>` : ''}
        </div>
        ${actionsHtml}
      </li>
    `;
  }).join('');
  if (access.canPin) {
    attachLongPressHandlers(listEl);
  }
}

// ==================== مودال نوشتن تسک جدید و انتخاب از دسته‌بندی ====================
function setCatPickerUI() {
  const createForm = document.getElementById('new-task-create-form');
  const pickerForm = document.getElementById('new-task-cat-picker-form');
  const heading = document.getElementById('new-task-modal-heading');
  const btnLabel = document.getElementById('btn-pick-from-cat-label');

  if (catPickerMode === 'none') {
    createForm.style.display = 'block';
    pickerForm.style.display = 'none';
    heading.textContent = t('writeTask');
    btnLabel.textContent = t('pickFromCat');
  } else {
    createForm.style.display = 'none';
    pickerForm.style.display = 'block';
    heading.textContent = catPickerMode === 'categories' ? t('selectCat') : t('selectTask');
    btnLabel.textContent = t('writeNew');
  }
}

async function renderCatPickerList() {
  const listEl = document.getElementById('cat-picker-list');
  if (catPickerMode === 'categories') {
    const categories = await dbGetAll('categories');
    if (categories.length === 0) {
      listEl.innerHTML = `<div class="empty-msg" style="padding: 20px 8px;">${t('noCatsForPick')}</div>`;
      return;
    }
    listEl.innerHTML = categories.map(c => {
      const count = Array.isArray(c.tasks) ? c.tasks.length : 0;
      return `
        <button type="button" class="past-done-item" onclick="selectCategoryForTaskPick(${c.id})">
          <span style="display:inline-flex; align-items:center; gap:8px; flex:1;">
            <span class="cat-pill-dot" style="background:${c.color}"></span>
            <span class="past-done-text">${escapeHtml(c.name)}</span>
          </span>
          <span class="past-done-add">${t('catCountLabel', count)}</span>
        </button>
      `;
    }).join('');
  } else if (catPickerMode === 'tasks') {
    const cat = await dbGet('categories', catPickerSelectedCatId);
    const items = (cat && Array.isArray(cat.tasks)) ? cat.tasks : [];
    if (items.length === 0) {
      listEl.innerHTML = `<div class="empty-msg" style="padding: 20px 8px;">${t('noTasksInCatForPick')}</div>`;
      return;
    }
    listEl.innerHTML = items.map(item => `
      <button type="button" class="past-done-item" onclick="pickTaskFromCategory(${cat.id}, ${item.id})">
        <span class="past-done-text">${escapeHtml(item.text)}</span>
        <span class="past-done-add">${t('addToToday')}</span>
      </button>
    `).join('');
  }
}

async function toggleCatPickerMode() {
  if (catPickerMode === 'none') {
    catPickerMode = 'categories';
    catPickerSelectedCatId = null;
    setCatPickerUI();
    await renderCatPickerList();
  } else {
    catPickerMode = 'none';
    catPickerSelectedCatId = null;
    setCatPickerUI();
  }
}

async function selectCategoryForTaskPick(catId) {
  catPickerSelectedCatId = catId;
  catPickerMode = 'tasks';
  setCatPickerUI();
  await renderCatPickerList();
}

async function stepBackCatPicker() {
  if (catPickerMode === 'tasks') {
    catPickerMode = 'categories';
    catPickerSelectedCatId = null;
    setCatPickerUI();
    await renderCatPickerList();
  } else {
    catPickerMode = 'none';
    catPickerSelectedCatId = null;
    setCatPickerUI();
  }
}

async function pickTaskFromCategory(catId, itemId) {
  if (!currentBoxId || getBoxLockState(currentBoxId).locked) {
    closeNewTaskModal();
    renderCurrentBoxTasks();
    return;
  }
  const cat = await dbGet('categories', catId);
  const item = cat && Array.isArray(cat.tasks) ? cat.tasks.find(x => x.id === itemId) : null;
  if (!item) return;

  await dbAdd('tasks', {
    box: currentBoxId,
    text: item.text,
    done: false,
    archived: false,
    noxDay: getNoxDayKey(new Date()),
    categoryIds: [catId],
    createdAt: Date.now()
  });
  closeNewTaskModal();
  renderCurrentBoxTasks();
  renderBadges();
  showToast(t('toastTaskAddedToday'));
}

async function openNewTaskModal() {
  if (!currentBoxId || getBoxLockState(currentBoxId).locked) return;
  catPickerMode = 'none';
  catPickerSelectedCatId = null;
  document.getElementById('new-task-name-input').value = '';
  setCatPickerUI();

  const meta = getBoxMeta(currentBoxId);
  document.getElementById('new-task-modal-box-name').textContent = `${meta.title} (${meta.time})`;

  document.getElementById('new-task-modal').classList.add('show');
  setTimeout(() => document.getElementById('new-task-name-input').focus(), 100);
}

function closeNewTaskModal() {
  catPickerMode = 'none';
  catPickerSelectedCatId = null;
  document.getElementById('new-task-modal').classList.remove('show');
}

async function submitNewTaskModal() {
  if (isSubmitting) return;
  if (!currentBoxId || getBoxLockState(currentBoxId).locked) {
    closeNewTaskModal();
    renderCurrentBoxTasks();
    return;
  }
  const input = document.getElementById('new-task-name-input');
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  isSubmitting = true;
  try {
    await dbAdd('tasks', {
      box: currentBoxId,
      text,
      done: false,
      archived: false,
      noxDay: getNoxDayKey(new Date()),
      categoryIds: [],
      createdAt: Date.now()
    });
    closeNewTaskModal();
    renderCurrentBoxTasks();
    renderBadges();
  } finally {
    isSubmitting = false;
  }
}

document.getElementById('new-task-name-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitNewTaskModal();
});

async function openEditTaskModal(id) {
  const task = await dbGet('tasks', id);
  if (!task || getTaskCatIds(task).length > 0 || (!task.archived && getBoxLockState(task.box).locked)) {
    renderCurrentBoxTasks();
    return;
  }
  editingTplTask = null;
  editingTaskId = id;
  const input = document.getElementById('edit-task-name-input');
  input.value = task.text || '';
  document.getElementById('edit-task-modal').classList.add('show');
  setTimeout(() => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, 100);
}

async function openEditTemplateTaskModal(catId, itemId) {
  const cat = await dbGet('categories', catId);
  const item = (cat && Array.isArray(cat.tasks)) ? cat.tasks.find(x => x.id === itemId) : null;
  if (!item) return;
  editingTaskId = null;
  editingTplTask = { catId, itemId };
  const input = document.getElementById('edit-task-name-input');
  input.value = item.text || '';
  document.getElementById('edit-task-modal').classList.add('show');
  setTimeout(() => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, 100);
}

function closeEditTaskModal() {
  editingTaskId = null;
  editingTplTask = null;
  document.getElementById('edit-task-modal').classList.remove('show');
}

async function submitEditTaskModal() {
  const input = document.getElementById('edit-task-name-input');
  const newText = input.value.trim();
  if (!newText) {
    input.focus();
    return;
  }

  if (editingTplTask !== null) {
    const { catId, itemId } = editingTplTask;
    const cat = await dbGet('categories', catId);
    const item = (cat && Array.isArray(cat.tasks)) ? cat.tasks.find(x => x.id === itemId) : null;
    if (!item) {
      closeEditTaskModal();
      return;
    }
    const oldText = (item.text || '').trim();
    item.text = newText;
    await dbPut('categories', cat);

    if (oldText && oldText !== newText) {
      const allTasks = await dbGetAll('tasks');
      const toUpdate = allTasks.filter(tsk => getTaskCatIds(tsk).includes(catId) && (tsk.text || '').trim() === oldText);
      for (const tsk of toUpdate) {
        tsk.text = newText;
        await dbPut('tasks', tsk);
      }
      if (toUpdate.some(tsk => tsk.pinned && !tsk.archived && !tsk.done)) {
        await syncPinnedNotification();
      }
    }

    closeEditTaskModal();
    renderCategoriesView();
    showToast(t('toastTaskEdited'));
    return;
  }

  if (editingTaskId === null) return;
  const task = await dbGet('tasks', editingTaskId);
  if (!task || getTaskCatIds(task).length > 0 || (!task.archived && getBoxLockState(task.box).locked)) {
    closeEditTaskModal();
    renderCurrentBoxTasks();
    return;
  }
  task.text = newText;
  await dbPut('tasks', task);
  if (task.pinned && !task.archived && !task.done) {
    await syncPinnedNotification();
  }
  closeEditTaskModal();
  renderCurrentBoxTasks();
  showToast(t('toastTaskEdited'));
}

document.getElementById('edit-task-name-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitEditTaskModal();
});

let pinnedNotifListenerBound = false;
let pinnedChannelReady = false;

function isExpectedPermissionError(err) {
  const msg = String((err && (err.message || err.code || err)) || '').toLowerCase();
  return msg.includes('permission') || msg.includes('denied') || msg.includes('not allowed');
}

function bindPinnedNotificationPersistence(lnPlugin) {
  if (pinnedNotifListenerBound || !lnPlugin || typeof lnPlugin.addListener !== 'function') return;
  pinnedNotifListenerBound = true;
  try {
    lnPlugin.addListener('localNotificationActionPerformed', async (event) => {
      const nid = event && event.notification && event.notification.id;
      if (nid === 9001) {
        await syncPinnedNotification(true);
      }
    });
  } catch (err) {
    console.error('[NOX:Notif] Failed to bind notification listener:', err);
  }
}

async function ensurePinnedChannel(lnPlugin) {
  if (pinnedChannelReady || !lnPlugin || typeof lnPlugin.createChannel !== 'function') return;
  try {
    await lnPlugin.createChannel({
      id: 'nox_pinned_tasks',
      name: 'Pinned Tasks',
      description: 'Ongoing pinned tasks from NOX',
      importance: 3,
      visibility: 1,
      vibration: false
    });
    pinnedChannelReady = true;
  } catch (err) {
    console.error('[NOX:Notif] Failed to create notification channel:', err);
  }
}

async function syncPinnedNotification(forceReSchedule = false) {
  const allTasks = await dbGetAll('tasks');
  const pinned = allTasks.filter(tsk => !tsk.archived && tsk.pinned && !tsk.done);
  const bodyLines = pinned.length === 1
    ? `• ${pinned[0].text}`
    : pinned.map((p, idx) => `${fmtNum(idx + 1)}. ${p.text}`).join('\n');

  // 1) Native Android JavascriptInterface bridge (instant NotificationCompat ongoing notification)
  if (window.NoxNativePin && typeof window.NoxNativePin.syncPinned === 'function') {
    try {
      window.NoxNativePin.syncPinned(
        pinned.length > 0 ? t('pinnedNotifTitle') : '',
        pinned.length > 0 ? bodyLines : '',
        pinned.length
      );
      return;
    } catch (err) {
      if (!isExpectedPermissionError(err)) {
        console.error('[NOX:Notif] Native pin bridge error:', err);
      }
    }
  }

  // 2) Capacitor LocalNotifications plugin (if installed)
  const lnPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  if (lnPlugin && typeof lnPlugin.schedule === 'function') {
    bindPinnedNotificationPersistence(lnPlugin);
    try {
      if (pinned.length > 0 && typeof lnPlugin.checkPermissions === 'function') {
        const curPerm = await lnPlugin.checkPermissions().catch((err) => {
          console.error('[NOX:Notif] checkPermissions failed:', err);
          return null;
        });
        if (curPerm && curPerm.display !== 'granted' && typeof lnPlugin.requestPermissions === 'function') {
          const reqPerm = await lnPlugin.requestPermissions().catch((err) => {
            if (!isExpectedPermissionError(err)) {
              console.error('[NOX:Notif] requestPermissions failed:', err);
            }
            return null;
          });
          if (reqPerm && reqPerm.display === 'denied') return;
        }
      }

      if (pinned.length === 0) {
        if (typeof lnPlugin.cancel === 'function') {
          await lnPlugin.cancel({ notifications: [{ id: 9001 }] }).catch((err) => {
            console.error('[NOX:Notif] Failed to cancel pinned notification:', err);
          });
        }
        return;
      }

      await ensurePinnedChannel(lnPlugin);
      if (forceReSchedule && typeof lnPlugin.cancel === 'function') {
        await lnPlugin.cancel({ notifications: [{ id: 9001 }] }).catch((err) => {
          console.error('[NOX:Notif] Failed to clear notification before reschedule:', err);
        });
      }

      await lnPlugin.schedule({
        notifications: [{
          id: 9001,
          channelId: 'nox_pinned_tasks',
          title: t('pinnedNotifTitle'),
          body: bodyLines,
          largeBody: bodyLines,
          summaryText: `${fmtNum(pinned.length)} ${currentLang === 'fa' ? 'تسک فعال' : 'active'}`,
          ongoing: true,
          autoCancel: false,
          silent: true
        }]
      });
      return;
    } catch (err) {
      if (!isExpectedPermissionError(err)) {
        console.error('[NOX:Notif] LocalNotifications sync failed:', err);
      }
    }
  }

  // 3) Standard Web Notification fallback if granted in WebView
  if (typeof Notification !== 'undefined') {
    try {
      if (pinned.length === 0) return;
      if (Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => {});
      }
      if (Notification.permission === 'granted') {
        new Notification(t('pinnedNotifTitle'), {
          body: bodyLines,
          tag: 'nox-pinned-tasks',
          renotify: true,
          requireInteraction: true
        });
      }
    } catch (err) {
      if (!isExpectedPermissionError(err)) {
        console.error('[NOX:Notif] Web Notification fallback failed:', err);
      }
    }
  }
}

async function promptPinTask(taskId) {
  const task = await dbGet('tasks', taskId);
  if (!task) return;
  if (!task.archived && !getBoxAccess(task.box).canPin) return;
  const isPinned = !!task.pinned;
  openConfirmModal({
    title: isPinned ? t('unpinTaskTitle') : t('pinTaskTitle'),
    desc: isPinned ? t('unpinTaskDesc') : t('pinTaskDesc'),
    okText: isPinned ? t('unpinAction') : t('pinAction'),
    cancelText: t('cancel'),
    onConfirm: async () => {
      task.pinned = !isPinned;
      await dbPut('tasks', task);
      renderCurrentBoxTasks();
      showToast(task.pinned ? t('toastPinned') : t('toastUnpinned'));
      await syncPinnedNotification();
    }
  });
}

function attachLongPressHandlers(listEl) {
  if (!listEl) return;
  listEl.querySelectorAll('.task-item[data-task-id]').forEach(el => {
    let pressTimer = null;
    let triggered = false;
    let startX = 0;
    let startY = 0;
    const tid = Number(el.dataset.taskId);

    const isInteractiveChild = (target) => Boolean(target && target.closest('button'));

    const startPress = (ev) => {
      if (isInteractiveChild(ev.target)) return;
      if (ev.touches && ev.touches[0]) {
        startX = ev.touches[0].clientX;
        startY = ev.touches[0].clientY;
      } else {
        startX = ev.clientX || 0;
        startY = ev.clientY || 0;
      }
      triggered = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        triggered = true;
        if (window.getSelection) {
          try { window.getSelection().removeAllRanges(); } catch {}
        }
        promptPinTask(tid);
      }, 380);
    };

    const movePress = (ev) => {
      if (!pressTimer || !ev.touches || !ev.touches[0]) return;
      const dx = Math.abs(ev.touches[0].clientX - startX);
      const dy = Math.abs(ev.touches[0].clientY - startY);
      if (dx > 12 || dy > 12) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };

    const cancelPress = () => {
      clearTimeout(pressTimer);
      pressTimer = null;
    };

    el.addEventListener('touchstart', startPress, { passive: true });
    el.addEventListener('touchmove', movePress, { passive: true });
    el.addEventListener('touchend', cancelPress, { passive: true });
    el.addEventListener('touchcancel', cancelPress, { passive: true });
    el.addEventListener('mousedown', startPress);
    el.addEventListener('mouseup', cancelPress);
    el.addEventListener('mouseleave', cancelPress);
    el.addEventListener('contextmenu', (ev) => {
      if (isInteractiveChild(ev.target)) return;
      ev.preventDefault();
      triggered = true;
      clearTimeout(pressTimer);
      promptPinTask(tid);
    });
    el.addEventListener('click', (ev) => {
      if (triggered) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        triggered = false;
      }
    }, true);
  });
}

async function toggleTask(id, done) {
  const task = await dbGet('tasks', id);
  if (!task) return;
  if (!task.archived && !getBoxAccess(task.box).canToggle) {
    renderCurrentBoxTasks();
    return;
  }
  task.done = done;
  if (done && task.pinned) task.pinned = false;
  await dbPut('tasks', task);
  await syncPinnedNotification();
  renderCurrentBoxTasks();
  renderBadges();
}

function requestDeleteTask(id) {
  openConfirmModal({
    title: t('deleteTaskTitle'),
    desc: t('deleteTaskDesc'),
    okText: t('yesDelete'),
    cancelText: t('nope'),
    onConfirm: async () => {
      const task = await dbGet('tasks', id);
      if (!task) {
        await renderCurrentBoxTasks();
        return;
      }
      if (!task.archived && !getBoxAccess(task.box).canDelete) {
        await renderCurrentBoxTasks();
        return;
      }
      await animateRemoveElement(`.task-item[data-task-id="${id}"]`);
      await dbDelete('tasks', id);
      await syncPinnedNotification();
      await renderCurrentBoxTasks();
      await renderBadges();
      showToast(t('toastTaskDeleted'));
    }
  });
}

// ==================== یادداشت‌ها ====================
function toggleNotesSearch() {
  if (notesSearchOpen) {
    closeNotesSearch();
  } else {
    notesSearchOpen = true;
    document.getElementById('notes-search-wrap').classList.add('open');
    document.getElementById('notes-search-toggle').classList.add('active');
    setTimeout(() => document.getElementById('notes-search-input').focus(), 80);
  }
}

function closeNotesSearch() {
  notesSearchOpen = false;
  notesSearchQuery = '';
  document.getElementById('notes-search-input').value = '';
  document.getElementById('notes-search-wrap').classList.remove('open');
  document.getElementById('notes-search-toggle').classList.remove('active');
  renderNotes();
}

function clearOrCloseNotesSearch() {
  const inp = document.getElementById('notes-search-input');
  if (inp.value) {
    inp.value = '';
    notesSearchQuery = '';
    renderNotes();
    inp.focus();
  } else {
    closeNotesSearch();
  }
}

function onNotesSearchInput(val) {
  notesSearchQuery = val;
  renderNotes();
}

function setNoteCatFilter(catId) {
  activeNoteCatFilter = (activeNoteCatFilter === catId) ? null : catId;
  renderNotes();
}

async function renderNotes() {
  const [notes, noteCats] = await Promise.all([dbGetAll('notes'), dbGetAll('noteCategories')]);
  const catMap = Object.fromEntries(noteCats.map(c => [c.id, c]));

  document.getElementById('notes-count').textContent = fmtNum(notes.length);

  const hasNotes = notes.length > 0;
  const searchToggleBtn = document.getElementById('notes-search-toggle');
  searchToggleBtn.classList.toggle('visible', hasNotes);

  if (!hasNotes) {
    notesSearchOpen = false;
    notesSearchQuery = '';
    activeNoteCatFilter = null;
    document.getElementById('notes-search-input').value = '';
    document.getElementById('notes-search-wrap').classList.remove('open');
    searchToggleBtn.classList.remove('active');
  }

  const filterBar = document.getElementById('note-filter-bar');
  if (hasNotes && noteCats.length > 0) {
    filterBar.classList.add('visible');
    filterBar.innerHTML = `
      <button class="note-filter-chip ${activeNoteCatFilter === null ? 'active' : ''}" onclick="setNoteCatFilter(null)">${t('all')}</button>
      ${noteCats.map(c => `
        <button class="note-filter-chip ${activeNoteCatFilter === c.id ? 'active' : ''}" onclick="setNoteCatFilter(${c.id})">
          <span class="cat-pill-dot" style="background:${c.color}"></span>
          ${escapeHtml(c.name)}
        </button>
      `).join('')}
    `;
  } else {
    filterBar.classList.remove('visible');
    filterBar.innerHTML = '';
    activeNoteCatFilter = null;
  }

  const container = document.getElementById('notes-list');
  if (!hasNotes) {
    container.innerHTML = `<div class="empty-msg">${t('noNotesYet')}</div>`;
    return;
  }

  let filtered = notes.slice().sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));

  if (activeNoteCatFilter !== null) {
    filtered = filtered.filter(n => n.categoryId === activeNoteCatFilter);
  }

  const q = normalizeStr(notesSearchQuery);
  if (q) {
    filtered = filtered.filter(n => {
      const catName = (n.categoryId && catMap[n.categoryId]) ? catMap[n.categoryId].name : '';
      return normalizeStr(n.title).includes(q) || normalizeStr(n.text).includes(q) || normalizeStr(catName).includes(q);
    });
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-msg">${t('noNotesFound')}</div>`;
    return;
  }

  container.innerHTML = filtered.map(note => {
    const dateStr = formatReadableDate(new Date(note.createdAt));
    const cat = note.categoryId ? catMap[note.categoryId] : null;
    const hasTitle = note.title && note.title.trim().length > 0;

    return `
      <div class="note-card" data-note-id="${note.id}" onclick="openNoteEditor(${note.id})">
        <div class="note-card-head">
          <div class="note-card-title">${hasTitle ? escapeHtml(note.title) : t('untitledNote')}</div>
          <button class="del-btn" onclick="event.stopPropagation(); requestDeleteNote(${note.id})" aria-label="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path></svg>
          </button>
        </div>
        ${note.text ? `<div class="note-card-body">${escapeHtml(note.text)}</div>` : ''}
        <div class="note-card-foot">
          <div class="note-foot-tags">
            ${cat ? `<span class="note-cat-badge" style="color:${cat.color}; background:${cat.color}20"><span class="cat-pill-dot" style="background:${cat.color}; width:6px; height:6px;"></span>${escapeHtml(cat.name)}</span>` : ''}
          </div>
          <span class="note-date-pill">${dateStr}</span>
        </div>
      </div>
    `;
  }).join('');
}

async function updateEditorCatTriggerUI() {
  const labelEl = document.getElementById('editor-cat-label');
  const triggerEl = document.getElementById('editor-cat-trigger');
  if (editorNoteCatId) {
    const cat = await dbGet('noteCategories', editorNoteCatId);
    if (cat) {
      labelEl.textContent = cat.name;
      triggerEl.style.color = cat.color;
      triggerEl.style.borderColor = cat.color + '66';
      triggerEl.style.background = cat.color + '18';
      return;
    }
    editorNoteCatId = null;
  }
  labelEl.textContent = t('catOptional');
  triggerEl.style.color = '';
  triggerEl.style.borderColor = '';
  triggerEl.style.background = '';
}

async function renderNoteReadonlyView(note) {
  const titleEl = document.getElementById('readonly-note-title');
  const bodyEl = document.getElementById('readonly-note-body');
  const dateEl = document.getElementById('readonly-note-date');
  const catEl = document.getElementById('readonly-note-cat');

  const hasTitle = note.title && note.title.trim().length > 0;
  titleEl.textContent = hasTitle ? note.title : t('untitledNote');
  bodyEl.textContent = note.text || '';
  dateEl.textContent = formatReadableDate(new Date(note.createdAt));

  if (note.categoryId) {
    const cat = await dbGet('noteCategories', note.categoryId);
    if (cat) {
      catEl.innerHTML = `<span class="note-cat-badge" style="color:${cat.color}; background:${cat.color}20"><span class="cat-pill-dot" style="background:${cat.color}; width:6px; height:6px;"></span>${escapeHtml(cat.name)}</span>`;
    } else {
      catEl.innerHTML = '';
    }
  } else {
    catEl.innerHTML = '';
  }
}

const NOTE_COPY_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
const NOTE_CHECK_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
let copyBtnFeedbackTimer = null;

function ensureNoteCopyButton() {
  let btn = document.getElementById('editor-copy-btn');
  if (btn) return btn;
  const editBtn = document.getElementById('editor-edit-btn');
  const parent = editBtn ? editBtn.parentElement : document.querySelector('#view-note-editor .editor-actions-left');
  if (!parent) return null;
  btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'editor-copy-btn';
  btn.className = 'btn-note-copy';
  btn.setAttribute('aria-label', t('copyNoteLabel'));
  btn.innerHTML = `<span class="copy-icon-default">${NOTE_COPY_ICON_SVG}</span><span class="copy-icon-check">${NOTE_CHECK_ICON_SVG}</span>`;
  btn.onclick = copyCurrentReadonlyNote;
  if (editBtn) {
    parent.insertBefore(btn, editBtn);
  } else {
    parent.appendChild(btn);
  }
  return btn;
}

async function copyCurrentReadonlyNote() {
  if (editingNoteId === null) return;
  const note = await dbGet('notes', editingNoteId);
  if (!note) return;
  const title = (note.title || '').trim();
  const text = (note.text || '').trim();
  const payload = [title, text].filter(Boolean).join('\n\n');
  if (!payload) return;

  let copied = false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(payload);
      copied = true;
    } catch {}
  }
  if (!copied) {
    try {
      const ta = document.createElement('textarea');
      ta.value = payload;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      copied = document.execCommand('copy');
      ta.remove();
    } catch {}
  }

  if (copied) {
    const btn = document.getElementById('editor-copy-btn');
    if (btn) {
      btn.classList.add('copied');
      clearTimeout(copyBtnFeedbackTimer);
      copyBtnFeedbackTimer = setTimeout(() => {
        btn.classList.remove('copied');
      }, 1300);
    }
    showToast(t('toastNoteCopied'));
  }
}

function setNoteEditorMode(isReadOnly) {
  noteEditorReadOnly = isReadOnly;
  const showReadonlyActions = isReadOnly && editingNoteId !== null;
  const editorView = document.getElementById('view-note-editor');
  if (editorView) editorView.classList.toggle('editing-mode', !isReadOnly);
  document.getElementById('note-readonly-view').style.display = isReadOnly ? 'flex' : 'none';
  document.getElementById('note-edit-view').style.display = isReadOnly ? 'none' : 'flex';
  document.getElementById('editor-edit-btn').style.display = isReadOnly ? 'inline-block' : 'none';
  document.getElementById('editor-save-btn').style.display = isReadOnly ? 'none' : 'inline-block';

  const delBtn = document.getElementById('editor-delete-btn');
  if (delBtn) delBtn.style.display = showReadonlyActions ? 'flex' : 'none';

  const copyBtn = ensureNoteCopyButton();
  if (copyBtn) {
    copyBtn.style.display = showReadonlyActions ? 'flex' : 'none';
    if (!showReadonlyActions) {
      clearTimeout(copyBtnFeedbackTimer);
      copyBtn.classList.remove('copied');
    }
  }
}

function ensureNoteCaretAboveKeyboard() {
  if (currentView !== 'view-note-editor' || noteEditorReadOnly) return;
  const bodyInput = document.getElementById('editor-note-body');
  if (!bodyInput || document.activeElement !== bodyInput) return;

  const vv = window.visualViewport;
  const visibleBottom = vv ? (vv.height + vv.offsetTop) : window.innerHeight;
  const rect = bodyInput.getBoundingClientRect();
  const targetBottom = visibleBottom - 24;

  if (rect.bottom > targetBottom) {
    const delta = rect.bottom - targetBottom;
    window.scrollBy({ top: delta, behavior: 'instant' });
  }
}

function autoResizeNoteBody() {
  const bodyInput = document.getElementById('editor-note-body');
  if (!bodyInput) return;
  const savedScrollY = window.scrollY;
  bodyInput.style.height = 'auto';
  bodyInput.style.height = `${Math.max(260, bodyInput.scrollHeight)}px`;
  if (window.scrollY !== savedScrollY) {
    window.scrollTo({ top: savedScrollY, behavior: 'instant' });
  }
}

function enableNoteEditMode() {
  const savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  const bodyInput = document.getElementById('editor-note-body');

  setNoteEditorMode(false);
  autoResizeNoteBody();

  requestAnimationFrame(() => {
    autoResizeNoteBody();
    window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    bodyInput.focus({ preventScroll: true });
    const endPos = bodyInput.value.length;
    try { bodyInput.setSelectionRange(endPos, endPos); } catch {}
    window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    setTimeout(ensureNoteCaretAboveKeyboard, 120);
    setTimeout(ensureNoteCaretAboveKeyboard, 320);
  });
}

(function bindNoteKeyboardVisibility() {
  const attach = () => {
    const bodyInput = document.getElementById('editor-note-body');
    if (!bodyInput) return;
    bodyInput.addEventListener('click', () => {
      setTimeout(ensureNoteCaretAboveKeyboard, 120);
      setTimeout(ensureNoteCaretAboveKeyboard, 320);
    });
    bodyInput.addEventListener('focus', () => {
      setTimeout(ensureNoteCaretAboveKeyboard, 180);
      setTimeout(ensureNoteCaretAboveKeyboard, 360);
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attach, { once: true });
  } else {
    attach();
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      setTimeout(ensureNoteCaretAboveKeyboard, 60);
    });
  }
})();

function isNoteEditorDirty() {
  if (currentView !== 'view-note-editor' || noteEditorReadOnly) return false;
  const titleEl = document.getElementById('editor-note-title');
  const bodyEl = document.getElementById('editor-note-body');
  const curTitle = (titleEl ? titleEl.value : '').trim();
  const curText = (bodyEl ? bodyEl.value : '').trim();
  const curCat = editorNoteCatId || null;
  if (editingNoteId === null) {
    return curTitle.length > 0 || curText.length > 0;
  }
  return (
    curTitle !== (noteEditorInitialState.title || '').trim() ||
    curText !== (noteEditorInitialState.text || '').trim() ||
    curCat !== (noteEditorInitialState.categoryId || null)
  );
}

function clearNoteDraft() {
  try { localStorage.removeItem(NOTE_DRAFT_KEY); } catch {}
}

function syncNoteDraftToStorage() {
  if (!isNoteEditorDirty()) {
    clearNoteDraft();
    return;
  }
  const titleEl = document.getElementById('editor-note-title');
  const bodyEl = document.getElementById('editor-note-body');
  const draft = {
    noteId: editingNoteId,
    title: (titleEl ? titleEl.value : '').trim(),
    text: (bodyEl ? bodyEl.value : '').trim(),
    categoryId: editorNoteCatId || null,
    updatedAt: Date.now()
  };
  try { localStorage.setItem(NOTE_DRAFT_KEY, JSON.stringify(draft)); } catch {}
}

async function recoverNoteDraftIfAny() {
  let raw = null;
  try { raw = localStorage.getItem(NOTE_DRAFT_KEY); } catch {}
  if (!raw) return;
  clearNoteDraft();
  try {
    const draft = JSON.parse(raw);
    if (!draft || typeof draft !== 'object') return;
    const title = typeof draft.title === 'string' ? draft.title.trim() : '';
    const text = typeof draft.text === 'string' ? draft.text.trim() : '';
    if (!title && !text) return;
    const categoryId = isPositiveInt(draft.categoryId) ? draft.categoryId : null;
    const now = Date.now();
    if (isPositiveInt(draft.noteId)) {
      const existing = await dbGet('notes', draft.noteId);
      if (existing) {
        existing.title = title;
        existing.text = text;
        existing.categoryId = categoryId;
        existing.updatedAt = now;
        await dbPut('notes', existing);
        return;
      }
    }
    await dbAdd('notes', {
      title,
      text,
      categoryId,
      createdAt: now,
      updatedAt: now
    });
  } catch (err) {
    console.error('[NOX:NoteDraft] Failed to recover note draft:', err);
  }
}

document.getElementById('editor-note-title').addEventListener('input', syncNoteDraftToStorage);
document.getElementById('editor-note-body').addEventListener('input', () => {
  autoResizeNoteBody();
  syncNoteDraftToStorage();
});

async function openNoteEditor(noteId) {
  editingNoteId = noteId;
  clearNoteDraft();
  const titleInput = document.getElementById('editor-note-title');
  const bodyInput = document.getElementById('editor-note-body');
  const dateEl = document.getElementById('editor-note-date');
  const delBtn = document.getElementById('editor-delete-btn');

  if (noteId !== null) {
    const note = await dbGet('notes', noteId);
    if (!note) return;
    titleInput.value = note.title || '';
    bodyInput.value = note.text || '';
    editorNoteCatId = note.categoryId || null;
    noteEditorInitialState = {
      title: note.title || '',
      text: note.text || '',
      categoryId: note.categoryId || null
    };
    dateEl.textContent = formatReadableDate(new Date(note.createdAt));
    delBtn.style.display = 'flex';
    await renderNoteReadonlyView(note);
    await updateEditorCatTriggerUI();
    setNoteEditorMode(true);
    showView('view-note-editor');
  } else {
    titleInput.value = '';
    bodyInput.value = '';
    bodyInput.style.minHeight = '260px';
    editorNoteCatId = null;
    noteEditorInitialState = { title: '', text: '', categoryId: null };
    dateEl.textContent = formatReadableDate(new Date());
    delBtn.style.display = 'none';
    await updateEditorCatTriggerUI();
    setNoteEditorMode(false);
    showView('view-note-editor');
    setTimeout(() => titleInput.focus(), 100);
  }
}

async function saveNoteFromEditor() {
  clearNoteDraft();
  const title = document.getElementById('editor-note-title').value.trim();
  const text = document.getElementById('editor-note-body').value.trim();
  if (!title && !text) {
    editingNoteId = null;
    switchTab('notes');
    return;
  }

  if (editingNoteId !== null) {
    const note = await dbGet('notes', editingNoteId);
    if (note) {
      note.title = title;
      note.text = text;
      note.categoryId = editorNoteCatId;
      note.updatedAt = Date.now();
      await dbPut('notes', note);
    }
  } else {
    await dbAdd('notes', {
      title,
      text,
      categoryId: editorNoteCatId,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
  }

  editingNoteId = null;
  switchTab('notes');
}

function requestDeleteEditingNote() {
  if (editingNoteId === null) return;
  const id = editingNoteId;
  openConfirmModal({
    title: t('deleteNoteTitle'),
    desc: t('deleteNoteDesc'),
    okText: t('yesDelete'),
    cancelText: t('nope'),
    onConfirm: async () => {
      clearNoteDraft();
      await dbDelete('notes', id);
      editingNoteId = null;
      switchTab('notes');
      showToast(t('toastNoteDeleted'));
    }
  });
}

function requestDeleteNote(id) {
  openConfirmModal({
    title: t('deleteNoteTitle'),
    desc: t('deleteNoteDesc'),
    okText: t('yesDelete'),
    cancelText: t('nope'),
    onConfirm: async () => {
      await animateRemoveElement(`.note-card[data-note-id="${id}"]`);
      await dbDelete('notes', id);
      renderNotes();
      showToast(t('toastNoteDeleted'));
    }
  });
}

async function renderNoteCatOptions() {
  const cats = await dbGetAll('noteCategories');
  const listEl = document.getElementById('note-cat-options');

  const noneBtn = `
    <button class="modal-cat-opt ${pendingNoteCatId === null ? 'selected' : ''}" onclick="selectNoteCategory(null)">
      <span>${t('noCat')}</span>
    </button>
  `;

  const catBtns = cats.map(c => `
    <div class="modal-cat-row" data-note-cat-id="${c.id}">
      <button class="modal-cat-opt ${pendingNoteCatId === c.id ? 'selected' : ''}" onclick="selectNoteCategory(${c.id})">
        <span>${escapeHtml(c.name)}</span>
        <span class="cat-pill-dot" style="background:${c.color}"></span>
      </button>
      <button class="del-btn" onclick="event.stopPropagation(); requestDeleteNoteCategory(${c.id})" aria-label="Delete">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path></svg>
      </button>
    </div>
  `).join('');

  listEl.innerHTML = noneBtn + catBtns;
}

async function openNoteCatModal() {
  pendingNoteCatId = editorNoteCatId;
  document.getElementById('new-note-cat-input').value = '';
  const confirmBtn = document.querySelector('#note-cat-modal .modal-done-btn');
  if (confirmBtn) {
    confirmBtn.textContent = t('confirm');
    confirmBtn.classList.add('btn-modal-confirm');
    confirmBtn.onclick = confirmNoteCatSelection;
  }
  await renderNoteCatOptions();
  document.getElementById('note-cat-modal').classList.add('show');
}

function closeNoteCatModal() {
  document.getElementById('note-cat-modal').classList.remove('show');
}

async function selectNoteCategory(catId) {
  pendingNoteCatId = catId;
  await renderNoteCatOptions();
}

async function confirmNoteCatSelection() {
  editorNoteCatId = pendingNoteCatId;
  await updateEditorCatTriggerUI();
  syncNoteDraftToStorage();
  closeNoteCatModal();
}

async function createAndSelectNoteCategory() {
  const input = document.getElementById('new-note-cat-input');
  const name = input.value.trim();
  if (!name) return;
  const existing = await dbGetAll('noteCategories');
  const color = getCategoryColor(existing.length);
  const newId = await dbAdd('noteCategories', { name, color, createdAt: Date.now() });
  input.value = '';
  pendingNoteCatId = newId;
  await renderNoteCatOptions();
}

document.getElementById('new-note-cat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') createAndSelectNoteCategory();
});

async function requestDeleteNoteCategory(catId) {
  const cat = await dbGet('noteCategories', catId);
  const catName = cat ? (cat.name || '') : '';
  openConfirmModal({
    title: t('deleteCatTitle'),
    desc: t('deleteNoteCatDesc', catName),
    okText: t('yesDelete'),
    cancelText: t('nope'),
    onConfirm: async () => {
      await animateRemoveElement(`.modal-cat-row[data-note-cat-id="${catId}"]`);
      await dbDelete('noteCategories', catId);
      const notes = await dbGetAll('notes');
      for (const n of notes) {
        if (n.categoryId === catId) {
          n.categoryId = null;
          await dbPut('notes', n);
        }
      }
      if (pendingNoteCatId === catId) {
        pendingNoteCatId = null;
      }
      if (editorNoteCatId === catId) {
        editorNoteCatId = null;
        await updateEditorCatTriggerUI();
      }
      if (activeNoteCatFilter === catId) {
        activeNoteCatFilter = null;
      }
      await renderNoteCatOptions();
      showToast(t('toastCatDeleted'));
    }
  });
}

// ==================== دسته‌بندی‌های تسک (مینیمال و کم‌اصطکاک) ====================
function openCategoryDetail(catId) {
  openedCategoryId = catId;
  renderCategoriesView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function renderCategoriesView() {
  const categories = await dbGetAll('categories');
  const listMode = document.getElementById('cat-list-mode');
  const detailMode = document.getElementById('cat-detail-mode');
  const dock = document.getElementById('cat-task-dock');
  const countPill = document.getElementById('cat-detail-count-pill');

  if (openedCategoryId !== null) {
    const activeCat = categories.find(c => c.id === openedCategoryId);
    if (!activeCat) {
      openedCategoryId = null;
    } else {
      listMode.style.display = 'none';
      detailMode.style.display = 'block';
      detailMode.style.setProperty('--cat-accent', activeCat.color);
      dock.style.setProperty('--cat-accent', activeCat.color);

      const tplTasks = Array.isArray(activeCat.tasks) ? activeCat.tasks : [];
      document.getElementById('cat-detail-title').textContent = activeCat.name;
      countPill.textContent = tplTasks.length ? t('catCountLabel', tplTasks.length) : t('emptyLabel');
      countPill.style.display = 'inline-flex';

      const tasksListEl = document.getElementById('cat-detail-tasks-list');
      if (tplTasks.length === 0) {
        tasksListEl.innerHTML = `
          <div class="cat-space-empty">
            <div class="cat-space-empty-dot"></div>
            ${t('catEmptySpace')}
          </div>
        `;
      } else {
        tasksListEl.innerHTML = tplTasks.map(item => `
          <div class="cat-space-item" data-tpl-id="${item.id}">
            <div class="cat-space-item-right">
              <span class="cat-space-bullet"></span>
              <span class="cat-space-text">${escapeHtml(item.text)}</span>
            </div>
            <div class="task-actions">
              <button type="button" class="del-btn" onclick="openEditTemplateTaskModal(${activeCat.id}, ${item.id})" aria-label="Edit">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              </button>
              <button type="button" class="del-btn" onclick="requestDeleteTemplateTask(${activeCat.id}, ${item.id})" aria-label="Delete">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path></svg>
              </button>
            </div>
          </div>
        `).join('');
      }
      return;
    }
  }

  listMode.style.display = 'block';
  detailMode.style.display = 'none';
  countPill.style.display = 'none';

  const foldersEl = document.getElementById('cat-folders-list');
  if (categories.length === 0) {
    foldersEl.innerHTML = `<div class="empty-msg">${t('noCatsYet')}</div>`;
    return;
  }

  foldersEl.innerHTML = categories.map(c => {
    const count = Array.isArray(c.tasks) ? c.tasks.length : 0;
    return `
      <div class="cat-folder-card" data-cat-id="${c.id}" onclick="openCategoryDetail(${c.id})">
        <div class="cat-folder-right">
          <span class="cat-pill-dot" style="background:${c.color}; width:10px; height:10px;"></span>
          <span class="cat-folder-name">${escapeHtml(c.name)}</span>
        </div>
        <div class="cat-folder-left">
          <span class="cat-folder-count">${t('catCountLabel', count)}</span>
          <button class="del-btn" onclick="event.stopPropagation(); requestDeleteCategory(${c.id})" aria-label="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path></svg>
          </button>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </div>
      </div>
    `;
  }).join('');
}

async function createCategoryFromPage() {
  const input = document.getElementById('page-new-cat-input');
  const name = input.value.trim();
  if (!name) return;
  const existing = await dbGetAll('categories');
  const color = getCategoryColor(existing.length);
  await dbAdd('categories', { name, color, tasks: [], createdAt: Date.now() });
  input.value = '';
  renderCategoriesView();
}

async function addTemplateTaskToCategory() {
  if (openedCategoryId === null) return;
  const input = document.getElementById('cat-template-task-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  const cat = await dbGet('categories', openedCategoryId);
  if (!cat) return;
  if (!Array.isArray(cat.tasks)) cat.tasks = [];
  cat.tasks.unshift({ id: Date.now(), text });
  await dbPut('categories', cat);
  input.value = '';
  renderCategoriesView();
  input.focus();
}

function requestDeleteTemplateTask(catId, itemId) {
  openConfirmModal({
    title: t('deleteTplTaskTitle'),
    desc: t('deleteTplTaskDesc'),
    okText: t('yesDelete'),
    cancelText: t('nope'),
    onConfirm: async () => {
      const cat = await dbGet('categories', catId);
      if (!cat || !Array.isArray(cat.tasks)) return;
      await animateRemoveElement(`.cat-space-item[data-tpl-id="${itemId}"]`);
      cat.tasks = cat.tasks.filter(x => x.id !== itemId);
      await dbPut('categories', cat);
      renderCategoriesView();
      showToast(t('toastTplTaskDeleted'));
    }
  });
}

document.getElementById('page-new-cat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') createCategoryFromPage();
});

document.getElementById('cat-template-task-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addTemplateTaskToCategory();
  }
});

async function requestDeleteCategory(catId) {
  const cat = await dbGet('categories', catId);
  const catName = cat ? (cat.name || '') : '';
  openConfirmModal({
    title: t('deleteCatTitle'),
    desc: t('deleteTaskCatDesc', catName),
    okText: t('yesDelete'),
    cancelText: t('nope'),
    onConfirm: async () => {
      await animateRemoveElement(`.cat-folder-card[data-cat-id="${catId}"]`);
      await dbDelete('categories', catId);
      const tasks = await dbGetAll('tasks');
      for (const tsk of tasks) {
        const ids = getTaskCatIds(tsk);
        if (ids.includes(catId)) {
          tsk.categoryIds = ids.filter(id => id !== catId);
          delete tsk.categoryId;
          await dbPut('tasks', tsk);
        }
      }
      if (openedCategoryId === catId) {
        openedCategoryId = null;
      }
      renderCategoriesView();
      showToast(t('toastCatDeleted'));
    }
  });
}

// ==================== آمار عملکرد و مودال جزئیات ====================
let statsOverallDetailsOpen = false;

function setStatsPeriod(period, btnEl) {
  currentStatsPeriod = period;
  document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
  btnEl.classList.add('active');
  renderStatsView();
}

function renderReadoutHtml(dateText, statText, hasTasks = false) {
  const chev = hasTasks
    ? `<span class="slot-more-chev"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg></span>`
    : '';
  return `<span>${escapeHtml(dateText)}</span><span class="readout-sep">-</span><span class="readout-val">${escapeHtml(statText)}</span>${chev}`;
}

function syncReadoutClickability(catId, el) {
  const readout = document.getElementById('readout-' + catId);
  if (!readout || !el) return;
  const hasTasks = el.dataset.hasTasks === '1';
  readout.dataset.hasTasks = hasTasks ? '1' : '0';
  readout.dataset.slotKey = el.dataset.slotKey || '';
  readout.dataset.date = el.dataset.date || '';
  readout.classList.toggle('clickable', hasTasks);
}

function selectSlot(catId, el) {
  const card = el.closest('.cat-stat-card');
  card.querySelectorAll('.active-slot').forEach(s => s.classList.remove('active-slot'));
  el.classList.add('active-slot');
  const hasTasks = el.dataset.hasTasks === '1';
  document.getElementById('readout-' + catId).innerHTML = renderReadoutHtml(el.dataset.date, el.dataset.stat, hasTasks);
  syncReadoutClickability(catId, el);
}

const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];
const JALALI_MONTH_SHORT = [
  'فرو', 'ارد', 'خرد', 'تیر', 'مرد', 'شهر',
  'مهر', 'آبا', 'آذر', 'دی', 'بهم', 'اسف'
];
const JALALI_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
const JALALI_WEEKDAYS_FULL = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

function gregorianToJalali(gy, gm, gd) {
  const gDaysInMonth = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = (gm > 2) ? (gy + 1) : gy;
  let days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + gDaysInMonth[gm - 1];
  let jy = -1595 + (33 * Math.floor(days / 12053));
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm, jd;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }
  return { jy, jm, jd };
}

function jalaliToGregorian(jy, jm, jd) {
  const jYear = jy + 1595;
  let days = -355668 + (365 * jYear) + (Math.floor(jYear / 33) * 8) + Math.floor(((jYear % 33) + 3) / 4) + jd;
  if (jm < 7) {
    days += (jm - 1) * 31;
  } else {
    days += ((jm - 7) * 30) + 186;
  }
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days--;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const isLeap = ((gy % 4 === 0) && (gy % 100 !== 0)) || (gy % 400 === 0);
  const salA = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gm < 13 && gd > salA[gm]) {
    gd -= salA[gm];
    gm++;
  }
  return new Date(gy, gm - 1, gd);
}

function getStatDayKey(dateObj) {
  const d = new Date(dateObj);
  if (currentLang === 'fa') {
    const j = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return `j-${j.jy}-${j.jm}-${j.jd}`;
  }
  return localDayKey(d);
}

function getStatMonthKey(dateObj) {
  const d = new Date(dateObj);
  if (currentLang === 'fa') {
    const j = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return `jm-${j.jy}-${j.jm}`;
  }
  return localMonthKey(d);
}

function buildSlots(period) {
  const slots = [];
  const today = new Date();
  const isFa = currentLang === 'fa';

  if (period === 'week') {
    if (isFa) {
      // شنبه (۰) تا جمعه (۶) به ترتیب از راست به چپ در چیدمان RTL
      const satIndex = (today.getDay() + 1) % 7;
      const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - satIndex);
      for (let i = 0; i < 7; i++) {
        const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
        const j = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
        slots.push({
          key: `j-${j.jy}-${j.jm}-${j.jd}`,
          short: JALALI_WEEKDAYS_SHORT[i],
          full: `${JALALI_WEEKDAYS_FULL[i]} ${toFaNum(j.jd)} ${JALALI_MONTH_NAMES[j.jm - 1]}`,
          isCurrent: i === satIndex
        });
      }
    } else {
      // Current calendar week (Monday to Sunday)
      const monIndex = (today.getDay() + 6) % 7;
      const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - monIndex);
      const wFmt = DATE_FORMATTERS.enWeekdayShort;
      const fFmt = DATE_FORMATTERS.enDayFull;
      for (let i = 0; i < 7; i++) {
        const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
        slots.push({
          key: localDayKey(d),
          short: wFmt.format(d).slice(0, 3),
          full: fFmt.format(d),
          isCurrent: i === monIndex
        });
      }
    }
  } else if (period === 'month') {
    if (isFa) {
      const curJ = gregorianToJalali(today.getFullYear(), today.getMonth() + 1, today.getDate());
      const isLeap = ((curJ.jy % 33) in { 1: 1, 5: 1, 9: 1, 13: 1, 17: 1, 22: 1, 26: 1, 30: 1 });
      const daysInMonth = (curJ.jm <= 6) ? 31 : ((curJ.jm <= 11) ? 30 : (isLeap ? 30 : 29));
      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        slots.push({
          key: `j-${curJ.jy}-${curJ.jm}-${dayNum}`,
          short: '',
          full: `${toFaNum(dayNum)} ${JALALI_MONTH_NAMES[curJ.jm - 1]}`,
          isCurrent: dayNum === curJ.jd
        });
      }
    } else {
      // Current calendar month (day 1 to last day of month)
      const year = today.getFullYear();
      const month = today.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const fFmt = DATE_FORMATTERS.enMonthDay;
      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const d = new Date(year, month, dayNum);
        slots.push({
          key: localDayKey(d),
          short: '',
          full: fFmt.format(d),
          isCurrent: dayNum === today.getDate()
        });
      }
    }
  } else {
    if (isFa) {
      // فروردین (۱) تا اسفند (۱۲) سال شمسی جاری
      const curJ = gregorianToJalali(today.getFullYear(), today.getMonth() + 1, today.getDate());
      for (let m = 1; m <= 12; m++) {
        slots.push({
          key: `jm-${curJ.jy}-${m}`,
          short: JALALI_MONTH_SHORT[m - 1],
          full: `${JALALI_MONTH_NAMES[m - 1]} ${toFaNum(curJ.jy)}`,
          isCurrent: m === curJ.jm
        });
      }
    } else {
      // Current calendar year (Jan to Dec)
      const year = today.getFullYear();
      const mFmt = DATE_FORMATTERS.enMonthName;
      const fFmt = DATE_FORMATTERS.enMonthYear;
      for (let m = 0; m < 12; m++) {
        const d = new Date(year, m, 1);
        slots.push({
          key: localMonthKey(d),
          short: mFmt.format(d).slice(0, 3),
          full: fFmt.format(d),
          isCurrent: m === today.getMonth()
        });
      }
    }
  }
  return slots;
}

function summarizeTaskNames(taskItems) {
  const map = new Map();
  for (const item of taskItems) {
    const key = (item.text || '').trim();
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, { text: key, count: 0, doneCount: 0 });
    }
    const entry = map.get(key);
    entry.count++;
    if (item.done) entry.doneCount++;
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

async function openCategorySlotDetail(catId) {
  const readout = document.getElementById('readout-' + catId);
  if (!readout || readout.dataset.hasTasks === '0' || !readout.classList.contains('clickable')) return;

  const slotKey = readout.dataset.slotKey;
  const dateLabel = readout.dataset.date || '';
  if (!slotKey) return;

  const [tasks, categories] = await Promise.all([dbGetAll('tasks'), dbGetAll('categories')]);
  const cat = categories.find(c => c.id === catId);
  if (!cat) return;

  const slotTasks = tasks.filter(tsk => {
    if (!getTaskCatIds(tsk).includes(catId)) return false;
    const d = new Date(tsk.createdAt || Date.now());
    const k = currentStatsPeriod === 'year' ? getStatMonthKey(d) : getStatDayKey(d);
    return k === slotKey;
  });
  if (slotTasks.length === 0) return;

  const doneList = slotTasks.filter(x => x.done);
  const undoneList = slotTasks.filter(x => !x.done);

  const renderSectionCard = (sectionTitle, list, isDoneSection) => {
    const rowsHtml = list.length === 0
      ? `<div class="stats-modal-empty">${t('noItemsInSection')}</div>`
      : summarizeTaskNames(list).map(g => {
          const statText = currentStatsPeriod === 'year'
            ? t('catCountLabel', g.count)
            : (g.count > 1 ? `×${fmtNum(g.count)}` : '');
          return `
            <div class="stats-page-task-item">
              <span class="stats-modal-task-name">${escapeHtml(g.text)}</span>
              ${statText ? `<span class="stats-modal-task-stat" style="color:${isDoneSection ? cat.color : 'var(--text-muted)'}">${escapeHtml(statText)}</span>` : ''}
            </div>
          `;
        }).join('');

    return `
      <div class="stats-section-card">
        <div class="stats-section-head">
          <span>${sectionTitle}</span>
          <span class="stats-section-badge" style="${isDoneSection && list.length ? `color:${cat.color}; border-color:${cat.color}44;` : ''}">${fmtNum(list.length)}</span>
        </div>
        ${rowsHtml}
      </div>
    `;
  };

  const pctVal = slotTasks.length ? Math.round((doneList.length / slotTasks.length) * 100) : 0;
  const pctSign = currentLang === 'fa' ? '٪' : '%';
  document.getElementById('stats-slot-wrap').style.setProperty('--stats-accent', cat.color);
  document.getElementById('stats-slot-cat-pill').innerHTML = `<span class="cat-pill-dot" style="background:${cat.color}"></span>${escapeHtml(cat.name)}`;
  document.getElementById('stats-slot-title').textContent = dateLabel || cat.name;
  document.getElementById('stats-slot-sub').innerHTML = `
    <span>${escapeHtml(cat.name)}</span>
    <div class="stats-slot-pills">
      <span class="stats-mini-pill" style="color:${cat.color}; border-color:${cat.color}44;">${t('doneTasksSection')}: ${fmtNum(doneList.length)}</span>
      <span class="stats-mini-pill">${t('undoneTasksSection')}: ${fmtNum(undoneList.length)}</span>
      <span class="stats-mini-pill">${fmtNum(pctVal)}${pctSign}</span>
    </div>
  `;
  document.getElementById('stats-slot-body').innerHTML =
    renderSectionCard(t('doneTasksSection'), doneList, true) +
    renderSectionCard(t('undoneTasksSection'), undoneList, false);

  showView('view-stats-slot');
}

function getTimelinePeriodInfo(period, slots) {
  const first = slots[0] ? slots[0].full : '';
  const last = slots[slots.length - 1] ? slots[slots.length - 1].full : '';
  if (period === 'week') {
    const range = (first && last) ? `${first} ${currentLang === 'fa' ? 'تا' : 'to'} ${last}` : t('periodWeek');
    return { pill: t('periodWeek'), title: t('overviewWeekTitle'), range };
  }
  if (period === 'month') {
    const curSlot = slots.find(s => s.isCurrent) || slots[slots.length - 1];
    let range = curSlot ? curSlot.full : t('periodMonth');
    if (currentLang === 'fa') {
      const j = gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
      range = `${JALALI_MONTH_NAMES[j.jm - 1]} ${toFaNum(j.jy)}`;
    } else {
      range = DATE_FORMATTERS.enMonthYear.format(new Date());
    }
    return { pill: t('periodMonth'), title: t('overviewMonthTitle'), range };
  }
  const yearStr = currentLang === 'fa'
    ? `سال ${toFaNum(gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()).jy)}`
    : String(new Date().getFullYear());
  return { pill: t('periodYear'), title: t('overviewYearTitle'), range: yearStr };
}

function filterTasksByTimelineSlots(tasks, period, slots) {
  const slotKeys = new Set(slots.map(s => s.key));
  return tasks.filter(tsk => {
    if (getTaskCatIds(tsk).length === 0) return false;
    const d = new Date(tsk.createdAt || 0);
    const k = period === 'year' ? getStatMonthKey(d) : getStatDayKey(d);
    return slotKeys.has(k);
  });
}

async function renderOverallStatsPageContent() {
  const [tasks, categories] = await Promise.all([dbGetAll('tasks'), dbGetAll('categories')]);
  const slots = buildSlots(currentStatsPeriod);
  const periodTasks = filterTasksByTimelineSlots(tasks, currentStatsPeriod, slots);
  const totalDone = periodTasks.filter(tsk => tsk.done).length;
  const totalUndone = periodTasks.length - totalDone;
  const info = getTimelinePeriodInfo(currentStatsPeriod, slots);

  const checkSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  const crossSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  document.getElementById('stats-overall-period-pill').textContent = info.pill;
  document.getElementById('stats-overall-title').textContent = info.title;
  document.getElementById('stats-overall-sub').innerHTML = `
    <span>${escapeHtml(info.range)}</span>
    <div class="stats-slot-pills">
      <span class="stats-mini-pill" style="color:var(--accent); border-color:color-mix(in srgb, var(--accent) 40%, transparent);">${t('doneTasksSection')}: ${fmtNum(totalDone)}</span>
      <span class="stats-mini-pill">${t('undoneTasksSection')}: ${fmtNum(totalUndone)}</span>
    </div>
  `;

  const activeCategories = categories
    .map(cat => ({ cat, cTasks: periodTasks.filter(tsk => getTaskCatIds(tsk).includes(cat.id)) }))
    .filter(entry => entry.cTasks.length > 0);

  let bodyHtml = '';
  if (categories.length === 0) {
    bodyHtml = `<div class="empty-msg">${t('noCatsForStats')}</div>`;
  } else if (activeCategories.length === 0) {
    bodyHtml = `<div class="empty-msg">${t('noItemsInSection')}</div>`;
  } else {
    bodyHtml = activeCategories.map(({ cat, cTasks }) => {
      const cDone = cTasks.filter(tsk => tsk.done).length;
      const cUndone = cTasks.length - cDone;
      const grouped = summarizeTaskNames(cTasks)
        .sort((a, b) => b.doneCount - a.doneCount || b.count - a.count);

      const headerBadges = `
        <span class="stats-overall-cat-badges">
          ${cDone > 0 ? `<span class="stats-count-chip done">${checkSvg}<span>${fmtNum(cDone)}</span></span>` : ''}
          ${cUndone > 0 ? `<span class="stats-count-chip">${crossSvg}<span>${fmtNum(cUndone)}</span></span>` : ''}
        </span>
      `;

      const tasksHtml = grouped.map(g => {
        const undoneCount = g.count - g.doneCount;
        return `
          <div class="stats-overall-task-row">
            <span class="stats-modal-task-name" style="${g.doneCount === 0 ? 'color:var(--text-muted);' : ''}">${escapeHtml(g.text)}</span>
            <span class="stats-task-counts">
              ${g.doneCount > 0 ? `<span class="stats-task-metric done">${checkSvg}<span>${fmtNum(g.doneCount)}</span></span>` : ''}
              ${undoneCount > 0 ? `<span class="stats-task-metric undone">${crossSvg}<span>${fmtNum(undoneCount)}</span></span>` : ''}
            </span>
          </div>
        `;
      }).join('');

      return `
        <div class="stats-overall-cat-card" style="--cat-accent:${cat.color};">
          <div class="stats-overall-cat-top">
            <span class="stats-overall-cat-name">
              <span class="cat-pill-dot" style="background:${cat.color}; width:10px; height:10px;"></span>
              <span>${escapeHtml(cat.name)}</span>
            </span>
            ${headerBadges}
          </div>
          <div class="stats-overall-task-list">
            ${tasksHtml}
          </div>
        </div>
      `;
    }).join('');
  }

  document.getElementById('stats-overall-body').innerHTML = bodyHtml;
}

async function openOverallStatsModal() {
  statsOverallDetailsOpen = false;
  await renderOverallStatsPageContent();
  showView('view-stats-overall');
}

async function toggleStatsOverallDetails() {
  statsOverallDetailsOpen = !statsOverallDetailsOpen;
  await renderOverallStatsPageContent();
}

async function renderStatsView() {
  const [tasks, categories] = await Promise.all([dbGetAll('tasks'), dbGetAll('categories')]);
  const slots = buildSlots(currentStatsPeriod);
  const periodTasks = filterTasksByTimelineSlots(tasks, currentStatsPeriod, slots);
  const totalDone = periodTasks.filter(tsk => tsk.done).length;
  const overallPct = periodTasks.length ? Math.round((totalDone / periodTasks.length) * 100) : 0;

  const flowSummaryEl = document.getElementById('flow-summary');
  flowSummaryEl.classList.add('clickable');
  flowSummaryEl.onclick = openOverallStatsModal;
  flowSummaryEl.innerHTML = `
    <span class="flow-summary-chev"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg></span>
    <div>
      <div class="flow-stat-val">${fmtNum(periodTasks.length)}</div>
      <div class="flow-stat-lbl">${t('totalTasks')}</div>
    </div>
    <div>
      <div class="flow-stat-val">${fmtNum(totalDone)}</div>
      <div class="flow-stat-lbl">${t('completedTasks')}</div>
    </div>
    <div>
      <div class="flow-stat-val" style="color: var(--accent);">${fmtNum(overallPct)}${currentLang === 'fa' ? '٪' : '%'}</div>
      <div class="flow-stat-lbl">${t('overallEfficiency')}</div>
    </div>
  `;

  const container = document.getElementById('chart-container');
  if (categories.length === 0) {
    container.innerHTML = `<div class="empty-msg">${t('noCatsForStats')}</div>`;
    return;
  }

  const activeCategories = categories.filter(cat =>
    periodTasks.some(tsk => getTaskCatIds(tsk).includes(cat.id))
  );
  if (activeCategories.length === 0) {
    container.innerHTML = `<div class="empty-msg">${t('noItemsInSection')}</div>`;
    return;
  }

  const selectedIdx = Math.max(0, slots.findIndex(s => s.isCurrent));

  container.innerHTML = activeCategories.map(cat => {
    const cTasks = periodTasks.filter(tsk => getTaskCatIds(tsk).includes(cat.id));
    const cDone = cTasks.filter(tsk => tsk.done).length;
    const cPct = cTasks.length ? Math.round((cDone / cTasks.length) * 100) : 0;

    const bucket = {};
    cTasks.forEach(tsk => {
      const d = new Date(tsk.createdAt || Date.now());
      const k = currentStatsPeriod === 'year' ? getStatMonthKey(d) : getStatDayKey(d);
      if (!bucket[k]) bucket[k] = { total: 0, done: 0 };
      bucket[k].total++;
      if (tsk.done) bucket[k].done++;
    });

    let visualHtml = '';
    let defaultReadoutHtml = '';
    let defaultHasTasks = false;
    let defaultSlotKey = '';
    let defaultDate = '';

    if (currentStatsPeriod === 'month') {
      const totalBoxes = slots.length;
      const numRows = Math.max(1, Math.ceil(totalBoxes / 10));
      const cells = slots.map((s, idx) => {
        const b = bucket[s.key] || { total: 0, done: 0 };
        const hasTasks = b.total > 0;
        const pct = hasTasks ? Math.round((b.done / b.total) * 100) : 0;
        const statText = hasTasks ? t('slotStatFormat', b.done, b.total, pct) : t('noTasksSlot');
        const rowFromBottom = Math.floor(idx / 10);
        const colFromRight = idx % 10;
        const cssRow = numRows - rowFromBottom;
        const cssCol = colFromRight + 1;
        const bgStyle = hasTasks
          ? `grid-row: ${cssRow}; grid-column: ${cssCol}; background: ${cat.color}; opacity: ${0.28 + (pct / 100) * 0.72};`
          : `grid-row: ${cssRow}; grid-column: ${cssCol};`;
        const isSelected = idx === selectedIdx;
        if (isSelected) {
          defaultHasTasks = hasTasks;
          defaultSlotKey = s.key;
          defaultDate = s.full;
          defaultReadoutHtml = renderReadoutHtml(s.full, statText, hasTasks);
        }

        return `<div class="matrix-cell ${isSelected ? 'active-slot' : ''}" style="${bgStyle}" data-slot-key="${escapeHtml(s.key)}" data-has-tasks="${hasTasks ? '1' : '0'}" data-date="${escapeHtml(s.full)}" data-stat="${escapeHtml(statText)}" onclick="selectSlot(${cat.id}, this)"></div>`;
      }).join('');
      visualHtml = `<div class="month-matrix">${cells}</div>`;
    } else {
      const bars = slots.map((s, idx) => {
        const b = bucket[s.key] || { total: 0, done: 0 };
        const hasTasks = b.total > 0;
        const pct = hasTasks ? Math.round((b.done / b.total) * 100) : 0;
        const height = hasTasks ? Math.max(pct, 12) : 0;
        const statText = hasTasks ? t('slotStatFormat', b.done, b.total, pct) : t('noTasksSlot');
        const isSelected = idx === selectedIdx;
        if (isSelected) {
          defaultHasTasks = hasTasks;
          defaultSlotKey = s.key;
          defaultDate = s.full;
          defaultReadoutHtml = renderReadoutHtml(s.full, statText, hasTasks);
        }

        return `
          <div class="mini-bar-col ${isSelected ? 'active-slot' : ''}" data-slot-key="${escapeHtml(s.key)}" data-has-tasks="${hasTasks ? '1' : '0'}" data-date="${escapeHtml(s.full)}" data-stat="${escapeHtml(statText)}" onclick="selectSlot(${cat.id}, this)">
            <div class="mini-bar-track">
              <div class="mini-bar-fill" style="height: ${height}%; background: ${cat.color};"></div>
            </div>
            <span class="mini-bar-lbl">${s.short}</span>
          </div>
        `;
      }).join('');
      visualHtml = `<div class="mini-bars">${bars}</div>`;
    }

    return `
      <div class="cat-stat-card">
        <div class="cat-stat-head">
          <span class="cat-stat-title">
            <span class="cat-pill-dot" style="background:${cat.color}"></span>
            ${escapeHtml(cat.name)}
          </span>
          <span class="cat-stat-overall" style="color:${cat.color}">${fmtNum(cPct)}${currentLang === 'fa' ? '٪' : '%'}</span>
        </div>
        ${visualHtml}
        <div class="slot-readout ${defaultHasTasks ? 'clickable' : ''}" id="readout-${cat.id}" data-slot-key="${escapeHtml(defaultSlotKey)}" data-date="${escapeHtml(defaultDate)}" data-has-tasks="${defaultHasTasks ? '1' : '0'}" onclick="openCategorySlotDetail(${cat.id})">${defaultReadoutHtml}</div>
      </div>
    `;
  }).join('');
}

function updateAdvancedModeUI() {
  const sw = document.getElementById('adv-toggle-switch');
  const cfgBtn = document.getElementById('settings-box-config-btn');
  if (sw) { sw.classList.toggle('on', advancedModeEnabled); sw.setAttribute('aria-checked', String(advancedModeEnabled)); }
  if (cfgBtn) cfgBtn.style.display = advancedModeEnabled ? 'flex' : 'none';
}

function isBoxConfigCustom() {
  if (activeBoxConfig.length !== DEFAULT_BOX_CONFIG.length) return true;
  return activeBoxConfig.some((b, i) => {
    const d = DEFAULT_BOX_CONFIG[i];
    return b.id !== d.id || b.startHour !== d.startHour || b.endHour !== d.endHour;
  });
}

async function applyAdvancedModeChange(nextEnabled) {
  advancedModeEnabled = nextEnabled;
  updateAdvancedModeUI();
  await dbPut('settings', { key: 'advancedMode', value: advancedModeEnabled });
  if (!advancedModeEnabled) {
    activeBoxConfig = DEFAULT_BOX_CONFIG.map(x => ({ ...x }));
    await dbPut('settings', { key: 'boxConfig', value: activeBoxConfig });
    await migrateOrphanedTasks();
  }
  showToast(advancedModeEnabled ? t('toastAdvOn') : t('toastAdvOff'));
  renderHomeBoxesDOM();
  renderBadges();
}

async function toggleAdvancedMode() {
  if (advancedModeEnabled && isBoxConfigCustom()) {
    openConfirmModal({
      title: t('advDisableTitle'),
      desc: t('advDisableDesc'),
      okText: t('advDisableConfirm'),
      cancelText: t('cancel'),
      onConfirm: async () => {
        await applyAdvancedModeChange(false);
      }
    });
    return;
  }
  await applyAdvancedModeChange(!advancedModeEnabled);
}

function openBoxConfigPage() {
  draftBoxConfig = activeBoxConfig.map(x => ({ ...x }));
  renderBoxConfigPage();
  showView('view-box-config');
}

function changeBoxCount(delta) {
  const nextCount = Math.min(6, Math.max(1, draftBoxConfig.length + delta));
  if (nextCount === draftBoxConfig.length) return;
  if (nextCount < draftBoxConfig.length) {
    draftBoxConfig = draftBoxConfig.slice(0, nextCount);
  } else {
    while (draftBoxConfig.length < nextCount) {
      const prev = draftBoxConfig[draftBoxConfig.length - 1];
      const startH = prev ? Math.min(23, prev.endHour) : 9;
      const endH = Math.min(24, startH + 2);
      draftBoxConfig.push({
        id: 'box' + (draftBoxConfig.length + 1),
        startHour: startH,
        endHour: endH > startH ? endH : 24
      });
    }
  }
  renderBoxConfigPage();
}

function renderBoxConfigPage() {
  const countEl = document.getElementById('box-count-val');
  const pillEl = document.getElementById('box-config-count-pill');
  const cardsEl = document.getElementById('box-config-cards');
  const names = t('dynamicBoxNames') || ['باکس اول', 'باکس دوم', 'باکس سوم', 'باکس چهارم', 'باکس پنجم', 'باکس ششم'];

  if (countEl) countEl.textContent = fmtNum(draftBoxConfig.length);
  if (pillEl) pillEl.textContent = `${fmtNum(draftBoxConfig.length)} / ${fmtNum(6)}`;

  const hourOptions = (selected, minH, maxH) => {
    let opts = '';
    for (let h = minH; h <= maxH; h++) {
      opts += `<option value="${h}" ${h === selected ? 'selected' : ''}>${escapeHtml(formatHourLabel(h))}</option>`;
    }
    return opts;
  };

  cardsEl.innerHTML = draftBoxConfig.map((cfg, idx) => {
    const vis = resolveBoxVisuals(cfg);
    return `
      <div class="box-config-card" style="border-right-color:${vis.rim};">
        <div class="box-config-head">
          <span class="box-config-title">
            <span class="cat-pill-dot" style="background:${vis.hex}; width:10px; height:10px;"></span>
            <span>${escapeHtml(names[idx] || ('Box ' + (idx + 1)))}</span>
          </span>
          <span style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(formatHourLabel(cfg.startHour))} - ${escapeHtml(formatHourLabel(cfg.endHour))}</span>
        </div>
        <div class="box-config-grid" style="margin-bottom: 0;">
          <div class="box-config-field">
            <label>${t('boxStartLbl')}</label>
            <select class="box-config-select" onchange="updateDraftBoxHour(${idx}, 'startHour', Number(this.value))">${hourOptions(cfg.startHour, 2, 24)}</select>
          </div>
          <div class="box-config-field">
            <label>${t('boxEndLbl')}</label>
            <select class="box-config-select" onchange="updateDraftBoxHour(${idx}, 'endHour', Number(this.value))">${hourOptions(cfg.endHour, 2, 24)}</select>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function updateDraftBoxHour(idx, field, val) {
  if (!draftBoxConfig[idx]) return;
  draftBoxConfig[idx][field] = val;
  renderBoxConfigPage();
}

function resetBoxConfigToDefault() {
  draftBoxConfig = DEFAULT_BOX_CONFIG.map(x => ({ ...x }));
  renderBoxConfigPage();
  showToast(t('toastBoxReset'));
}

async function migrateOrphanedTasks() {
  if (!db || !activeBoxConfig.length) return;
  const validIds = new Set(activeBoxConfig.map(b => b.id));
  const activeBox = activeBoxConfig.find(b => !getBoxLockState(b.id).locked);
  const fallbackBoxId = activeBox ? activeBox.id : activeBoxConfig[activeBoxConfig.length - 1].id;
  const allTasks = await dbGetAll('tasks');
  const toMove = allTasks.filter(tsk => !tsk.archived && !validIds.has(tsk.box));
  if (toMove.length === 0) return;
  await new Promise((resolve, reject) => {
    const tx = db.transaction('tasks', 'readwrite');
    const store = tx.objectStore('tasks');
    for (const tsk of toMove) {
      tsk.box = fallbackBoxId;
      store.put(tsk);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

async function saveBoxConfigFromPage() {
  const res = validateBoxConfig(draftBoxConfig);
  if (!res.ok) {
    const names = t('dynamicBoxNames') || ['باکس اول', 'باکس دوم', 'باکس سوم', 'باکس چهارم', 'باکس پنجم', 'باکس ششم'];
    const curName = typeof res.index === 'number'
      ? (names[res.index] || `${currentLang === 'fa' ? 'باکس' : 'Box'} ${fmtNum(res.index + 1)}`)
      : '';
    const prevName = typeof res.prevIndex === 'number'
      ? (names[res.prevIndex] || `${currentLang === 'fa' ? 'باکس' : 'Box'} ${fmtNum(res.prevIndex + 1)}`)
      : '';
    if (res.code === 'reset_zone') showToast(t('boxResetZoneErr'));
    else if (res.code === 'same_time') showToast(t('boxSameTimeErr', curName));
    else if (res.code === 'order') showToast(t('boxOrderErr', curName));
    else if (res.code === 'seq') showToast(t('boxSeqErr', curName, prevName));
    else showToast(t('boxOverlapErr', curName, prevName));
    return;
  }
  activeBoxConfig = res.boxes;
  await dbPut('settings', { key: 'boxConfig', value: activeBoxConfig });
  await migrateOrphanedTasks();
  renderHomeBoxesDOM();
  renderBadges();
  showToast(t('toastBoxSaved'));
  showView('view-settings');
}

async function loadAndApplyAllSettings() {
  const [savedTheme, savedRolling, onboardingFlag, savedLang, savedAdv, savedBoxCfg, savedAccent, savedWpVar, savedBoxHint] = await Promise.all([
    dbGet('settings', 'theme'),
    dbGet('settings', 'rollingTasks'),
    dbGet('settings', 'onboardingDone'),
    dbGet('settings', 'language'),
    dbGet('settings', 'advancedMode'),
    dbGet('settings', 'boxConfig'),
    dbGet('settings', 'accentColor'),
    dbGet('settings', 'wallpaperVariant'),
    dbGet('settings', 'firstBoxHintSeen')
  ]);
  firstBoxHintSeen = !!(savedBoxHint && savedBoxHint.value === true);

  rollingTasksEnabled = !!(savedRolling && savedRolling.value === true);
  updateRollingToggleUI();

  advancedModeEnabled = !!(savedAdv && savedAdv.value === true);
  if (advancedModeEnabled && savedBoxCfg && savedBoxCfg.value) {
    const cfgCheck = validateBoxConfig(savedBoxCfg.value);
    if (cfgCheck.ok) {
      activeBoxConfig = cfgCheck.boxes;
    } else {
      console.warn('[NOX:Settings] Invalid saved boxConfig, falling back to defaults:', cfgCheck.code);
      activeBoxConfig = DEFAULT_BOX_CONFIG.map(x => ({ ...x }));
    }
  } else {
    activeBoxConfig = DEFAULT_BOX_CONFIG.map(x => ({ ...x }));
  }
  updateAdvancedModeUI();
  renderHomeBoxesDOM();

  const initialLang = savedLang && savedLang.value === 'en' ? 'en' : 'fa';
  selectedOnboardingLang = initialLang;
  applyLanguageUI(initialLang);

  const initialTheme = savedTheme && savedTheme.value ? normalizeTheme(savedTheme.value) : 'dark';
  selectedOnboardingTheme = initialTheme;
  currentAccent = (savedAccent && savedAccent.value && ACCENT_PRESETS[savedAccent.value]) ? savedAccent.value : 'purple';
  applyWallpaperVariantUI(savedWpVar && savedWpVar.value === 2 ? 2 : 1);
  applyThemeUI(initialTheme);

  return { initialTheme, onboardingFlag, savedTheme };
}

async function startApp() {
  setupHardwareBackButton();
  await initDB();

  const { initialTheme, onboardingFlag, savedTheme } = await loadAndApplyAllSettings();

  const isFirstTime = !(onboardingFlag && onboardingFlag.value === true) && !(savedTheme && savedTheme.value);
  if (isFirstTime) {
    document.getElementById('lang-screen').classList.add('show');
  }

  await recoverNoteDraftIfAny();
  await migrateOrphanedTasks();
  await syncDayAndRolling();
  await Promise.all([
    preloadPrimaryAssets(initialTheme),
    renderBadges()
  ]);
  if (currentView !== 'view-home') showView('view-home');
  appReady = true;
  maybeHideSplash();
  setTimeout(() => preloadSecondaryWallpaperLast(initialTheme), 600);
}

startApp().catch((err) => {
  console.error('NOX startup error:', err);
  appReady = true;
  forceDismissSplash();
  const wrap = document.querySelector('.app-content');
  if (wrap) {
    wrap.innerHTML = `<div style="margin:auto;padding:32px 24px;text-align:center;color:var(--text);">
      <p style="margin-bottom:16px;font-size:0.92rem;color:var(--text-muted);">${currentLang === 'en' ? 'Could not initialize local storage.' : 'خطا در راه‌اندازی حافظه داخلی برنامه.'}</p>
      <button onclick="location.reload()" style="padding:10px 22px;border-radius:999px;border:1px solid var(--border);background:var(--accent-soft);color:var(--accent);font-family:inherit;font-weight:700;cursor:pointer;">${currentLang === 'en' ? 'Retry' : 'تلاش مجدد'}</button>
    </div>`;
  }
});
  
