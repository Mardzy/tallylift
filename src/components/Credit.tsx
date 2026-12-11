import { Link, makeStyles, tokens } from "@fluentui/react-components";

// "Inspired by" line. Tyler Path's training inspired this setup; change or
// remove this component if you fork the repo.
const useStyles = makeStyles({
  credit: {
    margin: "22px 0 0",
    paddingTop: "16px",
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: "14px",
    color: tokens.colorNeutralForeground3,
  },
  link: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    color: tokens.colorNeutralForeground1,
    fontSize: "14px",
    fontWeight: 600,
    textDecoration: "none",
    borderBottom: `2px solid ${tokens.colorBrandBackground}`,
    paddingBottom: "1px",
    verticalAlign: "middle",
    ":hover": { color: tokens.colorNeutralForeground1, textDecoration: "none" },
    ":hover svg, :focus-visible svg": { color: tokens.colorBrandBackground },
  },
});

export default function Credit() {
  const s = useStyles();
  return (
    <p className={s.credit}>
      Inspired by{" "}
      <Link className={s.link} href="https://www.instagram.com/pathradecha/" aria-label="Tyler Path on Instagram">
        TylerPath
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="17.3" cy="6.7" r="1.3" fill="currentColor" />
        </svg>
      </Link>
    </p>
  );
}
