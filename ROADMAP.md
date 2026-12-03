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

**Status: PASS (texnik)** (feat/complete, 9d6aa1f). A1: 11 unit, 59 dars, 450 o'rgatilgan so'z (validatorda majburiy), reading 20, listening 25, speaking 25, writing 20, talaffuz mashqlari 12, 4 unit tekshiruvi + yakuniy A1 (32 savol). Dalil: validate:content 0 xato 0 ogohlantirish, test 935/935, STRICT_CLIPS 935/935. Inson lingvistik tekshiruvi: PENDING.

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

**Status: PARTIAL** (feat/complete, bdf53a9). Bor: src/lib/reviewPlan.ts (Bilmayman jarimasiz, 15 ta ustuvor takror, qaytish rejasi, 7+ kun diagnostika, 2 xil kunda 80% mastery, mahalliy kun), kunlik takrorlar ustuvor tartibda. Qolgan: ReviewSession dagi Bilmayman tugmasi, Home dagi qaytish rejasi, hisobot = saqlangan yozuvlar testi.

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

---

# 22. MANDATORY — TO‘LIQ SPEAKING STUDIO (WHISPER + SPEECH FEEDBACK)

**Status: REQUIRED PRODUCT SCOPE. Bu bo‘lim optional idea yoki keyingi noaniq enhancement emas.** Speaking barcha CEFR bosqichlarida ishlaydigan, A1 beginner uchun ham qulay, B2–C2 uchun esa murakkab va chuqur bo‘ladigan to‘liq o‘quv tizimi sifatida qurilishi shart. Faqat mikrofon tugmasi, audio-to-text yoki AI chat qo‘shish bu talabni bajarmaydi. Har bir feature real learner muammosini hal qilishi, test va dalil bilan tasdiqlanishi kerak.

## 22.1. Asosiy arxitektura va Whisper integratsiyasi

- [ ] Speaking audio capture uchun aniq, provider-agnostic `SpeechToText` interface yarat: Whisper birinchi qo‘llab-quvvatlanadigan ASR provider bo‘lsin; provider almashtirish UI va lesson logic’ni buzmasin.
- [ ] Whisper integratsiyasini server-side bajar; API key, model credential yoki maxfiy endpoint hech qachon browser bundle, client log, analytics yoki repositoryga chiqmasin.
- [ ] Model/provider tanlovi config orqali boshqarilsin; provider mavjud emas, timeout, rate limit, network uzilishi yoki quota tugashi holatlari aniq handle qilinsin.
- [ ] Audio format, sample rate, duration, file size va request payload uchun server-side limitlar bo‘lsin; MIME type va haqiqiy audio decode tekshirilsin.
- [ ] Audio upload xavfsiz, authenticated va abuse/rate-limit himoyali bo‘lsin. Boshqa user audio/transcriptiga kirishning iloji bo‘lmasin.
- [ ] Transcription natijasi `text`, `language`, `segments`/timestamps (provider qaytarsa), `confidence` yoki ishonchlilik holati, `provider`, `model`, `processing metadata` kabi typed schema bilan validatsiya qilinsin. Provider bermaydigan confidence yoki word timingni soxta yasama.
- [ ] Uzbek va English UI/feedbackni qo‘llab-quvvatla, lekin learner English gapirayotgan topshiriqda ASR language hint English bo‘lsin. Mixed-language code-switch holatida transkript xatosi ehtimolini hisobga ol.
- [ ] Whisper transkripsiyasi talaffuz bahosi deb ko‘rsatilmasin. ASR — aytilgan nutqni matnga aylantiradi; phoneme/pronunciation/prosody bahosi alohida tekshirilgan modul va dalil talab qiladi.
- [ ] ASR ishlamasa learnerni bloklama: qayta yozish, audio qayta tinglash, transcriptni qo‘lda tuzatish yoki matnli muqobil topshirish yo‘li bo‘lsin. Muqobil yo‘l speaking natijasini avtomatik “passed” qilmasin.
- [ ] AI/Whisper key yo‘q holatda butun kurs ishlashda davom etsin. Speaking uchun aniq cheklangan fallback: model audio/transcription feedback yo‘qligini ochiq aytish, prompt + self-check + model answer + text response mashqi.

## 22.2. Learner UX — yozishdan feedbackgacha

- [ ] Har bir speaking taskda maqsad, daraja, taxminiy vaqt, prompt, kerakli vocabulary/grammar va topshirish sharti aniq ko‘rsatilsin.
- [ ] Mikrofon permission so‘rashdan oldin nima uchun kerakligi tushuntirilsin. Permission denied, mic topilmagan, boshqa app micni band qilgan, recording interrupted va browser unsupported holatlari uchun foydali Uzbek xabarlar bo‘lsin.
- [ ] Record, pause (faqat task ruxsat etsa), resume, stop, discard, retry va playback boshqaruvlari bo‘lsin. Tasodifiy tap bilan yozuv yo‘qolmasin.
- [ ] Recording davomiyligi va limit ko‘rinib tursin; majburiy countdown yoki bosim beruvchi timer bo‘lmasin, faqat imtihon simulyatsiyasida task qoidasi sifatida ishlatilsin.
- [ ] Learner yuborishdan oldin o‘z audio yozuvini tinglay olsin. Yozuv sifati past bo‘lsa qayta yozish tavsiya qilinsin.
- [ ] Transkript audio bilan bog‘liq holda ko‘rsatilsin. Learner ASR xatosini belgilashi/tuzatishi mumkin bo‘lsin; tuzatilgan transcript original ASR natijasidan alohida saqlansin.
- [ ] Feedback kelayotganda loading/progress, cancel/retry, timeout va offline state ko‘rsatilsin. UI qotib qolmasin.
- [ ] Har bir taskdan keyin learnerga 1) nima yaxshi bo‘ldi, 2) eng muhim 1–3 tuzatish, 3) yaxshilangan namuna, 4) keyingi aniq mashq ko‘rsatilsin. Beginnerga bir urinishda o‘nlab xato tashlama.
- [ ] Learner keyingi darsga o‘tish uchun AI bahosiga majburiy bog‘lanmasin; deterministic lesson progress qoidalari saqlansin.
- [ ] Mobile-first responsive UI, keyboard navigation, screen reader label, visible focus, katta touch target, recording holatini rangdan tashqari matn/icon bilan ham bildirish talab qilinadi.

## 22.3. Speaking curriculum — A1 dan C2 gacha

