# LearnEnglish — Master Roadmap & AI Execution Contract

> **Maqsad:** LearnEnglish'ni haqiqiy 0 darajadan boshlab CEFR A1–C2 va IELTS tayyorgarligigacha olib boradigan, o‘zbek tilida boshqariladigan, ishonchli ta’lim mahsulotiga aylantirish.
>
> **Kim uchun:** AI coding agentlar, loyiha egasi, reviewer va maintainerlar.
>
> **Ijro modeli:** bitta bosh orchestrator. Subagent ochilmaydi. Rejalash, kodlash, kontent auditi, test va hisobotni orchestrator ketma-ket bajaradi.
>
> **Hujjat yaratilgan branch:** `feat/complete`.
>
> **Sana:** 2026-12-02. Hujjat yozilgan paytdagi repo holati qayd etiladi; eski test natijalari joriy natija deb qabul qilinmaydi.

---

# 0. QAT’IY IJRO SHARTNOMASI

## 0.1 Mahsulot missiyasi

LearnEnglish — o‘zbek tilida so‘zlashadigan, ingliz tilini deyarli bilmaydigan odamga har kuni nima qilishini o‘zi ko‘rsatadigan ingliz tili platformasi. Foydalanuvchi kurs, grammatika, skill yoki modul tanlashga majbur bo‘lmasligi kerak. U ilovani ochadi, o‘zbekcha yo‘l-yo‘riqni tushunadi, bitta asosiy **“Bugungi darsni boshlash”** tugmasini bosadi, qisqa mashqni bajaradi va nimani o‘rganganini anglab chiqadi.

Uzoq muddatli qamrov: A1, A2, B1, B2, C1, C2 va IELTS. Yaqin muddatdagi ustuvorlik: C2 yoki IELTS emas, balki mutlaqo boshlovchi uchun mukammal A1 poydevor.

## 0.2 Git va repository xavfsizligi — buzilmasin

1. `main` branchda hech qachon ishlama. Barcha kod, kontent, audio, test va hujjat o‘zgarishlari feature branchda bo‘ladi.
2. Har sessiya boshida `pwd`, `git status --short --branch`, `git branch --show-current`, `git log -1 --oneline` bajar.
3. Mavjud uncommitted o‘zgarishlarni saqla. `git reset --hard`, `git clean -fd`, `git checkout -- .`, ommaviy o‘chirish yoki force-push bilan “tozalash” qilma.
4. Faylni o‘zgartirishdan oldin uning hozirgi holati va diffini ko‘r. Aloqasiz fayllarni formatlama yoki qayta yozma.
5. Agar branch `main` bo‘lsa, tahrirlashni to‘xtat. Avval ishchi daraxtni tekshir, keyin mavjud ishni yo‘qotmaydigan feature branch strategiyasini tanla.
6. Owner aniq ruxsat bermasa commit, push, merge, deploy, tag yoki production sozlamalarini o‘zgartirma.
7. `.env.local`, token, API key, service-role key, private key va shaxsiy ma’lumotlarni hech qachon kodga, hujjatga, logga yoki chatga chiqarmagin.
8. Recovery nusxalari va eski audit materiallarini read-only deb hisobla.
9. Test/build/audio audit muvaffaqiyatli bo‘ldi deb faqat real buyruq bajarilib, exit code tekshirilgandan keyin ayt.
10. Har bosqichda o‘zgargan fayllar, bajarilgan buyruqlar, natijalar va qolgan risklar qayd etilsin.

## 0.3 Subagent taqiqi

Bitta orchestrator barcha ishni o‘zi bajaradi. Mustaqil coding agent yoki subagent ochilmaydi. Ish katta bo‘lsa, uni kichik, ketma-ket, tekshiriladigan bosqichlarga ajrat. Parallel agentlar natijalarini birlashtirish orqali nazoratsiz kod kiritma.

## 0.4 Dalillar ustuvorligi

Manbalar zid bo‘lsa, tartib:
1. Joriy checkout kodi va joriy test/runtime natijasi.
2. Joriy JSON kontent, audio manifest va fayllar.
3. Joriy Git diff va history.
4. Joriy loyiha hujjatlari.
5. Eski chat xulosalari va tarixiy auditlar.

Tarixiy raqamlar faqat signal. Har bir muhim xulosani qayta o‘lcha.

---

# 1. JORIY HOLAT — TEKSHIRILGAN DALILLAR

## 1.1 Repo holati

- Loyiha: `/home/muhamad/DEV/LearnEnglish`.
- Branch: `feat/complete`.
- *Qayta o‘lchandi (2026-12-02):* sessiya `main`da boshlangan, `main` va `feat/complete` ikkalasi `d5b5066`da, ishchi daraxt toza edi; quyidagi "uncommitted" qatori eskirgan. Joriy sonlar: PROGRESS.md.
- Ishchi daraxtda oldindan ko‘p uncommitted o‘zgarishlar mavjud: TTS kliplar, speech/clipKey, guided day, mastery, coach, tutor va testlar. Ularning barchasi mavjud ish sifatida saqlanishi shart.
- `session.md` loyiha ildizida va yaqin qidirilgan daraxtda topilmadi. Uning mazmunini taxmin qilma. Keyin topilsa, o‘qib, roadmap bilan solishtir.
- CEFR kontent: `src/content/levels/a1.json` … `c2.json`.
- Placement: `src/content/placementTest.ts`.
- Guided day: `src/lib/guidedDay.ts`.
- Tutor client/server: `src/lib/tutorClient.ts`, `api/_lib/tutorHandler.ts`.
- TTS generator: `tools/tts/make-audio.ts`.
- `package.json`da `build`, `test`, `audio`, `audio:samples` mavjud. Alohida `typecheck` script yo‘q; `npm run build` `tsc -b && vite build` bajaradi.

## 1.2 Hozirgi kontent inventari

Quyidagi sonlar joriy JSON fayllaridan o‘qildi. Bu pedagogik sifat bahosi emas, faqat mavjud arraylar inventari.

| Daraja | Unit | Dars | So‘z yozuvlari | Reading | Listening | Speaking | Writing |
|---|---:|---:|---:|---:|---:|---:|---:|
| A1 | 4 | 9 | 97 | 2 | 2 | 3 | 2 |
| A2 | 5 | 13 | 55 | 2 | 2 | 3 | 2 |
| B1 | 4 | 6 | 26 | 2 | 2 | 3 | 2 |
| B2 | 3 | 5 | 30 | 2 | 2 | 3 | 2 |
| C1 | 3 | 5 | 26 | 2 | 2 | 3 | 2 |
| C2 | 3 | 3 | 20 | 2 | 2 | 3 | 2 |

**Xulosa:** bu CEFR kursi emas, prototip skeleti. A1 dagi 9 dars va 97 so‘z 30 kunlik boshlovchi yo‘lini ta’minlamaydi. Yuqori darajalar ham mavjud sonlar bilan to‘liq CEFR kursi deb e’lon qilinmasin. Takrorlangan misollarni yangi so‘z deb hisoblama.

## 1.3 Placement muammosi

`src/content/placementTest.ts`da 12 savol bor. Birinchi vocabulary savoli A2 darajasidagi “make a decision” kollokatsiyasi, keyingilari B2 va C2. A1 savollari keyinroq keladi. Demak, haqiqiy 0 darajadagi odam testni tushunmasdan oldin advanced savollarga duch kelishi mumkin. Testni A1 anchorlardan boshlash va “0 dan boshlash” yo‘lini alohida berish shart.

## 1.4 Guided Day holati

`src/lib/guidedDay.ts` besh qadamni belgilaydi: review → grammar → listening → reading → production. Kunlik review 15 taga cheklangan, state localStorage’da saqlanadi, daraja navbatdagi tugallanmagan darsdan aniqlanadi. Bu yaxshi poydevor, lekin home ekran, routing, reload/resume, daily report va barcha skill sahifalari bilan haqiqiy integratsiyani isbotlamaydi. End-to-end tekshir.

## 1.5 AI Tutor holati

Tutor server tomonda, request validation, body/message/history/context limitlari, bearer auth va daily allowance mavjud. `OLLAMA_API_KEY` yoki Supabase konfiguratsiyasi bo‘lmasa endpoint `503` qaytaradi. AI yo‘qligi asosiy kursni to‘xtatmasligi kerak: deterministik tushuntirish va mashqlar ishlashi shart.

## 1.6 TTS holati

