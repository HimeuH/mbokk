// About one phone screen, so most pages need no scrolling.
const PAGE = 300;

/**
 * Cuts a life story into pages. Paragraphs are kept whole when they fit; a long
 * one is cut between sentences, in French or Arabic, never inside a word.
 */
export function storyPages(story: string, size = PAGE): string[] {
  const pages: string[] = [];
  let page = "";
  const add = (text: string, glue: string) => {
    if (page && page.length + glue.length + text.length > size) {
      pages.push(page);
      page = "";
    }
    page = page ? page + glue + text : text;
  };

  for (const paragraph of story.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
    if (paragraph.length <= size) {
      add(paragraph, "\n\n");
      continue;
    }
    paragraph.split(/(?<=[.!?…؟۔])\s+/).forEach((sentence, i) => {
      if (sentence.length <= size) return add(sentence, i === 0 ? "\n\n" : " ");
      sentence.split(/\s+/).forEach((word, j) => add(word, i === 0 && j === 0 ? "\n\n" : " "));
    });
  }
  if (page) pages.push(page);
  return pages;
}
