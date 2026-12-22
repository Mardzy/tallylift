import { Table, TableBody, TableHeader, TableHeaderCell, TableRow } from '@fluentui/react-components';
import type * as React from 'react';
import { tokenName } from './tokenName';
import { TokenTableRow } from './TokenTableRow';

export interface TokenRow {
  /** What the token is for. Plain text, or a live sample such as a heading in its own type size. */
  role: React.ReactNode;
  /** The CSS value: a Fluent token (`tokens.colorNeutralBackground1`), a constant from `src/ui/tokens.ts`, or a mix of them. */
  value: string;
  /** The name to show. Taken from `value` when that is one Fluent token; a constant or a mix needs one. */
  name?: string;
}

export interface TokenTableProps {
  /** What the table lists, for assistive technology (`Colour`, `Size and space`). Used on the docs pages. */
  label: string;
  /** The three column headings, in order. */
  headings: { role: string; token: string; value: string };
  rows: TokenRow[];
  /** Draw a swatch of each value. */
  swatch?: boolean;
}

/** A docs table of design tokens. Every value is read from the theme the page is in, so none is copied by hand. */
export function TokenTable({ label, headings, rows, swatch = false }: TokenTableProps) {
  const named = rows.map(row => ({ ...row, name: row.name ?? tokenName(row.value) }));
  return (
    <Table aria-label={label} size="small">
      <TableHeader>
        <TableRow>
          <TableHeaderCell>{headings.role}</TableHeaderCell>
          <TableHeaderCell>{headings.token}</TableHeaderCell>
          <TableHeaderCell>{headings.value}</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {named.map(row => (
          <TokenTableRow key={row.name} role={row.role} name={row.name} value={row.value} swatch={swatch} />
        ))}
      </TableBody>
    </Table>
  );
}