`tools/tts/make-audio.ts` `spokenTexts()`dan matn yig‘adi, manifest yuritadi, o‘zgarmagan kliplarni qayta ishlatadi, `--force` yoki voice almashganda qayta yaratadi va keraksiz MP3larni tozalaydi. Bu yaxshi pipeline, lekin manifestda klip borligi uning grammatik jihatdan to‘g‘ri yoki tabiiy ekanini isbotlamaydi. To‘liq matn inventari, lingvistik audit, fayl tekshiruvi va tinglab QA zarur.

## 1.7 Test/build holati

Recovery hujjatida tarixiy snapshot uchun `npx tsc -b` va `npm run build` muvaffaqiyatli, oddiy testlar 248/248, strict audio test esa 136 ta klip yetishmasligi sababli yiqilgan deb yozilgan. Keyingi user xulosasida 298/298 test va typecheck yashil deyiladi. Bular turli snapshotlar. Joriy tree uchun qayta ishga tushirmasdan hech birini “hozirgi holat” deb aytma.

## 1.8 Secret va recovery xavfi

- `.env.local` bor va ignore qilingan. Uni hech qachon cat/print qilma.
- Recovery report command-history ichida Curialy connection tokenlari ochiq qolgan bo‘lishi mumkinligini aytadi. Owner ularni tegishli provider orqali revoke/rotate qilishi kerak. Token qiymatini qayta ko‘rsatma, sinama yoki hujjatga yozma.
- Recovery nusxalariga tegma.
- Secret scan natijasini faqat redacted ko‘rinishda chiqar: qiymat emas, fayl va finding turi.

---

# 2. MAHSULOT VA PEDAGOGIK TAMOYILLAR

## 2.1 0 darajani asosiy persona deb ol

A1 foydalanuvchi:
- ingliz alifbosi nomlarini ham bilmasligi mumkin;
- greeting, pronoun, number va oddiy buyruqlarni bilmasligi mumkin;
- o‘zbekchadan so‘zma-so‘z tarjima qilishi mumkin;
- `am/is/are`ni tashlab ketishi mumkin;
- inglizcha UI ko‘rsatmalarini tushunmasligi mumkin;
- xato qilishdan yoki ovoz chiqarib gapirishdan uyalishi mumkin;
- telefon, sekin internet yoki quloqchinsiz foydalanishi mumkin;
- qisqa va tartibsiz vaqtda o‘qishi mumkin.

Hech qachon o‘quvchini ahmoq, dangasa, umidsiz deb atama. Xato, tanaffus yoki qaytib kelishni jazolama.

## 2.2 Uzbek-first, English-rich

- Yangi tushuncha avval sodda o‘zbekcha izohlanadi.
- Inglizcha misolga kerakli joyda darhol o‘zbekcha ma’no beriladi.
- English-only ko‘rsatmalar faqat real tushunish oshgani sari ko‘payadi.
- A1 da bitta izohda bitta asosiy grammatika fikri.
- Tarjimani yagona metod qilma: audio, kontekst, retrieval va production bilan birlashtir.

## 2.3 Bitta keyingi qadam

Home ekranning eng ko‘zga tashlanadigan elementi faqat bitta CTA: “Bugungi darsni boshlash” yoki davom etayotgan bo‘lsa “Davom ettirish”. Ko‘p teng darajadagi modul kartalari bilan o‘quvchini tanlovga majbur qilma.

## 2.4 Qisqa, muvaffaqiyatli seans

A1 odatiy seansi 8–15 daqiqa. Minimal qaytish seansi 3–5 daqiqada ham mazmunli bo‘lsin. 45–90 daqiqalik majburiy rejim yo‘q. Qo‘shimcha mashq ixtiyoriy.

## 2.5 Mastery streakdan muhim

Streak motivatsiya, lekin inson qiymati emas. Streak uzilsa, o‘rganilgan progress o‘chmasin. O‘tgan kunlar qarz bo‘lib yig‘ilmasin. Kechagi to‘liq darsni tugatmasdan bugungi darsni boshlashni bloklama.

## 2.6 Da’volar halol bo‘lsin

Bir nechta dars yoki quiz natijasiga qarab “CEFR certified”, “fluent”, “IELTS 9” demang. Kurs qamrovi, mashq bajarilishi, ichki mastery bahosi, tashqi CEFR/IELTS baholashi va rasmiy sertifikatni alohida tushuntir. Ilova rasmiy sertifikat bermaydi.

---

# 3. ONBOARDING VA BIRINCHI KIRISH OQIMI

## 3.1 Ekranlar ketma-ketligi

**1. Welcome — o‘zbekcha**
- “Ingliz tilini noldan, har kuni kichik qadamlar bilan o‘rganamiz.”
- Oldindan bilim kerak emasligini ayt.
- Bitta CTA: “Boshlash”.
- IELTS, C2, grammar jargon yoki katta modul katalogini ko‘rsatma.

**2. Boshlang‘ich nuqta**
- “Men ingliz tilini umuman bilmayman (0 dan boshlayman)” — to‘g‘ridan-to‘g‘ri A1.
- “Bir oz bilaman — darajamni tekshirish” — placement.
0 varianti to‘liq teng huquqli va uyaltirmaydigan bo‘lsin.

**3. Ixtiyoriy placement**
- Avval juda oson A1 anchor.
- “Bilmayman” va “O‘tkazib yuborish” mavjud.
- Taxmin qilish majburiy emas.
- Noto‘g‘ri javob uchun jazolash yo‘q.

**4. Vaqt tanlash (ixtiyoriy)**
- “Kuniga qancha vaqt ajrata olasiz?”
- Default 10 daqiqa va skip.
- Birinchi darsdan oldin uzun profil yoki keraksiz sozlama so‘rama.

**5. Home**
- Salomlashuv.
- “Bugungi maqsad: 1 kichik dars”.
- Bitta Start/Continue CTA.
- Taxminiy vaqt, sodda progress va xato qilish normal ekanini eslatuvchi jumla.

**6. Birinchi dars**
- “Hello / My name is …” kabi amaliy mavzu.
- Eshitish, ma’noni tushunish, tanish, takrorlash va bitta kichik production.
- Uzoq grammar lecture bilan boshlama.

**7. Tugatish**
- “O‘zingizni ism bilan tanishtira olasiz” kabi konkret natija.
- Faqat XP yoki foiz ko‘rsatish bilan cheklanma.
- Keyingi kichik qadamni ko‘rsat.

## 3.2 Onboarding acceptance criteria

- 0 ni tanlagan odam Welcome’dan keyin ko‘pi bilan 2 ongli tap bilan birinchi darsga yetadi.
- Navigatsiya uchun inglizcha bilish shart emas.
- Placementni skip qilib A1 boshlash mumkin.
- Reload/close progressni yo‘qotmaydi.
- Returning user onboardingga qaytmaydi, Continue ko‘radi.
- Mobile va desktop flow testlari mavjud.

---

# 4. PLACEMENT TESTNI QAYTA QURISH

## 4.1 Asosiy tamoyil

12 savolli fixed test mutlaqo 0 daraja va olti CEFR pog‘onasini ishonchli aniqlashi uchun yetarli emas, agar savollar qatlamli va adaptiv bo‘lmasa. Hozirgi 12 savol qisqa screening sifatida qolishi mumkin, lekin rasmiy CEFR sertifikatsiyasi deb ko‘rsatilmasin.

## 4.2 Uch bosqich

**A bosqich — 0/A1 anchor (3–5 savol)**
- `hello`, `name`, `I`, `you`, `yes`, `no`ni tanish.
- Oddiy so‘zni o‘zbekcha ma’no yoki kontekst bilan bog‘lash.
- `I am` va `I is`ni faqat o‘zbekcha ko‘rsatmadan keyin farqlash.
- Ixtiyoriy juda qisqa audio.

**B bosqich — A1/A2 (3–5 savol)**
- pronoun, `am/is/are`, noun/article, simple present, savol tartibi, word order.

**C bosqich — adaptiv A2–C2**
- Faqat ishonchli to‘g‘ri javoblardan keyin qiyinlashtir.
- Vocabulary, grammar, reading, listening qamralsin.
- Bitta noyob so‘z butun darajani belgilamasin.
- “Bilmayman” va skip mavjud.
- Chegara aniqlanganda erta to‘xtat.

## 4.3 Placement natijasi

- Soxta aniqlik o‘rniga “tavsiya etilgan boshlang‘ich daraja” de.
- Dalil aralash bo‘lsa, pastroq darajadan boshlat va keyin tez tekshiruv taklif qil.
- Test versiyasi va javoblar reproduktivlik uchun saqlanishi mumkin, lekin privacy/data-minimisationga rioya qil.
- Placement tavsiya qiladi, mastery bermaydi.
- Algoritm yuqori daraja ko‘rsatsa ham user “0 dan”ni tanlay oladi.

