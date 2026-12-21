import { makeStyles } from '@fluentui/react-components';
import { toastActionMin } from './toastSizes';

export const toastContentClassNames = { action: 'tl-ToastContent__action' };

export const useToastContentStyles = makeStyles({
  action: { minWidth: toastActionMin, minHeight: toastActionMin },
});