- [ ] Har bir CEFR darajasi uchun alohida speaking progression, learning outcomes, task bank, rubrics va prerequisites bo‘lsin. Bir xil promptni faqat qiyinroq label bilan qayta ishlatma.
- [ ] A1: ism, tanishuv, oila, kundalik buyumlar, vaqt, sonlar, oddiy ehtiyojlar, qisqa savol-javob, 1–3 sodda gap; tayanch so‘zlar, sentence frames, Uzbek ko‘rsatma va namuna bilan.
- [ ] A2: kundalik vaziyatlar, yo‘l so‘rash, xarid, reja, o‘tgan voqea, qisqa tavsif, 4–8 bog‘langan gap va oddiy follow-up savollar.
- [ ] B1: tajriba va voqeani izchil hikoya qilish, sabab/oqibat, fikr bildirish, taqqoslash, reja va muammo yechimini tushuntirish, follow-up savolga mustaqil javob.
- [ ] B2: abstrakt mavzu, argument, afzallik/kamchilik, dalil va misol, nuqtai nazarni himoya qilish, spontan follow-up va uzunroq monolog.
- [ ] C1: murakkab mavzuda ravon va aniq nutq, nuance, register, idiomatic language, qarama-qarshi pozitsiyalar, strukturali taqdimot va spontan muhokama.
- [ ] C2: murakkab va nozik ma’nolarni aniq yetkazish, uslub/registerni vaziyatga mos o‘zgartirish, implicit meaning, yuqori darajadagi spontan munozara va professional/akademik nutq.
- [ ] Har darajada kamida: guided response, repeat-and-improve, picture/scene description (rasm ishlatilsa accessibility tavsifi bilan), question-answer, short monologue, dialogue/simulation, pronunciation/listening-linked speaking, review va cumulative checkpoint.
- [ ] Tasklar yoshga mos, xavfsiz va madaniy jihatdan hurmatli bo‘lsin. Shaxsiy sir, aniq manzil, telefon, parol yoki boshqa maxfiy ma’lumotni gapirishni so‘rama.
- [ ] Har prompt uchun level, objective, expected response range, acceptable alternatives, key vocabulary, grammar focus, rubric va reference answer saqlansin. Bitta “exact answer”ga qattiq bog‘lab qo‘yma.
- [ ] Model answer tabiiy, darajaga mos va original bo‘lsin; foydalanuvchiga mualliflik huquqi bilan himoyalangan dialog yoki uzun matnni ko‘chirib bermasin.
- [ ] Speaking tasklar reading/listening/writing bilan integratsiya qilinsin, ammo har bir skill mustaqil bajariladigan va progressi alohida o‘lchanadigan bo‘lsin.

## 22.4. Feedback va baholash — halol, izohli, CEFRga mos

- [ ] Feedback kamida quyidagi alohida o‘lchovlarni ajratsin: task completion/relevance, grammar, vocabulary, coherence/organization, intelligibility/pronunciation (faqat ishonchli signal mavjud bo‘lsa), fluency/pace (faqat o‘lchash asosli bo‘lsa).
- [ ] Whisper transcriptidan pronunciation score, accent score, fluency score yoki CEFR levelni avtomatik chiqarma. Har bir score uchun mos signal, validatsiya va known limitations bo‘lishi shart.
- [ ] Accentni “native”ga o‘xshashligi uchun jazolama. Maqsad — tushunarlilik, mazmun va vazifaga mos nutq; turli inglizcha aksentlar hurmat qilinsin.
- [ ] ASR confidence past, audio shovqinli, kesilgan yoki transcript taskga mos kelmasa, numeric score bermasdan “ishonchli baholash uchun audio yetarli emas” deb ayt va retry taklif qil.
- [ ] Grammar correction transcriptga bog‘liq ekanini ochiq ko‘rsat: ASR noto‘g‘ri eshitgan bo‘lishi mumkin. Learner tasdiqlamagan transcript asosida qat’iy xulosa qilma.
- [ ] Har correction uchun learner aytgan variant, yaxshilangan variant, Uzbek tilida qisqa sabab va yangi misol bo‘lsin. To‘g‘ri alternativ ifodalarni xato deb belgilama.
- [ ] Feedback CEFR descriptorlariga tayanishi, task rubrics versiyalangan bo‘lishi va bir xil javob bir xil sharoitda barqaror natija berishi tekshirilishi kerak.
- [ ] AI bahosi taxminiy formative feedback ekanini ko‘rsat; rasmiy CEFR sertifikati, IELTS band yoki professional examiner natijasi sifatida taqdim etma.
- [ ] IELTS Speaking simulyatsiyasi B2 progression gate’dan keyin ochilsin. Part 1/2/3, prep time, speaking time, follow-up va alohida rubric bo‘lsin; rasmiy IELTS scoringga teng deb da’vo qilinmasin.
- [ ] Har urinishda to‘liq javobni qayta yozib berish o‘rniga learnerning o‘z gapini yaxshilashiga yordam ber; xatoni yashirma, lekin uyaltirma.

## 22.5. Pronunciation va listening bilan bog‘lanish

- [ ] Pronunciation alohida capability sifatida ishlab chiqilsin: minimal pairs, stress, syllable, connected speech, intonation va darajaga mos sound practice.
- [ ] Agar phoneme-level scoring ishlatilsa, u haqiqiy fonetik alignment/model bilan asoslanishi, til/aksent bo‘yicha validatsiya qilinishi va confidence bilan berilishi shart. Bunday modul bo‘lmasa, pronunciation uchun ball ko‘rsatma.
- [ ] Learner reference audio va o‘z yozuvini ketma-ket tinglay olsin; tezlikni pasaytirish audio pitchni buzmasdan yoki buzilishini aniq bildirgan holda amalga oshirilsin.
- [ ] Segment/timestamp mavjud bo‘lsa, transcript bo‘ylab tegishli audio qismga o‘tish mumkin bo‘lsin; timestamp bo‘lmasa soxta word highlighting yaratma.
- [ ] Replay, slow playback, transcript reveal va Uzbek explanation bosqichma-bosqich ishlasin; listening javobini oldindan oshkor qilma.

## 22.6. Progress, review va shaxsiylashtirish

- [ ] Har speaking task natijasi task ID, level, rubric version, attempt, transcript provenance, feedback status va timestamp bilan saqlansin; audio saqlash alohida consent va retention policy talab qiladi.
- [ ] Speaking progress faqat “necha marta gapirdi” bilan o‘lchanmasin. Task completion, mustaqillik, takroriy xato, qayta urinishdagi yaxshilanish va turli mavzudagi transfer hisobga olinsin.
- [ ] Weakness bo‘yicha targeted practice yaratilishi mumkin, lekin bitta ASR xatosi doimiy learner weakness sifatida yozilmasin.
- [ ] Spaced review speaking uchun ham ishlasin: avvalgi grammar/vocabulary maqsadlarini yangi promptda qayta ishlat; missed-day backlog yoki jazolovchi streak yaratma.
- [ ] Progress summary learnerga sodda Uzbek tilida “nima yaxshilandi / nimani mashq qilamiz / keyingi qadam” ko‘rinishida berilsin.
- [ ] AI tavsiyasi mavjud bo‘lmasa ham core progress deterministic va tushunarli bo‘lsin; AI noto‘g‘ri natijasi mastery yoki level unlockni yakka o‘zi o‘zgartirmasin.