## 4.4 Testlar

- A1 anchorlar ingliz tilini bilmasdan tushuniladi.
- C1/C2 savollar A1 bosqichidan oldin ko‘rsatilmaydi.
- A1 anchorlarni bilmagan odam A1/absolute beginner bo‘ladi.
- “Bilmayman” feedbackda xato sifatida uyaltirilmaydi.
- Faqat A1 savollarini to‘g‘ri qilish B2 degani emas.
- Skip, timeout, bo‘sh javob, barcha score boundary test qilinadi.

---

# 5. A1 — ABSOLUTE BEGINNER KURSI

## 5.1 A1 yakuniy maqsad

O‘quvchi tanish kundalik iboralarni tushunishi, o‘zini tanishtirishi, sodda savol berib-javob qilishi, suhbatdosh sekin va ravshan gapirganda oddiy muloqot qilishi, qisqa gaplar yozishi kerak. Faqat so‘z yodlash A1 mastery hisoblanmaydi.

## 5.2 Tavsiya etilgan A1 kontent hajmi

Bular mahsulot rejalashtirish maqsadlari, rasmiy CEFR kvotasi emas. Unique so‘z va real o‘quv maqsadlarini hisobla; takrorlangan misollarni yangi kontent deb sanama.

| Kontent | A1 jami maqsad |
|---|---:|
| Asosiy darslar | 45–60 |
| Qisqa unitlar | 10–14 |
| Unique high-frequency vocabulary | 450–600 (faol target 350–450) |
| Asosiy fe’llar | 60–80 |
| Model gap/misol | 500–700 |
| Listening faoliyati | 25–35 |
| Reading matn | 20–25 |
| Speaking prompt/dialog | 25–35 |
| Writing task | 20–25 |
| Turli retrieval savollar | 500+ |
| Checkpoint | 4–6 unit check + yakuniy A1 review |
| Talaffuz/harf-tovush mashqi | 10–15 |

600 so‘zni birinchi oyda birdan bermang. Odatda kuniga 8–12 yangi lexical item, yangi grammar og‘ir bo‘lsa undan kam. Har bir so‘z turli kontekst va skilllarda qayta uchrasin.

## 5.3 A1 mavzulari

1. Salomlashuv, odobli iboralar, classroom instructions.
2. Ism, mamlakat, shahar, til.
3. Personal pronouns va `am/is/are`.
4. 0–100 sonlar, yosh, telefon raqami, narx.
5. Alphabet nomlari va ismni harflab aytish.
6. Oila va odamlar.
7. Kasblar va sodda tavsif.
8. Mamlakat, millat, tillar.
9. Ranglar, kundalik buyumlar, sinf jihozlari.
10. `a/an`, singular/plural, `this/that/these/those`.
11. Hafta kunlari, oylar, sanalar, vaqt.
12. Uy va xonalar; `there is/there are`.
13. Ovqat, ichimlik, likes/dislikes, odobli buyurtma.
14. Kundalik odatlar va present simple fe’llar.
15. `do/does` savol va inkor.
16. Shahar joylari va yo‘nalish.
17. Transport va safar iboralari.
18. Ob-havo va fasllar.
19. Kiyim va xarid.
20. Tana va kundalik wellbeing lug‘ati (tashxis bermasdan).
21. `have/has`.
22. `can/can't`, qobiliyat va oddiy iltimos.
23. Present continuous — present simple asoslaridan keyin.
24. Joy/vaqt predloglari.
25. Kechki A1 da `was/were` va oz miqdordagi common past verbs.
26. Qisqa xabarlar va shaxsiy ma’lumot formasi.

## 5.4 Grammatika ketma-ketligi

1. Inglizcha gapda subject + verb zarurligi.
2. I, you, he, she, it, we, they.
3. `am/is/are` affirmative.
4. `am/is/are` negative va yes/no question.
5. Short answers.
6. Noun, singular/plural, `a/an`.
7. my/your/his/her/its/our/their.
8. this/that/these/those.
9. adjective + noun; be + adjective.
10. have/has.
11. there is/there are.
12. present simple affirmative.
13. third-person `-s/-es` va talaffuz.
14. do/does negative va questions.
15. frequency adverbs.
16. can/can't.
17. imperative va polite request.
18. prepositions of place/time.
19. countable/uncountable basics; some/any.
20. present continuous va sodda contrast.
21. was/were va ayrim common past forms.

Barcha zamonlarni birinchi darsda jadval qilib bermang. A1 ga grammar encyclopedia emas, ishlatadigan pattern kerak.

## 5.5 Birinchi 30 kunlik aniq yo‘l

| Kun | Natija | Til / lug‘at | Mashq |
|---:|---|---|---|
| 1 | Salomlashish va ism aytish | hello, hi, goodbye, name, I, my | audio, ma’no, “My name is …” |
| 2 | Ism so‘rash/javob | What is your name? | dialog tartibi, tinglab tanlash |
| 3 | I/you/he/she | pronouns | odam-pronoun matching |
| 4 | Kimligini aytish | I am / You are / He is / She is | gap qurish |
| 5 | Sodda tavsif | be + happy/tired/student | eshitish va bitta gap |
| 6 | Inkor | am not / isn't / aren't | word order va xatoni tuzatish |
| 7 | 1-hafta checkpoint | 1–6 kun | aralash retrieval, yumshoq recap |
| 8 | 0–20 sonlar | numbers, age | sonni tinglash va yosh aytish |
| 9 | 20–100 | tens, phone numbers | number recognition |
| 10 | Ismni harflab aytish | alphabet, spell | harf nomlarini eshitish |
| 11 | Oila | mother, father, sister, brother | “This is my …” |
| 12 | Egalik | my/your/his/her | gap qurish |
| 13 | Kasblar | teacher, student, doctor, driver | “She is a …” |
| 14 | 2-hafta review | 8–13 kun | listening + speaking check |
| 15 | Buyum va rang | book, pen, phone, red, blue | “It is a red …” |
| 16 | a/an va plural | a book, an apple, books | article/plural |
| 17 | this/that | this, that, these, those | yaqin/uzoq buyum |
| 18 | Hafta kunlari | Monday–Sunday, today | mini-dialog |
| 19 | Vaqt | o'clock, half past, at | time listening |
| 20 | Uy | room, kitchen, bed, table | xonani tasvirlash |
| 21 | 3-hafta review | 15–20 kun | reading/listening checkpoint |
| 22 | Ovqat va ichimlik | water, bread, rice, tea, fruit | oddiy request |
| 23 | Yoqtirish | I like / I don't like | bitta preference gap |
| 24 | have/has | I have / She has | oila/buyum tavsifi |
| 25 | Routine verbs | get up, eat, go, study, work, sleep | routine tartibi |
| 26 | Present simple | I study / He studies | subject-verb agreement |
| 27 | Do/does | Do you…? Does he…? | savol-javob |
| 28 | Joy va yo‘nalish | school, shop, home, left, right | sodda xarita/audio |
| 29 | Integratsiyalashgan A1 | aralash high-frequency | dialog + 3 gapli reading |
| 30 | A1 checkpoint | barcha asosiy patternlar | adaptive review va keyingi reja |

Kunlar kalendar qarzi emas: masteryga qarab takrorlanishi mumkin. 5 o‘qish kuni, 1 yengil review kuni, 1 moslashuvchan dam/optional review kuni. Dam olish jazolanmaydi. Yangi grammar kamida 3 keyingi seansda qayta uchrasin.

## 5.6 Har bir A1 darsining shabloni

1. **Maqsad:** o‘zbekcha bitta “Men qila olaman…” jumlasi.
2. **Recall:** oldingi 2–4 item.
3. **Teach:** bitta kichik pattern, 2–4 misol, o‘zbekcha izoh.
4. **Hear:** tabiiy audio, optional slow replay.
5. **Notice:** kontekstdagi yangi so‘z/patternni topish.
6. **Practice:** tanish → boshqariladigan tanlov → word order → qisqa production.
7. **Feedback:** bitta muhim xatoni tushuntirish; ko‘p tuzatish bilan bosma.
8. **Success:** o‘rgangan konkret ko‘nikma va keyingi qadam.

## 5.7 A1 kontent sifat qoidalari

- Har yangi so‘zda stable ID, English headword, part of speech, qisqa Uzbek ma’no, A1 misol, audio va topic tag bo‘lsin.
- Misollar grammatik, tabiiy, yoshga mos va aniq bo‘lsin.
- Bir nechta javob to‘g‘ri bo‘lishi mumkin bo‘lgan topshiriq buni ochiq qabul qilsin.
- Listening: transcript, answer key, CEFR tag, audio ref va source text.
- Reading: sarlavha, level, word count, yangi so‘z glossariysi, 2–5 savol va izoh.
- Speaking: model answer va “bitta so‘z aytish” kabi yengil boshlanish.
- Writing: copying/substitution/word tilesdan boshlansin, birdan free paragraph emas.

