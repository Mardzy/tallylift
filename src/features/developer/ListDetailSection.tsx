import { Body1, Switch, type SwitchOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { ListDetail } from '../../ui';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

export interface ListDetailSectionProps {
  showDetail: boolean;
  onShowDetail: (show: boolean) => void;
}

/** Under 1024 px one pane at a time (the switch picks which); from 1024 px both. */
export function ListDetailSection({ showDetail, onShowDetail }: ListDetailSectionProps) {
  const classes = useGalleryStyles();
  const onChange = React.useCallback(
    (_e: React.ChangeEvent<HTMLInputElement>, data: SwitchOnChangeData) => onShowDetail(data.checked),
    [onShowDetail],
  );
  return (
    <GallerySection title={strings.gallerySections.listDetail}>
      <div className={classes.stack}>
        <Switch className={classes.button} label={strings.detailShow} checked={showDetail} onChange={onChange} />
        <ListDetail
          showDetail={showDetail}
          list={<Body1>{strings.detailListText}</Body1>}
          detail={<Body1>{strings.detailDetailText}</Body1>}
        />
      </div>
    </GallerySection>
  );
}
