/** On a docs page: a link under each story that opens that story by itself in a new tab. */
export function OpenInTab({ id, name }: { id: string; name: string }) {
  return (
    <p>
      <a href={`iframe.html?id=${id}&viewMode=story`} target="_blank" rel="noreferrer">
        Open {name} in a new tab
      </a>
    </p>
  );
}