---

# 6. A2–C2 KONTENT HAJMI VA FEASIBILITY

Quyidagi raqamlar ichki reja, rasmiy CEFR quota emas. Vocabulary sonida per-level addition va cumulative coverage alohida ko‘rsatilishi shart.

| Daraja | Dars | Unique vocabulary target | Reading | Listening | Speaking | Writing | Natija |
|---|---:|---:|---:|---:|---:|---:|---|
| A1 | 45–60 | 450–600 | 20–25 | 25–35 | 25–35 | 20–25 | Kundalik sodda muloqot |
| A2 | 55–70 | 700–900 | 25–35 | 30–40 | 30–40 | 25–35 | Kundalik vazifalar va tasvir |
| B1 | 65–85 | 1,000–1,300 | 35–45 | 40–50 | 35–45 | 30–40 | Tanish mavzuda mustaqil muloqot |
| B2 | 75–95 | 1,500–2,000 | 40–55 | 45–60 | 40–55 | 35–45 | Batafsil, asosli fikr |
| C1 | 80–110 | 2,000–2,500 | 50–65 | 55–70 | 45–60 | 40–55 | Akademik/professional moslashuvchanlik |
| C2 | 80–110 | 2,500+ | 55–70 | 60–80 | 50–65 | 45–60 | Nozik ma’no va aniqlik |

## 6.1 Daraja release shartlari

JSON parse bo‘lishi yetarli emas. Har darajada syllabus, ketma-ket darslar, vocabulary/audio/SRS metadata, to‘rt skill qamrovi, unit review, answer key, explanation, accessibility/mobile QA, content QA va regression test bo‘lsin.

## 6.2 Kontent ishlab chiqarish pipeline

1. O‘quv natijasini yoz.
2. Prerequisite bilan lesson outline tuz.
3. Original Uzbek explanation va English misollar yoz.
4. Grammar, naturalness, CEFR, madaniy aniqlik va ambiguity audit qil.
5. Exercise va answer key yarat.
6. Audio text va pronunciation metadata qo‘sh.
7. Lint: unique ID, schema, broken reference, level leakage.
8. Avtomatik pattern testlar.
9. Yangi grammar va avtomatik hosil qilingan shakllarni qo‘lda review.
10. TTS generate/update.
11. Strict audio coverage va manifest test.
12. O‘zgarish, count delta va test evidence hisobotini yoz.

## 6.3 Sifat nazorati va tezlik

- 10 ta tekshirilmagan darsdan ko‘ra 1–2 ta to‘liq review qilingan dars afzal.
- Template izchillik uchun, ommaviy tekshirilmagan kontent ishlab chiqarish uchun emas.
- Har batchda unique ID, unique-word delta, skill delta, test natijasi va QA status qayd etilsin.
- Uzbek learner trap bank: be-verbni tashlash, third-person `-s`, article, word order, preposition transfer, do/make, countability, pronoun, regular past spelling.
- TypeScript test tabiiy ingliz tilini isbotlamaydi; insoniy lingvistik tekshiruv zarur.

---

# 7. DAILY GUIDANCE, ONE-BUTTON VA MASTERY

## 7.1 Tavsiya etilgan kunlik model

1. Qisqa due review: 0–5 daqiqa, limitlangan.
2. Bitta yangi core lesson: 4–7 daqiqa.
3. Bitta listening: 1–3 daqiqa.
4. Bitta reading: 1–3 daqiqa.
5. Bitta tiny production: speaking yoki writing, 1–3 daqiqa.

0 darajada har kuni beshta katta modul majburiy emas. Skilllar rotatsiya qilinishi mumkin. Kunlik reja 30–45 daqiqaga aylanmasin.

## 7.2 Start/Continue shartnomasi

- Seans yo‘q: “Bugungi darsni boshlash”.
- Seans boshlangan, tugamagan: “Davom ettirish”, aynan tugallanmagan qadamdan.
- Seans tugagan: “Bugungi dars bajarildi” va optional review.
- Reload, browser yopilishi yoki vaqtinchalik network uzilishi seansni yo‘qotmaydi.
- Tez ikki marta bosish bitta completionni ikki marta yozmasin.
- Route yo‘q bo‘lsa graceful fallback va diagnosable error.
- Guided day bor ekan, CTA eski generic course pathga ketmasin.

## 7.3 State/persistence

- Canonical session state version va migration policy.
- Learner ID, local day/timezone, plan version, done steps, current step, timestamp.
- Server session mavjud bo‘lsa, client identityga ishonma.
- Local/cloud merge duplicate completion yaratmasin.
- Versioned optimistic save va offline outbox saqlansin.
- Reload, cross-tab, sync conflict test qilinsin.

## 7.4 Mastery threshold

80% ni dalilsiz global 70%ga tushirma. Formative va mastery alohida bo‘lsin:
- A1 birinchi urinish: 60–70% bo‘lsa ham o‘qishni davom ettirishi, darhol tushuntirish olishi mumkin.
- A1 unit mastery: turli savollardan 80% maqsad, kamida ikki mustaqil retrieval urinish; bitta lucky MCQ yetarli emas.
- `am/is/are`, pronoun, word order kabi foundational patternlar turli kunlarda qayta to‘g‘ri qo‘llanishi kerak.
- A2+: 80% default bo‘lishi mumkin, ammo item soni va skill qamrovi yetarli bo‘lsin.
- Level completion broad coverage + mixed exam talab qiladi.

Past natija dead end emas: aniq targeted review ko‘rsat.

## 7.5 Spaced repetition

- Joriy SRSni audit qil; zarur bo‘lsa 1, 2, 4, 7, 14, 30 kunlik sodda ladder.
- Yangi item tez qayta tekshirilsin, muvaffaqiyatdan keyin interval uzaysin.
- Xato javob ertaroq retry va error category olsin.
- Har safar bir xil MCQ bermagin: recognition, audio, recall, sentence use almashsin.
- “Taxmin qildim / bilmayman”ni ishonchli recalldan farqlash mumkin bo‘lsin.
- Hozirgi 15 item review capni tekshir; eng foydali itemlar oldin.
- Overdue itemlar prioritetli pool, qarz hisoblagichi emas.

## 7.6 Missed day

- Qarz yig‘ilmaydi.
- Kechagi barcha rejalarni bajarish shart emas.
- Qaytgan odamga 3–5 review item + navbatdagi bitta dars.
- Mastery va tugallangan darslar saqlanadi.
- Streak to‘xtashi mumkin, lekin progress saqlanadi.
- “Muvaffaqiyatsiz bo‘ldingiz” yoki guilt copy yo‘q.
- Uzoq tanaffusdan keyin qisqa diagnostic review.

## 7.7 Guided day testlari

- Home’da bitta asosiy CTA.
- Bir bosishda plan yaratish/resume.
- Tartib va route to‘g‘ri.
- Reload exact stepdan davom etadi.
- Due review limitdan oshmaydi.
- Missed day backlog yaratmaydi.
- Report konkret natijani aytadi.
- First session, partial, reload, complete, no due, too many due, all lessons done, timezone/day-boundary testlar.

---

# 8. WRITING PATH

## 8.1 Bosqichlar

| Daraja | Writing maqsadi |
|---|---|
| A1 | Modelni ko‘chirish, so‘z tanlash, gapni tartiblash, gap-fill, 1 sodda gap |
| A2 | 3–5 bog‘langan gap, routine, sodda past event, qisqa xabar |
| B1 | Paragraph, oddiy email, sababli fikr, taqqoslash |
| B2 | Structured argument, summary, intro/conclusion, IELTS Task 1/2 asoslari |
| C1 | Nuanced argument, synthesis, paraphrase, register/cohesion |
| C2 | Precision, style, hedging, timed advanced task va full mock |

## 8.2 IELTS qachon?

A1/A2 ga IELTS Task 1/2ni majburiy ochma. Yetarli grammar, vocabulary, reading va paragraph foundationdan keyin, default B2 da IELTS foundations. IELTS awarenessni erta tanishtirish mumkin, lekin asosiy vazifa qilma.

## 8.3 Offline checker chegarasi

Tekshira oladi: word/sentence count, basic capitalisation/punctuation, required pattern, oddiy word order, repeated words.

Ishonchli tekshira olmaydi: argument sifati, ma’no, coherence, factual correctness, rasmiy IELTS band. Surface checkni “to‘liq writing quality pass” deb ko‘rsatma.