## 22.7. Privacy, safety va data lifecycle

- [ ] Mikrofon yozuvi boshlanishidan oldin aniq consent; recording indicator doim ko‘rinib tursin.
- [ ] Default holatda raw audio doimiy saqlanmasin. Transcription/feedback uchun zarur vaqtinchalik processingdan keyin o‘chirish siyosati aniq bo‘lsin. Audio saqlash yoki keyinchalik model training uchun ishlatish alohida, ixtiyoriy va aniq consent talab qiladi; default — training uchun ishlatilmaydi.
- [ ] Learner audio/transcriptini reklama, unrelated analytics yoki boshqa foydalanuvchilar bilan ulashma. Loglarda raw audio, to‘liq transcript, token yoki shaxsiy ma’lumot bo‘lmasin.
- [ ] User o‘z audio/transcript tarixini ko‘rish va o‘chirish imkoniga ega bo‘lsin; o‘chirish retention/backups siyosatida aniq aks etsin.
- [ ] Minorlar uchun xavfsiz defaultlar: begona odam bilan real-time public voice chat yo‘q; AI promptlar xavfsiz; shaxsiy ma’lumot so‘ralmaydi; inappropriate content filter va report path mavjud.
- [ ] Provider data retention, region, training policy va terms tekshirilmasdan productionga ulama. Privacy policy va UI bayonotlari amaldagi texnik xatti-harakatga mos bo‘lsin.

## 22.8. Quality, performance va observability

- [ ] Real device/browser matrix: Android Chrome, iOS Safari, desktop Chrome/Firefox/Safari (qo‘llab-quvvatlash doirasiga qarab); permission, recording, upload, playback va retry tekshirilsin.
- [ ] Audio capture sample rate/browser codec farqlari normalizatsiya qilinsin; buzilgan, silent, clipped, juda past volume va background-noise audio holatlari test qilinsin.
- [ ] Maksimal recording duration, upload size, concurrency, request timeout va retry policy belgilanib, server-side enforce qilinsin.
- [ ] P50/P95 transcription latency, success/failure rate, provider error class va cost kabi aggregate metrics privacy-safe tarzda o‘lchansin; audio yoki transcript telemetryga qo‘shilmasin.
- [ ] Duplicate submission/idempotency, cancel, retry, network reconnect va tab refresh holatlari progressni ikki marta yozmasin.
- [ ] Accessibility: mic permission keyboarddan boshqarilsin, screen reader recording/transcription state’ni e’lon qilsin, waveform yagona status indikatori bo‘lmasin.
- [ ] Performance/cost limitlar real traffic estimate bilan belgilanib, provider limitiga yetganda foydalanuvchiga tushunarli fallback ko‘rsatilsin.

## 22.9. Mandatory test matrix va acceptance gate

- [ ] Unit tests: audio validation, schema validation, provider adapter, timeout/retry, confidence handling, transcript correction provenance, rubric calculation, CEFR task gating.
- [ ] Integration tests: browser recording → secure upload → Whisper adapter/mock → validated transcript → feedback → persisted attempt → progress summary.
- [ ] End-to-end tests: permission allow/deny, no microphone, record/replay/retry, silence, noisy/unclear audio, long recording, upload failure, provider outage, AI key missing, refresh/resume, mobile viewport.
- [ ] Security tests: unauthorized upload/read/delete, cross-user access, payload abuse, rate limit, secret exposure, raw audio in logs, consent enforcement.
- [ ] Linguistic QA: A1–C2 har darajadan turli gender/age shartlarini taxmin qilmaydigan, turli aksent va speech rate bilan yozilgan rozilikli test audio; transkript xatolari va bias tahlili. Real odam audio ishlatilsa aniq rozilik va minimal data talab qilinadi.
- [ ] ASR quality uchun test corpus va language-specific metric (masalan WER) ishlat; lekin WERning o‘zi pedagogik sifatni isbotlamasligini qayd et.
- [ ] Har CEFR darajasida beginner/normal/advanced task namunalari, reference response va rubric human reviewdan o‘tsin. C1/C2 tasklarini faqat AI o‘zi tasdiqlamasin.
- [ ] Pronunciation scoring yoqilishidan oldin alohida validation set, inter-rater comparison, confidence calibration va accent fairness review talab qilinadi. Gate o‘tmasa pronunciation scoring disabled qoladi.
- [ ] Barcha provider xatolari va fallback yo‘llari test qilinsin; mock test real provider integratsiyasi ishlashini isbotlamaydi. Real staging smoke test alohida qayd etilsin.
- [ ] Speaking Studio `PASS` bo‘lishi uchun barcha yuqoridagi critical UX, privacy, security, CEFR, fallback va test gate’lari dalil bilan bajarilsin. Qisman ishlaydigan mikrofon yoki transcriptni `DONE` deb belgilama.

## 22.10. Implementation order va release rule

1. [ ] Avval task schema, CEFR curriculum map, rubric versioning va deterministic text-only fallback.
2. [ ] Keyin secure audio capture/upload, provider interface va Whisper adapter.
3. [ ] Keyin transcript review, correction provenance va reliable feedback pipeline.
4. [ ] Keyin A1–A2 guided speaking UX va content QA; real beginner usability test.
5. [ ] Keyin B1–B2 spontaneous tasks, integrated speaking/listening va IELTS gate.
6. [ ] Keyin C1–C2 advanced discourse tasks va expert/human curriculum review.
7. [ ] Pronunciation scoring faqat mustaqil ilmiy/linguistic validationdan keyin; Whisper borligi uchun avtomatik qo‘shilmaydi.
8. [ ] Finalda privacy/security/accessibility/performance audit, full test matrix va production smoke test.

**Release sharti:** Speaking Studio butun CEFR progression bo‘yicha ishlashi, Whisper xatosida ham learnerni tashlab qo‘ymasligi, audio maxfiyligini saqlashi va aytib bo‘lmaydigan narsaga ball qo‘ymasligi shart. Bu bo‘limning har bir checkboxi implementatsiya va test dalili bilan `PROGRESS.md`da kuzatilsin. Human review talab qiladigan bandlar soxta PASS emas, `BLOCKED` yoki `PARTIAL` bo‘lib qolsin.

---

# 23. MANDATORY — FULL LEARNING PLATFORM EXPANSION & PRODUCT GAP AUDIT

