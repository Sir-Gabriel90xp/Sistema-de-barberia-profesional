import "./style.css";
export const metadata = {
  title: "CercaGo · Negocios y servicios cerca de ti",
  description:
    "Negocios, pedidos, citas y comunidad local en República Dominicana.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-DO">
      <body>{children}</body>
    </html>
  );
}
