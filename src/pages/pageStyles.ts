import { makeStyles, tokens } from "@fluentui/react-components";

// The column under the header band, shared by every page.
export const usePageStyles = makeStyles({
  main: {
    padding: "0 max(5vw,16px) 48px",
    marginTop: "clamp(-72px,-6vw,-48px)",
    "@media (max-width: 640px)": { marginTop: 0, padding: "12px 12px 32px" },
  },
  wrap: { maxWidth: "1080px", margin: "0 auto" },
  foot: { marginTop: "18px", marginBottom: 0, fontSize: "13px", color: tokens.colorNeutralForeground3 },
});