**Maqsad:** LearnEnglish faqat darslar ro‘yxati yoki AI chat emas, balki learnerni boshlang‘ich nuqtadan mustaqil va ishonchli ingliz tilidan foydalanishgacha olib boradigan yaxlit ta’lim platformasi bo‘lishi kerak. Ushbu bo‘lim mavjud 0–22-bo‘limlarni almashtirmaydi. Takroriy funksiyalar qayta qurilmasin: avval mavjud holat audit qilinsin, keyin faqat yetishmayotgan yoki sifatsiz qismlar bajarilsin.

## 23.1. Barcha skilllarni yagona o‘quv tizimiga birlashtirish

- [ ] Reading, Listening, Speaking, Writing, Grammar, Vocabulary va Pronunciation uchun yagona curriculum map tuzilsin; har bir skillning alohida maqsadi va progressi saqlansin.
- [ ] Bir mavzu turli skilllarda mazmunan bog‘lansin: masalan, yangi vocabulary avval kontekstda ko‘rilsin, keyin tinglansin, gapda ishlatilsin va yozuvda qo‘llansin.
- [ ] Har bir lesson aniq learning objective, prerequisite, teaching content, guided practice, independent practice, feedback va mastery checkga ega bo‘lsin.
- [ ] Learner bir skillda kuchli, boshqasida sust bo‘lishi mumkin; umumiy CEFR taxmini skill natijalarini yashirmasin.
- [ ] Kurs ichida oldingi mavzular qayta uchrasin (spiral curriculum); faqat yangi mavzularni ketma-ket berish bilan cheklanma.
- [ ] Har bir daraja yakunida cumulative review va real-life integrated task bo‘lsin.

## 23.2. Grammar Studio — qoidani tushunish va qo‘llash

- [ ] A1–C2 uchun grammar syllabus prerequisite va murakkablik bo‘yicha tartiblansin; mavzular orasida bo‘shliq yoki asossiz sakrash bo‘lmasin.
- [ ] Har mavzuda sodda Uzbek explanation, tabiiy English misollar, form/meaning/use, affirmative/negative/question shakllari va keng tarqalgan xatolar ko‘rsatilsin.
- [ ] Learner qoidani faqat yodlamasin: controlled exercise → gap tuzish → kontekstda qo‘llash → erkin foydalanish bosqichlaridan o‘tsin.
- [ ] V1/V2/V3, irregular verbs, tense/aspect, modal verbs, articles, prepositions, conditionals, passive, reported speech, clauses, collocations va advanced grammar uchun to‘liq reference bo‘lsin.
- [ ] Mashqlar javobi, izohi va noto‘g‘ri variant nima sababdan noto‘g‘ri ekanini ko‘rsatsin; bir nechta grammatik jihatdan to‘g‘ri javoblar qabul qilinsin.
- [ ] Xatolar takrorlansa, aynan shu grammar point uchun qisqa targeted revision tavsiya qilinsin.
- [ ] Grammar progress faqat test balli bilan emas, yangi kontekstda to‘g‘ri qo‘llay olish bilan tekshirilsin.

## 23.3. Vocabulary & Phrase Studio

- [ ] So‘zlar CEFR, topic, frequency, part of speech, pronunciation, meaning, example, collocation va word family metadata bilan boshqarilsin.
- [ ] Har bir so‘z uchun kontekstli Uzbek ma’no, tabiiy English misol, talaffuz audio (mavjud va tekshirilgan bo‘lsa), word forms va keng tarqalgan collocation berilsin.
- [ ] Vocabulary faqat alohida so‘zlardan iborat bo‘lmasin: phrases, phrasal verbs, collocations, chunks, functional language va kundalik iboralar ham o‘rgatilsin.
- [ ] Learnerning shaxsiy vocabulary notebook’i bo‘lsin: saqlash, belgilash, qidirish, takrorlash va o‘rganganini kontekstda ishlatish.
- [ ] Spaced repetition intervali learner javobiga moslashsin; “known / learning / difficult” holatlari qayta ko‘rib chiqilsin.
- [ ] So‘z tarjimasi kontekstga bog‘liqligi ko‘rsatilsin; bitta Uzbek tarjima barcha holatlarda yagona ma’no deb berilmasin.
- [ ] Word search, topic packs, synonyms/antonyms va word-family practice darajaga mos ishlasin.
- [ ] Takrorlash tizimi haddan tashqari katta backlog, jazolovchi streak yoki kunlik bosim yaratmasin.

## 23.4. Reading Lab — chuqur o‘qib tushunish

- [ ] A1–C2 uchun darajaga mos original matnlar, dialoglar, qisqa hikoyalar, maqolalar va amaliy matnlar bo‘lsin.
- [ ] Har bir matn uchun reading objective, estimated difficulty, vocabulary support va comprehension tasklar belgilansin.
- [ ] Skimming, scanning, main idea, detail, inference, reference words, tone, author purpose, argument va evidence topish bosqichma-bosqich o‘rgatilsin.
- [ ] Learner matndan dalilni belgilab javobini asoslay olsin; noto‘g‘ri javobda tegishli paragraph/sentencega qaytarilsin.
- [ ] Unknown word lookup matnni butunlay tark etmasdan ishlasin; learner kontekstdan taxmin qilishni ham mashq qilsin.
- [ ] Matn uzunligi, vocabulary density va sintaksis darajaga mos QA’dan o‘tsin.
- [ ] Accessibility uchun matn semantik HTML, yaxshi spacing, keyboard navigation va kerakli joyda audio alternative bilan berilsin.

## 23.5. Listening Lab — real nutqni tushunish

- [ ] A1–C2 audio progression tezlik, accent variety, speaker count, noise va vocabulary murakkabligi bo‘yicha bosqichlansin.
- [ ] Gist, specific information, detail, inference, speaker attitude, intention, signposting va note-taking alohida mashq qilinsin.
- [ ] Birinchi tinglashda transcript avtomatik ko‘rsatilmasin; learner avval mustaqil tinglab javob berishi, keyin transcript va izohni ochishi mumkin bo‘lsin.
- [ ] Audio replay, segment replay va playback speed boshqaruvi bo‘lsin; audio mazmunini buzadigan manipulyatsiya qilinmasin.
- [ ] Turli tushunarli English accents bilan exposure berilsin; bitta aksentni yagona to‘g‘ri model sifatida ko‘rsatma.
- [ ] Har audio uchun transcript, speaker labels, audio source/licence, CEFR metadata va human QA holati yuritilsin.
- [ ] Audio yo‘q yoki buzilgan bo‘lsa, learnerni bo‘sh player bilan qoldirma; fallback va aniq xabar bo‘lsin.

