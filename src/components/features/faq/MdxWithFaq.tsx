// Renders markdown the same way MDXRemote does, but lifts an "Ofte stillede
// spørgsmål" block into the shared FAQ section (accordion + FAQ schema).
import { MDXRemote, MDXRemoteProps } from "next-mdx-remote/rsc";
import { FaqSection } from "@/components/features/faq/FaqSection";
import { markdownToPlainText } from "@/lib/faq/markdown-to-plain-text";
import { splitMarkdownFaq } from "@/lib/faq/split-markdown-faq";

const ANSWER_PROSE_CLASS =
  "prose prose-slate max-w-none text-gray-700 text-pretty prose-p:text-gray-700 prose-p:mb-3 prose-p:leading-relaxed prose-p:text-pretty prose-ul:my-2 prose-ul:list-disc prose-ul:pl-6 prose-ol:my-2 prose-ol:list-decimal prose-ol:pl-6 prose-li:my-1 prose-a:text-logo-blue prose-strong:text-gray-900 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0";

interface MdxWithFaqProps {
  source: string;
  components?: MDXRemoteProps["components"];
  options?: MDXRemoteProps["options"];
}

function renderMarkdown({
  source,
  components,
  options,
}: MdxWithFaqProps & { source: string }) {
  if (!source.trim()) return null;

  return (
    <MDXRemote source={source} components={components} options={options} />
  );
}

export function MdxWithFaq({ source, components, options }: MdxWithFaqProps) {
  const { body, faq, trailing } = splitMarkdownFaq(source);

  return (
    <>
      {renderMarkdown({ source: body, components, options })}
      {faq ? (
        <FaqSection
          title={faq.title}
          items={faq.items.map((item) => ({
            question: item.question,
            answerText: markdownToPlainText(item.answerMarkdown),
            answer: (
              <div className={ANSWER_PROSE_CLASS}>
                {renderMarkdown({
                  source: item.answerMarkdown,
                  components,
                  options,
                })}
              </div>
            ),
          }))}
        />
      ) : null}
      {renderMarkdown({ source: trailing, components, options })}
    </>
  );
}
