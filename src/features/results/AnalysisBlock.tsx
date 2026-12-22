import { Body1 } from '@fluentui/react-components';
import type { AnalysisBlock as Block } from './reviewModel';
import { useReviewStyles } from './useReviewStyles.styles';

/** One line of the analysis as a paragraph, or a run of bullets as a list. */
export function AnalysisBlock({ block }: { block: Block }) {
  const classes = useReviewStyles();
  if (block.kind === 'text') return <Body1>{block.text}</Body1>;
  return (
    <ul className={classes.blocks}>
      {block.items.map((item, i) => (
        <li key={i}>
          <Body1>{item}</Body1>
        </li>
      ))}
    </ul>
  );
}
