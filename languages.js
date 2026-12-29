import { L } from "./locales.js";
const lines = `tr|Sesle say|Durdur|Dinleniyor|Bugün|Kütüphane|Geçmiş|Ayarlar
en|Voice count|Stop|Listening|Today|Library|History|Settings
ar|العد بالصوت|إيقاف|جارٍ الاستماع|اليوم|المكتبة|السجل|الإعدادات
de|Per Stimme zählen|Stopp|Höre zu|Heute|Bibliothek|Verlauf|Einstellungen
fr|Compter à la voix|Arrêter|Écoute|Aujourd’hui|Bibliothèque|Historique|Réglages
es|Contar por voz|Detener|Escuchando|Hoy|Biblioteca|Historial|Ajustes
it|Conta con la voce|Ferma|In ascolto|Oggi|Biblioteca|Cronologia|Impostazioni
pt|Contar por voz|Parar|Ouvindo|Hoje|Biblioteca|Histórico|Configurações
ru|Голосовой счёт|Стоп|Слушаю|Сегодня|Библиотека|История|Настройки
nl|Tel met stem|Stop|Luisteren|Vandaag|Bibliotheek|Geschiedenis|Instellingen
az|Səslə say|Dayandır|Dinlənilir|Bu gün|Kitabxana|Tarixçə|Parametrlər
fa|شمارش صوتی|توقف|در حال شنیدن|امروز|کتابخانه|تاریخچه|تنظیمات
ur|آواز سے گنیں|روکیں|سن رہا ہے|آج|لائبریری|تاریخ|ترتیبات
bn|কণ্ঠে গণনা|থামুন|শুনছি|আজ|লাইব্রেরি|ইতিহাস|সেটিংস
id|Hitung dengan suara|Berhenti|Mendengarkan|Hari ini|Pustaka|Riwayat|Pengaturan
ms|Kira dengan suara|Berhenti|Mendengar|Hari ini|Pustaka|Sejarah|Tetapan
hi|आवाज़ से गिनें|रोकें|सुन रहे हैं|आज|पुस्तकालय|इतिहास|सेटिंग
bs|Broji glasom|Zaustavi|Slušam|Danas|Biblioteka|Historija|Postavke
sq|Numëro me zë|Ndalo|Po dëgjoj|Sot|Biblioteka|Historiku|Cilësimet
uz|Ovoz bilan sanash|Toʻxtatish|Tinglanmoqda|Bugun|Kutubxona|Tarix|Sozlamalar
kk|Дауыспен санау|Тоқтату|Тыңдап тұр|Бүгін|Кітапхана|Тарих|Баптаулар
sw|Hesabu kwa sauti|Simamisha|Inasikiliza|Leo|Maktaba|Historia|Mipangilio
zh|语音计数|停止|正在聆听|今天|资料库|历史|设置
ky|Үн менен сана|Токтот|Угууда|Бүгүн|Китепкана|Тарых|Жөндөөлөр|Кыргызча|Зикир|Максат|Артка|Нөлдөө
tk|Ses bilen sana|Duruz|Diňlenýär|Şu gün|Kitaphana|Taryh|Sazlamalar|Türkmençe|Zikir|Maksat|Yza|Nolla
tg|Ҳисоби овозӣ|Ист|Гӯш мекунам|Имрӯз|Китобхона|Таърих|Танзимот|Тоҷикӣ|Зикр|Ҳадаф|Бозгашт|Аз нав
ps|په غږ شمېرل|ودرول|اورېدل|نن|کتابتون|تاریخچه|امستنې|پښتو|ذکر|موخه|بېرته|بیا پیل
so|Cod ku tiri|Jooji|Dhagaysanaya|Maanta|Maktabad|Taariikh|Dejinta|Soomaali|Dikri|Hadaf|Ka noqo|Dib u bilow
ha|Ƙirga da murya|Tsaya|Ana sauraro|Yau|Laburare|Tarihi|Saituna|Hausa|Zikiri|Manufa|Soke|Sake saita
zh-Hant|語音計數|停止|正在聆聽|今天|資料庫|歷史|設定|繁體中文|讚念|目標|復原|歸零
ja|音声で数える|停止|聞き取り中|今日|ライブラリ|履歴|設定|日本語|ズィクル|目標|元に戻す|リセット
ko|음성으로 세기|중지|듣는 중|오늘|라이브러리|기록|설정|한국어|지크르|목표|실행 취소|초기화
pl|Licz głosem|Zatrzymaj|Słucham|Dzisiaj|Biblioteka|Historia|Ustawienia|Polski|Zikr|Cel|Cofnij|Wyzeruj
uk|Голосовий підрахунок|Стоп|Слухаю|Сьогодні|Бібліотека|Історія|Налаштування|Українська|Зікр|Мета|Скасувати|Скинути
ro|Numără vocal|Oprește|Ascult|Astăzi|Bibliotecă|Istoric|Setări|Română|Dhikr|Obiectiv|Anulează|Resetează
el|Φωνητική μέτρηση|Διακοπή|Ακρόαση|Σήμερα|Βιβλιοθήκη|Ιστορικό|Ρυθμίσεις|Ελληνικά|Ζικρ|Στόχος|Αναίρεση|Επαναφορά
sv|Räkna med rösten|Stopp|Lyssnar|Idag|Bibliotek|Historik|Inställningar|Svenska|Dhikr|Mål|Ångra|Nollställ
no|Tell med stemmen|Stopp|Lytter|I dag|Bibliotek|Historikk|Innstillinger|Norsk|Dhikr|Mål|Angre|Nullstill
da|Tæl med stemmen|Stop|Lytter|I dag|Bibliotek|Historik|Indstillinger|Dansk|Dhikr|Mål|Fortryd|Nulstil
fi|Laske äänellä|Pysäytä|Kuunnellaan|Tänään|Kirjasto|Historia|Asetukset|Suomi|Dhikr|Tavoite|Kumoa|Nollaa
cs|Počítat hlasem|Zastavit|Poslouchám|Dnes|Knihovna|Historie|Nastavení|Čeština|Dhikr|Cíl|Zpět|Vynulovat
hu|Hangos számlálás|Leállítás|Figyelek|Ma|Könyvtár|Előzmények|Beállítások|Magyar|Dhikr|Cél|Visszavonás|Nullázás
bg|Гласово броене|Спри|Слушам|Днес|Библиотека|История|Настройки|Български|Зикр|Цел|Отмени|Нулирай
sr|Гласовно бројање|Заустави|Слушам|Данас|Библиотека|Историја|Подешавања|Српски|Зикр|Циљ|Опозови|Ресетуј
hr|Broji glasom|Zaustavi|Slušam|Danas|Knjižnica|Povijest|Postavke|Hrvatski|Zikr|Cilj|Poništi|Vrati na nulu
ku|Bi deng bijmêre|Raweste|Guhdarî|Îro|Pirtûkxane|Dîrok|Mîheng|Kurdî|Zikir|Armanc|Vegere|Ji nû ve
ckb|ژماردن بە دەنگ|ڕاگرتن|گوێگرتن|ئەمڕۆ|کتێبخانە|مێژوو|ڕێکخستن|کوردی|زیکر|ئامانج|گەڕانەوە|سفرکردن
ta|குரலில் எண்ணு|நிறுத்து|கேட்கிறது|இன்று|நூலகம்|வரலாறு|அமைப்புகள்|தமிழ்|திக்ர்|இலக்கு|செயல்தவிர்|மீட்டமை
ml|ശബ്ദം വഴി എണ്ണുക|നിർത്തുക|കേൾക്കുന്നു|ഇന്ന്|ലൈബ്രറി|ചരിത്രം|ക്രമീകരണങ്ങൾ|മലയാളം|ദിക്ർ|ലക്ഷ്യം|പഴയപടി|പുനഃക്രമീകരിക്കുക
th|นับด้วยเสียง|หยุด|กำลังฟัง|วันนี้|คลัง|ประวัติ|การตั้งค่า|ไทย|ซิกิร|เป้าหมาย|ย้อนกลับ|รีเซ็ต
vi|Đếm bằng giọng nói|Dừng|Đang nghe|Hôm nay|Thư viện|Lịch sử|Cài đặt|Tiếng Việt|Dhikr|Mục tiêu|Hoàn tác|Đặt lại
fil|Bilangin sa boses|Ihinto|Nakikinig|Ngayon|Aklatan|Kasaysayan|Mga setting|Filipino|Dhikr|Layunin|I-undo|I-reset
pa|ਆਵਾਜ਼ ਨਾਲ ਗਿਣੋ|ਰੋਕੋ|ਸੁਣ ਰਿਹਾ ਹੈ|ਅੱਜ|ਲਾਇਬ੍ਰੇਰੀ|ਇਤਿਹਾਸ|ਸੈਟਿੰਗਾਂ|ਪੰਜਾਬੀ|ਜ਼ਿਕਰ|ਟੀਚਾ|ਵਾਪਸ|ਰੀਸੈੱਟ
am|በድምፅ ቁጠር|አቁም|በማዳመጥ ላይ|ዛሬ|ቤተ መጻሕፍት|ታሪክ|ቅንብሮች|አማርኛ|ዚክር|ግብ|ቀልብስ|ዳግም አስጀምር
dv|އަޑުން ގުނުން|ހުއްޓާ|އަޑުއަހަނީ|މިއަދު|ލައިބްރަރީ|ތާރީޚް|ސެޓިންގްސް|ދިވެހި|ޒިކުރު|ލަނޑުދަނޑި|ފަހަތަށް|އަލުން`;
export const languages = {};
for (const row of lines.split("\n")) {
  const [
    id,
    start,
    stop,
    listening,
    today,
    lib,
    history,
    settings,
    n,
    d,
    g,
    u,
    r,
  ] = row.split("|");
  const [
    name,
    title,
    dhikr,
    goal,
    none,
    count,
    undo,
    reset,
    confirm,
    saved,
    rounds,
    names,
  ] = L[id] || [n, d, d, g, "∞", d, u, r, r + "?", "", "✓", L.en[11]];
  languages[id] = {
    name,
    title,
    dhikr,
    goal,
    none,
    count,
    undo,
    reset,
    confirm,
    saved,
    rounds,
    names,
    start,
    stop,
    listening,
    today,
    lib,
    history,
    settings,
  };
}
// Turkish spellings for library IDs 21–34.
Object.assign(languages.tr.names, {
  21: "Rabbi yessir velâ tuassir Rabbi temmim bi’l-hayr",
  22: "Bismillahirrahmanirrahim",
  23: "Estağfirullah el Azim ve etubu ileyh",
  24: "Ya Hennan",
  25: "Ya Mennan",
  26: "Ya Vedud",
  27: "Ya Latif",
  28: "Allah Zül Celal",
  29: "Ya Galiben Gayra Mağlup",
  30: "Hasbiyallahu ve nimel Vekil",
  31: "Hasbunallah Rabbunallah",
  32: "Ya Kerim",
  33: "Ya Halim",
  34: "Şükran lillah",
});