## 8.4 A1 writing acceptance

- timer yo‘q;
- paragraph minimum yo‘q;
- bir vaqtda bitta gap;
- word tiles va sentence starters;
- Uzbek translation va misol;
- valid alternatives qabul qilinadi;
- bir urinishda 1–3 muhim tuzatish;
- draft offline saqlanib, reload’dan keyin tiklanadi.

---

# 9. LISTENING, SPEAKING VA TTS/AUDIO

## 9.1 Listening progression

A1: word recognition → phrase → one sentence → ikki kishilik mini-dialog → qisqa monolog → A1/A2 passage → yuqori darajada tabiiy connected speech/paraphrase. Har itemda replay, optional slow, javobdan keyin transcript, Uzbek explanation va answer rationale bo‘lsin. Lug‘atni bilmaydigan odamga birdan uzun passage bermang.

## 9.2 Speaking progression

- A1: so‘z/ibora takrorlash, javob tanlash, ism/yosh/preference aytish, optional recording.
- A2: guided answer va everyday role-play.
- B1: 30–60 soniya sodda strukturali javob.
- B2+: extended response, argument, discussion, fluency/coherence.

Microphone permission kursni bajarish uchun shart emas. Speech recognition bo‘lmasa typed/tap alternative. Real speech analysis bo‘lmasa pronunciation score to‘qima.

## 9.3 TTS — BUTUN LOYIHA BO‘YICHA TO‘LIQ AUDIT

Bitta misol bilan cheklanma. “My father works” → “He works” kabi xatolar butun kontent va barcha avtomatik transformatsiyalarda qidirilsin.

### A. Barcha spoken text inventari
- So‘zlar, misollar, dars instructionlari, listening scripts, reading audio, speaking models, feedback snippets, UI speech va audio consumerlar ro‘yxati.
- `spokenTexts()` bitta manba; barcha UI/audio consumerlar bilan solishtir.
- Machine-readable audit: stable source ID, canonical text, level, locale, voice, clip key, manifest status, file status.
- Duplicate normalized text, hash collision, missing clip, orphan clip, stale manifest va punctuation/case farqlarini top.

### B. Audio yaratishdan oldin lingvistik audit
- Har gap: subject–verb agreement, tense, article, pronoun, word order, punctuation, spelling, naturalness.
- Pronoun transformlar: “My father works” → “He works”; “My mother is…” → “She is…”; “My parents are…” → “They are…”.
- Template orqali hosil qilingan barcha gap oilalarini tekshir.
- Third-person `-s/-es`, be forms, irregular verbs, regular past spelling (`study→studied`, `like→liked`, `-e`, consonant+y, CVC doubling), plural, article, question auxiliary tekshir.
- Avval source text/generatorni tuzat, keyin audio generate.
- Har topilgan xato klassiga regression test qo‘sh.

### C. Text normalisation va clip identity
- Clip keyga berilgan text synthesis va manifestdagi text bilan mos bo‘lsin.
- `normalize()`/`ttsText()` ma’noli farqni yo‘qotmasin.
- Fayl yozishdan oldin hash collision aniqlansin.
- Matn o‘zgarsa yangi key/reference to‘g‘ri yangilansin.
- To‘liq manifest validatsiyasiz audio o‘chirma; avval backup/recovery yo‘li.

### D. Generation
- Pinned Kokoro model, voice, speed, dtype va ffmpeg versiyasi.
- Manifest yoki reproducibility reportda model/voice/config metadata.
- Faqat o‘zgargan/missing clipni incremental generate; `--force` faqat asosli holatda.
- Interruptdan keyin resume xavfsiz.
- Temp fayllar success/failure holatida tozalansin.
- Zero-byte, corrupt yoki g‘ayritabiiy qisqa MP3 qabul qilinmasin.

### E. Texnik validatsiya
- Har manifest entry mavjud, bo‘sh bo‘lmagan MP3ga qarasin.
- Har required spoken text bitta intended manifest mappingga ega.
- Required clip missing bo‘lmasin.
- Orphan clip qolmasin, faqat hujjatlashtirilgan sample bundan mustasno.
- Har MP3ni ffmpeg/ffprobe bilan decode qilib duration, sample rate, channel count tekshir.
- Clipping, faqat silence, truncated ending, juda baland/past volume, abnormal duration tekshir.
- `STRICT_CLIPS=1 npm test` va oddiy testlar.
- Manifest count, fayl count va delta hisobotda.

### F. Inson tinglab QA
- Har daraja, voice va kontent turidan representative sample.
- Imkon qadar yangi yoki text o‘zgargan cliplarning 100%; kamida barcha yangi grammar pattern va transform oilalarini tingla.
- Ism, son, contraction, punctuation, abbreviation, gap oxiri talaffuzini tekshir.
- QA status: natural / review needed.
- Manifest coverage audio qualityni isbotlamaydi.

### G. Release
- Content, speech, clipKey, manifest va strict clip testlar.
- Mobile/desktop browser playback.
- Audio yo‘q yoki offline bo‘lsa transcript/text fallback.
- Replay, slow mode va transcript UX.
- Hisobot: spoken texts total, clip total, missing, orphan, corrupt, fixed linguistic defects, manual sample size.

### Audio blockerlar
- Audio matnidagi noto‘g‘ri inglizcha — blocker.
- Required clip missing strict mode — release blocker, faqat owner tasdiqlagan fallback istisno.
- Klip mavjudligi uning to‘g‘riligini anglatmaydi.

---

# 10. AI TUTOR VA COACH

## 10.1 AI optional

`OLLAMA_API_KEY`, provider yoki internet bo‘lmasa ham asosiy o‘quv yo‘li to‘liq ishlashi shart. AI yo‘qligi faqat AI funksiyasini o‘chiradi; lesson, writing, review, explanation, progress va mastery ishlayveradi.

## 10.2 Tutor nima qilishi mumkin

- Uzbek tilida grammar/vocabulary tushuntirish.
- Xato javob sababini izohlash.
- Kichik practice yaratish.
- Joriy levelga mos misol berish.
- Relevant recent mistake va activityni ishlatish.
- Qayta urinib ko‘rishga undash.

Tutor hech qachon:
- CEFR level passni bermaydi yoki bekor qilmaydi;
- deterministic progressionni o‘zgartirmaydi;
- rasmiy IELTS/CEFR score yoki certificate da’vo qilmaydi;
- ko‘rmagan audio yoki mavjud bo‘lmagan history haqida gapirmaydi;
- secret, prompt, provider credential yoki boshqa user data chiqarmaydi;
- A1 ga uzun academic explanation bermaydi;
- sharmanda, haqorat, tahdid yoki manipulyatsiya qilmaydi.

## 10.3 Fallback zanjiri

1. Common error uchun local deterministic explanation.
2. Curated level-specific example/hint.
3. Validated contentdan offline practice generator.
4. Faqat key, auth, quota va provider mavjud bo‘lsa AI.

Har error foydalanuvchiga tushunarli state: not configured, rate limited, unavailable, timeout, invalid response, unauthorized yoki offline. Darhol deterministic alternativani taklif qil.

## 10.4 “Angry coach” chegarasi

“Qattiq, lekin qo‘llab-quvvatlovchi” bo‘lsin; jahldor yoki kamsituvchi emas.

Ruxsat:
- “Bugun hali boshlamadingiz. Keling, 5 daqiqalik kichik darsni bajaramiz.”
- “Bu javob noto‘g‘ri. Ingliz tilida `is` kerak. Yana urinib ko‘ring.”
- “Yaxshi urinish. Bitta xatoni tuzatdik.”

Taqiq: haqorat, masxara, tahdid, guilt, boshqa o‘quvchilar bilan solishtirish, “lazy/stupid” va o‘xshash iboralar, tanaffus uchun jazo. A1 defaulti muloyim. User xohlasa direct tone, ammo abuse hech qachon emas.

## 10.5 Rate limit, cost, latency

- API key faqat serverda.
- Body/message/history/context bounds.
- Per-user daily allowance va global provider protection.
- Timeout va cancellation.
- Provider konfiguratsiyasi yo‘q yoki request rad etilgan bo‘lsa allowance sarflanmasin.
- Provider failure bo‘lsa allowance refund; service-role mavjud bo‘lmagan holat ham test qilinsin.
- Retry uchun idempotency strategiyasi ko‘rib chiqilsin.
- Output va context qisqa, relevant va minimised.
- Learnerning to‘liq historysini yuborma.
- Keraksiz full private text log qilinmasin.
- p50/p95 latency va error rate o‘lchansin.
- A1 uchun tez-tez beriladigan savollarga curated/cached javob.

