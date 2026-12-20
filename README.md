# STUDIO RAAVANA - Quotation v4

பழைய layout அப்படியே; புதிய விதிகள், Studio mode, Telegram, quotation எண் சேர்க்கப்பட்டுள்ளன.

## கோப்புகள்
| கோப்பு | வேலை |
|---|---|
| index.html, style.css, script.js | வாடிக்கையாளர் தளம் |
| studio.html | Studio mode (PIN) - பிரதான page-ல் link வைக்க வேண்டாம் |
| demo-costs.js | சோதனைக்கு மட்டும் (demo PIN 1234). Apps Script இணைத்தபின் நீக்கவும் |
| apps-script/Code.gs | Google Sheet + Drive + Telegram backend |
| sw.js, manifest.json, icon.svg | App வசதிகள் |

## 1. GitHub
பழைய repo-வில் இந்தக் கோப்புகளை upload செய்து பழையவற்றை மாற்றவும் (studio.html, demo-costs.js புதியவை).

## 2. Google Sheet + Apps Script
1. புதிய Google Sheet உருவாக்கு -> Extensions -> Apps Script.
2. Code.gs-ன் உள்ளடக்கத்தை ஒட்டு.
3. Project Settings -> Script properties -> சேர்:
   - BOT_TOKEN (BotFather தந்தது)
   - CHAT_ID (கீழே 3-ம் படி)
   - STUDIO_PIN (உங்கள் PIN)
   - WEBHOOK_SECRET (நீண்ட ரகசியச் சொல், எழுத்து+எண்)
4. Run -> setup() (அனுமதி கேட்டால் Allow). Pricing, Quotes tabs உருவாகும்; Drive-ல் "Quotation PDFs" folder உருவாகும்.
5. Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone -> Deploy.
6. /exec URL-ஐ நகலெடு:
   - script.js மேலே `var SHEET_URL = '';` -> அந்த URL.
   - Script property WEBAPP_URL -> அதே URL.
7. Code மாற்றும்போதெல்லாம் Deploy -> Manage deployments -> Edit -> New version.

## 3. Telegram
1. @BotFather -> /newbot -> token கிடைக்கும் (BOT_TOKEN).
2. உங்கள் bot-க்கு ஒரு செய்தி அனுப்பு (hi).
3. Apps Script-ல் showChatId() இயக்கு -> Execution log-ல் "chat":{"id": ...} எண் = CHAT_ID.
4. WEBAPP_URL, WEBHOOK_SECRET அமைத்தபின் setWebhook() இயக்கு.
5. Bot-க்கு `QR-0001` அனுப்பினால் PDF வரும். `/find பெயர்`, `/last` உண்டு.

## 4. Studio PIN
- studio.html திறந்து PIN கொடு. PIN-ஐ Apps Script server சரிபார்க்கும்.
- 5 தவறு -> 15 நிமிடம் பூட்டு.
- SHEET_URL அமைத்தபின் studio.html-ல் `<script src="demo-costs.js"></script>` வரியையும், demo-costs.js கோப்பையும் நீக்கு.

## 5. விலைகள்
- Sheet -> Pricing tab-ல் C நெடுவரிசை = உங்கள் செலவு விலைகள். இணையத்தளம் செலவை அல்ல, செலவு x margin விற்பனை விலையை மட்டுமே பெறும்.
- script.js-ல் உள்ள எண்கள் Sheet இணைக்கும் வரை பயன்படும் உதாரண விற்பனை விலைகள்.
- இந்த உதாரண விலைகளை நீங்களே உறுதிசெய்ய வேண்டும்: separate/outdoor day (10,000), add-ons, extra sheet (2,500), Signature frame (5,000).
- Add-ons: Drone, Live stream (Wedding மட்டும்). விலை 0 என்றால் மறையும்.
- Registration = Birthday விலைகள் (முழு நாள் crew, 12x18 album உட்பட).

## 6. Cloudflare Web Analytics
index.html `<head>`-ல் உள்ள comment இடத்தில் Cloudflare snippet-ஐ ஒட்டு.

## சோதனைப் பட்டியல்
1. வாடிக்கையாளர் தளத்தில் quotation -> PDF -> Sheet வரி + Drive PDF + Telegram.
2. studio.html -> PIN -> discount, custom item, எச்சரிக்கை.
3. Telegram-ல் QR-0001 -> PDF.
4. Chat clear செய்தபின் மீண்டும் QR-0001.

## அறிந்த வரம்புகள்
- வாடிக்கையாளர் தளம் அனுப்பும் மொத்தத் தொகையை server மீண்டும் கணக்கிடுவதில்லை; Sheet பதிவு குறிப்புக்காக மட்டும்.
- Server இல்லாதபோது PDF எண் QR-T-... என்று தற்காலிகமாக வரும்.
- PDF English-ல்; பெயர் தமிழாக இருந்தால் படமாகச் சேரும்.
