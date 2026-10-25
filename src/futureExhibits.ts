import type { Photo } from './content';

export const futureGroup = 'Our future dreams';
export const futureExhibits = [
  { id: 'wedding', title: 'Our Wedding Day', subtitle: 'The day we say forever.', si: 'අපේ විවාහ දිනය', en: 'One day, I hope to stand beside you and begin another chapter as your husband. A promise made with love, and kept in the little things, every day.', storySi: 'කවදාහරි ඔයාගේ අතින් අල්ලාගෙන, ඔයාගේ සැමියා විදිහට අපේ අලුත් පරිච්ඡේදය පටන් ගන්න මම හීන දකිනවා. ඒ පොරොන්දුව හැම දවසකම පුංචි දේවල්වලින් රකින්න මට ඕන.' },
  { id: 'switzerland', title: 'Switzerland, Together', subtitle: 'Every new view, with you.', si: 'ඔයා එක්ක ස්විට්සර්ලන්තයට', en: 'Snowy mountains, a quiet lake, and your hand in mine. I dream of discovering Switzerland with you, collecting little adventures that become our favourite stories.', storySi: 'හිම කඳු, නිහඬ විලක්, මගේ අතේ තියෙන ඔයාගේ අත. ඔයා එක්ක ස්විට්සර්ලන්තයේ ඇවිදින්නත්, අපේම ලස්සන මතක එකතු කරන්නත් මම හීන දකිනවා.' },
  { id: 'family', title: 'Our Little Family', subtitle: 'Two little hearts. One home.', si: 'අපේ පුංචි පවුල', en: 'A little boy, a little girl, and a home filled with laughter. This is a tender picture of the family I dream we might build together, with patience, warmth, and room for everyone to grow.', storySi: 'පුංචි පුතෙක්, පුංචි දුවෙක්, හිනාවෙන් පිරුණු ගෙදරක්. ඉවසීමෙන්, ආදරයෙන්, හැමෝටම තමන් වගේ ඉන්න ඉඩ තියෙන පවුලක් ඔයා එක්ක හදන්න මම හීන දකිනවා.' },
  { id: 'old-together', title: 'Growing Old Together', subtitle: 'Still your hand. Still my favourite.', si: 'වයසට ගියත් ඔයා එක්කම', en: 'When our hair turns silver and our days become quieter, I hope we still reach for each other’s hands. After all the years and all the changes, I would still choose you.', storySi: 'අපේ හිසකෙස් සුදු වෙලා, දවස් නිහඬ වෙද්දීත් අපි මේ වගේම අතින් අල්ලාගෙන ඉඳීවි කියලා මම හීන දකිනවා. කොච්චර අවුරුදු ගෙවුණත්, මම තෝරාගන්නේ ඔයාවමයි.' },
];
export const futurePhotos: Photo[] = futureExhibits.map(e => ({
  id: `dream-${e.id}`, group: futureGroup, kind: 'future',
  src: `/future/${e.id}.webp`, width: 1024, height: 1536,
  original: `Imagined future portrait — ${e.title}`,
}));
export const futureMemory = (id?: string) => {
  const e = futureExhibits.find(e => `dream-${e.id}` === id);
  return e ? { ...e, date: 'THE UNWRITTEN CHAPTER · A DREAM OF US', place: e.subtitle, si: e.storySi } : undefined;
};