## 23.6. Writing Studio — yozish ko‘nikmasini haqiqiy rivojlantirish

- [ ] Writing progression A1–C2 bo‘yicha sentence → paragraph → connected text → essay/report/review/email/proposal kabi janrlarga bosqichlansin.
- [ ] Planning, outlining, drafting, revising, proofreading va final submission alohida o‘rgatilsin.
- [ ] Feedback task achievement, organization, coherence, grammar, vocabulary va registerni ajratsin; bitta umumiy ball bilan cheklanmasin.
- [ ] AI correction original learner textni saqlasin; har o‘zgarish sababi va alternativ variant tushuntirilsin.
- [ ] Learnerning yozuvini to‘liq AI yozib berib, uni learner ishi sifatida ko‘rsatma; avval yo‘l-yo‘riq, keyin learner revision.
- [ ] Draft history va qayta yozilgan versiyalarni solishtirish imkoniyati bo‘lsin; private writing default holatda ommaga ko‘rinmasin.
- [ ] IELTS Writing tasklari umumiy writing foundationdan ajratilgan exam mode’da, B2 progression gate’dan keyin taqdim etilsin; score rasmiy baho deb ko‘rsatilmasin.

## 23.7. Pronunciation & Phonetics Foundation

- [ ] English sound inventory, vowel/consonant contrasts, syllables, word stress, sentence stress, rhythm, linking va intonation A1 dan boshlab bosqichma-bosqich o‘rgatilsin.
- [ ] Minimal pair mashqlari va audio contrastlar inson tomonidan tekshirilsin.
- [ ] IPA ixtiyoriy ko‘rinishda, sodda izoh bilan berilsin; beginnerga fonetik belgilarni majburiy yodlatma.
- [ ] Audio feedback mavjud bo‘lmagan paytda pronunciation score uydirma; transcriptning o‘zi talaffuz dalili emas.
- [ ] Learnerga tushunarli talaffuz va kommunikativ aniqlik maqsad qilinsin; native accentga o‘xshashlik shart qilinmasin.

## 23.8. Practical English — real-life communication

- [ ] Everyday English bo‘limi salomlashish, tanishish, savol berish, yordam so‘rash, tushunmaganini bildirish, fikr bildirish va muloyim javob berishni qamrasin.
- [ ] Telefon, sayohat, transport, ta’lim, do‘kon, xizmat ko‘rsatish, uchrashuv va kundalik vaziyatlar uchun xavfsiz dialog simulyatsiyalari bo‘lsin.
- [ ] Formal/informal register, politeness, tone va vaziyatga mos iboralar tushuntirilsin.
- [ ] Role-play AI mavjud bo‘lmasa ham model dialog, choice-based scenario yoki self-practice orqali ishlasin.
- [ ] Dialoglar real hayotga mos, yoshga mos va shaxsiy ma’lumot talab qilmaydigan bo‘lsin.

## 23.9. Learner Toolkit — doimiy yordamchi vositalar

- [ ] Darajaga mos English–Uzbek va Uzbek–English dictionary/reference experience; so‘zning kontekst, word form va misollarini ko‘rsatish.
- [ ] Grammar reference, irregular verbs reference, common phrases va pronunciation guide bir joydan topilsin.
- [ ] Qidiruv dars, so‘z, grammar topic va skill bo‘yicha ishlasin; natijalar daraja bilan filtrlanishi mumkin bo‘lsin.
- [ ] Bookmark/favorites, recently studied va personal notes learnerga foydali bo‘lsin.
- [ ] Har bir tool mobil ekranda qulay, tez va keyboard/screen reader bilan foydalaniladigan bo‘lsin.
- [ ] Dictionary/reference kontenti tekshirilgan manba va litsenziya talablariga rioya qilsin; noma’lum manbadan avtomatik ko‘chirma qilinmasin.

## 23.10. Adaptive Learning & Personal Study Plan

- [ ] Placement natijasi bitta umumiy leveldan tashqari skill-level diagnostic profile bersin; yetarli dalil bo‘lmagan skill “not assessed” deb ko‘rsatilsin.
- [ ] Learner maqsadi, mavjud vaqti va diagnostic natijaga ko‘ra realistik study plan taklif qilinsin; foydalanuvchi uni o‘zgartira olsin.
- [ ] Adaptive engine keyingi mashqni mastery, recency, error pattern va prerequisite asosida tanlasin; faqat AI taxminiga tayanmasin.
- [ ] Qayta o‘rganish, aralash review va oldingi bilimni yangi vaziyatda qo‘llash rejalashtirilsin.
- [ ] Learnerga “nega aynan shu dars tavsiya qilindi?” degan savolga tushunarli sabab ko‘rsatilsin.
- [ ] Kunlik maqsad moslashuvchan bo‘lsin; o‘tkazib yuborilgan kunlar uchun qarzdorlik yoki uyaltirish bo‘lmasin.
- [ ] Learner o‘z maqsadi, reja va progress ma’lumotlarini ko‘rishi va tuzatishi mumkin bo‘lsin.

## 23.11. Assessment, Exams & Honest Progress

- [ ] Placement, lesson quiz, unit review, level checkpoint va cumulative assessment bir-biridan aniq farqlansin.
- [ ] Assessment blueprint har bir skill va CEFR descriptorini qamrasin; savollar bir xil ko‘nikmani takror-takror o‘lchab qolmasin.
- [ ] Savollar banki, answer key, distractor rationale va scoring rule versiyalansin; test tasodifiy tartibda ishlashi mumkin bo‘lsin.
- [ ] Level unlock faqat badge yoki bitta testga emas, zarur skill evidence va mastery thresholdga asos­lansin.
- [ ] IELTS/TOEFL/Cambridge kabi exam preparation bo‘lsa, rasmiy imtihon formatiga oid materiallar faqat tekshirilgan va ruxsat etilgan manbalardan olinsin; rasmiy test bilan tenglashtirilmasin.
- [ ] Progress dashboard “o‘tilgan darslar” bilan cheklanmasin: skill progress, mastered topics, review due, recent improvement va next step ko‘rsatsin.
- [ ] Noaniq yoki yetarli bo‘lmagan ma’lumotdan CEFR level, IELTS band yoki boshqa sertifikatga o‘xshash xulosa chiqarilmasin.

## 23.12. Content Operations & Linguistic Quality System

