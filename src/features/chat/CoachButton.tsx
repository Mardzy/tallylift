import type * as React from 'react';
import { Button } from '../../ui';
import { AiCoachIcon } from './AiCoachIcon';
import { coachButtonStrings } from './strings';
import { chatStore } from './useChatStore';
import { useCoachButtonStyles } from './useCoachButtonStyles.styles';

/** Safari does not focus a button on click, so the store gets the button itself to return focus to. */
function openCoach(event: React.MouseEvent<HTMLButtonElement>) {
  chatStore.getState().open();
  chatStore.setState({ opener: event.currentTarget });
}

/** The AI coach's button, in every screen's title bar: the text "AI" and a chat icon, named "AI coach". */
export function CoachButton() {
  const className = useCoachButtonStyles();
  return (
    <Button
      className={className}
      aria-label={coachButtonStrings.label}
      icon={<AiCoachIcon />}
      iconPosition="after"
      onClick={openCoach}
    >
      {coachButtonStrings.text}
    </Button>
  );
}
