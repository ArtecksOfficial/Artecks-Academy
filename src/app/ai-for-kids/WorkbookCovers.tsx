// The AI workbooks parents may get in the Starter Pack: one cover per reading level.
// Which one a child gets depends on age and English (backend: starter_pack.group_for).
// Covers print the publisher's age range, which differs from ours, so the intro explains the two.
// To change a book, replace its image in public/ai-books and its title here.

const BOOKS = [
  { ages: "5–8", title: "AI for Kids: Learn, Play, Create!", by: "WizKidz", cover: "/ai-books/ages-6-8.jpg" },
  { ages: "9–10", title: "AI For Kids Workbook", by: "Vercey", cover: "/ai-books/ages-9-10.jpg" },
  { ages: "11–12", title: "The Ultimate AI Workbook for Kids", by: "The Future Lab", cover: "/ai-books/ages-11-12.jpg" },
] as const;

export default function WorkbookCovers({ zh }: { zh: boolean }) {
  return (
    <section className="rounded-3xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
      <h2 className="text-lg font-black text-gray-900">{zh ? "AI 練習本" : "The AI workbooks"}</h2>
      <p className="mt-1 text-sm text-gray-600">
        {zh ? "AI 入門組合包含其中一本，依孩子的年齡和英文程度挑選。練習本為英文。封面上是出版社建議的年齡，書下方是我們實際使用的年齡。"
            : "The Starter Pack includes one of these, chosen for your child's age and English level. Covers show the publisher's age range. Under each book is the age we use it for."}
      </p>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:gap-5">
        {BOOKS.map((b) => (
          <li key={b.ages} className="flex flex-col">
            <div className="relative aspect-[3/4] rounded-xl bg-gray-50">
              <img src={b.cover} alt={zh ? `《${b.title}》封面` : `Cover of ${b.title}`} loading="lazy" className="absolute inset-0 h-full w-full object-contain p-1.5 sm:p-3" />
            </div>
            <p className="mt-2 text-sm font-black text-gray-900">{zh ? `${b.ages} 歲` : `Ages ${b.ages}`}</p>
            <p className="mt-0.5 text-xs text-gray-600">{b.title}</p>
            <p className="text-xs text-gray-500">{b.by}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-gray-500">
        {zh ? "如果有更適合孩子的練習本，我們可能會更換，並會先告訴您。" : "If we find a workbook that suits your child better, we may swap it, and we'll tell you first."}
      </p>
    </section>
  );
}
