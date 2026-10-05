export type Item = { ar: string; en: string; ref: string };

export const HADITHS: Item[] = [
  { ar: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ", en: "Actions are only by intentions, and every person will have only what they intended.", ref: "Sahih al-Bukhari 1, Sahih Muslim 1907" },
  { ar: "لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ", en: "None of you truly believes until he loves for his brother what he loves for himself.", ref: "Sahih al-Bukhari 13, Sahih Muslim 45" },
  { ar: "الطُّهُورُ شَطْرُ الإِيمَانِ", en: "Purity is half of faith.", ref: "Sahih Muslim 223" },
  { ar: "مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ", en: "Whoever believes in Allah and the Last Day, let him speak good or remain silent.", ref: "Sahih al-Bukhari 6018, Sahih Muslim 47" },
  { ar: "الدِّينُ النَّصِيحَةُ", en: "The religion is sincere advice.", ref: "Sahih Muslim 55" },
  { ar: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ", en: "The best of you are those who learn the Quran and teach it.", ref: "Sahih al-Bukhari 5027" },
  { ar: "تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ", en: "Your smiling in the face of your brother is charity.", ref: "Jami at-Tirmidhi 1956" },
  { ar: "لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ", en: "The strong one is not the one who wrestles others down, but the one who controls himself when angry.", ref: "Sahih al-Bukhari 6114, Sahih Muslim 2609" },
  { ar: "أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ", en: "The most beloved deeds to Allah are the most consistent, even if small.", ref: "Sahih al-Bukhari 6464, Sahih Muslim 783" },
  { ar: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ", en: "Whoever travels a path seeking knowledge, Allah makes easy for him a path to Paradise.", ref: "Sahih Muslim 2699" },
];

export const DUAS: (Item & { title: string })[] = [
  { title: "Morning & evening", ar: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", en: "In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing. (3×)", ref: "Abu Dawud 5088, Tirmidhi 3388" },
  { title: "Before sleeping", ar: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", en: "In Your name, O Allah, I die and I live.", ref: "Sahih al-Bukhari 6324" },
  { title: "Upon waking", ar: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", en: "Praise be to Allah who gave us life after causing us to die, and to Him is the resurrection.", ref: "Sahih al-Bukhari 6312" },
  { title: "Before eating", ar: "بِسْمِ اللَّهِ", en: "In the name of Allah. (If forgotten: Bismillahi awwalahu wa akhirahu.)", ref: "Abu Dawud 3767, Tirmidhi 1858" },
  { title: "After eating", ar: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ", en: "Praise be to Allah who fed me this and provided it for me without any might or power from me.", ref: "Abu Dawud 4023, Tirmidhi 3458" },
  { title: "Entering the masjid", ar: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ", en: "O Allah, open for me the doors of Your mercy.", ref: "Sahih Muslim 713" },
  { title: "Leaving the masjid", ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ", en: "O Allah, I ask You of Your bounty.", ref: "Sahih Muslim 713" },
  { title: "After the Athan", ar: "اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ", en: "O Allah, Lord of this perfect call and established prayer, grant Muhammad al-Wasilah and virtue, and raise him to the praised station You promised him.", ref: "Sahih al-Bukhari 614" },
  { title: "Good in both worlds", ar: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", en: "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.", ref: "Quran 2:201" },
  { title: "Seeking forgiveness", ar: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", en: "I seek Allah's forgiveness and turn to Him in repentance.", ref: "Sahih al-Bukhari 6307" },
  { title: "For travel", ar: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ", en: "Glory to Him who has subjected this to us, for we could never have done it ourselves, and to our Lord we will return.", ref: "Quran 43:13–14, Sahih Muslim 1342" },
  { title: "In distress", ar: "لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ", en: "There is no god but You, glory be to You; indeed I have been among the wrongdoers.", ref: "Quran 21:87" },
];

export const NAMES: [string, string, string][] = [
  ["الرَّحْمَٰن", "Ar-Rahman", "The Most Merciful"], ["الرَّحِيم", "Ar-Raheem", "The Most Compassionate"],
  ["الْمَلِك", "Al-Malik", "The King"], ["الْقُدُّوس", "Al-Quddus", "The Most Holy"],
  ["السَّلَام", "As-Salam", "The Source of Peace"], ["الْمُؤْمِن", "Al-Mu'min", "The Giver of Security"],
  ["الْعَزِيز", "Al-Aziz", "The Almighty"], ["الْخَالِق", "Al-Khaliq", "The Creator"],
  ["الْغَفَّار", "Al-Ghaffar", "The Ever-Forgiving"], ["الرَّزَّاق", "Ar-Razzaq", "The Provider"],
  ["الْعَلِيم", "Al-Aleem", "The All-Knowing"], ["السَّمِيع", "As-Samee", "The All-Hearing"],
  ["الْبَصِير", "Al-Baseer", "The All-Seeing"], ["الْحَكِيم", "Al-Hakeem", "The All-Wise"],
  ["الْوَدُود", "Al-Wadud", "The Most Loving"], ["الْحَيّ", "Al-Hayy", "The Ever-Living"],
];
