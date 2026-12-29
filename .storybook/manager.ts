import { createElement } from 'react';
import { addons, types, useStorybookState } from 'storybook/manager-api';

/** A component's own docs page. The pages under Docs/ are not one: their rows stay. */
const isDocsRow = (id: string) => id.endsWith('--docs') && !id.startsWith('docs-');

// Clicking a component in the sidebar shows its docs, so the "Docs" row under it says nothing new: leave it out.
// Storybook has no setting for this; on its own, a click on a component only unfolds it.
addons.register('tallylift/docs-on-click', api => {
  void api.setFilters({
    'tallylift/docs-on-click': (item: { type?: string; id: string }) => !(item.type === 'docs' && isDocsRow(item.id)),
  });
  const onClick = (event: MouseEvent) => {
    const id = (event.target as Element).closest('[data-item-id]')?.getAttribute('data-item-id');
    if (id && api.getData(`${id}--docs`)) api.selectStory(`${id}--docs`);
  };
  // Capture: the sidebar stops the click before it reaches the document.
  document.addEventListener('click', onClick, true);
});

/** A labelled way to open the story on screen by itself: Storybook's own button is an unnamed icon. */
function NewTabLink() {
  const { storyId } = useStorybookState();
  const href = `iframe.html?id=${storyId}&viewMode=story`;
  return createElement('a', { href, target: '_blank', rel: 'noreferrer' }, 'Open in new tab');
}

addons.register('tallylift/new-tab', () => {
  addons.add('tallylift/new-tab/link', {
    type: types.TOOL,
    title: 'Open in new tab',
    match: ({ viewMode }) => viewMode === 'story',
    render: () => createElement(NewTabLink),
  });
});
