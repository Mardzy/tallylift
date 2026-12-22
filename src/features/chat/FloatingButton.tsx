import { Button } from '../../ui';
import { AiCoachIcon } from './AiCoachIcon';
import { floatingButtonStrings } from './strings';
import { useFloatingButtonStyles } from './useFloatingButtonStyles.styles';
import { useFloatingButtonState } from './useFloatingButtonState';

/**
 * The AI coach's button, on every screen inside the shell: the text "AI" and a chat icon, named "AI coach" for screen
 * readers. It fades out while the AI coach is open, the keyboard is up or a primary button is under it.
 */
export function FloatingButton({ bar, mirrored }: { bar: boolean; mirrored: boolean }) {
  const { yielded, onOpen, ref } = useFloatingButtonState();
  const className = useFloatingButtonStyles({ bar, mirrored, yielded });
  return (
    <Button
      ref={ref}
      className={className}
      aria-label={floatingButtonStrings.label}
      icon={<AiCoachIcon />}
      iconPosition="after"
      onClick={onOpen}
      tabIndex={yielded ? -1 : undefined}
      aria-hidden={yielded || undefined}
    >
      {floatingButtonStrings.text}
    </Button>
  );
}
