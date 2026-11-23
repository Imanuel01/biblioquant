import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "BiblioQuant | Bibliometria passo a passo",
  description:
    "Organize sua pergunta de pesquisa, monte estratégias de busca, importe registros e explore indicadores bibliométricos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body className={GeistSans.className}>{children}</body>
    </html>
  );
}