- [ ] Dars va mashqlar uchun yagona typed content schema, stable ID, CEFR metadata, skill tag, objective, answer key va version bo‘lsin.
- [ ] Content authoring va review pipeline: draft → linguistic review → pedagogical review → audio/media QA → automated validation → release.
- [ ] Duplicate lesson, broken reference, missing translation, invalid answer, wrong level, orphan audio va stale content avtomatik aniqlansin.
- [ ] Har bir English sentence tabiiylik, grammar, spelling, punctuation va context bo‘yicha tekshirilsin; Uzbek tarjima mazmunni buzmasin.
- [ ] AI-generated content hech qachon review qilinmasdan avtomatik production curriculumga kiritilmasin.
- [ ] Audio/video/image uchun source, licence, attribution, transcript/caption va expiry/availability holati yuritilsin.
- [ ] Content regression test eski lesson ID, progress va saved state’ni buzmasligini tekshirsin.
- [ ] C1/C2 va exam preparation materiallari tajribali English educator/human reviewer tekshiruvisiz `PASS` olmasin.

## 23.13. Accessibility, Localization & Inclusive UX

- [ ] Uzbek interfeys tili aniq, izchil va tabiiy bo‘lsin; English learning content esa original English shaklida saqlansin.
- [ ] Matn o‘lchamini kattalashtirish, kontrast, reduced motion, keyboard navigation, visible focus va screen reader semantics tekshirilsin.
- [ ] Audio/video uchun transcript/caption; rasmli tasklar uchun meaningful alt text; rangning o‘zi bilan ma’no berish taqiqlansin.
- [ ] Responsive layout kichik telefon, katta telefon, tablet va desktopda sinovdan o‘tsin.
- [ ] Form errorlar input yonida tushunarli ko‘rsatilsin; faqat rang yoki toast bilan cheklanmasin.
- [ ] UI tarjimalari va lesson content tarjimalari alohida boshqarilsin; tarjima o‘zgarishi stable content ID’ni buzmasin.

## 23.14. Reliability, Offline Resilience & Account Data

- [ ] Internet uzilishi, refresh, tab yopilishi yoki session expiry holatida learner progress yo‘qolmasligi uchun save/resume qoidalari aniq bo‘lsin.
- [ ] Offline support faqat real tekshirilgan content/cache uchun va foydalanuvchiga aniq status bilan berilsin; server talab qiladigan AI/audio feature offline ishlaydi deb ko‘rsatma.
- [ ] Sync conflict, duplicate request, retry va stale data holatlari deterministik hal qilinsin.
- [ ] Account data export/delete, session management va minimal data collection talablari privacy siyosatiga mos bo‘lsin.
- [ ] Empty, loading, error, success va offline state har bir muhim screen’da to‘liq bo‘lsin.
- [ ] Backup/recovery va database migration testlari production release jarayonining bir qismi bo‘lsin.

## 23.15. Product Analytics — privacy-safe learning insights

- [ ] Analytics learnerga yordam beradigan aggregate learning metrics bilan cheklansin: lesson completion, skill practice, mastery va feature reliability.
- [ ] Raw microphone audio, to‘liq transcript, private writing, parol, token yoki boshqa maxfiy ma’lumot analytics eventga hech qachon qo‘shilmasin.
- [ ] Event schema versiyalansin; duplicate event va noto‘g‘ri hisoblangan streak/progress test qilinsin.
- [ ] Dashboard product teamga qaysi darsda learnerlar qiynalayotgani va qaysi feature ishlamayotganini aniqlashga yordam bersin.
- [ ] Analytics asosida learnerni jazolash, manipulyativ notification yoki haddan tashqari foydalanishga undash mumkin emas.

## 23.16. Release gate — yangi funksiyalarni tartib bilan chiqarish

- [ ] Avval 0–22-bo‘limlar va amaldagi source code bo‘yicha gap analysis tuzilsin; har bir band `EXISTS / PARTIAL / MISSING / NOT APPLICABLE` deb dalil bilan belgilansin.
- [ ] Mavjud va sifatli feature qayta yozilmasin; faqat real gap yoki defect uchun o‘zgarish qilinsin.
- [ ] Har yangi feature uchun user problem, acceptance criteria, data/privacy impact, accessibility impact, test plan va rollback plan yozilsin.
- [ ] Prioritet: core learning correctness → A1 learner journey → skill completeness → adaptive mastery → toolkit → advanced/exam features → optional enhancements.
- [ ] Bir vaqtning o‘zida hamma modulni yuzaki qurish taqiqlanadi. Kichik, tugallangan va dalil bilan tekshirilgan vertical slice’lar bilan ishlansin.
- [ ] Feature flag yoki xavfsiz rollout kerak bo‘lgan joyda qo‘llansin; ishlamaydigan feature learnerga tayyor deb ko‘rsatilmasin.
- [ ] Har band `PROGRESS.md`da status, commit/reference (agar commit qilingan bo‘lsa), test command, exit code va reviewer evidence bilan kuzatilsin.
- [ ] `PASS` faqat real acceptance test va QA dalili bilan berilsin; `PARTIAL`, `BLOCKED` va `NOT STARTED` halol saqlansin.

**Yakuniy mahsulot talabi:** LearnEnglish learnerga faqat inglizcha so‘zlarni ko‘rsatmasin. Unga tilni tushunish, o‘qish, tinglash, gapirish, yozish, grammatikani qo‘llash, lug‘atni eslab qolish, talaffuzni yaxshilash va real vaziyatlarda muloqot qilishni bosqichma-bosqich o‘rgatsin. Har bir imkoniyat pedagogik jihatdan asoslangan, texnik jihatdan ishonchli, privacy-safe, accessibility talablariga mos va real testlar bilan tasdiqlangan bo‘lishi shart.

---

# 24. MANDATORY — IELTS 9.0 + CEFR C2 ELITE MASTERY PROGRAM

**Strategic product target:** LearnEnglish IELTS Academic 9.0 va CEFR C2 darajalariga tayyorlanish uchun juda yuqori sifatli, evidence-based, to‘liq va individual platforma bo‘lishi kerak. Bu oddiy IELTS bo‘limi yoki bir nechta AI prompt emas — alohida curriculum, diagnostic, expert-reviewed content, calibrated assessment, exam simulation va mastery trackingga ega premium program.

**Halollik sharti:** IELTS 9.0 yoki C2 natijasini barcha foydalanuvchiga 100% kafolatlash mumkin emas. Platforma rasmiy imtihon tashkiloti emas va rasmiy examiner o‘rnini bosmaydi. Hech qachon “100% IELTS 9.0 kafolat” yoki “C2 sertifikat beradi” deb marketing qilinmasin. Kafolatlanadigan narsa — roadmapdagi o‘quv materiallari, feedback, diagnostika, mashq, progress dalillari va platforma reliability talablari bajarilishi.

## 24.1. IELTS va CEFR — alohida, lekin bog‘langan yo‘nalishlar

