# Expense Tracker — এক্সপেন্স ট্র্যাকার (Static / Vercel সংস্করণ)

ব্যক্তিগত আয়-ব্যয় ব্যবস্থাপনার ওয়েব অ্যাপ্লিকেশন — **Team Omega**-এর সেমিস্টার প্রজেক্টের
স্ট্যাটিক সংস্করণ, GitHub রিপোজিটরিতে আপলোড করে Vercel (বা Netlify) দিয়ে লাইভ করার জন্য।

> ⚠️ **গুরুত্বপূর্ণ:** এই স্ট্যাটিক সংস্করণে ডেটা ব্রাউজারের **localStorage**-এ থাকে
> (প্রতিটি ব্রাউজার/ডিভাইসে আলাদা)। মূল সেমিস্টার ডেলিভারেবল হলো **PHP + MySQL**
> সংস্করণ (`expense tracker` ফোল্ডার, XAMPP-এ চলে) — সেটাই জমা দেওয়ার আসল প্রজেক্ট।

## ফিচার

- রেজিস্ট্রেশন ও লগইন (প্রতিটি ব্যবহারকারীর ডেটা আলাদা), পাসওয়ার্ডে চোখ-টগল
- আয়/ব্যয় এন্ট্রি যোগ, সম্পাদনা, মুছুন; খোঁজা ও ফিল্টার
- ড্যাশবোর্ড: চলতি মাসের আয়, ব্যয়, উদ্বৃত্ত
- মাসিক বাজেট ও **৮০% সতর্কতা** (রোবট সহকারী জানিয়ে দেয়)
- ক্যাটাগরি রিপোর্ট (ডোনাট চার্ট), প্রতিদিনের খরচের বার চার্ট, CSV এক্সপোর্ট, প্রিন্ট
- বিকাশ / নগদ / রকেট / ব্যাংক / ক্যাশ মাধ্যম, বাংলাদেশি ক্যাটাগরি (২০টি)
- বাংলা/English ও ডার্ক/লাইট মোড, ফুলি রেসপন্সিভ (ফোন, ল্যাপটপ, কম্পিউটার)
- অ্যাডমিন প্যানেল: ব্যবহারকারী ও ক্যাটাগরি ব্যবস্থাপনা, সামগ্রিক পরিসংখ্যান
  - অ্যাডমিন লগইন: ইউজারনেম `admin` (পাসওয়ার্ড টিম লিডারের কাছে)
- বাংলা ফন্ট: লিপি মল্লিকা (সেল্ফ-হোস্টেড, `fonts/` ফোল্ডারে লাইসেন্সসহ)

## GitHub-এ আপলোড

1. GitHub-এ নতুন একটি repository তৈরি করুন (যেমন `expense-tracker`)।
2. এই ফোল্ডারের সব ফাইল repository-তে আপলোড করুন
   (ওয়েবসাইট থেকে "Add file → Upload files", অথবা git দিয়ে):
   ```bash
   git init
   git add .
   git commit -m "Expense Tracker static version"
   git branch -M main
   git remote add origin https://github.com/<username>/expense-tracker.git
   git push -u origin main
   ```

## Vercel-এ ডিপ্লয়

1. [vercel.com](https://vercel.com)-এ GitHub দিয়ে লগইন করুন।
2. **Add New → Project** → আপনার `expense-tracker` repository সিলেক্ট করুন।
3. Framework Preset: **Other** (কোনো build command লাগবে না, root-ই output)।
4. **Deploy** চাপুন — কয়েক সেকেন্ডে লাইভ লিংক পেয়ে যাবেন।
5. পরে GitHub-এ push করলেই Vercel নিজে নিজে নতুন সংস্করণ ডিপ্লয় করবে।

Netlify-তেও একইভাবে চলবে: ফোল্ডারটা drag-and-drop করলেই ডিপ্লয় হয়ে যাবে।

## লোকালি চালানো

```bash
python3 -m http.server 8000
# ব্রাউজারে http://localhost:8000
```

## ফোল্ডার কাঠামো

```
expense-tracker-vercel/
├── index.html      ← মূল পেজ
├── css/            ← glass.css (ডিজাইন), style.css (লেআউট)
├── js/app.js       ← সব লজিক (localStorage)
├── fonts/          ← লিপি মল্লিকা ফন্ট + লাইসেন্স
├── vercel.json     ← Vercel কনফিগ
└── README.md
```

## টিম ওমেগা (Team Omega)

| সদস্য | দায়িত্ব |
|---|---|
| Md Shiad Ahammed (টিম লিডার) | ফ্রন্টএন্ড ও ভ্যালিডেশন |
| Md Reja | ব্যাকএন্ড ও MySQL ডেটাবেজ |
| Md Salim Islam | ড্যাশবোর্ড ও রিপোর্ট UI |
| Md Afridi Hasan | লগইন, সিকিউরিটি, ডিপ্লয়মেন্ট |
| Md Abdul Hakim | টেস্টিং ও ডকুমেন্টেশন |

শিক্ষক: Ashutosh Roy · CST, ৬ষ্ঠ সেমিস্টার