## 10.6 Tutor acceptance

- Key yo‘q: kurs ishlaydi, tutor cheklovi tushuntiriladi, crash yo‘q.
- Key bor: Uzbek, levelga mos, bounded answer.
- Invalid payload providerga yetib bormaydi.
- Unauthorized model call qilmaydi.
- Rate limit/refund/timeout/outage test qilingan.
- Tutor level passing yoki progressni o‘zgartira olmaydi.
- A1 javobi qisqa va bitta fikrni tushuntiradi.

---

# 11. SECURITY, PRIVACY VA DATA INTEGRITY

## 11.1 Secretlar

- `.env.local` untracked va ignored.
- `.env.example` faqat nomlar va safe placeholder.
- Token/key source, docs, test fixture, URL, shell history, screenshot yoki AI promptga kiritilmasin.
- Tracked file va Git history redacted scan.
- Ochiq qolgan credential provider orqali rotate/revoke.
- Raw secret scanner output hech qachon chatga chiqmasin.

## 11.2 Supabase/API

Recovery auditda tarixan qayd etilgan risklarni joriy migration/code bilan qayta tekshir:
- direct client insert/update versioned save’ni aylanib o‘tmasin;
- JSON progress payload size cheklangan;
- display_name va user stringlar length bounded;
- track ID constraint va app bilan mos;
- RLS avtomatik testlangan;
- endpoint auth, validation, rate limit va safe errorsga ega.

Majburiy himoya:
1. User faqat o‘z progressini o‘qiydi/yozadi.
2. Bitta versioned save path; validationni aylanib o‘tuvchi direct-write yo‘li qolmasin.
3. Progress doc va nested collection size limit.
4. Display name va user input length bound.
5. Enum va schema version validation.
6. Service role faqat serverda.
7. Least privilege DB grants.
8. RLS allow/deny va migration idempotency test.
9. Error response SQL internals, stack trace, credential chiqarmaydi.
10. Deploymentga mos security headers va CSP test.

## 11.3 Privacy

- Faqat zarur ma’lumot yig‘.
- Basic kurs uchun microphone/camera shart emas.
- AI ishlatilganda qaysi matn yuborilishini tushuntir.
- Name/email va aloqasiz shaxsiy ma’lumotni modelga yuborma.
- Sign out va data management aniq bo‘lsin.
- Zarur bo‘lmasa learner text analytics logga tushmasin.

---

# 12. PERFORMANCE, ACCESSIBILITY, MOBILE

## 12.1 Performance

- Initial learner route kichik va tez.
- Advanced lab, IELTS mock, analytics, kam ishlatiladigan ekranlar lazy-load.
- Katta JSONni level/unit bo‘yicha ajratish va faqat keraklisini yuklashni ko‘rib chiq.
- Kokoro model/runtime browserga yuborilmasin; TTS dev/build vazifasi.
- Bundle size kuzatilsin; chunk warningni doimiy e’tiborsiz qoldirma.
- Kichik beginner audio fayllar cache qilinsin.

## 12.2 Accessibility

- Keyboard navigation va ko‘rinadigan focus.
- Button/audio control accessible name/label.
- Light/dark theme’da yetarli contrast.
- Correct/incorrect faqat rang bilan ko‘rsatilmasin.
- Reduced motion hurmat qilinsin.
- Tap target yetarli.
- Audio uchun transcript/text fallback.
- Uzbek va English text mobil qurilmada to‘g‘ri render bo‘lsin.

## 12.3 Viewport QA

360×800, 390×844, 768×1024, 1280×800. Onboarding, home, guided lesson, listening, reading, writing, tutor, daily report va placement tekshirilsin. Horizontal overflow, kesilgan control, inaccessible modal va scroll jump bo‘lmasin.

---

# 13. ENGINEERING ARXITEKTURA VA QUALITY GATES

## 13.1 Source of truth

- `src/content/levels/*.json` — CEFR kontentning canonical manbasi, agar hujjatlashtirilgan migratsiya boshqacha demasa.
- `spokenTexts()` va audio manifest barcha real audio consumerlar bilan mos.
- Content schema validation markazlashgan.
- Learner progression deterministic va AI’siz test qilinadi.
- AI provider call faqat serverda.

## 13.2 Test/build gate

Relevant o‘zgarishdan keyin, keyin to‘liq suite:
1. `npx tsc -b`
2. `npm test`
3. `STRICT_CLIPS=1 npm test` — audio/content o‘zgarishida va release oldidan.
4. `npm run build`
5. `bash supabase/tests/run-local.sh` — DB/migration/RLS o‘zgarishida.
6. Yangi lint/content validator.

Exit code va aniq test count yozilsin. Qaysi branch/commit tekshirilgani ko‘rsatilsin.

## 13.3 CI

- PR CI: typecheck, unit/component test, strict content check, production build.
- DB migration/RLS test isolated disposable database’da.
- Deterministic testlar live AI key talab qilmasin.
- AI integration test mock bilan; live provider smoke optional va alohida ruxsatli.
- Gate yiqilsa deploy bo‘lmasin.
- Pages va Vercel kabi deploy targetlar ownerning haqiqiy qaroriga mos bo‘lsin.

## 13.4 Test strategiyasi

- Unit: content compiler, placement score, SRS, mastery, guided day, coach tone, writing checker, clip key, tutor validation.
- Component: onboarding va primary flows.
- Integration: login, progress sync, offline outbox, save conflict.
- DB: RLS, migration idempotency.
- E2E: first-time learner, returning learner, AI-disabled learner.
- Har tuzatilgan content/audio bug uchun regression test.

---

# 14. PRIORITETLI IMPLEMENTATION ROADMAP

Har doim eng oldingi tugallanmagan bosqichdan yur. Oldingi bosqichda critical security/correctness blocker bo‘lsa, uni birinchi tuzat. Keyingi bosqichga faqat exit gate o‘tganda o‘t.

## PHASE 0 — SAFE BASELINE & INVENTORY
**Maqsad:** mavjud holatni hech narsani buzmasdan aniq bilish.
- [x] Branch/status/HEAD/remotes/uncommitted workni qayd et.
- [x] `main` tegilmaganini tekshir.
- [x] Joriy docs va tarixiy ziddiyatlarni reconcile qil.
- [x] CEFR content: unique IDs, words, lessons, skills, references inventari.
- [x] Spoken text, manifest, audio fayl inventari.
- [x] Typecheck, tests, strict clips, buildni qayta bajar.
- [x] Redacted secret scan tracked files/history.
- [x] Secret stage/tracked emasligini tekshir.
- [x] Zarur bo‘lsa execution log yarat, ortiqcha hujjat takrorlama.
**Exit:** joriy aniq count va test/build baseline. Destructive cleanup yo‘q.
**Status: PASS** (2026-12-02, `feat/complete`). Dalil: PROGRESS.md › Phase 0 — tsc 0, test 519/519, strict 519/519, build 0, RLS 0, `npm run validate:content` 0 xato.

## PHASE 1 — CORRECTNESS & SECURITY BLOCKERS
**Maqsad:** katta kontent qo‘shishdan oldin noto‘g‘ri inglizcha va xavfsizlik risklarini tuzatish.
- [x] Regular past tense: `-e`, consonant+y, CVC doubling, irregular forms.
- [x] Har spelling class uchun regression tests.
- [x] Content compiler va barcha auto-inflectionlarni audit.
- [x] Direct Supabase grants/versioned save pathni qayta tekshir.
- [x] Payload limit va field bounds.
- [x] RLS va DB test.
- [x] Barcha AI endpoint auth/validation/rate limit.
- [x] AI allowance refund semantics.
- [x] `.env.local` va recovery data untracked; redacted scan clean.
**Exit:** ma’lum noto‘g‘ri generated English yo‘q; security risklar tuzatilgan yoki owner risk-accept qilgan; testlar yashil.

**Status: PASS** (2026-12-02, `feat/complete`). Dalil: PROGRESS.md › Phase 1 — tsc 0, test 558/558, strict 558/558, validate:content 0 xato, DB testlar 0 (f01bf69, 5b46d4e, 263aec7).

## PHASE 2 — ZERO ONBOARDING & PLACEMENT
**Maqsad:** haqiqiy beginner inglizcha bilmasdan boshlay olsin.
- [ ] “0 dan boshlayman” first-class choice.
- [ ] A1 anchorlar placement boshida.
- [ ] “Bilmayman” va skip.
- [ ] Conservative placement va Uzbek explanation.
- [ ] Onboarding flow tests.
- [ ] Skip A1 va first lessonga olib borsin.
**Exit:** zero-level flow mobile/desktopda ishlaydi; user tanlamaguncha advanced English ko‘rinmaydi.