- [ ] IELTS Academic exam preparation va umumiy CEFR C2 language mastery alohida learning track sifatida qurilsin; birini ikkinchisining sinonimi deb ko‘rsatma.
- [ ] IELTS Academic va kerak bo‘lsa General Training farqlari, qaysi test turi kimga kerakligi va test formati aniq tushuntirilsin.
- [ ] CEFR C1/C2 descriptorlari va IELTS band descriptors curriculum mapping uchun ishlatilsin; ular orasida avtomatik 1:1 conversion mavjud deb da’vo qilinmasin.
- [ ] IELTS 9.0 maqsadi to‘rt skillning har birida alohida yuqori darajadagi natijani talab qilishi tushuntirilsin; overall score subscore kamchiliklarini yashirmasin.
- [ ] Learner IELTS maqsadi, imtihon sanasi va kerakli test turini tanlashi mumkin; sana noma’lum bo‘lsa moslashuvchan study plan berilsin.
- [ ] C2 track exam strategiyasidan tashqari murakkab real-world language competence: nuance, precision, register, idiom, inference, synthesis va spontaneous interactionni ham rivojlantirsin.

## 24.2. IELTS Listening — full exam mastery

- [ ] To‘liq IELTS Listening formatiga mos Part 1–4 practice bank, turli savol turlari va vaqt cheklovlari bo‘lsin.
- [ ] Form completion, note/table/flow-chart completion, multiple choice, matching, map/plan/diagram labelling va sentence completion alohida o‘rgatilsin.
- [ ] Distractor, paraphrase, signposting, prediction, spelling, plural, number/date va word-limit xatolari alohida diagnostika qilinsin.
- [ ] Learner javobdan keyin transcript, audio segment, evidence, distractor izohi va xato turi bilan ishlasin.
- [ ] Audio bir marta tinglash sharti bo‘lgan exam simulation va unlimited replay bo‘lgan learning practice rejimlari aniq ajratilsin.
- [ ] Section progress va raw correct answersdan band estimate chiqarish faqat tegishli test formatiga mos, tekshirilgan conversion jadvali bilan va “taxminiy” deb ko‘rsatilgan holda bajarilsin.
- [ ] Original audio/scripts va savollar ruxsatli manbadan bo‘lsin; real test materiallari noqonuniy nusxalanmasin.

## 24.3. IELTS Reading — full exam mastery

- [ ] Academic Reading uchun uch passage, timing va real task formatlariga mos to‘liq practice hamda mocklar bo‘lsin.
- [ ] General Training Reading kerak bo‘lsa alohida track sifatida qo‘shilsin; Academic bilan aralashtirilmasin.
- [ ] True/False/Not Given va Yes/No/Not Given farqi, matching headings, information/features, sentence/summary completion, multiple choice, classification va short answer chuqur o‘rgatilsin.
- [ ] Evidence locator har bir javobni aniq passage evidence bilan bog‘lasin; “Not Given” uchun matnda tasdiq yoki inkor yo‘qligi ko‘rsatilsin.
- [ ] Paraphrase recognition, reference, inference, writer’s view, argument structure va vocabulary-in-context uchun targeted drills bo‘lsin.
- [ ] Vaqtni boshqarish strategiyalari real performance data asosida o‘rgatilsin; universal “har passagega aynan X minut” qoidasi majburiylashtirilmasin.
- [ ] Javob izohlari nima uchun boshqa variantlar noto‘g‘ri ekanini ham ko‘rsatsin.

## 24.4. IELTS Writing — Band 9 darajasiga yo‘naltirilgan training

- [ ] Academic Task 1: line/bar/pie/table/mixed charts, maps, process diagram va boshqa tegishli formatlar bo‘yicha alohida skill progression bo‘lsin.
- [ ] Task 1’da overview, key features, comparison, selection of data, trend language, accuracy va organization o‘rgatilsin; har bir raqamni sanab chiqish rag‘batlantirilmasin.
- [ ] Academic Task 2: opinion, discussion, advantages/disadvantages, problem/solution, two-part question va tegishli essay promptlar bo‘yicha chuqur progression bo‘lsin.
- [ ] Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy mezonlari alohida feedback va rubric bilan baholansin.
- [ ] Band 9 sample javoblar “yodlab qo‘llash” uchun emas, sifat mezonlarini tahlil qilish uchun berilsin; template memorization va sun’iy murakkab vocabulary rag‘batlantirilmasin.
- [ ] AI feedback claim, reasoning, evidence, paragraph logic, cohesion, lexical precision, grammar va task relevance’ni ajratsin.
- [ ] Learner draft → feedback → revision → second feedback siklidan o‘tsin; improvement oldingi versiya bilan dalil asosida solishtirilsin.
- [ ] AI band estimate calibrated bo‘lmasa aniq band bermasin; criterion-level confidence va “human examiner review required” holati ko‘rsatilsin.
- [ ] Band 8/9 darajasidagi writing uchun tajribali IELTS examiner yoki malakali educator tomonidan blind review va rubric calibration talab qilinsin.

## 24.5. IELTS Speaking — examiner-style preparation

- [ ] Part 1, Part 2 cue card, preparation interval, long turn va Part 3 abstract discussion to‘liq simulyatsiya qilinsin.
- [ ] Savollar yodlangan javobni takrorlashga emas, spontan, mos va rivojlangan javobga undasin.
- [ ] Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy va Pronunciation mezonlari alohida ko‘rib chiqilsin.
- [ ] AI follow-up savollarni learner javobiga qarab bersin; lekin examiner rolidagi AI real examiner ekanini da’vo qilmasin.
- [ ] Audio/transcript asosida baholash chegaralari ochiq ko‘rsatilsin; pronunciation va fluency uchun faqat transcriptdan score chiqarilmasin.
- [ ] Accent bias bo‘lmasin; maqsad tushunarli, samarali kommunikatsiya va mezonlarga mos performance bo‘lsin.
- [ ] Learner o‘z audio javobini qayta tinglab, feedbackdan keyin yangi urinish yozishi mumkin bo‘lsin.
- [ ] Yuqori band estimate’lar inson ekspertining sample review va calibrated benchmarklari bilan tekshirilsin.

## 24.6. Band 9 / C2 content standard

- [ ] C1 va C2 materiallari faqat uzunroq matn yoki murakkabroq so‘zlardan iborat bo‘lmasin; nuance, inference, rhetorical purpose, style, register, synthesis va precision o‘lchansin.
- [ ] Har bir advanced unitda authentic-style reading, challenging listening, spontaneous speaking, extended writing va integrated task bo‘lsin.
- [ ] Academic vocabulary mavzu bo‘yicha collocation, connotation, register va natural usage bilan o‘rgatilsin; “rare word” ishlatish o‘z-o‘zidan yuqori baho deb ko‘rsatilmasin.
- [ ] Advanced grammar va vocabulary learnerning real productionida qo‘llanmasa mastery deb belgilanmasin.
- [ ] C2 uchun ambiguity, implied meaning, irony, stance, hedging, stylistic variation va nuanced disagreement kabi ko‘nikmalar baholansin.
- [ ] Advanced contentda factual accuracy, source credibility, argument quality va cultural context tekshirilsin.
- [ ] Har bir C1/C2 unit subject-matter va language expert reviewdan o‘tsin; AI-generated answer key yagona source of truth bo‘lmasin.

