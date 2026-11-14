import "./globals.css";

export const metadata = {
  title: "Bead Studio · Bag pattern designer",
  description: "Draw a bead pattern and follow its color changes row by row.",
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