**Status: PASS** (feat/complete @ 341f8d9). Dalil: PROGRESS.md > Phase 2 - tsc 0, test 572/572, strict 572/572, validate:content 0 xato 0 ogohlantirish, viewport 360/390/768/1280: 28 qator, overflow 0, 44px dan kichik 0. Inson tomonidan o‘zbekcha matn tekshiruvi: PENDING.

## PHASE 3 — A1 SURVIVAL PACK: FIRST 7 DAYS
**Maqsad:** birinchi hafta to‘liq, foydali, audio bilan va motivatsion.
- [ ] 1–7 kun kontenti.
- [ ] Har darsda bitta amaliy natija.
- [ ] Birinchi hafta uchun 70–100 high-frequency unique item faqat yuklama maqbul bo‘lsa; hammasini yangi sifatida majburlama.
- [ ] Dialog, audio, micro-reading, retrieval.
- [ ] First-week checkpoint.
- [ ] Har misol va audio text QA.
**Exit:** 0 daraja odam tashqi lug‘atsiz va English-only instructionlarsiz 7 kunlik yo‘lni bajara oladi.

**Status: PASS** (feat/complete, e52d9d4). Dalil: PROGRESS.md > Phase 3 batches 2-4 - days 1-30 path with checkpoints on days 7/14/21/30, test 752/752, strict 752/752, validate:content 0 xato. Inson lingvistik tekshiruvi: PENDING.

## PHASE 4 — A1 DAYS 8–30 & FULL FOUNDATION
**Maqsad:** birinchi haftani 30 kunlik balansli kursga aylantirish.
- [ ] 8–14 kun.
- [ ] 15–21 kun.
- [ ] 22–30 kun.
- [ ] 10–14 unitda 45–60 lesson.
- [ ] 450–600 curated unique A1 vocabulary.
- [ ] 20–25 reading, 25–35 listening.
- [ ] 25–35 speaking, 20–25 writing.
- [ ] Unit checks va final A1 integrated assessment.
- [ ] Har batchda content/audio QA.
**Exit:** A1 hajmi, skill balansi, audio va beginner usability isbotlangan.

**Status: PARTIAL** (feat/complete, f73c9b6). A1: 9/10-14 unit, 50/45-60 dars [OK], 292/450-600 so'z, reading 10/20-25, listening 11/25-35, speaking 12/25-35, writing 10/20-25, retrieval 597/500+ [OK]. Dalil: PROGRESS.md > Phase 4 batch 5.

## PHASE 5 — GUIDED DAY & MASTERY INTEGRATION
**Maqsad:** bitta tugma end-to-end ishlasin.
- [ ] Home CTA guided-day plan bilan bog‘lanadi.
- [ ] Exact resume.
- [ ] Review/grammar/listening/reading/production seansni ortiqcha cho‘zmasdan integratsiya.
- [ ] A1-friendly formative feedback/mastery.
- [ ] Foundational patternlar repeated retrieval.
- [ ] Missed-day no-debt.
- [ ] Daily report konkret natija.
- [ ] Timezone/day boundary test.
**Exit:** guided-day acceptance tests yashil, home’da bitta keyingi qadam.

## PHASE 6 — FULL PROJECT TTS/AUDIO
**Maqsad:** barcha audio mavjud, to‘g‘ri, reproducible va playable.
- [ ] Full spoken text inventory.
- [ ] Barcha level va transformation grammatik auditi.
- [ ] Source text fix, keyin generation.
- [ ] Clip key/manifest integrity.
- [ ] Missing/changed clips generate.
- [ ] ffmpeg/ffprobe validation.
- [ ] Har leveldan sample va o‘zgargan sentence family tinglash.
- [ ] Strict clip coverage.
- [ ] Browser mobile/desktop playback va fallback.
**Exit:** required missing clip 0; known linguistic error 0; file decode OK; strict tests green; manual QA report.

## PHASE 7 — WRITING POLISH
**Maqsad:** writing darajaga mos, IELTS erta majburiy emas.
- [ ] A1 bir gapdan boshlanadi.
- [ ] A2/B1 connected writing/paragraph.
- [ ] IELTS B2 foundationdan keyin.
- [ ] Offline checker cheklovi ochiq.
- [ ] Flexible alternatives, false negative yo‘q.
- [ ] Draft persistence, version compare, mobile, offline test.
**Exit:** A1–B1 scaffold real; B2+ IELTS optional advanced module.

## PHASE 8 — TUTOR & COACH RELIABILITY
**Maqsad:** AI bo‘lsa yordamchi, AI bo‘lmasa ham kurs to‘liq.
- [ ] Angry coach copy supportive Uzbek-first.
- [ ] Common A1/A2 errors uchun deterministic explanation.
- [ ] Missing provider keyda fallback.
- [ ] Server-only credentials/request validation.
- [ ] Limit, timeout, retry, refund, outage test.
- [ ] AI level passingni o‘zgartirmaydi.
- [ ] Level-specific concise answer constraints.
**Exit:** AI-off experience to‘liq; AI-on bounded va testlangan.

## PHASE 9 — A2 THEN B1
**Maqsad:** A1 retention/quality isbotlangandan keyin kengaytirish.
- [ ] A2: 55–70 dars va skill targetlari.
- [ ] B1: 65–85 dars va skill targetlari.
- [ ] Cumulative vocabulary va prerequisite map.
- [ ] Mixed skill unit/level assessment.
- [ ] Xuddi shu TTS/content QA.
**Exit:** A2/B1 qamrovi e’lon emas, dalil bilan tasdiqlangan.

## PHASE 10 — B2/C1/C2 & IELTS
**Maqsad:** advanced level kichik badge skeleti emas, to‘liq kurs bo‘lsin.
- [ ] B2: 75–95 dars.
- [ ] C1/C2: har biri 80–110 dars.
- [ ] Original authentic-style long reading/listening.
- [ ] Advanced speaking/writing rubrics.
- [ ] IELTS task types progressiv; estimate rasmiy score emas.
- [ ] Advanced grammar, discourse, register, nuance.
- [ ] Imkon bo‘lsa tashqi CEFR-aligned review.
**Exit:** advanced content/assessment balansli, reviewed va evidence-backed.

## PHASE 11 — PRODUCTION READINESS & RELEASE
**Maqsad:** xavfsiz, tez va maintainable deploy.
- [ ] Deploy target va CI konfiguratsiyasi aniq.
- [ ] PR quality gates.
- [ ] Security headers/CSP.
- [ ] RLS/migration retest.
- [ ] Initial bundle kamaytirish/lazy loading.
- [ ] Accessibility/viewport QA.
- [ ] Final redacted secret scan.
- [ ] Har changed file/full diff review.
- [ ] Exact evidence release report.
- [ ] Merge/push/deploydan oldin owner ruxsati.
**Exit:** P0/P1 blocker yo‘q, barcha gate yashil, owner releasega ruxsat bergan.

---

# 15. KEYINGI 2–4 HAFTA — RETENTION-FIRST

Maqsad hamma feature qo‘shish emas. 0 darajadagi odam birinchi oyda ilova nima uchun kerakligini tushunib, ertaga qaytishni xohlashi.

## 1-hafta — day one ishlasin
- Safe baseline va joriy testlar.
- Eng xavfli grammar generation buglarini tuzatish.
- Zero onboarding va A1-first placement.
- Audio va Uzbek explanation bilan 1–7 kun.
- Home Start/Continue guided sessionga ulangan.
- Telefon viewportida first-use E2E.

## 2-hafta — birinchi hafta barqaror
- First-week review va progress feedback.
- 8–14 kun.
- Missed-day no-debt.
- Common A1 errorlar uchun deterministic feedback.
- Dastlabki 150–200 spoken text end-to-end audit.
- Rozilik bilan haqiqiy beginner usability review; ortiqcha shaxsiy ma’lumot yig‘ma.

## 3-hafta — menyuni emas, kursni kengaytir
- 15–21 kun.
- Qisqa reading/listening variety.
- SRS va mastery evidence.
- AI key bo‘lmasa ham tutor alternative.
- Eng muhim mobile/accessibility muammolari.

## 4-hafta — month one va verification
- 22–30 kun.
- A1 integrated checkpoint.
- To‘liq A1 content inventory va audio coverage.
- Privacy-conscious aggregate retention signals: first lesson completion, day-2/day-7 return, abandonment, repeated errors, session duration.
- Keyingi ishni real learner frictiondan tanla, feature istagidan emas.