## 24.7. Exam Simulator — real sharoitga yaqin, ammo halol

- [ ] Full-length IELTS mock test to‘rt skillni exam order, timing, navigation va instructionlar bilan simulyatsiya qilsin.
- [ ] Exam mode’da timer, autosave, answer review, section transition va submit flow barqaror ishlasin.
- [ ] Practice mode’da hint, transcript, dictionary va feedback ochiq bo‘lishi mumkin; exam mode’da ular test qoidalariga muvofiq cheklansin.
- [ ] Mock yakunida raw score, section-level result, estimated band (faqat valid scoring mavjud bo‘lsa), confidence/limitations va xatolar xaritasi berilsin.
- [ ] Mocklar bir xil savollarni yodlab olish orqali natijani sun’iy oshirmasligi uchun parallel forms va item exposure nazorati bo‘lsin.
- [ ] Har bir mockdan keyin individual remediation plan: qaysi skill, qaysi subskill, qaysi xato va qaysi darsga qaytish kerakligi ko‘rsatilsin.
- [ ] Exam simulation accessibility va legitimate accommodationsni hisobga olsin; foydalanuvchining ehtiyojiga zid bo‘lgan universal vaqt cheklovi qo‘yilmasin.
- [ ] Rasmiy IELTS imtihoni bilan bir xil yoki rasmiy natija deb noto‘g‘ri ko‘rsatma.

## 24.8. Diagnostic → Study Plan → Mastery → Readiness

- [ ] Boshlang‘ich diagnostic har bir skill va subskill bo‘yicha kuchli/sust tomonlarni aniqlasin; yetarli dalil bo‘lmasa “not enough evidence” deb ko‘rsatsin.
- [ ] Learner maqsadiga yetish uchun zarur bo‘lgan skill gaplari va prerequisite’lar xaritasi tuzilsin.
- [ ] Study plan haftalik va kunlik darajada realistik bo‘lsin; vaqt, maqsad sanasi, progress va learner feedbackga mos yangilansin.
- [ ] Har hafta cumulative retrieval, mixed practice va oldingi xatolarni yangi kontekstda tekshirish bo‘lsin.
- [ ] Readiness qarori bitta mock yoki AI score’ga emas, bir necha mustaqil, vaqt oralig‘ida o‘tkazilgan, parallel assessment natijalariga asos­lansin.
- [ ] Readiness report skill-level evidence, trend, confidence, unresolved gaps va keyingi tavsiyani ko‘rsatsin.
- [ ] “Exam-ready” labeli aniq mezon va evidence bilan ishlasin; “Band 9 guaranteed” yoki “C2 guaranteed” degan label bo‘lmasin.
- [ ] Learnerning rivojlanish tezligi boshqalarga nisbatan baholanmasin; shaxsiy baseline bilan solishtirilsin.

## 24.9. Premium learning experience — haqiqiy qiymat

- [ ] Learner uchun shaxsiy AI tutor, writing reviewer, speaking practice partner va study planner rollari yagona progress context bilan ishlasin; bir-biriga zid maslahat bermasin.
- [ ] AI har bir tavsiyada sabab va ishonch chegarasini ko‘rsatsin; ishonchsiz javobda uydirmasdan human/curated fallback bersin.
- [ ] Xatolar uchun “error notebook” bo‘lsin: xato turi, misol, to‘g‘ri shakl, learner izohi va qayta tekshirish sanasi.
- [ ] Learnerning barcha skilllari uchun progress timeline, evidence portfolio va oldingi ishlar bilan taqqoslash bo‘lsin.
- [ ] Yuqori sifatli original video/audio, transcript, diagram, interactive exercise va downloadable study materiallar faqat tegishli licence bilan ishlatilsin.
- [ ] Human educator feedback qo‘shilsa, qaysi ishni kim va qaysi mezon bilan tekshirishi aniq bo‘lsin; mavjud bo‘lmagan inson nazoratini marketing qilma.
- [ ] Notification, streak va gamification ta’limga xizmat qilsin; manipulyatsiya, uyaltirish va haddan tashqari foydalanishga undash bo‘lmasin.
- [ ] Free/basic va premium feature chegaralari shaffof bo‘lsin; asosiy ta’lim yo‘li sun’iy ravishda buzib qo‘yilmasin.

## 24.10. External validation & release acceptance

- [ ] IELTS format va scoring bo‘yicha amaldagi rasmiy public descriptors/information tekshirilsin; format yangilansa curriculum va mocklar versiyalansin.
- [ ] CEFR C2 uchun Council of Europe CEFR Companion Volume descriptorlari curriculum mappingda ishlatilsin.
- [ ] Writing va Speaking scoring kamida ikki malakali reviewer o‘rtasida calibration sample orqali tekshirilsin; disagreement holatlari hujjatlashtirilsin.
- [ ] Reading/Listening answer keys va scoring conversion mustaqil reviewer tomonidan tekshirilsin.
- [ ] Pilot cohortda turli boshlang‘ich darajadagi learnerlar bilan usability, content difficulty, scoring reliability va learning gain o‘lchansin; faqat kichik tanlangan muvaffaqiyatli holatlar reklama dalili bo‘lmasin.
- [ ] Outcome claim faqat oldindan belgilangan metodologiya, yetarli sample, consent va tekshiriladigan natija bilan ishlatilsin; correlationni causation deb ko‘rsatma.
- [ ] Release oldidan security, privacy, accessibility, performance, content accuracy va end-to-end exam simulation gate’lari PASS bo‘lsin.
- [ ] IELTS/C2 premium track `PASS` bo‘lishi uchun barcha four-skill curricula, complete mocks, calibrated feedback, expert-reviewed advanced content va readiness reporting dalil bilan ishlashi shart.

**Strategik yakun:** LearnEnglish’ning maqsadi “foydalanuvchiga 9.0 va’da qilish” emas. Maqsad — foydalanuvchiga 9.0/C2 sari eng puxta, individual, chuqur va ishonchli tayyorgarlikni berish; nimani bilishini, nimani hali bilmasligini va keyingi aniq qadamini dalil bilan ko‘rsatish. Hech qanday natija uydirilmasin, hech qanday muhim skill e’tiborsiz qolmasin.
