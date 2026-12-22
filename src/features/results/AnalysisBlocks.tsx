import { AnalysisBlock } from './AnalysisBlock';
import type { AnalysisBlock as Block } from './reviewModel';

/** The coach's analysis: a paragraph for each line, and one list for a run of bullets. */
export function AnalysisBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) => (
        <AnalysisBlock key={i} block={block} />
      ))}
    </>
  );
}