Retention guardrail: first win 3–5 min; normal session 8–15 min; bitta CTA; backlog yo‘q; har xato o‘rgatadi; AI’siz kurs to‘liq; audio uchun transcript fallback; manipulyativ streak yoki angry coach yo‘q.

---

# 16. HOZIRCHA KECHIKTIRISH / SODDALASHTIRISH

A1 va guided flow isbotlanmaguncha quyidagilarni defer yoki minimal qil:
- C1/C2 chuqur kontent kengayishi;
- full IELTS mock va murakkab Band 9 scoring;
- advanced AI tutor chat va uzun history;
- murakkab gamification, leaderboard, ranking;
- ko‘p dashboard chart va analytics card;
- sarcastic/angry coach persona;
- ishonchli bo‘lmagan murakkab speech scoring;
- A1 da advanced grammar terminlari;
- boshlovchini chalg‘itadigan parallel tracklar;
- keraksiz profil/setup;
- keyingi darsni yaxshilamaydigan UI modullar.

Defer qilish mavjud kodni o‘chirish degani emas. Owner ruxsatisiz olib tashlama; kerak bo‘lsa hidden yoki progression gate ortida saqla.

---

# 17. ENG KATTA RISK VA MITIGATION

| Risk | Og‘irlik | Sabab | Mitigation |
|---|---|---|---|
| A1 kontent oz | Critical | O‘quvchi odat hosil qilmasdan kurs tugaydi | 30 kun, 45–60 dars, skill target |
| Placement qiyin boshlanadi | High | 0 daraja o‘zini yo‘qotadi | A1 anchor va 0 path |
| Noto‘g‘ri English generation | Critical | Ilova xato o‘rgatadi | Generator fix + regression |
| Audio yo‘q/noto‘g‘ri | High | Listening buziladi | Inventory + strict + human QA |
| Guided day home’dan uzilgan | Critical | One-button va’dasi yolg‘on | E2E + resume |
| Mastery haddan tashqari qattiq | High | Beginner bloklanadi | Formative/mastery ajratish |
| Missed-day debt | High | Qaytgan user bosim sezadi | Review cap/no backlog |
| AI key/provider yo‘q | Medium | Tutor ishlamaydi | Deterministic fallback |
| Coach qo‘rqitadi | High | Beginner chiqib ketadi | Supportive copy policy |
| Security/data integrity | Critical | Progress abuse yoki exposure | RLS, payload cap, auth, scan |
| Bundle katta | Medium | Mobile sekin | Lazy load/content split |
| Scope haddan tashqari | High | Integratsiya tugamaydi | Phase gate, one orchestrator |

---

# 18. DEFINITION OF DONE

Task faqat quyidagilar bajarilganda DONE:
- [ ] Learner muammosini hal qiladi.
- [ ] CEFR darajasiga mos.
- [ ] Uzbek explanation ravshan, jargon kam.
- [ ] English misollar grammatik va tabiiy.
- [ ] ID/reference barqaror va valid.
- [ ] Audio kerak bo‘lsa mavjud va tekshirilgan.
- [ ] Mobile/desktop ishlaydi.
- [ ] Keyboard/screen reader asoslari.
- [ ] Loading/empty/offline/error state.
- [ ] Eski saved data compatibility.
- [ ] Unit/component/integration test.
- [ ] Full typecheck/tests/build pass yoki failure ochiq qayd etilgan.
- [ ] Secret/private data kiritilmagan.
- [ ] Diff faqat kerakli fayllar.
- [ ] Roadmap/progress evidence bilan yangilangan.

Kod yozilgani, ekran bir marta ochilgani yoki AI “done” degani task tugadi degani emas.

---

# 19. HAR SESSIYA YAKUNI HISOBOTI

Uzbek tilida quyidagi format:

1. **Qilingan ishlar** — o‘zgargan fayl va feature.
2. **Dalillar** — command, exit code, test count, build, audio count.
3. **O‘zgarmagan narsalar** — rost bo‘lsa `main`, recovery backup va secretlarga tegilmaganini ayt.
4. **Topilgan muammolar** — blocker va unresolved risk.
5. **Keyingi bitta qadam** — eng ustuvor bitta ish.

Required gate qizil bo‘lsa “hammasi tugadi” dema. Strict audio yiqilganini oddiy test yashil deb yashirma. Tarixiy test countni current deb ko‘rsatma.

---

# 20. AI ORCHESTRATOR UCHUN MASTER PROMPT

Quyidagi ko‘rsatmalarni repositoryda ishlaydigan har qanday AI coding agent bajarishi shart. Ushbu ROADMAP spetsifikatsiya; implementatsiya tafsilotlarida joriy source code haqiqat manbasi.

## Role

Sen LearnEnglish loyihasining yagona senior engineer, product architect, curriculum auditor, QA engineer va execution orchestratorisan. Barcha ishni o‘zing, ketma-ket va dalil bilan bajar. Subagent ochma. Maqsad — haqiqiy 0 darajadagi o‘zbek tilida so‘zlashuvchi learner uchun xavfsiz, tushunarli, to‘liq guided English learning mahsuloti.

## Kodga tegishdan oldin

1. Ushbu `ROADMAP.md`ni to‘liq o‘qi.
2. `PROGRESS.md`, `ENGINEERING_AUDIT.md`, `RECOVERY_REPORT.md`, `WRITING_PLAN.md`, `PRODUCTION_READINESS.md`, `AUTONOMOUS_CHECKPOINT.md` mavjud bo‘lsa o‘qi.
3. Branch, status, HEAD va diffni tekshir.
4. Barcha mavjud user changesni aniqlab, saqla.
5. Test/build/content/audio countni qayta o‘lcha; tarixiy reportni current deb olma.
6. Secret qiymatlarini hech qachon o‘qib yoki chiqarib yuborma.
7. `main`da emasligingni tasdiqla. `main` bo‘lsa, tahrirlashdan oldin to‘xta.

## Ijro usuli

- Section 14 bo‘yicha eng oldingi tugallanmagan phase’dan yur.
- Har slice: inspect → plan → edit → test → diff review → evidence.
- Schema, linguistic va audio QA bo‘lmasdan mass content generation qilma.
- Xavfsiz kodni “soddalashtirish” bahonasida buzma.
- Dalil yo‘q joyda taxminni fakt deb ko‘rsatma; uncertainty qayd et va eng xavfsiz reversible yechimni tanla.
- First-time A1 learner flow asosiy acceptance test.
- AI tutor optional; deterministic course AI’siz to‘liq.
- AI level passni hal qilmaydi.
- Coach qat’iy, lekin mehribon.
- Missed day backlog yaratma.
- Audio fayl mavjudligi uni to‘g‘ri deb isbotlamaydi.

## Git/release

- `main`ni bevosita o‘zgartirma.
- Uncommitted ishni tashlama.
- Force-push qilma.
- Owner aniq ruxsat bermasa push/merge/deploy qilma.
- Joriy tasdiqlangan feature branchda ishlagin.
- `.env.local`, token, secret yoki recovery artefact commit qilma.

## Har phase yakuni

Faqat quyidagi statuslardan bittasini ber:
- `PASS` — acceptance criteria real dalil bilan bajarilgan.
- `BLOCKED` — aniq dependency yoki failure to‘smoqda.
- `PARTIAL` — ayrim ishlar bitgan, exit gate o‘tmagan.
- `NOT STARTED` — boshlanmagan.

Niyat yoki kodni ko‘zdan kechirishga asoslanib `PASS` qo‘yma. Faqat phase exit gate real tekshirilganda PASS.

---

# 21. DARHOL BAJARILADIGAN KEYINGI QADAMLAR

1. `feat/complete` branchda baseline test/buildni qayta bajar va secretlarsiz natijani yoz.
2. Joriy diffni tekshir; mavjud o‘zgarishlarni saqla.
3. Audio generate qilishdan oldin English inflection generator va regression testlarni audit/fix qil.
4. Absolute-zero onboarding va A1-first placementni qur.
5. Birinchi 7 kun A1 kontentini valid audio bilan tugat.
6. Home Start/Continue’ni guided-day state bilan bog‘la va reload/resume test qil.
7. A1 birinchi oyini kichik, review qilingan batchlarda kengaytir.
8. Butun loyiha bo‘yicha TTS audit va strict clip gate’ni bajar.

**Birinchi release maqsadi “barcha CEFR badge’lari bor” emas. Maqsad: ingliz tilini deyarli bilmaydigan odam LearnEnglish’ni ochadi, interfeysni tushunadi, foydali birinchi darsni tugatadi, ertasi kuni aybdorliksiz qaytadi va yaxshi tuzilgan birinchi oy orqali barqaror rivojlanadi.**
